import Phaser from 'phaser';
import { PHYSICS } from '../data/physics';
import { input } from '../input/InputState';
import { shapeTexture, swordTexture, type ShapeId } from '../systems/Shapes';

export interface PlayerLook {
  shape: ShapeId;
  color: number;
}

/**
 * The player's body and movement. Combat and stats plug in from outside;
 * this class only owns physics, facing and the sword visual.
 */
export class Player {
  readonly sprite: Phaser.Physics.Arcade.Sprite;
  readonly sword: Phaser.GameObjects.Image;
  facing: 1 | -1 = 1;
  moveSpeed: number = PHYSICS.baseMoveSpeed;
  jumpVelocity: number = PHYSICS.baseJumpVelocity;
  /** Size multiplier (minotaur form etc). */
  scale = 1;

  climbing = false;
  onLadder = false;
  dropTimer = 0;
  private coyote = 0;
  private jumpBuffer = 0;
  private jumpCut = false;
  /** Sword swing animation: time left and duration. */
  private swingT = 0;
  private swingDur = 0.18;
  private swingDir: 1 | -1 = 1;
  private swingBoth = false;
  /** Set when hit; external code reads it for i-frames flashing. */
  invulnTimer = 0;
  frozen = false;
  /** Flight milestone active: gravity off, joystick moves freely. */
  flying = false;
  /** Knockback time: horizontal input ignored while > 0. */
  knockT = 0;
  horns = false;
  private hornG: Phaser.GameObjects.Graphics;

  constructor(scene: Phaser.Scene, x: number, y: number, look: PlayerLook) {
    const r = PHYSICS.playerSize / 2;
    const key = shapeTexture(scene, look.shape, look.color, r, 0x0b0b1a, 3);
    this.sprite = scene.physics.add.sprite(x, y, key);
    this.sprite.setDepth(50);
    const body = this.sprite.body as Phaser.Physics.Arcade.Body;
    const s = PHYSICS.playerSize;
    body.setSize(s * 0.8, s * 0.92);
    body.setOffset((this.sprite.width - s * 0.8) / 2, (this.sprite.height - s * 0.92) / 2 + 1);
    body.setMaxVelocityY(PHYSICS.maxFallSpeed);
    body.setCollideWorldBounds(false);
    this.sword = scene.add.image(x, y, swordTexture(scene)).setOrigin(0.1, 0.5).setDepth(51);
    this.hornG = scene.add.graphics().setDepth(52);
  }

  get body(): Phaser.Physics.Arcade.Body {
    return this.sprite.body as Phaser.Physics.Arcade.Body;
  }

  get x(): number {
    return this.sprite.x;
  }
  get y(): number {
    return this.sprite.y;
  }
  /** Y of the player's feet. */
  get feetY(): number {
    return this.body.bottom;
  }

  setLook(scene: Phaser.Scene, look: PlayerLook): void {
    this.sprite.setTexture(shapeTexture(scene, look.shape, look.color, PHYSICS.playerSize / 2, 0x0b0b1a, 3));
  }

  setScale(s: number): void {
    this.scale = s;
    this.sprite.setScale(s);
    this.sword.setScale(s);
  }

  /** Play the sword swing visual. both = sweep that hits both sides. */
  swing(duration: number, both = false): void {
    this.swingT = duration;
    this.swingDur = duration;
    this.swingDir = this.facing;
    this.swingBoth = both;
  }

  update(dt: number): void {
    const body = this.body;
    if (this.frozen) {
      body.setVelocity(0, 0);
      this.updateSword(dt);
      return;
    }
    const onFloor = body.blocked.down || body.touching.down;
    this.dropTimer = Math.max(0, this.dropTimer - dt);
    this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    this.knockT = Math.max(0, this.knockT - dt);

    // Facing follows the stick.
    if (input.moveX > 0.2) this.facing = 1;
    else if (input.moveX < -0.2) this.facing = -1;

    // Ladders: push up/down while overlapping one to grab it.
    if (!this.climbing && this.onLadder && Math.abs(input.moveY) > 0.55 && Math.abs(input.moveY) > Math.abs(input.moveX)) {
      if (!(onFloor && input.moveY > 0 && !this.ladderBelow)) this.climbing = true;
    }
    if (this.climbing && !this.onLadder) this.climbing = false;
    if (this.climbing && onFloor && input.moveY >= 0 && body.velocity.y >= 0 && !this.ladderBelow) this.climbing = false;

    if (this.climbing) {
      body.setAllowGravity(false);
      body.setVelocityX(input.moveX * this.moveSpeed * 0.3);
      body.setVelocityY(Math.abs(input.moveY) > 0.25 ? input.moveY * PHYSICS.climbSpeed : 0);
      if (this.ladderX !== null) this.sprite.x += (this.ladderX - this.sprite.x) * Math.min(1, dt * 12);
      if (input.jumpPressed) {
        this.climbing = false;
        body.setAllowGravity(true);
        body.setVelocityY(-this.jumpVelocity * 0.7);
      }
      this.updateSword(dt);
      return;
    }
    if (this.flying) {
      body.setAllowGravity(false);
      body.setVelocity(input.moveX * this.moveSpeed * 1.1, input.moveY * this.moveSpeed * 1.1);
      this.updateSword(dt);
      return;
    }
    body.setAllowGravity(true);

    if (this.knockT <= 0) body.setVelocityX(input.moveX * this.moveSpeed);

    this.coyote = onFloor ? PHYSICS.coyoteTime : Math.max(0, this.coyote - dt);
    this.jumpBuffer = input.jumpPressed ? PHYSICS.jumpBuffer : Math.max(0, this.jumpBuffer - dt);

    // Drop through a one-way platform with down + jump.
    if (this.jumpBuffer > 0 && onFloor && input.moveY > 0.6 && this.standingOnOneWay) {
      this.dropTimer = PHYSICS.dropThroughTime;
      this.jumpBuffer = 0;
      this.coyote = 0;
      body.setVelocityY(60);
    } else if (this.jumpBuffer > 0 && this.coyote > 0) {
      body.setVelocityY(-this.jumpVelocity);
      this.jumpBuffer = 0;
      this.coyote = 0;
      this.jumpCut = false;
      this.onJump?.();
    }
    // Variable jump height: releasing early cuts the rise.
    if (!input.jumpHeld && body.velocity.y < 0 && !this.jumpCut) {
      body.setVelocityY(body.velocity.y * PHYSICS.jumpCutFactor);
      this.jumpCut = true;
    }
    if (onFloor) this.jumpCut = false;

    this.updateSword(dt);
  }

  /** Set by the game each frame from overlap checks. */
  standingOnOneWay = false;
  ladderX: number | null = null;
  ladderBelow = false;
  onJump?: () => void;

  private updateSword(dt: number): void {
    const s = this.sprite;
    this.hornG.clear();
    if (this.horns) {
      const r = (PHYSICS.playerSize / 2) * this.scale;
      this.hornG.fillStyle(0xf5f0e1, 1).lineStyle(2, 0x000000, 0.8);
      for (const side of [-1, 1]) {
        const bx = s.x + side * r * 0.45;
        const by = s.y - r * 0.7;
        const pts = [{ x: bx - side * 6, y: by + 4 }, { x: bx + side * 8, y: by + 2 }, { x: bx + side * r * 0.55, y: by - r * 0.55 }];
        this.hornG.fillPoints(pts, true).strokePoints(pts, true);
      }
    }
    const r = (PHYSICS.playerSize / 2) * this.scale;
    if (this.swingT > 0) {
      this.swingT -= dt;
      const p = 1 - Math.max(0, this.swingT) / this.swingDur;
      if (this.swingBoth) {
        // Full circle sweep.
        const a = -Math.PI / 2 + p * Math.PI * 2 * this.swingDir;
        this.sword.setRotation(a).setFlipY(false);
        this.sword.setPosition(s.x + Math.cos(a) * r * 0.3, s.y + Math.sin(a) * r * 0.3);
      } else {
        // Arc from overhead to forward-down.
        const a0 = -Math.PI * 0.6;
        const a1 = Math.PI * 0.35;
        const ang = a0 + (a1 - a0) * Phaser.Math.Easing.Cubic.Out(p);
        const a = this.swingDir === 1 ? ang : Math.PI - ang;
        this.sword.setRotation(a).setFlipY(this.swingDir === -1);
        this.sword.setPosition(s.x + Math.cos(a) * r * 0.3, s.y + Math.sin(a) * r * 0.3);
      }
      return;
    }
    // Idle: held at the side, pointing up-forward.
    const a = this.facing === 1 ? -Math.PI * 0.3 : Math.PI + Math.PI * 0.3;
    this.sword.setRotation(a).setFlipY(this.facing === -1);
    this.sword.setPosition(s.x + this.facing * r * 0.75, s.y + r * 0.2);
    // i-frame flicker
    const flick = this.invulnTimer > 0 && Math.floor(this.invulnTimer * 20) % 2 === 0;
    s.setAlpha(flick ? 0.35 : 1);
    this.sword.setAlpha(flick ? 0.35 : 1);
  }

  destroy(): void {
    this.sprite.destroy();
    this.sword.destroy();
    this.hornG.destroy();
  }
}

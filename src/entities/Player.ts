import Phaser from 'phaser';
import { PHYSICS } from '../data/physics';
import { input } from '../input/InputState';
import { shapeTexture, swordTexture, weaponTexture, type ShapeId } from '../systems/Shapes';
import { drawCosmetics } from '../systems/Cosmetics';

export interface PlayerLook {
  shape: ShapeId;
  color: number;
  eyes?: string;
  hat?: string;
  trim?: number;
  accent?: number;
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
  private look: PlayerLook;
  private blinkT = 2.5;

  constructor(scene: Phaser.Scene, x: number, y: number, look: PlayerLook) {
    const r = PHYSICS.playerSize / 2;
    this.look = look;
    const key = shapeTexture(scene, look.shape, look.color, r, look.trim ?? 0x0b0b1a, 3);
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
    this.look = look;
    this.sprite.setTexture(shapeTexture(scene, look.shape, look.color, PHYSICS.playerSize / 2, look.trim ?? 0x0b0b1a, 3));
  }

  weapon = 'sword';
  private recoilT = 0;

  setWeapon(scene: Phaser.Scene, weapon: string): void {
    if (weapon === this.weapon) return;
    this.weapon = weapon;
    this.sword.setTexture(weaponTexture(scene, weapon));
    this.sword.setOrigin(weapon === 'bow' || weapon === 'staff' || weapon === 'fists' || weapon === 'tome' ? 0.5 : weapon === 'spear' ? 0.3 : 0.1, 0.5);
  }

  /** Movement upgrades, set from the build. */
  move = { airJumps: 0, glide: false, groundPound: false, airDash: false, momentum: 0 };
  private airJumpsLeft = 0;
  private airDashReady = true;
  private dashT = 0;
  private dashDir = 1;
  private dashCd = 0;
  private runT = 0;
  private runDir = 0;
  pounding = false;
  onPound?: (x: number, feetY: number) => void;
  trailFx?: (x: number, y: number) => void;
  ringFx?: (x: number, y: number) => void;

  /** Burst forward (air dash or blink dash). Brief invulnerability. */
  startDash(duration: number): void {
    this.dashT = duration;
    this.dashDir = this.facing;
    this.dashCd = 0.6;
    this.invulnTimer = Math.max(this.invulnTimer, duration + 0.05);
  }

  /** Small kick for ranged attacks (no swing). */
  recoil(): void {
    this.recoilT = 0.12;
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
    // Dash (air dash / blink dash): fast horizontal burst, no gravity.
    if (this.dashT > 0) {
      this.dashT -= dt;
      body.setAllowGravity(false);
      body.setVelocity(this.dashDir * 620, 0);
      this.trailFx?.(this.x, this.y);
      this.updateSword(dt);
      return;
    }
    body.setAllowGravity(true);
    this.dashCd = Math.max(0, this.dashCd - dt);

    // Momentum: running the same way builds up extra speed.
    if (Math.abs(input.moveX) > 0.5 && Math.sign(input.moveX) === this.runDir) this.runT += dt;
    else {
      this.runT = 0;
      this.runDir = Math.sign(input.moveX) || 0;
    }
    const boost = this.move.momentum > 0 && this.runT > 0.7 ? 1 + 0.12 * Math.min(3, this.move.momentum) : 1;
    if (this.knockT <= 0) body.setVelocityX(input.moveX * this.moveSpeed * boost);

    this.coyote = onFloor ? PHYSICS.coyoteTime : Math.max(0, this.coyote - dt);
    this.jumpBuffer = input.jumpPressed ? PHYSICS.jumpBuffer : Math.max(0, this.jumpBuffer - dt);
    if (onFloor) {
      this.airJumpsLeft = this.move.airJumps;
      this.airDashReady = true;
      if (this.pounding) {
        this.pounding = false;
        this.onPound?.(this.x, this.feetY);
      }
    }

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
    } else if (input.jumpPressed && !onFloor && this.coyote <= 0) {
      // In the air: ground pound (down + jump), extra jump, or air dash, in that order.
      if (this.move.groundPound && input.moveY > 0.6 && !this.pounding) {
        this.pounding = true;
        body.setVelocity(0, PHYSICS.maxFallSpeed);
        this.jumpBuffer = 0;
      } else if (this.airJumpsLeft > 0) {
        this.airJumpsLeft--;
        body.setVelocityY(-this.jumpVelocity * 0.9);
        this.jumpCut = false;
        this.jumpBuffer = 0;
        this.ringFx?.(this.x, this.feetY);
        this.onJump?.();
      } else if (this.move.airDash && this.airDashReady && this.dashCd <= 0) {
        this.startDash(0.17);
        this.airDashReady = false;
        this.jumpBuffer = 0;
      }
    }
    if (this.pounding) body.setVelocityY(PHYSICS.maxFallSpeed);
    // Glide: hold jump while falling to drift down slowly.
    if (this.move.glide && input.jumpHeld && body.velocity.y > 110 && !this.pounding) body.setVelocityY(110);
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
    this.blinkT -= dt;
    if (this.blinkT < -0.12) this.blinkT = 2 + Math.random() * 3;
    {
      const r0 = (PHYSICS.playerSize / 2) * this.scale;
      drawCosmetics(this.hornG, { ...this.look, hat: this.horns && this.look.hat === 'horns' ? 'none' : this.look.hat }, s.x, s.y, r0, this.facing, this.blinkT < 0);
      this.hornG.setAlpha(s.alpha);
    }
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
    // Idle: held at the side, pointing up-forward. The bow is held upright in front.
    if (this.weapon === 'bow' || this.weapon === 'staff' || this.weapon === 'fists' || this.weapon === 'tome') {
      this.recoilT = Math.max(0, this.recoilT - dt);
      // Bow and staff kick back; fists jab forward.
      const kick = this.weapon === 'fists' ? this.recoilT * 260 : -this.recoilT * 40;
      const off = this.weapon === 'staff' ? r * 0.8 : r * 0.9;
      this.sword.setRotation(0).setFlipY(false).setFlipX(this.facing === -1);
      this.sword.setPosition(s.x + this.facing * (off + kick), s.y + (this.weapon === 'staff' ? -6 : this.weapon === 'fists' ? 4 : 0));
    } else {
      const a = this.facing === 1 ? -Math.PI * 0.3 : Math.PI + Math.PI * 0.3;
      this.sword.setRotation(a).setFlipY(this.facing === -1).setFlipX(false);
      this.sword.setPosition(s.x + this.facing * r * 0.75, s.y + r * 0.2);
    }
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

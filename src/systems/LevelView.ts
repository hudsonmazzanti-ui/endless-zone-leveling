import Phaser from 'phaser';
import type { LevelData } from '../core/level';
import { WORLD, PHYSICS } from '../data/physics';
import { themeForLevel } from '../data/palette';
import type { Player } from '../entities/Player';
import { mulberry32, hashSeed } from '../core/rng';

/** Builds the visuals and static physics bodies for one LevelData. Destroy and rebuild on level change. */
export class LevelView {
  readonly platforms: Phaser.Physics.Arcade.StaticGroup;
  private gfx: Phaser.GameObjects.Graphics;
  private bg: Phaser.GameObjects.Graphics;
  private far: Phaser.GameObjects.Graphics;
  private gates: Phaser.GameObjects.GameObject[] = [];
  readonly level: LevelData;

  constructor(scene: Phaser.Scene, level: LevelData) {
    this.level = level;
    const theme = themeForLevel(Math.max(1, level.number));
    // Sky gradient, fixed to the camera.
    // Fixed sideways, scrolls vertically with the world; oversized so any zoom stays covered.
    this.bg = scene.add.graphics().setScrollFactor(0, 1).setDepth(-100);
    const vw = Math.max(scene.scale.width, 2000);
    this.bg.fillStyle(theme.sky, 1).fillRect(-2000, -2000, vw + 4000, 2000);
    this.bg.fillGradientStyle(theme.sky, theme.sky, theme.skyBottom, theme.skyBottom, 1);
    this.bg.fillRect(-2000, 0, vw + 4000, WORLD.height);

    // Distant parallax hills, deterministic per level.
    this.far = scene.add.graphics().setScrollFactor(0.3, 1).setDepth(-90);
    const rnd = mulberry32(hashSeed(7, level.number));
    this.far.fillStyle(theme.far, 1);
    let x = -WORLD.apron * 0.3 - 200;
    while (x < (level.width + WORLD.apron) * 0.3 + vw) {
      const w = 160 + rnd() * 260;
      const h = 120 + rnd() * 220;
      this.far.fillTriangle(x, WORLD.groundY, x + w / 2, WORLD.groundY - h, x + w, WORLD.groundY);
      x += w * 0.6;
    }

    this.gfx = scene.add.graphics().setDepth(-10);
    this.platforms = scene.physics.add.staticGroup();
    const g = this.gfx;
    for (const p of level.platforms) {
      const isGround = !p.oneWay && p.y >= WORLD.groundY;
      const h = isGround ? WORLD.height - p.y : WORLD.platformThickness;
      g.fillStyle(isGround ? theme.ground : theme.platform, 1).fillRect(p.x, p.y, p.w, h);
      g.fillStyle(isGround ? theme.groundTop : theme.platformTop, 1).fillRect(p.x, p.y, p.w, isGround ? 10 : 6);
      if (!isGround) {
        g.lineStyle(2, 0x000000, 0.35).strokeRect(p.x, p.y, p.w, h);
      }
      const zone = scene.add.zone(p.x + p.w / 2, p.y + h / 2, p.w, h);
      scene.physics.add.existing(zone, true);
      const body = zone.body as Phaser.Physics.Arcade.StaticBody;
      if (p.oneWay) {
        body.checkCollision.down = false;
        body.checkCollision.left = false;
        body.checkCollision.right = false;
      }
      zone.setData('oneWay', p.oneWay);
      this.platforms.add(zone);
    }
    // Apron: plain ground past both edges, leading to the exit gates.
    const A = WORLD.apron;
    for (const [ax, aw] of [[-A, A], [level.width, A]] as const) {
      g.fillStyle(theme.ground, 1).fillRect(ax, WORLD.groundY, aw, WORLD.height - WORLD.groundY);
      g.fillStyle(theme.groundTop, 1).fillRect(ax, WORLD.groundY, aw, 10);
      const zone = scene.add.zone(ax + aw / 2, (WORLD.groundY + WORLD.height) / 2, aw, WORLD.height - WORLD.groundY);
      scene.physics.add.existing(zone, true);
      zone.setData('oneWay', false);
      this.platforms.add(zone);
    }
    this.makeGate(scene, level.width + WORLD.gateOffset, 1, `ZONE ${level.number + 1}`, theme.groundTop);
    if (level.number > 1) this.makeGate(scene, -WORLD.gateOffset, -1, `ZONE ${level.number - 1}`, theme.groundTop);
    else {
      // Zone 1 has nothing to the left: a wall.
      g.fillStyle(theme.platform, 1).fillRect(-WORLD.gateOffset - 30, WORLD.groundY - 220, 30, 220);
      g.lineStyle(2, 0x000000, 0.4).strokeRect(-WORLD.gateOffset - 30, WORLD.groundY - 220, 30, 220);
    }
    for (const l of level.ladders) {
      g.lineStyle(4, theme.ladder, 1);
      g.lineBetween(l.x - 14, l.top, l.x - 14, l.bottom);
      g.lineBetween(l.x + 14, l.top, l.x + 14, l.bottom);
      for (let y = l.top + 12; y < l.bottom; y += 22) g.lineBetween(l.x - 14, y, l.x + 14, y);
    }
  }

  /** A glowing doorway with a label and arrow marking a zone exit. */
  private makeGate(scene: Phaser.Scene, x: number, dir: 1 | -1, label: string, color: number): void {
    const h = 190;
    const w = 70;
    const top = WORLD.groundY - h;
    const glow = scene.add.graphics().setDepth(-5);
    glow.fillStyle(color, 0.18).fillRoundedRect(x - w / 2, top, w, h, { tl: 35, tr: 35, bl: 0, br: 0 });
    glow.lineStyle(5, color, 0.9).strokeRoundedRect(x - w / 2, top, w, h, { tl: 35, tr: 35, bl: 0, br: 0 });
    scene.tweens.add({ targets: glow, alpha: 0.45, yoyo: true, repeat: -1, duration: 700 });
    const arrow = scene.add
      .text(x, top - 30, dir === 1 ? `${label}  ▶` : `◀  ${label}`, {
        fontFamily: 'system-ui, sans-serif', fontSize: '22px', fontStyle: 'bold', color: '#ffffff', stroke: '#000000', strokeThickness: 5,
      })
      .setOrigin(0.5)
      .setDepth(-4);
    scene.tweens.add({ targets: arrow, x: x + dir * 10, yoyo: true, repeat: -1, duration: 500 });
    this.gates.push(glow, arrow);
  }

  /** Collider for the player, honouring drop-through and ladders on one-way platforms. */
  addPlayerCollider(scene: Phaser.Scene, player: Player): Phaser.Physics.Arcade.Collider {
    return scene.physics.add.collider(player.sprite, this.platforms, undefined, (_p, z) => {
      const zone = z as Phaser.GameObjects.Zone;
      if (!zone.getData('oneWay')) return true;
      if (player.dropTimer > 0 || player.climbing) return false;
      // Only land from above.
      const top = (zone.body as Phaser.Physics.Arcade.StaticBody).top;
      return player.body.velocity.y >= 0 && player.body.bottom - player.body.deltaY() <= top + 4;
    });
  }

  /** Per-frame ladder + standing checks for the player. */
  updatePlayerContacts(player: Player): void {
    const feet = player.feetY;
    player.onLadder = false;
    player.ladderX = null;
    player.ladderBelow = false;
    for (const l of this.level.ladders) {
      if (Math.abs(player.x - l.x) < 26 && feet >= l.top - 6 && player.y - 10 <= l.bottom) {
        player.onLadder = true;
        player.ladderX = l.x;
        player.ladderBelow = feet <= l.top + 8;
      }
    }
    player.standingOnOneWay = false;
    if (player.body.blocked.down || player.body.touching.down) {
      for (const p of this.level.platforms) {
        if (p.oneWay && Math.abs(feet - p.y) < 6 && player.body.right > p.x && player.body.left < p.x + p.w) {
          player.standingOnOneWay = true;
          break;
        }
      }
    }
  }

  destroy(): void {
    this.platforms.clear(true, true);
    this.platforms.destroy();
    this.gfx.destroy();
    this.bg.destroy();
    this.far.destroy();
    for (const o of this.gates) o.destroy();
  }
}

export const PLAYER_SPAWN_OFFSET = PHYSICS.playerSize;

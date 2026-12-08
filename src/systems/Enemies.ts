import Phaser from 'phaser';
import { Enemy } from '../entities/Enemy';
import { bossForZone, ENEMIES, SPAWNABLE, type EnemyDef } from '../data/enemies';
import { BUDGET, ENEMY } from '../data/balance';
import type { LevelData } from '../core/level';
import { shapeTexture } from './Shapes';
import { WORLD } from '../data/physics';

export interface PlayerTarget {
  x: number;
  y: number;
  halfW: number;
  halfH: number;
}

interface EnemyShot {
  img: Phaser.GameObjects.Image;
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  dmg: number;
  life: number;
  active: boolean;
}

/**
 * Owns every enemy on the current level: pooling, spawn points with the 16 s refill,
 * behaviors, enemy projectiles, contact damage checks, health bars and status ticking.
 */
export class Enemies {
  readonly list: Enemy[] = [];
  private shots: EnemyShot[] = [];
  private scene: Phaser.Scene;
  private bars: Phaser.GameObjects.Graphics;
  private level!: LevelData;
  private occupied: (Enemy | null)[] = [];
  private respawnT = 0;
  /** Called when an enemy touches or shoots the player. */
  onHitPlayer: (dmg: number, fromX: number) => void = () => undefined;
  /** Called for damage-over-time ticks so Combat can show numbers / handle kills. */
  onDot: (e: Enemy, dmg: number, color: string) => void = () => undefined;
  /** Called a few times per second per status so effects can show particles. */
  onStatusFx: (el: string, x: number, y: number) => void = () => undefined;
  bossHooks?: { update(e: Enemy, dt: number, t: PlayerTarget): void };

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    this.bars = scene.add.graphics().setDepth(45);
    for (let i = 0; i < BUDGET.maxEnemyProjectiles; i++) {
      const img = scene.add.image(0, 0, shapeTexture(scene, 'circle', 0xff5252, 8, 0x000000, 2)).setDepth(60).setVisible(false);
      this.shots.push({ img, x: 0, y: 0, vx: 0, vy: 0, r: 8, dmg: 0, life: 0, active: false });
    }
  }

  private obtain(): Enemy {
    let e = this.list.find((x) => !x.active);
    if (!e) {
      e = new Enemy(this.scene);
      this.list.push(e);
    }
    return e;
  }

  /** Reset for a new level: everything despawns, all spawn points fill fresh. */
  setLevel(level: LevelData): void {
    this.level = level;
    for (const e of this.list) e.kill();
    for (const s of this.shots) {
      s.active = false;
      s.img.setVisible(false);
    }
    this.occupied = level.spawns.map(() => null);
    this.respawnT = ENEMY.respawnSeconds;
    if (!this.spawnsDisabled) for (let i = 0; i < level.spawns.length; i++) this.spawnAt(i);
  }

  /** True on cleared boss levels: no regular enemies ever. */
  spawnsDisabled = false;

  private pickDef(n: number): EnemyDef {
    const pool = SPAWNABLE.filter((d) => d.unlockLevel <= n);
    let total = 0;
    for (const d of pool) total += d.weight;
    let r = Math.random() * total;
    for (const d of pool) {
      r -= d.weight;
      if (r <= 0) return d;
    }
    return pool[0];
  }

  private spawnAt(i: number): void {
    const sp = this.level.spawns[i];
    const plat = this.level.platforms[sp.platform];
    const def = this.pickDef(this.level.number);
    const e = this.obtain();
    e.spawn(this.scene, def, Math.max(1, this.level.number), sp.x, sp.y, plat.x, plat.x + plat.w, i);
    this.occupied[i] = e;
    this.scene.events.emit('enemy-spawned', e);
  }

  spawnBoss(x: number): Enemy {
    const e = this.obtain();
    const g = this.level.platforms[0];
    e.spawn(this.scene, bossForZone(this.level.number), this.level.number, x, g.y, g.x, g.x + g.w, -1);
    return e;
  }

  /** Boss summons: a regular enemy on the ground near x (not tied to a spawn point). */
  spawnMinion(defId: string, x: number): void {
    let n = 0;
    for (const e of this.list) if (e.active && e.def.behavior !== 'boss') n++;
    if (n >= 8) return;
    const g = this.level.platforms[0];
    const e = this.obtain();
    e.spawn(this.scene, ENEMIES[defId], Math.max(1, this.level.number), Math.max(g.x + 20, Math.min(g.x + g.w - 20, x)), g.y, g.x, g.x + g.w, -1);
  }

  /** Mark an enemy dead and free its spawn point (refilled at the next 16 s tick). */
  remove(e: Enemy): void {
    if (e.spawnIndex >= 0 && this.occupied[e.spawnIndex] === e) this.occupied[e.spawnIndex] = null;
    e.kill();
  }

  get aliveCount(): number {
    let n = 0;
    for (const e of this.list) if (e.active) n++;
    return n;
  }

  /** Seconds until the next refill tick. */
  get respawnIn(): number {
    return this.respawnT;
  }

  fireShot(x: number, y: number, tx: number, ty: number, speed: number, dmg: number, r = 8): void {
    const s = this.shots.find((q) => !q.active);
    if (!s) return;
    const a = Math.atan2(ty - y, tx - x);
    s.x = x;
    s.y = y;
    s.vx = Math.cos(a) * speed;
    s.vy = Math.sin(a) * speed;
    s.r = r;
    s.dmg = dmg;
    s.life = 5;
    s.active = true;
    s.img.setVisible(true).setPosition(x, y).setScale(r / 8);
  }

  update(dt: number, t: PlayerTarget): void {
    // MapleStory-style respawn: every 16 s, refill any empty spawn point. Never above the cap.
    if (!this.spawnsDisabled && this.level.spawns.length) {
      this.respawnT -= dt;
      if (this.respawnT <= 0) {
        this.respawnT += ENEMY.respawnSeconds;
        for (let i = 0; i < this.occupied.length; i++) if (!this.occupied[i]) this.spawnAt(i);
      }
    }

    const bars = this.bars;
    bars.clear();
    for (const e of this.list) {
      if (!e.active) continue;
      e.age += dt;
      this.tickStatuses(e, dt);
      if (!e.active) continue;
      this.behave(e, dt, t);
      // Knockback (ground enemies stay on their platform).
      if (e.kb !== 0) {
        e.x += e.kb * dt;
        e.kb *= Math.pow(0.0005, dt);
        if (Math.abs(e.kb) < 5) e.kb = 0;
      }
      if (!e.def.flying) e.x = Phaser.Math.Clamp(e.x, e.minX, e.maxX);
      else e.y = Phaser.Math.Clamp(e.y, 40, WORLD.groundY - e.radius);
      e.flashT = Math.max(0, e.flashT - dt);
      e.sync();

      // Contact damage.
      if (Math.abs(e.x - t.x) < e.radius * 0.85 + t.halfW && Math.abs(e.y - t.y) < e.radius * 0.85 + t.halfH) {
        this.onHitPlayer(e.damage, e.x);
      }
      if (e.st.pullT > 0) {
        // Void: a shrinking purple swirl around the target.
        const k = (e.age * 6) % 1;
        bars.lineStyle(2, 0xb06bff, 0.7 * (1 - k)).strokeCircle(e.x, e.y, e.radius * (1.8 - k * 0.8));
      }
      if (e.st.slowT > 0) {
        bars.lineStyle(2, 0xbfefff, 0.8).strokeCircle(e.x, e.y, e.radius + 3);
      }
      if (e.showBar && e.def.behavior !== 'boss') {
        const w = Math.max(36, e.radius * 2);
        const x = e.x - w / 2;
        const y = e.y - e.radius - 10;
        bars.fillStyle(0x000000, 0.7).fillRect(x - 1, y - 1, w + 2, 6);
        bars.fillStyle(0xff5252, 1).fillRect(x, y, (w * Math.max(0, e.hp)) / e.maxHp, 4);
      }
    }

    for (const s of this.shots) {
      if (!s.active) continue;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.life -= dt;
      s.img.setPosition(s.x, s.y);
      if (Math.abs(s.x - t.x) < s.r + t.halfW && Math.abs(s.y - t.y) < s.r + t.halfH) {
        this.onHitPlayer(s.dmg, s.x);
        s.life = 0;
      }
      if (s.life <= 0 || s.y > WORLD.height + 50 || s.x < -100 || s.x > this.level.width + 100) {
        s.active = false;
        s.img.setVisible(false);
      }
    }
  }

  private tickStatuses(e: Enemy, dt: number): void {
    const st = e.st;
    e.fxT -= dt;
    if (e.fxT <= 0) {
      e.fxT = 0.18;
      const r = e.radius * 0.7;
      const px = e.x + (Math.random() - 0.5) * r * 2;
      const py = e.y + (Math.random() - 0.5) * r;
      if (st.burnT > 0) this.onStatusFx('fire', px, py - r * 0.5);
      if (st.slowT > 0) this.onStatusFx('ice', px, py);
      if (st.poisonT > 0) this.onStatusFx('poison', px, py - r * 0.3);
      if (st.pullT > 0) this.onStatusFx('void', px, py);
    }
    if (st.burnT > 0) {
      st.burnT -= dt;
      this.onDot(e, st.burnDps * dt, '#ff9a5a');
    }
    if (st.poisonT > 0 && e.active) {
      st.poisonT -= dt;
      this.onDot(e, st.poisonDps * st.poisonStacks * dt, '#9cff7a');
      if (st.poisonT <= 0) st.poisonStacks = 0;
    }
    if (st.slowT > 0) st.slowT -= dt;
    if (st.hexT > 0) st.hexT -= dt;
    if (st.pullT > 0 && e.active) {
      st.pullT -= dt;
      const dx = st.pullX - e.x;
      e.x += Math.sign(dx) * Math.min(Math.abs(dx), 160 * dt);
      if (e.def.flying) e.y += Math.sign(st.pullY - e.y) * Math.min(Math.abs(st.pullY - e.y), 120 * dt);
    }
  }

  private behave(e: Enemy, dt: number, t: PlayerTarget): void {
    const d = e.def;
    const sp = d.speed * e.speedMul;
    const dx = t.x - e.x;
    const dy = t.y - e.y;
    switch (d.behavior) {
      case 'walker': {
        e.x += e.dir * sp * dt;
        if (e.x <= e.minX) e.dir = 1;
        if (e.x >= e.maxX) e.dir = -1;
        break;
      }
      case 'charger': {
        e.stateT -= dt;
        if (e.state === 'patrol') {
          e.x += e.dir * sp * dt;
          if (e.x <= e.minX) e.dir = 1;
          if (e.x >= e.maxX) e.dir = -1;
          if (e.stateT <= 0 && Math.abs(dx) < (d.aggroRange ?? 300) && Math.abs(dy) < 70) {
            e.state = 'windup';
            e.stateT = 0.45;
            e.dir = dx > 0 ? 1 : -1;
          }
        } else if (e.state === 'windup') {
          e.img.setScale(1 + 0.15 * Math.sin(e.age * 40));
          if (e.stateT <= 0) {
            e.state = 'dash';
            e.stateT = 0.55;
            e.img.setScale(1);
          }
        } else if (e.state === 'dash') {
          e.x += e.dir * (d.dashSpeed ?? 500) * e.speedMul * dt;
          if (e.stateT <= 0 || e.x <= e.minX || e.x >= e.maxX) {
            e.state = 'patrol';
            e.stateT = 1.8;
          }
        }
        e.img.setFlipX(e.dir < 0);
        break;
      }
      case 'flyer': {
        const aggro = Math.hypot(dx, dy) < (d.aggroRange ?? 500);
        if (aggro) {
          const len = Math.hypot(dx, dy) || 1;
          e.x += (dx / len) * sp * dt;
          e.homeY += (dy / len) * sp * 0.6 * dt;
        } else {
          e.x += e.dir * sp * 0.5 * dt;
          if (Math.abs(e.x - e.homeX) > 140) e.dir = e.x > e.homeX ? -1 : 1;
        }
        e.y = e.homeY + Math.sin(e.age * 2.4) * 26;
        e.x = Phaser.Math.Clamp(e.x, e.radius, this.level.width - e.radius);
        break;
      }
      case 'shooter': {
        const near = Math.abs(dx) < (d.keepDistance ?? 250) && Math.abs(dy) < 120;
        if (near) e.x -= Math.sign(dx) * sp * dt;
        else {
          e.x += e.dir * sp * 0.5 * dt;
          if (e.x <= e.minX) e.dir = 1;
          if (e.x >= e.maxX) e.dir = -1;
        }
        e.fireT -= dt;
        if (e.fireT <= 0 && Math.hypot(dx, dy) < (d.aggroRange ?? 600)) {
          e.fireT = d.fireInterval ?? 2.4;
          this.fireShot(e.x, e.y, t.x, t.y, d.projectileSpeed ?? 220, e.damage);
        }
        break;
      }
      case 'boss':
        this.bossHooks?.update(e, dt, t);
        break;
    }
  }

  destroy(): void {
    for (const e of this.list) {
      e.img.destroy();
      e.label.destroy();
    }
    for (const s of this.shots) s.img.destroy();
    this.bars.destroy();
  }
}

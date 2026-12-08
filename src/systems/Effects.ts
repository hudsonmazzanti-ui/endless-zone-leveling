import Phaser from 'phaser';
import { BUDGET } from '../data/balance';
import { FONT } from '../ui/widgets';

interface DmgNum {
  t: Phaser.GameObjects.Text;
  life: number;
  vy: number;
  active: boolean;
}

interface Pending {
  key: object;
  x: number;
  y: number;
  amount: number;
  crit: boolean;
  color: string;
  timer: number;
}

/**
 * Damage numbers and particles under a fixed budget. Many small hits on one target within a short
 * window are merged into a single number. Particles use one shared emitter per color.
 */
export class Effects {
  private nums: DmgNum[] = [];
  private pending = new Map<object, Pending>();
  private emitter: Phaser.GameObjects.Particles.ParticleEmitter;
  private sfxHook?: (id: string) => void;

  constructor(scene: Phaser.Scene) {
    for (let i = 0; i < BUDGET.maxDamageNumbers; i++) {
      const t = scene.add
        .text(0, 0, '', { fontFamily: FONT, fontSize: '22px', fontStyle: 'bold', color: '#fff', stroke: '#000', strokeThickness: 4 })
        .setOrigin(0.5)
        .setDepth(200)
        .setVisible(false);
      this.nums.push({ t, life: 0, vy: 0, active: false });
    }
    if (!scene.textures.exists('px')) {
      const g = scene.make.graphics({}, false);
      g.fillStyle(0xffffff).fillCircle(4, 4, 4);
      g.generateTexture('px', 8, 8);
      g.destroy();
    }
    this.emitter = scene.add.particles(0, 0, 'px', {
      speed: { min: 60, max: 220 },
      lifespan: { min: 250, max: 500 },
      scale: { start: 1, end: 0 },
      emitting: false,
      maxAliveParticles: BUDGET.maxParticles,
    });
    this.emitter.setDepth(150);
  }

  setSfxHook(fn: (id: string) => void): void {
    this.sfxHook = fn;
  }

  /** Placeholder sound hook: wire real audio later. */
  sfx(id: string): void {
    this.sfxHook?.(id);
  }

  /** Queue a damage number for a target; merged with other hits on it within the batch window. */
  damage(target: object, x: number, y: number, amount: number, crit = false, color = '#ffffff'): void {
    const p = this.pending.get(target);
    if (p) {
      p.amount += amount;
      p.crit ||= crit;
      p.x = x;
      p.y = y;
      if (crit) p.color = '#ffd54f';
      return;
    }
    this.pending.set(target, { key: target, x, y, amount, crit, color: crit ? '#ffd54f' : color, timer: BUDGET.damageNumberBatchWindow });
  }

  /** A floating label (e.g. "+12 XP", "LEVEL UP"). */
  text(x: number, y: number, s: string, color = '#ffffff', size = 22): void {
    const n = this.nums.find((d) => !d.active) ?? this.oldest();
    n.active = true;
    n.life = 0.9;
    n.vy = -60;
    n.t.setText(s).setColor(color).setFontSize(size).setPosition(x, y).setVisible(true).setAlpha(1);
  }

  burst(x: number, y: number, color: number, count = 8, speed = 1): void {
    this.emitter.setParticleTint(color);
    this.emitter.setParticleSpeed(60 * speed, 220 * speed);
    this.emitter.explode(count, x, y);
  }

  private oldest(): DmgNum {
    let o = this.nums[0];
    for (const d of this.nums) if (d.life < o.life) o = d;
    return o;
  }

  update(dt: number): void {
    for (const [k, p] of this.pending) {
      p.timer -= dt;
      if (p.timer <= 0) {
        this.pending.delete(k);
        const n = this.nums.find((d) => !d.active) ?? this.oldest();
        n.active = true;
        n.life = 0.75;
        n.vy = -90;
        const txt = p.amount >= 10000 ? `${(p.amount / 1000).toFixed(1)}k` : `${Math.round(p.amount)}`;
        n.t
          .setText(p.crit ? `${txt}!` : txt)
          .setColor(p.color)
          .setFontSize(p.crit ? 28 : 22)
          .setPosition(p.x + (Math.random() - 0.5) * 16, p.y)
          .setVisible(true)
          .setAlpha(1);
      }
    }
    for (const d of this.nums) {
      if (!d.active) continue;
      d.life -= dt;
      d.t.y += d.vy * dt;
      d.vy *= 0.94;
      d.t.setAlpha(Math.min(1, d.life * 3));
      if (d.life <= 0) {
        d.active = false;
        d.t.setVisible(false);
      }
    }
  }

  clear(): void {
    this.pending.clear();
    for (const d of this.nums) {
      d.active = false;
      d.t.setVisible(false);
    }
    this.emitter.killAll();
  }
}

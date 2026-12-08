import Phaser from 'phaser';
import { COMPONENTS, type ComponentDef } from '../data/components';
import { BUDGET } from '../data/balance';
import type { Build, ElementId, SlotSpec } from '../core/build';
import { ELEMENTS } from '../core/build';
import type { Enemy } from '../entities/Enemy';
import { shapeTexture, swordTexture, weaponTexture } from './Shapes';
import { WORLD } from '../data/physics';

export const ELEMENT_COLORS: Record<ElementId | 'none', number> = {
  none: 0xe6ecff, fire: 0xff7a2f, ice: 0x8fe3ff, lightning: 0xfff36b, poison: 0x7dff6b, void: 0xb06bff, holy: 0xfff8d6,
};

/** What a single hit carries. */
export interface HitPacket {
  damage: number;
  elements: Record<ElementId, number>;
  knock: number; // knockback weight
  fromX: number;
  canChain: boolean;
  canSplit: boolean;
  explode: number;
  source: 'basic' | 'special' | 'trigger' | 'aura' | 'companion' | 'contact';
}

interface Proj {
  active: boolean;
  img: Phaser.GameObjects.Image;
  def: ComponentDef;
  x: number; y: number; vx: number; vy: number;
  r: number;
  traveled: number;
  range: number;
  pierce: number;
  bounce: number;
  split: number;
  homing: number;
  explode: number;
  trail: number;
  trailT: number;
  ground: boolean;
  spin: number;
  packet: HitPacket;
  hit: Set<Enemy>;
}

interface Zone {
  x: number; y: number; r: number;
  life: number; tick: number; t: number;
  packet: HitPacket; color: number;
  cd: Map<Enemy, number>;
}

interface Strike {
  x: number; y: number; r: number; delay: number; total: number;
  packet: HitPacket; color: number; big: boolean;
}

interface Flash {
  kind: 'arc' | 'ring' | 'line' | 'circle' | 'bolt';
  pts?: number[]; // jagged lightning points (x,y pairs)
  x: number; y: number; r: number; a0: number; a1: number;
  x2?: number; y2?: number;
  life: number; total: number; color: number; width: number;
}

export interface AttackHost {
  enemies: () => Enemy[];
  hitEnemy: (e: Enemy, p: HitPacket) => void;
  levelWidth: () => number;
}

const SPREAD = 0.16; // radians between fan copies

/**
 * Executes attack slots as lists of components and simulates the player's projectiles, zones,
 * strikes and orbiting blades. Everything is pooled and capped.
 */
export class Attacks {
  private scene: Phaser.Scene;
  private host: AttackHost;
  private projs: Proj[] = [];
  private zones: Zone[] = [];
  private strikes: Strike[] = [];
  private flashes: Flash[] = [];
  /** Shared graphics for slashes, zones and strikes (public so previews can mask it). */
  readonly g: Phaser.GameObjects.Graphics;
  private orbitImgs: Phaser.GameObjects.Image[] = [];
  private orbitCd = new Map<Enemy, number>();
  private orbitAngle = 0;
  private time = 0;

  constructor(scene: Phaser.Scene, host: AttackHost) {
    this.scene = scene;
    this.host = host;
    this.g = scene.add.graphics().setDepth(55);
    for (let i = 0; i < BUDGET.maxPlayerProjectiles; i++) {
      const img = scene.add.image(0, 0, '__WHITE').setVisible(false).setDepth(56);
      this.projs.push({
        active: false, img, def: COMPONENTS.bolt, x: 0, y: 0, vx: 0, vy: 0, r: 8, traveled: 0, range: 0, pierce: 0, bounce: 0,
        split: 0, homing: 0, explode: 0, trail: 0, trailT: 0, ground: false, spin: 0, packet: null as unknown as HitPacket, hit: new Set(),
      });
    }
  }

  /** Clip everything this system draws (used by the build screen preview). */
  setMask(mask: Phaser.Display.Masks.GeometryMask): void {
    this.g.setMask(mask);
    for (const p of this.projs) p.img.setMask(mask);
    this.maskForOrbit = mask;
  }
  private maskForOrbit?: Phaser.Display.Masks.GeometryMask;

  get liveProjectiles(): number {
    let n = 0;
    for (const p of this.projs) if (p.active) n++;
    return n;
  }

  /** Strongest element on a slot, for coloring. */
  static mainElement(el: Record<ElementId, number>): ElementId | 'none' {
    let best: ElementId | 'none' = 'none';
    let v = 0;
    for (const e of ELEMENTS) if (el[e] > v) { v = el[e]; best = e; }
    return best;
  }

  /**
   * Fire every component in a slot. Twin mirrors everything; count fans projectiles;
   * past the per-press cap, copies merge into fewer stronger ones.
   */
  fireSlot(slot: SlotSpec, build: Build, x: number, y: number, facing: 1 | -1, feetY: number, source: HitPacket['source'], power = 1): void {
    const dirs: Array<1 | -1> = slot.twin ? [facing, (-facing) as 1 | -1] : [facing];
    // Count projectile copies across components to enforce the per-press cap.
    let projCopies = 0;
    for (const [id, stacks] of Object.entries(slot.components)) {
      const d = COMPONENTS[id];
      if (d && (d.kind === 'projectile' || d.kind === 'ground')) projCopies += (1 + slot.mods.count) * stacksCopies(stacks) * dirs.length;
    }
    const merge = projCopies > BUDGET.maxProjectilesPerPress ? projCopies / BUDGET.maxProjectilesPerPress : 1;

    for (const dir of dirs) {
      for (const [id, stacks] of Object.entries(slot.components)) {
        const def = COMPONENTS[id];
        if (!def || def.kind === 'orbit') continue;
        this.fireComponent(def, stacks, slot, build, x, y, dir, feetY, source, power, merge);
      }
    }
  }

  fireComponent(
    def: ComponentDef, stacks: number, slot: SlotSpec, build: Build, x: number, y: number, dir: 1 | -1, feetY: number,
    source: HitPacket['source'], power = 1, merge = 1,
  ): void {
    const st = build.stats;
    const size = st.area * slot.mods.size;
    // Extra stacks of the same component beyond what becomes extra copies add damage.
    const isProj = def.kind === 'projectile' || def.kind === 'ground';
    const stackDmg = isProj ? 1 + 0.35 * Math.max(0, stacks - stacksCopies(stacks)) : 1 + 0.5 * (stacks - 1);
    const dmg = st.damage * def.damage * slot.mods.damage * stackDmg * power;
    const main = Attacks.mainElement(slot.elements);
    const arcane = def.id === 'magicbolt' || def.id === 'arcanenova';
    const color = main === 'none' && arcane ? 0xb388ff : def.id === 'eldritch' && main === 'none' ? 0xd500f9 : ELEMENT_COLORS[main];
    const packet = (mul = 1, canSplit = true): HitPacket => ({
      damage: dmg * mul, elements: slot.elements, knock: 1, fromX: x, canChain: true, canSplit, explode: slot.mods.explode, source,
    });

    switch (def.kind) {
      case 'melee': {
        const reach = def.radius * size * slot.mods.range;
        const half = def.arc ?? Math.PI * 0.55;
        const mid = dir === 1 ? 0 : Math.PI;
        this.arcHit(x, y, reach, mid - half, mid + half, packet());
        if (half < 0.5) {
          // Thrust: a long narrow streak instead of an arc.
          this.flash({ kind: 'line', x: x + dir * 20, y, x2: x + dir * reach, y2: y, r: 0, a0: 0, a1: 0, life: 0.12, total: 0.12, color, width: 9 * Math.min(2, size) });
        } else {
          this.flash({ kind: 'arc', x, y, r: reach, a0: mid - half, a1: mid + half, life: 0.14, total: 0.14, color, width: 10 * Math.min(2, size) });
        }
        break;
      }
      case 'sweep': {
        const reach = def.radius * size * slot.mods.range;
        this.arcHit(x, y, reach, 0, Math.PI * 2, packet());
        this.flash({ kind: 'ring', x, y, r: reach, a0: 0, a1: Math.PI * 2, life: 0.25, total: 0.25, color, width: 14 * Math.min(2, size) });
        break;
      }
      case 'projectile':
      case 'ground': {
        const copies = Math.max(1, Math.round(((1 + slot.mods.count) * stacksCopies(stacks)) / merge));
        const mergeMul = merge;
        for (let i = 0; i < copies; i++) {
          const off = (i - (copies - 1) / 2) * SPREAD;
          const speed = (def.speed ?? 600) * slot.mods.speed;
          const ang = (dir === 1 ? 0 : Math.PI) + (def.kind === 'ground' ? 0 : off);
          const sy = def.kind === 'ground' ? feetY - def.radius * size * Math.sqrt(mergeMul) : y;
          const p = this.spawnProj(def, x + dir * 10, def.kind === 'ground' ? sy : y, Math.cos(ang) * speed, Math.sin(ang) * speed, size * Math.sqrt(mergeMul), slot, packet(mergeMul), color, build.weapon);
          if (p && def.kind === 'ground') {
            p.ground = true;
            // Ground copies spread in time instead of angle: slight speed variation.
            p.vx *= 1 + i * 0.12;
          }
        }
        break;
      }
      case 'pulse': {
        const r = def.radius * size * slot.mods.range;
        this.arcHit(x, y, r, 0, Math.PI * 2, packet());
        this.flash({ kind: 'circle', x, y, r, a0: 0, a1: 0, life: 0.3, total: 0.3, color, width: 4 });
        break;
      }
      case 'zone': {
        const r = def.radius * size;
        const zx = x + dir * (60 + r * 0.6);
        this.zones.push({ x: zx, y: feetY, r, life: (def.duration ?? 2.5) * (1 + 0.2 * (stacks - 1)), tick: def.tick ?? 0.4, t: 0, packet: packet(), color, cd: new Map() });
        if (this.zones.length > 24) this.zones.shift();
        break;
      }
      case 'strike': {
        const target = this.nearestEnemy(x, y, 700, def.id === 'meteor' ? 'cluster' : 'nearest');
        const tx = target ? target.x : x + dir * 220;
        const ty = target ? target.y : feetY - 30;
        const r = def.radius * size;
        const big = def.id === 'meteor';
        const delay = big ? 0.55 : 0.22;
        this.strikes.push({ x: tx, y: ty, r, delay, total: delay, packet: packet(), color: big ? 0xff5a1f : color, big });
        break;
      }
    }
  }

  private spawnProj(
    def: ComponentDef, x: number, y: number, vx: number, vy: number, size: number, slot: SlotSpec, packet: HitPacket, color: number,
    weapon = 'sword',
  ): Proj | null {
    const p = this.projs.find((q) => !q.active);
    if (!p) return null;
    p.active = true;
    p.def = def;
    p.x = x; p.y = y; p.vx = vx; p.vy = vy;
    p.r = def.radius * size;
    p.traveled = 0;
    p.range = (def.range ?? 600) * slot.mods.range;
    p.pierce = (def.pierce ?? 0) + Math.floor(slot.mods.pierce);
    p.bounce = Math.floor(slot.mods.bounce);
    p.split = packet.canSplit ? Math.floor(slot.mods.split) : 0;
    p.homing = slot.mods.homing;
    p.explode = slot.mods.explode;
    p.trail = slot.mods.trail;
    p.trailT = 0;
    p.ground = false;
    p.spin = def.spin ? 18 : 0;
    p.img.setOrigin(def.weaponSprite && !def.spin ? 0.7 : 0.5, 0.5);
    p.packet = packet;
    p.hit.clear();
    let key: string;
    if (def.weaponSprite) key = weaponTexture(this.scene, def.id === 'knife' ? 'daggers' : def.id === 'javelin' ? 'spear' : weapon, color);
    else if (def.id === 'arrow') key = arrowTexture(this.scene, color);
    else if (def.kind === 'ground') key = waveTexture(this.scene, color);
    else key = shapeTexture(this.scene, def.id === 'shard' ? 'diamond' : 'circle', color, 10, 0xffffff, 2);
    // Visuals grow with the square root of size so big builds stay readable.
    const vis = Math.sqrt(size);
    p.img.setTexture(key).setVisible(true).setPosition(x, y).setRotation(Math.atan2(vy, vx)).setFlipY(false);
    const solid = def.weaponSprite || def.id === 'arrow';
    p.img.setBlendMode(solid ? Phaser.BlendModes.NORMAL : Phaser.BlendModes.ADD);
    const base = solid || def.kind === 'ground' ? 1 : def.radius / 10;
    p.img.setScale(base * vis).setAlpha(def.kind === 'ground' ? 0.85 : 1);
    if (def.kind === 'ground') p.img.setFlipX(vx < 0).setRotation(0);
    return p;
  }

  /** Hit every enemy whose circle overlaps an arc sector (angles in radians, a0<a1). */
  arcHit(x: number, y: number, r: number, a0: number, a1: number, packet: HitPacket): number {
    let n = 0;
    const full = a1 - a0 >= Math.PI * 2 - 0.001;
    for (const e of this.host.enemies()) {
      if (!e.active) continue;
      const dx = e.x - x;
      const dy = e.y - y;
      const d = Math.hypot(dx, dy);
      if (d > r + e.radius) continue;
      if (!full && d > e.radius) {
        let a = Math.atan2(dy, dx);
        while (a < a0) a += Math.PI * 2;
        while (a > a0 + Math.PI * 2) a -= Math.PI * 2;
        const slack = Math.asin(Math.min(1, e.radius / Math.max(d, 1)));
        if (a > a1 + slack && a < a0 + Math.PI * 2 - slack) continue;
      }
      this.host.hitEnemy(e, packet);
      n++;
    }
    return n;
  }

  nearestEnemy(x: number, y: number, maxD: number, mode: 'nearest' | 'cluster' = 'nearest', exclude?: Set<Enemy>): Enemy | null {
    let best: Enemy | null = null;
    let bestScore = Infinity;
    const list = this.host.enemies();
    for (const e of list) {
      if (!e.active || exclude?.has(e)) continue;
      const d = Math.hypot(e.x - x, e.y - y);
      if (d > maxD) continue;
      let score = d;
      if (mode === 'cluster') {
        let near = 0;
        for (const o of list) if (o.active && Math.hypot(o.x - e.x, o.y - e.y) < 160) near++;
        score = d - near * 120;
      }
      if (score < bestScore) { bestScore = score; best = e; }
    }
    return best;
  }

  flash(f: Flash): void {
    if (this.flashes.length > 60) this.flashes.shift();
    this.flashes.push(f);
  }

  /** Lightning: a jagged bolt with a soft glow and a bright core. */
  line(x: number, y: number, x2: number, y2: number, color: number): void {
    const pts: number[] = [x, y];
    const dx = x2 - x;
    const dy = y2 - y;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len;
    const ny = dx / len;
    const segs = Math.max(3, Math.min(8, Math.round(len / 28)));
    for (let i = 1; i < segs; i++) {
      const t = i / segs;
      const j = (Math.random() - 0.5) * Math.min(28, len * 0.25);
      pts.push(x + dx * t + nx * j, y + dy * t + ny * j);
    }
    pts.push(x2, y2);
    this.flash({ kind: 'bolt', x, y, x2, y2, pts, r: 0, a0: 0, a1: 0, life: 0.18, total: 0.18, color, width: 3 });
  }

  /** Explosion (from the explode modifier). */
  explode(x: number, y: number, r: number, packet: HitPacket): void {
    this.arcHit(x, y, r, 0, Math.PI * 2, { ...packet, explode: 0, canSplit: false, damage: packet.damage * 0.6 });
    this.flash({ kind: 'circle', x, y, r, a0: 0, a1: 0, life: 0.22, total: 0.22, color: 0xffa040, width: 3 });
  }

  /** Split shards from a projectile hit. */
  private splitAt(p: Proj, x: number, y: number): void {
    const n = Math.min(6, p.split + 1);
    const color = ELEMENT_COLORS[Attacks.mainElement(p.packet.elements)];
    const baseAng = Math.atan2(p.vy, p.vx);
    for (let i = 0; i < n; i++) {
      const a = baseAng + Math.PI + ((i + 0.5) / n - 0.5) * Math.PI * 1.6 + Math.PI;
      const sp = COMPONENTS.shard.speed!;
      const fakeSlot = { mods: { range: 1, pierce: 0, bounce: 0, split: 0, homing: 0, explode: 0, trail: 0 } } as unknown as SlotSpec;
      const s = this.spawnProj(COMPONENTS.shard, x, y, Math.cos(a) * sp, Math.sin(a) * sp, 1, fakeSlot, {
        ...p.packet, damage: p.packet.damage * 0.45, canSplit: false, explode: 0,
      }, color);
      if (s) s.hit = new Set(p.hit);
    }
  }

  /** Orbiting blades: passive, count = total orbit stacks across both slots (max 6). */
  updateOrbit(dt: number, build: Build, px: number, py: number): void {
    const n = Math.min(6, (build.basic.components.orbit ?? 0) + (build.special.components.orbit ?? 0));
    while (this.orbitImgs.length < n) {
      const img = this.scene.add.image(0, 0, swordTexture(this.scene, 30, 0xd0d8ff)).setDepth(57);
      if (this.maskForOrbit) img.setMask(this.maskForOrbit);
      this.orbitImgs.push(img);
    }
    for (let i = n; i < this.orbitImgs.length; i++) this.orbitImgs[i].setVisible(false);
    if (n === 0) return;
    const slot = (build.basic.components.orbit ?? 0) > 0 ? build.basic : build.special;
    const color = ELEMENT_COLORS[Attacks.mainElement(slot.elements)];
    this.orbitAngle += dt * 3.2;
    const R = 70 * build.stats.area * slot.mods.size;
    const def = COMPONENTS.orbit;
    for (let i = 0; i < n; i++) {
      const a = this.orbitAngle + (i * Math.PI * 2) / n;
      const ox = px + Math.cos(a) * R;
      const oy = py + Math.sin(a) * R;
      this.orbitImgs[i].setVisible(true).setPosition(ox, oy).setRotation(a + Math.PI / 2).setTint(color);
      for (const e of this.host.enemies()) {
        if (!e.active) continue;
        if (Math.hypot(e.x - ox, e.y - oy) > e.radius + def.radius * 1.5) continue;
        const next = this.orbitCd.get(e) ?? 0;
        if (this.time < next) continue;
        this.orbitCd.set(e, this.time + (def.tick ?? 0.35));
        this.host.hitEnemy(e, {
          damage: build.stats.damage * def.damage * slot.mods.damage, elements: slot.elements, knock: 0.3, fromX: px,
          canChain: false, canSplit: false, explode: 0, source: 'basic',
        });
      }
    }
  }

  update(dt: number): void {
    this.time += dt;
    const enemies = this.host.enemies();
    const W = this.host.levelWidth();
    for (const p of this.projs) {
      if (!p.active) continue;
      if (p.homing > 0) {
        const t = this.nearestEnemy(p.x, p.y, 420, 'nearest', p.hit);
        if (t) {
          const want = Math.atan2(t.y - p.y, t.x - p.x);
          const cur = Math.atan2(p.vy, p.vx);
          const diff = Phaser.Math.Angle.Wrap(want - cur);
          const turn = Math.sign(diff) * Math.min(Math.abs(diff), (2 + p.homing * 2.5) * dt);
          const sp = Math.hypot(p.vx, p.vy);
          p.vx = Math.cos(cur + turn) * sp;
          p.vy = Math.sin(cur + turn) * sp;
        }
      }
      const step = Math.hypot(p.vx, p.vy) * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.traveled += step;
      if (p.spin) p.img.rotation += p.spin * dt;
      else if (!p.ground) p.img.setRotation(Math.atan2(p.vy, p.vx));
      p.img.setPosition(p.x, p.y);
      if (p.trail > 0) {
        p.trailT -= dt;
        if (p.trailT <= 0) {
          p.trailT = 0.12;
          this.zones.push({
            x: p.x, y: p.y, r: 22 + p.trail * 4, life: 0.8, tick: 0.3, t: 0, color: ELEMENT_COLORS[Attacks.mainElement(p.packet.elements)],
            packet: { ...p.packet, damage: p.packet.damage * 0.12 * p.trail, canSplit: false, canChain: false, explode: 0 }, cd: new Map(),
          });
          if (this.zones.length > 40) this.zones.shift();
        }
      }
      for (const e of enemies) {
        if (!e.active || p.hit.has(e)) continue;
        const hr = p.ground ? p.r * 1.3 : p.r;
        if (Math.abs(e.x - p.x) > e.radius + hr || Math.abs(e.y - p.y) > e.radius + hr) continue;
        p.hit.add(e);
        this.host.hitEnemy(e, p.packet);
        if (p.explode > 0) this.explode(p.x, p.y, 45 + p.explode * 22, p.packet);
        if (p.split > 0) {
          this.splitAt(p, p.x, p.y);
          p.split = 0;
        }
        if (p.pierce > 0) {
          p.pierce--;
        } else if (p.bounce > 0) {
          p.bounce--;
          const t = this.nearestEnemy(p.x, p.y, 380, 'nearest', p.hit);
          if (t) {
            const sp = Math.hypot(p.vx, p.vy);
            const a = Math.atan2(t.y - p.y, t.x - p.x);
            p.vx = Math.cos(a) * sp;
            p.vy = Math.sin(a) * sp;
            p.traveled = Math.max(0, p.traveled - 200);
          } else p.traveled = p.range;
        } else {
          p.traveled = p.range;
        }
        break;
      }
      if (p.traveled >= p.range || p.x < -50 || p.x > W + 50 || p.y < -200 || p.y > WORLD.height + 20) {
        p.active = false;
        p.img.setVisible(false);
      }
    }

    for (let i = this.zones.length - 1; i >= 0; i--) {
      const z = this.zones[i];
      z.life -= dt;
      if (z.life <= 0) { this.zones.splice(i, 1); continue; }
      for (const e of enemies) {
        if (!e.active || Math.hypot(e.x - z.x, e.y - z.y) > z.r + e.radius) continue;
        const next = z.cd.get(e) ?? 0;
        if (this.time < next) continue;
        z.cd.set(e, this.time + z.tick);
        this.host.hitEnemy(e, { ...z.packet, knock: 0 });
      }
    }

    for (let i = this.strikes.length - 1; i >= 0; i--) {
      const s = this.strikes[i];
      s.delay -= dt;
      if (s.delay <= 0) {
        this.strikes.splice(i, 1);
        this.arcHit(s.x, s.y, s.r, 0, Math.PI * 2, s.packet);
        this.flash({ kind: 'circle', x: s.x, y: s.y, r: s.r, a0: 0, a1: 0, life: 0.3, total: 0.3, color: s.color, width: 5 });
        this.flash({ kind: 'line', x: s.x + (s.big ? -260 : 0), y: -40, x2: s.x, y2: s.y, r: 0, a0: 0, a1: 0, life: 0.18, total: 0.18, color: s.color, width: s.big ? 26 : 6 });
      }
    }

    this.draw(dt);
  }

  private draw(dt: number): void {
    const g = this.g;
    g.clear();
    for (const z of this.zones) {
      const a = Math.min(1, z.life * 2) * 0.28;
      g.fillStyle(z.color, a).fillEllipse(z.x, z.y - 4, z.r * 2, z.r * 0.6);
      g.lineStyle(2, z.color, a * 1.6).strokeEllipse(z.x, z.y - 4, z.r * 2, z.r * 0.6);
    }
    for (const s of this.strikes) {
      const p = 1 - s.delay / s.total;
      g.lineStyle(3, s.color, 0.6).strokeCircle(s.x, s.y, s.r * (1.3 - 0.3 * p));
      if (s.big) {
        const mx = s.x - 260 * (1 - p);
        const my = -40 + (s.y + 40) * p;
        g.fillStyle(0xff5a1f, 1).fillCircle(mx, my, 34);
        g.fillStyle(0xffd27a, 1).fillCircle(mx, my, 18);
      }
    }
    for (let i = this.flashes.length - 1; i >= 0; i--) {
      const f = this.flashes[i];
      f.life -= dt;
      if (f.life <= 0) { this.flashes.splice(i, 1); continue; }
      const a = f.life / f.total;
      if (f.kind === 'arc' || f.kind === 'ring') {
        // Slash: a soft colored band with a thin bright edge, sweeping outward as it fades.
        const r = f.r * (0.85 + 0.15 * (1 - a));
        g.lineStyle(f.width * 1.8, f.color, 0.28 * a);
        g.beginPath();
        g.arc(f.x, f.y, r - f.width * 0.4, f.a0, f.a1, false);
        g.strokePath();
        g.lineStyle(Math.max(2, f.width * 0.35), 0xffffff, 0.85 * a);
        g.beginPath();
        g.arc(f.x, f.y, r, f.a0, f.a1, false);
        g.strokePath();
      } else if (f.kind === 'circle') {
        const r = f.r * (0.7 + 0.3 * (1 - a));
        g.fillStyle(f.color, 0.18 * a).fillCircle(f.x, f.y, r);
        g.lineStyle(f.width, f.color, 0.75 * a).strokeCircle(f.x, f.y, r);
        g.lineStyle(1.5, 0xffffff, 0.6 * a).strokeCircle(f.x, f.y, r * 0.96);
      } else if (f.kind === 'line') {
        g.lineStyle(f.width * 2, f.color, 0.3 * a).lineBetween(f.x, f.y, f.x2!, f.y2!);
        g.lineStyle(Math.max(2, f.width * 0.5), 0xffffff, 0.9 * a).lineBetween(f.x, f.y, f.x2!, f.y2!);
      } else if (f.kind === 'bolt' && f.pts) {
        const pts = f.pts;
        for (const [w, col, al] of [[f.width * 3, f.color, 0.3], [f.width, f.color, 0.9], [1.5, 0xffffff, 1]] as const) {
          g.lineStyle(w, col, al * a);
          g.beginPath();
          g.moveTo(pts[0], pts[1]);
          for (let k = 2; k < pts.length; k += 2) g.lineTo(pts[k], pts[k + 1]);
          g.strokePath();
        }
      }
    }
  }

  clear(): void {
    for (const p of this.projs) { p.active = false; p.img.setVisible(false); }
    this.zones.length = 0;
    this.strikes.length = 0;
    this.flashes.length = 0;
    this.orbitCd.clear();
    this.g.clear();
  }
}

/** Stacks of a projectile component become copies: 1 stack = 1 copy, 2 = 2, then every 2 more = +1. */
export function stacksCopies(stacks: number): number {
  return stacks <= 2 ? stacks : 2 + Math.floor((stacks - 2) / 2);
}

/** A crescent-like ground wave texture (pointing right). */
function waveTexture(scene: Phaser.Scene, color: number): string {
  const key = `wave_${color.toString(16)}`;
  if (scene.textures.exists(key)) return key;
  const g = scene.make.graphics({}, false);
  g.fillStyle(color, 0.35).fillEllipse(22, 30, 40, 56);
  g.fillStyle(color, 0.9).fillEllipse(30, 30, 22, 56);
  g.fillStyle(0xffffff, 0.8).fillEllipse(34, 30, 8, 44);
  g.generateTexture(key, 44, 60);
  g.destroy();
  return key;
}

/** An arrow pointing right. */
function arrowTexture(scene: Phaser.Scene, color: number): string {
  const key = `arrow_${color.toString(16)}`;
  if (scene.textures.exists(key)) return key;
  const g = scene.make.graphics({}, false);
  g.fillStyle(0x8d6e63).fillRect(4, 5, 30, 3);
  g.fillStyle(color).fillTriangle(30, 1, 30, 12, 42, 6.5);
  g.fillStyle(0xeeeeee).fillTriangle(0, 1, 8, 6.5, 0, 12);
  g.generateTexture(key, 42, 13);
  g.destroy();
  return key;
}

import Phaser from 'phaser';
import type { Build, ElementId } from '../core/build';
import { ELEMENTS } from '../core/build';
import { Attacks, ELEMENT_COLORS, type HitPacket } from './Attacks';
import type { Enemies } from './Enemies';
import type { Enemy } from '../entities/Enemy';
import type { Effects } from './Effects';
import type { Player } from '../entities/Player';
import { ENEMY, PLAYER } from '../data/balance';
import { COMPONENTS } from '../data/components';
import { input } from '../input/InputState';
import { shapeTexture } from './Shapes';

export interface CombatEvents {
  onKill: (e: Enemy) => void;
  onPlayerDeath: () => void;
  /** Warrior special: swap to the next unlocked weapon (the scene rebuilds the build). */
  onSwap?: () => void;
}

/**
 * Player-side combat: vitals (HP/mana + regen), attack timing, special cooldown/charges,
 * applying hits to enemies (crit, elements, lifesteal), kills, triggers and milestone effects.
 */
export class Combat {
  readonly attacks: Attacks;
  build!: Build;
  hp = 100;
  mp = 50;
  private attackT = 0;
  specialCd = 0;
  specialCharges = 1;
  private attackCount = 0;
  private fullHpT = 0;
  private auraT = 0;
  private minoCd = new Map<Enemy, number>();
  private time = 0;
  /** Kill streak (Rush upgrades): stacks and seconds left. */
  rushStacks = 0;
  private rushT = 0;
  /** Extra pets beyond the classic companion: wolf (ground biter), spirit (bolt caster), sapling (roots). */
  private pets: Array<{ kind: 'wolf' | 'spirit' | 'sapling'; img: Phaser.GameObjects.Image; x: number; y: number; t: number }> = [];
  /** Monk Focus: seconds left on the self-buff. */
  focusT = 0;
  private focusFxT = 0;
  private baseMoveSpeed = 300;
  /** Basic attack fires on its own when an enemy is within this distance. */
  private autoRange = 180;
  flying = false;
  dead = false;
  private companion?: Phaser.GameObjects.Image;
  private compX = 0;
  private compY = 0;
  /** Running totals for the dev panel. */
  stats = { damageDealt: 0, kills: 0, dpsWindow: [] as Array<[number, number]> };

  constructor(
    private scene: Phaser.Scene,
    private player: Player,
    private enemies: Enemies,
    private fx: Effects,
    private events: CombatEvents,
  ) {
    this.attacks = new Attacks(scene, {
      enemies: () => this.enemies.list,
      hitEnemy: (e, p) => this.hitEnemy(e, p),
      levelWidth: () => this.levelWidth,
    });
    enemies.onHitPlayer = (dmg, fromX) => this.hurtPlayer(dmg, fromX);
    enemies.onDot = (e, dmg, color) => this.applyDamage(e, dmg, false, color, false, 0.6);
    enemies.onStatusFx = (el, x, y) => this.fx.status(el, x, y, el === 'fire' ? 2 : 1);
  }

  levelWidth = 2000;

  setBuild(b: Build, refill = false): void {
    const oldMax = this.build?.stats.maxHp ?? b.stats.maxHp;
    const oldMaxMp = this.build?.stats.maxMana ?? b.stats.maxMana;
    this.build = b;
    if (refill) {
      this.hp = b.stats.maxHp;
      this.mp = b.stats.maxMana;
      this.specialCharges = b.special.charges;
    } else {
      // Growing max HP/mana also grows current values by the same amount.
      this.hp = Math.min(b.stats.maxHp, this.hp + Math.max(0, b.stats.maxHp - oldMax));
      this.mp = Math.min(b.stats.maxMana, this.mp + Math.max(0, b.stats.maxMana - oldMaxMp));
      this.specialCharges = Math.min(this.specialCharges, b.special.charges);
    }
    this.baseMoveSpeed = 300 * b.stats.moveSpeed * (b.flags.minotaur ? 0.95 : 1);
    this.player.moveSpeed = this.baseMoveSpeed;
    const ranged = Object.keys(b.basic.components).some((id) => (b.basic.components[id] ?? 0) > 0 && ['projectile', 'ground'].includes(COMPONENTS[id]?.kind));
    this.autoRange = ranged ? 640 : 150 + 60 * b.stats.area;
    this.player.jumpVelocity = 820 * Math.sqrt(b.stats.jumpPower);
    this.player.setScale(Math.max(b.flags.minotaur ? 1.6 : 1, 1 + 0.16 * Math.min(6, b.flags.beastStage ?? 0)));
    this.player.setWeapon(this.scene, b.weapon);
    this.player.move = {
      airJumps: Math.min(2, b.flags.doubleJump ?? 0),
      glide: !!b.flags.glide,
      groundPound: !!b.flags.groundPound,
      airDash: !!b.flags.airDash,
      momentum: b.flags.momentum ?? 0,
    };
    this.player.horns = !!b.flags.minotaur || (b.flags.beastStage ?? 0) >= 2;
    this.syncPets();
    if (b.flags.companion && !this.companion) {
      const hawk = b.weapon === 'bow';
      this.companion = this.scene.add
        .image(this.player.x, this.player.y, hawk ? shapeTexture(this.scene, 'triangle', 0xc8813a, 13, 0x000000, 2) : shapeTexture(this.scene, 'star', 0xfff59d, 12, 0x000000, 2))
        .setDepth(49);
      this.compX = this.player.x;
      this.compY = this.player.y;
    }
  }

  /** Berserker: lower HP -> faster and harder hits. */
  private get berserk(): number {
    const lv = this.build.flags.berserker ?? 0;
    if (!lv) return 1;
    return 1 + (1 - this.hp / this.build.stats.maxHp) * 0.9 * Math.min(2, lv);
  }

  get focusActive(): boolean {
    return this.focusT > 0;
  }

  /** Damage multiplier from berserker and Focus. */
  private get power(): number {
    const rush = 1 + this.rushStacks * 0.04 * (this.build.flags.killRush ?? 0);
    return this.berserk * rush * (this.focusActive ? 1 + (this.build.flags.focusDmg ?? 0) : 1);
  }

  get attackInterval(): number {
    const f = this.build.flags;
    const focus = this.focusActive ? (1 + (f.focusSpeed ?? 0)) * (f.focusFlurry ? 2 : 1) : 1;
    return this.build.attackInterval / (this.build.stats.attackSpeed * Math.sqrt(this.berserk) * focus);
  }

  /** Called on every kill: Unbroken extends Focus. */
  onKillFocus(): void {
    const f = this.build.flags;
    if (this.focusActive && f.focusChain) this.focusT += 0.5;
    // Kill streak: each kill adds a stack (more damage and speed), refreshed for 4 s.
    if (f.killRush) {
      this.rushStacks = Math.min(10 + 5 * Math.floor(f.killRush), this.rushStacks + 1);
      this.rushT = 4;
    }
    if (f.killHeal) this.hp = Math.min(this.build.stats.maxHp, this.hp + this.build.stats.maxHp * 0.01 * f.killHeal);
    if (f.killMana) this.mp = Math.min(this.build.stats.maxMana, this.mp + 2 * f.killMana);
  }

  private syncPets(): void {
    const f = this.build.flags;
    const want: Array<'wolf' | 'spirit' | 'sapling'> = [];
    if (f.petWolf) want.push('wolf');
    if (f.petSpirit) want.push('spirit');
    if (f.petSapling) want.push('sapling');
    for (const kind of want) {
      if (this.pets.some((q) => q.kind === kind)) continue;
      const tex =
        kind === 'wolf' ? shapeTexture(this.scene, 'triangle', 0x8d8d9a, 16, 0x000000, 2)
        : kind === 'spirit' ? shapeTexture(this.scene, 'circle', 0x80deea, 11, 0xffffff, 2)
        : shapeTexture(this.scene, 'diamond', 0x66bb6a, 12, 0x1b5e20, 2);
      this.pets.push({ kind, img: this.scene.add.image(this.player.x, this.player.y, tex).setDepth(49), x: this.player.x, y: this.player.y, t: 0.5 });
    }
  }

  private updatePets(dt: number): void {
    const p = this.player;
    const f = this.build.flags;
    const b = this.build;
    const petPower = 1 + (f.petPower ?? 0);
    this.pets.forEach((pet, i) => {
      pet.t -= dt;
      const lvl = pet.kind === 'wolf' ? f.petWolf : pet.kind === 'spirit' ? f.petSpirit : f.petSapling;
      if (pet.kind === 'wolf') {
        // Runs beside you on the ground and lunges at nearby enemies.
        const target = this.attacks.nearestEnemy(pet.x, p.feetY - 20, 260);
        const tx = target ? target.x : p.x - p.facing * (70 + i * 30);
        pet.x += (tx - pet.x) * Math.min(1, dt * (target ? 9 : 5));
        pet.y = p.feetY - 16 + (target && pet.t > 0.4 ? -18 : 0);
        if (target && pet.t <= 0 && Math.abs(target.x - pet.x) < 70) {
          pet.t = 0.6;
          this.attacks.arcHit(pet.x, pet.y, 70, 0, Math.PI * 2, { ...this.packet(0.9 * lvl * petPower * this.power, 'companion'), knock: 1.5 });
        }
        pet.img.setFlipX(tx < pet.x);
      } else {
        // Floats above your shoulder and casts at the nearest enemy.
        const tx = p.x + p.facing * -40 + (i - 1) * 30;
        const ty = p.y - 90 - (pet.kind === 'spirit' ? 0 : -20);
        pet.x += (tx - pet.x) * Math.min(1, dt * 6);
        pet.y += (ty - pet.y) * Math.min(1, dt * 6);
        const target = this.attacks.nearestEnemy(pet.x, pet.y, 600);
        if (target && pet.t <= 0) {
          if (pet.kind === 'spirit') {
            pet.t = 0.9;
            const dir = target.x >= pet.x ? 1 : -1;
            this.attacks.fireComponent(COMPONENTS.magicbolt, 1, b.basic, b, pet.x, pet.y, dir, pet.y + 30, 'companion', 0.7 * lvl * petPower * this.power);
          } else {
            pet.t = 2.2;
            this.attacks.fireComponent(COMPONENTS.hazard, 1, b.basic, b, target.x, target.y, 1, target.y + target.radius, 'companion', 1.2 * lvl * petPower * this.power);
          }
        }
      }
      pet.img.setPosition(pet.x, pet.y + (pet.kind === 'wolf' ? 0 : Math.sin(this.time * 3 + i) * 5));
    });
  }

  get specialCooldownFrac(): number {
    if (this.specialCharges > 0) return 0;
    return Math.max(0, Math.min(1, this.specialCd / this.build.special.cooldown));
  }

  get canAffordSpecial(): boolean {
    return this.mp >= this.build.special.manaCost;
  }

  update(dt: number): void {
    this.time += dt;
    const b = this.build;
    const s = b.stats;
    const p = this.player;
    if (this.dead) return;
    // Regen at all times.
    this.hp = Math.min(s.maxHp, this.hp + s.hpRegen * dt);
    this.mp = Math.min(s.maxMana, this.mp + s.manaRegen * dt);

    // Special charges recharge one at a time.
    if (this.specialCharges < b.special.charges) {
      this.specialCd -= dt;
      if (this.specialCd <= 0) {
        this.specialCharges++;
        this.specialCd = this.specialCharges < b.special.charges ? b.special.cooldown : 0;
      }
    }

    // Flight milestone: hold jump in the air.
    if (b.flags.flight) {
      const air = !(p.body.blocked.down || p.body.touching.down);
      if (input.jumpHeld && air && (this.flying || p.body.velocity.y > -100) && this.mp > 1) this.flying = true;
      if (!input.jumpHeld || this.mp <= 0) this.flying = false;
      if (this.flying) this.mp = Math.max(0, this.mp - 7 * dt);
    } else this.flying = false;
    p.flying = this.flying;

    // Focus (monk self-buff): speed, glow, and timer.
    if (this.focusT > 0) {
      this.focusT -= dt;
      p.moveSpeed = this.baseMoveSpeed * (1 + (b.flags.focusSpeed ?? 0));
      p.sprite.setTint(0xffe082);
      this.focusFxT -= dt;
      if (this.focusFxT <= 0) {
        this.focusFxT = 0.12;
        this.fx.burst(p.x, p.y, 0xffd54f, 2, 0.5);
      }
      if (this.focusT <= 0) {
        p.moveSpeed = this.baseMoveSpeed;
        p.sprite.clearTint();
      }
    }

    // Basic attack fires on its own whenever an enemy is in reach (attack key still works too).
    this.attackT -= dt;
    let auto = false;
    if (this.attackT <= 0 && !p.frozen && !input.attackHeld) {
      const e = this.attacks.nearestEnemy(p.x, p.y, this.autoRange);
      if (e && Math.abs(e.y - p.y) < Math.max(140, this.autoRange * 0.6)) {
        auto = true;
        // Turn to face the target unless the player is steering.
        if (input.moveX === 0 && Math.abs(e.x - p.x) > 8) p.facing = e.x > p.x ? 1 : -1;
      }
    }
    if ((input.attackHeld || auto) && this.attackT <= 0 && !p.frozen) {
      this.attackT = this.attackInterval;
      this.doBasic();
    }
    if (input.specialPressed && !p.frozen) this.trySpecial();

    // Triggers that tick.
    const fullHp = this.hp >= s.maxHp - 0.5;
    this.fullHpT -= dt;
    if (fullHp && this.fullHpT <= 0) {
      for (const t of b.triggers) if (t.on === 'fullHp') {
        this.fullHpT = 1.5;
        this.fireTrigger(t.component, t.power);
      }
    }

    // Thunder aura milestone.
    if (b.flags.thunderAura) {
      this.auraT -= dt;
      if (this.auraT <= 0) {
        this.auraT = 1;
        const r = 210 * s.area;
        for (const e of this.enemies.list) {
          if (!e.active || Math.hypot(e.x - p.x, e.y - p.y) > r + e.radius) continue;
          this.attacks.line(p.x, p.y, e.x, e.y, ELEMENT_COLORS.lightning);
          this.hitEnemy(e, this.packet(0.6 * b.flags.thunderAura, 'aura', { ...noElements(), lightning: 1 }));
        }
        this.attacks.flash({ kind: 'circle', x: p.x, y: p.y, r, a0: 0, a1: 0, life: 0.2, total: 0.2, color: ELEMENT_COLORS.lightning, width: 2 });
      }
    }

    // Minotaur: dashing into enemies hurts them.
    if (b.flags.minotaur && Math.abs(p.body.velocity.x) > 100) {
      for (const e of this.enemies.list) {
        if (!e.active) continue;
        if (Math.abs(e.x - p.x) > e.radius + p.body.halfWidth + 6 || Math.abs(e.y - p.y) > e.radius + p.body.halfHeight) continue;
        if ((this.minoCd.get(e) ?? 0) > this.time) continue;
        this.minoCd.set(e, this.time + 0.35);
        this.hitEnemy(e, { ...this.packet(0.8 * b.flags.minotaur, 'contact'), knock: 2.5 });
      }
    }

    // Kill streak decays.
    if (this.rushT > 0) {
      this.rushT -= dt;
      if (this.rushT <= 0) this.rushStacks = 0;
    }
    if (this.rushStacks > 0) p.moveSpeed = Math.max(p.moveSpeed, this.baseMoveSpeed * (1 + 0.02 * this.rushStacks));
    else if (this.focusT <= 0) p.moveSpeed = this.baseMoveSpeed;
    this.updatePets(dt);

    // Companion follows.
    if (this.companion) {
      const tx = p.x - p.facing * 50;
      const ty = p.y - 60;
      this.compX += (tx - this.compX) * Math.min(1, dt * 6);
      this.compY += (ty - this.compY) * Math.min(1, dt * 6);
      this.companion.setPosition(this.compX, this.compY + Math.sin(this.time * 4) * 6).setRotation(this.time * 2);
    }

    this.attacks.updateOrbit(dt, b, p.x, p.y);
    this.attacks.update(dt);
    // DPS window (last 5 s)
    const w = this.stats.dpsWindow;
    while (w.length && w[0][0] < this.time - 5) w.shift();
  }

  get dps(): number {
    let sum = 0;
    for (const [, d] of this.stats.dpsWindow) sum += d;
    return sum / 5;
  }

  private packet(mul: number, source: HitPacket['source'], elements = this.build.basic.elements): HitPacket {
    return {
      damage: this.build.stats.damage * mul, elements, knock: 1, fromX: this.player.x, canChain: true, canSplit: false, explode: 0, source,
    };
  }

  private doBasic(): void {
    const p = this.player;
    const b = this.build;
    if (b.swingAnim) p.swing(Math.min(0.2, this.attackInterval * 0.8));
    else p.recoil();
    this.fx.sfx('swing');
    this.attacks.fireSlot(b.basic, b, p.x, p.y, p.facing, p.feetY, 'basic', this.power);
    if (this.companion) {
      this.attacks.fireSlot(b.basic, b, this.compX, this.compY, p.facing, this.compY + 30, 'companion', 0.4 * b.flags.companion * this.power);
    }
    this.attackCount++;
    for (const t of b.triggers) {
      if (t.on === 'nthAttack' && t.n > 0 && this.attackCount % t.n === 0) this.fireTrigger(t.component, t.power);
    }
  }

  trySpecial(): boolean {
    const b = this.build;
    if (this.specialCharges <= 0 || !this.canAffordSpecial) return false;
    this.mp -= b.special.manaCost;
    this.specialCharges--;
    if (this.specialCd <= 0) this.specialCd = b.special.cooldown;
    if (b.flags.focus) {
      this.enterFocus();
      return true;
    }
    if (b.flags.weaponSwap && this.events.onSwap) {
      // Swap first, then strike with the new weapon's own swap attack.
      this.events.onSwap();
      return this.castSpecial(this.build);
    }
    return this.castSpecial(b);
  }

  private castSpecial(b: Build): boolean {
    const p = this.player;
    const cast = () => {
      if (b.swingAnim) p.swing(0.32, true);
      else p.recoil();
      this.attacks.fireSlot(b.special, b, p.x, p.y, p.facing, p.feetY, 'special', this.power);
      if (b.special.alsoBasic) this.attacks.fireSlot(b.basic, b, p.x, p.y, p.facing, p.feetY, 'special', this.power);
      if (b.flags.meteor) {
        this.attacks.fireComponent(COMPONENTS.meteor, b.flags.meteor, b.special, b, p.x, p.y, p.facing, p.feetY, 'special', this.power);
      }
    };
    cast();
    if (b.flags.blinkDash) p.startDash(0.14);
    // Cleric: specials heal.
    if (b.flags.healCast) {
      this.hp = Math.min(b.stats.maxHp, this.hp + b.stats.maxHp * Math.min(0.6, b.flags.healCast));
      this.fx.burst(p.x, p.y, 0x9cff9c, 14, 1);
    }
    this.fx.sfx('special');
    if (b.special.doubleCast > 0 && Math.random() < b.special.doubleCast) this.scene.time.delayedCall(180, cast);
    return true;
  }

  /** Monk special: a timed self-buff (damage + speed), with milestone extras. */
  private enterFocus(): void {
    const b = this.build;
    const p = this.player;
    this.focusT = b.flags.focusDur ?? 4;
    this.focusFxT = 0;
    if (b.flags.blinkDash) p.startDash(0.14);
    if (b.flags.focusHeal) this.hp = Math.min(b.stats.maxHp, this.hp + b.stats.maxHp * 0.35);
    if (b.flags.focusNova) {
      const r = 230 * b.stats.area;
      this.attacks.arcHit(p.x, p.y, r, 0, Math.PI * 2, { ...this.packet(2.2 * this.power, 'special'), knock: 2.5 });
      this.attacks.flash({ kind: 'circle', x: p.x, y: p.y, r, a0: 0, a1: 0, life: 0.3, total: 0.3, color: 0xffd54f, width: 5 });
      this.scene.cameras.main.shake(110, 0.005);
    }
    this.attacks.flash({ kind: 'circle', x: p.x, y: p.y, r: 60, a0: 0, a1: 0, life: 0.25, total: 0.25, color: 0xffe082, width: 4 });
    this.fx.burst(p.x, p.y, 0xffd54f, 16, 1.1);
    this.fx.sfx('special');
  }

  /** Fire a single component from a trigger. */
  fireTrigger(component: string, power: number): void {
    const def = COMPONENTS[component];
    if (!def) return;
    const p = this.player;
    const b = this.build;
    this.attacks.fireComponent(def, 1, b.basic, b, p.x, p.y, p.facing, p.feetY, 'trigger', power);
  }

  /** Ground pound landing: shockwaves both ways plus a burst around you. */
  onPound(x: number, feetY: number): void {
    const b = this.build;
    const lv = b.flags.groundPound ?? 1;
    const power = 1.3 + 0.4 * (lv - 1);
    this.attacks.arcHit(x, feetY - 20, 140 * b.stats.area, Math.PI, Math.PI * 2, { ...this.packet(power, 'trigger'), knock: 2 });
    this.attacks.flash({ kind: 'circle', x, y: feetY - 10, r: 140 * b.stats.area, a0: 0, a1: 0, life: 0.25, total: 0.25, color: 0xffe0a0, width: 4 });
    for (const dir of [1, -1] as const) this.attacks.fireComponent(COMPONENTS.shockwave, 1, b.basic, b, x, feetY - 20, dir, feetY, 'trigger', power * 0.7);
    this.scene.cameras.main.shake(120, 0.006);
    this.fx.burst(x, feetY, 0xffe0a0, 14, 1.2);
  }

  onJump(): void {
    for (const t of this.build.triggers) if (t.on === 'jump') this.fireTrigger(t.component, t.power);
  }

  /** Apply a hit: crit, damage, on-hit elements, knockback, lifesteal. */
  hitEnemy(e: Enemy, p: HitPacket): void {
    if (!e.active) return;
    const s = this.build.stats;
    const f = this.build.flags;
    let mult = 1;
    let crit = Math.random() < s.critChance;
    // Rogue sneak attack: the first blow on an unhurt enemy always crits and hits much harder.
    if (f.sneak && e.hp >= e.maxHp * 0.999) {
      crit = true;
      mult *= 1 + f.sneak;
    }
    // Execute: bonus damage to badly wounded enemies.
    if (f.execute && e.hp < e.maxHp * 0.3) mult *= 1 + f.execute;
    // Hexed enemies take extra damage from everything.
    if (e.st.hexT > 0) mult *= 1 + e.st.hexPct;
    if (f.hex && (p.source === 'special' || (f.hexBasic && p.source === 'basic'))) {
      e.st.hexT = 4 + (f.hexDur ?? 0);
      e.st.hexPct = Math.max(e.st.hexPct, f.hex);
    }
    const dmg = p.damage * mult * (crit ? 1 + s.critDamage : 1) * (0.92 + Math.random() * 0.16);
    const el = Attacks.mainElement(p.elements);
    e.flashT = ENEMY.hitFlash;
    if (p.knock > 0 && e.def.behavior !== 'boss') e.kb = Math.sign(e.x - p.fromX || 1) * ENEMY.enemyKnockback * 4 * p.knock;
    this.applyElements(e, p, dmg);
    if (el !== 'none' && el !== 'holy') this.fx.status(el, e.x, e.y, 3);
    if (s.lifesteal > 0) this.hp = Math.min(s.maxHp, this.hp + dmg * s.lifesteal);
    this.applyDamage(e, dmg, crit, el === 'none' ? '#ffffff' : '#' + ELEMENT_COLORS[el].toString(16).padStart(6, '0'), true);
  }

  private applyElements(e: Enemy, p: HitPacket, dmg: number): void {
    const el = p.elements;
    const st = e.st;
    if (el.fire > 0) {
      st.burnDps = Math.max(st.burnDps * (st.burnT > 0 ? 1 : 0), dmg * 0.22 * el.fire);
      st.burnT = 3;
    }
    if (el.ice > 0) {
      st.slowPct = Math.min(0.7, 0.25 + 0.1 * (el.ice - 1));
      st.slowT = 2;
    }
    if (el.poison > 0) {
      st.poisonStacks = Math.min(30, st.poisonStacks + Math.ceil(el.poison));
      st.poisonDps = Math.max(st.poisonDps, dmg * 0.06);
      st.poisonT = 4;
    }
    if (el.void > 0) {
      st.pullT = 0.5 + 0.15 * el.void;
      st.pullX = this.player.x + this.player.facing * 70;
      st.pullY = this.player.y;
    }
    if (el.lightning > 0 && p.canChain) {
      const chains = Math.min(4, Math.ceil(el.lightning));
      const done = new Set<Enemy>([e]);
      let from = e;
      for (let i = 0; i < chains; i++) {
        const next = this.attacks.nearestEnemy(from.x, from.y, 230, 'nearest', done);
        if (!next) break;
        done.add(next);
        this.attacks.line(from.x, from.y, next.x, next.y, ELEMENT_COLORS.lightning);
        const chained = { ...p, damage: dmg * 0.45 * Math.pow(el.lightning, 0.6), canChain: false, knock: 0, explode: 0 };
        this.hitEnemy(next, chained);
        from = next;
      }
    }
  }

  applyDamage(e: Enemy, dmg: number, crit: boolean, color: string, showBar: boolean, numWindow?: number): void {
    if (!e.active || dmg <= 0) return;
    e.hp -= dmg;
    if (showBar) e.showBar = true;
    this.stats.damageDealt += dmg;
    this.stats.dpsWindow.push([this.time, dmg]);
    if (this.stats.dpsWindow.length > 2000) this.stats.dpsWindow.splice(0, 500);
    this.fx.damage(numWindow ? (e.st as object) : e, e.x, e.y - e.radius - 14, dmg, crit, color, numWindow);
    if (e.hp <= 0) this.killEnemy(e);
  }

  private killEnemy(e: Enemy): void {
    const color = e.img.tintTopLeft;
    this.fx.burst(e.x, e.y, color === 0xffffff ? 0xffffff : color, e.def.behavior === 'boss' ? 40 : 10, e.def.behavior === 'boss' ? 2 : 1);
    this.fx.sfx('kill');
    this.stats.kills++;
    const holy = Math.max(this.build.basic.elements.holy, this.build.special.elements.holy);
    if (holy > 0) {
      this.hp = Math.min(this.build.stats.maxHp, this.hp + this.build.stats.maxHp * 0.015 * holy);
      this.fx.status('holy', this.player.x, this.player.y, 6);
    }
    this.events.onKill(e);
    this.enemies.remove(e);
    for (const t of this.build.triggers) if (t.on === 'kill') this.fireTriggerAt(t.component, t.power, e.x, e.y);
  }

  private fireTriggerAt(component: string, power: number, x: number, y: number): void {
    const def = COMPONENTS[component];
    if (!def) return;
    const b = this.build;
    this.attacks.fireComponent(def, 1, b.basic, b, x, y, this.player.facing, y + 20, 'trigger', power);
  }

  hurtPlayer(raw: number, fromX: number): void {
    const p = this.player;
    if (p.invulnTimer > 0 || this.dead || p.frozen) return;
    // Evasion: dodge the hit outright (capped at 60%).
    if (this.build.flags.evasion && Math.random() < Math.min(0.6, this.build.flags.evasion)) {
      p.invulnTimer = 0.35;
      this.fx.burst(p.x, p.y, 0xb0bec5, 8, 0.8);
      this.fx.damage(p, p.x, p.y - 40, 0, false, '#b0bec5');
      return;
    }
    const def = this.build.stats.defense * (this.focusActive && this.build.flags.focusGuard ? 2 : 1);
    const dmg = Math.max(PLAYER.minDamageTaken, raw - def);
    this.hp -= dmg;
    p.invulnTimer = PLAYER.invulnAfterHit;
    const dir = Math.sign(p.x - fromX) || 1;
    p.body.setVelocity(dir * ENEMY.playerKnockback, -240);
    p.knockT = 0.18;
    this.fx.damage(p, p.x, p.y - 40, dmg, false, '#ff6b6b');
    this.fx.sfx('hurt');
    this.scene.cameras.main.shake(90, 0.004);
    for (const t of this.build.triggers) if (t.on === 'hurt') this.fireTrigger(t.component, t.power);
    if (this.hp <= 0) {
      this.hp = 0;
      this.dead = true;
      this.focusT = 0;
      p.moveSpeed = this.baseMoveSpeed;
      p.sprite.clearTint();
      this.events.onPlayerDeath();
    }
  }

  clearLevel(): void {
    this.attacks.clear();
    this.minoCd.clear();
  }
}

export const noElements = (): Record<ElementId, number> => Object.fromEntries(ELEMENTS.map((e) => [e, 0])) as Record<ElementId, number>;

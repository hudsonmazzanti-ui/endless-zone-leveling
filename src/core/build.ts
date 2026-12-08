/**
 * Turns a Character (kit + level + list of taken upgrades) into a Build: final stats and the
 * two attack slots. Upgrades are declarative effect lists, applied in order. Nothing is ever
 * removed: every effect only adds a component, stacks one, or raises a number.
 */
import type { Character } from './character';
import { cloneStats, type StatBlock } from './stats';
import { KITS, type KitAttack, unlockedKits } from '../data/kits';
import { UPGRADE_BY_ID, type Effect } from '../data/upgrades';
import { STACKING } from '../data/balance';

export type ElementId = 'fire' | 'ice' | 'lightning' | 'poison' | 'void' | 'holy';
export const ELEMENTS: ElementId[] = ['fire', 'ice', 'lightning', 'poison', 'void', 'holy'];

export interface SlotMods {
  size: number; // multiplier
  count: number; // extra copies fired in a fan
  pierce: number; // enemies a projectile passes through
  bounce: number; // ricochets to another enemy
  split: number; // shards spawned on hit
  homing: number; // turn strength
  range: number; // multiplier
  speed: number; // projectile speed multiplier
  explode: number; // explosion radius bonus (0 = none)
  trail: number; // damaging trail strength (0 = none)
  damage: number; // slot damage multiplier
}

export interface SlotSpec {
  components: Record<string, number>; // component id -> stack count
  mods: SlotMods;
  elements: Record<ElementId, number>; // element level (0 = none)
  manaCost: number;
  cooldown: number;
  charges: number;
  doubleCast: number; // chance 0..1 to fire twice
  alsoBasic: boolean; // special also fires every basic component
  twin: boolean; // every component fires twice, mirrored
}

export type TriggerOn = 'kill' | 'hurt' | 'jump' | 'nthAttack' | 'fullHp';
export interface Trigger {
  on: TriggerOn;
  component: string; // component fired
  power: number; // damage multiplier
  n: number; // for nthAttack / cooldown seconds for fullHp
}

export interface Build {
  kitId: string;
  weapon: string; // weapon visual id
  attackInterval: number; // base seconds between basic attacks
  swingAnim: boolean;
  stats: StatBlock;
  basic: SlotSpec;
  special: SlotSpec;
  triggers: Trigger[];
  flags: Record<string, number>; // milestone flags: minotaur, flight, meteor, thunderAura, companion, berserker
}

const emptyMods = (): SlotMods => ({
  size: 1, count: 0, pierce: 0, bounce: 0, split: 0, homing: 0, range: 1, speed: 1, explode: 0, trail: 0, damage: 1,
});
const emptyElements = (): Record<ElementId, number> => ({ fire: 0, ice: 0, lightning: 0, poison: 0, void: 0, holy: 0 });

function slotFromKit(k: KitAttack): SlotSpec {
  const comps: Record<string, number> = {};
  for (const c of k.components) comps[c] = (comps[c] ?? 0) + 1;
  return {
    components: comps, mods: { ...emptyMods(), ...(k.mods ?? {}) }, elements: { ...emptyElements(), ...(k.elements ?? {}) }, manaCost: k.manaCost,
    cooldown: k.cooldown, charges: 1, doubleCast: 0, alsoBasic: false, twin: !!k.twin,
  };
}

/** Diminishing returns: the k-th copy (0-based) of the same piece gives DR^k of its rolled value. */
export const diminish = (value: number, k: number): number => value * Math.pow(STACKING.diminish, k);

/** Soft cap: past `cap`, extra value only counts at `rate`. */
export const softCap = (v: number, cap: number, rate = STACKING.softCapRate): number => (v <= cap ? v : cap + (v - cap) * rate);

/** The kit whose weapon is in hand: the active (unlocked) one, else the starting kit. */
export function activeKitOf(c: Character) {
  const start = KITS[c.classId] ? c.classId : 'warrior';
  const a = c.activeKit;
  return KITS[a && weaponsOf(c).includes(a) ? a : start];
}

/** Weapons this character can swap between (Weaponmaster unlocks them all). */
export function weaponsOf(c: Character): string[] {
  const start = KITS[c.classId] ? c.classId : 'warrior';
  return unlockedKits(start, c.level, c.upgrades.some((u) => u.id === 'sub_weaponmaster'));
}

export function computeBuild(c: Character): Build {
  // Stats come from the starting kit; the weapon in hand (warrior swaps) sets the attacks.
  const base = KITS[c.classId] ?? KITS.warrior;
  const kit = activeKitOf(c);
  const stats = cloneStats(base.baseStats);
  const lv = c.level - 1;
  for (const [k, v] of Object.entries(base.growthPerLevel)) stats[k as keyof StatBlock] += (v as number) * lv;

  const build: Build = {
    kitId: kit.id,
    weapon: kit.weapon,
    attackInterval: kit.attackInterval,
    swingAnim: kit.swingAnim,
    stats,
    basic: slotFromKit(kit.basic),
    special: slotFromKit(kit.special),
    triggers: [],
    flags: { ...(kit.flags ?? {}) },
  };

  const pct: Partial<Record<keyof StatBlock, number>> = {};
  const copies: Record<string, number> = {};
  for (const taken of c.upgrades) {
    const piece = UPGRADE_BY_ID[taken.id];
    if (!piece) continue; // removed piece in an old save: ignore safely
    const k = copies[taken.id] ?? 0;
    copies[taken.id] = k + 1;
    for (const eff of piece.effects) applyEffect(build, pct, eff, taken.rolls, piece.unique ? 0 : k);
  }
  for (const [key, p] of Object.entries(pct)) {
    const cap = STACKING.statPctSoftCap[key as keyof StatBlock] ?? STACKING.defaultPctSoftCap;
    stats[key as keyof StatBlock] *= 1 + softCap(p as number, cap);
  }
  // Hard caps for stats that would break the game.
  stats.critChance = Math.min(stats.critChance, STACKING.critChanceCap);
  stats.lifesteal = Math.min(stats.lifesteal, STACKING.lifestealCap);
  stats.attackSpeed = Math.min(stats.attackSpeed, STACKING.attackSpeedCap);
  stats.moveSpeed = Math.min(stats.moveSpeed, STACKING.moveSpeedCap);
  stats.jumpPower = Math.min(stats.jumpPower, STACKING.jumpPowerCap);
  for (const s of [build.basic, build.special]) {
    s.mods.count = Math.min(s.mods.count, STACKING.countCap);
    s.cooldown = Math.max(STACKING.minCooldown, s.cooldown);
    s.manaCost = Math.max(0, s.manaCost);
    s.doubleCast = Math.min(s.doubleCast, 0.9);
  }
  if (build.flags.minotaur) {
    stats.maxHp *= 1.5;
    stats.defense += 3 * build.flags.minotaur;
  }
  // Druid: grows into a beast. One stage every 10 levels plus Primal upgrades, up to 6.
  if (build.flags.druid) {
    const stage = Math.min(6, Math.floor(c.level / 10) + (build.flags.beastBonus ?? 0));
    build.flags.beastStage = stage;
    if (stage > 0) {
      stats.maxHp *= 1 + 0.22 * stage;
      stats.damage *= 1 + 0.14 * stage;
      stats.defense += 2.5 * stage;
      stats.area *= 1 + 0.06 * stage;
      // Claws join the thorns, and get stronger every stage.
      build.basic.components.claw = (build.basic.components.claw ?? 0) + stage;
      build.special.components.shockwave = (build.special.components.shockwave ?? 0) + Math.floor(stage / 2);
    }
  }
  return build;
}

const rollOf = (rolls: Record<string, number>, key: string | number | undefined): number =>
  typeof key === 'number' ? key : key !== undefined ? (rolls[key] ?? 0) : 0;

function slotsFor(b: Build, slot: 'basic' | 'special' | 'both'): SlotSpec[] {
  return slot === 'both' ? [b.basic, b.special] : [b[slot]];
}

function applyEffect(b: Build, pct: Partial<Record<keyof StatBlock, number>>, e: Effect, rolls: Record<string, number>, k: number): void {
  const v = diminish(rollOf(rolls, 'value' in e ? e.value : undefined), k);
  switch (e.op) {
    case 'statFlat':
      b.stats[e.stat] += v;
      break;
    case 'statPct':
      pct[e.stat] = (pct[e.stat] ?? 0) + v;
      break;
    case 'component':
      for (const s of slotsFor(b, e.slot)) s.components[e.component] = (s.components[e.component] ?? 0) + 1;
      break;
    case 'mod':
      for (const s of slotsFor(b, e.slot)) {
        if (e.mod === 'size' || e.mod === 'range' || e.mod === 'speed' || e.mod === 'damage') s.mods[e.mod] *= 1 + v;
        else s.mods[e.mod] += v;
      }
      break;
    case 'element':
      for (const s of slotsFor(b, e.slot)) s.elements[e.element] += v;
      break;
    case 'special':
      if (e.field === 'cooldown') b.special.cooldown *= 1 - Math.min(0.6, v);
      else if (e.field === 'manaCost') b.special.manaCost *= 1 - Math.min(0.7, v);
      else if (e.field === 'charges') b.special.charges += v;
      else if (e.field === 'doubleCast') b.special.doubleCast += v;
      else if (e.field === 'alsoBasic') b.special.alsoBasic = true;
      break;
    case 'twin':
      b.basic.twin = true;
      break;
    case 'trigger':
      b.triggers.push({ on: e.on, component: e.component, power: v || 1, n: e.n ?? 0 });
      break;
    case 'flag':
      b.flags[e.flag] = (b.flags[e.flag] ?? 0) + 1;
      break;
    case 'flagAdd':
      b.flags[e.flag] = (b.flags[e.flag] ?? 0) + v;
      break;
  }
}

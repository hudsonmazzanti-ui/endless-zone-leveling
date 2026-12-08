/**
 * Class starting kits. A new class = a new entry here: base stats, per-level growth,
 * and the starting components of the basic attack and special.
 */
import type { StatBlock } from '../core/stats';
import type { SlotMods } from '../core/build';

export type WeaponId = 'sword' | 'spear' | 'axe' | 'daggers' | 'hammer' | 'bow' | 'staff' | 'fists';
export type ClassId = 'warrior' | 'archer' | 'wizard' | 'brawler';

/** Classes group starting kits (weapons). Class-only upgrades list the class in `classes`. */
export const CLASSES: Record<ClassId, { name: string; blurb: string; kits: string[] }> = {
  warrior: { name: 'Warrior', blurb: 'Tough melee fighter. Pick a weapon.', kits: ['warrior', 'spear', 'axe', 'daggers', 'hammer'] },
  archer: { name: 'Archer', blurb: 'Fast ranged shots and arrow volleys.', kits: ['bow'] },
  wizard: { name: 'Wizard', blurb: 'Seeking magic bolts and an arcane nova. Fragile, lots of mana.', kits: ['staff'] },
  brawler: { name: 'Monk', blurb: 'Fast, aggressive and hard to hurt, but fragile. Special: Focus, a self-buff.', kits: ['fists'] },
};
export const CLASS_ORDER: ClassId[] = ['warrior', 'archer', 'wizard', 'brawler'];

export interface KitAttack {
  components: string[]; // component ids from data/components.ts
  manaCost: number;
  cooldown: number; // seconds (special only; basic uses attack interval)
  mods?: Partial<SlotMods>; // starting modifiers (e.g. a fan of 5 knives)
  twin?: boolean; // fires both directions from the start
}

export interface ClassKit {
  id: string;
  name: string;
  weapon: WeaponId; // weapon drawn in the player's hand and used by "thrown copy"
  blurb: string; // one line for the create screen
  attackInterval: number; // seconds between basic attacks at attack speed 1
  swingAnim: boolean; // animate a melee swing on basic attack (off for the bow)
  weaponNoun: string; // used in generated attack names ("Blade")
  specialNoun: string;
  baseStats: StatBlock;
  growthPerLevel: Partial<StatBlock>; // small automatic growth every level-up
  classId: ClassId;
  flags?: Record<string, number>; // built-in abilities (e.g. the brawler's dash on special)
  basic: KitAttack;
  special: KitAttack;
}

const BASE: StatBlock = {
  maxHp: 100, hpRegen: 1.5, maxMana: 50, manaRegen: 3, damage: 12, defense: 0, moveSpeed: 1, attackSpeed: 1,
  jumpPower: 1, critChance: 0.05, critDamage: 0.5, lifesteal: 0, area: 1,
};
const GROWTH: Partial<StatBlock> = { maxHp: 12, damage: 2.0, maxMana: 3, hpRegen: 0.15, manaRegen: 0.08, defense: 0.25 };

export const KIT_ORDER = ['warrior', 'spear', 'axe', 'daggers', 'hammer', 'bow', 'staff', 'fists'];
export const classOfKit = (kitId: string): ClassId => KITS[kitId]?.classId ?? 'warrior';

export const KITS: Record<string, ClassKit> = {
  warrior: {
    id: 'warrior',
    classId: 'warrior',
    name: 'Sword',
    weapon: 'sword',
    blurb: 'Balanced arcs in front; special sweeps both sides',
    attackInterval: 0.36,
    swingAnim: true,
    weaponNoun: 'Blade',
    specialNoun: 'Sweep',
    baseStats: {
      maxHp: 100,
      hpRegen: 1.5,
      maxMana: 50,
      manaRegen: 3,
      damage: 12,
      defense: 0,
      moveSpeed: 1,
      attackSpeed: 1,
      jumpPower: 1,
      critChance: 0.05,
      critDamage: 0.5,
      lifesteal: 0,
      area: 1,
    },
    growthPerLevel: { maxHp: 12, damage: 2.0, maxMana: 3, hpRegen: 0.15, manaRegen: 0.08, defense: 0.25 },
    basic: { components: ['swing'], manaCost: 0, cooldown: 0 },
    special: { components: ['sweep'], manaCost: 15, cooldown: 3.5 },
  },
  spear: {
    id: 'spear',
    classId: 'warrior',
    name: 'Spear',
    weapon: 'spear',
    blurb: 'Long, narrow thrusts; special hurls a piercing javelin',
    attackInterval: 0.4,
    swingAnim: true,
    weaponNoun: 'Lance',
    specialNoun: 'Javelin',
    baseStats: { ...BASE, maxHp: 95, damage: 13 },
    growthPerLevel: GROWTH,
    basic: { components: ['thrust'], manaCost: 0, cooldown: 0 },
    special: { components: ['javelin'], manaCost: 14, cooldown: 3 },
  },
  axe: {
    id: 'axe',
    classId: 'warrior',
    name: 'Axe',
    weapon: 'axe',
    blurb: 'Slow, heavy chops; special is a spinning whirlwind',
    attackInterval: 0.52,
    swingAnim: true,
    weaponNoun: 'Axe',
    specialNoun: 'Whirlwind',
    baseStats: { ...BASE, maxHp: 115, damage: 13, defense: 1 },
    growthPerLevel: { ...GROWTH, maxHp: 14 },
    basic: { components: ['chop'], manaCost: 0, cooldown: 0 },
    special: { components: ['whirl'], manaCost: 16, cooldown: 3.5 },
  },
  daggers: {
    id: 'daggers',
    classId: 'warrior',
    name: 'Daggers',
    weapon: 'daggers',
    blurb: 'Very fast short stabs; special throws a fan of knives',
    attackInterval: 0.2,
    swingAnim: true,
    weaponNoun: 'Fangs',
    specialNoun: 'Knives',
    baseStats: { ...BASE, maxHp: 90, damage: 8, critChance: 0.12, moveSpeed: 1.08 },
    growthPerLevel: { ...GROWTH, damage: 1.35 },
    basic: { components: ['stab'], manaCost: 0, cooldown: 0 },
    special: { components: ['knife'], manaCost: 12, cooldown: 2.5, mods: { count: 4 } },
  },
  hammer: {
    id: 'hammer',
    classId: 'warrior',
    name: 'Hammer',
    weapon: 'hammer',
    blurb: 'Crushing smashes; special quakes the ground both ways',
    attackInterval: 0.6,
    swingAnim: true,
    weaponNoun: 'Maul',
    specialNoun: 'Quake',
    baseStats: { ...BASE, maxHp: 120, damage: 15, defense: 2, moveSpeed: 0.95 },
    growthPerLevel: { ...GROWTH, maxHp: 15, defense: 0.35 },
    basic: { components: ['smash'], manaCost: 0, cooldown: 0 },
    special: { components: ['shockwave', 'aura'], manaCost: 18, cooldown: 4, twin: true, mods: { damage: 1.6 } },
  },
  bow: {
    id: 'bow',
    classId: 'archer',
    name: 'Bow',
    weapon: 'bow',
    blurb: 'Ranged arrows; special looses a piercing volley',
    attackInterval: 0.42,
    swingAnim: false,
    weaponNoun: 'Bow',
    specialNoun: 'Volley',
    baseStats: { ...BASE, maxHp: 85, damage: 10 },
    growthPerLevel: { ...GROWTH, maxHp: 10 },
    basic: { components: ['arrow'], manaCost: 0, cooldown: 0 },
    special: { components: ['arrow'], manaCost: 14, cooldown: 3, mods: { count: 4, pierce: 1, damage: 1.5 } },
  },
  staff: {
    id: 'staff',
    classId: 'wizard',
    name: 'Staff',
    weapon: 'staff',
    blurb: 'Seeking magic bolts; special is an arcane nova',
    attackInterval: 0.42,
    swingAnim: false,
    weaponNoun: 'Staff',
    specialNoun: 'Nova',
    baseStats: { ...BASE, maxHp: 80, maxMana: 90, manaRegen: 5, damage: 11 },
    growthPerLevel: { ...GROWTH, maxHp: 9, maxMana: 5, manaRegen: 0.12 },
    basic: { components: ['magicbolt'], manaCost: 0, cooldown: 0, mods: { homing: 0.6 } },
    special: { components: ['arcanenova'], manaCost: 20, cooldown: 3 },
  },
  fists: {
    id: 'fists',
    classId: 'brawler',
    name: 'Fists',
    weapon: 'fists',
    blurb: 'Lightning-fast punches. Low health but high defense and regen. Focus: a burst of damage and speed',
    attackInterval: 0.16,
    swingAnim: false,
    weaponNoun: 'Palm',
    specialNoun: 'Focus',
    baseStats: { ...BASE, maxHp: 60, hpRegen: 5, defense: 4, damage: 14, moveSpeed: 1.4, jumpPower: 1.3, manaRegen: 4, critChance: 0.1 },
    growthPerLevel: { ...GROWTH, maxHp: 7, hpRegen: 0.5, defense: 0.6, damage: 3.4 },
    basic: { components: ['palm'], manaCost: 0, cooldown: 0 },
    // Focus is a self-buff, not an attack: no components. Duration/power live in flags so upgrades can grow them.
    special: { components: [], manaCost: 10, cooldown: 9 },
    flags: { blinkDash: 1, focus: 1, focusDur: 4, focusDmg: 0.5, focusSpeed: 0.3 },
  },
};

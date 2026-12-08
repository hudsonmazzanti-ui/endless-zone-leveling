/**
 * Class starting kits. A new class = a new entry here: base stats, per-level growth,
 * and the starting components of the basic attack and special.
 */
import type { StatBlock } from '../core/stats';
import type { ElementId, SlotMods } from '../core/build';

export type WeaponId = 'sword' | 'spear' | 'axe' | 'daggers' | 'hammer' | 'bow' | 'staff' | 'fists' | 'mace' | 'tome';
export type ClassId = 'warrior' | 'archer' | 'wizard' | 'brawler' | 'druid' | 'rogue' | 'cleric' | 'warlock';

/** Classes group starting kits (weapons). Class-only upgrades list the class in `classes`. */
export const CLASSES: Record<ClassId, { name: string; blurb: string; kits: string[] }> = {
  warrior: { name: 'Warrior', blurb: 'Great-weapons fighter. Special swaps weapons with a unique strike. Unlock a new weapon every 3 levels.', kits: ['warrior', 'spear', 'axe', 'daggers', 'hammer'] },
  archer: { name: 'Archer', blurb: 'Fast ranged shots and arrow volleys.', kits: ['bow'] },
  wizard: { name: 'Wizard', blurb: 'Seeking magic bolts and an arcane nova. Fragile, lots of mana.', kits: ['staff'] },
  druid: { name: 'Druid', blurb: 'Nature magic that slowly grows into a giant beast as you level.', kits: ['druid'] },
  rogue: { name: 'Rogue', blurb: 'Fast blades, huge crits. Sneak Attack: first hit on an unhurt enemy always crits for big damage. Special: shadow step + knife fan.', kits: ['rogue'] },
  cleric: { name: 'Cleric', blurb: 'Holy mace and heavy armor. Special: Spirit Guardians, a holy blast that heals you.', kits: ['cleric'] },
  warlock: { name: 'Warlock', blurb: 'Eldritch blasts and a dark pact. Special Hex curses enemies so they take extra damage.', kits: ['warlock'] },
  brawler: { name: 'Monk', blurb: 'Fast, aggressive and hard to hurt, but fragile. Special: Focus, a self-buff.', kits: ['fists'] },
};
export const CLASS_ORDER: ClassId[] = ['warrior', 'archer', 'wizard', 'brawler', 'druid', 'rogue', 'cleric', 'warlock'];

export interface KitAttack {
  components: string[]; // component ids from data/components.ts
  manaCost: number;
  cooldown: number; // seconds (special only; basic uses attack interval)
  mods?: Partial<SlotMods>; // starting modifiers (e.g. a fan of 5 knives)
  twin?: boolean; // fires both directions from the start
  elements?: Partial<Record<ElementId, number>>; // starting elements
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
const GROWTH: Partial<StatBlock> = { maxHp: 13, damage: 2.8, maxMana: 3, hpRegen: 0.2, manaRegen: 0.08, defense: 0.25 };

export const KIT_ORDER = ['warrior', 'spear', 'axe', 'daggers', 'hammer', 'bow', 'staff', 'fists', 'druid', 'rogue', 'cleric', 'warlock'];
export const classOfKit = (kitId: string): ClassId => KITS[kitId]?.classId ?? 'warrior';

/** Warriors unlock another weapon every few levels (their special swaps between them). */
export const WEAPON_UNLOCK_EVERY = 3;

/** Weapons this character can use: the starting one first, then the class's others in order. */
export function unlockedKits(startKit: string, level: number, all = false): string[] {
  const kits = CLASSES[classOfKit(startKit)].kits;
  if (kits.length < 2) return [startKit];
  const order = [startKit, ...kits.filter((k) => k !== startKit)];
  if (all) return order;
  return order.slice(0, Math.min(order.length, 1 + Math.floor(level / WEAPON_UNLOCK_EVERY)));
}

export const KITS: Record<string, ClassKit> = {
  warrior: {
    id: 'warrior',
    classId: 'warrior',
    name: 'Sword',
    weapon: 'sword',
    blurb: 'Balanced arcs in front; special sweeps both sides',
    attackInterval: 0.3,
    swingAnim: true,
    weaponNoun: 'Blade',
    specialNoun: 'Sweep',
    baseStats: {
      maxHp: 130,
      hpRegen: 2.5,
      maxMana: 50,
      manaRegen: 3,
      damage: 16,
      defense: 3,
      moveSpeed: 1.1,
      attackSpeed: 1,
      jumpPower: 1,
      critChance: 0.05,
      critDamage: 0.5,
      lifesteal: 0,
      area: 1,
    },
    growthPerLevel: { maxHp: 16, damage: 3.5, maxMana: 3, hpRegen: 0.25, manaRegen: 0.08, defense: 0.5 },
    basic: { components: ['swing'], manaCost: 0, cooldown: 0 },
    special: { components: ['sweep'], manaCost: 8, cooldown: 1.6 },
    flags: { weaponSwap: 1 },
  },
  spear: {
    id: 'spear',
    classId: 'warrior',
    name: 'Spear',
    weapon: 'spear',
    blurb: 'Long, narrow thrusts; special hurls a piercing javelin',
    attackInterval: 0.34,
    swingAnim: true,
    weaponNoun: 'Lance',
    specialNoun: 'Javelin',
    baseStats: { ...BASE, maxHp: 125, damage: 17, defense: 3, moveSpeed: 1.1 },
    growthPerLevel: { ...GROWTH, maxHp: 15, defense: 0.5, damage: 3.4 },
    basic: { components: ['thrust'], manaCost: 0, cooldown: 0 },
    special: { components: ['javelin'], manaCost: 8, cooldown: 1.6 },
    flags: { weaponSwap: 1 },
  },
  axe: {
    id: 'axe',
    classId: 'warrior',
    name: 'Axe',
    weapon: 'axe',
    blurb: 'Slow, heavy chops; special is a spinning whirlwind',
    attackInterval: 0.44,
    swingAnim: true,
    weaponNoun: 'Axe',
    specialNoun: 'Whirlwind',
    baseStats: { ...BASE, maxHp: 145, damage: 18, defense: 4, moveSpeed: 1.05 },
    growthPerLevel: { ...GROWTH, maxHp: 17, defense: 0.5, damage: 3.6 },
    basic: { components: ['chop'], manaCost: 0, cooldown: 0 },
    special: { components: ['whirl'], manaCost: 8, cooldown: 1.6 },
    flags: { weaponSwap: 1 },
  },
  daggers: {
    id: 'daggers',
    classId: 'warrior',
    name: 'Daggers',
    weapon: 'daggers',
    blurb: 'Very fast short stabs; special throws a fan of knives',
    attackInterval: 0.17,
    swingAnim: true,
    weaponNoun: 'Fangs',
    specialNoun: 'Knives',
    baseStats: { ...BASE, maxHp: 115, damage: 11, defense: 2, critChance: 0.15, moveSpeed: 1.2 },
    growthPerLevel: { ...GROWTH, maxHp: 14, damage: 2.5, defense: 0.4 },
    basic: { components: ['stab'], manaCost: 0, cooldown: 0 },
    special: { components: ['knife'], manaCost: 8, cooldown: 1.6, mods: { count: 4 } },
    flags: { weaponSwap: 1 },
  },
  hammer: {
    id: 'hammer',
    classId: 'warrior',
    name: 'Hammer',
    weapon: 'hammer',
    blurb: 'Crushing smashes; special quakes the ground both ways',
    attackInterval: 0.5,
    swingAnim: true,
    weaponNoun: 'Maul',
    specialNoun: 'Quake',
    baseStats: { ...BASE, maxHp: 155, damage: 20, defense: 5, moveSpeed: 1.0 },
    growthPerLevel: { ...GROWTH, maxHp: 18, defense: 0.6, damage: 3.7 },
    basic: { components: ['smash'], manaCost: 0, cooldown: 0 },
    special: { components: ['shockwave', 'aura'], manaCost: 8, cooldown: 1.6, twin: true, mods: { damage: 1.6 } },
    flags: { weaponSwap: 1 },
  },
  bow: {
    id: 'bow',
    classId: 'archer',
    name: 'Bow',
    weapon: 'bow',
    blurb: 'Ranged arrows; special looses a piercing volley',
    attackInterval: 0.36,
    swingAnim: false,
    weaponNoun: 'Bow',
    specialNoun: 'Volley',
    baseStats: { ...BASE, maxHp: 95, damage: 14, moveSpeed: 1.15, critChance: 0.1 },
    growthPerLevel: { ...GROWTH, maxHp: 11, damage: 2.7 },
    basic: { components: ['arrow'], manaCost: 0, cooldown: 0, mods: { count: 1, range: 1.4, speed: 1.2 } },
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
    baseStats: { ...BASE, maxHp: 90, maxMana: 110, manaRegen: 7, damage: 15, area: 1.15 },
    growthPerLevel: { ...GROWTH, maxHp: 10, maxMana: 6, manaRegen: 0.15, damage: 3.0 },
    basic: { components: ['magicbolt'], manaCost: 0, cooldown: 0, mods: { homing: 0.6, explode: 1 } },
    special: { components: ['arcanenova'], manaCost: 18, cooldown: 2.5, mods: { size: 1.3 } },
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
  druid: {
    id: 'druid',
    classId: 'druid',
    name: 'Wildstaff',
    weapon: 'staff',
    blurb: 'Piercing thorns and a roaring shockwave. Every 10 levels you grow into a bigger, clawed beast',
    attackInterval: 0.34,
    swingAnim: false,
    weaponNoun: 'Thorns',
    specialNoun: 'Roar',
    baseStats: { ...BASE, maxHp: 120, hpRegen: 3, damage: 15, defense: 3, moveSpeed: 1.1, area: 1.05 },
    growthPerLevel: { ...GROWTH, maxHp: 14, damage: 3.0, defense: 0.4, hpRegen: 0.3 },
    basic: { components: ['thorn'], manaCost: 0, cooldown: 0, mods: { count: 1 } },
    special: { components: ['shockwave', 'hazard'], manaCost: 14, cooldown: 2.6, twin: true, mods: { damage: 1.4 } },
    flags: { druid: 1 },
  },
  rogue: {
    id: 'rogue',
    classId: 'rogue',
    name: 'Twin Daggers',
    weapon: 'daggers',
    blurb: 'Blinding-fast stabs with big crits. Shadow Step dashes forward and fans out poisoned knives',
    attackInterval: 0.15,
    swingAnim: true,
    weaponNoun: 'Fangs',
    specialNoun: 'Shadowstep',
    baseStats: { ...BASE, maxHp: 85, damage: 15, moveSpeed: 1.35, jumpPower: 1.15, critChance: 0.25, critDamage: 1.0 },
    growthPerLevel: { ...GROWTH, maxHp: 10, damage: 3.2 },
    basic: { components: ['stab'], manaCost: 0, cooldown: 0, mods: { size: 1.25, damage: 1.15 } },
    special: { components: ['knife'], manaCost: 10, cooldown: 2.2, mods: { count: 5, damage: 1.5 }, elements: { poison: 1 } },
    flags: { blinkDash: 1, sneak: 1.5, evasion: 0.12 },
  },
  cleric: {
    id: 'cleric',
    classId: 'cleric',
    name: 'Holy Mace',
    weapon: 'mace',
    blurb: 'Heavy holy mace blows. Spirit Guardians blasts everything around you and heals 15% HP',
    attackInterval: 0.36,
    swingAnim: true,
    weaponNoun: 'Mace',
    specialNoun: 'Guardians',
    baseStats: { ...BASE, maxHp: 145, hpRegen: 4, defense: 5, damage: 14, maxMana: 90, manaRegen: 5 },
    growthPerLevel: { ...GROWTH, maxHp: 16, damage: 3.0, defense: 0.5, hpRegen: 0.3 },
    basic: { components: ['maceblow'], manaCost: 0, cooldown: 0, elements: { holy: 1 } },
    special: { components: ['arcanenova'], manaCost: 16, cooldown: 3, mods: { size: 1.45, damage: 1.2 }, elements: { holy: 2 } },
    flags: { healCast: 0.15 },
  },
  warlock: {
    id: 'warlock',
    classId: 'warlock',
    name: 'Pact Tome',
    weapon: 'tome',
    blurb: 'Long-range eldritch blasts. Hex fires seeking curses: hexed enemies take +30% damage',
    attackInterval: 0.38,
    swingAnim: false,
    weaponNoun: 'Pact',
    specialNoun: 'Hex',
    baseStats: { ...BASE, maxHp: 95, damage: 17, maxMana: 80, manaRegen: 5, lifesteal: 0.05, critChance: 0.08 },
    growthPerLevel: { ...GROWTH, maxHp: 11, damage: 3.3, maxMana: 4 },
    basic: { components: ['eldritch'], manaCost: 0, cooldown: 0, mods: { range: 1.1 } },
    special: { components: ['eldritch', 'hazard'], manaCost: 14, cooldown: 2.4, mods: { count: 3, homing: 0.8, damage: 1.3 }, elements: { void: 1 } },
    flags: { hex: 0.3 },
  },
};

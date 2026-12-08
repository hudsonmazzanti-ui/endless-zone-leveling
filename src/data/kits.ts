/**
 * Class starting kits. A new class = a new entry here: base stats, per-level growth,
 * and the starting components of the basic attack and special.
 */
import type { StatBlock } from '../core/stats';

export interface KitAttack {
  components: string[]; // component ids from data/components.ts
  manaCost: number;
  cooldown: number; // seconds (special only; basic uses attack interval)
}

export interface ClassKit {
  id: string;
  name: string;
  weaponNoun: string; // used in generated attack names ("Blade")
  specialNoun: string;
  baseStats: StatBlock;
  growthPerLevel: Partial<StatBlock>; // small automatic growth every level-up
  basic: KitAttack;
  special: KitAttack;
}

export const KITS: Record<string, ClassKit> = {
  warrior: {
    id: 'warrior',
    name: 'Warrior',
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
};

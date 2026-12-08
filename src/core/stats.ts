/** Stat block and helpers. Pure data + math, no Phaser. */

export interface StatBlock {
  maxHp: number;
  hpRegen: number; // per second
  maxMana: number;
  manaRegen: number; // per second
  damage: number; // base damage of every hit before multipliers
  defense: number; // flat reduction per hit, floor of 1 damage taken
  moveSpeed: number; // multiplier
  attackSpeed: number; // multiplier
  jumpPower: number; // multiplier on jump velocity
  critChance: number; // 0..1
  critDamage: number; // bonus multiplier on crit (0.5 = x1.5)
  lifesteal: number; // fraction of damage healed
  area: number; // global size multiplier for attacks
}

export const STAT_KEYS: (keyof StatBlock)[] = [
  'maxHp', 'hpRegen', 'maxMana', 'manaRegen', 'damage', 'defense', 'moveSpeed',
  'attackSpeed', 'jumpPower', 'critChance', 'critDamage', 'lifesteal', 'area',
];

export const STAT_LABELS: Record<keyof StatBlock, string> = {
  maxHp: 'Max HP', hpRegen: 'HP regen/s', maxMana: 'Max mana', manaRegen: 'Mana regen/s', damage: 'Damage',
  defense: 'Defense', moveSpeed: 'Move speed', attackSpeed: 'Attack speed', jumpPower: 'Jump height',
  critChance: 'Crit chance', critDamage: 'Crit damage', lifesteal: 'Lifesteal', area: 'Attack size',
};

export const cloneStats = (s: StatBlock): StatBlock => ({ ...s });

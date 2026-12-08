import type { UpgradePiece } from '../upgrades';

/** Stat pieces. Percent values are fractions (0.12 = +12%). */
export const STAT_PIECES: UpgradePiece[] = [
  { id: 'st_maxhp', name: 'Vitality', category: 'stat', desc: '+{v}% max HP', rolls: { v: { min: 0.12, max: 0.2 } }, effects: [{ op: 'statPct', stat: 'maxHp', value: 'v' }] },
  { id: 'st_maxhp_flat', name: 'Tough Hide', category: 'stat', desc: '+{v} max HP', rolls: { v: { min: 25, max: 45, int: true } }, effects: [{ op: 'statFlat', stat: 'maxHp', value: 'v' }] },
  { id: 'st_hpregen', name: 'Regeneration', category: 'stat', desc: '+{v} HP regen/s', rolls: { v: { min: 1.5, max: 3 } }, effects: [{ op: 'statFlat', stat: 'hpRegen', value: 'v' }] },
  { id: 'st_maxmana', name: 'Deep Well', category: 'stat', desc: '+{v}% max mana', rolls: { v: { min: 0.15, max: 0.25 } }, effects: [{ op: 'statPct', stat: 'maxMana', value: 'v' }] },
  { id: 'st_manaregen', name: 'Focus', category: 'stat', desc: '+{v} mana regen/s', rolls: { v: { min: 1, max: 2 } }, effects: [{ op: 'statFlat', stat: 'manaRegen', value: 'v' }] },
  { id: 'st_damage', name: 'Might', category: 'stat', desc: '+{v}% damage', rolls: { v: { min: 0.12, max: 0.2 } }, effects: [{ op: 'statPct', stat: 'damage', value: 'v' }] },
  { id: 'st_damage_flat', name: 'Whetstone', category: 'stat', desc: '+{v} damage', rolls: { v: { min: 3, max: 6, int: true } }, effects: [{ op: 'statFlat', stat: 'damage', value: 'v' }] },
  { id: 'st_defense', name: 'Iron Skin', category: 'stat', desc: '+{v} defense', rolls: { v: { min: 2, max: 4, int: true } }, effects: [{ op: 'statFlat', stat: 'defense', value: 'v' }] },
  { id: 'st_movespeed', name: 'Swift Feet', category: 'stat', desc: '+{v}% move speed', rolls: { v: { min: 0.06, max: 0.1 } }, effects: [{ op: 'statPct', stat: 'moveSpeed', value: 'v' }] },
  { id: 'st_atkspeed', name: 'Quick Hands', category: 'stat', desc: '+{v}% attack speed', rolls: { v: { min: 0.08, max: 0.14 } }, effects: [{ op: 'statPct', stat: 'attackSpeed', value: 'v' }] },
  { id: 'st_jump', name: 'Spring Step', category: 'stat', desc: '+{v}% jump height', rolls: { v: { min: 0.06, max: 0.1 } }, effects: [{ op: 'statPct', stat: 'jumpPower', value: 'v' }], maxStacks: 5 },
  { id: 'st_crit', name: 'Keen Eye', category: 'stat', desc: '+{v}% crit chance', rolls: { v: { min: 0.04, max: 0.07 } }, effects: [{ op: 'statFlat', stat: 'critChance', value: 'v' }] },
  { id: 'st_critdmg', name: 'Brutal Strikes', category: 'stat', desc: '+{v}% crit damage', rolls: { v: { min: 0.2, max: 0.35 } }, effects: [{ op: 'statFlat', stat: 'critDamage', value: 'v' }] },
  { id: 'st_lifesteal', name: 'Leech', category: 'stat', desc: '+{v}% lifesteal', rolls: { v: { min: 0.015, max: 0.03 } }, effects: [{ op: 'statFlat', stat: 'lifesteal', value: 'v' }] },
  { id: 'st_area', name: 'Reach', category: 'stat', desc: '+{v}% attack size', rolls: { v: { min: 0.08, max: 0.14 } }, effects: [{ op: 'statPct', stat: 'area', value: 'v' }] },
];

import type { UpgradePiece } from '../upgrades';

export const SPECIAL_PIECES: UpgradePiece[] = [
  { id: 's_cooldown', name: 'Quick Recovery', category: 'modifier', slot: 'special', desc: 'Special cooldown -{v}%', rolls: { v: { min: 0.1, max: 0.16 } }, effects: [{ op: 'special', field: 'cooldown', value: 'v' }] },
  { id: 's_mana', name: 'Efficiency', category: 'modifier', slot: 'special', desc: 'Special mana cost -{v}%', rolls: { v: { min: 0.12, max: 0.2 } }, effects: [{ op: 'special', field: 'manaCost', value: 'v' }] },
  { id: 's_charge', name: 'Extra Charge', category: 'modifier', slot: 'special', desc: 'Special holds +1 charge', rolls: {}, effects: [{ op: 'special', field: 'charges', value: 1 }], maxStacks: 3 },
  { id: 's_double', name: 'Echo Cast', category: 'modifier', slot: 'special', desc: '{v}% chance to cast special twice', rolls: { v: { min: 0.2, max: 0.3 } }, effects: [{ op: 'special', field: 'doubleCast', value: 'v' }], maxStacks: 4, nameWords: { prefix: 'Echoing' } },
  { id: 's_alsobasic', name: 'Unified Strike', category: 'modifier', slot: 'special', desc: 'Special also fires every basic attack component', rolls: {}, effects: [{ op: 'special', field: 'alsoBasic', value: 1 }], unique: true, requires: ['minLevel:4'] },
];

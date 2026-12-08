import type { UpgradePiece } from '../upgrades';

/** Big, build-changing upgrades offered every 5th player level. */
export const MILESTONE_PIECES: UpgradePiece[] = [
  { id: 'ms_minotaur', name: 'Minotaur Form', category: 'milestone', desc: 'Bigger body with horns. +50% HP, +3 defense; running into enemies hurts them', rolls: {}, effects: [{ op: 'flag', flag: 'minotaur' }, { op: 'statPct', stat: 'damage', value: 0.1 }], unique: true, nameWords: { prefix: 'Minotaur' } },
  { id: 'ms_flight', name: 'Flight', category: 'milestone', desc: 'Hold Jump in the air to fly freely with the joystick (drains mana)', rolls: {}, effects: [{ op: 'flag', flag: 'flight' }], unique: true, nameWords: { prefix: 'Winged' } },
  { id: 'ms_meteor', name: 'Meteor', category: 'milestone', desc: 'Special also calls down a meteor on the nearest enemy group', rolls: {}, effects: [{ op: 'flag', flag: 'meteor' }], unique: true, nameWords: { noun: 'Meteor' } },
  { id: 'ms_twin', name: 'Twin Weapons', category: 'milestone', desc: 'Every basic attack component fires twice, mirrored', rolls: {}, effects: [{ op: 'twin' }], unique: true, nameWords: { prefix: 'Twin' } },
  { id: 'ms_thunder', name: 'Thunder Aura', category: 'milestone', desc: 'A lightning aura strikes all nearby enemies every second', rolls: {}, effects: [{ op: 'flag', flag: 'thunderAura' }], unique: true, nameWords: { prefix: 'Storm' } },
  { id: 'ms_companion', name: 'Companion', category: 'milestone', desc: 'A small star follows you and copies your basic attack at reduced damage', rolls: {}, effects: [{ op: 'flag', flag: 'companion' }], unique: true },
  { id: 'ms_berserker', name: 'Berserker', category: 'milestone', desc: 'The lower your HP, the faster and harder you hit', rolls: {}, effects: [{ op: 'flag', flag: 'berserker' }], unique: true, nameWords: { prefix: 'Berserk' } },
  { id: 'ms_arsenal', name: 'Arsenal', category: 'milestone', desc: 'Basic attack gains a bolt and a thrown copy at once', rolls: {}, effects: [{ op: 'component', slot: 'basic', component: 'bolt' }, { op: 'component', slot: 'basic', component: 'thrown' }], unique: true },
  { id: 'ms_colossus', name: 'Colossus', category: 'milestone', desc: '+{v}% size on every attack', rolls: { v: { min: 0.35, max: 0.5 } }, effects: [{ op: 'statPct', stat: 'area', value: 'v' }], maxStacks: 3, nameWords: { prefix: 'Colossal' } },
  { id: 'ms_phoenix', name: 'Phoenix Heart', category: 'milestone', desc: 'Both attacks gain fire x2 and +{v} HP regen/s', rolls: { v: { min: 4, max: 7 } }, effects: [{ op: 'element', slot: 'both', element: 'fire', value: 2 }, { op: 'statFlat', stat: 'hpRegen', value: 'v' }], unique: true, nameWords: { prefix: 'Phoenix' } },
  { id: 'ms_ascend', name: 'Ascendant', category: 'milestone', desc: '+{v}% damage and +{h}% max HP', rolls: { v: { min: 0.3, max: 0.4 }, h: { min: 0.2, max: 0.3 } }, effects: [{ op: 'statPct', stat: 'damage', value: 'v' }, { op: 'statPct', stat: 'maxHp', value: 'h' }], maxStacks: 50, weight: 4 },
  { id: 'ms_stormlord', name: 'Storm Lord', category: 'milestone', desc: 'Both attacks gain lightning x2; basic also calls a strike', rolls: {}, effects: [{ op: 'element', slot: 'both', element: 'lightning', value: 2 }, { op: 'component', slot: 'basic', component: 'skystrike' }], unique: true, nameWords: { prefix: 'Thundering' } },
];

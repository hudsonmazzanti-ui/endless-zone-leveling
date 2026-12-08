import type { UpgradePiece } from '../upgrades';

/**
 * Class-only upgrades. Each lists `classes`, so it is only offered to that class.
 * They get a higher weight so each class's own flavor shows up often.
 */
const W = 14;

const WARRIOR: UpgradePiece[] = [
  { id: 'cw_cleave', name: 'Cleave', category: 'modifier', slot: 'basic', classes: ['warrior'], weight: W, desc: 'Melee attacks +{v}% size', rolls: { v: { min: 0.2, max: 0.3 } }, effects: [{ op: 'mod', slot: 'basic', mod: 'size', value: 'v' }], nameWords: { prefix: 'Cleaving' } },
  { id: 'cw_bulwark', name: 'Bulwark', category: 'stat', classes: ['warrior'], weight: W, desc: '+{v} defense and +{h}% max HP', rolls: { v: { min: 4, max: 6, int: true }, h: { min: 0.08, max: 0.12 } }, effects: [{ op: 'statFlat', stat: 'defense', value: 'v' }, { op: 'statPct', stat: 'maxHp', value: 'h' }] },
  { id: 'cw_bloodlust', name: 'Bloodlust', category: 'stat', classes: ['warrior'], weight: W, desc: '+{v}% lifesteal', rolls: { v: { min: 0.03, max: 0.05 } }, effects: [{ op: 'statFlat', stat: 'lifesteal', value: 'v' }], maxStacks: 3 },
  { id: 'cw_whirl', name: 'Whirling Steel', category: 'component', slot: 'special', classes: ['warrior'], weight: W, desc: 'Special also spins a whirlwind', rolls: {}, effects: [{ op: 'component', slot: 'special', component: 'whirl' }], maxStacks: 3, nameWords: { noun: 'Whirlwind' } },
  { id: 'cw_execute', name: 'Executioner', category: 'stat', classes: ['warrior'], weight: W, desc: '+{v}% crit damage', rolls: { v: { min: 0.4, max: 0.6 } }, effects: [{ op: 'statFlat', stat: 'critDamage', value: 'v' }] },
  { id: 'cw_warcry', name: 'War Cry', category: 'modifier', slot: 'both', classes: ['warrior'], weight: W, desc: 'When hit: a shockwave both ways ({v}x power)', rolls: { v: { min: 1.3, max: 1.7 } }, effects: [{ op: 'trigger', on: 'hurt', component: 'shockwave', value: 'v' }], maxStacks: 2 },
];

const ARCHER: UpgradePiece[] = [
  { id: 'ca_multishot', name: 'Multishot', category: 'modifier', slot: 'basic', classes: ['archer'], weight: W, desc: 'Basic attack fires +1 arrow in a fan', rolls: {}, effects: [{ op: 'mod', slot: 'basic', mod: 'count', value: 1 }], nameWords: { prefix: 'Split' } },
  { id: 'ca_pierce', name: 'Broadhead', category: 'modifier', slot: 'basic', classes: ['archer'], weight: W, desc: 'Arrows pierce +1 enemy and deal +{v}% damage', rolls: { v: { min: 0.08, max: 0.14 } }, effects: [{ op: 'mod', slot: 'basic', mod: 'pierce', value: 1 }, { op: 'mod', slot: 'basic', mod: 'damage', value: 'v' }], nameWords: { prefix: 'Piercing' } },
  { id: 'ca_rain', name: 'Arrow Rain', category: 'component', slot: 'special', classes: ['archer'], weight: W, desc: 'Special also rains arrows on the nearest enemy', rolls: {}, effects: [{ op: 'component', slot: 'special', component: 'arrowrain' }], maxStacks: 3, nameWords: { noun: 'Rain' } },
  { id: 'ca_eagle', name: 'Eagle Eye', category: 'stat', classes: ['archer'], weight: W, desc: '+{v}% crit chance and +{r}% range', rolls: { v: { min: 0.06, max: 0.09 }, r: { min: 0.1, max: 0.15 } }, effects: [{ op: 'statFlat', stat: 'critChance', value: 'v' }, { op: 'mod', slot: 'both', mod: 'range', value: 'r' }] },
  { id: 'ca_hunter', name: "Hunter's Mark", category: 'modifier', slot: 'basic', classes: ['archer'], weight: W, desc: 'Arrows home in on enemies', rolls: {}, effects: [{ op: 'mod', slot: 'basic', mod: 'homing', value: 1 }], maxStacks: 2, nameWords: { prefix: 'Seeking' } },
  { id: 'ca_quickdraw', name: 'Quick Draw', category: 'stat', classes: ['archer'], weight: W, desc: '+{v}% attack speed', rolls: { v: { min: 0.12, max: 0.18 } }, effects: [{ op: 'statPct', stat: 'attackSpeed', value: 'v' }] },
];

const WIZARD: UpgradePiece[] = [
  { id: 'cz_fireball', name: 'Fireball', category: 'modifier', slot: 'basic', classes: ['wizard'], weight: W, desc: 'Bolts burn and explode on hit', rolls: {}, effects: [{ op: 'element', slot: 'basic', element: 'fire', value: 1 }, { op: 'mod', slot: 'basic', mod: 'explode', value: 1 }], maxStacks: 3, nameWords: { prefix: 'Blazing' } },
  { id: 'cz_chain', name: 'Chain Lightning', category: 'modifier', slot: 'basic', classes: ['wizard'], weight: W, desc: 'Bolts chain lightning and bounce +1', rolls: {}, effects: [{ op: 'element', slot: 'basic', element: 'lightning', value: 1 }, { op: 'mod', slot: 'basic', mod: 'bounce', value: 1 }], maxStacks: 3, nameWords: { prefix: 'Thundering' } },
  { id: 'cz_frostnova', name: 'Frost Nova', category: 'modifier', slot: 'special', classes: ['wizard'], weight: W, desc: 'Nova freezes (ice x2) and grows +{v}%', rolls: { v: { min: 0.15, max: 0.25 } }, effects: [{ op: 'element', slot: 'special', element: 'ice', value: 2 }, { op: 'mod', slot: 'special', mod: 'size', value: 'v' }], maxStacks: 2, nameWords: { prefix: 'Frozen' } },
  { id: 'cz_mind', name: 'Arcane Mind', category: 'stat', classes: ['wizard'], weight: W, desc: '+{v}% max mana and +{r} mana regen/s', rolls: { v: { min: 0.25, max: 0.35 }, r: { min: 1.5, max: 2.5 } }, effects: [{ op: 'statPct', stat: 'maxMana', value: 'v' }, { op: 'statFlat', stat: 'manaRegen', value: 'r' }] },
  { id: 'cz_meteor', name: 'Call Meteor', category: 'component', slot: 'special', classes: ['wizard'], weight: W, desc: 'Special also calls down a meteor', rolls: {}, effects: [{ op: 'flag', flag: 'meteor' }], unique: true, requires: ['minLevel:6', 'notFlag:meteor'], nameWords: { noun: 'Meteor' } },
  { id: 'cz_orbs', name: 'Arcane Orbit', category: 'component', slot: 'basic', classes: ['wizard'], weight: W, desc: 'An orbiting arcane blade circles you', rolls: {}, effects: [{ op: 'component', slot: 'basic', component: 'orbit' }], maxStacks: 3 },
];

const BRAWLER: UpgradePiece[] = [
  { id: 'cb_combo', name: 'Combo Finisher', category: 'modifier', slot: 'basic', classes: ['brawler'], weight: W, desc: 'Every 3rd punch: a shockwave ({v}x power)', rolls: { v: { min: 1.2, max: 1.6 } }, effects: [{ op: 'trigger', on: 'nthAttack', component: 'shockwave', value: 'v', n: 3 }], maxStacks: 3, nameWords: { prefix: 'Combo' } },
  { id: 'cb_ironfist', name: 'Iron Fists', category: 'modifier', slot: 'basic', classes: ['brawler'], weight: W, desc: 'Punches +{v}% damage', rolls: { v: { min: 0.15, max: 0.22 } }, effects: [{ op: 'mod', slot: 'basic', mod: 'damage', value: 'v' }], nameWords: { prefix: 'Iron' } },
  { id: 'cb_flurry', name: 'Flurry', category: 'stat', classes: ['brawler'], weight: W, desc: '+{v}% attack speed', rolls: { v: { min: 0.15, max: 0.22 } }, effects: [{ op: 'statPct', stat: 'attackSpeed', value: 'v' }] },
  { id: 'cb_quake', name: 'Earthshaker', category: 'component', slot: 'special', classes: ['brawler'], weight: W, desc: 'Uppercut also slams shockwaves along the ground', rolls: {}, effects: [{ op: 'component', slot: 'special', component: 'shockwave' }], maxStacks: 3, nameWords: { noun: 'Quake' } },
  { id: 'cb_grit', name: 'Grit', category: 'stat', classes: ['brawler'], weight: W, desc: '+{h}% max HP and +{r} HP regen/s', rolls: { h: { min: 0.12, max: 0.18 }, r: { min: 2, max: 3.5 } }, effects: [{ op: 'statPct', stat: 'maxHp', value: 'h' }, { op: 'statFlat', stat: 'hpRegen', value: 'r' }] },
  { id: 'cb_shock', name: 'Shock Knuckles', category: 'modifier', slot: 'basic', classes: ['brawler'], weight: W, desc: 'Punches chain lightning', rolls: {}, effects: [{ op: 'element', slot: 'basic', element: 'lightning', value: 1 }], maxStacks: 3, nameWords: { prefix: 'Shocking' } },
];

export const CLASS_PIECES: UpgradePiece[] = [...WARRIOR, ...ARCHER, ...WIZARD, ...BRAWLER];

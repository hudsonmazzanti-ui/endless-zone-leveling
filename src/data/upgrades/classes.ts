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
  { id: 'cb_combo', name: 'Combo Finisher', category: 'modifier', slot: 'basic', classes: ['brawler'], retired: true, weight: W, desc: 'Every 3rd punch: a shockwave ({v}x power)', rolls: { v: { min: 1.2, max: 1.6 } }, effects: [{ op: 'trigger', on: 'nthAttack', component: 'shockwave', value: 'v', n: 3 }], maxStacks: 3, nameWords: { prefix: 'Combo' } },
  { id: 'cb_ironfist', name: 'Iron Fists', category: 'modifier', slot: 'basic', classes: ['brawler'], retired: true, weight: W, desc: 'Punches +{v}% damage', rolls: { v: { min: 0.15, max: 0.22 } }, effects: [{ op: 'mod', slot: 'basic', mod: 'damage', value: 'v' }], nameWords: { prefix: 'Iron' } },
  { id: 'cb_flurry', name: 'Flurry', category: 'stat', classes: ['brawler'], retired: true, weight: W, desc: '+{v}% attack speed', rolls: { v: { min: 0.15, max: 0.22 } }, effects: [{ op: 'statPct', stat: 'attackSpeed', value: 'v' }] },
  { id: 'cb_quake', name: 'Earthshaker', category: 'component', slot: 'special', classes: ['brawler'], retired: true, weight: W, desc: 'Uppercut also slams shockwaves along the ground', rolls: {}, effects: [{ op: 'component', slot: 'special', component: 'shockwave' }], maxStacks: 3, nameWords: { noun: 'Quake' } },
  { id: 'cb_grit', name: 'Grit', category: 'stat', classes: ['brawler'], retired: true, weight: W, desc: '+{h}% max HP and +{r} HP regen/s', rolls: { h: { min: 0.12, max: 0.18 }, r: { min: 2, max: 3.5 } }, effects: [{ op: 'statPct', stat: 'maxHp', value: 'h' }, { op: 'statFlat', stat: 'hpRegen', value: 'r' }] },
  { id: 'cb_shock', name: 'Shock Knuckles', category: 'modifier', slot: 'basic', classes: ['brawler'], retired: true, weight: W, desc: 'Punches chain lightning', rolls: {}, effects: [{ op: 'element', slot: 'basic', element: 'lightning', value: 1 }], maxStacks: 3, nameWords: { prefix: 'Shocking' } },
];

/**
 * Monk: its own upgrade list only (see generateOffer). Normal levels are almost all stats;
 * every 5th level offers monk-only milestones built around Focus.
 */
const M = ['brawler'];
const MONK: UpgradePiece[] = [
  // Stats (the bulk of monk level-ups)
  { id: 'mk_swift', name: 'Swift Feet', category: 'stat', classes: M, desc: '+{v}% move speed', rolls: { v: { min: 0.06, max: 0.1 } }, effects: [{ op: 'statPct', stat: 'moveSpeed', value: 'v' }] },
  { id: 'mk_iron', name: 'Iron Skin', category: 'stat', classes: M, desc: '+{v} defense', rolls: { v: { min: 2, max: 3.5 } }, effects: [{ op: 'statFlat', stat: 'defense', value: 'v' }] },
  { id: 'mk_breath', name: 'Deep Breath', category: 'stat', classes: M, desc: '+{v} HP regen/s', rolls: { v: { min: 2, max: 3.5 } }, effects: [{ op: 'statFlat', stat: 'hpRegen', value: 'v' }] },
  { id: 'mk_strike', name: 'Hard Palms', category: 'stat', classes: M, desc: '+{v}% damage', rolls: { v: { min: 0.14, max: 0.2 } }, effects: [{ op: 'statPct', stat: 'damage', value: 'v' }], weight: 20 },
  { id: 'mk_tempo', name: 'Tempo', category: 'stat', classes: M, desc: '+{v}% attack speed', rolls: { v: { min: 0.08, max: 0.12 } }, effects: [{ op: 'statPct', stat: 'attackSpeed', value: 'v' }] },
  { id: 'mk_spirit', name: 'Keen Spirit', category: 'stat', classes: M, desc: '+{v}% crit chance and +{c}% crit damage', rolls: { v: { min: 0.03, max: 0.05 }, c: { min: 0.08, max: 0.14 } }, effects: [{ op: 'statFlat', stat: 'critChance', value: 'v' }, { op: 'statFlat', stat: 'critDamage', value: 'c' }] },
  { id: 'mk_light', name: 'Light Body', category: 'stat', classes: M, desc: '+{v}% jump height and +{m}% move speed', rolls: { v: { min: 0.05, max: 0.08 }, m: { min: 0.03, max: 0.05 } }, effects: [{ op: 'statPct', stat: 'jumpPower', value: 'v' }, { op: 'statPct', stat: 'moveSpeed', value: 'm' }] },
  { id: 'mk_palm', name: 'Open Palm', category: 'stat', classes: M, desc: '+{v}% attack size', rolls: { v: { min: 0.08, max: 0.12 } }, effects: [{ op: 'statPct', stat: 'area', value: 'v' }] },
  { id: 'mk_vital', name: 'Tempered Body', category: 'stat', classes: M, desc: '+{v}% max HP and +{d} defense', rolls: { v: { min: 0.06, max: 0.1 }, d: { min: 1, max: 1.5 } }, effects: [{ op: 'statPct', stat: 'maxHp', value: 'v' }, { op: 'statFlat', stat: 'defense', value: 'd' }] },
  { id: 'mk_ki', name: 'Ki Flow', category: 'stat', classes: M, desc: '+{v} mana regen/s and +{r} HP regen/s', rolls: { v: { min: 1, max: 1.6 }, r: { min: 1, max: 1.5 } }, effects: [{ op: 'statFlat', stat: 'manaRegen', value: 'v' }, { op: 'statFlat', stat: 'hpRegen', value: 'r' }] },
  { id: 'mk_drain', name: 'Stolen Breath', category: 'stat', classes: M, desc: '+{v}% lifesteal', rolls: { v: { min: 0.015, max: 0.025 } }, effects: [{ op: 'statFlat', stat: 'lifesteal', value: 'v' }], maxStacks: 6 },
  // A few Focus tweaks (rarer)
  { id: 'mk_long', name: 'Long Focus', category: 'modifier', slot: 'special', classes: M, desc: 'Focus lasts +{v}s', rolls: { v: { min: 0.6, max: 1 } }, effects: [{ op: 'flagAdd', flag: 'focusDur', value: 'v' }], maxStacks: 5 },
  { id: 'mk_fierce', name: 'Fierce Focus', category: 'modifier', slot: 'special', classes: M, desc: 'Focus gives +{v}% more damage', rolls: { v: { min: 0.12, max: 0.18 } }, effects: [{ op: 'flagAdd', flag: 'focusDmg', value: 'v' }], nameWords: { prefix: 'Fierce' } },
  { id: 'mk_quick', name: 'Quick Focus', category: 'modifier', slot: 'special', classes: M, desc: 'Focus cooldown -{v}%', rolls: { v: { min: 0.08, max: 0.12 } }, effects: [{ op: 'special', field: 'cooldown', value: 'v' }], maxStacks: 4 },
  { id: 'mk_gale', name: 'Gale Focus', category: 'modifier', slot: 'special', classes: M, desc: 'Focus gives +{v}% more speed', rolls: { v: { min: 0.08, max: 0.12 } }, effects: [{ op: 'flagAdd', flag: 'focusSpeed', value: 'v' }], maxStacks: 4 },
  // Every 5th level: monk-only milestones
  { id: 'mk_ms_flurry', name: 'Hundred Fists', category: 'milestone', classes: M, desc: 'During Focus your punches come twice as fast', rolls: {}, effects: [{ op: 'flag', flag: 'focusFlurry' }], unique: true, nameWords: { prefix: 'Hundred' } },
  { id: 'mk_ms_lotus', name: 'Lotus Bloom', category: 'milestone', classes: M, desc: 'Entering Focus heals 35% of your max HP', rolls: {}, effects: [{ op: 'flag', flag: 'focusHeal' }], unique: true },
  { id: 'mk_ms_nova', name: 'Chi Burst', category: 'milestone', classes: M, desc: 'Entering Focus blasts every enemy around you', rolls: {}, effects: [{ op: 'flag', flag: 'focusNova' }], unique: true },
  { id: 'mk_ms_chain', name: 'Unbroken', category: 'milestone', classes: M, desc: 'Each kill during Focus adds 0.5s to it', rolls: {}, effects: [{ op: 'flag', flag: 'focusChain' }], unique: true },
  { id: 'mk_ms_guard', name: 'Diamond Body', category: 'milestone', classes: M, desc: 'During Focus your defense is doubled', rolls: {}, effects: [{ op: 'flag', flag: 'focusGuard' }], unique: true, nameWords: { prefix: 'Diamond' } },
  { id: 'mk_ms_wave', name: 'Rolling Thunder', category: 'milestone', classes: M, desc: 'Every 3rd punch sends a shockwave along the ground', rolls: {}, effects: [{ op: 'trigger', on: 'nthAttack', component: 'shockwave', value: 1.2, n: 3 }], unique: true },
  { id: 'mk_ms_wind', name: 'Wind Steps', category: 'milestone', classes: M, desc: 'Gain a double jump and +{v}% move speed', rolls: { v: { min: 0.1, max: 0.14 } }, effects: [{ op: 'flag', flag: 'doubleJump' }, { op: 'statPct', stat: 'moveSpeed', value: 'v' }], unique: true },
  { id: 'mk_ms_enlight', name: 'Enlightenment', category: 'milestone', classes: M, desc: '+{v}% damage, +{d} defense and +{r} HP regen/s', rolls: { v: { min: 0.25, max: 0.35 }, d: { min: 4, max: 6 }, r: { min: 4, max: 6 } }, effects: [{ op: 'statPct', stat: 'damage', value: 'v' }, { op: 'statFlat', stat: 'defense', value: 'd' }, { op: 'statFlat', stat: 'hpRegen', value: 'r' }], maxStacks: 50, weight: 4 },
  { id: 'mk_ms_mastery', name: 'Focus Mastery', category: 'milestone', classes: M, desc: 'Focus lasts +{d}s and gives +{v}% more damage', rolls: { d: { min: 0.8, max: 1.2 }, v: { min: 0.2, max: 0.3 } }, effects: [{ op: 'flagAdd', flag: 'focusDur', value: 'd' }, { op: 'flagAdd', flag: 'focusDmg', value: 'v' }], maxStacks: 50, weight: 4 },
  { id: 'mk_ms_body', name: 'Body of Wind', category: 'milestone', classes: M, desc: '+{v}% attack speed, +{d}% damage and +{r} HP regen/s', rolls: { v: { min: 0.15, max: 0.22 }, d: { min: 0.2, max: 0.3 }, r: { min: 3, max: 5 } }, effects: [{ op: 'statPct', stat: 'attackSpeed', value: 'v' }, { op: 'statPct', stat: 'damage', value: 'd' }, { op: 'statFlat', stat: 'hpRegen', value: 'r' }], maxStacks: 50, weight: 4 },
];

export const CLASS_PIECES: UpgradePiece[] = [...WARRIOR, ...ARCHER, ...WIZARD, ...BRAWLER, ...MONK];

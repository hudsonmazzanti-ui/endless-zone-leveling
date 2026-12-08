import type { Effect, RollRange, UpgradePiece } from '../upgrades';
import { pick, up } from './subclasses';

/**
 * D&D-inspired classes: Rogue, Cleric, Warlock. Class pieces, milestones and three
 * level-50 subclasses each. New mechanics live in flags read by Combat:
 *  sneak (first hit on an unhurt enemy crits for +x), evasion (dodge chance),
 *  healCast (special heals x of max HP), hex/hexDur/hexBasic (cursed enemies take +x damage),
 *  execute (bonus vs enemies under 30% HP).
 */
const W = 30;
const WM = 22;
const r = (min: number, max: number): RollRange => ({ min, max });
type R = Record<string, RollRange>;
const mk = (cls: string, id: string, name: string, category: UpgradePiece['category'], desc: string, effects: Effect[], rolls: R = {}, extra: Partial<UpgradePiece> = {}): UpgradePiece => ({
  id: `dd_${id}`, name, category, classes: [cls], weight: category === 'milestone' ? WM : W, desc, rolls, effects, ...extra,
});

const ROGUE: UpgradePiece[] = [
  mk('rogue', 'r_sneak', 'Sneak Attack', 'stat', 'Sneak Attack +{v}% damage', [{ op: 'flagAdd', flag: 'sneak', value: 'v' }], { v: r(0.5, 0.8) }),
  mk('rogue', 'r_evasion', 'Uncanny Dodge', 'stat', '+{v}% chance to dodge hits', [{ op: 'flagAdd', flag: 'evasion', value: 'v' }], { v: r(0.05, 0.08) }, { maxStacks: 5 }),
  mk('rogue', 'r_vitals', 'Vital Strikes', 'stat', '+{c}% crit chance and +{d}% crit damage', [{ op: 'statFlat', stat: 'critChance', value: 'c' }, { op: 'statFlat', stat: 'critDamage', value: 'd' }], { c: r(0.05, 0.08), d: r(0.25, 0.4) }),
  mk('rogue', 'r_quick', 'Quick Fingers', 'stat', '+{v}% attack speed and +{m}% move speed', [{ op: 'statPct', stat: 'attackSpeed', value: 'v' }, { op: 'statPct', stat: 'moveSpeed', value: 'm' }], { v: r(0.1, 0.15), m: r(0.04, 0.07) }),
  mk('rogue', 'r_venom', 'Venom Coat', 'modifier', 'Both attacks poison x{v}', [{ op: 'element', slot: 'both', element: 'poison', value: 'v' }], { v: r(1, 2) }, { maxStacks: 3 }),
  mk('rogue', 'r_fan', 'Fan of Knives', 'modifier', 'Shadow Step throws +2 knives that pierce +1', [{ op: 'mod', slot: 'special', mod: 'count', value: 2 }, { op: 'mod', slot: 'special', mod: 'pierce', value: 1 }], {}, { maxStacks: 3 }),
  mk('rogue', 'r_toss', 'Knife Toss', 'component', 'Basic attack also throws a knife', [{ op: 'component', slot: 'basic', component: 'knife' }], {}, { maxStacks: 3 }),
  mk('rogue', 'r_finish', 'Finishing Blow', 'stat', '+{v}% damage to enemies under 30% HP', [{ op: 'flagAdd', flag: 'execute', value: 'v' }], { v: r(0.3, 0.45) }, { maxStacks: 4 }),
  mk('rogue', 'r_rush', 'Killing Spree', 'stat', 'Kill streak: each kill stacks more damage and speed for 4s', [{ op: 'flagAdd', flag: 'killRush', value: 1 }], {}, { maxStacks: 4 }),
  mk('rogue', 'r_smoke', 'Smoke Bomb', 'component', 'Shadow Step leaves a choking smoke cloud', [{ op: 'component', slot: 'special', component: 'hazard' }], {}, { maxStacks: 2 }),
  mk('rogue', 'r_ms_cunning', 'Cunning Action', 'milestone', 'Shadow Step +1 charge, -30% cooldown, and you can air dash', [{ op: 'special', field: 'charges', value: 1 }, { op: 'special', field: 'cooldown', value: 0.3 }, { op: 'flag', flag: 'airDash' }], {}, { unique: true }),
  mk('rogue', 'r_ms_twin', 'Twin Fangs', 'milestone', 'Stabs hit both sides and +{v}% basic damage', [{ op: 'twin' }, { op: 'mod', slot: 'basic', mod: 'damage', value: 'v' }], { v: r(0.2, 0.3) }, { unique: true }),
  mk('rogue', 'r_ms_shadows', 'Living Shadow', 'milestone', 'A shadow ally fights beside you', [{ op: 'flagAdd', flag: 'petWolf', value: 1 }], {}, { maxStacks: 3 }),
  mk('rogue', 'r_ms_ambush', 'Ambush', 'milestone', 'Sneak Attack +{v}% damage and every kill throws knives ({k}x)', [{ op: 'flagAdd', flag: 'sneak', value: 'v' }, { op: 'trigger', on: 'kill', component: 'knife', value: 'k' }], { v: r(1, 1.5), k: r(1.2, 1.6) }, { unique: true }),
  mk('rogue', 'r_ms_master', 'Master Thief', 'milestone', '+{v}% damage, +{c}% crit chance, +{m}% move speed', [{ op: 'statPct', stat: 'damage', value: 'v' }, { op: 'statFlat', stat: 'critChance', value: 'c' }, { op: 'statPct', stat: 'moveSpeed', value: 'm' }], { v: r(0.3, 0.4), c: r(0.04, 0.06), m: r(0.05, 0.08) }, { maxStacks: 50, weight: 6 }),
];

const CLERIC: UpgradePiece[] = [
  mk('cleric', 'c_heal', 'Cure Wounds', 'stat', 'Spirit Guardians heals +{v}% more of max HP', [{ op: 'flagAdd', flag: 'healCast', value: 'v' }], { v: r(0.04, 0.06) }, { maxStacks: 5 }),
  mk('cleric', 'c_armor', 'Shield of Faith', 'stat', '+{v} defense and +{h}% max HP', [{ op: 'statFlat', stat: 'defense', value: 'v' }, { op: 'statPct', stat: 'maxHp', value: 'h' }], { v: r(4, 6), h: r(0.08, 0.12) }),
  mk('cleric', 'c_bless', 'Bless', 'stat', '+{v}% damage and +{r} HP regen/s', [{ op: 'statPct', stat: 'damage', value: 'v' }, { op: 'statFlat', stat: 'hpRegen', value: 'r' }], { v: r(0.1, 0.15), r: r(1.5, 2.5) }),
  mk('cleric', 'c_radiance', 'Radiance', 'modifier', 'Both attacks gain holy x{v} and +{s}% size', [{ op: 'element', slot: 'both', element: 'holy', value: 'v' }, { op: 'mod', slot: 'both', mod: 'size', value: 's' }], { v: r(1, 2), s: r(0.1, 0.15) }, { maxStacks: 3 }),
  mk('cleric', 'c_flame', 'Sacred Flame', 'modifier', 'Every 3rd attack calls holy fire from the sky ({v}x)', [{ op: 'trigger', on: 'nthAttack', component: 'skystrike', value: 'v', n: 3 }, { op: 'element', slot: 'basic', element: 'fire', value: 1 }], { v: r(1.3, 1.7) }, { maxStacks: 3 }),
  mk('cleric', 'c_ward', 'Warding Bond', 'modifier', 'When hit: a holy burst around you ({v}x)', [{ op: 'trigger', on: 'hurt', component: 'arcanenova', value: 'v' }], { v: r(1, 1.4) }, { maxStacks: 3 }),
  mk('cleric', 'c_mana', 'Channel Divinity', 'stat', '+{v}% max mana, +{m} mana regen/s and -{c}% special cooldown', [{ op: 'statPct', stat: 'maxMana', value: 'v' }, { op: 'statFlat', stat: 'manaRegen', value: 'm' }, { op: 'special', field: 'cooldown', value: 'c' }], { v: r(0.15, 0.2), m: r(1.5, 2.5), c: r(0.08, 0.12) }),
  mk('cleric', 'c_guard', 'Spirit Guardians', 'modifier', 'Special +{v}% size and damage', [{ op: 'mod', slot: 'special', mod: 'size', value: 'v' }, { op: 'mod', slot: 'special', mod: 'damage', value: 'v' }], { v: r(0.15, 0.25) }),
  mk('cleric', 'c_turn', 'Turn Undead', 'component', 'Special also sends holy shockwaves both ways', [{ op: 'component', slot: 'special', component: 'shockwave' }, { op: 'twin' }], {}, { maxStacks: 2 }),
  mk('cleric', 'c_ms_weapon', 'Spiritual Weapon', 'milestone', 'A floating spirit weapon fires seeking bolts', [{ op: 'flagAdd', flag: 'petSpirit', value: 1 }], {}, { maxStacks: 3 }),
  mk('cleric', 'c_ms_halo', 'Halo of Blades', 'milestone', 'Holy blades orbit you', [{ op: 'component', slot: 'basic', component: 'orbit' }, { op: 'element', slot: 'basic', element: 'holy', value: 1 }], {}, { maxStacks: 3 }),
  mk('cleric', 'c_ms_revive', 'Divine Intervention', 'milestone', 'Kills heal {v}% HP and +{h}% max HP', [{ op: 'flagAdd', flag: 'killHeal', value: 'v' }, { op: 'statPct', stat: 'maxHp', value: 'h' }], { v: r(2, 3), h: r(0.15, 0.2) }, { unique: true }),
  mk('cleric', 'c_ms_mass', 'Mass Healing', 'milestone', 'Special +1 charge and heals +10% more', [{ op: 'special', field: 'charges', value: 1 }, { op: 'flagAdd', flag: 'healCast', value: 0.1 }], {}, { unique: true }),
  mk('cleric', 'c_ms_saint', 'Saint', 'milestone', '+{v}% damage, +{h}% max HP and +{d} defense', [{ op: 'statPct', stat: 'damage', value: 'v' }, { op: 'statPct', stat: 'maxHp', value: 'h' }, { op: 'statFlat', stat: 'defense', value: 'd' }], { v: r(0.3, 0.4), h: r(0.15, 0.2), d: r(3, 5) }, { maxStacks: 50, weight: 6 }),
];

const WARLOCK: UpgradePiece[] = [
  mk('warlock', 'k_agonize', 'Agonizing Blast', 'modifier', 'Eldritch blast +{v}% damage and pierces +1', [{ op: 'mod', slot: 'basic', mod: 'damage', value: 'v' }, { op: 'mod', slot: 'basic', mod: 'pierce', value: 1 }], { v: r(0.15, 0.25) }),
  mk('warlock', 'k_beams', 'Extra Beam', 'modifier', 'Eldritch blast fires +1 beam', [{ op: 'mod', slot: 'basic', mod: 'count', value: 1 }], {}, { maxStacks: 4 }),
  mk('warlock', 'k_hex', 'Deeper Hex', 'stat', 'Hexed enemies take +{v}% more damage', [{ op: 'flagAdd', flag: 'hex', value: 'v' }], { v: r(0.08, 0.12) }, { maxStacks: 5 }),
  mk('warlock', 'k_hexdur', 'Lingering Curse', 'stat', 'Hex lasts +{v}s and +{m} mana regen/s', [{ op: 'flagAdd', flag: 'hexDur', value: 'v' }, { op: 'statFlat', stat: 'manaRegen', value: 'm' }], { v: r(1.5, 2.5), m: r(1, 2) }, { maxStacks: 3 }),
  mk('warlock', 'k_drain', 'Vampiric Touch', 'stat', '+{v}% lifesteal and +{h}% max HP', [{ op: 'statFlat', stat: 'lifesteal', value: 'v' }, { op: 'statPct', stat: 'maxHp', value: 'h' }], { v: r(0.02, 0.03), h: r(0.06, 0.1) }, { maxStacks: 4 }),
  mk('warlock', 'k_repel', 'Repelling Blast', 'modifier', 'Blasts explode on hit (+{v}% damage)', [{ op: 'mod', slot: 'basic', mod: 'explode', value: 1 }, { op: 'mod', slot: 'basic', mod: 'damage', value: 'v' }], { v: r(0.08, 0.12) }, { maxStacks: 3 }),
  mk('warlock', 'k_harvest', 'Soul Harvest', 'stat', 'Kills restore mana and {v}% HP', [{ op: 'flagAdd', flag: 'killMana', value: 2 }, { op: 'flagAdd', flag: 'killHeal', value: 'v' }], { v: r(1, 1.5) }, { maxStacks: 4 }),
  mk('warlock', 'k_pact', 'Dark Pact', 'stat', '+{v}% damage and +{c}% crit chance', [{ op: 'statPct', stat: 'damage', value: 'v' }, { op: 'statFlat', stat: 'critChance', value: 'c' }], { v: r(0.1, 0.15), c: r(0.03, 0.05) }),
  mk('warlock', 'k_arms', 'Arms of Hadar', 'component', 'Hex also lashes out with dark tendrils around you', [{ op: 'component', slot: 'special', component: 'aura' }, { op: 'element', slot: 'special', element: 'void', value: 1 }], {}, { maxStacks: 2 }),
  mk('warlock', 'k_ms_curse', 'Curse Bolts', 'milestone', 'Your eldritch blast also hexes', [{ op: 'flag', flag: 'hexBasic' }, { op: 'flagAdd', flag: 'hex', value: 0.1 }], {}, { unique: true }),
  mk('warlock', 'k_ms_imp', 'Imp Familiar', 'milestone', 'An imp familiar casts seeking bolts with you', [{ op: 'flagAdd', flag: 'petSpirit', value: 1 }], {}, { maxStacks: 3 }),
  mk('warlock', 'k_ms_hunger', 'Hunger of Hadar', 'milestone', 'Hex +1 charge and leaves a bigger void pool', [{ op: 'special', field: 'charges', value: 1 }, { op: 'mod', slot: 'special', mod: 'size', value: 0.3 }, { op: 'component', slot: 'special', component: 'hazard' }], {}, { unique: true }),
  mk('warlock', 'k_ms_doom', 'Doom', 'milestone', 'Kills detonate in a dark nova ({v}x)', [{ op: 'trigger', on: 'kill', component: 'arcanenova', value: 'v' }], { v: r(1, 1.3) }, { maxStacks: 3 }),
  mk('warlock', 'k_ms_patron', 'Patron\'s Favor', 'milestone', '+{v}% damage, +{h}% max HP, +{l}% lifesteal', [{ op: 'statPct', stat: 'damage', value: 'v' }, { op: 'statPct', stat: 'maxHp', value: 'h' }, { op: 'statFlat', stat: 'lifesteal', value: 'l' }], { v: r(0.3, 0.4), h: r(0.15, 0.2), l: r(0.01, 0.02) }, { maxStacks: 50, weight: 6 }),
];

const SUBS: UpgradePiece[] = [
  // Rogue
  pick('assassin', 'rogue', 'Assassin', 'Sneak Attack x2 power, +30% crit damage, +15% damage to wounded enemies', [{ op: 'flagAdd', flag: 'sneak', value: 2 }, { op: 'statFlat', stat: 'critDamage', value: 0.3 }, { op: 'flagAdd', flag: 'execute', value: 0.5 }]),
  up('assassin', 'rogue', 'mark', 'Death Mark', 'stat', 'Sneak Attack +{v}% and +{c}% crit damage', [{ op: 'flagAdd', flag: 'sneak', value: 'v' }, { op: 'statFlat', stat: 'critDamage', value: 'c' }], { v: r(0.8, 1.2), c: r(0.3, 0.4) }),
  up('assassin', 'rogue', 'poison', 'Deadly Poison', 'modifier', 'Both attacks poison x{v} and +{d}% damage', [{ op: 'element', slot: 'both', element: 'poison', value: 'v' }, { op: 'mod', slot: 'both', mod: 'damage', value: 'd' }], { v: r(1, 2), d: r(0.1, 0.15) }, { maxStacks: 4 }),
  up('assassin', 'rogue', 'execution', 'Execution', 'stat', '+{v}% damage to enemies under 30% HP', [{ op: 'flagAdd', flag: 'execute', value: 'v' }], { v: r(0.4, 0.6) }),
  up('assassin', 'rogue', 'shadowblade', 'Shadow Blade', 'milestone', '+{v}% damage and +{c}% crit chance', [{ op: 'statPct', stat: 'damage', value: 'v' }, { op: 'statFlat', stat: 'critChance', value: 'c' }], { v: r(0.4, 0.5), c: r(0.05, 0.08) }),
  pick('trickster', 'rogue', 'Arcane Trickster', 'Knives become seeking magic: +2 knives, homing, lightning, and stabs fire magic bolts', [{ op: 'mod', slot: 'special', mod: 'count', value: 2 }, { op: 'mod', slot: 'both', mod: 'homing', value: 1 }, { op: 'element', slot: 'both', element: 'lightning', value: 1 }, { op: 'component', slot: 'basic', component: 'magicbolt' }]),
  up('trickster', 'rogue', 'mage', 'Mage Hand', 'component', 'Basic attack fires another magic bolt', [{ op: 'component', slot: 'basic', component: 'magicbolt' }], {}, { maxStacks: 4 }),
  up('trickster', 'rogue', 'spark', 'Spellblade', 'modifier', 'Lightning x{v} and +{d}% damage', [{ op: 'element', slot: 'both', element: 'lightning', value: 'v' }, { op: 'mod', slot: 'both', mod: 'damage', value: 'd' }], { v: r(1, 1.5), d: r(0.1, 0.15) }),
  up('trickster', 'rogue', 'mind', 'Quick Mind', 'stat', '+{v}% attack speed and +{m} mana regen/s', [{ op: 'statPct', stat: 'attackSpeed', value: 'v' }, { op: 'statFlat', stat: 'manaRegen', value: 'm' }], { v: r(0.1, 0.15), m: r(2, 3) }),
  up('trickster', 'rogue', 'versatile', 'Versatile Trickster', 'milestone', 'Shadow Step +1 charge, +{v}% damage', [{ op: 'special', field: 'charges', value: 1 }, { op: 'statPct', stat: 'damage', value: 'v' }], { v: r(0.3, 0.4) }),
  pick('swashbuckler', 'rogue', 'Swashbuckler', 'Flashy duelist: +20% dodge, +30% move speed, +25% attack speed, kill streaks', [{ op: 'flagAdd', flag: 'evasion', value: 0.2 }, { op: 'statPct', stat: 'moveSpeed', value: 0.3 }, { op: 'statPct', stat: 'attackSpeed', value: 0.25 }, { op: 'flagAdd', flag: 'killRush', value: 2 }]),
  up('swashbuckler', 'rogue', 'panache', 'Panache', 'stat', '+{v}% dodge chance and +{d}% damage', [{ op: 'flagAdd', flag: 'evasion', value: 'v' }, { op: 'statPct', stat: 'damage', value: 'd' }], { v: r(0.04, 0.06), d: r(0.1, 0.15) }),
  up('swashbuckler', 'rogue', 'riposte', 'Riposte', 'modifier', 'When hit: slash all around you ({v}x)', [{ op: 'trigger', on: 'hurt', component: 'whirl', value: 'v' }], { v: r(1.6, 2.2) }, { maxStacks: 3 }),
  up('swashbuckler', 'rogue', 'flair', 'Fancy Footwork', 'stat', '+{v}% move speed and +{a}% attack speed', [{ op: 'statPct', stat: 'moveSpeed', value: 'v' }, { op: 'statPct', stat: 'attackSpeed', value: 'a' }], { v: r(0.06, 0.1), a: r(0.1, 0.15) }),
  up('swashbuckler', 'rogue', 'duel', 'Master Duelist', 'milestone', 'Kill streak x2 and +{v}% damage', [{ op: 'flagAdd', flag: 'killRush', value: 2 }, { op: 'statPct', stat: 'damage', value: 'v' }], { v: r(0.3, 0.4) }),
  // Cleric
  pick('life', 'cleric', 'Life Domain', 'Specials heal +20% more, +12 HP regen/s, +40% max HP and a healing sapling', [{ op: 'flagAdd', flag: 'healCast', value: 0.2 }, { op: 'statFlat', stat: 'hpRegen', value: 12 }, { op: 'statPct', stat: 'maxHp', value: 0.4 }, { op: 'flagAdd', flag: 'petSapling', value: 1 }]),
  up('life', 'cleric', 'vital', 'Preserve Life', 'stat', '+{v} HP regen/s and +{h}% max HP', [{ op: 'statFlat', stat: 'hpRegen', value: 'v' }, { op: 'statPct', stat: 'maxHp', value: 'h' }], { v: r(4, 6), h: r(0.08, 0.12) }),
  up('life', 'cleric', 'blessed', 'Blessed Healer', 'stat', 'Kills heal {v}% HP and +{d}% damage', [{ op: 'flagAdd', flag: 'killHeal', value: 'v' }, { op: 'statPct', stat: 'damage', value: 'd' }], { v: r(1.5, 2.5), d: r(0.1, 0.15) }),
  up('life', 'cleric', 'beacon', 'Beacon of Hope', 'modifier', 'Special +{v}% size and damage', [{ op: 'mod', slot: 'special', mod: 'size', value: 'v' }, { op: 'mod', slot: 'special', mod: 'damage', value: 'v' }], { v: r(0.2, 0.3) }),
  up('life', 'cleric', 'supreme', 'Supreme Healing', 'milestone', '+{v}% damage, +{h}% max HP, +{d} defense', [{ op: 'statPct', stat: 'damage', value: 'v' }, { op: 'statPct', stat: 'maxHp', value: 'h' }, { op: 'statFlat', stat: 'defense', value: 'd' }], { v: r(0.3, 0.4), h: r(0.2, 0.3), d: r(5, 8) }),
  pick('tempest', 'cleric', 'Tempest Domain', 'Storm priest: both attacks gain lightning x2, every 3rd attack calls lightning, +25% damage', [{ op: 'element', slot: 'both', element: 'lightning', value: 2 }, { op: 'trigger', on: 'nthAttack', component: 'skystrike', value: 2, n: 3 }, { op: 'statPct', stat: 'damage', value: 0.25 }]),
  up('tempest', 'cleric', 'thunder', 'Thunderbolt Strike', 'modifier', 'Lightning x{v} and every 4th attack calls a storm ({p}x)', [{ op: 'element', slot: 'both', element: 'lightning', value: 'v' }, { op: 'trigger', on: 'nthAttack', component: 'skystrike', value: 'p', n: 4 }], { v: r(1, 1.5), p: r(1.4, 1.8) }, { maxStacks: 4 }),
  up('tempest', 'cleric', 'wrath', 'Wrath of the Storm', 'modifier', 'When hit: lightning strikes around you ({v}x)', [{ op: 'trigger', on: 'hurt', component: 'skystrike', value: 'v' }, { op: 'trigger', on: 'hurt', component: 'arcanenova', value: 'v' }], { v: r(1.4, 1.8) }, { maxStacks: 3 }),
  up('tempest', 'cleric', 'gale', 'Gale', 'stat', '+{v}% attack speed and +{m}% move speed', [{ op: 'statPct', stat: 'attackSpeed', value: 'v' }, { op: 'statPct', stat: 'moveSpeed', value: 'm' }], { v: r(0.1, 0.15), m: r(0.06, 0.09) }),
  up('tempest', 'cleric', 'eye', 'Eye of the Storm', 'milestone', '+{v}% damage and special +1 charge', [{ op: 'statPct', stat: 'damage', value: 'v' }, { op: 'special', field: 'charges', value: 1 }], { v: r(0.35, 0.45) }),
  pick('war', 'cleric', 'War Domain', 'Battle priest: +40% attack speed, +30% damage, a spinning holy weapon on every attack', [{ op: 'statPct', stat: 'attackSpeed', value: 0.4 }, { op: 'statPct', stat: 'damage', value: 0.3 }, { op: 'component', slot: 'basic', component: 'thrown' }]),
  up('war', 'cleric', 'guided', 'Guided Strike', 'stat', '+{c}% crit chance and +{d}% crit damage', [{ op: 'statFlat', stat: 'critChance', value: 'c' }, { op: 'statFlat', stat: 'critDamage', value: 'd' }], { c: r(0.06, 0.09), d: r(0.3, 0.4) }),
  up('war', 'cleric', 'blows', 'Divine Strike', 'modifier', 'Basic +{v}% damage and +{s}% size', [{ op: 'mod', slot: 'basic', mod: 'damage', value: 'v' }, { op: 'mod', slot: 'basic', mod: 'size', value: 's' }], { v: r(0.2, 0.3), s: r(0.1, 0.15) }),
  up('war', 'cleric', 'zeal', 'Zealot', 'stat', 'Kill streak: each kill stacks more damage and speed', [{ op: 'flagAdd', flag: 'killRush', value: 1 }, { op: 'statFlat', stat: 'lifesteal', value: 0.02 }], {}, { maxStacks: 4 }),
  up('war', 'cleric', 'avatar', 'Avatar of Battle', 'milestone', '+{v}% damage, +{a}% attack speed, +{d} defense', [{ op: 'statPct', stat: 'damage', value: 'v' }, { op: 'statPct', stat: 'attackSpeed', value: 'a' }, { op: 'statFlat', stat: 'defense', value: 'd' }], { v: r(0.35, 0.45), a: r(0.12, 0.18), d: r(4, 6) }),
  // Warlock
  pick('fiend', 'warlock', 'The Fiend', 'Hellfire pact: both attacks burn x2, kills explode, kills heal 3% HP', [{ op: 'element', slot: 'both', element: 'fire', value: 2 }, { op: 'trigger', on: 'kill', component: 'arcanenova', value: 1.4 }, { op: 'flagAdd', flag: 'killHeal', value: 3 }]),
  up('fiend', 'warlock', 'hellfire', 'Hellfire', 'modifier', 'Fire x{v} and blasts explode', [{ op: 'element', slot: 'both', element: 'fire', value: 'v' }, { op: 'mod', slot: 'basic', mod: 'explode', value: 1 }], { v: r(1, 1.5) }, { maxStacks: 4 }),
  up('fiend', 'warlock', 'blessing', "Dark One's Blessing", 'stat', 'Kills heal {v}% HP and +{h}% max HP', [{ op: 'flagAdd', flag: 'killHeal', value: 'v' }, { op: 'statPct', stat: 'maxHp', value: 'h' }], { v: r(1.5, 2.5), h: r(0.08, 0.12) }),
  up('fiend', 'warlock', 'meteor', 'Fire Storm', 'modifier', 'Every 5th blast drops a meteor ({v}x)', [{ op: 'trigger', on: 'nthAttack', component: 'meteor', value: 'v', n: 5 }], { v: r(1, 1.3) }, { maxStacks: 3 }),
  up('fiend', 'warlock', 'inferno', 'Hurl Through Hell', 'milestone', '+{v}% damage and +{c}% crit chance', [{ op: 'statPct', stat: 'damage', value: 'v' }, { op: 'statFlat', stat: 'critChance', value: 'c' }], { v: r(0.4, 0.5), c: r(0.05, 0.07) }),
  pick('oldone', 'warlock', 'Great Old One', 'Eldritch horror: blasts hex, hex +30%, void pulls enemies, and a tentacle aura', [{ op: 'flag', flag: 'hexBasic' }, { op: 'flagAdd', flag: 'hex', value: 0.3 }, { op: 'element', slot: 'both', element: 'void', value: 1 }, { op: 'component', slot: 'basic', component: 'aura' }]),
  up('oldone', 'warlock', 'whispers', 'Awakened Mind', 'stat', 'Hex +{v}% and +{d}% damage', [{ op: 'flagAdd', flag: 'hex', value: 'v' }, { op: 'statPct', stat: 'damage', value: 'd' }], { v: r(0.1, 0.15), d: r(0.1, 0.15) }),
  up('oldone', 'warlock', 'tentacle', 'Tentacles', 'component', 'Another tentacle aura lashes around you', [{ op: 'component', slot: 'basic', component: 'aura' }], {}, { maxStacks: 3 }),
  up('oldone', 'warlock', 'void', 'Entropic Ward', 'stat', '+{v}% dodge chance and +{d} defense', [{ op: 'flagAdd', flag: 'evasion', value: 'v' }, { op: 'statFlat', stat: 'defense', value: 'd' }], { v: r(0.05, 0.08), d: r(3, 5) }, { maxStacks: 4 }),
  up('oldone', 'warlock', 'madness', 'Create Thrall', 'milestone', 'A thrall fights for you; +{v}% damage', [{ op: 'flagAdd', flag: 'petWolf', value: 1 }, { op: 'statPct', stat: 'damage', value: 'v' }], { v: r(0.3, 0.4) }),
  pick('hexblade', 'warlock', 'Hexblade', 'Cursed sword: basic also swings a void blade, +8 defense, +40% max HP, +20% crit chance', [{ op: 'component', slot: 'basic', component: 'swing' }, { op: 'statFlat', stat: 'defense', value: 8 }, { op: 'statPct', stat: 'maxHp', value: 0.4 }, { op: 'statFlat', stat: 'critChance', value: 0.2 }]),
  up('hexblade', 'warlock', 'curse', "Hexblade's Curse", 'stat', 'Hex +{v}% and +{c}% crit damage', [{ op: 'flagAdd', flag: 'hex', value: 'v' }, { op: 'statFlat', stat: 'critDamage', value: 'c' }], { v: r(0.1, 0.15), c: r(0.3, 0.4) }),
  up('hexblade', 'warlock', 'blade', 'Eldritch Smite', 'modifier', 'Basic +{v}% damage and size', [{ op: 'mod', slot: 'basic', mod: 'damage', value: 'v' }, { op: 'mod', slot: 'basic', mod: 'size', value: 'v' }], { v: r(0.15, 0.25) }),
  up('hexblade', 'warlock', 'armor', 'Armor of Hexes', 'stat', '+{v} defense and +{l}% lifesteal', [{ op: 'statFlat', stat: 'defense', value: 'v' }, { op: 'statFlat', stat: 'lifesteal', value: 'l' }], { v: r(4, 6), l: r(0.015, 0.025) }),
  up('hexblade', 'warlock', 'master', 'Master of Hexes', 'milestone', '+{v}% damage, +{h}% max HP, special +1 charge', [{ op: 'statPct', stat: 'damage', value: 'v' }, { op: 'statPct', stat: 'maxHp', value: 'h' }, { op: 'special', field: 'charges', value: 1 }], { v: r(0.35, 0.45), h: r(0.15, 0.2) }),
];

/** New shared upgrades, offered to every class (the Monk keeps its own pool). */
const SHARED: UpgradePiece[] = [
  { id: 'g_execute', name: 'Executioner\'s Edge', category: 'stat', desc: '+{v}% damage to enemies under 30% HP', rolls: { v: r(0.25, 0.4) }, effects: [{ op: 'flagAdd', flag: 'execute', value: 'v' }], maxStacks: 4 },
  { id: 'g_dodge', name: 'Nimble', category: 'stat', desc: '+{v}% chance to dodge hits', rolls: { v: r(0.04, 0.06) }, effects: [{ op: 'flagAdd', flag: 'evasion', value: 'v' }], maxStacks: 4 },
  { id: 'g_rush', name: 'Momentum', category: 'stat', desc: 'Kill streak: each kill stacks more damage and speed for 4s', rolls: {}, effects: [{ op: 'flagAdd', flag: 'killRush', value: 1 }], maxStacks: 2 },
  { id: 'g_vamp', name: 'Vampirism', category: 'stat', desc: 'Kills heal {v}% of max HP', rolls: { v: r(1, 1.5) }, effects: [{ op: 'flagAdd', flag: 'killHeal', value: 'v' }], maxStacks: 3 },
  { id: 'g_glass', name: 'Glass Cannon', category: 'stat', desc: '+{v}% damage but -12% max HP', rolls: { v: r(0.25, 0.35) }, effects: [{ op: 'statPct', stat: 'damage', value: 'v' }, { op: 'statPct', stat: 'maxHp', value: -0.12 }], maxStacks: 2 },
  { id: 'g_juggernaut', name: 'Juggernaut', category: 'stat', desc: '+{h}% max HP and +{d} defense, -5% move speed', rolls: { h: r(0.2, 0.3), d: r(3, 5) }, effects: [{ op: 'statPct', stat: 'maxHp', value: 'h' }, { op: 'statFlat', stat: 'defense', value: 'd' }, { op: 'statPct', stat: 'moveSpeed', value: -0.05 }], maxStacks: 2 },
  { id: 'g_backlash', name: 'Backlash', category: 'modifier', slot: 'both', desc: 'When hit: an arcane burst around you ({v}x)', rolls: { v: r(1, 1.4) }, effects: [{ op: 'trigger', on: 'hurt', component: 'arcanenova', value: 'v' }], maxStacks: 2 },
  { id: 'g_stormcall', name: 'Stormcaller', category: 'modifier', slot: 'basic', desc: 'Every 6th attack calls lightning down ({v}x)', rolls: { v: r(1.3, 1.7) }, effects: [{ op: 'trigger', on: 'nthAttack', component: 'skystrike', value: 'v', n: 6 }, { op: 'element', slot: 'basic', element: 'lightning', value: 1 }], maxStacks: 2 },
  { id: 'g_shrapnel', name: 'Shrapnel', category: 'modifier', slot: 'both', desc: 'Kills burst into shards ({v}x)', rolls: { v: r(0.9, 1.2) }, effects: [{ op: 'trigger', on: 'kill', component: 'shard', value: 'v' }], maxStacks: 2 },
  { id: 'g_quake', name: 'Aftershock', category: 'modifier', slot: 'both', desc: 'Jumping sends shockwaves ({v}x)', rolls: { v: r(0.9, 1.2) }, effects: [{ op: 'trigger', on: 'jump', component: 'shockwave', value: 'v' }], maxStacks: 2 },
  { id: 'g_ms_guardian', name: 'Guardian Spirit', category: 'milestone', desc: 'A guardian spirit floats above you and fires seeking bolts', rolls: {}, effects: [{ op: 'flagAdd', flag: 'petSpirit', value: 1 }], unique: true },
  { id: 'g_ms_hound', name: 'Loyal Hound', category: 'milestone', desc: 'A loyal hound runs with you and bites enemies', rolls: {}, effects: [{ op: 'flagAdd', flag: 'petWolf', value: 1 }], unique: true },
  { id: 'g_ms_reaper', name: 'Reaper', category: 'milestone', desc: '+{v}% damage to wounded enemies and kills heal {k}%', rolls: { v: r(0.5, 0.7), k: r(1.5, 2) }, effects: [{ op: 'flagAdd', flag: 'execute', value: 'v' }, { op: 'flagAdd', flag: 'killHeal', value: 'k' }], unique: true },
];

export const DND_PIECES: UpgradePiece[] = [...ROGUE, ...CLERIC, ...WARLOCK, ...SUBS, ...SHARED];

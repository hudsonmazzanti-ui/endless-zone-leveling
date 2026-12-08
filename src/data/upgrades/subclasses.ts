import type { Effect, RollRange, UpgradePiece } from '../upgrades';

/**
 * Subclasses: at player level 50 the level-up offers your class's three subclasses instead of
 * normal cards. The pick gives a big bonus and sets flag `sub_<id>`, which unlocks that
 * subclass's own upgrades (heavily weighted) and milestones from then on.
 */
export const SUBCLASS_LEVEL = 50;

type R = Record<string, RollRange>;

export const pick = (id: string, cls: string, name: string, desc: string, effects: Effect[], rolls: R = {}): UpgradePiece => ({
  id: `sub_${id}`,
  name,
  category: 'milestone',
  classes: [cls],
  subclass: true,
  desc,
  rolls,
  effects: [{ op: 'flag', flag: 'subclass' }, { op: 'flag', flag: `sub_${id}` }, ...effects],
  unique: true,
  requires: [`minLevel:${SUBCLASS_LEVEL}`, 'notFlag:subclass'],
  nameWords: { prefix: name },
});

/** A subclass-only upgrade: normal levels (stat/modifier/component) or every 5th level (milestone). */
export const up = (sub: string, cls: string, id: string, name: string, category: UpgradePiece['category'], desc: string, effects: Effect[], rolls: R = {}, extra: Partial<UpgradePiece> = {}): UpgradePiece => ({
  id: `s_${sub}_${id}`,
  name,
  category,
  classes: [cls],
  weight: category === 'milestone' ? 80 : 150,
  desc,
  rolls,
  effects,
  requires: [`flag:sub_${sub}`],
  ...(category === 'milestone' ? { maxStacks: 50 } : {}),
  ...extra,
});

const r = (min: number, max: number): RollRange => ({ min, max });

export const SUBCLASS_PIECES: UpgradePiece[] = [
  // ---------------- Warrior ----------------
  pick('berserker', 'warrior', 'Berserker', 'Pure offense: +40% damage, +25% attack speed, +5% lifesteal. Lower HP = harder hits', [
    { op: 'statPct', stat: 'damage', value: 0.4 }, { op: 'statPct', stat: 'attackSpeed', value: 0.25 }, { op: 'statFlat', stat: 'lifesteal', value: 0.05 }, { op: 'flag', flag: 'berserker' },
  ]),
  up('berserker', 'warrior', 'frenzy', 'Frenzy', 'stat', '+{v}% attack speed and +{d}% damage', [{ op: 'statPct', stat: 'attackSpeed', value: 'v' }, { op: 'statPct', stat: 'damage', value: 'd' }], { v: r(0.1, 0.15), d: r(0.1, 0.15) }),
  up('berserker', 'warrior', 'gore', 'Gore', 'modifier', 'Kills explode in a spray of blades ({v}x power)', [{ op: 'trigger', on: 'kill', component: 'whirl', value: 'v' }], { v: r(1.4, 1.8) }, { maxStacks: 4 }),
  up('berserker', 'warrior', 'thirst', 'Blood Thirst', 'stat', '+{v}% lifesteal and +{h}% max HP', [{ op: 'statFlat', stat: 'lifesteal', value: 'v' }, { op: 'statPct', stat: 'maxHp', value: 'h' }], { v: r(0.015, 0.025), h: r(0.06, 0.1) }, { maxStacks: 5 }),
  up('berserker', 'warrior', 'rampage', 'Rampage', 'milestone', '+{v}% damage and +{a}% attack speed', [{ op: 'statPct', stat: 'damage', value: 'v' }, { op: 'statPct', stat: 'attackSpeed', value: 'a' }], { v: r(0.4, 0.5), a: r(0.15, 0.2) }),

  pick('paladin', 'warrior', 'Paladin', 'Holy guardian: both attacks gain holy x2, +10 defense, +50% max HP, +10 HP regen/s', [
    { op: 'element', slot: 'both', element: 'holy', value: 2 }, { op: 'statFlat', stat: 'defense', value: 10 }, { op: 'statPct', stat: 'maxHp', value: 0.5 }, { op: 'statFlat', stat: 'hpRegen', value: 10 },
  ]),
  up('paladin', 'warrior', 'aegis', 'Aegis', 'stat', '+{v} defense and +{h}% max HP', [{ op: 'statFlat', stat: 'defense', value: 'v' }, { op: 'statPct', stat: 'maxHp', value: 'h' }], { v: r(5, 8), h: r(0.08, 0.12) }),
  up('paladin', 'warrior', 'smite', 'Smite', 'modifier', 'Every 3rd attack calls holy light from the sky ({v}x power)', [{ op: 'trigger', on: 'nthAttack', component: 'skystrike', value: 'v', n: 3 }], { v: r(1.6, 2.2) }, { maxStacks: 4 }),
  up('paladin', 'warrior', 'retribution', 'Retribution', 'modifier', 'When hit: a holy shockwave both ways ({v}x power)', [{ op: 'trigger', on: 'hurt', component: 'shockwave', value: 'v' }, { op: 'element', slot: 'both', element: 'holy', value: 1 }], { v: r(1.8, 2.4) }, { maxStacks: 3 }),
  up('paladin', 'warrior', 'crusade', 'Crusade', 'milestone', '+{v}% damage, +{d} defense, +{r} HP regen/s', [{ op: 'statPct', stat: 'damage', value: 'v' }, { op: 'statFlat', stat: 'defense', value: 'd' }, { op: 'statFlat', stat: 'hpRegen', value: 'r' }], { v: r(0.3, 0.4), d: r(8, 12), r: r(8, 12) }),

  pick('weaponmaster', 'warrior', 'Weaponmaster', 'All weapons unlocked now. Swap strikes +100% damage, +1 charge, -40% cooldown', [
    { op: 'flag', flag: 'allWeapons' }, { op: 'mod', slot: 'special', mod: 'damage', value: 1 }, { op: 'special', field: 'charges', value: 1 }, { op: 'special', field: 'cooldown', value: 0.4 },
  ]),
  up('weaponmaster', 'warrior', 'flourish', 'Flourish', 'modifier', 'Swap strikes +{v}% damage and +{s}% size', [{ op: 'mod', slot: 'special', mod: 'damage', value: 'v' }, { op: 'mod', slot: 'special', mod: 'size', value: 's' }], { v: r(0.3, 0.45), s: r(0.15, 0.22) }),
  up('weaponmaster', 'warrior', 'arsenal', 'Living Arsenal', 'component', 'Basic attacks also throw a spinning weapon', [{ op: 'component', slot: 'basic', component: 'thrown' }], {}, { maxStacks: 4 }),
  up('weaponmaster', 'warrior', 'tempo', 'Battle Tempo', 'stat', '+{v}% attack speed and +{s}% attack size', [{ op: 'statPct', stat: 'attackSpeed', value: 'v' }, { op: 'statPct', stat: 'area', value: 's' }], { v: r(0.1, 0.15), s: r(0.08, 0.12) }),
  up('weaponmaster', 'warrior', 'mastery', 'True Mastery', 'milestone', 'Swap strikes +1 charge; +{v}% damage', [{ op: 'special', field: 'charges', value: 1 }, { op: 'statPct', stat: 'damage', value: 'v' }], { v: r(0.3, 0.4) }),

  // ---------------- Archer ----------------
  pick('beastmaster', 'archer', 'Beastmaster', 'Your hawk (or a new one) becomes a fierce hunter: pet power x3, +30% move speed', [
    { op: 'flag', flag: 'companion' }, { op: 'flag', flag: 'companion' }, { op: 'flag', flag: 'companion' }, { op: 'statPct', stat: 'moveSpeed', value: 0.3 },
  ]),
  up('beastmaster', 'archer', 'bond', 'Bond', 'modifier', 'Your pet hits harder', [{ op: 'flag', flag: 'companion' }], {}, { maxStacks: 6 }),
  up('beastmaster', 'archer', 'packhunt', 'Pack Hunt', 'stat', '+{v}% damage and +{m}% move speed', [{ op: 'statPct', stat: 'damage', value: 'v' }, { op: 'statPct', stat: 'moveSpeed', value: 'm' }], { v: r(0.12, 0.18), m: r(0.05, 0.08) }),
  up('beastmaster', 'archer', 'talons', 'Talons', 'modifier', 'Arrows bleed with poison x2 and pierce +1', [{ op: 'element', slot: 'both', element: 'poison', value: 2 }, { op: 'mod', slot: 'basic', mod: 'pierce', value: 1 }], {}, { maxStacks: 3 }),
  up('beastmaster', 'archer', 'alpha', 'Alpha', 'milestone', 'Pet power +2 and +{v}% damage', [{ op: 'flag', flag: 'companion' }, { op: 'flag', flag: 'companion' }, { op: 'statPct', stat: 'damage', value: 'v' }], { v: r(0.25, 0.35) }),

  pick('sniper', 'archer', 'Sniper', 'Arrows fly twice as far, pierce +4, +25% crit chance, +100% crit damage', [
    { op: 'mod', slot: 'both', mod: 'range', value: 1 }, { op: 'mod', slot: 'both', mod: 'pierce', value: 4 }, { op: 'statFlat', stat: 'critChance', value: 0.25 }, { op: 'statFlat', stat: 'critDamage', value: 1 },
  ]),
  up('sniper', 'archer', 'steady', 'Steady Aim', 'stat', '+{v}% crit chance and +{c}% crit damage', [{ op: 'statFlat', stat: 'critChance', value: 'v' }, { op: 'statFlat', stat: 'critDamage', value: 'c' }], { v: r(0.04, 0.06), c: r(0.3, 0.45) }),
  up('sniper', 'archer', 'heavyshot', 'Heavy Shot', 'modifier', 'Arrows +{v}% damage and fly faster', [{ op: 'mod', slot: 'both', mod: 'damage', value: 'v' }, { op: 'mod', slot: 'both', mod: 'speed', value: 0.2 }], { v: r(0.25, 0.35) }),
  up('sniper', 'archer', 'headshot', 'Headshot', 'modifier', 'Every 4th shot calls a sky strike on the target ({v}x)', [{ op: 'trigger', on: 'nthAttack', component: 'skystrike', value: 'v', n: 4 }], { v: r(2, 2.6) }, { maxStacks: 3 }),
  up('sniper', 'archer', 'deadshot', 'Deadshot', 'milestone', '+{v}% damage and +{c}% crit damage', [{ op: 'statPct', stat: 'damage', value: 'v' }, { op: 'statFlat', stat: 'critDamage', value: 'c' }], { v: r(0.35, 0.45), c: r(0.5, 0.7) }),

  pick('trapper', 'archer', 'Trapper', 'Arrows leave fire trails, special drops 2 traps, and arrows gain fire and poison x2', [
    { op: 'mod', slot: 'both', mod: 'trail', value: 2 }, { op: 'component', slot: 'special', component: 'hazard' }, { op: 'component', slot: 'special', component: 'hazard' },
    { op: 'element', slot: 'both', element: 'fire', value: 2 }, { op: 'element', slot: 'both', element: 'poison', value: 2 },
  ]),
  up('trapper', 'archer', 'snare', 'Snare', 'modifier', 'Arrows chill (ice) and traps grow +{v}%', [{ op: 'element', slot: 'both', element: 'ice', value: 1 }, { op: 'mod', slot: 'special', mod: 'size', value: 'v' }], { v: r(0.2, 0.3) }, { maxStacks: 3 }),
  up('trapper', 'archer', 'minefield', 'Minefield', 'modifier', 'Kills leave a burning patch ({v}x power)', [{ op: 'trigger', on: 'kill', component: 'hazard', value: 'v' }], { v: r(1.2, 1.6) }, { maxStacks: 3 }),
  up('trapper', 'archer', 'toxin', 'Toxin', 'stat', '+{v}% damage and +{a}% attack size', [{ op: 'statPct', stat: 'damage', value: 'v' }, { op: 'statPct', stat: 'area', value: 'a' }], { v: r(0.1, 0.15), a: r(0.1, 0.15) }),
  up('trapper', 'archer', 'killzone', 'Kill Zone', 'milestone', 'Special +1 trap and +1 charge; +{v}% damage', [{ op: 'component', slot: 'special', component: 'hazard' }, { op: 'special', field: 'charges', value: 1 }, { op: 'statPct', stat: 'damage', value: 'v' }], { v: r(0.3, 0.4) }),

  // ---------------- Wizard ----------------
  pick('pyromancer', 'wizard', 'Pyromancer', 'Spells gain fire x3, bigger explosions, +40% damage, and nova also calls a meteor', [
    { op: 'element', slot: 'both', element: 'fire', value: 3 }, { op: 'mod', slot: 'basic', mod: 'explode', value: 2 }, { op: 'statPct', stat: 'damage', value: 0.4 }, { op: 'flag', flag: 'meteor' },
  ]),
  up('pyromancer', 'wizard', 'combust', 'Combustion', 'modifier', 'Bolt explosions +1 bigger and +{v}% damage', [{ op: 'mod', slot: 'basic', mod: 'explode', value: 1 }, { op: 'mod', slot: 'basic', mod: 'damage', value: 'v' }], { v: r(0.2, 0.3) }),
  up('pyromancer', 'wizard', 'firewall', 'Fire Wall', 'modifier', 'Bolts leave a burning trail', [{ op: 'mod', slot: 'basic', mod: 'trail', value: 1 }, { op: 'element', slot: 'basic', element: 'fire', value: 1 }], {}, { maxStacks: 3 }),
  up('pyromancer', 'wizard', 'heat', 'Searing Heat', 'stat', '+{v}% damage and +{a}% attack size', [{ op: 'statPct', stat: 'damage', value: 'v' }, { op: 'statPct', stat: 'area', value: 'a' }], { v: r(0.12, 0.18), a: r(0.08, 0.12) }),
  up('pyromancer', 'wizard', 'armageddon', 'Armageddon', 'milestone', 'Meteors hit harder; +{v}% damage and +{a}% size', [{ op: 'flag', flag: 'meteor' }, { op: 'statPct', stat: 'damage', value: 'v' }, { op: 'statPct', stat: 'area', value: 'a' }], { v: r(0.3, 0.4), a: r(0.15, 0.2) }),

  pick('stormcaller', 'wizard', 'Stormcaller', 'Lightning x3 on all spells, a thunder aura, and every bolt calls a sky strike', [
    { op: 'element', slot: 'both', element: 'lightning', value: 3 }, { op: 'flag', flag: 'thunderAura' }, { op: 'component', slot: 'basic', component: 'skystrike' },
  ]),
  up('stormcaller', 'wizard', 'conduct', 'Conductor', 'modifier', 'Bolts bounce +1 and gain lightning', [{ op: 'mod', slot: 'basic', mod: 'bounce', value: 1 }, { op: 'element', slot: 'basic', element: 'lightning', value: 1 }], {}, { maxStacks: 4 }),
  up('stormcaller', 'wizard', 'surge', 'Surge', 'stat', '+{v}% attack speed and +{m} mana regen/s', [{ op: 'statPct', stat: 'attackSpeed', value: 'v' }, { op: 'statFlat', stat: 'manaRegen', value: 'm' }], { v: r(0.1, 0.15), m: r(2, 3) }),
  up('stormcaller', 'wizard', 'thunderclap', 'Thunderclap', 'modifier', 'Every 3rd bolt calls another sky strike ({v}x)', [{ op: 'trigger', on: 'nthAttack', component: 'skystrike', value: 'v', n: 3 }], { v: r(1.5, 2) }, { maxStacks: 3 }),
  up('stormcaller', 'wizard', 'eye', 'Eye of the Storm', 'milestone', 'Thunder aura stronger; +{v}% damage', [{ op: 'flag', flag: 'thunderAura' }, { op: 'statPct', stat: 'damage', value: 'v' }], { v: r(0.3, 0.4) }),

  pick('voidwalker', 'wizard', 'Voidwalker', 'Void x3 on all spells, nova +60% size, and bolts split into 3 shards', [
    { op: 'element', slot: 'both', element: 'void', value: 3 }, { op: 'mod', slot: 'special', mod: 'size', value: 0.6 }, { op: 'mod', slot: 'basic', mod: 'split', value: 3 },
  ]),
  up('voidwalker', 'wizard', 'rift', 'Rift', 'modifier', 'Nova +{v}% size and +{d}% damage', [{ op: 'mod', slot: 'special', mod: 'size', value: 'v' }, { op: 'mod', slot: 'special', mod: 'damage', value: 'd' }], { v: r(0.15, 0.22), d: r(0.25, 0.35) }),
  up('voidwalker', 'wizard', 'echoes', 'Echoes', 'modifier', '{v}% chance to cast nova twice', [{ op: 'special', field: 'doubleCast', value: 'v' }], { v: r(0.25, 0.35) }, { maxStacks: 3 }),
  up('voidwalker', 'wizard', 'entropy', 'Entropy', 'stat', '+{v}% damage and +{m}% max mana', [{ op: 'statPct', stat: 'damage', value: 'v' }, { op: 'statPct', stat: 'maxMana', value: 'm' }], { v: r(0.12, 0.18), m: r(0.15, 0.25) }),
  up('voidwalker', 'wizard', 'collapse', 'Collapse', 'milestone', 'Nova +1 charge and +{v}% damage', [{ op: 'special', field: 'charges', value: 1 }, { op: 'statPct', stat: 'damage', value: 'v' }], { v: r(0.3, 0.4) }),

  // ---------------- Monk ----------------
  pick('ironfist', 'brawler', 'Iron Fist', 'Devastating blows: +50% damage, +20% crit chance, +60% crit damage, and every 3rd punch sends a shockwave', [
    { op: 'statPct', stat: 'damage', value: 0.5 }, { op: 'statFlat', stat: 'critChance', value: 0.2 }, { op: 'statFlat', stat: 'critDamage', value: 0.6 }, { op: 'trigger', on: 'nthAttack', component: 'shockwave', value: 1.5, n: 3 },
  ]),
  up('ironfist', 'brawler', 'crush', 'Crushing Palm', 'stat', '+{v}% damage', [{ op: 'statPct', stat: 'damage', value: 'v' }], { v: r(0.15, 0.22) }),
  up('ironfist', 'brawler', 'vital', 'Vital Strike', 'stat', '+{v}% crit chance and +{c}% crit damage', [{ op: 'statFlat', stat: 'critChance', value: 'v' }, { op: 'statFlat', stat: 'critDamage', value: 'c' }], { v: r(0.03, 0.05), c: r(0.2, 0.3) }),
  up('ironfist', 'brawler', 'mountain', 'Mountain Breaker', 'stat', '+{v}% attack size and +{d}% damage', [{ op: 'statPct', stat: 'area', value: 'v' }, { op: 'statPct', stat: 'damage', value: 'd' }], { v: r(0.1, 0.15), d: r(0.08, 0.12) }),
  up('ironfist', 'brawler', 'onepunch', 'One Punch', 'milestone', '+{v}% damage and +{c}% crit damage', [{ op: 'statPct', stat: 'damage', value: 'v' }, { op: 'statFlat', stat: 'critDamage', value: 'c' }], { v: r(0.4, 0.5), c: r(0.4, 0.6) }),

  pick('windwalker', 'brawler', 'Wind Walker', 'Blinding speed: +35% move and attack speed, double jump, and Focus lasts 3s longer', [
    { op: 'statPct', stat: 'moveSpeed', value: 0.35 }, { op: 'statPct', stat: 'attackSpeed', value: 0.35 }, { op: 'flag', flag: 'doubleJump' }, { op: 'flagAdd', flag: 'focusDur', value: 3 },
  ]),
  up('windwalker', 'brawler', 'gust', 'Gust', 'stat', '+{v}% attack speed and +{m}% move speed', [{ op: 'statPct', stat: 'attackSpeed', value: 'v' }, { op: 'statPct', stat: 'moveSpeed', value: 'm' }], { v: r(0.1, 0.15), m: r(0.05, 0.08) }),
  up('windwalker', 'brawler', 'flow', 'Endless Flow', 'stat', 'Focus lasts +{v}s and cooldown -{c}%', [{ op: 'flagAdd', flag: 'focusDur', value: 'v' }, { op: 'special', field: 'cooldown', value: 'c' }], { v: r(0.8, 1.2), c: r(0.06, 0.1) }, { maxStacks: 5 }),
  up('windwalker', 'brawler', 'cyclone', 'Cyclone Kick', 'stat', 'Every 4th punch spins a whirlwind ({v}x power)', [{ op: 'trigger', on: 'nthAttack', component: 'whirl', value: 'v', n: 4 }], { v: r(1, 1.4) }, { maxStacks: 3 }),
  up('windwalker', 'brawler', 'tornado', 'Tornado', 'milestone', '+{v}% attack speed and +{d}% damage', [{ op: 'statPct', stat: 'attackSpeed', value: 'v' }, { op: 'statPct', stat: 'damage', value: 'd' }], { v: r(0.2, 0.3), d: r(0.25, 0.35) }),

  pick('zen', 'brawler', 'Zen Master', 'Unbreakable calm: +20 defense, +30 HP regen/s, +80% max HP, and Focus heals 35%', [
    { op: 'statFlat', stat: 'defense', value: 20 }, { op: 'statFlat', stat: 'hpRegen', value: 30 }, { op: 'statPct', stat: 'maxHp', value: 0.8 }, { op: 'flag', flag: 'focusHeal' },
  ]),
  up('zen', 'brawler', 'stillness', 'Stillness', 'stat', '+{v} defense and +{r} HP regen/s', [{ op: 'statFlat', stat: 'defense', value: 'v' }, { op: 'statFlat', stat: 'hpRegen', value: 'r' }], { v: r(4, 6), r: r(5, 8) }),
  up('zen', 'brawler', 'harmony', 'Harmony', 'stat', '+{v}% damage and +{h}% max HP', [{ op: 'statPct', stat: 'damage', value: 'v' }, { op: 'statPct', stat: 'maxHp', value: 'h' }], { v: r(0.12, 0.18), h: r(0.08, 0.12) }),
  up('zen', 'brawler', 'karma', 'Karma', 'stat', 'When hit: a chi shockwave both ways ({v}x power)', [{ op: 'trigger', on: 'hurt', component: 'shockwave', value: 'v' }], { v: r(1.6, 2.2) }, { maxStacks: 3 }),
  up('zen', 'brawler', 'nirvana', 'Nirvana', 'milestone', '+{v}% damage, +{d} defense and +{r} HP regen/s', [{ op: 'statPct', stat: 'damage', value: 'v' }, { op: 'statFlat', stat: 'defense', value: 'd' }, { op: 'statFlat', stat: 'hpRegen', value: 'r' }], { v: r(0.3, 0.4), d: r(8, 12), r: r(10, 15) }),

  // ---------------- Druid ----------------
  pick('ursine', 'druid', 'Ursine', 'Become a great bear: 2 beast stages now, +60% max HP, +12 defense', [
    { op: 'flagAdd', flag: 'beastBonus', value: 2 }, { op: 'statPct', stat: 'maxHp', value: 0.6 }, { op: 'statFlat', stat: 'defense', value: 12 },
  ]),
  up('ursine', 'druid', 'maul', 'Maul', 'modifier', 'Claws +{v}% damage and +{s}% size', [{ op: 'mod', slot: 'basic', mod: 'damage', value: 'v' }, { op: 'mod', slot: 'basic', mod: 'size', value: 's' }], { v: r(0.25, 0.35), s: r(0.12, 0.18) }),
  up('ursine', 'druid', 'fur', 'Iron Fur', 'stat', '+{v} defense and +{r} HP regen/s', [{ op: 'statFlat', stat: 'defense', value: 'v' }, { op: 'statFlat', stat: 'hpRegen', value: 'r' }], { v: r(5, 8), r: r(4, 6) }),
  up('ursine', 'druid', 'colossus', 'Colossal Bear', 'milestone', '+{h}% max HP and +{v}% damage', [{ op: 'statPct', stat: 'maxHp', value: 'h' }, { op: 'statPct', stat: 'damage', value: 'v' }], { h: r(0.3, 0.4), v: r(0.3, 0.4) }),

  pick('feral', 'druid', 'Feral', 'Become a stalking cat: +40% attack and move speed, +20% crit, and huge kill streaks', [
    { op: 'statPct', stat: 'attackSpeed', value: 0.4 }, { op: 'statPct', stat: 'moveSpeed', value: 0.4 }, { op: 'statFlat', stat: 'critChance', value: 0.2 }, { op: 'flagAdd', flag: 'killRush', value: 2 },
  ]),
  up('feral', 'druid', 'pounce', 'Pounce', 'stat', '+{v}% attack speed and +{c}% crit damage', [{ op: 'statPct', stat: 'attackSpeed', value: 'v' }, { op: 'statFlat', stat: 'critDamage', value: 'c' }], { v: r(0.1, 0.15), c: r(0.25, 0.35) }),
  up('feral', 'druid', 'rake', 'Rake', 'modifier', 'Claws bleed with poison x2 and +{v}% damage', [{ op: 'element', slot: 'basic', element: 'poison', value: 2 }, { op: 'mod', slot: 'basic', mod: 'damage', value: 'v' }], { v: r(0.15, 0.22) }, { maxStacks: 4 }),
  up('feral', 'druid', 'apex', 'Apex Predator', 'milestone', 'Kill streaks grow bigger; +{v}% damage', [{ op: 'flagAdd', flag: 'killRush', value: 1 }, { op: 'statPct', stat: 'damage', value: 'v' }], { v: r(0.3, 0.4) }),

  pick('wildheart', 'druid', 'Wildheart', 'Lead the wild: a wolf, a sapling and a spirit join you, and all pets hit 50% harder', [
    { op: 'flagAdd', flag: 'petWolf', value: 1 }, { op: 'flagAdd', flag: 'petSapling', value: 1 }, { op: 'flagAdd', flag: 'petSpirit', value: 1 }, { op: 'flagAdd', flag: 'petPower', value: 0.5 },
  ]),
  up('wildheart', 'druid', 'bond', 'Wild Bond', 'stat', 'All pets deal +{v}% damage', [{ op: 'flagAdd', flag: 'petPower', value: 'v' }], { v: r(0.3, 0.45) }),
  up('wildheart', 'druid', 'growl', 'Pack Growth', 'modifier', 'One of your pets grows stronger', [{ op: 'flagAdd', flag: 'petWolf', value: 1 }], {}, { maxStacks: 4 }),
  up('wildheart', 'druid', 'grove', 'Sacred Grove', 'milestone', 'Sapling and spirit grow stronger; +{v}% damage', [{ op: 'flagAdd', flag: 'petSapling', value: 1 }, { op: 'flagAdd', flag: 'petSpirit', value: 1 }, { op: 'statPct', stat: 'damage', value: 'v' }], { v: r(0.25, 0.35) }),
];

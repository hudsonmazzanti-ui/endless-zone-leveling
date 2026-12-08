import type { Effect, RollRange, UpgradePiece } from '../upgrades';

/**
 * Round-two class upgrades: kill streaks (Rush), kill-heal/mana, extra pets (wolf, spirit,
 * sapling) and the druid's beast line. Class-only, weighted like other class pieces.
 */
const W = 30;
const WM = 22;
const r = (min: number, max: number): RollRange => ({ min, max });
type R = Record<string, RollRange>;
const mk = (cls: string, id: string, name: string, category: UpgradePiece['category'], desc: string, effects: Effect[], rolls: R = {}, extra: Partial<UpgradePiece> = {}): UpgradePiece => ({
  id: `x_${id}`, name, category, classes: [cls], weight: category === 'milestone' ? WM : W, desc, rolls, effects, ...extra,
});

export const EXTRA_PIECES: UpgradePiece[] = [
  // Warrior
  mk('warrior', 'w_rush', 'Battle Rush', 'stat', 'Kill streak: each kill stacks more damage and speed for 4s', [{ op: 'flagAdd', flag: 'killRush', value: 1 }], {}, { maxStacks: 4 }),
  mk('warrior', 'w_feast', 'Feast', 'stat', 'Each kill heals {v}% of max HP', [{ op: 'flagAdd', flag: 'killHeal', value: 'v' }], { v: r(1.5, 2.5) }, { maxStacks: 4 }),
  mk('warrior', 'w_spikes', 'Spiked Armor', 'modifier', 'When hit: a damaging burst around you ({v}x) and +{d} defense', [{ op: 'trigger', on: 'hurt', component: 'aura', value: 'v' }, { op: 'statFlat', stat: 'defense', value: 'd' }], { v: r(1.5, 2), d: r(2, 3) }, { maxStacks: 3 }),
  mk('warrior', 'w_leap', 'Heroic Leap', 'modifier', 'Every jump slams a shockwave when you take off ({v}x)', [{ op: 'trigger', on: 'jump', component: 'shockwave', value: 'v' }], { v: r(1, 1.4) }, { maxStacks: 3 }),
  mk('warrior', 'w_ms_avatar', 'Avatar of War', 'milestone', 'Bigger kill streaks: Rush x2 and +{v}% damage', [{ op: 'flagAdd', flag: 'killRush', value: 2 }, { op: 'statPct', stat: 'damage', value: 'v' }], { v: r(0.2, 0.3) }, { unique: true }),
  mk('warrior', 'w_ms_hound', 'War Hound', 'milestone', 'A war hound fights beside you, biting nearby enemies', [{ op: 'flagAdd', flag: 'petWolf', value: 1 }], {}, { maxStacks: 3 }),
  // Archer: more pets
  mk('archer', 'a_ms_wolf', 'Wolf Companion', 'milestone', 'A wolf runs with you and lunges at nearby enemies', [{ op: 'flagAdd', flag: 'petWolf', value: 1 }], {}, { maxStacks: 3 }),
  mk('archer', 'a_ms_owl', 'Spirit Owl', 'milestone', 'A spirit owl floats above you and fires seeking bolts', [{ op: 'flagAdd', flag: 'petSpirit', value: 1 }], {}, { maxStacks: 3 }),
  mk('archer', 'a_kennel', 'Pack Leader', 'stat', 'All pets deal +{v}% damage', [{ op: 'flagAdd', flag: 'petPower', value: 'v' }], { v: r(0.25, 0.35) }),
  mk('archer', 'a_rush', "Hunter's Rush", 'stat', 'Kill streak: each kill stacks more damage and speed for 4s', [{ op: 'flagAdd', flag: 'killRush', value: 1 }], {}, { maxStacks: 3 }),
  mk('archer', 'a_quiver', 'Endless Quiver', 'modifier', 'Kills burst into flying shards ({v}x)', [{ op: 'trigger', on: 'kill', component: 'shard', value: 'v' }], { v: r(1, 1.4) }, { maxStacks: 3 }),
  // Wizard
  mk('wizard', 'z_siphon', 'Soul Siphon', 'stat', 'Kills restore mana and {v}% HP', [{ op: 'flagAdd', flag: 'killMana', value: 2 }, { op: 'flagAdd', flag: 'killHeal', value: 'v' }], { v: r(1, 1.5) }, { maxStacks: 4 }),
  mk('wizard', 'z_chain', 'Chain Reaction', 'modifier', 'Kills set off an arcane blast ({v}x)', [{ op: 'trigger', on: 'kill', component: 'arcanenova', value: 'v' }], { v: r(0.8, 1.1) }, { maxStacks: 3 }),
  mk('wizard', 'z_surge', 'Arcane Surge', 'stat', 'Kill streak: each kill stacks more damage and speed for 4s', [{ op: 'flagAdd', flag: 'killRush', value: 1 }], {}, { maxStacks: 3 }),
  mk('wizard', 'z_ms_familiar', 'Familiar', 'milestone', 'A spirit familiar casts seeking bolts with you', [{ op: 'flagAdd', flag: 'petSpirit', value: 1 }], {}, { maxStacks: 3 }),
  mk('wizard', 'z_ms_meteorfall', 'Meteor Shower', 'milestone', 'Every 5th bolt drops a meteor ({v}x)', [{ op: 'trigger', on: 'nthAttack', component: 'meteor', value: 'v', n: 5 }], { v: r(1, 1.3) }, { maxStacks: 3 }),
  // Monk
  mk('brawler', 'm_flow', 'Flowing Strikes', 'stat', 'Kill streak: each kill stacks more damage and speed for 4s', [{ op: 'flagAdd', flag: 'killRush', value: 1 }], {}, { maxStacks: 4 }),
  mk('brawler', 'm_feast', 'Inner Fire', 'stat', 'Each kill heals {v}% of max HP', [{ op: 'flagAdd', flag: 'killHeal', value: 'v' }], { v: r(2, 3) }, { maxStacks: 4 }),
  mk('brawler', 'm_ms_tiger', 'Tiger Spirit', 'milestone', 'A tiger spirit fights beside you', [{ op: 'flagAdd', flag: 'petWolf', value: 1 }], {}, { maxStacks: 3 }),
  mk('brawler', 'm_ms_crane', 'Crane Spirit', 'milestone', 'A crane spirit hovers above you and fires chi bolts', [{ op: 'flagAdd', flag: 'petSpirit', value: 1 }], {}, { maxStacks: 3 }),
  // Druid
  mk('druid', 'd_growth', 'Primal Growth', 'milestone', 'Grow one beast stage now (bigger, tougher, stronger claws)', [{ op: 'flagAdd', flag: 'beastBonus', value: 1 }], {}, { maxStacks: 3, weight: 40 }),
  mk('druid', 'd_hide', 'Thick Hide', 'stat', '+{v} defense and +{h}% max HP', [{ op: 'statFlat', stat: 'defense', value: 'v' }, { op: 'statPct', stat: 'maxHp', value: 'h' }], { v: r(3, 5), h: r(0.08, 0.12) }),
  mk('druid', 'd_claws', 'Feral Claws', 'modifier', 'Basic attack +{v}% damage and +{s}% size', [{ op: 'mod', slot: 'basic', mod: 'damage', value: 'v' }, { op: 'mod', slot: 'basic', mod: 'size', value: 's' }], { v: r(0.15, 0.22), s: r(0.1, 0.15) }),
  mk('druid', 'd_bramble', 'Bramble', 'modifier', 'Thorns poison, pierce +1 and +1 thorn', [{ op: 'element', slot: 'basic', element: 'poison', value: 1 }, { op: 'mod', slot: 'basic', mod: 'pierce', value: 1 }, { op: 'mod', slot: 'basic', mod: 'count', value: 1 }], {}, { maxStacks: 3 }),
  mk('druid', 'd_regrowth', 'Regrowth', 'stat', '+{v} HP regen/s and each kill heals {k}%', [{ op: 'statFlat', stat: 'hpRegen', value: 'v' }, { op: 'flagAdd', flag: 'killHeal', value: 'k' }], { v: r(2, 3.5), k: r(1, 1.5) }),
  mk('druid', 'd_moon', 'Moonfire', 'modifier', 'Every 4th attack calls moonlight from the sky ({v}x, holy)', [{ op: 'trigger', on: 'nthAttack', component: 'skystrike', value: 'v', n: 4 }, { op: 'element', slot: 'basic', element: 'holy', value: 1 }], { v: r(1.3, 1.7) }, { maxStacks: 3 }),
  mk('druid', 'd_roar', 'Thunderous Roar', 'modifier', 'Roar +{v}% size and damage, and chills (ice)', [{ op: 'mod', slot: 'special', mod: 'size', value: 'v' }, { op: 'mod', slot: 'special', mod: 'damage', value: 'v' }, { op: 'element', slot: 'special', element: 'ice', value: 1 }], { v: r(0.2, 0.3) }, { maxStacks: 3 }),
  mk('druid', 'd_frenzy', 'Blood Frenzy', 'stat', 'Kill streak: each kill stacks more damage and speed for 4s', [{ op: 'flagAdd', flag: 'killRush', value: 1 }], {}, { maxStacks: 3 }),
  mk('druid', 'd_ms_wolf', 'Wolf Pack', 'milestone', 'A wolf joins your pack', [{ op: 'flagAdd', flag: 'petWolf', value: 1 }], {}, { maxStacks: 3 }),
  mk('druid', 'd_ms_sapling', 'Sapling', 'milestone', 'A walking sapling roots enemies in poison patches', [{ op: 'flagAdd', flag: 'petSapling', value: 1 }], {}, { maxStacks: 3 }),
  mk('druid', 'd_ms_stampede', 'Stampede', 'milestone', 'Running into enemies tramples them; +{v}% move speed', [{ op: 'flag', flag: 'minotaur' }, { op: 'statPct', stat: 'moveSpeed', value: 'v' }], { v: r(0.1, 0.15) }, { unique: true }),
  mk('druid', 'd_ms_ancient', 'Ancient One', 'milestone', '+{v}% damage, +{h}% max HP and +{d} defense', [{ op: 'statPct', stat: 'damage', value: 'v' }, { op: 'statPct', stat: 'maxHp', value: 'h' }, { op: 'statFlat', stat: 'defense', value: 'd' }], { v: r(0.3, 0.4), h: r(0.2, 0.3), d: r(4, 6) }, { maxStacks: 50, weight: 6 }),
];

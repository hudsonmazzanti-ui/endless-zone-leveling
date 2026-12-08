/**
 * ONE place for every tunable number and curve. Each value has a comment saying what it does.
 * Systems import from here; nothing else should hard-code balance numbers.
 */

export const LEVELGEN = {
  worldSeed: 0x5eed2026, // global world seed: changing it changes every level for everyone
  longLevelChance: 1 / 8, // chance a level is a flatter 3-4 screen level
  minTiers: 2, // floating platform tiers above the ground (normal levels)
  maxTiers: 4,
  tierJitter: 14, // +/- px vertical wobble per platform
  platformMinW: 200,
  platformMaxW: 440,
  gapMin: 90, // horizontal gap between platforms on a tier
  gapMax: 260,
  ladderChance: 0.22, // chance an upper platform gets a ladder down
  spawnsPerScreen: 5.5, // spawn points per screen width (2 screens ~ 11)
  minSpawns: 6,
  maxSpawns: 16,
  densityPerLevel: 1 / 40, // spawn points grow +2.5% per zone...
  densityMax: 2.4, // ...up to 2.4x by zone ~57
  riseMargin: 24, // px of head-room kept below the max jump height
  reachSafety: 0.8, // only count 80% of the theoretical jump distance as reachable
};

/**
 * Enemy scaling by enemy level (= world level).
 * Player damage grows roughly linearly per level plus additive upgrades, so enemy HP grows
 * close to linearly too (with a gentle bend) to keep the ~16 s map clear at an even level.
 */
export const ENEMY = {
  hpBase: 18, // HP of a level-1 walker (about 2 sword hits)
  hpBend: 0.07, // extra HP fraction per level on top of linear growth
  dmgBase: 7, // contact damage of a level-1 walker
  dmgPerLevel: 1.4, // + this per level
  dmgBend: 0.03, // compounding on the per-level part
  xpBase: 0.5, // XP of a level-1 walker (~40 kills to reach level 2)
  xpGrowth: 1.125, // XP per kill grows 12.5% per level (XP to level grows 17%), so levels slowly take longer
  respawnSeconds: 16, // every 16 s, empty spawn points refill (never above the cap)
  contactInvuln: 0.8, // s of player invulnerability after being hit
  playerKnockback: 260, // px/s horizontal knockback on the player when hit
  enemyKnockback: 90, // px enemies are pushed by a hit (scaled by hit weight)
  hitFlash: 0.08, // s an enemy flashes white when hit
};

export const enemyHp = (level: number): number => ENEMY.hpBase * level * (1 + ENEMY.hpBend * (level - 1));
export const enemyDamage = (level: number): number =>
  ENEMY.dmgBase + ENEMY.dmgPerLevel * (level - 1) * Math.pow(1 + ENEMY.dmgBend, level - 1);
export const enemyXp = (level: number): number => ENEMY.xpBase * Math.pow(ENEMY.xpGrowth, level - 1);

/**
 * XP is reduced when the enemy is far below the player's level so players keep moving forward.
 * Full XP within 3 levels; then -12% per level below, down to 10%.
 */
export function xpFalloff(enemyLevel: number, playerLevel: number): number {
  const diff = playerLevel - enemyLevel;
  if (diff <= 3) return diff < -3 ? 1 + Math.min(0.5, (-diff - 3) * 0.05) : 1; // small bonus for going deep
  return Math.max(0.1, 1 - (diff - 3) * 0.12);
}

/** Player leveling. */
export const LEVELING = {
  xpFirst: 20, // XP to reach level 2
  xpGrowth: 1.17, // each level costs ~17% more
  milestoneEvery: 5, // every 5th player level offers milestone upgrades
};
export const xpToNext = (level: number): number => Math.round(LEVELING.xpFirst * Math.pow(LEVELING.xpGrowth, level - 1));

/** Player combat numbers. */
export const PLAYER = {
  baseAttackInterval: 0.36, // s between basic attacks at attack speed 1
  invulnAfterHit: 0.8,
  regenDelayAfterHit: 0, // regen never stops (spec: regenerate at all times)
  critMultiplierBase: 1.5,
  maxAttackSpeed: 4, // attack speed multiplier hard cap
  maxMoveSpeedMul: 1.8,
  minDamageTaken: 1, // defense floor
};

/** Effect budget to protect phone frame rate. */
export const BUDGET = {
  maxDamageNumbers: 30,
  damageNumberBatchWindow: 0.12, // s: small hits on one enemy within this window merge into one number
  maxParticles: 220,
  maxPlayerProjectiles: 150, // live on screen
  maxProjectilesPerPress: 12, // extra copies merge into fewer, stronger ones
  maxEnemyProjectiles: 80,
};

/** Upgrade stacking control. */
export const STACKING = {
  diminish: 0.85, // each extra copy of the same piece gives 85% of the previous one
  softCapRate: 0.35, // past a soft cap, extra % only counts at 35%
  defaultPctSoftCap: 2.0, // +200% on any stat before the soft cap kicks in
  statPctSoftCap: { attackSpeed: 1.2, moveSpeed: 0.5, jumpPower: 0.35, area: 1.0 } as Record<string, number>,
  critChanceCap: 0.75,
  lifestealCap: 0.2,
  attackSpeedCap: 3.5,
  moveSpeedCap: 1.8,
  jumpPowerCap: 1.45,
  countCap: 11, // extra copies per component (12 total); beyond this they merge (see Attacks)
  minCooldown: 0.6, // special cooldown floor (s)
};

/** Upgrade offer mix and roll ranges. */
export const OFFERS = {
  cards: 3,
  categoryWeights: { stat: 40, modifier: 40, component: 20 }, // normal level-ups
};

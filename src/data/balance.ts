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
  riseMargin: 24, // px of head-room kept below the max jump height
  reachSafety: 0.8, // only count 80% of the theoretical jump distance as reachable
};

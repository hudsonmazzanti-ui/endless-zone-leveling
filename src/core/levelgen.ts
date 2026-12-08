import type { LevelData, Ladder, Platform, SpawnPoint } from './level';
import { Rng, hashSeed } from './rng';
import { PHYSICS, WORLD } from '../data/physics';
import { LEVELGEN } from '../data/balance';

/**
 * Seeded level generation. Level N is generated from (WORLD_SEED, N, attempt), so it is identical
 * on every visit and for every player. Each result is checked for reachability with the base jump;
 * a failing layout is thrown away and regenerated from the next sub-seed.
 */
export function generateLevel(levelNumber: number, worldSeed = LEVELGEN.worldSeed): LevelData {
  for (let attempt = 0; attempt < 40; attempt++) {
    const lvl = buildLayout(levelNumber, new Rng(hashSeed(worldSeed, levelNumber, attempt)));
    if (isFullyReachable(lvl)) return lvl;
  }
  // Practically unreachable: fall back to removing unreachable platforms from attempt 0.
  const lvl = buildLayout(levelNumber, new Rng(hashSeed(worldSeed, levelNumber, 0)));
  const ok = reachableSet(lvl);
  const keep = lvl.platforms.map((_, i) => ok.has(i));
  const remap = new Map<number, number>();
  lvl.platforms = lvl.platforms.filter((_, i) => {
    if (keep[i]) remap.set(i, remap.size);
    return keep[i];
  });
  lvl.spawns = lvl.spawns.filter((s) => keep[s.platform]).map((s) => ({ ...s, platform: remap.get(s.platform)! }));
  lvl.ladders = [];
  return lvl;
}

export const isBossLevel = (n: number): boolean => n > 0 && n % 10 === 0;

function buildLayout(n: number, rng: Rng): LevelData {
  const G = WORLD.groundY;
  const T = WORLD.tierSpacing;
  const SW = WORLD.screenWidth;

  if (isBossLevel(n)) {
    // Boss arena: one wide screen, symmetric side ledges, no spawn points.
    const width = SW;
    const platforms: Platform[] = [
      { x: 0, y: G, w: width, oneWay: false },
      { x: 160, y: G - T, w: 280, oneWay: true },
      { x: width - 440, y: G - T, w: 280, oneWay: true },
      { x: width / 2 - 200, y: G - 2 * T, w: 400, oneWay: true },
    ];
    return { number: n, width, platforms, ladders: [], spawns: [], isBoss: true, isLong: false };
  }

  const isLong = n > 1 && rng.chance(LEVELGEN.longLevelChance);
  const screens = isLong ? rng.range(3, 4) : rng.range(1, 2);
  const width = Math.round((SW * screens) / 100) * 100;
  const tiers = isLong ? rng.int(1, 2) : rng.int(LEVELGEN.minTiers, LEVELGEN.maxTiers);

  const platforms: Platform[] = [{ x: 0, y: G, w: width, oneWay: false }];
  const margin = 220; // keep edges clear so walking in/out is on the ground
  for (let k = 1; k <= tiers; k++) {
    const baseY = G - k * T;
    const fill = isLong ? 0.35 : Math.max(0.35, 0.8 - (k - 1) * 0.12);
    let x = margin + rng.range(0, 200);
    while (x < width - margin - 160) {
      const w = Math.round(rng.range(LEVELGEN.platformMinW, LEVELGEN.platformMaxW));
      const right = Math.min(x + w, width - margin);
      if (right - x >= 140 && rng.chance(fill + 0.2)) {
        const y = baseY + Math.round(rng.range(-LEVELGEN.tierJitter, LEVELGEN.tierJitter));
        platforms.push({ x: Math.round(x), y, w: Math.round(right - x), oneWay: true });
      }
      x = right + rng.range(LEVELGEN.gapMin, LEVELGEN.gapMax);
    }
  }

  // Ladders: some upper platforms get a ladder down to whatever is beneath their middle area.
  const ladders: Ladder[] = [];
  for (let i = 1; i < platforms.length; i++) {
    const p = platforms[i];
    if (!rng.chance(LEVELGEN.ladderChance)) continue;
    const lx = Math.round(p.x + p.w * rng.range(0.25, 0.75));
    const below = platformBelow(platforms, lx, p.y);
    if (below === null) continue;
    ladders.push({ x: lx, top: p.y, bottom: platforms[below].y });
  }

  // Spawn points on platforms, weighted by width. Avoid the entry zones on the ground.
  // Higher zones are more crowded.
  const density = Math.min(LEVELGEN.densityMax, 1 + (n - 1) * LEVELGEN.densityPerLevel);
  const spawnCount = Math.max(
    LEVELGEN.minSpawns,
    Math.min(Math.round(LEVELGEN.maxSpawns * density), Math.round((width / SW) * LEVELGEN.spawnsPerScreen * density)),
  );
  const spawns: SpawnPoint[] = [];
  let guard = 0;
  while (spawns.length < spawnCount && guard++ < 500) {
    const pi = pickPlatform(platforms, rng);
    const p = platforms[pi];
    const edgePad = pi === 0 ? 320 : 30;
    if (p.w - edgePad * 2 < 20) continue;
    const x = Math.round(p.x + edgePad + rng.float() * (p.w - edgePad * 2));
    if (spawns.some((s) => s.platform === pi && Math.abs(s.x - x) < 90)) continue;
    spawns.push({ x, y: p.y, platform: pi });
  }

  return { number: n, width, platforms, ladders, spawns, isBoss: false, isLong };
}

function pickPlatform(platforms: Platform[], rng: Rng): number {
  const idx = platforms.map((_, i) => i);
  // The ground is huge, so damp its weight to keep enemies spread over tiers.
  return rng.weighted(idx, (i) => (i === 0 ? platforms[0].w * 0.35 : platforms[i].w));
}

function platformBelow(platforms: Platform[], x: number, y: number): number | null {
  let best: number | null = null;
  for (let i = 0; i < platforms.length; i++) {
    const p = platforms[i];
    if (p.y <= y + 20 || x < p.x + 20 || x > p.x + p.w - 20) continue;
    if (best === null || p.y < platforms[best].y) best = i;
  }
  return best;
}

/** Horizontal distance the base jump covers while rising `rise` px (rise>0 is up) and landing. */
export function jumpReach(rise: number): number {
  const v = PHYSICS.baseJumpVelocity;
  const g = PHYSICS.gravity;
  const disc = v * v - 2 * g * rise;
  if (disc < 0) return -1; // too high
  const t = (v + Math.sqrt(disc)) / g; // time when coming back down through that height
  return PHYSICS.baseMoveSpeed * t;
}

/** Can a player standing on A reach B with the base jump (or by walking off / dropping)? */
export function canReach(a: Platform, b: Platform): boolean {
  const rise = a.y - b.y; // positive if B is higher
  const gap = Math.max(0, b.x - (a.x + a.w), a.x - (b.x + b.w));
  // Conservative: needs the body to clear the gap with margin and some head room on the rise.
  if (rise > 0) {
    const maxRise = (PHYSICS.baseJumpVelocity ** 2) / (2 * PHYSICS.gravity);
    if (rise > maxRise - LEVELGEN.riseMargin) return false;
    const reach = jumpReach(rise + PHYSICS.playerSize * 0.2);
    return reach > 0 && gap + PHYSICS.playerSize <= reach * LEVELGEN.reachSafety;
  }
  // Same height or lower: walk off / jump across.
  const reach = jumpReach(Math.max(0, rise)) + Math.sqrt((2 * -Math.min(0, rise)) / PHYSICS.gravity) * PHYSICS.baseMoveSpeed;
  return gap + PHYSICS.playerSize <= reach * LEVELGEN.reachSafety;
}

export function reachableSet(lvl: LevelData): Set<number> {
  const seen = new Set<number>([0]);
  const queue = [0];
  const P = lvl.platforms;
  while (queue.length) {
    const i = queue.shift()!;
    for (let j = 0; j < P.length; j++) {
      if (seen.has(j)) continue;
      if (canReach(P[i], P[j])) {
        seen.add(j);
        queue.push(j);
      }
    }
    for (const l of lvl.ladders) {
      // Ladders connect the platform at their top with the one at their bottom, both ways.
      const top = P.findIndex((p) => p.y === l.top && l.x >= p.x && l.x <= p.x + p.w);
      const bot = P.findIndex((p) => p.y === l.bottom && l.x >= p.x && l.x <= p.x + p.w);
      for (const [from, to] of [[top, bot], [bot, top]]) {
        if (from === i && to >= 0 && !seen.has(to)) {
          seen.add(to);
          queue.push(to);
        }
      }
    }
  }
  return seen;
}

/** Every platform reachable from the ground, and the right edge reachable (ground spans the full width). */
export function isFullyReachable(lvl: LevelData): boolean {
  const ground = lvl.platforms[0];
  if (ground.x > 0 || ground.x + ground.w < lvl.width) return false;
  return reachableSet(lvl).size === lvl.platforms.length;
}

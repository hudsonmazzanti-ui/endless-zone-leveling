import { describe, expect, it } from 'vitest';
import { generateLevel, isFullyReachable } from '../src/core/levelgen';

describe('level generator', () => {
  it('is identical on every call for the same level', () => {
    expect(JSON.stringify(generateLevel(12))).toBe(JSON.stringify(generateLevel(12)));
  });
  it('levels 1-2000 are fully reachable with the base jump and have spawns', () => {
    let longCount = 0;
    for (let n = 1; n <= 2000; n++) {
      const l = generateLevel(n);
      expect(isFullyReachable(l), `level ${n}`).toBe(true);
      if (l.isBoss) expect(l.spawns.length).toBe(0);
      else expect(l.spawns.length).toBeGreaterThanOrEqual(6);
      if (l.isLong) longCount++;
    }
    expect(longCount).toBeGreaterThan(150);
    expect(longCount).toBeLessThan(350);
  });
});

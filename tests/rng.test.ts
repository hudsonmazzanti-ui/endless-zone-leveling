import { describe, expect, it } from 'vitest';
import { hashSeed, mulberry32 } from '../src/core/rng';

describe('rng', () => {
  it('is deterministic for the same seed', () => {
    const a = mulberry32(hashSeed(1, 12));
    const b = mulberry32(hashSeed(1, 12));
    for (let i = 0; i < 100; i++) expect(a()).toBe(b());
  });
  it('differs for different keys', () => {
    expect(hashSeed(1, 12)).not.toBe(hashSeed(1, 13));
  });
});

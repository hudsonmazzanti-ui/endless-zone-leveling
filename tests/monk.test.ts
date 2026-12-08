import { describe, it, expect } from 'vitest';
import { newCharacter } from '../src/core/character';
import { computeBuild } from '../src/core/build';
import { generateOffer, takeOffer } from '../src/core/upgrades';
import { UPGRADE_BY_ID } from '../src/data/upgrades';

describe('monk upgrades', () => {
  it('only offers monk pieces: mostly stats, monk milestones every 5th level', () => {
    const c = newCharacter('Test', 'circle', 0xffffff, 'fists');
    let stats = 0;
    let total = 0;
    for (let lvl = 2; lvl <= 60; lvl++) {
      c.level = lvl;
      const offers = generateOffer(c, computeBuild(c), lvl);
      expect(offers.length).toBe(3);
      for (const o of offers) {
        const p = UPGRADE_BY_ID[o.id];
        expect(p.classes).toContain('brawler');
        if (lvl % 5 === 0) expect(p.category).toBe('milestone');
        else {
          total++;
          if (p.category === 'stat') stats++;
        }
      }
      takeOffer(c, offers[0], lvl);
    }
    expect(stats / total).toBeGreaterThan(0.75);
  });

  it('never offers monk pieces to other classes', () => {
    const c = newCharacter('Test', 'circle', 0xffffff, 'warrior');
    for (let lvl = 2; lvl <= 30; lvl++) {
      for (const o of generateOffer(c, computeBuild(c), lvl)) expect(o.id.startsWith('mk_')).toBe(false);
    }
  });
});

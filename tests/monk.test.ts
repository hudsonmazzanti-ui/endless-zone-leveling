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

describe('subclasses', () => {
  for (const kit of ['warrior', 'bow', 'staff', 'fists', 'druid', 'rogue', 'cleric', 'warlock']) {
    it(`${kit}: level 50 offers three subclasses, then their upgrades appear`, () => {
      const c = newCharacter('Test', 'circle', 0xffffff, kit);
      c.level = 50;
      const offers = generateOffer(c, computeBuild(c), 50);
      expect(offers.length).toBe(3);
      for (const o of offers) expect(UPGRADE_BY_ID[o.id].subclass).toBe(true);
      takeOffer(c, offers[0], 50);
      const sub = offers[0].id.replace('sub_', '');
      let seen = 0;
      for (let lvl = 51; lvl <= 70; lvl++) {
        c.level = lvl;
        const o2 = generateOffer(c, computeBuild(c), lvl);
        for (const o of o2) {
          expect(UPGRADE_BY_ID[o.id].subclass).toBeFalsy();
          if (o.id.startsWith(`s_${sub}_`)) seen++;
        }
        takeOffer(c, o2[0], lvl);
      }
      expect(seen).toBeGreaterThan(5);
    });
  }
});

describe('new classes never run out of offers', () => {
  for (const kit of ['rogue', 'cleric', 'warlock']) {
    it(`${kit} gets 3 offers on every level 2..120`, () => {
      const c = newCharacter('T', 'circle', 0xffffff, kit);
      for (let lvl = 2; lvl <= 120; lvl++) {
        const offers = generateOffer(c, computeBuild(c), lvl);
        expect(offers.length).toBe(3);
        c.upgrades.push({ id: offers[0].id, rolls: offers[0].rolls, level: lvl });
        c.level = lvl;
      }
      const b = computeBuild(c);
      expect(Number.isFinite(b.stats.damage)).toBe(true);
    });
  }
});

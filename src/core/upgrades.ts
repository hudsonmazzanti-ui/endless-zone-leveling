/** Upgrade offers: prerequisite checks, weighted category draw, seeded rolls, descriptions. */
import type { Character, TakenUpgrade } from './character';
import type { Build } from './build';
import { ELEMENTS } from './build';
import { Rng, hashSeed } from './rng';
import { UPGRADES, UPGRADE_BY_ID, type UpgradePiece } from '../data/upgrades';
import { COMPONENTS } from '../data/components';
import { LEVELING, OFFERS } from '../data/balance';
import { classOfKit, CLASSES } from '../data/kits';
import { SUBCLASS_LEVEL } from '../data/upgrades/subclasses';

export interface Offer {
  id: string;
  rolls: Record<string, number>;
}

export const isMilestoneLevel = (level: number): boolean => level > 1 && level % LEVELING.milestoneEvery === 0;

const PROJECTILE_IDS = Object.values(COMPONENTS).filter((c) => c.kind === 'projectile' || c.kind === 'ground').map((c) => c.id);

export function countTaken(c: Character, id: string): number {
  let n = 0;
  for (const u of c.upgrades) if (u.id === id) n++;
  return n;
}

function has(b: Build, slot: 'basic' | 'special' | 'any', comp: string): boolean {
  const inSlot = (s: 'basic' | 'special') => (b[s].components[comp] ?? 0) > 0;
  return slot === 'any' ? inSlot('basic') || inSlot('special') : inSlot(slot);
}

/** Every requirement string must hold for the piece to be offered. */
/** Classes that only ever see their own upgrade list. */
const EXCLUSIVE_CLASSES = new Set(['brawler']);
/** Monk normal level-ups lean very heavily on stats. */
const EXCLUSIVE_WEIGHTS = { stat: 85, modifier: 15, component: 0 };

export function meetsRequirements(piece: UpgradePiece, c: Character, b: Build): boolean {
  if (piece.retired) return false;
  const cls = classOfKit(c.classId);
  if (EXCLUSIVE_CLASSES.has(cls) && !piece.classes?.includes(cls)) return false;
  if (piece.classes && !piece.classes.includes(classOfKit(c.classId))) return false;
  const taken = countTaken(c, piece.id);
  if (piece.unique && taken > 0) return false;
  if (piece.maxStacks !== undefined && taken >= piece.maxStacks) return false;
  for (const req of piece.requires ?? []) {
    const [kind, arg, arg2] = req.split(':');
    switch (kind) {
      case 'hasComponent':
        if (!has(b, (arg2 as 'basic' | 'special') ?? 'any', arg)) return false;
        break;
      case 'hasProjectile': {
        const slot = (arg as 'basic' | 'special' | undefined) ?? 'any';
        if (!PROJECTILE_IDS.some((id) => has(b, slot, id))) return false;
        break;
      }
      case 'hasElement':
        if (arg) {
          if (b.basic.elements[arg as keyof typeof b.basic.elements] <= 0 && b.special.elements[arg as keyof typeof b.basic.elements] <= 0) return false;
        } else if (!ELEMENTS.some((e) => b.basic.elements[e] > 0 || b.special.elements[e] > 0)) return false;
        break;
      case 'flag':
        if (!b.flags[arg]) return false;
        break;
      case 'notFlag':
        if (b.flags[arg]) return false;
        break;
      case 'minLevel':
        if (c.level < Number(arg)) return false;
        break;
      case 'taken':
        if (countTaken(c, arg) === 0) return false;
        break;
    }
  }
  return true;
}

export function rollPiece(piece: UpgradePiece, rng: Rng): Record<string, number> {
  const out: Record<string, number> = {};
  for (const [k, r] of Object.entries(piece.rolls)) {
    const v = rng.range(r.min, r.max);
    out[k] = r.int ? Math.round(v) : Math.round(v * 1000) / 1000;
  }
  return out;
}

function categoryOf(p: UpgradePiece): 'stat' | 'modifier' | 'component' | 'milestone' {
  return p.category;
}

/**
 * Three distinct offers for the given player level, seeded by (character seed, level, rerolls),
 * so the same character always sees the same offer for a level and different characters differ.
 */
export function generateOffer(c: Character, b: Build, forLevel: number): Offer[] {
  const rng = new Rng(hashSeed(c.seed, forLevel, c.rerolls, 'offer'));
  // Level 50+: the next milestone offers the class's subclasses until one is chosen.
  if (forLevel >= SUBCLASS_LEVEL && isMilestoneLevel(forLevel) && !b.flags.subclass) {
    const subs = UPGRADES.filter((p) => p.subclass && meetsRequirements(p, c, b));
    if (subs.length) return subs.slice(0, OFFERS.cards).map((p) => ({ id: p.id, rolls: rollPiece(p, rng) }));
  }
  const eligible = UPGRADES.filter((p) => !p.subclass && meetsRequirements(p, c, b));
  const picked: UpgradePiece[] = [];
  const take = (pool: UpgradePiece[]) => {
    const left = pool.filter((p) => !picked.includes(p));
    if (!left.length) return false;
    picked.push(rng.weighted(left, (p) => p.weight ?? 10));
    return true;
  };

  if (isMilestoneLevel(forLevel)) {
    const ms = eligible.filter((p) => categoryOf(p) === 'milestone');
    while (picked.length < OFFERS.cards && take(ms));
    // Out of milestones (very late game): big component/modifier pieces fill in.
    while (picked.length < OFFERS.cards && take(eligible.filter((p) => p.category === 'component'))) ;
  }
  const weights = EXCLUSIVE_CLASSES.has(classOfKit(c.classId)) ? EXCLUSIVE_WEIGHTS : OFFERS.categoryWeights;
  let guard = 0;
  while (picked.length < OFFERS.cards && guard++ < 50) {
    const cats = (['stat', 'modifier', 'component'] as const).filter((cat) =>
      weights[cat] > 0 && eligible.some((p) => p.category === cat && !picked.includes(p)),
    );
    if (!cats.length) break;
    const cat = rng.weighted(cats, (k) => weights[k]);
    take(eligible.filter((p) => p.category === cat));
  }
  return picked.map((p) => ({ id: p.id, rolls: rollPiece(p, rng) }));
}

/** Human description with rolled values filled in. Fractions under 1 shown as percents where desc has %. */
export function describe(id: string, rolls: Record<string, number>): string {
  const piece = UPGRADE_BY_ID[id];
  if (!piece) return id;
  return piece.desc.replace(/\{(\w+)\}(%?)/g, (_, k: string, pctSign: string) => {
    const v = rolls[k] ?? 0;
    if (pctSign) return `${Math.round(v * 1000) / 10}%`;
    return Number.isInteger(v) ? `${v}` : `${Math.round(v * 10) / 10}`;
  });
}

/** The chosen subclass's name, if any. */
export function subclassName(c: Character): string | null {
  for (const u of c.upgrades) if (UPGRADE_BY_ID[u.id]?.subclass) return UPGRADE_BY_ID[u.id].name;
  return null;
}

/** "Warrior" or "Warrior · Paladin". */
export function classTitle(c: Character): string {
  const sub = subclassName(c);
  return CLASSES[classOfKit(c.classId)].name + (sub ? ` · ${sub}` : '');
}

export function takeOffer(c: Character, offer: Offer, level: number): TakenUpgrade {
  const t: TakenUpgrade = { id: offer.id, rolls: { ...offer.rolls }, level };
  c.upgrades.push(t);
  return t;
}

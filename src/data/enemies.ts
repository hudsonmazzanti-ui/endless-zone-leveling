/**
 * Enemy types. Shape tells you the type; color tells you the difficulty (data/palette.ts).
 * To add a type: add an entry here and, if it needs new movement, a behavior in systems/EnemyAI.ts.
 */
import type { ShapeId } from '../systems/Shapes';

export type BehaviorId = 'walker' | 'charger' | 'flyer' | 'shooter' | 'boss';

export interface EnemyDef {
  id: string;
  name: string;
  shape: ShapeId;
  behavior: BehaviorId;
  radius: number; // px
  hpMul: number; // x enemyHp(level)
  dmgMul: number; // x enemyDamage(level)
  xpMul: number; // x enemyXp(level)
  speed: number; // px/s patrol speed
  unlockLevel: number; // first world level it can spawn on
  weight: number; // spawn weight once unlocked
  flying?: boolean;
  // behavior tuning
  dashSpeed?: number;
  aggroRange?: number;
  fireInterval?: number;
  projectileSpeed?: number;
  keepDistance?: number;
}

export const ENEMIES: Record<string, EnemyDef> = {
  walker: { id: 'walker', name: 'Walker', shape: 'square', behavior: 'walker', radius: 20, hpMul: 1, dmgMul: 1, xpMul: 1, speed: 70, unlockLevel: 1, weight: 10 },
  charger: {
    id: 'charger', name: 'Charger', shape: 'triangle', behavior: 'charger', radius: 21, hpMul: 0.9, dmgMul: 1.3, xpMul: 1.15,
    speed: 75, unlockLevel: 3, weight: 7, dashSpeed: 520, aggroRange: 320,
  },
  flyer: {
    id: 'flyer', name: 'Flyer', shape: 'circle', behavior: 'flyer', radius: 18, hpMul: 0.75, dmgMul: 0.9, xpMul: 1.1,
    speed: 65, unlockLevel: 6, weight: 6, flying: true, aggroRange: 520,
  },
  shooter: {
    id: 'shooter', name: 'Shooter', shape: 'diamond', behavior: 'shooter', radius: 20, hpMul: 0.8, dmgMul: 0.85, xpMul: 1.25,
    speed: 60, unlockLevel: 9, weight: 5, aggroRange: 650, fireInterval: 2.4, projectileSpeed: 230, keepDistance: 260,
  },
  boss: {
    id: 'boss', name: 'Guardian', shape: 'hexagon', behavior: 'boss', radius: 62, hpMul: 15, dmgMul: 1.6, xpMul: 20,
    speed: 90, unlockLevel: 10, weight: 0, dashSpeed: 560, fireInterval: 3, projectileSpeed: 260,
  },
};

export const SPAWNABLE = Object.values(ENEMIES).filter((e) => e.weight > 0);

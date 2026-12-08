import type { LevelData } from '../core/level';
import { WORLD } from './physics';

const g = WORLD.groundY;
const t = WORLD.tierSpacing;

/** Hand-made level used to tune movement (stage 2). */
export const TEST_LEVEL: LevelData = {
  number: 0,
  width: 2560,
  isBoss: false,
  isLong: false,
  platforms: [
    { x: 0, y: g, w: 2560, oneWay: false },
    { x: 200, y: g - t, w: 320, oneWay: true },
    { x: 620, y: g - 2 * t, w: 280, oneWay: true },
    { x: 980, y: g - t, w: 360, oneWay: true },
    { x: 1100, y: g - 3 * t, w: 300, oneWay: true },
    { x: 1500, y: g - 2 * t, w: 400, oneWay: true },
    { x: 1960, y: g - t, w: 300, oneWay: true },
    { x: 2000, y: g - 4 * t, w: 340, oneWay: true },
  ],
  ladders: [{ x: 1700, top: g - 2 * t, bottom: g }],
  spawns: [],
};

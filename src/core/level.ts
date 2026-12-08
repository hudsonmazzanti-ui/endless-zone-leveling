/** Level data: plain, serializable, no rendering references. */

export interface Platform {
  x: number; // left edge
  y: number; // top surface
  w: number;
  oneWay: boolean; // can be jumped up through and dropped down through
}

export interface Ladder {
  x: number; // centre
  top: number; // y of top end (sits on a platform top)
  bottom: number; // y of bottom end (ground or lower platform top)
}

export interface SpawnPoint {
  x: number;
  y: number; // feet position (platform top)
  platform: number; // index into platforms
}

export interface LevelData {
  number: number;
  width: number;
  platforms: Platform[]; // index 0 is always the ground
  ladders: Ladder[];
  spawns: SpawnPoint[];
  isBoss: boolean;
  isLong: boolean;
}

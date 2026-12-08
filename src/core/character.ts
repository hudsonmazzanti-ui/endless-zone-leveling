/**
 * The character record: self-contained, JSON-serializable, no rendering references.
 * It stores the list of upgrades TAKEN (with their rolled values), never computed stats,
 * so balance changes apply to old saves.
 */
import type { ShapeId } from '../systems/Shapes';
import { hashSeed } from './rng';

export const SAVE_VERSION = 1;

export interface TakenUpgrade {
  id: string; // piece id in data/upgrades
  rolls: Record<string, number>; // exact rolled values
  level: number; // player level when taken
}

export interface Character {
  saveVersion: number;
  id: string;
  name: string;
  shape: ShapeId;
  color: number;
  eyes?: string; // cosmetics (optional on old saves)
  hat?: string;
  trim?: number; // outline color
  accent?: number; // hat / detail color
  classId: string; // starting kit (sets stats and class)
  activeKit?: string; // warriors: weapon currently in hand
  seed: number; // per-character seed for upgrade offers
  level: number;
  xp: number;
  currentLevel: number; // world level the character is in
  furthestLevel: number;
  checkpoints: number[]; // world levels whose boss was killed (safe + teleport targets)
  upgrades: TakenUpgrade[];
  rerolls: number; // dev panel offer rerolls (part of the offer seed)
  pendingLevelUps: number; // level-ups whose card has not been picked yet
  createdAt: number;
  playSeconds: number;
}

export function newCharacter(name: string, shape: ShapeId, color: number, classId = 'warrior', look: { eyes?: string; hat?: string; trim?: number; accent?: number } = {}): Character {
  const now = Date.now();
  return {
    saveVersion: SAVE_VERSION,
    id: `${now.toString(36)}${Math.floor(Math.random() * 1e6).toString(36)}`,
    name,
    shape,
    color,
    ...look,
    classId,
    seed: hashSeed(now, Math.random() * 1e9, name),
    level: 1,
    xp: 0,
    currentLevel: 1,
    furthestLevel: 1,
    checkpoints: [],
    upgrades: [],
    rerolls: 0,
    pendingLevelUps: 0,
    createdAt: now,
    playSeconds: 0,
  };
}

/** Highest unlocked checkpoint (where you respawn), or 1. */
export const respawnLevel = (c: Character): number => (c.checkpoints.length ? Math.max(...c.checkpoints) : 1);

/**
 * Saving: three slots in localStorage, versioned JSON with a migration hook,
 * and portable save codes (deflate + base64url + checksum).
 */
import { deflateSync, inflateSync, strToU8, strFromU8 } from 'fflate';
import { SAVE_VERSION, type Character } from './character';

export const SLOT_COUNT = 3;
const KEY = (i: number) => `ezl.slot.${i}`;
const META_KEY = 'ezl.meta';

export interface Meta {
  installPromptDismissed: boolean;
  lastSlot: number;
}

/** Upgrade old saves to the current format. Add a case per version bump. */
export function migrate(raw: Record<string, unknown>): Character {
  const c = raw as unknown as Character;
  let v = (raw.saveVersion as number) ?? 0;
  if (v < 1) {
    // Pre-release saves: fill any missing fields.
    c.checkpoints ??= [];
    c.upgrades ??= [];
    c.rerolls ??= 0;
    c.pendingLevelUps ??= 0;
    c.playSeconds ??= 0;
    v = 1;
  }
  // if (v < 2) { ...; v = 2; }
  c.saveVersion = SAVE_VERSION;
  c.furthestLevel ??= c.currentLevel ?? 1;
  return c;
}

function storage(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export function loadSlot(i: number): Character | null {
  const s = storage()?.getItem(KEY(i));
  if (!s) return null;
  try {
    return migrate(JSON.parse(s));
  } catch {
    return null;
  }
}

export function saveSlot(i: number, c: Character): void {
  try {
    storage()?.setItem(KEY(i), JSON.stringify(c));
  } catch (e) {
    console.warn('save failed', e);
  }
}

export function deleteSlot(i: number): void {
  storage()?.removeItem(KEY(i));
}

export function loadMeta(): Meta {
  try {
    return { installPromptDismissed: false, lastSlot: 0, ...JSON.parse(storage()?.getItem(META_KEY) ?? '{}') };
  } catch {
    return { installPromptDismissed: false, lastSlot: 0 };
  }
}

export function saveMeta(m: Meta): void {
  storage()?.setItem(META_KEY, JSON.stringify(m));
}

/** FNV-1a 32-bit as 8 hex chars. */
export function checksum(s: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(8, '0');
}

const toB64Url = (u8: Uint8Array): string => {
  let bin = '';
  for (let i = 0; i < u8.length; i++) bin += String.fromCharCode(u8[i]);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};
const fromB64Url = (s: string): Uint8Array => {
  const b = atob(s.replace(/-/g, '+').replace(/_/g, '/'));
  const u8 = new Uint8Array(b.length);
  for (let i = 0; i < b.length; i++) u8[i] = b.charCodeAt(i);
  return u8;
};

const CODE_PREFIX = 'EZ1';

/** Character -> "EZ1.<payload>.<checksum>" */
export function exportCode(c: Character): string {
  const payload = toB64Url(deflateSync(strToU8(JSON.stringify(c)), { level: 9 }));
  return `${CODE_PREFIX}.${payload}.${checksum(payload)}`;
}

export class SaveCodeError extends Error {}

export function importCode(code: string): Character {
  const clean = code.trim().replace(/\s+/g, '');
  const parts = clean.split('.');
  if (parts.length !== 3 || parts[0] !== CODE_PREFIX) throw new SaveCodeError("That doesn't look like a save code.");
  const [, payload, sum] = parts;
  if (checksum(payload) !== sum) throw new SaveCodeError('That save code looks damaged or edited.');
  try {
    const c = migrate(JSON.parse(strFromU8(inflateSync(fromB64Url(payload)))));
    if (typeof c.name !== 'string' || typeof c.level !== 'number' || !Array.isArray(c.upgrades)) throw new Error('bad');
    return c;
  } catch {
    throw new SaveCodeError('That save code looks damaged or edited.');
  }
}

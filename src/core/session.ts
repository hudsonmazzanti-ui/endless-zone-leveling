/** The currently played character and its slot. Shared by scenes. */
import type { Character } from './character';
import { saveSlot, loadMeta, saveMeta } from './save';

export const session: { slot: number; character: Character | null } = { slot: 0, character: null };

export function startSession(slot: number, c: Character): void {
  session.slot = slot;
  session.character = c;
  const m = loadMeta();
  m.lastSlot = slot;
  saveMeta(m);
}

/** Autosave the active character. Safe to call often. */
export function autosave(): void {
  if (session.character) saveSlot(session.slot, session.character);
}

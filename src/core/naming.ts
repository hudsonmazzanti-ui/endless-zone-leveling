/** Generated display names for attack slots, built from the pieces taken. */
import type { Build, ElementId, SlotSpec } from './build';
import { ELEMENTS } from './build';
import type { Character } from './character';
import { KITS } from '../data/kits';
import { UPGRADE_BY_ID } from '../data/upgrades';
import { COMPONENTS } from '../data/components';

const ELEMENT_ADJ: Record<ElementId, string> = {
  fire: 'Blazing', ice: 'Frozen', lightning: 'Thundering', poison: 'Venomous', void: 'Void', holy: 'Holy',
};
const COUNT_WORDS = ['', 'Twin', 'Triple', 'Quad', 'Penta', 'Hexa', 'Myriad'];

export function slotName(c: Character, b: Build, which: 'basic' | 'special'): string {
  const kit = KITS[c.classId] ?? KITS.warrior;
  const slot: SlotSpec = b[which];
  const words: string[] = [];

  // Count word: twin weapons and fan copies.
  const copies = (slot.twin ? 2 : 1) * (1 + Math.floor(slot.mods.count));
  if (copies > 1) words.push(COUNT_WORDS[Math.min(copies - 1, COUNT_WORDS.length - 1)]);

  // The most recent non-element modifier prefix for this slot.
  for (let i = c.upgrades.length - 1; i >= 0; i--) {
    const p = UPGRADE_BY_ID[c.upgrades[i].id];
    if (!p?.nameWords?.prefix || p.id.startsWith('e_')) continue;
    if (p.slot && p.slot !== which && p.slot !== 'both') continue;
    if (p.nameWords.prefix === 'Twin') continue;
    words.push(p.nameWords.prefix);
    break;
  }

  // Up to two strongest elements.
  const els = ELEMENTS.filter((e) => slot.elements[e] > 0).sort((a, z) => slot.elements[z] - slot.elements[a]).slice(0, 2);
  for (const e of els) words.push(ELEMENT_ADJ[e]);

  // The most-stacked added component.
  const base = new Set((which === 'basic' ? kit.basic : kit.special).components);
  let best = '';
  let bestN = 0;
  for (const [id, n] of Object.entries(slot.components)) {
    if (base.has(id) || id === 'orbit') continue;
    if (n > bestN) { best = id; bestN = n; }
  }
  if (best) words.push(COMPONENTS[best]?.noun ?? '');
  if (which === 'special' && b.flags.meteor) words.push('Meteor');
  words.push(which === 'basic' ? kit.weaponNoun : kit.specialNoun);

  const seen = new Set<string>();
  return words.filter((w) => w && !seen.has(w) && seen.add(w)).slice(-6).join(' ');
}

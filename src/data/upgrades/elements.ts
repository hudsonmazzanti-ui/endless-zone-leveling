import type { UpgradePiece } from '../upgrades';
import type { ElementId } from '../../core/build';

const EL: Array<{ id: ElementId; adj: string; desc: string }> = [
  { id: 'fire', adj: 'Blazing', desc: 'burn over time' },
  { id: 'ice', adj: 'Frozen', desc: 'slow enemies' },
  { id: 'lightning', adj: 'Thundering', desc: 'chain lightning to nearby enemies' },
  { id: 'poison', adj: 'Venomous', desc: 'stacking poison' },
  { id: 'void', adj: 'Void', desc: 'pull enemies in' },
  { id: 'holy', adj: 'Holy', desc: 'heal you a little on kill' },
];

const title = (s: string) => s[0].toUpperCase() + s.slice(1);

/** Elements: each adds an on-hit effect. Taking it again strengthens it. */
export const ELEMENT_PIECES: UpgradePiece[] = EL.flatMap((e) => [
  {
    id: `e_${e.id}_basic`, name: `${title(e.id)} Edge`, category: 'modifier', slot: 'basic', desc: `Basic attack gains ${e.id}: ${e.desc}`,
    rolls: {}, effects: [{ op: 'element', slot: 'basic', element: e.id, value: 1 }], maxStacks: 6, nameWords: { prefix: e.adj },
  } as UpgradePiece,
  {
    id: `e_${e.id}_special`, name: `${title(e.id)} Surge`, category: 'modifier', slot: 'special', desc: `Special gains ${e.id}: ${e.desc}`,
    rolls: {}, effects: [{ op: 'element', slot: 'special', element: e.id, value: 1 }], maxStacks: 6, nameWords: { prefix: e.adj },
  } as UpgradePiece,
  {
    id: `e_${e.id}_amp`, name: `${title(e.id)} Mastery`, category: 'modifier', slot: 'both', desc: `${title(e.id)} effects +{v}% stronger on both attacks`,
    rolls: { v: { min: 0.4, max: 0.6 } }, effects: [{ op: 'element', slot: 'both', element: e.id, value: 'v' }],
    requires: [`hasElement:${e.id}`], weight: 7,
  } as UpgradePiece,
]);

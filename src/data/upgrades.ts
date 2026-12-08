/**
 * The upgrade pool. Every piece is a self-describing data record: id, category, prerequisites,
 * roll ranges and a list of declarative effects. To add a piece, add a record to a list below.
 *
 * Effects only ever ADD: a new component, a stack of one, or a bigger number.
 */
import type { StatBlock } from '../core/stats';
import type { ElementId, SlotMods, TriggerOn } from '../core/build';
import { STAT_PIECES } from './upgrades/stats';
import { COMPONENT_PIECES } from './upgrades/components';
import { ELEMENT_PIECES } from './upgrades/elements';
import { MODIFIER_PIECES } from './upgrades/modifiers';
import { SPECIAL_PIECES } from './upgrades/special';
import { TRIGGER_PIECES } from './upgrades/triggers';
import { MILESTONE_PIECES } from './upgrades/milestones';
import { MOVEMENT_PIECES } from './upgrades/movement';
import { CLASS_PIECES } from './upgrades/classes';
import { SUBCLASS_PIECES } from './upgrades/subclasses';
import { EXTRA_PIECES } from './upgrades/extras';
import { DND_PIECES } from './upgrades/dnd';

export type Category = 'stat' | 'modifier' | 'component' | 'milestone';
export type SlotTarget = 'basic' | 'special' | 'both';

/** A value is either a key into the rolled values, or a fixed number. */
type V = string | number;

export type Effect =
  | { op: 'statFlat'; stat: keyof StatBlock; value: V }
  | { op: 'statPct'; stat: keyof StatBlock; value: V }
  | { op: 'component'; slot: SlotTarget; component: string }
  | { op: 'mod'; slot: SlotTarget; mod: keyof SlotMods; value: V }
  | { op: 'element'; slot: SlotTarget; element: ElementId; value: V }
  | { op: 'special'; field: 'cooldown' | 'manaCost' | 'charges' | 'doubleCast' | 'alsoBasic'; value: V }
  | { op: 'twin' }
  | { op: 'trigger'; on: TriggerOn; component: string; value: V; n?: number }
  | { op: 'flag'; flag: string }
  | { op: 'flagAdd'; flag: string; value: V };

/**
 * Prerequisites, all must hold:
 *  - 'hasComponent:x' / 'hasProjectile' / 'hasElement' / 'hasElement:fire' / 'notFlag:x' / 'flag:x' / 'minLevel:N'
 */
export type Req = string;

export interface RollRange {
  min: number;
  max: number;
  int?: boolean; // round to whole number
}

export interface UpgradePiece {
  id: string;
  name: string;
  category: Category;
  /** Short text with {roll} placeholders, e.g. "+{v}% damage". Percent rolls are stored as fractions. */
  desc: string;
  rolls: Record<string, RollRange>;
  effects: Effect[];
  requires?: Req[];
  unique?: boolean; // can only be taken once
  maxStacks?: number;
  weight?: number; // relative weight inside its category (default 10)
  /** Words for generated names. */
  nameWords?: { prefix?: string; noun?: string };
  slot?: SlotTarget; // which slot it builds (for grouping on the build screen)
  classes?: string[]; // only offered to these classes (warrior, archer, wizard, brawler)
  subclass?: boolean; // a level-50 subclass choice
  retired?: boolean; // kept so old saves still apply it, never offered again
}

export const UPGRADES: UpgradePiece[] = [
  ...STAT_PIECES,
  ...MOVEMENT_PIECES,
  ...CLASS_PIECES,
  ...DND_PIECES,
  ...COMPONENT_PIECES,
  ...ELEMENT_PIECES,
  ...MODIFIER_PIECES,
  ...SPECIAL_PIECES,
  ...TRIGGER_PIECES,
  ...MILESTONE_PIECES,
  ...SUBCLASS_PIECES,
  ...EXTRA_PIECES,
];

export const UPGRADE_BY_ID: Record<string, UpgradePiece> = Object.fromEntries(UPGRADES.map((u) => [u.id, u]));

/** Text summaries of a build for the build screen and sharing. */
import type { Character } from './character';
import { computeBuild, type Build } from './build';
import { slotName } from './naming';
import { describe } from './upgrades';
import { UPGRADE_BY_ID } from '../data/upgrades';
import { STAT_KEYS, STAT_LABELS, type StatBlock } from './stats';
import { SHAPES } from '../systems/Shapes';
import { KITS, CLASSES, classOfKit } from '../data/kits';

export function formatStat(k: keyof StatBlock, v: number): string {
  if (k === 'critChance' || k === 'lifesteal' || k === 'critDamage') return `${Math.round(v * 1000) / 10}%`;
  if (k === 'moveSpeed' || k === 'attackSpeed' || k === 'jumpPower' || k === 'area') return `x${v.toFixed(2)}`;
  if (k === 'hpRegen' || k === 'manaRegen') return v.toFixed(1);
  return `${Math.round(v)}`;
}

export function statLines(b: Build): string[] {
  return STAT_KEYS.map((k) => `${STAT_LABELS[k]}: ${formatStat(k, b.stats[k])}`);
}

export type Group = 'Attack' | 'Special' | 'Stats' | 'Milestones' | 'Triggers';

export function groupedUpgrades(c: Character): Record<Group, string[]> {
  const out: Record<Group, string[]> = { Attack: [], Special: [], Stats: [], Milestones: [], Triggers: [] };
  c.upgrades.forEach((u, i) => {
    const p = UPGRADE_BY_ID[u.id];
    if (!p) return;
    const line = `${i + 1}. ${p.name} (Lv ${u.level}): ${describe(u.id, u.rolls)}`;
    if (p.category === 'milestone') out.Milestones.push(line);
    else if (p.category === 'stat') out.Stats.push(line);
    else if (p.id.startsWith('t_')) out.Triggers.push(line);
    else if (p.slot === 'special') out.Special.push(line);
    else out.Attack.push(line);
  });
  return out;
}

export function buildSummary(c: Character): string {
  const b = computeBuild(c);
  const shape = SHAPES.includes(c.shape) ? c.shape : 'shape';
  const ms = c.upgrades.filter((u) => UPGRADE_BY_ID[u.id]?.category === 'milestone').map((u) => UPGRADE_BY_ID[u.id].name);
  return [
    `${c.name} - Lv ${c.level} ${shape} ${CLASSES[classOfKit(c.classId)].name} with ${(KITS[c.classId]?.name ?? 'Sword').toLowerCase()} (furthest zone ${c.furthestLevel})`,
    `Attack: ${slotName(c, b, 'basic')}`,
    `Special: ${slotName(c, b, 'special')}`,
    ms.length ? `Milestones: ${ms.join(', ')}` : '',
    `HP ${Math.round(b.stats.maxHp)} | DMG ${Math.round(b.stats.damage)} | DEF ${Math.round(b.stats.defense)} | ${c.upgrades.length} upgrades`,
    '#EndlessZone',
  ].filter(Boolean).join('\n');
}

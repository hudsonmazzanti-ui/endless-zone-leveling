import type { UpgradePiece } from '../upgrades';

/** Triggers: fire a chosen effect when something happens. Power = damage multiplier. */
export const TRIGGER_PIECES: UpgradePiece[] = [
  { id: 't_kill_nova', name: 'Death Burst', category: 'modifier', slot: 'both', desc: 'On kill: release a nova ({v}x power)', rolls: { v: { min: 0.6, max: 0.9 } }, effects: [{ op: 'trigger', on: 'kill', component: 'aura', value: 'v' }], maxStacks: 3 },
  { id: 't_kill_bolt', name: 'Soul Shot', category: 'modifier', slot: 'both', desc: 'On kill: fire a homing-free bolt ({v}x power)', rolls: { v: { min: 0.8, max: 1.1 } }, effects: [{ op: 'trigger', on: 'kill', component: 'bolt', value: 'v' }], maxStacks: 3 },
  { id: 't_hurt_nova', name: 'Retaliation', category: 'modifier', slot: 'both', desc: 'When hit: release a nova ({v}x power)', rolls: { v: { min: 1.2, max: 1.8 } }, effects: [{ op: 'trigger', on: 'hurt', component: 'aura', value: 'v' }], maxStacks: 3 },
  { id: 't_jump_wave', name: 'Stomp', category: 'modifier', slot: 'both', desc: 'On jump: send a shockwave ({v}x power)', rolls: { v: { min: 0.7, max: 1.0 } }, effects: [{ op: 'trigger', on: 'jump', component: 'shockwave', value: 'v' }], maxStacks: 3 },
  { id: 't_nth_strike', name: 'Rhythm', category: 'modifier', slot: 'both', desc: 'Every 4th attack: call down a strike ({v}x power)', rolls: { v: { min: 1.2, max: 1.6 } }, effects: [{ op: 'trigger', on: 'nthAttack', component: 'skystrike', value: 'v', n: 4 }], maxStacks: 3 },
  { id: 't_full_bolt', name: 'Overflow', category: 'modifier', slot: 'both', desc: 'While at full HP: fire a bolt every 1.5s ({v}x power)', rolls: { v: { min: 0.9, max: 1.3 } }, effects: [{ op: 'trigger', on: 'fullHp', component: 'bolt', value: 'v' }], maxStacks: 3 },
  { id: 't_kill_hazard', name: 'Corpse Fire', category: 'modifier', slot: 'both', desc: 'On kill: leave a hazard ({v}x power)', rolls: { v: { min: 0.8, max: 1.2 } }, effects: [{ op: 'trigger', on: 'kill', component: 'hazard', value: 'v' }], maxStacks: 3 },
];

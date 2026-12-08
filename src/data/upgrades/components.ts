import type { UpgradePiece } from '../upgrades';

/** New delivery components. Each adds a piece to an attack slot; repeat picks stack it. */
export const COMPONENT_PIECES: UpgradePiece[] = [
  { id: 'c_thrown', name: 'Throwing Arm', category: 'component', slot: 'basic', desc: 'Basic attack also throws a spinning copy of your weapon', rolls: {}, effects: [{ op: 'component', slot: 'basic', component: 'thrown' }], maxStacks: 6, nameWords: { noun: 'Glaive' } },
  { id: 'c_bolt', name: 'Arcane Bolt', category: 'component', slot: 'basic', desc: 'Basic attack also fires a bolt forward', rolls: {}, effects: [{ op: 'component', slot: 'basic', component: 'bolt' }], maxStacks: 6, nameWords: { noun: 'Comet' } },
  { id: 'c_shockwave', name: 'Earthsplitter', category: 'component', slot: 'basic', desc: 'Basic attack also sends a shockwave along the ground', rolls: {}, effects: [{ op: 'component', slot: 'basic', component: 'shockwave' }], maxStacks: 5, nameWords: { noun: 'Quake' } },
  { id: 'c_aura', name: 'Pulse', category: 'component', slot: 'basic', desc: 'Basic attack also pulses a damage aura around you', rolls: {}, effects: [{ op: 'component', slot: 'basic', component: 'aura' }], maxStacks: 4, nameWords: { noun: 'Nova' } },
  { id: 'c_hazard', name: 'Scorched Earth', category: 'component', slot: 'basic', desc: 'Basic attack also drops a lingering hazard', rolls: {}, effects: [{ op: 'component', slot: 'basic', component: 'hazard' }], maxStacks: 4, nameWords: { noun: 'Mire' } },
  { id: 'c_skystrike', name: 'Call Lightning', category: 'component', slot: 'basic', desc: 'Basic attack also calls down a strike on the nearest enemy', rolls: {}, effects: [{ op: 'component', slot: 'basic', component: 'skystrike' }], maxStacks: 4, nameWords: { noun: 'Thunderfall' } },
  { id: 'c_orbit', name: 'Guardian Blade', category: 'component', slot: 'basic', desc: 'Summon a blade that orbits you and cuts enemies', rolls: {}, effects: [{ op: 'component', slot: 'basic', component: 'orbit' }], maxStacks: 6, nameWords: { noun: 'Halo' } },
  { id: 'cs_thrown', name: 'Blade Storm', category: 'component', slot: 'special', desc: 'Special also throws spinning weapon copies', rolls: {}, effects: [{ op: 'component', slot: 'special', component: 'thrown' }], maxStacks: 5, nameWords: { noun: 'Storm' } },
  { id: 'cs_bolt', name: 'Arcane Barrage', category: 'component', slot: 'special', desc: 'Special also fires a bolt', rolls: {}, effects: [{ op: 'component', slot: 'special', component: 'bolt' }], maxStacks: 5, nameWords: { noun: 'Barrage' } },
  { id: 'cs_shockwave', name: 'Seismic Slam', category: 'component', slot: 'special', desc: 'Special also sends shockwaves along the ground', rolls: {}, effects: [{ op: 'component', slot: 'special', component: 'shockwave' }], maxStacks: 4, nameWords: { noun: 'Slam' } },
  { id: 'cs_hazard', name: 'Burning Ground', category: 'component', slot: 'special', desc: 'Special also leaves a lingering hazard', rolls: {}, effects: [{ op: 'component', slot: 'special', component: 'hazard' }], maxStacks: 4, nameWords: { noun: 'Pyre' } },
  { id: 'cs_skystrike', name: 'Heaven Strike', category: 'component', slot: 'special', desc: 'Special also calls down a strike', rolls: {}, effects: [{ op: 'component', slot: 'special', component: 'skystrike' }], maxStacks: 4, nameWords: { noun: 'Judgement' } },
  { id: 'cs_aura', name: 'Shock Nova', category: 'component', slot: 'special', desc: 'Special also releases a nova', rolls: {}, effects: [{ op: 'component', slot: 'special', component: 'aura' }], maxStacks: 4, nameWords: { noun: 'Nova' } },
];

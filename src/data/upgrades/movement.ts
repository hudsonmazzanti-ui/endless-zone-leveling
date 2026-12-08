import type { UpgradePiece } from '../upgrades';

/** Movement upgrades. Offered with the stat cards. */
export const MOVEMENT_PIECES: UpgradePiece[] = [
  { id: 'mv_doublejump', name: 'Double Jump', category: 'stat', desc: 'Jump again in mid-air (stacks to a triple jump)', rolls: {}, effects: [{ op: 'flag', flag: 'doubleJump' }], maxStacks: 2, weight: 9 },
  { id: 'mv_airdash', name: 'Air Dash', category: 'stat', desc: 'Press Jump in the air with no jumps left to dash forward', rolls: {}, effects: [{ op: 'flag', flag: 'airDash' }], unique: true, weight: 8 },
  { id: 'mv_glide', name: 'Glide', category: 'stat', desc: 'Hold Jump while falling to glide down slowly', rolls: {}, effects: [{ op: 'flag', flag: 'glide' }], unique: true, weight: 7 },
  { id: 'mv_pound', name: 'Ground Pound', category: 'stat', desc: 'Down + Jump in the air slams down, sending shockwaves both ways', rolls: {}, effects: [{ op: 'flag', flag: 'groundPound' }], maxStacks: 3, weight: 8 },
  { id: 'mv_blink', name: 'Blink Strike', category: 'stat', desc: 'Your special also dashes you forward (briefly invulnerable)', rolls: {}, effects: [{ op: 'flag', flag: 'blinkDash' }], unique: true, weight: 7 },
  { id: 'mv_momentum', name: 'Running Start', category: 'stat', desc: 'After running for a moment, move 12% faster (stacks)', rolls: {}, effects: [{ op: 'flag', flag: 'momentum' }], maxStacks: 3, weight: 8 },
  { id: 'mv_sprint', name: 'Fleetfoot', category: 'stat', desc: '+{v}% move speed and +{j}% jump height', rolls: { v: { min: 0.05, max: 0.08 }, j: { min: 0.03, max: 0.05 } }, effects: [{ op: 'statPct', stat: 'moveSpeed', value: 'v' }, { op: 'statPct', stat: 'jumpPower', value: 'j' }], maxStacks: 4 },
];

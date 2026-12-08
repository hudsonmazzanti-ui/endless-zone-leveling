import type Phaser from 'phaser';

/** The game is designed for portrait phones; landscape (desktop) still works. */
export const isPortrait = (s: Phaser.Scene): boolean => s.scale.height > s.scale.width;

/** Height of the touch-controls band under the play area in portrait (0 in landscape). */
export function controlsBand(s: Phaser.Scene): number {
  if (!isPortrait(s)) return 0;
  return Math.round(Math.min(560, Math.max(400, s.scale.height * 0.34)));
}

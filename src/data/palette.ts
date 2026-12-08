/** Colors. Pure data. */

/** Player color choices at character creation (~12). */
export const PLAYER_COLORS: number[] = [
  0xef5350, 0xff9800, 0xffeb3b, 0x8bc34a, 0x26a69a, 0x4fc3f7,
  0x3f51b5, 0x9c27b0, 0xf06292, 0xeeeeee, 0x8d6e63, 0x00e5ff,
];

/** Enemy difficulty color ramp: steps every 5 world levels, repeats with a darker outline. */
export const ENEMY_TIER_COLORS: number[] = [0x66bb6a, 0x42a5f5, 0xab47bc, 0xffa726, 0xef5350];
export const ENEMY_TIER_OUTLINES: number[] = [0x10220f, 0x000000, 0x3b0010, 0x2a0050, 0x000000];

export interface Theme {
  sky: number;
  skyBottom: number;
  ground: number;
  groundTop: number;
  platform: number;
  platformTop: number;
  ladder: number;
  far: number; // distant silhouette color
}

/** Background theme shifts every 10 world levels (cycles). */
export const THEMES: Theme[] = [
  { sky: 0x1e2a4a, skyBottom: 0x3b5a7a, ground: 0x3e2f23, groundTop: 0x6abf4b, platform: 0x5d4636, platformTop: 0x8bd36a, ladder: 0xc9a26b, far: 0x2c3e5c },
  { sky: 0x2b1838, skyBottom: 0x6b3550, ground: 0x2d1f2b, groundTop: 0xd77a61, platform: 0x4a2e3e, platformTop: 0xe9a37a, ladder: 0xd9b48f, far: 0x452642 },
  { sky: 0x0f2e2e, skyBottom: 0x1f5c55, ground: 0x1b2d2a, groundTop: 0x4fd1a5, platform: 0x24413b, platformTop: 0x7ee8c2, ladder: 0xa8d5c2, far: 0x17423f },
  { sky: 0x2a2a12, skyBottom: 0x6a5d1f, ground: 0x3a3016, groundTop: 0xe0c341, platform: 0x54471f, platformTop: 0xf2dc6b, ladder: 0xe6cf8a, far: 0x463d16 },
  { sky: 0x101830, skyBottom: 0x2a3c6e, ground: 0x1d2333, groundTop: 0x9fc3ff, platform: 0x2c3550, platformTop: 0xcfe0ff, ladder: 0xb8c6e6, far: 0x1c2848 },
  { sky: 0x2a0f0f, skyBottom: 0x6e2222, ground: 0x2a1515, groundTop: 0xff7043, platform: 0x3e1c1c, platformTop: 0xff9a6b, ladder: 0xe0a080, far: 0x401818 },
];

export const themeForLevel = (level: number): Theme => THEMES[Math.floor(Math.max(0, level - 1) / 10) % THEMES.length];

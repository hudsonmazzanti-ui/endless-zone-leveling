import Phaser from 'phaser';
import { BootScene } from './scenes/BootScene';
import { GameScene } from './scenes/GameScene';
import { UIScene } from './scenes/UIScene';
import { PauseScene } from './scenes/PauseScene';
import { LevelUpScene } from './scenes/LevelUpScene';
import { BuildScene } from './scenes/BuildScene';
import { SlotsScene } from './scenes/SlotsScene';
import { CreateScene } from './scenes/CreateScene';

// Offline support. Registered by hand and never reloads the page; new versions take over quietly.
try {
  if ('serviceWorker' in navigator && import.meta.env.PROD) {
    navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`, { scope: import.meta.env.BASE_URL }).catch(() => undefined);
  }
} catch {
  // Offline play is optional.
}

// Portrait first: 720 wide, height grows to fit the phone.
export const GAME_WIDTH = 720;
export const GAME_HEIGHT = 1280;

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  backgroundColor: '#14142b',
  width: GAME_WIDTH,
  height: GAME_HEIGHT,
  scale: {
    // EXPAND fits 720x1280 and grows the long side to fill the screen.
    mode: Phaser.Scale.EXPAND,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  input: { activePointers: 4 },
  physics: { default: 'arcade', arcade: { gravity: { x: 0, y: 1800 }, debug: false } },
  fps: { target: 60 },
  render: { antialias: true, powerPreference: 'high-performance' },
  scene: [BootScene, SlotsScene, CreateScene, GameScene, UIScene, PauseScene, LevelUpScene, BuildScene],
});

declare const __BUILD_ID__: string;
(window as unknown as { __BUILD_ID__: string }).__BUILD_ID__ = `build ${__BUILD_ID__}`;

// Expose for debugging in the console.
(window as unknown as { game: Phaser.Game }).game = game;

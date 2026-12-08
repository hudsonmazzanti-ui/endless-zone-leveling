import Phaser from 'phaser';
import { Player } from '../entities/Player';
import { LevelView } from '../systems/LevelView';
import { KeyboardControls } from '../input/Keyboard';
import { input, updateInput } from '../input/InputState';
import { TEST_LEVEL } from '../data/testLevel';
import { WORLD } from '../data/physics';
import type { LevelData } from '../core/level';

export class GameScene extends Phaser.Scene {
  player!: Player;
  levelView!: LevelView;
  private keyboard!: KeyboardControls;
  private collider?: Phaser.Physics.Arcade.Collider;
  private swingCd = 0;

  constructor() {
    super('Game');
  }

  create(): void {
    this.keyboard = new KeyboardControls(this);
    this.player = new Player(this, 120, WORLD.groundY - 40, { shape: 'hexagon', color: 0x4fc3f7 });
    this.loadLevel(TEST_LEVEL);
    this.scene.launch('UI');
    this.events.on('resume', () => this.scene.get('UI').events.emit('controls', true));
  }

  loadLevel(level: LevelData): void {
    this.collider?.destroy();
    this.levelView?.destroy();
    this.levelView = new LevelView(this, level);
    this.collider = this.levelView.addPlayerCollider(this, this.player);
    this.physics.world.setBounds(0, -400, level.width, WORLD.height + 400);
    const cam = this.cameras.main;
    cam.setBounds(0, 0, level.width, WORLD.height);
    cam.startFollow(this.player.sprite, true, 0.15, 0.15);
  }

  update(_t: number, deltaMs: number): void {
    const dt = Math.min(deltaMs / 1000, 1 / 20);
    this.keyboard.update();
    updateInput();
    if (input.pausePressed) {
      this.openPause();
      return;
    }
    this.levelView.updatePlayerContacts(this.player);
    this.player.update(dt);
    // Placeholder swing visuals until combat lands in stage 4.
    this.swingCd = Math.max(0, this.swingCd - dt);
    if (this.swingCd <= 0 && input.attackHeld) {
      this.player.swing(0.18);
      this.swingCd = 0.32;
    } else if (this.swingCd <= 0 && input.specialPressed) {
      this.player.swing(0.35, true);
      this.swingCd = 0.5;
    }
    // Keep the player inside the level horizontally (edge transitions come in stage 3).
    const p = this.player.sprite;
    const half = this.player.body.halfWidth;
    if (p.x < half) p.x = half;
    if (p.x > this.levelView.level.width - half) p.x = this.levelView.level.width - half;
  }

  openPause(): void {
    this.scene.get('UI').events.emit('controls', false);
    this.scene.pause();
    this.scene.launch('Pause');
  }
}

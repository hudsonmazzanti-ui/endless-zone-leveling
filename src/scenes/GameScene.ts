import Phaser from 'phaser';
import { Player } from '../entities/Player';
import { LevelView } from '../systems/LevelView';
import { KeyboardControls } from '../input/Keyboard';
import { input, updateInput } from '../input/InputState';
import { WORLD } from '../data/physics';
import { generateLevel } from '../core/levelgen';

/** Values the HUD reads each frame. */
export interface HudState {
  worldLevel: number;
  playerLevel: number;
  hp: number;
  maxHp: number;
  mp: number;
  maxMp: number;
  xp: number;
  xpNext: number;
  specialCooldown: number; // 0..1
  specialAffordable: boolean;
}

export class GameScene extends Phaser.Scene {
  player!: Player;
  levelView!: LevelView;
  worldLevel = 1;
  hud: HudState = {
    worldLevel: 1, playerLevel: 1, hp: 100, maxHp: 100, mp: 50, maxMp: 50, xp: 0, xpNext: 20,
    specialCooldown: 0, specialAffordable: true,
  };
  private keyboard!: KeyboardControls;
  private collider?: Phaser.Physics.Arcade.Collider;
  private swingCd = 0;

  constructor() {
    super('Game');
  }

  create(data: { level?: number }): void {
    this.keyboard = new KeyboardControls(this);
    this.player = new Player(this, 120, WORLD.groundY - 40, { shape: 'hexagon', color: 0x4fc3f7 });
    this.enterLevel(data.level ?? 1, 'left');
    this.scene.launch('UI');
    this.events.on('resume', () => this.scene.get('UI').events.emit('controls', true));
  }

  /** Build level n and place the player at the given edge. */
  enterLevel(n: number, from: 'left' | 'right' | 'spawn'): void {
    this.worldLevel = n;
    this.hud.worldLevel = n;
    const level = generateLevel(n);
    this.collider?.destroy();
    this.levelView?.destroy();
    this.levelView = new LevelView(this, level);
    this.collider = this.levelView.addPlayerCollider(this, this.player);
    this.physics.world.setBounds(0, -400, level.width, WORLD.height + 400);

    const p = this.player;
    const x = from === 'right' ? level.width - 40 : 40;
    p.sprite.setPosition(x, WORLD.groundY - p.body.halfHeight - 2);
    p.body.reset(p.sprite.x, p.sprite.y);
    p.climbing = false;
    p.facing = from === 'right' ? -1 : 1;

    const cam = this.cameras.main;
    cam.setBounds(0, 0, level.width, WORLD.height);
    cam.startFollow(p.sprite, true, 0.15, 0.15);
    cam.centerOn(p.sprite.x, WORLD.height / 2);
    cam.fadeIn(180, 0, 0, 0);
    this.events.emit('level-entered', n);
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
    this.checkEdges();
  }

  /** Walk off the right edge for the next level, off the left edge to go back. */
  private checkEdges(): void {
    const p = this.player.sprite;
    const w = this.levelView.level.width;
    const half = this.player.body.halfWidth;
    if (p.x > w + half * 0.5) {
      this.enterLevel(this.worldLevel + 1, 'left');
    } else if (p.x < -half * 0.5) {
      if (this.worldLevel > 1) this.enterLevel(this.worldLevel - 1, 'right');
      else p.x = -half * 0.5;
    }
  }

  openPause(): void {
    this.scene.get('UI').events.emit('controls', false);
    this.scene.pause();
    this.scene.launch('Pause');
  }
}

import Phaser from 'phaser';
import { TouchControls } from '../input/TouchControls';
import { touchInput } from '../input/InputState';
import { isTouchDevice } from '../core/platform';
import { Hud } from '../ui/Hud';
import type { GameScene } from './GameScene';

/** Non-scrolling overlay: touch controls, pause button, HUD. Runs on top of Game. */
export class UIScene extends Phaser.Scene {
  controls!: TouchControls;
  hud!: Hud;
  private pauseBtn!: Phaser.GameObjects.Container;

  constructor() {
    super('UI');
  }

  create(): void {
    this.hud = new Hud(this);
    this.controls = new TouchControls(this);
    const forceTouch = new URLSearchParams(location.search).has('touch');
    if (!isTouchDevice() && !forceTouch) this.controls.setVisible(false);

    const bg = this.add.circle(0, 0, 26, 0x000000, 0.35).setStrokeStyle(2, 0xffffff, 0.6);
    const bars = this.add.graphics();
    bars.fillStyle(0xffffff, 0.9).fillRect(-9, -10, 6, 20).fillRect(3, -10, 6, 20);
    this.pauseBtn = this.add.container(0, 0, [bg, bars]).setDepth(1002).setSize(64, 64).setInteractive();
    this.pauseBtn.on('pointerdown', () => {
      touchInput.pause = true;
    });
    const layout = () => this.pauseBtn.setPosition(this.scale.width - 44, 44);
    layout();
    this.scale.on('resize', layout);
    this.events.once('shutdown', () => this.scale.off('resize', layout));

    this.events.on('controls', (on: boolean) => {
      if (!on) this.controls.releaseAll();
      this.pauseBtn.setVisible(on);
    });
  }

  update(): void {
    const game = this.scene.get('Game') as GameScene;
    this.hud.update(game.hud);
    this.controls.specialCooldown = game.hud.specialCooldown;
    this.controls.specialAffordable = game.hud.specialAffordable;
    this.controls.draw();
  }
}

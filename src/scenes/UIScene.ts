import Phaser from 'phaser';
import { TouchControls } from '../input/TouchControls';
import { touchInput } from '../input/InputState';
import { isTouchDevice } from '../core/platform';
import { Hud } from '../ui/Hud';
import { DevPanel } from '../ui/DevPanel';
import type { GameScene } from './GameScene';

/** Non-scrolling overlay: touch controls, pause button, HUD. Runs on top of Game. */
export class UIScene extends Phaser.Scene {
  controls!: TouchControls;
  hud!: Hud;
  dev!: DevPanel;
  private taps: number[] = [];
  private pauseBtn!: Phaser.GameObjects.Container;

  constructor() {
    super('UI');
  }

  create(): void {
    this.hud = new Hud(this);
    this.controls = new TouchControls(this);
    this.dev = new DevPanel(this, () => this.scene.get('Game') as GameScene);
    // Five quick taps on the zone number opens the dev panel.
    this.hud.zoneHit.on('pointerdown', () => {
      const now = this.time.now;
      this.taps = this.taps.filter((t) => now - t < 2000);
      this.taps.push(now);
      if (this.taps.length >= 5) {
        this.taps = [];
        this.dev.toggle();
      }
    });
    this.input.keyboard?.on('keydown-BACKTICK', () => this.dev.toggle());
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
    this.controls.specialName = game.build?.flags.focus ? (game.combat.focusActive ? 'FOCUSED' : 'FOCUS') : game.build?.flags.weaponSwap ? 'SWAP' : 'SPECIAL';
    this.controls.draw();
    this.dev.update();
  }
}

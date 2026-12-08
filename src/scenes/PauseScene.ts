import Phaser from 'phaser';
import { makeButton, FONT } from '../ui/widgets';

export class PauseScene extends Phaser.Scene {
  constructor() {
    super('Pause');
  }

  create(): void {
    const { width, height } = this.scale;
    this.add.rectangle(0, 0, width, height, 0x000000, 0.6).setOrigin(0).setInteractive();
    this.add.text(width / 2, 110, 'PAUSED', { fontFamily: FONT, fontSize: '56px', fontStyle: 'bold', color: '#ffffff' }).setOrigin(0.5);
    makeButton(this, width / 2, 260, 320, 72, 'Resume', () => this.resume());
    this.input.keyboard?.once('keydown-ESC', () => this.resume());
  }

  private resume(): void {
    this.scene.stop();
    this.scene.resume('Game');
  }
}

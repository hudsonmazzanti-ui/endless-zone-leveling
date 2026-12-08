import Phaser from 'phaser';
import { enterFullscreenLandscape } from '../core/platform';

export class TitleScene extends Phaser.Scene {
  constructor() {
    super('Title');
  }

  create() {
    const { width, height } = this.scale;
    const title = this.add
      .text(width / 2, height / 2 - 60, 'ENDLESS ZONE', { fontFamily: 'system-ui, sans-serif', fontSize: '72px', fontStyle: 'bold', color: '#e8e8ff' })
      .setOrigin(0.5);
    const tap = this.add
      .text(width / 2, height / 2 + 60, 'Tap to start', { fontFamily: 'system-ui, sans-serif', fontSize: '32px', color: '#9aa0ff' })
      .setOrigin(0.5);
    this.tweens.add({ targets: tap, alpha: 0.3, yoyo: true, repeat: -1, duration: 800 });

    this.scale.on('resize', (s: Phaser.Structs.Size) => {
      title.setPosition(s.width / 2, s.height / 2 - 60);
      tap.setPosition(s.width / 2, s.height / 2 + 60);
    });

    this.input.once('pointerup', () => {
      enterFullscreenLandscape();
      tap.setText('Stage 1: setup complete');
    });
  }
}

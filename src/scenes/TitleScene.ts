import Phaser from 'phaser';
import { enterFullscreenLandscape } from '../core/platform';

declare const __BUILD_ID__: string;

export class TitleScene extends Phaser.Scene {
  private started = false;

  constructor() {
    super('Title');
  }

  create() {
    this.started = false;
    const { width, height } = this.scale;
    const title = this.add
      .text(width / 2, height / 2 - 60, 'ENDLESS ZONE', { fontFamily: 'system-ui, sans-serif', fontSize: '72px', fontStyle: 'bold', color: '#e8e8ff' })
      .setOrigin(0.5);
    const tap = this.add
      .text(width / 2, height / 2 + 60, 'Tap to start', { fontFamily: 'system-ui, sans-serif', fontSize: '32px', color: '#9aa0ff' })
      .setOrigin(0.5);
    const build = this.add
      .text(width - 12, height - 10, `build ${__BUILD_ID__}`, { fontFamily: 'system-ui, sans-serif', fontSize: '14px', color: '#555a88' })
      .setOrigin(1, 1);
    this.tweens.add({ targets: tap, alpha: 0.3, yoyo: true, repeat: -1, duration: 800 });

    const onResize = (s: Phaser.Structs.Size) => {
      title.setPosition(s.width / 2, s.height / 2 - 60);
      tap.setPosition(s.width / 2, s.height / 2 + 60);
      build.setPosition(s.width - 12, s.height - 10);
    };
    this.scale.on('resize', onResize);

    // Start on any tap. Phaser input first; a plain page listener backs it up in case a
    // phone's touches never reach the game canvas.
    const go = () => this.begin();
    this.input.once('pointerup', go);
    const dom = (e: Event) => {
      const t = e.target as HTMLElement | null;
      if (t && t.closest && t.closest('.overlay')) return; // taps on the rotate/recover screens
      go();
    };
    window.addEventListener('touchend', dom);
    window.addEventListener('click', dom);
    this.events.once('shutdown', () => {
      this.scale.off('resize', onResize);
      window.removeEventListener('touchend', dom);
      window.removeEventListener('click', dom);
    });
  }

  private begin(): void {
    if (this.started) return;
    // Ignore taps while the rotate screen is still up.
    if (document.body.classList.contains('portrait')) return;
    this.started = true;
    enterFullscreenLandscape();
    // Defer one tick so the tap that started us doesn't also press a slot button.
    this.time.delayedCall(50, () => this.scene.start('Slots'));
  }
}

import Phaser from 'phaser';

/** First scene: asks the browser to keep our saved data, then moves on. */
export class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  create() {
    if (navigator.storage?.persist) {
      navigator.storage.persisted().then((p) => {
        if (!p) navigator.storage.persist().catch(() => undefined);
      });
    }
    this.scene.start('Title');
  }
}

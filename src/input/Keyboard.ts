import Phaser from 'phaser';
import { keyInput } from './InputState';

/** Desktop test controls: arrows/WASD move, Space jump, J attack, K special, Esc pause. */
export class KeyboardControls {
  private keys: Record<string, Phaser.Input.Keyboard.Key>;

  constructor(scene: Phaser.Scene) {
    const kb = scene.input.keyboard!;
    this.keys = kb.addKeys('LEFT,RIGHT,UP,DOWN,A,D,W,S,SPACE,J,K,ESC') as Record<string, Phaser.Input.Keyboard.Key>;
  }

  update(): void {
    const k = this.keys;
    keyInput.moveX = (k.RIGHT.isDown || k.D.isDown ? 1 : 0) - (k.LEFT.isDown || k.A.isDown ? 1 : 0);
    keyInput.moveY = (k.DOWN.isDown || k.S.isDown ? 1 : 0) - (k.UP.isDown || k.W.isDown ? 1 : 0);
    keyInput.jump = k.SPACE.isDown;
    keyInput.attack = k.J.isDown;
    keyInput.special = k.K.isDown;
    keyInput.pause = k.ESC.isDown;
  }
}

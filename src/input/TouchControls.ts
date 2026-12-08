import Phaser from 'phaser';
import { touchInput } from './InputState';
import { controlsBand } from '../ui/layout';

interface Button {
  id: 'attack' | 'special' | 'jump';
  label: string;
  r: number;
  // offset from bottom-right corner
  dx: number;
  dy: number;
  color: number;
  g: Phaser.GameObjects.Graphics;
  t: Phaser.GameObjects.Text;
  pointer: number | null;
  x: number;
  y: number;
}

const JOY_RADIUS = 90;

/**
 * Floating joystick on the left half, three big buttons on the right, multi-touch.
 * Draws into a scene that does not scroll (the UI scene).
 */
export class TouchControls {
  private scene: Phaser.Scene;
  private joyPointer: number | null = null;
  private joyBase = new Phaser.Math.Vector2();
  private joyG: Phaser.GameObjects.Graphics;
  private bandG: Phaser.GameObjects.Graphics;
  private band = 0;
  private buttons: Button[] = [];
  /** 0..1 cooldown left on special, and whether mana is enough. Set by the game each frame. */
  specialCooldown = 0;
  specialAffordable = true;
  visible = true;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    this.bandG = scene.add.graphics().setDepth(999);
    this.joyG = scene.add.graphics().setDepth(1000);
    const defs: Array<Omit<Button, 'g' | 't' | 'pointer' | 'x' | 'y'>> = [
      // Jump is the bottom-most and biggest: easiest to hit.
      { id: 'jump', label: 'JUMP', r: 74, dx: 120, dy: 100, color: 0x4fc3f7 },
      { id: 'attack', label: 'ATK', r: 66, dx: 270, dy: 150, color: 0xff7043 },
      { id: 'special', label: 'SP', r: 56, dx: 150, dy: 270, color: 0xab47bc },
    ];
    for (const d of defs) {
      const g = scene.add.graphics().setDepth(1000);
      const t = scene.add
        .text(0, 0, d.label, { fontFamily: 'system-ui, sans-serif', fontSize: '22px', fontStyle: 'bold', color: '#ffffff' })
        .setOrigin(0.5)
        .setDepth(1001)
        .setAlpha(0.85);
      this.buttons.push({ ...d, g, t, pointer: null, x: 0, y: 0 });
    }
    this.layout();
    scene.scale.on('resize', this.layout, this);

    scene.input.on('pointerdown', this.onDown, this);
    scene.input.on('pointermove', this.onMove, this);
    scene.input.on('pointerup', this.onUp, this);
    scene.input.on('pointerupoutside', this.onUp, this);
    scene.events.once('shutdown', () => scene.scale.off('resize', this.layout, this));
  }

  private layout(): void {
    const { width, height } = this.scene.scale;
    this.band = controlsBand(this.scene);
    this.bandG.clear();
    if (this.band > 0) {
      // Portrait: the controls live in their own panel under the play area.
      this.bandG.fillStyle(0x0e0e1f, 1).fillRect(0, height - this.band, width, this.band);
      this.bandG.fillStyle(0x3949ab, 0.6).fillRect(0, height - this.band, width, 3);
    }
    for (const b of this.buttons) {
      b.x = width - b.dx;
      b.y = height - b.dy;
      b.t.setPosition(b.x, b.y);
    }
  }

  /** Returns true if a pointer at (x,y) is claimed by the controls (so other UI should ignore it). */
  private onDown(p: Phaser.Input.Pointer): void {
    if (!this.visible) return;
    const { width } = this.scene.scale;
    for (const b of this.buttons) {
      if (b.pointer === null && Phaser.Math.Distance.Between(p.x, p.y, b.x, b.y) <= b.r * 1.15) {
        b.pointer = p.id;
        this.setButton(b.id, true);
        return;
      }
    }
    // Floating joystick: anywhere in the left half (of the controls panel in portrait).
    const { height } = this.scene.scale;
    const minY = this.band > 0 ? height - this.band : 100;
    if (this.joyPointer === null && p.x < width / 2 && p.y > minY) {
      this.joyPointer = p.id;
      this.joyBase.set(p.x, p.y);
      this.updateJoy(p);
    }
  }

  private onMove(p: Phaser.Input.Pointer): void {
    if (p.id === this.joyPointer) this.updateJoy(p);
  }

  private onUp(p: Phaser.Input.Pointer): void {
    if (p.id === this.joyPointer) {
      this.joyPointer = null;
      touchInput.moveX = 0;
      touchInput.moveY = 0;
    }
    for (const b of this.buttons) {
      if (b.pointer === p.id) {
        b.pointer = null;
        this.setButton(b.id, false);
      }
    }
  }

  private updateJoy(p: Phaser.Input.Pointer): void {
    let dx = p.x - this.joyBase.x;
    let dy = p.y - this.joyBase.y;
    const len = Math.hypot(dx, dy);
    if (len > JOY_RADIUS) {
      // Let the base trail the thumb so the stick never "runs out".
      this.joyBase.x += (dx / len) * (len - JOY_RADIUS);
      this.joyBase.y += (dy / len) * (len - JOY_RADIUS);
      dx = p.x - this.joyBase.x;
      dy = p.y - this.joyBase.y;
    }
    const nx = dx / JOY_RADIUS;
    const ny = dy / JOY_RADIUS;
    const dead = 0.18;
    touchInput.moveX = Math.abs(nx) < dead ? 0 : nx;
    touchInput.moveY = Math.abs(ny) < dead ? 0 : ny;
  }

  private setButton(id: Button['id'], down: boolean): void {
    touchInput[id] = down;
  }

  releaseAll(): void {
    this.joyPointer = null;
    for (const b of this.buttons) b.pointer = null;
    touchInput.moveX = touchInput.moveY = 0;
    touchInput.jump = touchInput.attack = touchInput.special = false;
  }

  setVisible(v: boolean): void {
    this.visible = v;
    if (!v) this.releaseAll();
    this.joyG.setVisible(v);
    this.bandG.setVisible(v);
    for (const b of this.buttons) {
      b.g.setVisible(v);
      b.t.setVisible(v);
    }
  }

  draw(): void {
    if (!this.visible) return;
    const jg = this.joyG;
    jg.clear();
    if (this.joyPointer === null && this.band > 0) {
      // Idle hint showing where the stick lives.
      const { width, height } = this.scene.scale;
      const hx = width * 0.25, hy = height - this.band / 2;
      jg.lineStyle(3, 0xffffff, 0.15).strokeCircle(hx, hy, JOY_RADIUS);
      jg.fillStyle(0xffffff, 0.12).fillCircle(hx, hy, 36);
    }
    if (this.joyPointer !== null) {
      jg.fillStyle(0xffffff, 0.12).fillCircle(this.joyBase.x, this.joyBase.y, JOY_RADIUS);
      jg.lineStyle(3, 0xffffff, 0.35).strokeCircle(this.joyBase.x, this.joyBase.y, JOY_RADIUS);
      jg.fillStyle(0xffffff, 0.45).fillCircle(
        this.joyBase.x + touchInput.moveX * JOY_RADIUS,
        this.joyBase.y + touchInput.moveY * JOY_RADIUS,
        36,
      );
    }
    for (const b of this.buttons) {
      const g = b.g;
      g.clear();
      const pressed = b.pointer !== null;
      let color = b.color;
      let alpha = pressed ? 0.6 : 0.32;
      if (b.id === 'special' && !this.specialAffordable) {
        color = 0x777777;
        alpha = 0.22;
      }
      g.fillStyle(color, alpha).fillCircle(b.x, b.y, b.r);
      g.lineStyle(3, 0xffffff, pressed ? 0.8 : 0.4).strokeCircle(b.x, b.y, b.r);
      if (b.id === 'special' && this.specialCooldown > 0) {
        // Cooldown sweep: dark wedge covering the remaining fraction.
        const start = -Math.PI / 2;
        g.fillStyle(0x000000, 0.55);
        g.slice(b.x, b.y, b.r, start, start + Math.PI * 2 * this.specialCooldown, false).fillPath();
      }
      b.t.setAlpha(b.id === 'special' && !this.specialAffordable ? 0.4 : 0.85);
    }
  }
}

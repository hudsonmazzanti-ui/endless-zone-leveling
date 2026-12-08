import Phaser from 'phaser';
import { touchInput } from './InputState';
import { controlsBand } from '../ui/layout';

const JOY_RADIUS = 80;
const TAP_MAX_MS = 260;
const TAP_MAX_MOVE = 18;
const FLICK_UP = 60; // px upward within FLICK_MS while dragging = jump
const FLICK_MS = 160;

interface Gesture {
  id: number;
  sx: number;
  sy: number;
  t0: number;
  drag: boolean;
  baseX: number;
  baseY: number;
  trail: Array<{ y: number; t: number }>;
}

/**
 * One-handed touch: drag anywhere to move (a joystick appears under your thumb),
 * tap the left half to jump, tap the right half for the special. A quick upward flick
 * while dragging also jumps. The basic attack fires on its own. Multi-touch still works.
 */
export class TouchControls {
  private scene: Phaser.Scene;
  private gestures = new Map<number, Gesture>();
  private joy: Gesture | null = null;
  private joyG: Phaser.GameObjects.Graphics;
  private bandG: Phaser.GameObjects.Graphics;
  private hintL: Phaser.GameObjects.Text;
  private hintR: Phaser.GameObjects.Text;
  private hintM: Phaser.GameObjects.Text;
  private band = 0;
  private jumpTimer?: Phaser.Time.TimerEvent;
  private flashL = 0;
  private flashR = 0;
  /** 0..1 cooldown left on special, and whether mana is enough. Set by the game each frame. */
  specialCooldown = 0;
  specialAffordable = true;
  specialName = 'SPECIAL';
  visible = true;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    this.bandG = scene.add.graphics().setDepth(999);
    this.joyG = scene.add.graphics().setDepth(1000);
    const style = { fontFamily: 'system-ui, sans-serif', fontSize: '22px', fontStyle: 'bold', color: '#ffffff' };
    this.hintL = scene.add.text(0, 0, 'TAP\nJUMP', { ...style, align: 'center' }).setOrigin(0.5).setDepth(1001).setAlpha(0.5);
    this.hintR = scene.add.text(0, 0, 'TAP\nSPECIAL', { ...style, align: 'center' }).setOrigin(0.5).setDepth(1001).setAlpha(0.5);
    this.hintM = scene.add
      .text(0, 0, 'Drag anywhere to move', { fontFamily: 'system-ui, sans-serif', fontSize: '18px', color: '#9aa0ff' })
      .setOrigin(0.5)
      .setDepth(1001)
      .setAlpha(0.7);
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
    const g = this.bandG;
    g.clear();
    const top = this.band > 0 ? height - this.band : height - 220;
    if (this.band > 0) {
      g.fillStyle(0x0e0e1f, 1).fillRect(0, top, width, this.band);
      g.fillStyle(0x3949ab, 0.6).fillRect(0, top, width, 3);
      g.lineStyle(2, 0xffffff, 0.08).lineBetween(width / 2, top + 50, width / 2, height - 30);
    }
    const cy = this.band > 0 ? top + this.band * 0.55 : height - 110;
    this.hintL.setPosition(width * 0.25, cy);
    this.hintR.setPosition(width * 0.75, cy);
    this.hintM.setPosition(width / 2, top + 26).setVisible(this.band > 0);
  }

  private onDown(p: Phaser.Input.Pointer): void {
    if (!this.visible) return;
    if (p.y < 100) return; // top HUD strip (pause button, zone number)
    this.gestures.set(p.id, { id: p.id, sx: p.x, sy: p.y, t0: performance.now(), drag: false, baseX: p.x, baseY: p.y, trail: [{ y: p.y, t: performance.now() }] });
  }

  private onMove(p: Phaser.Input.Pointer): void {
    const g = this.gestures.get(p.id);
    if (!g) return;
    const now = performance.now();
    if (!g.drag && Math.hypot(p.x - g.sx, p.y - g.sy) > TAP_MAX_MOVE && !this.joy) {
      g.drag = true;
      this.joy = g;
    }
    if (g !== this.joy) return;
    // Flick up = jump, then re-centre so the stick doesn't stay pinned upward.
    g.trail.push({ y: p.y, t: now });
    while (g.trail.length && now - g.trail[0].t > FLICK_MS) g.trail.shift();
    if (g.trail.length && g.trail[0].y - p.y > FLICK_UP) {
      this.pulseJump();
      g.trail = [{ y: p.y, t: now }];
      g.baseY = p.y;
    }
    this.updateJoy(g, p);
  }

  private onUp(p: Phaser.Input.Pointer): void {
    const g = this.gestures.get(p.id);
    if (!g) return;
    this.gestures.delete(p.id);
    if (g === this.joy) {
      this.joy = null;
      touchInput.moveX = 0;
      touchInput.moveY = 0;
      return;
    }
    const quick = performance.now() - g.t0 < TAP_MAX_MS * 2;
    if (!g.drag && quick) {
      const { width } = this.scene.scale;
      if (g.sx < width / 2) this.pulseJump();
      else this.pulseSpecial();
    }
  }

  /** Hold jump long enough for a full-height jump. */
  private pulseJump(): void {
    touchInput.jump = true;
    this.flashL = 0.2;
    this.jumpTimer?.remove();
    this.jumpTimer = this.scene.time.delayedCall(220, () => (touchInput.jump = false));
  }

  private pulseSpecial(): void {
    touchInput.special = true;
    this.flashR = 0.2;
    this.scene.time.delayedCall(90, () => (touchInput.special = false));
  }

  private updateJoy(g: Gesture, p: Phaser.Input.Pointer): void {
    let dx = p.x - g.baseX;
    let dy = p.y - g.baseY;
    const len = Math.hypot(dx, dy);
    if (len > JOY_RADIUS) {
      // Let the base trail the thumb so the stick never "runs out".
      g.baseX += (dx / len) * (len - JOY_RADIUS);
      g.baseY += (dy / len) * (len - JOY_RADIUS);
      dx = p.x - g.baseX;
      dy = p.y - g.baseY;
    }
    const nx = dx / JOY_RADIUS;
    const ny = dy / JOY_RADIUS;
    const dead = 0.2;
    touchInput.moveX = Math.abs(nx) < dead ? 0 : nx;
    touchInput.moveY = Math.abs(ny) < 0.45 ? 0 : ny; // vertical needs a firmer push (ladders, drop-through)
  }

  releaseAll(): void {
    this.gestures.clear();
    this.joy = null;
    this.jumpTimer?.remove();
    touchInput.moveX = touchInput.moveY = 0;
    touchInput.jump = touchInput.attack = touchInput.special = false;
  }

  setVisible(v: boolean): void {
    this.visible = v;
    if (!v) this.releaseAll();
    for (const o of [this.joyG, this.bandG, this.hintL, this.hintR, this.hintM]) o.setVisible(v);
    if (v) this.hintM.setVisible(this.band > 0);
  }

  draw(): void {
    if (!this.visible) return;
    const dt = this.scene.game.loop.delta / 1000;
    this.flashL = Math.max(0, this.flashL - dt);
    this.flashR = Math.max(0, this.flashR - dt);
    const jg = this.joyG;
    jg.clear();
    const { width } = this.scene.scale;
    // Special: cooldown ring around its hint.
    const rx = this.hintR.x, ry = this.hintR.y, rr = 62;
    const ready = this.specialCooldown <= 0 && this.specialAffordable;
    jg.lineStyle(4, ready ? 0xab47bc : 0x555566, ready ? 0.7 : 0.4).strokeCircle(rx, ry, rr);
    if (this.specialCooldown > 0) {
      const start = -Math.PI / 2;
      jg.lineStyle(6, 0xce93d8, 0.9);
      jg.beginPath();
      jg.arc(rx, ry, rr, start, start + Math.PI * 2 * (1 - this.specialCooldown), false);
      jg.strokePath();
    }
    jg.lineStyle(4, 0x4fc3f7, 0.5).strokeCircle(this.hintL.x, this.hintL.y, rr);
    if (this.flashL > 0) jg.fillStyle(0x4fc3f7, this.flashL * 2).fillCircle(this.hintL.x, this.hintL.y, rr);
    if (this.flashR > 0) jg.fillStyle(0xab47bc, this.flashR * 2).fillCircle(rx, ry, rr);
    this.hintR.setText(`TAP\n${this.specialName}`).setAlpha(ready ? 0.75 : 0.35);
    this.hintL.setAlpha(0.6);
    void width;
    const g = this.joy;
    if (g) {
      const px = g.baseX + touchInput.moveX * JOY_RADIUS;
      const py = g.baseY + touchInput.moveY * JOY_RADIUS;
      jg.fillStyle(0xffffff, 0.1).fillCircle(g.baseX, g.baseY, JOY_RADIUS);
      jg.lineStyle(3, 0xffffff, 0.3).strokeCircle(g.baseX, g.baseY, JOY_RADIUS);
      jg.fillStyle(0xffffff, 0.45).fillCircle(px, py, 34);
    }
  }
}

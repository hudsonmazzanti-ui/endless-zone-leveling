import Phaser from 'phaser';
import { touchInput } from './InputState';
import { controlsBand } from '../ui/layout';

interface Btn {
  id: 'jump' | 'special';
  x: number;
  y: number;
  r: number;
  color: number;
  t: Phaser.GameObjects.Text;
  pointer: number | null;
  downAt: number;
}

/**
 * Two-handed touch: hold the left or right side of the play area to run that way
 * (slide up/down while holding for ladders and drop-through); the other hand uses the
 * big Jump and Special buttons in the panel below. The basic attack fires on its own.
 */
export class TouchControls {
  private scene: Phaser.Scene;
  private g: Phaser.GameObjects.Graphics;
  private bandG: Phaser.GameObjects.Graphics;
  private arrows: Phaser.GameObjects.Text[] = [];
  private btns: Btn[] = [];
  /** Held move finger: current direction, the furthest x reached that way, and a vertical baseline. */
  private move: { id: number; dir: number; anchorX: number; sx: number; sy: number } | null = null;
  private band = 0;
  /** 0..1 cooldown left on special, and whether mana is enough. Set by the game each frame. */
  specialCooldown = 0;
  specialAffordable = true;
  specialName = 'SPECIAL';
  visible = true;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    this.bandG = scene.add.graphics().setDepth(999);
    this.g = scene.add.graphics().setDepth(1000);
    const st = { fontFamily: 'system-ui, sans-serif', fontSize: '24px', fontStyle: 'bold', color: '#ffffff' };
    for (const [id, color] of [['jump', 0x4fc3f7], ['special', 0xab47bc]] as const) {
      const t = scene.add.text(0, 0, id === 'jump' ? 'JUMP' : 'SPECIAL', st).setOrigin(0.5).setDepth(1001);
      this.btns.push({ id, x: 0, y: 0, r: 80, color, t, pointer: null, downAt: 0 });
    }
    for (const s of ['◀', '▶']) {
      this.arrows.push(scene.add.text(0, 0, s, { fontFamily: 'system-ui, sans-serif', fontSize: '40px', color: '#ffffff' }).setOrigin(0.5).setDepth(1001).setAlpha(0.18));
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
    const bg = this.bandG;
    bg.clear();
    if (this.band > 0) {
      const top = height - this.band;
      bg.fillStyle(0x0e0e1f, 1).fillRect(0, top, width, this.band);
      bg.fillStyle(0x3949ab, 0.6).fillRect(0, top, width, 3);
      const cy = top + this.band / 2 + 10;
      const r = Math.min(110, this.band * 0.3, width * 0.17);
      this.place(this.btns[0], width * 0.27, cy, r);
      this.place(this.btns[1], width * 0.73, cy, r);
      const ay = top - 70;
      this.arrows[0].setPosition(40, ay);
      this.arrows[1].setPosition(width - 40, ay);
    } else {
      // Landscape: buttons in the bottom-right corner.
      this.place(this.btns[0], width - 120, height - 110, 80);
      this.place(this.btns[1], width - 300, height - 120, 66);
      this.arrows[0].setPosition(40, height - 60);
      this.arrows[1].setPosition(width * 0.45, height - 60);
    }
  }

  private place(b: Btn, x: number, y: number, r: number): void {
    b.x = x;
    b.y = y;
    b.r = r;
    b.t.setPosition(x, y);
  }

  private moveZoneBottom(): number {
    return this.band > 0 ? this.scene.scale.height - this.band : this.scene.scale.height;
  }

  private onDown(p: Phaser.Input.Pointer): void {
    if (!this.visible) return;
    for (const b of this.btns) {
      if (b.pointer === null && Phaser.Math.Distance.Between(p.x, p.y, b.x, b.y) <= b.r * 1.25) {
        b.pointer = p.id;
        b.downAt = performance.now();
        touchInput[b.id] = true;
        return;
      }
    }
    if (p.y < 100) return; // top HUD strip (pause, zone number)
    if (this.move === null) {
      // Start direction: which side of the player (on screen) you touched; the band uses screen halves.
      const playerX = this.playerScreenX();
      const dir = p.y < this.moveZoneBottom() && playerX !== null ? (p.x < playerX ? -1 : 1) : p.x < this.scene.scale.width / 2 ? -1 : 1;
      this.move = { id: p.id, dir, anchorX: p.x, sx: p.x, sy: p.y };
      touchInput.moveX = dir;
      touchInput.moveY = 0;
    }
  }

  private onMove(p: Phaser.Input.Pointer): void {
    if (this.move && p.id === this.move.id) this.steer(p);
  }

  /** The player's x on screen (UI coordinates), or null outside the game. */
  private playerScreenX(): number | null {
    const game = this.scene.scene.get('Game') as unknown as { player?: { x: number }; cameras: Phaser.Cameras.Scene2D.CameraManager };
    if (!game?.player) return null;
    const cam = game.cameras.main;
    return (game.player.x - cam.worldView.x) * cam.zoom + cam.x;
  }

  /**
   * Slide to steer: keep holding and nudge your thumb ~24px the other way to turn around;
   * no need to reach the other side. A clearly vertical slide (ladders, drop-through) sets moveY.
   */
  private steer(p: Phaser.Input.Pointer): void {
    const m = this.move!;
    const FLIP = 24;
    if (m.dir > 0) {
      if (p.x > m.anchorX) m.anchorX = p.x;
      else if (m.anchorX - p.x > FLIP) { m.dir = -1; m.anchorX = p.x; m.sx = p.x; m.sy = p.y; }
    } else {
      if (p.x < m.anchorX) m.anchorX = p.x;
      else if (p.x - m.anchorX > FLIP) { m.dir = 1; m.anchorX = p.x; m.sx = p.x; m.sy = p.y; }
    }
    touchInput.moveX = m.dir;
    const dy = p.y - m.sy;
    const dx = Math.abs(p.x - m.sx);
    touchInput.moveY = Math.abs(dy) > 70 && Math.abs(dy) > dx * 1.5 ? Math.sign(dy) : 0;
  }

  private onUp(p: Phaser.Input.Pointer): void {
    if (this.move && p.id === this.move.id) {
      this.move = null;
      touchInput.moveX = 0;
      touchInput.moveY = 0;
    }
    for (const b of this.btns) {
      if (b.pointer === p.id) {
        b.pointer = null;
        // Keep very quick taps pressed for a few frames so the game always sees them
        // (and a tapped jump still gets decent height).
        const minHold = b.id === 'jump' ? 160 : 70;
        const left = minHold - (performance.now() - b.downAt);
        const id = b.id;
        if (left > 0) this.scene.time.delayedCall(left, () => { if (this.btns.find((x) => x.id === id)?.pointer === null) touchInput[id] = false; });
        else touchInput[b.id] = false;
      }
    }
  }

  releaseAll(): void {
    this.move = null;
    for (const b of this.btns) b.pointer = null;
    touchInput.moveX = touchInput.moveY = 0;
    touchInput.jump = touchInput.attack = touchInput.special = false;
  }

  setVisible(v: boolean): void {
    this.visible = v;
    if (!v) this.releaseAll();
    for (const o of [this.g, this.bandG, ...this.arrows, ...this.btns.map((b) => b.t)]) o.setVisible(v);
  }

  draw(): void {
    if (!this.visible) return;
    const g = this.g;
    g.clear();
    // Move feedback: highlight the held side.
    const holding = this.move ? touchInput.moveX : 0;
    this.arrows[0].setAlpha(holding < 0 ? 0.6 : 0.18);
    this.arrows[1].setAlpha(holding > 0 ? 0.6 : 0.18);
    for (const b of this.btns) {
      const pressed = b.pointer !== null;
      let color = b.color;
      let alpha = pressed ? 0.65 : 0.35;
      if (b.id === 'special') {
        b.t.setText(this.specialName);
        if (!this.specialAffordable) {
          color = 0x777777;
          alpha = 0.22;
        }
      }
      g.fillStyle(color, alpha).fillCircle(b.x, b.y, b.r);
      g.lineStyle(3, 0xffffff, pressed ? 0.8 : 0.4).strokeCircle(b.x, b.y, b.r);
      if (b.id === 'special' && this.specialCooldown > 0) {
        const start = -Math.PI / 2;
        g.fillStyle(0x000000, 0.55);
        g.slice(b.x, b.y, b.r, start, start + Math.PI * 2 * this.specialCooldown, false).fillPath();
      }
      b.t.setAlpha(b.id === 'special' && !this.specialAffordable ? 0.4 : 0.9);
    }
  }
}

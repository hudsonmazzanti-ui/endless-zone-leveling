import Phaser from 'phaser';
import { FONT, makeButton, copyText, toast } from '../ui/widgets';
import { session } from '../core/session';
import { loadSlot } from '../core/save';
import { computeBuild, type Build } from '../core/build';
import { slotName } from '../core/naming';
import { buildSummary, groupedUpgrades, statLines } from '../core/summary';
import { Attacks } from '../systems/Attacks';
import { shapeTexture, weaponTexture } from '../systems/Shapes';
import { CLASSES, classOfKit } from '../data/kits';
import type { Enemy } from '../entities/Enemy';

/** Shows the character's build, a live attack preview, every pick in order, and a share button. */
export class BuildScene extends Phaser.Scene {
  private from = 'Pause';
  private b!: Build;
  private attacks!: Attacks;
  private loopT = 0;
  private loopN = 0;
  private px = 0;
  private py = 0;
  private sword!: Phaser.GameObjects.Image;
  private dummies: Enemy[] = [];

  constructor() {
    super('Build');
  }

  create(data: { from?: string; slot?: number }): void {
    this.from = data.from ?? 'Pause';
    const c = data.slot !== undefined ? loadSlot(data.slot) : session.character;
    if (!c) {
      this.back();
      return;
    }
    this.b = computeBuild(c);
    const { width, height } = this.scale;
    this.add.rectangle(0, 0, width, height, 0x0e0e1f, 1).setOrigin(0).setInteractive();

    // Left: preview + names + stats.
    const portrait = height > width;
    const lw = portrait ? width - 40 : Math.min(520, width * 0.42);
    const g = this.add.graphics();
    g.fillStyle(0x1b1b36, 1).fillRoundedRect(20, 20, lw, 230, 16);
    g.fillStyle(0x2a2a50, 1).fillRect(20, 210, lw, 4);
    this.px = 20 + lw * 0.3;
    this.py = 210 - 24;
    this.add.image(this.px, this.py, shapeTexture(this, c.shape, c.color, 22, 0x0b0b1a, 3)).setDepth(10);
    this.sword = this.add.image(this.px + 18, this.py + 4, weaponTexture(this, this.b.weapon)).setOrigin(0.1, 0.5).setRotation(-0.9).setDepth(11);
    this.attacks = new Attacks(this, { enemies: () => this.dummies, hitEnemy: () => undefined, levelWidth: () => 20 + lw });
    // Mask the preview's effects to its box.
    const maskShape = this.make.graphics({}, false).fillRect(20, 20, lw, 230);
    this.attacks.setMask(maskShape.createGeometryMask());

    const style = { fontFamily: FONT, color: '#fff' };
    this.add.text(36, 30, `${c.name}`, { ...style, fontSize: '28px', fontStyle: 'bold' });
    this.add.text(36, 64, `${CLASSES[classOfKit(c.classId)].name} · Lv ${c.level} · furthest zone ${c.furthestLevel}`, { ...style, fontSize: '16px', color: '#aaa' });
    const n1 = this.add.text(20, 260, `Attack: ${slotName(c, this.b, 'basic')}`, { ...style, fontSize: '18px', color: '#ffd54f', wordWrap: { width: lw } });
    const n2 = this.add.text(20, n1.y + n1.height + 4, `Special: ${slotName(c, this.b, 'special')}`, { ...style, fontSize: '18px', color: '#ce93d8', wordWrap: { width: lw } });
    const sy = n2.y + n2.height + 10;
    const lines = statLines(this.b);
    const half = Math.ceil(lines.length / 2);
    const st1 = this.add.text(20, sy, lines.slice(0, half).join('\n'), { ...style, fontSize: '15px', color: '#ddd', lineSpacing: 3 });
    const st2 = this.add.text(20 + lw / 2, sy, lines.slice(half).join('\n'), { ...style, fontSize: '15px', color: '#ddd', lineSpacing: 3 });

    // Every upgrade, grouped, scrollable: on the right in landscape, below the stats in portrait.
    const rx = portrait ? 20 : lw + 50;
    const rw = width - rx - 20;
    const top = portrait ? sy + Math.max(st1.height, st2.height) + 24 : 20;
    const bottom = height - 100;
    const groups = groupedUpgrades(c);
    let text = '';
    for (const [name, items] of Object.entries(groups)) {
      if (!items.length) continue;
      text += `${name.toUpperCase()}\n${items.join('\n')}\n\n`;
    }
    if (!text) text = 'No upgrades yet. Level up to pick your first one!';
    const list = this.add.text(rx, top, text.trim(), { ...style, fontSize: '16px', color: '#e8e8ff', wordWrap: { width: rw }, lineSpacing: 5 });
    const listMask = this.make.graphics({}, false).fillRect(rx - 4, top, rw + 8, bottom - top);
    list.setMask(listMask.createGeometryMask());
    const maxScroll = Math.max(0, list.height - (bottom - top));
    let scroll = 0;
    const setScroll = (s: number) => {
      scroll = Phaser.Math.Clamp(s, 0, maxScroll);
      list.y = top - scroll;
    };
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => {
      if (p.isDown && p.x > rx && p.y > top) setScroll(scroll - (p.y - p.prevPosition.y));
    });
    this.input.on('wheel', (_p: unknown, _o: unknown, _dx: number, dy: number) => setScroll(scroll + dy));

    makeButton(this, width / 2 - (portrait ? 130 : 170), height - 50, portrait ? 260 : 300, 60, portrait ? 'Copy summary' : 'Copy build summary', async () => {
      const ok = await copyText(buildSummary(c));
      toast(this, ok ? 'Build summary copied' : 'Could not copy', ok ? '#9cff9c' : '#ff8a80');
    }, { fontSize: 22 });
    makeButton(this, width / 2 + (portrait ? 150 : 170), height - 50, portrait ? 200 : 240, 60, 'Back', () => this.back(), { color: 0x555577 });
    this.input.keyboard?.once('keydown-ESC', () => this.back());
  }

  private back(): void {
    this.scene.stop();
    if (this.from === 'Pause') this.scene.wake('Pause');
    else this.scene.wake(this.from);
  }

  update(_t: number, dms: number): void {
    if (!this.attacks) return;
    const dt = dms / 1000;
    this.loopT -= dt;
    if (this.loopT <= 0) {
      this.loopN++;
      const special = this.loopN % 4 === 0;
      const slot = special ? this.b.special : this.b.basic;
      this.attacks.fireSlot(slot, this.b, this.px, this.py, 1, this.py + 22, special ? 'special' : 'basic');
      this.sword.setRotation(special ? 0 : 0.6);
      this.tweens.add({ targets: this.sword, rotation: -0.9, duration: 220 });
      this.loopT = special ? 1.2 : 0.55;
    }
    this.attacks.updateOrbit(dt, this.b, this.px, this.py);
    this.attacks.update(dt);
  }
}

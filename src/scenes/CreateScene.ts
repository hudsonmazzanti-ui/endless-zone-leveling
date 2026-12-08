import Phaser from 'phaser';
import { FONT, makeButton, toast } from '../ui/widgets';
import { PLAYER_COLORS } from '../data/palette';
import { SHAPES, shapeTexture, weaponTexture, type ShapeId } from '../systems/Shapes';
import { KITS, CLASSES, CLASS_ORDER, classOfKit } from '../data/kits';
import { newCharacter } from '../core/character';
import { EYES, HATS, TRIMS, ACCENTS, EYE_NAMES, HAT_NAMES, drawCosmetics, type EyeId, type HatId } from '../systems/Cosmetics';
import { saveSlot } from '../core/save';
import { isPortrait } from '../ui/layout';
import { startSession } from '../core/session';

const NAMES = ['Ash', 'Bram', 'Cyra', 'Dax', 'Echo', 'Fen', 'Gale', 'Hex', 'Ivo', 'Juno', 'Kai', 'Lux', 'Mira', 'Nox', 'Orin', 'Pax', 'Quill', 'Rune', 'Sol', 'Tav'];

/** Character creation: name, color (12) and shape (6). */
export class CreateScene extends Phaser.Scene {
  private slot = 0;
  private shape: ShapeId = 'hexagon';
  private color = PLAYER_COLORS[5];
  private input_?: HTMLInputElement;
  private preview!: Phaser.GameObjects.Image;
  private kitId = 'warrior';
  private eyes: EyeId = 'dots';
  private hat: HatId = 'none';
  private trim = TRIMS[0];
  private accent = ACCENTS[0];

  constructor() {
    super('Create');
  }

  create(data: { slot: number }): void {
    this.slot = data.slot ?? 0;
    this.shape = 'hexagon';
    this.kitId = 'warrior';
    this.eyes = 'dots';
    this.hat = 'none';
    this.trim = TRIMS[0];
    this.accent = ACCENTS[Math.floor(Math.random() * ACCENTS.length)];
    this.color = PLAYER_COLORS[Math.floor(Math.random() * PLAYER_COLORS.length)];
    const { width, height } = this.scale;
    this.add.text(width / 2, 36, 'NEW HERO', { fontFamily: FONT, fontSize: '40px', fontStyle: 'bold', color: '#fff' }).setOrigin(0.5);

    // Portrait: preview + name centered on top, options below. Landscape: preview left, options right.
    const portrait = isPortrait(this);
    const px = portrait ? 24 : 40;
    const pw = portrait ? 300 : 300;
    const ph = portrait ? 250 : 260;
    // Preview
    const pg = this.add.graphics();
    pg.fillStyle(0x1b1b36, 1).fillRoundedRect(px, 80, pw, ph, 20);
    pg.fillStyle(0x000000, 0.25).fillEllipse(px + 140, 80 + ph / 2 + 70, 130, 22);
    this.preview = this.add.image(px + 140, 80 + ph / 2, shapeTexture(this, this.shape, this.color, 60, this.trim, 5));
    const cos = this.add.graphics();
    const weaponImg = this.add.image(px + 230, 80 + ph / 2, weaponTexture(this, 'sword')).setScale(2).setRotation(-0.9);
    const inputY = 80 + ph + 16;
    // Look pickers: right of the preview in portrait, under the name in landscape.
    const cx0 = portrait ? px + pw + 24 : px;
    const cy0 = portrait ? 92 : inputY + 74;
    const cw = portrait ? width - cx0 - 20 : pw;
    const pickers: Array<() => void> = [];
    const picker = (row: number, label: string, prev: () => void, next: () => void, show: (t: Phaser.GameObjects.Text, g: Phaser.GameObjects.Graphics, x: number, y: number) => void) => {
      const y = cy0 + row * 52;
      this.add.text(cx0, y, label, { fontFamily: FONT, fontSize: '18px', color: '#ccc' }).setOrigin(0, 0.5);
      const lx = cx0 + 84;
      const rx = cx0 + cw - 22;
      const mid = (lx + rx) / 2;
      const t = this.add.text(mid, y, '', { fontFamily: FONT, fontSize: '18px', fontStyle: 'bold', color: '#fff' }).setOrigin(0.5);
      const g = this.add.graphics();
      for (const [x, dir] of [[lx, -1], [rx, 1]] as const) {
        const b = this.add.rectangle(x, y, 44, 44, 0x2a2a52).setStrokeStyle(2, 0x3949ab).setInteractive({ useHandCursor: true });
        this.add.text(x, y, dir < 0 ? '◀' : '▶', { fontFamily: FONT, fontSize: '20px', color: '#fff' }).setOrigin(0.5);
        b.on('pointerup', () => {
          if (dir < 0) prev();
          else next();
          refresh();
        });
      }
      pickers.push(() => {
        g.clear();
        show(t, g, mid, y);
      });
    };
    const cyc = <T,>(list: readonly T[], cur: T, d: number): T => list[(list.indexOf(cur) + d + list.length) % list.length];
    picker(0, 'Eyes', () => (this.eyes = cyc(EYES, this.eyes, -1)), () => (this.eyes = cyc(EYES, this.eyes, 1)), (t) => t.setText(EYE_NAMES[this.eyes]));
    picker(1, 'Hat', () => (this.hat = cyc(HATS, this.hat, -1)), () => (this.hat = cyc(HATS, this.hat, 1)), (t) => t.setText(HAT_NAMES[this.hat]));
    picker(2, 'Trim', () => (this.trim = cyc(TRIMS, this.trim, -1)), () => (this.trim = cyc(TRIMS, this.trim, 1)), (t, g, x, y) => {
      t.setText('');
      g.fillStyle(this.trim, 1).fillCircle(x, y, 15).lineStyle(2, 0x888888, 1).strokeCircle(x, y, 15);
    });
    picker(3, 'Accent', () => (this.accent = cyc(ACCENTS, this.accent, -1)), () => (this.accent = cyc(ACCENTS, this.accent, 1)), (t, g, x, y) => {
      t.setText('');
      g.fillStyle(this.accent, 1).fillCircle(x, y, 15).lineStyle(2, 0x888888, 1).strokeCircle(x, y, 15);
    });
    const rnd = <T,>(list: readonly T[]): T => list[Math.floor(Math.random() * list.length)];
    makeButton(this, cx0 + cw / 2, cy0 + 4 * 52 + 4, Math.min(cw, 220), 42, 'Random look', () => {
      this.eyes = rnd(EYES);
      this.hat = rnd(HATS);
      this.trim = rnd(TRIMS);
      this.accent = rnd(ACCENTS);
      this.shape = rnd(SHAPES);
      this.color = rnd(PLAYER_COLORS);
      refresh();
    }, { color: 0x3949ab, fontSize: 20 });

    // Name input (a real HTML input over the canvas so phone keyboards work).
    const inp = document.createElement('input');
    inp.type = 'text';
    inp.maxLength = 14;
    inp.value = NAMES[Math.floor(Math.random() * NAMES.length)];
    inp.setAttribute('aria-label', 'Character name');
    Object.assign(inp.style, {
      position: 'fixed', zIndex: '5', fontSize: '20px', padding: '6px 10px', borderRadius: '10px', border: '2px solid #3949ab',
      background: '#0e0e1f', color: '#fff', outline: 'none', fontFamily: FONT,
    });
    document.body.appendChild(inp);
    this.input_ = inp;
    const place = () => {
      const canvas = this.game.canvas.getBoundingClientRect();
      const sx = canvas.width / this.scale.width;
      const sy = canvas.height / this.scale.height;
      inp.style.left = `${canvas.left + (px + 15) * sx}px`;
      inp.style.top = `${canvas.top + inputY * sy}px`;
      inp.style.width = `${(pw - 30) * sx}px`;
      inp.style.fontSize = `${Math.max(14, 22 * sy)}px`;
    };
    place();
    this.scale.on('resize', place);
    this.events.once('shutdown', () => {
      this.scale.off('resize', place);
      inp.remove();
    });

    // Colors: 2 rows of 6. In portrait every row below shifts down by dy.
    const ox = portrait ? Math.round((width - 4 * 116) / 2) : 360;
    const dy = portrait ? inputY + 64 - 84 : 0;
    const crow = Math.ceil(CLASS_ORDER.length / 4) - 1; // extra class rows push the rest down
    const cdy = dy + crow * 62;
    this.add.text(ox, 84 + dy, 'Color', { fontFamily: FONT, fontSize: '22px', color: '#ccc' });
    const sel = this.add.graphics();
    const swatches: Array<{ x: number; y: number; c: number }> = [];
    PLAYER_COLORS.forEach((c, i) => {
      const x = ox + 30 + (i % 6) * 68;
      const y = 150 + dy + Math.floor(i / 6) * 68;
      swatches.push({ x, y, c });
      this.add.circle(x, y, 26, c).setStrokeStyle(3, 0x000000).setInteractive({ useHandCursor: true }).on('pointerup', () => {
        this.color = c;
        refresh();
      });
    });
    this.add.text(ox, 240 + dy, 'Shape', { fontFamily: FONT, fontSize: '22px', color: '#ccc' });
    const shapeImgs: Phaser.GameObjects.Image[] = [];
    SHAPES.forEach((s, i) => {
      const x = ox + 30 + i * 68;
      const y = 306 + dy;
      const img = this.add.image(x, y, shapeTexture(this, s, 0xdddddd, 24, 0x000000, 3)).setInteractive({ useHandCursor: true });
      img.on('pointerup', () => {
        this.shape = s;
        refresh();
      });
      shapeImgs.push(img);
    });
    // Class, then weapon within the class.
    this.add.text(ox, 346 + dy, 'Class', { fontFamily: FONT, fontSize: '22px', color: '#ccc' });
    const blurb = this.add.text(ox, 578 + cdy, '', { fontFamily: FONT, fontSize: '18px', color: '#ffd54f', wordWrap: { width: portrait ? 464 : 480 } });
    const classSel = this.add.graphics();
    CLASS_ORDER.forEach((cid, i) => {
      const x = ox + 56 + (i % 4) * 116;
      const y = 404 + dy + Math.floor(i / 4) * 62;
      const box = this.add.rectangle(x, y, 108, 54, 0x1b1b36).setStrokeStyle(2, 0x3949ab).setInteractive({ useHandCursor: true });
      this.add.text(x, y, CLASSES[cid].name, { fontFamily: FONT, fontSize: '18px', fontStyle: 'bold', color: '#fff' }).setOrigin(0.5);
      box.on('pointerup', () => {
        this.kitId = CLASSES[cid].kits[0];
        drawWeapons();
        refresh();
      });
    });
    const weaponLabel = this.add.text(ox, 446 + cdy, 'Starting weapon', { fontFamily: FONT, fontSize: '22px', color: '#ccc' });
    let weaponObjs: Phaser.GameObjects.GameObject[] = [];
    const drawWeapons = () => {
      for (const o of weaponObjs) o.destroy();
      weaponObjs = [];
      const kits = CLASSES[classOfKit(this.kitId)].kits;
      weaponLabel.setVisible(kits.length > 1);
      if (kits.length < 2) return;
      kits.forEach((id, i) => {
        const kit = KITS[id];
        const x = ox + 30 + i * 74;
        const y = 506 + cdy;
        const hit = this.add.rectangle(x, y, 66, 66, 0x1b1b36).setInteractive({ useHandCursor: true });
        const img = this.add.image(x, y - 6, weaponTexture(this, kit.weapon)).setRotation(-0.8);
        img.setScale(Math.min(1, 46 / Math.max(img.width, img.height)));
        const t = this.add.text(x, y + 24, kit.name, { fontFamily: FONT, fontSize: '12px', color: '#ddd' }).setOrigin(0.5);
        hit.on('pointerup', () => {
          this.kitId = id;
          refresh();
        });
        weaponObjs.push(hit, img, t);
      });
    };
    drawWeapons();
    const refresh = () => {
      sel.clear();
      const kit = KITS[this.kitId];
      const cid = classOfKit(this.kitId);
      const kits = CLASSES[cid].kits;
      const ci = CLASS_ORDER.indexOf(cid);
      classSel.clear().lineStyle(4, 0xffffff, 1).strokeRoundedRect(ox + 56 + (ci % 4) * 116 - 56, 404 + dy + Math.floor(ci / 4) * 62 - 29, 112, 58, 8);
      if (kits.length > 1) sel.lineStyle(4, 0xffffff, 1).strokeRoundedRect(ox + 30 + kits.indexOf(this.kitId) * 74 - 35, 506 + cdy - 35, 70, 70, 10);
      blurb.setText(`${CLASSES[cid].name} - ${kit.name}: ${kit.blurb}` + (cid === 'warrior' ? '\nSpecial swaps to your next weapon with its own strike. A new weapon unlocks every 3 levels.' : ''));
      weaponImg.setTexture(weaponTexture(this, kit.weapon)).setRotation(['bow', 'staff', 'fists', 'tome'].includes(kit.weapon) ? 0 : -0.9);
      const sw = swatches.find((s) => s.c === this.color)!;
      sel.lineStyle(4, 0xffffff, 1).strokeCircle(sw.x, sw.y, 32);
      const si = SHAPES.indexOf(this.shape);
      sel.strokeRoundedRect(ox + 30 + si * 68 - 31, 306 + dy - 31, 62, 62, 10);
      this.preview.setTexture(shapeTexture(this, this.shape, this.color, 60, this.trim, 5));
      cos.clear();
      drawCosmetics(cos, { eyes: this.eyes, hat: this.hat, accent: this.accent }, this.preview.x, this.preview.y, 60, 1);
      for (const p of pickers) p();
    };
    refresh();

    const by = portrait ? height - 70 : height - 56;
    makeButton(this, width / 2 + 130, by, portrait ? 300 : 300, 70, 'Start', () => this.finish(), { color: 0x2e7d32 });
    makeButton(this, width / 2 - 170, by, 200, 70, 'Back', () => this.scene.start('Slots'), { color: 0x555577 });
  }

  private finish(): void {
    const name = (this.input_?.value ?? '').trim().slice(0, 14);
    if (!name) {
      toast(this, 'Give your hero a name', '#ff8a80');
      return;
    }
    const c = newCharacter(name, this.shape, this.color, this.kitId, { eyes: this.eyes, hat: this.hat, trim: this.trim, accent: this.accent });
    saveSlot(this.slot, c);
    startSession(this.slot, c);
    this.scene.start('Game');
  }
}

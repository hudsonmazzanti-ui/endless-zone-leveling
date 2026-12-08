import Phaser from 'phaser';
import { FONT, makeButton, toast } from '../ui/widgets';
import { PLAYER_COLORS } from '../data/palette';
import { SHAPES, shapeTexture, weaponTexture, type ShapeId } from '../systems/Shapes';
import { KITS, CLASSES, CLASS_ORDER, classOfKit } from '../data/kits';
import { newCharacter } from '../core/character';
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

  constructor() {
    super('Create');
  }

  create(data: { slot: number }): void {
    this.slot = data.slot ?? 0;
    this.shape = 'hexagon';
    this.kitId = 'warrior';
    this.color = PLAYER_COLORS[Math.floor(Math.random() * PLAYER_COLORS.length)];
    const { width, height } = this.scale;
    this.add.text(width / 2, 36, 'NEW HERO', { fontFamily: FONT, fontSize: '40px', fontStyle: 'bold', color: '#fff' }).setOrigin(0.5);

    // Portrait: preview + name centered on top, options below. Landscape: preview left, options right.
    const portrait = isPortrait(this);
    const px = portrait ? width / 2 - 130 : 40;
    const pw = portrait ? 260 : 260;
    const ph = portrait ? 220 : 260;
    // Preview
    const pg = this.add.graphics();
    pg.fillStyle(0x1b1b36, 1).fillRoundedRect(px, 80, pw, ph, 20);
    this.preview = this.add.image(px + 130, 80 + ph / 2, shapeTexture(this, this.shape, this.color, 60, 0x0b0b1a, 5));
    const weaponImg = this.add.image(px + 200, 80 + ph / 2, weaponTexture(this, 'sword')).setScale(2).setRotation(-0.9);
    const inputY = 80 + ph + 16;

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
      inp.style.width = `${230 * sx}px`;
      inp.style.fontSize = `${Math.max(14, 22 * sy)}px`;
    };
    place();
    this.scale.on('resize', place);
    this.events.once('shutdown', () => {
      this.scale.off('resize', place);
      inp.remove();
    });

    // Colors: 2 rows of 6. In portrait every row below shifts down by dy.
    const ox = portrait ? Math.round((width - CLASS_ORDER.length * 116) / 2) : 360;
    const dy = portrait ? inputY + 70 - 84 : 0;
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
    const blurb = this.add.text(ox, 578 + dy, '', { fontFamily: FONT, fontSize: '18px', color: '#ffd54f', wordWrap: { width: portrait ? 464 : 480 } });
    const classSel = this.add.graphics();
    CLASS_ORDER.forEach((cid, i) => {
      const x = ox + 56 + i * 116;
      const y = 404 + dy;
      const box = this.add.rectangle(x, y, 108, 54, 0x1b1b36).setStrokeStyle(2, 0x3949ab).setInteractive({ useHandCursor: true });
      this.add.text(x, y, CLASSES[cid].name, { fontFamily: FONT, fontSize: '18px', fontStyle: 'bold', color: '#fff' }).setOrigin(0.5);
      box.on('pointerup', () => {
        this.kitId = CLASSES[cid].kits[0];
        drawWeapons();
        refresh();
      });
    });
    const weaponLabel = this.add.text(ox, 446 + dy, 'Starting weapon', { fontFamily: FONT, fontSize: '22px', color: '#ccc' });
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
        const y = 506 + dy;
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
      classSel.clear().lineStyle(4, 0xffffff, 1).strokeRoundedRect(ox + 56 + CLASS_ORDER.indexOf(cid) * 116 - 56, 404 + dy - 29, 112, 58, 8);
      if (kits.length > 1) sel.lineStyle(4, 0xffffff, 1).strokeRoundedRect(ox + 30 + kits.indexOf(this.kitId) * 74 - 35, 506 + dy - 35, 70, 70, 10);
      blurb.setText(`${CLASSES[cid].name} - ${kit.name}: ${kit.blurb}` + (cid === 'warrior' ? '\nSpecial swaps to your next weapon with its own strike. A new weapon unlocks every 3 levels.' : ''));
      weaponImg.setTexture(weaponTexture(this, kit.weapon)).setRotation(['bow', 'staff', 'fists'].includes(kit.weapon) ? 0 : -0.9);
      const sw = swatches.find((s) => s.c === this.color)!;
      sel.lineStyle(4, 0xffffff, 1).strokeCircle(sw.x, sw.y, 32);
      const si = SHAPES.indexOf(this.shape);
      sel.strokeRoundedRect(ox + 30 + si * 68 - 31, 306 + dy - 31, 62, 62, 10);
      this.preview.setTexture(shapeTexture(this, this.shape, this.color, 60, 0x0b0b1a, 5));
    };
    refresh();

    const by = portrait ? height - 70 : height - 56;
    makeButton(this, width / 2 + 130, by, portrait ? 300 : 300, 70, 'Start', () => this.finish(), { color: 0x2e7d32 });
    makeButton(this, width / 2 - 170, by, 200, 70, 'Back', () => this.scene.start('Slots'), { color: 0x555577 });
  }

  private finish(): void {
    const name = (this.input_?.value ?? '').trim().slice(0, 14);
    if (!name) {
      toast(this, 'Give your warrior a name', '#ff8a80');
      return;
    }
    const c = newCharacter(name, this.shape, this.color, this.kitId);
    saveSlot(this.slot, c);
    startSession(this.slot, c);
    this.scene.start('Game');
  }
}

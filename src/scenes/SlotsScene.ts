import Phaser from 'phaser';
import { FONT, makeButton, toast } from '../ui/widgets';
import { SLOT_COUNT, deleteSlot, importCode, loadMeta, loadSlot, saveMeta, saveSlot, SaveCodeError } from '../core/save';
import { startSession } from '../core/session';
import { shapeTexture } from '../systems/Shapes';
import { isStandalone } from '../core/platform';
import { installPrompt } from '../core/install';
import { KITS, CLASSES, classOfKit } from '../data/kits';
import { isPortrait } from '../ui/layout';

/** Three save slots: Play, New, Delete (with confirm), Build, and Import save code. */
export class SlotsScene extends Phaser.Scene {
  private confirmDelete = -1;

  constructor() {
    super('Slots');
  }

  create(): void {
    this.confirmDelete = -1;
    this.draw();
    this.scale.on('resize', this.draw, this);
    this.events.once('shutdown', () => this.scale.off('resize', this.draw, this));
    this.events.on('wake', () => this.draw());
  }

  private draw(): void {
    this.children.removeAll(true);
    const { width, height } = this.scale;
    this.add.text(width / 2, 44, 'ENDLESS ZONE', { fontFamily: FONT, fontSize: '46px', fontStyle: 'bold', color: '#e8e8ff' }).setOrigin(0.5);
    if (isPortrait(this)) {
      this.drawPortrait();
      return;
    }
    const cw = Math.min(360, (width - 80) / 3 - 16);
    const ch = Math.min(400, height - 190);
    const gap = 20;
    const total = SLOT_COUNT * cw + (SLOT_COUNT - 1) * gap;
    for (let i = 0; i < SLOT_COUNT; i++) {
      const x = width / 2 - total / 2 + cw / 2 + i * (cw + gap);
      const y = 90 + ch / 2;
      const c = loadSlot(i);
      const g = this.add.graphics();
      g.fillStyle(0x1b1b36, 1).fillRoundedRect(x - cw / 2, y - ch / 2, cw, ch, 18);
      g.lineStyle(2, 0x3949ab, 1).strokeRoundedRect(x - cw / 2, y - ch / 2, cw, ch, 18);
      this.add.text(x, y - ch / 2 + 22, `SLOT ${i + 1}`, { fontFamily: FONT, fontSize: '16px', color: '#888' }).setOrigin(0.5);
      if (c) {
        this.add.image(x, y - ch / 2 + 90, shapeTexture(this, c.shape, c.color, 34, 0x0b0b1a, 3));
        this.add.text(x, y - ch / 2 + 150, c.name, { fontFamily: FONT, fontSize: '26px', fontStyle: 'bold', color: '#fff' }).setOrigin(0.5);
        this.add
          .text(x, y - ch / 2 + 186, `${CLASSES[classOfKit(c.classId)].name} · ${KITS[c.classId]?.name ?? 'Sword'}\nLevel ${c.level}\nFurthest zone ${c.furthestLevel}`, { fontFamily: FONT, fontSize: '18px', color: '#bbb', align: 'center' })
          .setOrigin(0.5, 0);
        const by = y + ch / 2 - 130;
        makeButton(this, x, by, cw - 40, 54, 'Play', () => this.play(i), { color: 0x2e7d32 });
        makeButton(this, x - (cw - 40) / 4 - 4, by + 64, (cw - 40) / 2 - 8, 48, 'Build', () => {
          this.scene.launch('Build', { from: 'Slots', slot: i });
          this.scene.sleep();
        }, { fontSize: 20, color: 0x455a64 });
        const confirming = this.confirmDelete === i;
        makeButton(this, x + (cw - 40) / 4 + 4, by + 64, (cw - 40) / 2 - 8, 48, confirming ? 'Sure?' : 'Delete', () => {
          if (this.confirmDelete === i) {
            deleteSlot(i);
            this.confirmDelete = -1;
            toast(this, `Slot ${i + 1} deleted`);
          } else this.confirmDelete = i;
          this.draw();
        }, { fontSize: 20, color: confirming ? 0xc62828 : 0x5d4037 });
      } else {
        this.add.text(x, y - 30, 'Empty', { fontFamily: FONT, fontSize: '26px', color: '#666' }).setOrigin(0.5);
        makeButton(this, x, y + ch / 2 - 66, cw - 40, 58, 'New', () => {
          this.scene.start('Create', { slot: i });
        }, { color: 0x3949ab });
      }
    }
    makeButton(this, width / 2, height - 44, 300, 54, 'Import save code', () => this.importFlow(), { fontSize: 22, color: 0x00695c });
    if (!isStandalone() && !loadMeta().installPromptDismissed) this.time.delayedCall(600, () => installPrompt(this));
  }

  /** Portrait: the three slots stacked as wide cards. */
  private drawPortrait(): void {
    const { width, height } = this.scale;
    const cw = width - 48;
    const gap = 22;
    const top = 100;
    const ch = Math.min(320, (height - top - 120 - gap * 2) / 3);
    const x0 = 24;
    for (let i = 0; i < SLOT_COUNT; i++) {
      const y0 = top + i * (ch + gap);
      const c = loadSlot(i);
      const g = this.add.graphics();
      g.fillStyle(0x1b1b36, 1).fillRoundedRect(x0, y0, cw, ch, 18);
      g.lineStyle(2, 0x3949ab, 1).strokeRoundedRect(x0, y0, cw, ch, 18);
      this.add.text(x0 + 18, y0 + 12, `SLOT ${i + 1}`, { fontFamily: FONT, fontSize: '16px', color: '#888' });
      const by = y0 + ch - 48;
      if (c) {
        this.add.image(x0 + 80, y0 + 34 + (ch - 110) / 2, shapeTexture(this, c.shape, c.color, 36, 0x0b0b1a, 3));
        this.add.text(x0 + 160, y0 + 40, c.name, { fontFamily: FONT, fontSize: '30px', fontStyle: 'bold', color: '#fff' });
        this.add.text(x0 + 160, y0 + 84, `${CLASSES[classOfKit(c.classId)].name} · ${KITS[c.classId]?.name ?? 'Sword'}\nLevel ${c.level} · furthest zone ${c.furthestLevel}`, {
          fontFamily: FONT, fontSize: '20px', color: '#bbb', lineSpacing: 4,
        });
        const inner = cw - 32;
        const playW = inner * 0.46;
        const smallW = (inner - playW - 16) / 2;
        makeButton(this, x0 + 16 + playW / 2, by, playW, 62, 'Play', () => this.play(i), { color: 0x2e7d32 });
        makeButton(this, x0 + 16 + playW + 8 + smallW / 2, by, smallW, 62, 'Build', () => {
          this.scene.launch('Build', { from: 'Slots', slot: i });
          this.scene.sleep();
        }, { fontSize: 22, color: 0x455a64 });
        const confirming = this.confirmDelete === i;
        makeButton(this, x0 + cw - 16 - smallW / 2, by, smallW, 62, confirming ? 'Sure?' : 'Delete', () => {
          if (this.confirmDelete === i) {
            deleteSlot(i);
            this.confirmDelete = -1;
            toast(this, `Slot ${i + 1} deleted`);
          } else this.confirmDelete = i;
          this.draw();
        }, { fontSize: 22, color: confirming ? 0xc62828 : 0x5d4037 });
      } else {
        this.add.text(width / 2, y0 + (ch - 70) / 2 + 10, 'Empty', { fontFamily: FONT, fontSize: '28px', color: '#666' }).setOrigin(0.5);
        makeButton(this, width / 2, by, cw - 40, 66, 'New hero', () => {
          this.scene.start('Create', { slot: i });
        }, { color: 0x3949ab });
      }
    }
    makeButton(this, width / 2, height - 90, 340, 62, 'Import save code', () => this.importFlow(), { fontSize: 22, color: 0x00695c });
    if (!isStandalone() && !loadMeta().installPromptDismissed) this.time.delayedCall(600, () => installPrompt(this));
  }

  private play(i: number): void {
    const c = loadSlot(i);
    if (!c) return;
    startSession(i, c);
    this.scene.start('Game');
  }

  private importFlow(): void {
    const code = window.prompt('Paste a save code:');
    if (!code) return;
    try {
      const c = importCode(code);
      let slot = -1;
      for (let i = 0; i < SLOT_COUNT; i++) if (!loadSlot(i)) { slot = i; break; }
      if (slot < 0) {
        toast(this, 'All slots are full. Delete one first.', '#ff8a80');
        return;
      }
      saveSlot(slot, c);
      const m = loadMeta();
      saveMeta(m);
      toast(this, `Imported ${c.name} into slot ${slot + 1}`, '#9cff9c');
      this.draw();
    } catch (e) {
      toast(this, e instanceof SaveCodeError ? e.message : 'That save code looks damaged or edited.', '#ff8a80');
    }
  }
}

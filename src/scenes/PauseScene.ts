import { classTitle } from '../core/upgrades';
import Phaser from 'phaser';
import { makeButton, FONT, copyText, toast } from '../ui/widgets';
import type { GameScene } from './GameScene';
import { exportCode } from '../core/save';
import { autosave } from '../core/session';
import { slotName } from '../core/naming';

export class PauseScene extends Phaser.Scene {
  constructor() {
    super('Pause');
  }

  create(): void {
    const g = this.scene.get('Game') as GameScene;
    const c = g.character;
    const { width, height } = this.scale;
    this.add.rectangle(0, 0, width, height, 0x000000, 0.72).setOrigin(0).setInteractive();
    this.add.text(width / 2, 50, 'PAUSED', { fontFamily: FONT, fontSize: '48px', fontStyle: 'bold', color: '#ffffff' }).setOrigin(0.5);
    this.add
      .text(width / 2, 100, `${c.name} (${classTitle(c)})  ·  Lv ${c.level}  ·  Zone ${g.worldLevel}  ·  Furthest ${c.furthestLevel}`, { fontFamily: FONT, fontSize: '20px', color: '#bbb', align: 'center', wordWrap: { width: width - 40 } })
      .setOrigin(0.5);
    this.add
      .text(width / 2, 136, `Attack: ${slotName(c, g.build, 'basic')}\nSpecial: ${slotName(c, g.build, 'special')}`, {
        fontFamily: FONT, fontSize: '20px', color: '#ffd54f', align: 'center',
      })
      .setOrigin(0.5, 0);

    const narrow = width < 800;
    const bw2 = narrow ? 300 : 320;
    const colX = narrow ? [width / 2 - 160, width / 2 + 160] : [width / 2 - 180, width / 2 + 180];
    let y = 230;
    makeButton(this, colX[0], y, bw2, 62, 'Resume', () => this.resume());
    makeButton(this, colX[1], y, bw2, 62, 'Build', () => {
      this.scene.launch('Build', { from: 'Pause' });
      this.scene.sleep();
    });
    y += 78;
    makeButton(this, colX[0], y, bw2, 62, 'Export save code', async () => {
      autosave();
      const ok = await copyText(exportCode(c));
      toast(this, ok ? 'Save code copied to clipboard' : 'Could not copy: clipboard blocked', ok ? '#9cff9c' : '#ff8a80');
    }, { fontSize: 24 });
    makeButton(this, colX[1], y, bw2, 62, 'Save & quit', () => {
      autosave();
      this.scene.stop('UI');
      this.scene.stop('Game');
      this.scene.start('Slots');
    }, { color: 0x6d4c41 });

    // Teleport to unlocked checkpoints (plus zone 1).
    y += 84;
    const targets = [1, ...c.checkpoints];
    this.add.text(width / 2, y, 'Teleport to checkpoint', { fontFamily: FONT, fontSize: '20px', color: '#ccc' }).setOrigin(0.5);
    y += 44;
    const shown = targets.slice(narrow ? -5 : -6);
    const bw = 110;
    const startX = width / 2 - ((shown.length - 1) * (bw + 12)) / 2;
    shown.forEach((lvl, i) => {
      makeButton(this, startX + i * (bw + 12), y, bw, 52, `${lvl}`, () => {
        this.resume();
        g.teleport(lvl);
      }, { color: 0x00897b, fontSize: 24 });
    });
    if (c.checkpoints.length === 0) {
      this.add.text(width / 2, y + 44, 'Beat the zone 10 guardian to unlock a checkpoint', { fontFamily: FONT, fontSize: '16px', color: '#888' }).setOrigin(0.5);
    }

    this.input.keyboard?.once('keydown-ESC', () => this.resume());
    this.events.on('wake', () => this.scene.restart());
  }

  private resume(): void {
    this.scene.stop();
    this.scene.resume('Game');
  }
}

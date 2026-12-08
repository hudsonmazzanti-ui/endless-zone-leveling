import Phaser from 'phaser';
import { FONT } from './widgets';
import type { HudState } from '../scenes/GameScene';
import { controlsBand } from './layout';

/** Top-left: zone number, player level, HP/MP bars. Bottom: thin XP bar. */
export class Hud {
  private scene: Phaser.Scene;
  private g: Phaser.GameObjects.Graphics;
  private zoneText: Phaser.GameObjects.Text;
  private lvlText: Phaser.GameObjects.Text;
  private hpText: Phaser.GameObjects.Text;
  private mpText: Phaser.GameObjects.Text;
  private xpText: Phaser.GameObjects.Text;
  readonly zoneHit: Phaser.GameObjects.Zone;
  private bossText: Phaser.GameObjects.Text;
  private banner: Phaser.GameObjects.Text;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    this.g = scene.add.graphics().setDepth(900);
    const style = { fontFamily: FONT, color: '#ffffff', stroke: '#000000', strokeThickness: 4 };
    this.zoneText = scene.add.text(16, 10, '', { ...style, fontSize: '30px', fontStyle: 'bold' }).setDepth(901);
    this.lvlText = scene.add.text(16, 46, '', { ...style, fontSize: '20px' }).setDepth(901);
    this.hpText = scene.add.text(0, 0, '', { ...style, fontSize: '14px', strokeThickness: 3 }).setDepth(902).setOrigin(0.5);
    this.mpText = scene.add.text(0, 0, '', { ...style, fontSize: '14px', strokeThickness: 3 }).setDepth(902).setOrigin(0.5);
    this.xpText = scene.add.text(0, 0, '', { ...style, fontSize: '12px', strokeThickness: 3 }).setDepth(902).setOrigin(0.5, 1);
    this.zoneHit = scene.add.zone(0, 0, 180, 50).setOrigin(0).setInteractive().setDepth(903);
    this.bossText = scene.add.text(0, 0, '', { ...style, fontSize: '18px', fontStyle: 'bold' }).setOrigin(0.5).setDepth(902);
    this.banner = scene.add
      .text(0, 0, '', { ...style, fontSize: '34px', fontStyle: 'bold', color: '#ffd54f', strokeThickness: 6 })
      .setOrigin(0.5)
      .setDepth(902);
  }

  update(s: HudState): void {
    const g = this.g;
    const { width, height } = this.scene.scale;
    g.clear();
    this.zoneText.setText(`ZONE ${s.worldLevel}`);
    this.lvlText.setText(`Lv ${s.playerLevel}`);
    const bx = 90, bw = 220, bh = 16;
    const bar = (y: number, frac: number, color: number) => {
      g.fillStyle(0x000000, 0.55).fillRoundedRect(bx - 2, y - 2, bw + 4, bh + 4, 6);
      g.fillStyle(color, 1).fillRoundedRect(bx, y, Math.max(0, Math.min(1, frac)) * bw, bh, 5);
    };
    bar(50, s.hp / s.maxHp, 0xe53935);
    bar(72, s.mp / s.maxMp, 0x1e88e5);
    this.hpText.setPosition(bx + bw / 2, 58).setText(`${Math.ceil(s.hp)} / ${Math.round(s.maxHp)}`);
    this.mpText.setPosition(bx + bw / 2, 80).setText(`${Math.floor(s.mp)} / ${Math.round(s.maxMp)}`);
    // XP bar along the bottom of the play area (above the controls panel in portrait).
    const xb = height - controlsBand(this.scene);
    g.fillStyle(0x000000, 0.5).fillRect(0, xb - 8, width, 8);
    g.fillStyle(0xffd54f, 1).fillRect(0, xb - 8, (width * s.xp) / Math.max(1, s.xpNext), 8);
    this.xpText.setPosition(width / 2, xb - 9).setText(`XP ${Math.floor(s.xp)} / ${s.xpNext}`);

    // Boss HP bar across the top.
    if (s.boss) {
      const narrow = width < 900;
      const w = narrow ? width - 60 : Math.min(640, width * 0.5);
      const x = width / 2 - w / 2;
      const by = narrow ? 108 : 18;
      g.fillStyle(0x000000, 0.65).fillRoundedRect(x - 3, by, w + 6, 24, 8);
      g.fillStyle(0xb71c1c, 1).fillRoundedRect(x, by + 3, (w * Math.max(0, s.boss.hp)) / s.boss.maxHp, 18, 6);
      this.bossText.setVisible(true).setPosition(width / 2, by + 36).setText(s.boss.name);
    } else this.bossText.setVisible(false);

    if (s.bannerT > 0) {
      this.banner.setVisible(true).setPosition(width / 2, height * 0.3).setText(s.banner).setAlpha(Math.min(1, s.bannerT * 2));
    } else this.banner.setVisible(false);
  }
}

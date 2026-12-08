import Phaser from 'phaser';
import { FONT, makeButton } from '../ui/widgets';
import type { GameScene } from './GameScene';
import { describe, generateOffer, isMilestoneLevel, takeOffer, countTaken, type Offer } from '../core/upgrades';
import { UPGRADE_BY_ID } from '../data/upgrades';
import { autosave } from '../core/session';
import { isPortrait } from '../ui/layout';

const CAT_COLORS: Record<string, number> = { subclass: 0xd4a017, stat: 0x2e7d32, modifier: 0x1565c0, component: 0x6a1b9a, milestone: 0xc77800 };
const CAT_LABEL: Record<string, string> = { subclass: 'SUBCLASS', stat: 'STAT', modifier: 'MODIFIER', component: 'NEW PIECE', milestone: 'MILESTONE' };

/** Pauses the game and shows three upgrade cards. The player must pick one. */
export class LevelUpScene extends Phaser.Scene {
  private offers: Offer[] = [];
  private objs: Phaser.GameObjects.GameObject[] = [];
  private forLevel = 1;

  constructor() {
    super('LevelUp');
  }

  get game_(): GameScene {
    return this.scene.get('Game') as GameScene;
  }

  create(): void {
    this.showOffer();
    if (this.game_.bot.on) this.time.delayedCall(150, () => this.pick(this.offers[Math.floor(Math.random() * this.offers.length)]));
    this.scale.on('resize', this.showOffer, this);
    this.events.once('shutdown', () => this.scale.off('resize', this.showOffer, this));
    this.input.keyboard?.on('keydown', (e: KeyboardEvent) => {
      const n = Number(e.key);
      if (n >= 1 && n <= this.offers.length) this.pick(this.offers[n - 1]);
    });
  }

  /** Called by the dev panel to reroll. */
  reroll(): void {
    this.game_.character.rerolls++;
    this.showOffer();
  }

  showOffer(): void {
    for (const o of this.objs) o.destroy();
    this.objs = [];
    const g = this.game_;
    const c = g.character;
    this.forLevel = c.level - c.pendingLevelUps + 1;
    this.offers = generateOffer(c, g.build, this.forLevel);
    const milestone = isMilestoneLevel(this.forLevel);
    const { width, height } = this.scale;
    const add = <T extends Phaser.GameObjects.GameObject>(o: T): T => {
      this.objs.push(o);
      return o;
    };
    add(this.add.rectangle(0, 0, width, height, 0x000000, 0.7).setOrigin(0).setInteractive());
    add(
      this.add
        .text(width / 2, 50, this.offers.some((o) => UPGRADE_BY_ID[o.id]?.subclass) ? 'CHOOSE YOUR SUBCLASS' : milestone ? `MILESTONE - LEVEL ${this.forLevel}` : `LEVEL ${this.forLevel}`, {
          fontFamily: FONT, fontSize: '44px', fontStyle: 'bold', color: milestone ? '#ffb300' : '#ffd54f', stroke: '#000', strokeThickness: 6,
        })
        .setOrigin(0.5),
    );
    add(this.add.text(width / 2, 96, this.offers.some((o) => UPGRADE_BY_ID[o.id]?.subclass) ? 'Specialize! This choice is permanent' : 'Choose one upgrade', { fontFamily: FONT, fontSize: '22px', color: '#ddd' }).setOrigin(0.5));

    const n = this.offers.length;
    const portrait = isPortrait(this);
    // Landscape: cards side by side. Portrait: stacked full-width cards.
    const cw = portrait ? width - 48 : Math.min(340, (width - 80) / 3 - 20);
    const gap = portrait ? 18 : 24;
    const ch = portrait ? Math.min(330, (height - 150 - 40 - gap * (n - 1)) / n) : Math.min(420, height - 200);
    const total = n * cw + (n - 1) * gap;
    this.offers.forEach((offer, i) => {
      const piece = UPGRADE_BY_ID[offer.id];
      const x = portrait ? width / 2 : width / 2 - total / 2 + cw / 2 + i * (cw + gap);
      const y = portrait ? 140 + ch / 2 + i * (ch + gap) : 130 + ch / 2;
      const cat = piece.subclass ? 'subclass' : piece.category;
      const color = CAT_COLORS[cat] ?? 0x444444;
      const bg = add(this.add.graphics());
      bg.fillStyle(0x16162a, 0.97).fillRoundedRect(x - cw / 2, y - ch / 2, cw, ch, 18);
      bg.fillStyle(color, 1).fillRoundedRect(x - cw / 2, y - ch / 2, cw, 40, { tl: 18, tr: 18, bl: 0, br: 0 });
      bg.lineStyle(3, color, 1).strokeRoundedRect(x - cw / 2, y - ch / 2, cw, ch, 18);
      add(this.add.text(x, y - ch / 2 + 20, CAT_LABEL[cat] ?? '', { fontFamily: FONT, fontSize: '18px', fontStyle: 'bold', color: '#fff' }).setOrigin(0.5));
      const owned = countTaken(c, offer.id);
      if (portrait) {
        // Name and description on the left, Take button on the right.
        const tx = x - cw / 2 + 22;
        const textW = cw - 230;
        add(this.add.text(tx, y - ch / 2 + 54, piece.name, { fontFamily: FONT, fontSize: '28px', fontStyle: 'bold', color: '#fff', wordWrap: { width: textW } }));
        add(this.add.text(tx, y - ch / 2 + 100, describe(offer.id, offer.rolls), { fontFamily: FONT, fontSize: '21px', color: '#e0e0ff', wordWrap: { width: textW } }));
        if (owned > 0) add(this.add.text(tx, y + ch / 2 - 34, `Stack ${owned + 1}`, { fontFamily: FONT, fontSize: '18px', color: '#ffd54f' }));
        add(makeButton(this, x + cw / 2 - 100, y + 20, 170, 80, 'Take', () => this.pick(offer), { color }));
        return;
      }
      add(
        this.add
          .text(x, y - ch / 2 + 90, piece.name, { fontFamily: FONT, fontSize: '28px', fontStyle: 'bold', color: '#fff', align: 'center', wordWrap: { width: cw - 30 } })
          .setOrigin(0.5),
      );
      add(
        this.add
          .text(x, y - 10, describe(offer.id, offer.rolls), { fontFamily: FONT, fontSize: '21px', color: '#e0e0ff', align: 'center', wordWrap: { width: cw - 36 } })
          .setOrigin(0.5),
      );
      if (owned > 0) {
        add(this.add.text(x, y + ch / 2 - 90, `Stack ${owned + 1}`, { fontFamily: FONT, fontSize: '18px', color: '#ffd54f' }).setOrigin(0.5));
      }
      add(makeButton(this, x, y + ch / 2 - 44, cw - 40, 58, 'Take', () => this.pick(offer), { color }));
    });
  }

  private pick(offer: Offer): void {
    const g = this.game_;
    const c = g.character;
    takeOffer(c, offer, this.forLevel);
    c.pendingLevelUps = Math.max(0, c.pendingLevelUps - 1);
    g.refreshBuild(false);
    autosave();
    if (c.pendingLevelUps > 0) {
      this.showOffer();
      if (g.bot.on) this.time.delayedCall(150, () => this.pick(this.offers[0]));
      return;
    }
    this.scene.stop();
    this.scene.resume('Game');
  }
}

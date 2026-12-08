import Phaser from 'phaser';
import { makeButton } from './widgets';
import type { GameScene } from '../scenes/GameScene';
import { xpToNext } from '../data/balance';
import { generateOffer, takeOffer } from '../core/upgrades';
import { computeBuild } from '../core/build';
import { autosave } from '../core/session';

/** Hidden debug overlay. Toggle with ` (backquote) or five taps on the zone number. */
export class DevPanel {
  private objs: Phaser.GameObjects.GameObject[] = [];
  private text!: Phaser.GameObjects.Text;
  open = false;

  constructor(private scene: Phaser.Scene, private game: () => GameScene) {}

  toggle(): void {
    if (this.open) this.close();
    else this.show();
  }

  private show(): void {
    this.open = true;
    const s = this.scene;
    const x = 20;
    const y = 110;
    const bg = s.add.rectangle(x, y, 360, 420, 0x000000, 0.8).setOrigin(0).setDepth(4000).setInteractive();
    this.text = s.add.text(x + 12, y + 10, '', { fontFamily: 'monospace', fontSize: '15px', color: '#9cff9c', lineSpacing: 3 }).setDepth(4001);
    this.objs.push(bg, this.text);
    const btn = (bx: number, by: number, w: number, label: string, fn: () => void) =>
      this.objs.push(makeButton(s, bx, by, w, 40, label, fn, { fontSize: 16, color: 0x37474f }).setDepth(4001));
    const row1 = y + 200;
    btn(x + 64, row1, 108, '+1 Level', () => {
      const g = this.game();
      g.gainXp(xpToNext(g.character.level) - g.character.xp + 0.01);
    });
    btn(x + 180, row1, 108, 'Reroll', () => {
      const lu = s.scene.get('LevelUp') as unknown as { reroll?: () => void };
      if (s.scene.isActive('LevelUp')) lu.reroll?.();
    });
    btn(x + 296, row1, 108, '+50 Upg', () => this.grant50());
    const row2 = row1 + 50;
    const jump = (d: number) => () => {
      const g = this.game();
      g.teleport(Math.max(1, g.worldLevel + d));
    };
    btn(x + 50, row2, 80, 'Z-10', jump(-10));
    btn(x + 136, row2, 80, 'Z-1', jump(-1));
    btn(x + 222, row2, 80, 'Z+1', jump(1));
    btn(x + 308, row2, 80, 'Z+10', jump(10));
    const row3 = row2 + 50;
    btn(x + 94, row3, 168, 'Zone = Lv', () => {
      const g = this.game();
      g.teleport(g.character.level);
    });
    btn(x + 270, row3, 168, 'Full heal', () => {
      const g = this.game();
      g.combat.hp = g.build.stats.maxHp;
      g.combat.mp = g.build.stats.maxMana;
    });
    btn(x + 94, row3 + 50, 168, 'Bot on/off', () => {
      const g = this.game();
      g.bot.on = !g.bot.on;
    });
    btn(x + 270, row3 + 50, 168, 'Close', () => this.close());
  }

  private grant50(): void {
    const g = this.game();
    const c = g.character;
    for (let i = 0; i < 50; i++) {
      c.rerolls++;
      const b = computeBuild(c);
      const offers = generateOffer(c, b, c.level);
      if (!offers.length) break;
      takeOffer(c, offers[Math.floor(Math.random() * offers.length)], c.level);
    }
    g.refreshBuild(true);
    autosave();
    console.log(`[dev] granted 50 upgrades -> ${c.upgrades.length} total`);
  }

  /** Balance testing: level the character to `level`, taking a random card at each level-up. */
  simulateTo(level: number): void {
    const g = this.game();
    const c = g.character;
    while (c.level < level) {
      c.level++;
      const offers = generateOffer(c, computeBuild(c), c.level);
      if (offers.length) takeOffer(c, offers[Math.floor(Math.random() * offers.length)], c.level);
    }
    c.xp = 0;
    c.pendingLevelUps = 0;
    g.refreshBuild(true);
  }

  close(): void {
    this.open = false;
    for (const o of this.objs) o.destroy();
    this.objs = [];
  }

  update(): void {
    if (!this.open) return;
    const g = this.game();
    const now = g.time.now / 1000;
    const recentKills = g.dev.killsTimes.filter((t) => t > (g as unknown as { clockT: number }).clockT - 60).length;
    const clear = g.dev.lastClearTime;
    this.text.setText(
      [
        `FPS        ${Math.round(g.game.loop.actualFps)}`,
        `Zone       ${g.worldLevel}   Player Lv ${g.character.level}`,
        `Clear time ${clear === null ? '-' : clear.toFixed(1) + 's'}`,
        `Kills/min  ${recentKills}`,
        `DPS        ${Math.round(g.combat.dps)}`,
        `Enemies    ${g.enemies.aliveCount}  respawn ${g.enemies.respawnIn.toFixed(1)}s`,
        `Projectiles ${g.combat.attacks.liveProjectiles}`,
        `Upgrades   ${g.character.upgrades.length}`,
        `t ${now.toFixed(0)}s`,
      ].join('\n'),
    );
  }
}

import Phaser from 'phaser';
import type { EnemyDef } from '../data/enemies';
import { ENEMY_TIER_COLORS, ENEMY_TIER_OUTLINES } from '../data/palette';
import { enemyDamage, enemyHp, enemyXp } from '../data/balance';
import { shapeTexture } from '../systems/Shapes';
import { FONT } from '../ui/widgets';

/** Status effects from elements. All timers in seconds. */
export interface Statuses {
  burnDps: number;
  burnT: number;
  slowPct: number;
  slowT: number;
  poisonStacks: number;
  poisonDps: number; // per stack
  poisonT: number;
  pullT: number;
  pullX: number;
  pullY: number;
  hexT: number; // warlock curse: takes extra damage
  hexPct: number;
}

const freshStatuses = (): Statuses => ({
  burnDps: 0, burnT: 0, slowPct: 0, slowT: 0, poisonStacks: 0, poisonDps: 0, poisonT: 0, pullT: 0, pullX: 0, pullY: 0, hexT: 0, hexPct: 0,
});

/**
 * One pooled enemy. Ground enemies are kinematic and stay on their spawn platform (MapleStory style),
 * which keeps them cheap: no physics bodies, just bounds.
 */
export class Enemy {
  readonly img: Phaser.GameObjects.Image;
  readonly label: Phaser.GameObjects.Text;
  active = false;
  def!: EnemyDef;
  level = 1;
  hp = 1;
  maxHp = 1;
  damage = 1;
  xp = 1;
  radius = 20;
  x = 0;
  y = 0;
  vx = 0;
  vy = 0;
  dir: 1 | -1 = 1;
  minX = 0;
  maxX = 0;
  floorY = 0;
  homeX = 0;
  homeY = 0;
  spawnIndex = -1;
  state = 'patrol';
  stateT = 0;
  fireT = 0;
  flashT = 0;
  kb = 0; // knockback velocity (x)
  showBar = false;
  age = 0;
  fxT = 0;
  st: Statuses = freshStatuses();
  /** Ids of player hit instances that already damaged this enemy (so one swing hits once). */
  hitBy = new Set<number>();

  constructor(scene: Phaser.Scene) {
    this.img = scene.add.image(0, 0, '__WHITE').setDepth(40).setVisible(false);
    this.label = scene.add
      .text(0, 0, '', { fontFamily: FONT, fontSize: '13px', fontStyle: 'bold', color: '#ffffff', stroke: '#000', strokeThickness: 3 })
      .setOrigin(0.5, 1)
      .setDepth(41)
      .setVisible(false);
  }

  spawn(scene: Phaser.Scene, def: EnemyDef, level: number, x: number, feetY: number, minX: number, maxX: number, spawnIndex: number): void {
    this.def = def;
    this.level = level;
    this.radius = def.radius;
    this.maxHp = this.hp = enemyHp(level) * def.hpMul;
    this.damage = enemyDamage(level) * def.dmgMul;
    this.xp = enemyXp(level) * def.xpMul;
    this.x = this.homeX = x;
    this.floorY = feetY;
    this.y = this.homeY = def.flying ? feetY - 90 - Math.random() * 60 : feetY - def.radius;
    this.minX = minX + def.radius;
    this.maxX = maxX - def.radius;
    this.vx = this.vy = this.kb = 0;
    this.dir = Math.random() < 0.5 ? 1 : -1;
    this.spawnIndex = spawnIndex;
    this.state = 'patrol';
    this.stateT = Math.random() * 2;
    this.fireT = 1 + Math.random() * (def.fireInterval ?? 2);
    this.flashT = 0;
    this.showBar = false;
    this.age = 0;
    this.st = freshStatuses();
    this.hitBy.clear();
    this.active = true;
    const tier = Math.floor((level - 1) / 5) % ENEMY_TIER_COLORS.length;
    const cycle = Math.floor((level - 1) / (5 * ENEMY_TIER_COLORS.length));
    const outline = cycle > 0 ? ENEMY_TIER_OUTLINES[tier] : 0x000000;
    const ow = Math.min(9, 3 + cycle * 2);
    this.img.setTexture(shapeTexture(scene, def.shape, ENEMY_TIER_COLORS[tier], def.radius, outline, ow));
    this.img.setVisible(true).setAlpha(1).setScale(1).setTint(0xffffff).setRotation(0);
    this.label.setText(def.behavior === 'boss' ? '' : `${level}`).setVisible(def.behavior !== 'boss');
    this.sync();
  }

  kill(): void {
    this.active = false;
    this.img.setVisible(false);
    this.label.setVisible(false);
  }

  sync(): void {
    this.img.setPosition(this.x, this.y);
    this.label.setPosition(this.x, this.y - this.radius - (this.showBar ? 12 : 4));
    if (this.flashT > 0) this.img.setTintFill(0xffffff);
    else if (this.st.hexT > 0) this.img.setTint(0xe1bee7);
    else if (this.st.slowT > 0) this.img.setTint(0xc9f1ff);
    else if (this.st.poisonT > 0) this.img.setTint(0xd6ffc8);
    else if (this.st.burnT > 0) this.img.setTint(0xffd2b8);
    else this.img.clearTint();
  }

  get speedMul(): number {
    return this.st.slowT > 0 ? 1 - this.st.slowPct : 1;
  }
}

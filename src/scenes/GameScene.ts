import Phaser from 'phaser';
import { Player } from '../entities/Player';
import { LevelView } from '../systems/LevelView';
import { KeyboardControls } from '../input/Keyboard';
import { input, updateInput } from '../input/InputState';
import { WORLD } from '../data/physics';
import { generateLevel } from '../core/levelgen';
import { Enemies } from '../systems/Enemies';
import { Effects } from '../systems/Effects';
import { Combat } from '../systems/Combat';
import { makeBossBrain } from '../systems/Boss';
import { computeBuild, weaponsOf, type Build } from '../core/build';
import { newCharacter, respawnLevel, type Character } from '../core/character';
import { autosave, session, startSession } from '../core/session';
import { xpFalloff, xpToNext } from '../data/balance';
import type { Enemy } from '../entities/Enemy';
import type { LevelData } from '../core/level';
import { Autoplay } from '../systems/Autoplay';
import { controlsBand } from '../ui/layout';
import { KITS, unlockedKits } from '../data/kits';

/** Values the HUD reads each frame. */
export interface HudState {
  worldLevel: number;
  playerLevel: number;
  hp: number;
  maxHp: number;
  mp: number;
  maxMp: number;
  xp: number;
  xpNext: number;
  specialCooldown: number; // 0..1
  specialAffordable: boolean;
  boss: { hp: number; maxHp: number; name: string } | null;
  banner: string;
  bannerT: number;
}

/** Numbers the dev panel shows. */
export interface DevStats {
  levelEnterTime: number;
  lastClearTime: number | null;
  killsTimes: number[];
}

export class GameScene extends Phaser.Scene {
  player!: Player;
  levelView!: LevelView;
  enemies!: Enemies;
  fx!: Effects;
  combat!: Combat;
  character!: Character;
  build!: Build;
  worldLevel = 1;
  level!: LevelData;
  hud: HudState = {
    worldLevel: 1, playerLevel: 1, hp: 1, maxHp: 1, mp: 0, maxMp: 1, xp: 0, xpNext: 20,
    specialCooldown: 0, specialAffordable: true, boss: null, banner: '', bannerT: 0,
  };
  dev: DevStats = { levelEnterTime: 0, lastClearTime: null, killsTimes: [] };
  private keyboard!: KeyboardControls;
  readonly bot = new Autoplay();
  private collider?: Phaser.Physics.Arcade.Collider;
  private boss: Enemy | null = null;
  private clockT = 0;
  private cleared = false;
  private deadT = 0;
  private saveT = 0;
  private onHide = () => {
    if (document.visibilityState === 'hidden') autosave();
  };

  constructor() {
    super('Game');
  }

  create(): void {
    if (!session.character) startSession(0, newCharacter('Hero', 'hexagon', 0x4fc3f7));
    this.character = session.character!;
    this.keyboard = new KeyboardControls(this);
    this.fx = new Effects(this);
    this.player = new Player(this, 120, WORLD.groundY - 40, { shape: this.character.shape, color: this.character.color, eyes: this.character.eyes, hat: this.character.hat, trim: this.character.trim, accent: this.character.accent });
    this.enemies = new Enemies(this);
    this.enemies.bossHooks = makeBossBrain(this.enemies);
    this.combat = new Combat(this, this.player, this.enemies, this.fx, {
      onKill: (e) => this.onKill(e),
      onPlayerDeath: () => this.onDeath(),
      onSwap: () => this.swapWeapon(),
    });
    this.player.onJump = () => this.combat.onJump();
    this.player.onPound = (x, y) => this.combat.onPound(x, y);
    this.player.trailFx = (x, y) => this.fx.status('ice', x, y, 1);
    this.player.ringFx = (x, y) => this.fx.burst(x, y, 0xffffff, 6, 0.6);
    this.refreshBuild(true);
    this.enterLevel(this.character.currentLevel, 'left');
    this.scene.launch('UI');
    this.events.on('resume', () => {
      this.scene.get('UI').events.emit('controls', true);
      this.refreshBuild(false);
    });
    document.addEventListener('visibilitychange', this.onHide);
    window.addEventListener('pagehide', autosave);
    this.scale.on('resize', this.layoutCamera, this);
    this.events.once('shutdown', () => {
      this.scale.off('resize', this.layoutCamera, this);
      document.removeEventListener('visibilitychange', this.onHide);
      window.removeEventListener('pagehide', autosave);
      autosave();
      // The physics world and its objects die with the scene: drop stale references so a
      // restarted Game scene doesn't try to destroy them again on the next zone change.
      this.collider = undefined;
      this.levelView = undefined as unknown as typeof this.levelView;
    });
    if (this.character.pendingLevelUps > 0) this.time.delayedCall(300, () => this.openLevelUp());
    this.bot.on = new URLSearchParams(location.search).has('bot');
  }

  /** Recompute stats and attacks from the character (after level-up or upgrade pick). */
  refreshBuild(refill: boolean): void {
    this.build = computeBuild(this.character);
    this.combat.setBuild(this.build, refill);
  }

  /** Build level n and place the player at the given edge (or the ground centre on respawn/teleport). */
  enterLevel(n: number, from: 'left' | 'right' | 'center'): void {
    this.worldLevel = n;
    const c = this.character;
    c.currentLevel = n;
    c.furthestLevel = Math.max(c.furthestLevel, n);
    const level = generateLevel(n);
    this.level = level;
    this.collider?.destroy();
    this.levelView?.destroy();
    this.combat.clearLevel();
    this.fx.clear();
    this.levelView = new LevelView(this, level);
    this.collider = this.levelView.addPlayerCollider(this, this.player);
    this.combat.levelWidth = level.width;

    // Boss levels: the boss lives until killed once; then the level is a safe checkpoint.
    const bossDone = c.checkpoints.includes(n);
    this.enemies.spawnsDisabled = level.isBoss;
    this.enemies.setLevel(level);
    this.boss = null;
    if (level.isBoss && !bossDone) {
      this.boss = this.enemies.spawnBoss(level.width * 0.7);
      this.banner(`${this.boss.def.name.toUpperCase()} - ZONE ${n}`);
    } else if (level.isBoss) {
      this.banner('SAFE ZONE - CHECKPOINT');
    }

    const p = this.player;
    const x = from === 'right' ? level.width - 40 : from === 'left' ? 40 : 160;
    p.sprite.setPosition(x, WORLD.groundY - p.body.halfHeight - 4);
    p.body.reset(p.sprite.x, p.sprite.y);
    p.climbing = false;
    p.facing = from === 'right' ? -1 : 1;

    const cam = this.cameras.main;
    this.layoutCamera();
    cam.startFollow(p.sprite, true, 0.15, 0.15);
    cam.centerOn(p.sprite.x, WORLD.height / 2);
    cam.fadeIn(180, 0, 0, 0);
    this.dev.levelEnterTime = this.clockT;
    this.cleared = false;
    autosave();
  }

  /**
   * Fit the camera to the play area: in portrait the touch controls get their own band at the
   * bottom, and the view zooms so the whole level height fits with some sky above.
   * The camera can scroll over the aprons, so the player stays near the middle all the way to the gates.
   */
  layoutCamera(): void {
    const level = this.levelView?.level;
    if (!level) return;
    const cam = this.cameras.main;
    const { width, height } = this.scale;
    const band = controlsBand(this);
    const viewH = height - band;
    cam.setViewport(0, 0, width, viewH);
    const zoom = Phaser.Math.Clamp(viewH / (WORLD.height + (band ? 180 : 0)), 0.8, 2);
    cam.setZoom(zoom);
    const visH = viewH / zoom;
    const top = Math.min(0, WORLD.height - visH);
    cam.setBounds(-WORLD.apron, top, level.width + WORLD.apron * 2, WORLD.height - top);
  }

  banner(text: string): void {
    this.hud.banner = text;
    this.hud.bannerT = 2.5;
  }

  update(_t: number, deltaMs: number): void {
    const dt = Math.min(deltaMs / 1000, 1 / 20);
    this.clockT += dt;
    this.character.playSeconds += dt;
    this.keyboard.update();
    this.bot.update(this, dt);
    updateInput();
    if (input.pausePressed && this.deadT <= 0) {
      this.openPause();
      return;
    }
    if (this.deadT > 0) {
      this.deadT -= dt;
      if (this.deadT <= 0) this.respawn();
    }
    this.levelView.updatePlayerContacts(this.player);
    this.player.update(dt);
    this.combat.update(dt);
    const p = this.player;
    this.enemies.update(dt, { x: p.x, y: p.y, halfW: p.body.halfWidth, halfH: p.body.halfHeight });
    this.fx.update(dt);
    this.checkEdges();
    this.trackClear();

    const b = this.build.stats;
    const h = this.hud;
    h.worldLevel = this.worldLevel;
    h.playerLevel = this.character.level;
    h.hp = this.combat.hp;
    h.maxHp = b.maxHp;
    h.mp = this.combat.mp;
    h.maxMp = b.maxMana;
    h.xp = this.character.xp;
    h.xpNext = xpToNext(this.character.level);
    h.specialCooldown = this.combat.specialCooldownFrac;
    h.specialAffordable = this.combat.canAffordSpecial;
    h.boss = this.boss && this.boss.active ? { hp: this.boss.hp, maxHp: this.boss.maxHp, name: `${this.boss.def.name}  Lv ${this.boss.level}` } : null;
    h.bannerT = Math.max(0, h.bannerT - dt);

    this.saveT += dt;
    if (this.saveT > 20) {
      this.saveT = 0;
      autosave();
    }
  }

  private trackClear(): void {
    if (this.cleared || this.level.spawns.length === 0) return;
    if (this.enemies.aliveCount === 0) {
      this.cleared = true;
      const t = this.clockT - this.dev.levelEnterTime;
      this.dev.lastClearTime = t;
      console.log(`[clear] zone ${this.worldLevel} (${this.level.spawns.length} spawns, ${Math.round(this.level.width)}px) cleared in ${t.toFixed(1)}s at player Lv ${this.character.level}`);
    }
  }

  private onKill(e: Enemy): void {
    const c = this.character;
    this.combat.onKillFocus();
    this.dev.killsTimes.push(this.clockT);
    if (this.dev.killsTimes.length > 400) this.dev.killsTimes.splice(0, 100);
    const gained = e.xp * xpFalloff(e.level, c.level);
    this.gainXp(gained);
    if (e === this.boss) {
      this.boss = null;
      if (!c.checkpoints.includes(this.worldLevel)) c.checkpoints.push(this.worldLevel);
      c.checkpoints.sort((a, z) => a - z);
      this.banner(`CHECKPOINT UNLOCKED: ZONE ${this.worldLevel}`);
      this.fx.sfx('boss-kill');
      autosave();
    }
  }

  gainXp(amount: number): void {
    const c = this.character;
    c.xp += amount;
    const levelBefore = c.level;
    let leveled = false;
    while (c.xp >= xpToNext(c.level)) {
      c.xp -= xpToNext(c.level);
      c.level++;
      c.pendingLevelUps++;
      leveled = true;
    }
    if (leveled) {
      const before = unlockedKits(c.classId, levelBefore).length;
      const now = unlockedKits(c.classId, c.level);
      if (now.length > before) this.banner(`NEW WEAPON: ${KITS[now[now.length - 1]].name.toUpperCase()}! (Special swaps)`);
      this.refreshBuild(false);
      this.combat.hp = this.build.stats.maxHp;
      this.combat.mp = this.build.stats.maxMana;
      this.fx.text(this.player.x, this.player.y - 70, 'LEVEL UP!', '#ffd54f', 30);
      this.fx.sfx('levelup');
      autosave();
      this.time.delayedCall(250, () => this.openLevelUp());
    }
  }

  /** Warrior special: switch to the next unlocked weapon. */
  swapWeapon(): void {
    const c = this.character;
    const list = weaponsOf(c);
    if (list.length < 2) return;
    const cur = this.build.kitId;
    c.activeKit = list[(list.indexOf(cur) + 1) % list.length];
    this.refreshBuild(false);
    this.fx.text(this.player.x, this.player.y - 60, KITS[c.activeKit].name, '#ffffff', 22);
  }

  openLevelUp(): void {
    if (this.character.pendingLevelUps <= 0 || this.scene.isActive('LevelUp') || this.deadT > 0) return;
    if (!this.scene.isPaused()) {
      this.scene.get('UI').events.emit('controls', false);
      this.scene.pause();
    }
    this.scene.launch('LevelUp');
  }

  private onDeath(): void {
    this.deadT = 1.6;
    this.player.frozen = true;
    this.player.sprite.setAlpha(0.3);
    this.banner('YOU FELL - no penalty');
    this.fx.sfx('death');
  }

  private respawn(): void {
    const target = respawnLevel(this.character);
    this.combat.dead = false;
    this.player.frozen = false;
    this.player.invulnTimer = 1.5;
    this.player.sprite.setAlpha(1);
    this.refreshBuild(true);
    this.enterLevel(target, target === 1 ? 'left' : 'center');
  }

  teleport(level: number): void {
    this.refreshBuild(false);
    this.enterLevel(level, 'center');
  }

  /** Walk off the right edge for the next level, off the left edge to go back. */
  private checkEdges(): void {
    const p = this.player.sprite;
    const w = this.level.width;
    const gate = WORLD.gateOffset;
    if (p.x > w + gate) {
      this.enterLevel(this.worldLevel + 1, 'left');
    } else if (p.x < -gate) {
      if (this.worldLevel > 1) this.enterLevel(this.worldLevel - 1, 'right');
      else p.x = -gate;
    }
    if (p.y > WORLD.height + 100) {
      // Safety net (should never happen: the ground spans every level).
      this.player.body.reset(Phaser.Math.Clamp(p.x, 40, w - 40), WORLD.groundY - 60);
    }
  }

  openPause(): void {
    autosave();
    this.scene.get('UI').events.emit('controls', false);
    this.scene.pause();
    this.scene.launch('Pause');
  }
}

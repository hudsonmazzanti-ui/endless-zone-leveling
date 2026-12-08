import type { GameScene } from '../scenes/GameScene';
import { keyInput } from '../input/InputState';

/**
 * A crude bot for balance testing (dev panel "Bot" or ?bot in the URL). It walks toward the
 * nearest enemy, jumps up through platforms, drops down through them, and attacks in range.
 * Its clear times are an upper bound on what a decent human gets.
 */
export class Autoplay {
  on = false;
  private jumpHold = 0;
  private dropT = 0;

  update(g: GameScene, dt: number): void {
    if (!this.on) return;
    const p = g.player;
    let best = null as null | { x: number; y: number };
    let bd = Infinity;
    for (const e of g.enemies.list) {
      if (!e.active) continue;
      const d = Math.abs(e.x - p.x) + Math.abs(e.y - p.y) * 2.5;
      if (d < bd) { bd = d; best = e; }
    }
    keyInput.attack = false;
    keyInput.special = false;
    keyInput.jump = false;
    keyInput.moveY = 0;
    if (!best) {
      keyInput.moveX = 1; // walk on to the next zone
      return;
    }
    const dx = best.x - p.x;
    const dy = best.y - p.y;
    keyInput.moveX = Math.abs(dx) > 50 ? Math.sign(dx) : 0;
    if (Math.abs(dx) < 140 && Math.abs(dy) < 90) {
      keyInput.attack = true;
      if (Math.abs(dx) < 30) keyInput.moveX = -Math.sign(dx) || 1; // keep a little distance to face it
      else keyInput.moveX = Math.sign(dx) * 0.3;
    }
    const onFloor = p.body.blocked.down || p.body.touching.down;
    this.jumpHold = Math.max(0, this.jumpHold - dt);
    this.dropT = Math.max(0, this.dropT - dt);
    if (dy < -70 && Math.abs(dx) < 260 && onFloor) this.jumpHold = 0.35;
    if (this.jumpHold > 0) keyInput.jump = true;
    if (dy > 70 && onFloor && p.standingOnOneWay && this.dropT <= 0) {
      keyInput.moveY = 1;
      keyInput.jump = true;
      this.dropT = 0.4;
    }
    let near = 0;
    for (const e of g.enemies.list) if (e.active && Math.hypot(e.x - p.x, e.y - p.y) < 170) near++;
    if (near >= 2 && g.combat.canAffordSpecial) keyInput.special = Math.random() < 0.5;
  }
}

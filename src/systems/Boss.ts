import type { Enemy } from '../entities/Enemy';
import type { Enemies, PlayerTarget } from './Enemies';

type Move = 'charge' | 'ring' | 'leap' | 'volley' | 'summon' | 'spray';

/** Each boss cycles through its own moves between short chases. */
const MOVES: Record<string, Move[]> = {
  boss: ['charge', 'ring'],
  boss_wyrm: ['leap', 'volley', 'leap', 'ring'],
  boss_queen: ['summon', 'spray', 'spray'],
};

/**
 * Boss behavior: drift toward the player, then perform the next move in the boss's cycle.
 * Guardian charges and fires rings; Thunder Wyrm leaps and slams and fires aimed volleys;
 * Hive Queen summons minions and sprays fans of shots.
 */
export function makeBossBrain(enemies: Enemies) {
  let step = 0;
  let current: Enemy | null = null;
  let leapFrom = 0;
  let leapTo = 0;
  let volleys = 0;
  return {
    update(e: Enemy, dt: number, t: PlayerTarget): void {
      if (current !== e) {
        current = e;
        step = 0;
      }
      const d = e.def;
      const moves = MOVES[d.id] ?? MOVES.boss;
      e.stateT -= dt;
      const dx = t.x - e.x;
      const shot = (tx: number, ty: number, speed = d.projectileSpeed ?? 260, mul = 0.6, r = 11) =>
        enemies.fireShot(e.x, e.y, tx, ty, speed, e.damage * mul, r);
      switch (e.state) {
        case 'patrol': {
          e.x += Math.sign(dx) * d.speed * e.speedMul * dt;
          if (e.stateT <= 0) {
            const m = moves[step % moves.length];
            step++;
            e.dir = dx > 0 ? 1 : -1;
            e.state = m === 'charge' ? 'windup' : m;
            e.stateT = m === 'charge' ? 0.7 : m === 'leap' ? 0.5 : 0.4;
            if (m === 'leap') {
              leapFrom = e.x;
              leapTo = Math.max(e.minX + e.radius, Math.min(e.maxX - e.radius, t.x));
            }
            if (m === 'volley') volleys = 3;
          }
          break;
        }
        case 'windup':
          e.img.setScale(1 + 0.08 * Math.sin(e.age * 30));
          if (e.stateT <= 0) {
            e.state = 'dash';
            e.stateT = 1.1;
            e.img.setScale(1);
          }
          break;
        case 'dash':
          e.x += e.dir * (d.dashSpeed ?? 520) * e.speedMul * dt;
          e.img.rotation += e.dir * dt * 8;
          if (e.stateT <= 0 || e.x <= e.minX || e.x >= e.maxX) this.rest(e, 2.2);
          break;
        case 'ring':
          if (e.stateT <= 0) {
            const n = 14;
            const off = Math.random() * Math.PI;
            for (let i = 0; i < n; i++) {
              const a = off + (i * Math.PI * 2) / n;
              shot(e.x + Math.cos(a) * 100, e.y + Math.sin(a) * 100);
            }
            this.rest(e, 2.4);
          }
          break;
        case 'leap': {
          // 0.5 s crouch, then a 0.9 s arc onto the player's spot, then a slam.
          if (e.stateT > 0) {
            e.img.setScale(1.1, 0.85);
            break;
          }
          const k = Math.min(1, -e.stateT / 0.9);
          e.img.setScale(1);
          e.x = leapFrom + (leapTo - leapFrom) * k;
          e.y = e.homeY - Math.sin(k * Math.PI) * 280;
          if (k >= 1) {
            e.y = e.homeY;
            // Slam: shots skim the ground both ways plus a burst upward.
            for (const dir of [-1, 1]) for (let i = 0; i < 3; i++) shot(e.x + dir * 100, e.y + 10, 300 + i * 90, 0.7, 12);
            for (let i = 0; i < 5; i++) {
              const a = -Math.PI / 2 + (i - 2) * 0.35;
              shot(e.x + Math.cos(a) * 100, e.y + Math.sin(a) * 100, 280, 0.5, 10);
            }
            this.rest(e, 1.8);
          }
          break;
        }
        case 'volley':
          if (e.stateT <= 0) {
            for (let i = -2; i <= 2; i++) shot(t.x + i * 60, t.y - 10, (d.projectileSpeed ?? 300) + 40, 0.5, 10);
            volleys--;
            if (volleys > 0) e.stateT = 0.45;
            else this.rest(e, 2);
          }
          break;
        case 'summon':
          e.img.setScale(1 + 0.1 * Math.sin(e.age * 20));
          if (e.stateT <= 0) {
            e.img.setScale(1);
            const kinds = e.level >= 9 ? ['walker', 'charger', 'flyer'] : ['walker', 'charger'];
            for (let i = 0; i < 3; i++) enemies.spawnMinion(kinds[i % kinds.length], e.x + (i - 1) * 90);
            this.rest(e, 2.6);
          }
          break;
        case 'spray':
          if (e.stateT <= 0) {
            const base = Math.atan2(t.y - e.y, t.x - e.x);
            for (let i = -3; i <= 3; i++) {
              const a = base + i * 0.18;
              shot(e.x + Math.cos(a) * 100, e.y + Math.sin(a) * 100, d.projectileSpeed ?? 250, 0.55, 10);
            }
            this.rest(e, 1.6);
          }
          break;
        default:
          this.rest(e, 1.5);
      }
    },
    rest(e: Enemy, s: number): void {
      e.state = 'patrol';
      e.stateT = s;
      e.img.setRotation(0);
      e.img.setScale(1);
    },
  };
}

import type { Enemy } from '../entities/Enemy';
import type { Enemies, PlayerTarget } from './Enemies';

/**
 * Boss behavior: drifts toward the player, then alternates a charge across the arena and a
 * ring of projectiles. Tuned by the boss entry in data/enemies.ts.
 */
export function makeBossBrain(enemies: Enemies) {
  let next: 'charge' | 'ring' = 'charge';
  return {
    update(e: Enemy, dt: number, t: PlayerTarget): void {
      const d = e.def;
      e.stateT -= dt;
      const dx = t.x - e.x;
      switch (e.state) {
        case 'patrol':
          e.x += Math.sign(dx) * d.speed * e.speedMul * dt;
          if (e.stateT <= 0) {
            e.state = next === 'charge' ? 'windup' : 'ring';
            e.stateT = next === 'charge' ? 0.7 : 0.4;
            e.dir = dx > 0 ? 1 : -1;
            next = next === 'charge' ? 'ring' : 'charge';
          }
          break;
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
          if (e.stateT <= 0 || e.x <= e.minX || e.x >= e.maxX) {
            e.state = 'patrol';
            e.stateT = 2.2;
            e.img.setRotation(0);
          }
          break;
        case 'ring':
          if (e.stateT <= 0) {
            const n = 14;
            const off = Math.random() * Math.PI;
            for (let i = 0; i < n; i++) {
              const a = off + (i * Math.PI * 2) / n;
              enemies.fireShot(e.x, e.y, e.x + Math.cos(a) * 100, e.y + Math.sin(a) * 100, d.projectileSpeed ?? 240, e.damage * 0.6, 11);
            }
            e.state = 'patrol';
            e.stateT = 2.4;
          }
          break;
        default:
          e.state = 'patrol';
          e.stateT = 1.5;
      }
    },
  };
}

import Phaser from 'phaser';

export type ShapeId = 'circle' | 'square' | 'triangle' | 'hexagon' | 'diamond' | 'star';
export const SHAPES: ShapeId[] = ['circle', 'square', 'triangle', 'hexagon', 'diamond', 'star'];

/** Polygon points for a shape centred on (0,0) fitting a circle of radius r. Circle returns null. */
export function shapePoints(shape: ShapeId, r: number): Phaser.Math.Vector2[] | null {
  const V = (x: number, y: number) => new Phaser.Math.Vector2(x, y);
  const poly = (n: number, rot: number, rad = r) =>
    Array.from({ length: n }, (_, i) => V(Math.cos(rot + (i * Math.PI * 2) / n) * rad, Math.sin(rot + (i * Math.PI * 2) / n) * rad));
  switch (shape) {
    case 'circle':
      return null;
    case 'square':
      return [V(-r * 0.85, -r * 0.85), V(r * 0.85, -r * 0.85), V(r * 0.85, r * 0.85), V(-r * 0.85, r * 0.85)];
    case 'triangle':
      return [V(0, -r), V(r * 0.95, r * 0.8), V(-r * 0.95, r * 0.8)];
    case 'hexagon':
      return poly(6, Math.PI / 6);
    case 'diamond':
      return [V(0, -r), V(r * 0.75, 0), V(0, r), V(-r * 0.75, 0)];
    case 'star': {
      const pts: Phaser.Math.Vector2[] = [];
      for (let i = 0; i < 10; i++) {
        const rad = i % 2 === 0 ? r : r * 0.48;
        const a = -Math.PI / 2 + (i * Math.PI) / 5;
        pts.push(V(Math.cos(a) * rad, Math.sin(a) * rad));
      }
      return pts;
    }
  }
}

export function drawShape(
  g: Phaser.GameObjects.Graphics,
  shape: ShapeId,
  x: number,
  y: number,
  r: number,
  fill: number,
  outline = 0x000000,
  outlineWidth = 3,
  alpha = 1,
): void {
  g.fillStyle(fill, alpha);
  g.lineStyle(outlineWidth, outline, alpha);
  const pts = shapePoints(shape, r);
  if (!pts) {
    g.fillCircle(x, y, r);
    if (outlineWidth > 0) g.strokeCircle(x, y, r);
    return;
  }
  const moved = pts.map((p) => ({ x: p.x + x, y: p.y + y }));
  g.fillPoints(moved, true);
  if (outlineWidth > 0) g.strokePoints(moved, true, true);
}

/** Bakes a shape into a texture once (cheap to draw thousands of times as sprites). */
export function shapeTexture(
  scene: Phaser.Scene,
  shape: ShapeId,
  color: number,
  r: number,
  outline = 0x000000,
  outlineWidth = 3,
): string {
  const key = `shape_${shape}_${color.toString(16)}_${r}_${outline.toString(16)}_${outlineWidth}`;
  if (scene.textures.exists(key)) return key;
  const pad = outlineWidth + 2;
  const size = Math.ceil(r * 2 + pad * 2);
  const g = scene.make.graphics({ x: 0, y: 0 }, false);
  drawShape(g, shape, size / 2, size / 2, r, color, outline, outlineWidth);
  g.generateTexture(key, size, size);
  g.destroy();
  return key;
}

/** A simple sword texture pointing right, hilt at the left edge. */
export function swordTexture(scene: Phaser.Scene, len = 46, bladeColor = 0xe6ecff): string {
  const key = `sword_${len}_${bladeColor.toString(16)}`;
  if (scene.textures.exists(key)) return key;
  const h = 16;
  const g = scene.make.graphics({ x: 0, y: 0 }, false);
  g.fillStyle(0x6d4c41).fillRect(0, h / 2 - 3, 10, 6); // grip
  g.fillStyle(0xffc846).fillRect(9, 1, 5, h - 2); // guard
  g.fillStyle(bladeColor).fillTriangle(14, h / 2 - 4, 14, h / 2 + 4, len, h / 2);
  g.fillRect(14, h / 2 - 4, len - 24, 8);
  g.lineStyle(1.5, 0x000000, 0.6).strokeRect(14, h / 2 - 4, len - 24, 8);
  g.generateTexture(key, len, h);
  g.destroy();
  return key;
}

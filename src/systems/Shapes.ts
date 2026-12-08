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

function shade(c: number, f: number): number {
  const r = (c >> 16) & 255, g = (c >> 8) & 255, b = c & 255;
  const m = (v: number) => Math.max(0, Math.min(255, Math.round(f >= 0 ? v + (255 - v) * f : v * (1 + f))));
  return (m(r) << 16) | (m(g) << 8) | m(b);
}
export { shade };

function fillShape(g: Phaser.GameObjects.Graphics, shape: ShapeId, x: number, y: number, r: number): void {
  const pts = shapePoints(shape, r);
  if (!pts) g.fillCircle(x, y, r);
  else g.fillPoints(pts.map((p) => ({ x: p.x + x, y: p.y + y })), true);
}

/** Flat shape (used for UI previews / tiny particles). */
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

/** Shaded shape with depth: soft drop shadow, darker lower body, lit core and a specular glint. */
export function drawShapeDepth(
  g: Phaser.GameObjects.Graphics,
  shape: ShapeId,
  x: number,
  y: number,
  r: number,
  fill: number,
  outline = 0x000000,
  outlineWidth = 3,
): void {
  // drop shadow
  g.fillStyle(0x000000, 0.28);
  fillShape(g, shape, x + r * 0.08, y + r * 0.12, r);
  // dark base (the "bottom/side" of the solid)
  g.fillStyle(shade(fill, -0.45), 1);
  fillShape(g, shape, x, y, r);
  // main body, shifted up-left so the dark rim shows bottom-right
  g.fillStyle(fill, 1);
  fillShape(g, shape, x - r * 0.04, y - r * 0.06, r * 0.9);
  // lit core
  g.fillStyle(shade(fill, 0.22), 1);
  fillShape(g, shape, x - r * 0.12, y - r * 0.16, r * 0.58);
  g.fillStyle(shade(fill, 0.4), 0.9);
  fillShape(g, shape, x - r * 0.18, y - r * 0.22, r * 0.32);
  // specular glint
  g.fillStyle(0xffffff, 0.75);
  g.fillEllipse(x - r * 0.32, y - r * 0.38, r * 0.26, r * 0.16);
  // outline
  if (outlineWidth > 0) {
    g.lineStyle(outlineWidth, outline, 1);
    const pts = shapePoints(shape, r);
    if (!pts) g.strokeCircle(x, y, r);
    else g.strokePoints(pts.map((p) => ({ x: p.x + x, y: p.y + y })), true, true);
  }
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
  const key = `shapeD_${shape}_${color.toString(16)}_${r}_${outline.toString(16)}_${outlineWidth}`;
  if (scene.textures.exists(key)) return key;
  const pad = outlineWidth + 2 + Math.ceil(r * 0.14);
  const size = Math.ceil(r * 2 + pad * 2);
  const g = scene.make.graphics({ x: 0, y: 0 }, false);
  drawShapeDepth(g, shape, size / 2, size / 2, r, color, outline, outlineWidth);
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

/** Weapon textures, all pointing right with the grip at the left edge. */
export function weaponTexture(scene: Phaser.Scene, weapon: string, tint = 0xe6ecff): string {
  if (weapon === 'sword') return swordTexture(scene, 46, tint);
  const key = `weapon_${weapon}_${tint.toString(16)}`;
  if (scene.textures.exists(key)) return key;
  const g = scene.make.graphics({ x: 0, y: 0 }, false);
  const wood = 0x8d6e63;
  const ink = 0x000000;
  let w = 46;
  let h = 16;
  switch (weapon) {
    case 'spear': {
      w = 74; h = 14;
      g.fillStyle(wood).fillRect(0, 5, 58, 4);
      g.fillStyle(tint).fillTriangle(56, 0, 56, 14, 74, 7);
      g.lineStyle(1.5, ink, 0.6).strokeTriangle(56, 0, 56, 14, 74, 7);
      break;
    }
    case 'axe': {
      w = 50; h = 34;
      g.fillStyle(wood).fillRect(0, 15, 44, 5);
      g.fillStyle(tint);
      g.beginPath();
      g.moveTo(32, 6); g.lineTo(46, 0); g.lineTo(50, 17); g.lineTo(46, 34); g.lineTo(32, 28);
      g.closePath(); g.fillPath();
      g.lineStyle(1.5, ink, 0.6).strokePath();
      break;
    }
    case 'daggers': {
      w = 30; h = 12;
      g.fillStyle(0x6d4c41).fillRect(0, 4, 8, 4);
      g.fillStyle(0xffc846).fillRect(7, 1, 3, 10);
      g.fillStyle(tint).fillTriangle(10, 2, 10, 10, 30, 6);
      g.lineStyle(1, ink, 0.6).strokeTriangle(10, 2, 10, 10, 30, 6);
      break;
    }
    case 'hammer': {
      w = 52; h = 32;
      g.fillStyle(wood).fillRect(0, 13, 38, 6);
      g.fillStyle(tint).fillRoundedRect(34, 0, 18, 32, 3);
      g.lineStyle(2, ink, 0.6).strokeRoundedRect(34, 0, 18, 32, 3);
      break;
    }
    case 'staff': {
      w = 20; h = 78;
      g.fillStyle(0x6d4c41).fillRect(8, 16, 5, 62);
      g.fillStyle(0xb388ff, 1).fillCircle(10.5, 10, 9);
      g.fillStyle(0xffffff, 0.8).fillCircle(8, 7, 3);
      g.lineStyle(1.5, ink, 0.6).strokeCircle(10.5, 10, 9);
      break;
    }
    case 'fists': {
      w = 32; h = 28;
      g.fillStyle(0xd84315).fillRoundedRect(2, 2, 28, 24, 9);
      g.fillStyle(0xffccbc, 0.6).fillRect(22, 6, 5, 16);
      g.lineStyle(2.5, ink, 0.7).strokeRoundedRect(2, 2, 28, 24, 9);
      break;
    }
    case 'mace': {
      w = 50; h = 26;
      g.fillStyle(0x6d4c41).fillRect(0, 11, 34, 5);
      g.fillStyle(0xffd54f).fillCircle(40, 13, 10);
      g.fillStyle(0xfff59d).fillCircle(37, 10, 4);
      g.fillStyle(0xffb300);
      for (const [px, py] of [[40, 1], [40, 25], [50, 13], [30, 13]] as const) g.fillCircle(px, py, 3);
      g.lineStyle(1.5, ink, 0.6).strokeCircle(40, 13, 10);
      break;
    }
    case 'tome': {
      w = 30; h = 34;
      g.fillStyle(0x4a148c).fillRoundedRect(2, 2, 26, 30, 4);
      g.fillStyle(0xf3e5f5).fillRect(24, 5, 4, 24);
      g.fillStyle(0xea80fc).fillCircle(14, 17, 6);
      g.fillStyle(0x12005e).fillCircle(14, 17, 2.5);
      g.lineStyle(2, ink, 0.7).strokeRoundedRect(2, 2, 26, 30, 4);
      break;
    }
    case 'bow': {
      w = 26; h = 60;
      g.lineStyle(4, wood, 1);
      g.beginPath();
      g.arc(-6, 30, 30, -1.05, 1.05, false);
      g.strokePath();
      g.lineStyle(1.5, 0xeeeeee, 0.9).lineBetween(9, 4, 9, 56);
      break;
    }
  }
  g.generateTexture(key, w, h);
  g.destroy();
  return key;
}

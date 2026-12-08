import Phaser from 'phaser';
import { shade, shapeTexture, type ShapeId } from './Shapes';

/** Character customization drawn on top of the body shape. All optional on old saves. */
export const EYES = ['dots', 'big', 'angry', 'sleepy', 'cyclops', 'visor', 'shades', 'none'] as const;
export const HATS = ['none', 'crown', 'wizard', 'helm', 'hood', 'bandana', 'tophat', 'halo', 'horns', 'ears', 'sprout', 'mohawk'] as const;
export const TRIMS = [0x0b0b1a, 0xffffff, 0xffd54f, 0xff5252, 0x40c4ff, 0x69f0ae, 0xe040fb, 0x8d6e63];
export const ACCENTS = [0xffd54f, 0xe53935, 0x1e88e5, 0x43a047, 0x8e24aa, 0xfafafa, 0x263238, 0xff7043];
export type EyeId = (typeof EYES)[number];
export type HatId = (typeof HATS)[number];

export const EYE_NAMES: Record<EyeId, string> = { dots: 'Dots', big: 'Big', angry: 'Angry', sleepy: 'Sleepy', cyclops: 'Cyclops', visor: 'Visor', shades: 'Shades', none: 'None' };
export const HAT_NAMES: Record<HatId, string> = {
  none: 'None', crown: 'Crown', wizard: 'Wizard hat', helm: 'Knight helm', hood: 'Hood', bandana: 'Bandana', tophat: 'Top hat', halo: 'Halo', horns: 'Horns', ears: 'Cat ears', sprout: 'Sprout', mohawk: 'Mohawk',
};

export interface Cosmetic {
  eyes?: string;
  hat?: string;
  accent?: number;
}

/**
 * Draws eyes and headgear for a body of radius r centred at (x, y), looking toward `facing`.
 * Coordinates are in the graphics' space; call g.clear() yourself when redrawing.
 */
export function drawCosmetics(g: Phaser.GameObjects.Graphics, look: Cosmetic, x: number, y: number, r: number, facing: 1 | -1 = 1, blink = false): void {
  const accent = look.accent ?? ACCENTS[0];
  const hat = (look.hat ?? 'none') as HatId;
  const eyes = (look.eyes ?? 'dots') as EyeId;
  const ex = x + facing * r * 0.18;
  const ey = y - r * 0.12;
  const ink = 0x0b0b1a;
  const sep = r * 0.3;
  const top = y - r * 0.78;

  // Back layer of headgear (hood sits behind the face).
  if (hat === 'hood') {
    g.fillStyle(accent, 1).fillTriangle(x - facing * r * 0.2, y - r * 0.9, x - facing * r * 1.15, y - r * 0.35, x - facing * r * 0.75, y - r * 1.25);
    g.lineStyle(Math.max(5, r * 0.26), accent, 1);
    g.beginPath().arc(x, y + r * 0.02, r * 0.86, Math.PI * 1.02, Math.PI * 1.98, false).strokePath();
    g.lineStyle(2, ink, 0.8);
    g.beginPath().arc(x, y + r * 0.02, r * 0.99, Math.PI * 1.02, Math.PI * 1.98, false).strokePath();
  }

  // Eyes
  const eye = (cx: number, cy: number, s: number) => {
    if (blink) {
      g.lineStyle(Math.max(2, s * 0.5), ink, 1).lineBetween(cx - s, cy, cx + s, cy);
      return;
    }
    g.fillStyle(0xffffff, 1).fillCircle(cx, cy, s);
    g.fillStyle(ink, 1).fillCircle(cx + facing * s * 0.35, cy, s * 0.55);
    g.fillStyle(0xffffff, 0.9).fillCircle(cx + facing * s * 0.15, cy - s * 0.3, s * 0.2);
  };
  switch (eyes) {
    case 'dots':
      for (const sx of [-1, 1]) {
        const cx = ex + sx * sep * 0.8;
        if (blink) g.lineStyle(2.5, ink, 1).lineBetween(cx - 3, ey, cx + 3, ey);
        else {
          g.fillStyle(ink, 1).fillCircle(cx, ey, r * 0.1);
          g.fillStyle(0xffffff, 0.9).fillCircle(cx - r * 0.03, ey - r * 0.04, r * 0.035);
        }
      }
      break;
    case 'big':
      for (const sx of [-1, 1]) eye(ex + sx * sep, ey, r * 0.2);
      break;
    case 'angry':
      for (const sx of [-1, 1]) eye(ex + sx * sep, ey + r * 0.03, r * 0.17);
      g.lineStyle(Math.max(2.5, r * 0.09), ink, 1);
      for (const sx of [-1, 1]) g.lineBetween(ex + sx * sep * 1.6, ey - r * 0.3, ex + sx * sep * 0.25, ey - r * 0.16);
      break;
    case 'sleepy':
      for (const sx of [-1, 1]) {
        const cx = ex + sx * sep;
        g.fillStyle(0xffffff, 1).fillCircle(cx, ey, r * 0.17);
        g.fillStyle(ink, 1).fillCircle(cx + facing * r * 0.05, ey + r * 0.05, r * 0.09);
        g.fillStyle(shade(accent, -0.1), 1).fillRect(cx - r * 0.19, ey - r * 0.19, r * 0.38, r * 0.17);
        g.lineStyle(2, ink, 1).lineBetween(cx - r * 0.19, ey - r * 0.02, cx + r * 0.19, ey - r * 0.02);
      }
      break;
    case 'cyclops':
      eye(ex, ey, r * 0.3);
      break;
    case 'visor':
      g.fillStyle(0x111122, 1).fillRoundedRect(ex - r * 0.6, ey - r * 0.14, r * 1.2, r * 0.3, r * 0.12);
      g.fillStyle(blink ? 0x111122 : 0x40c4ff, 1).fillRect(ex - r * 0.45 + facing * r * 0.15, ey - r * 0.04, r * 0.6, r * 0.1);
      g.fillStyle(0xffffff, 0.5).fillRect(ex - r * 0.5, ey - r * 0.11, r * 0.3, r * 0.04);
      break;
    case 'shades':
      g.fillStyle(0x111111, 1);
      for (const sx of [-1, 1]) g.fillRoundedRect(ex + sx * sep - r * 0.2, ey - r * 0.13, r * 0.4, r * 0.26, r * 0.08);
      g.lineStyle(2.5, 0x111111, 1).lineBetween(ex - sep, ey - r * 0.05, ex + sep, ey - r * 0.05);
      g.fillStyle(0xffffff, 0.6).fillRect(ex - sep - r * 0.12, ey - r * 0.09, r * 0.1, r * 0.05);
      break;
    case 'none':
      break;
  }

  // Front headgear
  g.lineStyle(2, ink, 0.85);
  switch (hat) {
    case 'crown': {
      const w = r * 0.9;
      const pts = [
        { x: x - w / 2, y: top + r * 0.12 }, { x: x - w / 2, y: top - r * 0.3 }, { x: x - w / 4, y: top - r * 0.1 }, { x: x, y: top - r * 0.42 },
        { x: x + w / 4, y: top - r * 0.1 }, { x: x + w / 2, y: top - r * 0.3 }, { x: x + w / 2, y: top + r * 0.12 },
      ];
      g.fillStyle(0xffc107, 1).fillPoints(pts, true).strokePoints(pts, true);
      g.fillStyle(accent === 0xffd54f ? 0xe53935 : accent, 1).fillCircle(x, top - r * 0.02, r * 0.08);
      g.fillStyle(0xfff59d, 0.8).fillRect(x - w / 2 + 2, top + r * 0.02, w - 4, r * 0.05);
      break;
    }
    case 'wizard': {
      g.fillStyle(shade(accent, -0.2), 1).fillEllipse(x, top + r * 0.12, r * 1.6, r * 0.32);
      g.strokeEllipse(x, top + r * 0.12, r * 1.6, r * 0.32);
      const pts = [{ x: x - r * 0.55, y: top + r * 0.1 }, { x: x + r * 0.55, y: top + r * 0.1 }, { x: x - facing * r * 0.45, y: top - r * 1.05 }];
      g.fillStyle(accent, 1).fillPoints(pts, true).strokePoints(pts, true);
      g.fillStyle(0xfff59d, 1).fillCircle(x - facing * r * 0.05, top - r * 0.3, r * 0.09);
      break;
    }
    case 'helm': {
      g.fillStyle(0xb0bec5, 1).slice(x, top + r * 0.35, r * 0.82, Math.PI, 0, false).fillPath();
      g.beginPath().arc(x, top + r * 0.35, r * 0.82, Math.PI, 0, false).strokePath();
      g.fillStyle(0xeceff1, 0.8).fillEllipse(x - r * 0.3, top + r * 0.02, r * 0.3, r * 0.14);
      g.fillStyle(accent, 1).fillRect(x - r * 0.07, top - r * 0.75, r * 0.14, r * 0.5);
      g.fillTriangle(x, top - r * 0.75, x - facing * r * 0.55, top - r * 0.55, x, top - r * 0.45);
      break;
    }
    case 'bandana': {
      g.fillStyle(accent, 1).fillRect(x - r * 0.82, top + r * 0.12, r * 1.64, r * 0.24);
      g.strokeRect(x - r * 0.82, top + r * 0.12, r * 1.64, r * 0.24);
      const kx = x - facing * r * 0.85;
      g.fillTriangle(kx, top + r * 0.2, kx - facing * r * 0.45, top + r * 0.05, kx - facing * r * 0.4, top + r * 0.45);
      break;
    }
    case 'tophat': {
      g.fillStyle(0x212121, 1).fillRect(x - r * 0.75, top + r * 0.05, r * 1.5, r * 0.16).strokeRect(x - r * 0.75, top + r * 0.05, r * 1.5, r * 0.16);
      g.fillRect(x - r * 0.45, top - r * 0.75, r * 0.9, r * 0.82).strokeRect(x - r * 0.45, top - r * 0.75, r * 0.9, r * 0.82);
      g.fillStyle(accent, 1).fillRect(x - r * 0.45, top - r * 0.12, r * 0.9, r * 0.14);
      break;
    }
    case 'halo':
      g.lineStyle(Math.max(3, r * 0.12), 0xffe082, 1).strokeEllipse(x, top - r * 0.35, r * 1.1, r * 0.3);
      g.lineStyle(2, 0xffffff, 0.7).strokeEllipse(x, top - r * 0.37, r * 1.0, r * 0.24);
      break;
    case 'horns':
      g.fillStyle(0xf5f0e1, 1);
      for (const side of [-1, 1]) {
        const bx = x + side * r * 0.45;
        const by = top + r * 0.1;
        const pts = [{ x: bx - side * 6, y: by + 4 }, { x: bx + side * 8, y: by + 2 }, { x: bx + side * r * 0.55, y: by - r * 0.55 }];
        g.fillPoints(pts, true).strokePoints(pts, true);
      }
      break;
    case 'ears':
      for (const side of [-1, 1]) {
        const bx = x + side * r * 0.5;
        const pts = [{ x: bx - r * 0.28, y: top + r * 0.2 }, { x: bx + r * 0.28, y: top + r * 0.2 }, { x: bx + side * r * 0.12, y: top - r * 0.45 }];
        g.fillStyle(accent, 1).fillPoints(pts, true).strokePoints(pts, true);
        g.fillStyle(0xf8bbd0, 1).fillTriangle(bx - r * 0.12, top + r * 0.12, bx + r * 0.12, top + r * 0.12, bx + side * r * 0.08, top - r * 0.2);
      }
      break;
    case 'sprout':
      g.lineStyle(3, 0x2e7d32, 1).lineBetween(x, top + r * 0.15, x, top - r * 0.3);
      g.fillStyle(0x66bb6a, 1).fillEllipse(x - r * 0.2, top - r * 0.35, r * 0.4, r * 0.2).fillEllipse(x + r * 0.2, top - r * 0.42, r * 0.4, r * 0.2);
      break;
    case 'mohawk':
      for (let i = -2; i <= 2; i++) {
        const bx = x + i * r * 0.16;
        const h = r * (0.55 - Math.abs(i) * 0.08);
        const pts = [{ x: bx - r * 0.1, y: top + r * 0.2 }, { x: bx + r * 0.1, y: top + r * 0.2 }, { x: bx - facing * r * 0.08, y: top - h }];
        g.fillStyle(i % 2 ? shade(accent, -0.2) : accent, 1).fillPoints(pts, true);
      }
      break;
    case 'hood':
    case 'none':
      break;
  }
}

/** Adds a hero portrait (shaded body + eyes/headgear) to a scene. Returns both objects. */
export function addHero(
  scene: Phaser.Scene,
  c: { shape: ShapeId; color: number; eyes?: string; hat?: string; trim?: number; accent?: number },
  x: number,
  y: number,
  r: number,
): [Phaser.GameObjects.Image, Phaser.GameObjects.Graphics] {
  const img = scene.add.image(x, y, shapeTexture(scene, c.shape, c.color, r, c.trim ?? 0x0b0b1a, 3));
  const g = scene.add.graphics();
  drawCosmetics(g, c, x, y, r, 1);
  return [img, g];
}

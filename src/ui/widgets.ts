import Phaser from 'phaser';

export const FONT = 'system-ui, -apple-system, Segoe UI, Roboto, sans-serif';

/** A simple rounded rectangle button. Fires on pointerup inside. */
export function makeButton(
  scene: Phaser.Scene,
  x: number,
  y: number,
  w: number,
  h: number,
  label: string,
  onClick: () => void,
  opts: { color?: number; fontSize?: number; disabled?: boolean } = {},
): Phaser.GameObjects.Container {
  const color = opts.color ?? 0x3949ab;
  const g = scene.add.graphics();
  const draw = (hover: boolean) => {
    g.clear();
    g.fillStyle(opts.disabled ? 0x444455 : color, hover ? 1 : 0.9).fillRoundedRect(-w / 2, -h / 2, w, h, 14);
    g.lineStyle(2, 0xffffff, opts.disabled ? 0.2 : 0.5).strokeRoundedRect(-w / 2, -h / 2, w, h, 14);
  };
  draw(false);
  const t = scene.add
    .text(0, 0, label, { fontFamily: FONT, fontSize: `${opts.fontSize ?? 28}px`, fontStyle: 'bold', color: opts.disabled ? '#888' : '#fff' })
    .setOrigin(0.5);
  const c = scene.add.container(x, y, [g, t]).setSize(w, h);
  if (!opts.disabled) {
    c.setInteractive({ useHandCursor: true });
    c.on('pointerover', () => draw(true));
    c.on('pointerout', () => draw(false));
    c.on('pointerup', () => onClick());
  }
  c.setData('label', t);
  return c;
}

/** Copy text to the clipboard, with a fallback for older browsers. */
export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try {
      ok = document.execCommand('copy');
    } catch {
      ok = false;
    }
    ta.remove();
    return ok;
  }
}

/** A short message that fades out. */
export function toast(scene: Phaser.Scene, msg: string, color = '#ffffff'): void {
  const { width, height } = scene.scale;
  const t = scene.add
    .text(width / 2, height - 60, msg, { fontFamily: FONT, fontSize: '22px', color, backgroundColor: '#000000cc', padding: { x: 14, y: 8 } })
    .setOrigin(0.5)
    .setDepth(5000);
  scene.tweens.add({ targets: t, alpha: 0, delay: 1800, duration: 500, onComplete: () => t.destroy() });
}

export const hex = (n: number): string => '#' + n.toString(16).padStart(6, '0');

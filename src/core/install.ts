import Phaser from 'phaser';
import { FONT, makeButton } from '../ui/widgets';
import { loadMeta, saveMeta } from './save';

/** Captured Android/desktop install event. */
let deferred: (Event & { prompt: () => Promise<void> }) | null = null;
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferred = e as Event & { prompt: () => Promise<void> };
});

const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

/** One-time, dismissible prompt to install the game to the home screen. */
let shownThisVisit = false;

export function installPrompt(scene: Phaser.Scene): void {
  if (shownThisVisit) return;
  if (!deferred && !isIOS()) return;
  shownThisVisit = true; // nothing useful to show (e.g. desktop without install support)
  const { width, height } = scene.scale;
  const objs: Phaser.GameObjects.GameObject[] = [];
  const dismiss = () => {
    const m = loadMeta();
    m.installPromptDismissed = true;
    saveMeta(m);
    for (const o of objs) o.destroy();
  };
  objs.push(scene.add.rectangle(0, 0, width, height, 0x000000, 0.6).setOrigin(0).setInteractive().setDepth(3000));
  const msg = deferred
    ? 'Install Endless Zone to your home screen to play full screen and offline.'
    : 'Install Endless Zone: tap the Share button, then "Add to Home Screen".';
  objs.push(scene.add.text(width / 2, height / 2 - 60, msg, { fontFamily: FONT, fontSize: '24px', color: '#fff', align: 'center', wordWrap: { width: width * 0.7 } }).setOrigin(0.5).setDepth(3001));
  if (deferred) {
    objs.push(makeButton(scene, width / 2 - 130, height / 2 + 40, 220, 58, 'Install', async () => {
      await deferred?.prompt();
      deferred = null;
      dismiss();
    }, { color: 0x2e7d32 }).setDepth(3001));
  }
  objs.push(makeButton(scene, deferred ? width / 2 + 130 : width / 2, height / 2 + 40, 220, 58, deferred ? 'Not now' : 'Got it', dismiss, { color: 0x555577 }).setDepth(3001));
}

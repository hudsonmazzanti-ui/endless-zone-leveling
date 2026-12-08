/**
 * "Rotate your phone" overlay. Driven by the real viewport size (not only CSS media queries),
 * re-checked on every resize/orientation event and a short poll, because some phones report
 * rotation late. The player can always dismiss it with "Play anyway".
 */
import { isTouchDevice } from './platform';

let skipped = false;

function check(): void {
  const vv = window.visualViewport;
  const w = vv?.width ?? window.innerWidth;
  const h = vv?.height ?? window.innerHeight;
  const portrait = isTouchDevice() && h > w * 1.05 && !skipped;
  document.body.classList.toggle('portrait', portrait);
}

export function initRotateOverlay(): void {
  document.getElementById('rotate-skip')?.addEventListener('click', () => {
    skipped = true;
    check();
  });
  window.addEventListener('resize', check);
  window.addEventListener('orientationchange', () => setTimeout(check, 250));
  window.visualViewport?.addEventListener('resize', check);
  screen.orientation?.addEventListener?.('change', check);
  setInterval(check, 1000);
  check();
}

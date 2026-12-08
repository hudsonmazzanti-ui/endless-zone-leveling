/** Browser/platform helpers. Kept free of Phaser so they can be reused or swapped for Capacitor later. */

export const isTouchDevice = (): boolean =>
  typeof window !== 'undefined' && ('ontouchstart' in window || navigator.maxTouchPoints > 0);

export const isStandalone = (): boolean =>
  window.matchMedia('(display-mode: standalone)').matches ||
  window.matchMedia('(display-mode: fullscreen)').matches ||
  (navigator as unknown as { standalone?: boolean }).standalone === true;

/** On phones, go fullscreen and try to lock landscape. Fails quietly where unsupported (iOS Safari). */
export function enterFullscreenLandscape(): void {
  try {
    if (!isTouchDevice() || isStandalone()) return;
    const el = document.documentElement;
    const req = el.requestFullscreen?.bind(el);
    if (!req) return;
    // Some browsers return nothing instead of a promise, so wrap it.
    Promise.resolve(req({ navigationUI: 'hide' }))
      .then(() => {
        const o = screen.orientation as (ScreenOrientation & { lock?: (o: string) => Promise<void> }) | undefined;
        return o?.lock?.('landscape');
      })
      .catch(() => undefined);
  } catch {
    // Fullscreen is a nice-to-have; never let it block starting the game.
  }
}

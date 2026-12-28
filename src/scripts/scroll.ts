// Scrolls the page in 0.5 s. The browser's own smooth scrolling jumps at once when the system has animations
// off. Any scrolling of the visitor takes over.
export function scrollPage(to: number) {
  const from = scrollY;
  const start = performance.now();
  const stop = new AbortController();
  for (const type of ['wheel', 'touchstart', 'pointerdown', 'keydown']) {
    addEventListener(type, () => stop.abort(), { signal: stop.signal, passive: true });
  }

  requestAnimationFrame(function step(now) {
    if (stop.signal.aborted) return;
    const t = Math.min(Math.max((now - start) / 500, 0), 1);
    scrollTo(0, from + (to - from) * (t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2));
    if (t < 1) requestAnimationFrame(step);
    else stop.abort();
  });
}

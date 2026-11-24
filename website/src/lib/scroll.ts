/**
 * Eased in-page scrolling for links to sections (#video, #faq, …).
 *
 * The browser's own smooth scroll is fast and nearly linear over long distances. This one starts
 * gently, speeds up, and settles (ease-in-out), with a duration that grows with the distance, so a
 * jump from the header to the contact section reads as one calm movement. It stops as soon as the
 * visitor scrolls, touches, or presses a key, and it jumps directly when the visitor's system asks
 * for reduced motion.
 */

/** Cubic ease-in-out: slow start, quicker middle, soft landing. */
export function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

/** 600 ms for short hops, up to 1.3 s across the whole page. */
export function scrollDuration(distance: number): number {
  return Math.min(1300, Math.max(600, 420 + Math.abs(distance) * 0.18));
}

let active: (() => void) | null = null;

/** Scroll the window so `target` sits just under the fixed header (html's scroll-padding-top). */
export function scrollToElement(target: HTMLElement, onDone?: () => void): void {
  active?.();
  const root = document.documentElement;
  const offset = Number.parseFloat(getComputedStyle(root).scrollPaddingTop) || 0;
  const startY = window.scrollY;
  const maxY = root.scrollHeight - window.innerHeight;
  const endY = Math.max(0, Math.min(maxY, target.getBoundingClientRect().top + startY - offset));
  const distance = endY - startY;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (reduce || Math.abs(distance) < 2) {
    window.scrollTo({ top: endY, behavior: "instant" });
    onDone?.();
    return;
  }

  const duration = scrollDuration(distance);
  const start = performance.now();
  let frame = 0;
  const stop = () => {
    cancelAnimationFrame(frame);
    window.removeEventListener("wheel", stop);
    window.removeEventListener("touchstart", stop);
    window.removeEventListener("keydown", stop);
    active = null;
  };
  window.addEventListener("wheel", stop, { passive: true });
  window.addEventListener("touchstart", stop, { passive: true });
  window.addEventListener("keydown", stop);
  active = stop;

  const step = (now: number) => {
    const progress = Math.min(1, (now - start) / duration);
    // "instant" overrides html { scroll-behavior: smooth } for each frame.
    window.scrollTo({ top: startY + distance * easeInOutCubic(progress), behavior: "instant" });
    if (progress < 1) {
      frame = requestAnimationFrame(step);
    } else {
      stop();
      onDone?.();
    }
  };
  frame = requestAnimationFrame(step);
}

import type { CSSProperties } from "react";

/**
 * Helpers for the CSS motion system in globals.css. Components describe
 * motion with data attributes; RevealObserver and CSS do the rest, so
 * server components stay server components.
 */

export type RevealVariant =
  | "up"
  | "down"
  | "left"
  | "right"
  | "scale"
  | "fade"
  | "mask"
  | "wipe"
  | "draw"
  | "rule";

type CustomProperties = Record<`--${string}`, string | number>;

/** Typed escape hatch for CSS custom properties in `style`. */
export function cssVars(values: CustomProperties): CSSProperties {
  return values as CSSProperties;
}

/** A standalone element that animates in when it scrolls into view. */
export function reveal(variant: RevealVariant, delayMs = 0) {
  return {
    "data-reveal": variant,
    style: delayMs ? cssVars({ "--reveal-delay": `${delayMs}ms` }) : undefined,
  };
}

/** A container whose `revealItem` descendants animate together, in order. */
export function revealGroup(staggerMs?: number) {
  return {
    "data-reveal-group": "",
    style: staggerMs ? cssVars({ "--stagger": `${staggerMs}ms` }) : undefined,
  };
}

/** A child of `revealGroup`; `index` sets its place in the stagger. */
export function revealItem(variant: RevealVariant, index = 0) {
  return {
    "data-reveal-item": variant,
    style: cssVars({ "--i": index }),
  };
}

/** Delay for the CSS-only load sequence (`.intro`, `.intro-line`, `.intro-frame`). */
export function introDelay(ms: number): CSSProperties {
  return cssVars({ "--intro-delay": `${ms}ms` });
}

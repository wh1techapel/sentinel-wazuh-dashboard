"use client";

import { useLayoutEffect } from "react";

const TARGETS = "[data-reveal], [data-reveal-group]";

/**
 * Enables scroll reveals for the whole page. Mount once.
 *
 * Content is never hidden before this runs: the hidden states in globals.css
 * only apply once `:root[data-motion]` is set here. Anything already on screen
 * (or scrolled past, e.g. after a refresh mid-page) is marked revealed in the
 * same frame, so it does not flicker or replay.
 */
export function RevealObserver() {
  useLayoutEffect(() => {
    const root = document.documentElement;
    const targets = Array.from(document.querySelectorAll<HTMLElement>(TARGETS));
    const viewportBottom = window.innerHeight;

    const pending: HTMLElement[] = [];
    for (const el of targets) {
      if (el.getBoundingClientRect().top < viewportBottom) el.dataset.revealed = "";
      else pending.push(el);
    }
    root.dataset.motion = "";

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          (entry.target as HTMLElement).dataset.revealed = "";
          observer.unobserve(entry.target);
        }
      },
      // Trigger a little before the element reaches the bottom edge.
      { rootMargin: "0px 0px -10% 0px" },
    );
    pending.forEach((el) => observer.observe(el));

    return () => {
      observer.disconnect();
      delete root.dataset.motion;
    };
  }, []);

  return null;
}

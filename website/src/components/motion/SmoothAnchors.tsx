"use client";

import { useEffect } from "react";

import { scrollToElement } from "@/lib/scroll";

/**
 * One listener for the whole page: every link to a section on this page ("#features", "#top")
 * scrolls there with the eased curve from lib/scroll instead of jumping. The skip link (#main)
 * keeps its instant jump and focus, and links with modifier keys behave as usual.
 */
export function SmoothAnchors() {
  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
        return;
      }
      const link = (event.target as Element | null)?.closest?.("a[href^='#']");
      if (!(link instanceof HTMLAnchorElement) || link.target === "_blank") return;
      const hash = link.getAttribute("href") ?? "";
      if (hash.length < 2 || hash === "#main") return;
      const target = document.getElementById(decodeURIComponent(hash.slice(1)));
      if (!target) return;
      event.preventDefault();
      if (window.location.hash !== hash) history.pushState(null, "", hash);
      scrollToElement(target, () => {
        // Keyboard users continue from the section they jumped to.
        if (!target.hasAttribute("tabindex")) target.setAttribute("tabindex", "-1");
        target.focus({ preventScroll: true });
      });
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);
  return null;
}

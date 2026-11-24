"use client";

import { useEffect } from "react";

import { usePageLocale } from "@/components/docs/use-page-locale";
import { docsUi } from "@/content/docs/ui";

/**
 * Wide tables scroll sideways inside .docs-table-wrap on small screens.
 * A region that scrolls must be reachable with the keyboard, so every wrapper
 * that currently overflows becomes a named, focusable region; the attributes
 * are removed again when the table fits.
 */
export function ScrollRegions({ articleId }: { articleId: string }) {
  const table = docsUi[usePageLocale()].table;
  useEffect(() => {
    const article = document.getElementById(articleId);
    if (!article) return;
    const wraps = Array.from(article.querySelectorAll<HTMLElement>(".docs-table-wrap"));

    const nameFor = (el: HTMLElement) => {
      let node: Element | null = el;
      while (node && node !== article) {
        let prev = node.previousElementSibling;
        while (prev) {
          if (/^H[23]$/.test(prev.tagName)) return `${table}: ${prev.textContent?.replace(/#$/, "").trim()}`;
          prev = prev.previousElementSibling;
        }
        node = node.parentElement;
      }
      return table;
    };

    const update = () => {
      for (const el of wraps) {
        if (el.scrollWidth > el.clientWidth + 1) {
          el.tabIndex = 0;
          el.setAttribute("role", "region");
          el.setAttribute("aria-label", nameFor(el));
        } else {
          el.removeAttribute("tabindex");
          el.removeAttribute("role");
          el.removeAttribute("aria-label");
        }
      }
    };

    update();
    const ro = new ResizeObserver(update);
    wraps.forEach((el) => ro.observe(el));
    return () => ro.disconnect();
  }, [articleId, table]);

  return null;
}

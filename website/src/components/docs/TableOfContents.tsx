"use client";

import { ChevronDown } from "lucide-react";
import { useEffect, useState } from "react";

import { usePageLocale } from "@/components/docs/use-page-locale";
import { docsUi } from "@/content/docs/ui";

type Entry = { id: string; text: string; level: 2 | 3 };

/** Heading text without its "#" permalink. */
function headingText(heading: HTMLHeadingElement) {
  if (heading.dataset.tocLabel) return heading.dataset.tocLabel;
  const copy = heading.cloneNode(true) as HTMLHeadingElement;
  copy.querySelector(".docs-anchor")?.remove();
  return copy.textContent?.trim() ?? "";
}

/**
 * "On this page" list, built from the article's h2/h3 headings after render,
 * with the heading nearest the top of the viewport marked as current.
 */
export function TableOfContents({ articleId, compact = false }: { articleId: string; compact?: boolean }) {
  const label = docsUi[usePageLocale()].onThisPage;
  const [entries, setEntries] = useState<Entry[]>([]);
  const [active, setActive] = useState<string | null>(null);

  useEffect(() => {
    const article = document.getElementById(articleId);
    if (!article) return;
    const headings = Array.from(article.querySelectorAll<HTMLHeadingElement>("h2[id], h3[id]"));
    // Reading the DOM once after mount is the point of this component.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setEntries(
      headings.map((h) => ({
        id: h.id,
        text: headingText(h),
        level: h.tagName === "H2" ? 2 : 3,
      })),
    );
    if (headings.length === 0) return;

    const visible = new Set<string>();
    const observer = new IntersectionObserver(
      (records) => {
        for (const r of records) {
          if (r.isIntersecting) visible.add(r.target.id);
          else visible.delete(r.target.id);
        }
        // First heading inside the band wins; otherwise keep the last one passed.
        const inBand = headings.find((h) => visible.has(h.id));
        if (inBand) {
          setActive(inBand.id);
          return;
        }
        const offset = window.innerHeight * 0.3;
        const passed = headings.filter((h) => h.getBoundingClientRect().top < offset);
        setActive(passed.length ? passed[passed.length - 1].id : headings[0].id);
      },
      { rootMargin: "-80px 0px -65% 0px" },
    );
    headings.forEach((h) => observer.observe(h));
    return () => observer.disconnect();
  }, [articleId]);

  if (entries.length < 2) return null;

  // Small screens: a collapsed list above the article, top-level sections only.
  if (compact) {
    return (
      <details className="group rounded-[var(--radius-frame)] border border-line text-sm">
        <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 px-4 font-mono text-xs tracking-wide text-fg-subtle uppercase [&::-webkit-details-marker]:hidden">
          {label}
          <ChevronDown aria-hidden="true" size={15} className="transition-transform duration-200 group-open:rotate-180" />
        </summary>
        <nav aria-label={label} className="border-t border-line px-2 py-2">
          <ul>
            {entries
              .filter((entry) => entry.level === 2)
              .map((entry) => (
                <li key={entry.id}>
                  <a
                    href={`#${entry.id}`}
                    onClick={(event) => (event.currentTarget.closest("details") as HTMLDetailsElement | null)?.removeAttribute("open")}
                    className="flex min-h-10 items-center rounded-[2px] px-2 text-fg-muted hover:bg-white/[0.04] hover:text-fg"
                  >
                    {entry.text}
                  </a>
                </li>
              ))}
          </ul>
        </nav>
      </details>
    );
  }

  return (
    <nav aria-label={label} className="text-sm">
      <p className="font-mono text-xs tracking-wide text-fg-subtle uppercase">{label}</p>
      <ul className="mt-3 space-y-1 border-l border-line">
        {entries.map((entry) => (
          <li key={entry.id}>
            <a
              href={`#${entry.id}`}
              aria-current={active === entry.id ? "location" : undefined}
              className={`-ml-px block border-l border-transparent py-1 leading-snug text-fg-subtle transition-colors hover:text-fg aria-[current=location]:border-amber aria-[current=location]:text-fg ${
                entry.level === 3 ? "pl-7" : "pl-4"
              }`}
            >
              {entry.text}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}

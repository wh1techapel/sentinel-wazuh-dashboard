"use client";

import { ChevronDown } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { usePageLocale } from "@/components/docs/use-page-locale";
import { docsHref, getDocGroups } from "@/content/docs/nav";
import { docsUi } from "@/content/docs/ui";

type Props = {
  /** Called after a link is followed, e.g. to close the mobile drawer. */
  onNavigate?: () => void;
  /** Distinguishes the desktop and drawer copies for aria-controls ids. */
  idPrefix: string;
};

/** Grouped docs navigation in the page's language. The group with the current page cannot be collapsed. */
export function DocsSidebar({ onNavigate, idPrefix }: Props) {
  const lang = usePageLocale();
  const docGroups = getDocGroups(lang);
  const pathname = usePathname().replace(/\/+$/, "") || "/";
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});
  const navRef = useRef<HTMLElement>(null);

  // Keep the current page visible when the list is taller than its scroll area.
  // Only that area moves: scrollIntoView could also scroll the document.
  useEffect(() => {
    const nav = navRef.current;
    const link = nav?.querySelector<HTMLElement>("[aria-current=page]");
    const area = nav?.parentElement;
    if (!link || !area) return;
    const linkBox = link.getBoundingClientRect();
    const areaBox = area.getBoundingClientRect();
    if (linkBox.bottom > areaBox.bottom) area.scrollTop += linkBox.bottom - areaBox.bottom + 16;
    else if (linkBox.top < areaBox.top) area.scrollTop -= areaBox.top - linkBox.top + 16;
  }, [pathname]);

  return (
    <nav ref={navRef} aria-label={docsUi[lang].sidebarLabel} className="text-[0.9375rem]">
      <ul className="space-y-6">
        {docGroups.map((group, gi) => {
          const hasCurrent = group.pages.some((p) => docsHref(lang, p.slug) === pathname);
          const open = hasCurrent || !collapsed[group.title];
          const listId = `${idPrefix}-group-${gi}`;
          return (
            <li key={group.title}>
              <button
                type="button"
                aria-expanded={open}
                aria-controls={listId}
                disabled={hasCurrent}
                onClick={() => setCollapsed((c) => ({ ...c, [group.title]: !c[group.title] }))}
                className="group flex w-full items-center justify-between gap-2 rounded-[2px] py-1 text-left font-mono text-xs tracking-wide text-fg-subtle uppercase transition-colors hover:text-fg-muted disabled:cursor-default disabled:hover:text-fg-subtle"
              >
                {group.title}
                <ChevronDown
                  aria-hidden="true"
                  size={14}
                  className={`shrink-0 transition-transform duration-200 ${open ? "" : "-rotate-90"} ${hasCurrent ? "opacity-0" : ""}`}
                />
              </button>
              <ul id={listId} hidden={!open} className="mt-2 space-y-0.5 border-l border-line">
                {group.pages.map((page) => {
                  const href = docsHref(lang, page.slug);
                  const current = href === pathname;
                  return (
                    <li key={href}>
                      <Link
                        href={href}
                        onClick={onNavigate}
                        aria-current={current ? "page" : undefined}
                        className="-ml-px block border-l border-transparent py-1.5 pl-4 pr-2 leading-snug text-fg-muted transition-colors hover:border-fg-subtle hover:text-fg aria-[current=page]:border-amber aria-[current=page]:font-medium aria-[current=page]:text-fg"
                      >
                        {page.title}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

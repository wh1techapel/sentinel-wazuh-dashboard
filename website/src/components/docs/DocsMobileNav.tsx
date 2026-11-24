"use client";

import { ArrowLeft, ChevronRight, ListTree, X } from "lucide-react";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";

import { DocsSearch } from "@/components/docs/DocsSearch";
import { DocsSidebar } from "@/components/docs/DocsSidebar";
import { usePageLocale } from "@/components/docs/use-page-locale";
import { docsHref, getDocPages } from "@/content/docs/nav";
import { docsUi } from "@/content/docs/ui";

const PANEL_ID = "docs-mobile-nav";

/** Sticky bar under the site header on small screens; opens the docs navigation as a sheet. */
export function DocsMobileNav() {
  const lang = usePageLocale();
  const ui = docsUi[lang];
  const pathname = usePathname().replace(/\/+$/, "") || "/";
  const current = getDocPages(lang).find((p) => docsHref(lang, p.slug) === pathname);
  const [open, setOpen] = useState(false);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  const close = useCallback((restoreFocus: boolean) => {
    setOpen(false);
    if (restoreFocus) toggleRef.current?.focus();
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") close(true);
    };
    const desktop = window.matchMedia("(min-width: 64rem)");
    const onResize = () => desktop.matches && close(false);
    document.addEventListener("keydown", onKey);
    desktop.addEventListener("change", onResize);
    document.body.style.overflow = "hidden";
    panelRef.current?.querySelector<HTMLElement>("[aria-current=page], a")?.focus();
    return () => {
      document.removeEventListener("keydown", onKey);
      desktop.removeEventListener("change", onResize);
      document.body.style.overflow = "";
    };
  }, [open, close]);

  return (
    <>
      <div className="sticky top-[var(--nav-height)] z-30 border-b border-line bg-ink/95 backdrop-blur-md lg:hidden">
        <div className="container-page flex h-12 items-center justify-between gap-2">
          <button
            ref={toggleRef}
            type="button"
            aria-expanded={open}
            aria-controls={PANEL_ID}
            onClick={() => (open ? close(false) : setOpen(true))}
            className="-ml-2 flex min-h-11 min-w-0 items-center gap-2 rounded-[2px] px-2 text-sm text-fg-muted hover:text-fg"
          >
            {open ? <X aria-hidden="true" size={18} /> : <ListTree aria-hidden="true" size={18} />}
            <span className="shrink-0">{ui.docs}</span>
            {current ? (
              <>
                <ChevronRight aria-hidden="true" size={14} className="shrink-0 text-fg-subtle" />
                <span className="truncate text-fg">{current.title}</span>
              </>
            ) : null}
            <span className="sr-only">{open ? ui.menu.close : ui.menu.open}</span>
          </button>
          <DocsSearch variant="bar" />
        </div>
      </div>
      {/* Outside the bar: its backdrop-filter would become this panel's containing block. */}
      <div
        id={PANEL_ID}
        ref={panelRef}
        hidden={!open}
        className="fixed inset-x-0 bottom-0 top-[calc(var(--nav-height)+3rem)] z-30 overflow-y-auto border-t border-line bg-ink lg:hidden"
      >
        <div className="container-page py-6">
          {/* A full navigation on purpose: see hrefFor() in Navbar. */}
          <a
            href={`/${lang}`}
            className="mb-6 inline-flex min-h-11 items-center gap-2 text-sm text-fg-subtle hover:text-fg"
          >
            <ArrowLeft aria-hidden="true" size={15} />
            {ui.backToSite}
          </a>
          <DocsSidebar idPrefix="mobile" onNavigate={() => close(false)} />
        </div>
      </div>
    </>
  );
}

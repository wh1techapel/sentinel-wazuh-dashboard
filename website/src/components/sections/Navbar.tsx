"use client";

import { ArrowUp, Menu, X } from "lucide-react";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type MouseEvent } from "react";

import { ButtonLink } from "@/components/ui/ButtonLink";
import { Wordmark } from "@/components/ui/Wordmark";
import type { Dictionary, Locale, NavItem } from "@/content";
import { localeCookie } from "@/content/locale";
import { cssVars } from "@/lib/motion";
import { scrollToElement } from "@/lib/scroll";

/** The ID / EN switch. Every page exists in both languages. */
export type LanguageSwitch = {
  label: string;
  current: Locale;
  items: { lang: Locale; short: string; name: string }[];
};

type Props = {
  nav: Dictionary["nav"];
  a11y: Dictionary["a11y"];
  demoHref: string;
  /** Where section links point from pages other than the home page: "/id" or "/en". */
  homeBase: string;
  languages: LanguageSwitch;
};

const MENU_ID = "mobile-menu";

type LinkItem = NavItem;

/** The home page in each language: /id and /en. */
const HOME_PATH = /^\/(id|en)$/;

/**
 * The current page in another language. Every page lives at the same path under /id and /en
 * (/id/docs/installation ↔ /en/docs/installation), so only the first segment changes.
 */
function inLanguage(pathname: string, lang: Locale) {
  return pathname.replace(/^\/(id|en)(?=\/|$)/, `/${lang}`);
}

/**
 * Remember the choice for "/" (src/proxy.ts reads the cookie) and keep the
 * current section: the link itself then performs a full navigation, which
 * also swaps <html lang>. Without JavaScript the plain link still works.
 */
function switchLanguage(event: MouseEvent<HTMLAnchorElement>, lang: Locale, href: string) {
  document.cookie = `${localeCookie}=${lang}; path=/; max-age=31536000; samesite=lax`;
  event.currentTarget.href = `${href}${window.location.hash}`;
}

function LanguageLinks({ languages, pathname }: { languages: LanguageSwitch; pathname: string }) {
  return (
    <nav aria-label={languages.label}>
      <ul className="flex items-center border border-line-strong">
        {languages.items.map((item) => {
          const current = item.lang === languages.current;
          const href = inLanguage(pathname, item.lang);
          return (
            <li key={item.lang} className="not-first:border-l not-first:border-line-strong">
              <a
                href={href}
                hrefLang={item.lang}
                lang={item.lang}
                aria-current={current ? "page" : undefined}
                title={item.name}
                onClick={(event) => switchLanguage(event, item.lang, href)}
                className="mono-label-sm flex min-h-9 min-w-10 items-center justify-center px-2.5 text-fg-muted transition-colors duration-[var(--dur-micro)] hover:text-fg aria-[current=page]:bg-white/[0.06] aria-[current=page]:text-amber"
              >
                {/* Visible "ID"/"EN" stays part of the accessible name (WCAG 2.5.3), with the full name after it. */}
                {item.short}
                <span className="sr-only"> · {item.name}</span>
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/**
 * Where a navigation entry points from the current page.
 *
 * Sections are fragments of the home page: "#id" there; elsewhere "/id#id" or "/en#id" (the home
 * page of the same language), from feature pages and the docs alike.
 * Routes are separate documents. The home page and /docs are deliberately
 * linked with ordinary links (full navigations): with cacheComponents, Next
 * keeps client-visited pages mounted but hidden, and the two pages share ids
 * such as #main and #top. A full navigation keeps each document's ids and
 * scroll position its own, and works the same on direct visits and refreshes.
 */
function hrefFor(item: LinkItem, onHome: boolean, homeBase: string) {
  if (item.kind === "route") return item.href;
  return onHome ? `#${item.id}` : `${homeBase}#${item.id}`;
}

function isRouteCurrent(item: LinkItem, pathname: string) {
  return item.kind === "route" && (pathname === item.href || pathname.startsWith(`${item.href}/`));
}

/** Shared site header: the same component on every page, driven by the current route. */
export function Navbar({ nav, a11y, demoHref, homeBase, languages }: Props) {
  const pathname = usePathname().replace(/\/+$/, "") || "/";
  const onHome = HOME_PATH.test(pathname);
  const [scrolled, setScrolled] = useState(false);
  const [showToTop, setShowToTop] = useState(false);
  const [open, setOpen] = useState(false);
  const [activeSection, setActiveSection] = useState<string | null>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const progressRef = useRef<HTMLSpanElement>(null);

  // One rAF-throttled listener drives the solid header, the reading-progress
  // rule under it (written straight to the DOM), and back-to-top.
  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const progress = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      progressRef.current?.style.setProperty("--progress", progress.toFixed(4));
      setScrolled(window.scrollY > 8);
      setShowToTop(window.scrollY > window.innerHeight * 1.5);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      cancelAnimationFrame(frame);
    };
  }, []);

  // Home page only: mark the section link whose section crosses the middle of
  // the viewport. Every section is observed so the mark clears over sections
  // without a link. Route links (Docs) never take part.
  useEffect(() => {
    if (!onHome) return;
    const ids = new Set(nav.items.flatMap((item) => (item.kind === "section" ? [item.id] : [])));
    const sections = Array.from(document.querySelectorAll<HTMLElement>("main section[id]"));
    if (sections.length === 0) return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const id = entry.target.id;
          setActiveSection(ids.has(id) ? id : null);
        }
      },
      { rootMargin: "-45% 0px -50% 0px" },
    );
    sections.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, [nav.items, onHome]);

  const closeMenu = useCallback((restoreFocus: boolean) => {
    setOpen(false);
    if (restoreFocus) toggleRef.current?.focus();
  }, []);

  // Menu behavior: Escape closes, desktop resize closes, page behind is not scrollable.
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeMenu(true);
    };
    const desktop = window.matchMedia("(min-width: 64rem)");
    const onResize = () => desktop.matches && closeMenu(false);
    document.addEventListener("keydown", onKey);
    desktop.addEventListener("change", onResize);
    document.body.style.overflow = "hidden";
    menuRef.current?.querySelector<HTMLElement>("a")?.focus();
    return () => {
      document.removeEventListener("keydown", onKey);
      desktop.removeEventListener("change", onResize);
      document.body.style.overflow = "";
    };
  }, [open, closeMenu]);

  /**
   * Section links in the mobile menu. The menu locks page scrolling, and some
   * browsers (Firefox) resolve a fragment jump against the locked page and land
   * on the wrong section. Unlock first, then scroll to the target in the next
   * frame; html's scroll-padding-top keeps it clear of the header.
   */
  const followSectionFromMenu = (event: MouseEvent<HTMLAnchorElement>, item: LinkItem) => {
    if (item.kind !== "section" || !onHome) {
      closeMenu(false);
      return;
    }
    const target = document.getElementById(item.id);
    if (!target) return;
    event.preventDefault();
    // Closing the menu releases the scroll lock (the menu effect's cleanup);
    // scroll two frames later, once that has been committed.
    setOpen(false);
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        scrollToElement(target);
        history.pushState(null, "", `#${item.id}`);
      }),
    );
  };

  const solid = !onHome || scrolled || open;
  const homeHref = onHome ? "#top" : homeBase;
  const current = (item: LinkItem) =>
    isRouteCurrent(item, pathname)
      ? ("page" as const)
      : onHome && item.kind === "section" && activeSection === item.id
        ? ("location" as const)
        : undefined;

  return (
    <>
      <header
        className={`intro-drop fixed inset-x-0 top-0 z-50 transition-[background-color,border-color] duration-300 ${
          solid
            ? "border-b border-line bg-ink/92 backdrop-blur-md"
            : "border-b border-transparent bg-transparent"
        }`}
      >
        {/* Reading progress: a one-pixel signal rule along the header's lower edge. */}
        <span
          ref={progressRef}
          aria-hidden="true"
          className="nav-progress pointer-events-none absolute inset-x-0 -bottom-px h-px origin-left bg-amber"
        />
        <div className="container-page flex h-[var(--nav-height)] items-center justify-between gap-6">
          <a
            href={homeHref}
            aria-label={a11y.home}
            className="-m-2 flex items-center p-2 transition-opacity duration-[var(--dur-micro)] hover:opacity-80"
          >
            <Wordmark alt="" eager />
          </a>

          <nav aria-label={a11y.primaryNav} className="hidden lg:block">
            <ul className="flex items-center gap-1">
              {nav.items.map((item) => (
                <li key={item.label}>
                  <a
                    href={hrefFor(item, onHome, homeBase)}
                    aria-current={current(item)}
                    data-nav-kind={item.kind}
                    className="mono-label relative block px-3 py-2.5 text-fg-muted transition-colors duration-[var(--dur-micro)] after:absolute after:inset-x-3 after:bottom-1 after:h-px after:origin-left after:scale-x-0 after:bg-fg-subtle after:transition-transform after:duration-300 after:ease-[var(--ease-out)] hover:text-fg hover:after:scale-x-100 aria-[current]:text-fg aria-[current]:after:scale-x-100 aria-[current]:after:bg-amber"
                  >
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <div className="flex items-center gap-2 sm:gap-3">
            <LanguageLinks languages={languages} pathname={pathname} />
            <div className="hidden sm:block">
              <ButtonLink href={demoHref} size="md">
                {nav.cta}
              </ButtonLink>
            </div>
            <button
              ref={toggleRef}
              type="button"
              className="-mr-2 inline-flex size-11 items-center justify-center rounded-[2px] text-fg transition-colors duration-[var(--dur-micro)] hover:bg-white/[0.06] active:bg-white/[0.1] lg:hidden"
              aria-expanded={open}
              aria-controls={MENU_ID}
              aria-label={open ? a11y.closeMenu : a11y.openMenu}
              onClick={() => (open ? closeMenu(false) : setOpen(true))}
            >
              {open ? <X aria-hidden="true" size={22} /> : <Menu aria-hidden="true" size={22} />}
            </button>
          </div>
        </div>

        <div
          id={MENU_ID}
          ref={menuRef}
          data-open={open ? "" : undefined}
          className="menu-panel absolute inset-x-0 top-full h-[calc(100dvh-var(--nav-height))] overflow-y-auto border-t border-line bg-ink lg:hidden"
        >
          <nav aria-label={a11y.primaryNav} className="container-page py-6">
            <ul className="flex flex-col">
              {nav.items.map((item, i) => (
                <li key={item.label} className="menu-item border-b border-line" style={cssVars({ "--i": i })}>
                  <a
                    href={hrefFor(item, onHome, homeBase)}
                    onClick={(event) => followSectionFromMenu(event, item)}
                    aria-current={isRouteCurrent(item, pathname) ? "page" : undefined}
                    data-nav-kind={item.kind}
                    className="mono-label flex min-h-14 items-center text-[0.9375rem] text-fg transition-colors duration-[var(--dur-micro)] active:text-amber aria-[current=page]:text-amber"
                  >
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
            <div className="menu-item mt-8" style={cssVars({ "--i": nav.items.length })}>
              <ButtonLink href={demoHref} size="lg" className="w-full" onClick={() => closeMenu(false)}>
                {nav.cta}
              </ButtonLink>
            </div>
          </nav>
        </div>
      </header>

      <a
        href="#top"
        aria-label={a11y.backToTop}
        data-visible={showToTop && !open ? "" : undefined}
        className="to-top fixed bottom-[max(1.25rem,env(safe-area-inset-bottom))] right-5 z-40 inline-flex size-11 items-center justify-center rounded-[2px] border border-line-strong bg-ink/90 text-fg-muted backdrop-blur-md hover:border-amber hover:text-amber md:right-8"
      >
        <ArrowUp aria-hidden="true" size={18} />
      </a>
    </>
  );
}

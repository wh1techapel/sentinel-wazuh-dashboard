import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { DocsMobileNav } from "@/components/docs/DocsMobileNav";
import { DocsSearch } from "@/components/docs/DocsSearch";
import { DocsSidebar } from "@/components/docs/DocsSidebar";
import { SiteShell } from "@/components/layout/SiteShell";
import { isLocale } from "@/content";
import { docsUi } from "@/content/docs/ui";

// The documentation in each language (/id/docs, /en/docs), inside the root layout of app/[lang].
// Page bodies come from src/content/docs/{id,en}; "/docs" without a language is redirected here by
// src/proxy.ts.

export async function generateMetadata({ params }: LayoutProps<"/[lang]/docs">): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  const ui = docsUi[lang];
  return { title: { template: ui.meta.titleTemplate, default: ui.meta.homeTitle } };
}

export default async function DocsLayout({ children, params }: LayoutProps<"/[lang]/docs">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const ui = docsUi[lang];
  return (
    <div id="top">
      {/* The docs keep the browser's own anchor jumps (table of contents, heading links). */}
      <SiteShell lang={lang} easedScroll={false}>
        <div className="pt-[var(--nav-height)]">
          <DocsMobileNav />
          <div className="container-page max-w-[90rem] lg:grid lg:grid-cols-[14rem_minmax(0,1fr)] lg:gap-12 xl:gap-16">
            <aside className="hidden lg:block" aria-label={ui.navLabel}>
              <div className="sticky top-[var(--nav-height)] max-h-[calc(100dvh-var(--nav-height))] overflow-y-auto overscroll-contain py-8 pr-2">
                {/* A full navigation on purpose: see hrefFor() in Navbar. */}
                <a
                  href={`/${lang}`}
                  className="group mb-5 inline-flex min-h-9 items-center gap-2 text-sm text-fg-subtle transition-colors hover:text-fg"
                >
                  <ArrowLeft
                    aria-hidden="true"
                    size={15}
                    className="transition-transform duration-200 ease-[var(--ease-out)] group-hover:-translate-x-0.5"
                  />
                  {ui.backToSite}
                </a>
                <div className="mb-7">
                  <DocsSearch variant="sidebar" />
                </div>
                <DocsSidebar idPrefix="desktop" />
              </div>
            </aside>
            <main id="main" tabIndex={-1} className="min-w-0 pb-20 pt-8 outline-none lg:pt-10">
              {children}
            </main>
          </div>
        </div>
      </SiteShell>
    </div>
  );
}

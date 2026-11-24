import { ArrowLeft, ArrowRight, ChevronRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";

import { pageLocale } from "@/components/docs/page-locale";
import { ScrollRegions } from "@/components/docs/ScrollRegions";
import { TableOfContents } from "@/components/docs/TableOfContents";
import { localeInfo, locales, site, type Locale } from "@/content";
import { docsHref, documentedBuild, getDocGroup, getDocPage, getPrevNext, type DocSlug } from "@/content/docs/nav";
import { docsUi } from "@/content/docs/ui";

/** Per-page metadata: own title, description, canonical URL, the page in the other language, Open Graph. */
export function docMetadata(lang: Locale, slug: DocSlug): Metadata {
  const page = getDocPage(lang, slug);
  const ui = docsUi[lang];
  const url = docsHref(lang, slug);
  // The docs home is titled as the documentation itself; other pages go through the layout's template.
  const title = slug ? page.title : { absolute: ui.meta.homeTitle };
  const ogTitle = slug ? ui.meta.titleTemplate.replace("%s", page.title) : ui.meta.homeTitle;
  return {
    title,
    description: page.description,
    alternates: {
      canonical: url,
      languages: { id: docsHref("id", slug), en: docsHref("en", slug), "x-default": slug ? `/docs/${slug}` : "/docs" },
    },
    openGraph: {
      type: "article",
      siteName: site.name,
      title: ogTitle,
      description: page.description,
      url,
      locale: localeInfo[lang].ogLocale,
      alternateLocale: locales.filter((l) => l !== lang).map((l) => localeInfo[l].ogLocale),
    },
  };
}

/** Frame for every docs page: breadcrumb, title, lead, body, pager, and table of contents. */
export async function DocPage({ slug, children }: { slug: DocSlug; children: ReactNode }) {
  const lang = await pageLocale();
  const ui = docsUi[lang];
  const page = getDocPage(lang, slug);
  const group = getDocGroup(lang, slug);
  const { prev, next } = getPrevNext(lang, slug);
  // Next keeps recently visited pages mounted but hidden, so ids must be unique
  // per page. Heading ids follow the same rule across all page bodies of one language.
  const articleId = `doc-article-${slug || "introduction"}`;

  return (
    <div className="xl:grid xl:grid-cols-[minmax(0,1fr)_13rem] xl:gap-12">
      <div className="min-w-0">
        <nav aria-label={ui.breadcrumbLabel} className="mono-label-sm">
          <ol className="flex flex-wrap items-center gap-1.5 text-fg-subtle">
            <li>
              <Link href={docsHref(lang, "")} className="hover:text-fg">
                {ui.docs}
              </Link>
            </li>
            <li aria-hidden="true">
              <ChevronRight size={13} />
            </li>
            <li>{group.title}</li>
          </ol>
        </nav>

        <header className="mt-4 border-b border-line pb-8">
          <h1 className="text-[clamp(1.875rem,1.5rem+1.4vw,2.5rem)] leading-tight font-semibold tracking-[-0.03em]">
            {page.title}
          </h1>
          <p className="text-lead mt-4 max-w-2xl text-fg-muted">{page.description}</p>
          <p className="mono-label-sm mt-5 flex items-center gap-2.5 text-fg-subtle">
            <span aria-hidden="true" className="sq text-amber" />
            {ui.appliesTo.replace("{build}", documentedBuild.version).replace("{wazuh}", documentedBuild.wazuh)}
          </p>
        </header>

        <div className="mt-6 xl:hidden">
          <TableOfContents key={`compact-${slug}`} articleId={articleId} compact />
        </div>

        <article id={articleId} className="docs-prose mt-8">
          {children}
        </article>
        <ScrollRegions key={slug} articleId={articleId} />

        <nav aria-label={ui.pagerLabel} className="mt-16 grid gap-3 border-t border-line pt-8 sm:grid-cols-2">
          {prev ? (
            <Link
              href={docsHref(lang, prev.slug)}
              className="group rounded-[var(--radius-frame)] border border-line px-4 py-3.5 transition-colors hover:border-line-strong hover:bg-white/[0.02]"
            >
              <span className="flex items-center gap-1.5 text-xs text-fg-subtle">
                <ArrowLeft aria-hidden="true" size={13} /> {ui.previous}
              </span>
              <span className="mt-1 block font-medium text-fg group-hover:text-signal-soft">{prev.title}</span>
            </Link>
          ) : (
            <span aria-hidden="true" />
          )}
          {next ? (
            <Link
              href={docsHref(lang, next.slug)}
              className="group rounded-[var(--radius-frame)] border border-line px-4 py-3.5 text-right transition-colors hover:border-line-strong hover:bg-white/[0.02]"
            >
              <span className="flex items-center justify-end gap-1.5 text-xs text-fg-subtle">
                {ui.next} <ArrowRight aria-hidden="true" size={13} />
              </span>
              <span className="mt-1 block font-medium text-fg group-hover:text-signal-soft">{next.title}</span>
            </Link>
          ) : null}
        </nav>
      </div>

      <aside className="hidden xl:block">
        <div className="sticky top-[calc(var(--nav-height)+2.5rem)] max-h-[calc(100dvh-var(--nav-height)-4rem)] overflow-y-auto pb-6">
          <TableOfContents key={slug} articleId={articleId} />
        </div>
      </aside>
    </div>
  );
}

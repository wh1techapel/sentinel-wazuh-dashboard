import type { Locale } from "../types";
import { docGroups as en } from "./en/nav";
import { docGroups as id } from "./id/nav";
import type { DocSlug } from "./routes";

/**
 * Documentation structure in both languages: one source for the sidebar, page titles, metadata,
 * breadcrumbs, and previous/next links. The titles of each language live in en/nav.ts and
 * id/nav.ts; the slugs and URLs in routes.ts.
 */

export type DocPageMeta = {
  /** URL segment under /[lang]/docs; "" is the docs home. */
  slug: DocSlug;
  title: string;
  /** One sentence, used for <meta name="description"> and the page lead. */
  description: string;
};

export type DocGroup = { title: string; pages: DocPageMeta[] };

const groups: Record<Locale, DocGroup[]> = { en, id };

export function getDocGroups(lang: Locale): DocGroup[] {
  return groups[lang];
}

export function getDocPages(lang: Locale): DocPageMeta[] {
  return groups[lang].flatMap((group) => group.pages);
}

export function getDocPage(lang: Locale, slug: DocSlug): DocPageMeta {
  const page = getDocPages(lang).find((p) => p.slug === slug);
  if (!page) throw new Error(`Unknown docs page: ${lang}/${slug}`);
  return page;
}

export function getDocGroup(lang: Locale, slug: DocSlug): DocGroup {
  return groups[lang].find((group) => group.pages.some((p) => p.slug === slug)) ?? groups[lang][0];
}

export function getPrevNext(lang: Locale, slug: DocSlug) {
  const pages = getDocPages(lang);
  const i = pages.findIndex((p) => p.slug === slug);
  return {
    prev: i > 0 ? pages[i - 1] : null,
    next: i >= 0 && i < pages.length - 1 ? pages[i + 1] : null,
  };
}

/** The dashboard build this documentation was written and captured against (both languages). */
export const documentedBuild = {
  version: "2e59b5f-11",
  /** Commit of the public repository with the source of this build (same tree as 2e59b5f in the original repository). */
  upstreamCommit: "c56adad",
  wazuh: "4.14.8",
  capturedOn: "3 November 2026",
} as const;

export { docSlugs, docsHref, isDocSlug, type DocSlug } from "./routes";

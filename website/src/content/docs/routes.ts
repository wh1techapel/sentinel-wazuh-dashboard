import type { Locale } from "../types";

// Plain data and URL helpers for the documentation, with no copy attached: safe for client
// components and for src/proxy.ts. Titles live in en/nav.ts and id/nav.ts.

/** Every docs page, in reading order. "" is the docs home (Introduction). Both languages have all of them. */
export const docSlugs = [
  "",
  "how-it-works",
  "requirements",
  "setup-script",
  "installation",
  "configuration",
  "first-sign-in",
  "interface",
  "overview",
  "security-alerts",
  "attackers",
  "mitre-attack",
  "agents",
  "jagad",
  "reports",
  "settings",
  "troubleshooting",
  "faq",
  "api",
  "glossary",
  "status",
] as const;

export type DocSlug = (typeof docSlugs)[number];

export function isDocSlug(value: string): value is DocSlug {
  return (docSlugs as readonly string[]).includes(value);
}

/** /id/docs, /en/docs/installation, … */
export function docsHref(lang: Locale, slug: DocSlug): string {
  return slug ? `/${lang}/docs/${slug}` : `/${lang}/docs`;
}

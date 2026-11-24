import { NextResponse, type NextRequest } from "next/server";

import { isDocSlug } from "./content/docs/routes";
import { isFeatureSlug } from "./content/features";

/**
 * Three jobs, before any page renders.
 *
 * Every page lives under /id or /en. Addresses without a language send the visitor to the same
 * page in their language: "/" to the home page, "/docs" and "/docs/<page>" (older links, the 404
 * page) to the documentation.
 * 1. A choice made earlier with the language switch (cookie) wins.
 * 2. Otherwise the browser's language list (Accept-Language) decides: Indonesian first → /id.
 * 3. Anything else, including no header at all, gets /en.
 * The fragment (/#faq, /docs/faq#data) is kept by the browser across the redirect.
 *
 * Any other first segment (e.g. /about) is not a page. Left alone it would reach app/[lang] as a
 * language, and a root layout cannot render its own 404; so it is rewritten to a path that matches
 * no route, which renders app/global-not-found.tsx with status 404. The same goes for a feature or
 * docs page that does not exist (/id/features/xyz, /en/docs/xyz): those routes are prerendered per
 * known slug, and an unknown one would otherwise stream a 200 before the page can say "not found".
 * Keep the cookie name in sync with localeCookie in src/content/locale.ts.
 */
const COOKIE = "sentinel_lang";

type Locale = "id" | "en";

function fromAcceptLanguage(header: string | null): Locale {
  if (!header) return "en";
  const ranked = header
    .split(",")
    .map((part, order) => {
      const [tag = "", ...params] = part.trim().split(";");
      const q = params.map((p) => p.trim()).find((p) => p.startsWith("q="));
      const weight = q === undefined ? 1 : Number.parseFloat(q.slice(2));
      return { lang: tag.trim().toLowerCase().split("-")[0], weight: Number.isFinite(weight) ? weight : 0, order };
    })
    .filter((entry) => entry.lang && entry.weight > 0)
    .sort((a, b) => b.weight - a.weight || a.order - b.order);
  for (const { lang } of ranked) {
    // "in" is the old ISO code for Indonesian that some systems still send.
    if (lang === "id" || lang === "in") return "id";
    if (lang === "en") return "en";
  }
  return "en";
}

/** 307 to `path` under the visitor's language; personal, so never cached. */
function toVisitorLanguage(request: NextRequest, path: string) {
  const saved = request.cookies.get(COOKIE)?.value;
  const locale: Locale = saved === "id" || saved === "en" ? saved : fromAcceptLanguage(request.headers.get("accept-language"));
  const url = request.nextUrl.clone();
  url.pathname = `/${locale}${path}`;
  const response = NextResponse.redirect(url, 307);
  response.headers.set("Vary", "Accept-Language, Cookie");
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}

function notFound(request: NextRequest) {
  const missing = request.nextUrl.clone();
  missing.pathname = "/id/404";
  return NextResponse.rewrite(missing);
}

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (pathname === "/") return toVisitorLanguage(request, "");

  const [, root = "", section, slug] = pathname.split("/");
  if (root === "id" || root === "en") {
    const unknownFeature = section === "features" && (!slug || !isFeatureSlug(slug));
    const unknownDoc = section === "docs" && slug !== undefined && !isDocSlug(slug);
    return unknownFeature || unknownDoc ? notFound(request) : NextResponse.next();
  }
  if (root === "docs") {
    const page = section ?? "";
    if (slug === undefined && isDocSlug(page)) return toVisitorLanguage(request, page ? `/docs/${page}` : "/docs");
  }
  return notFound(request);
}

export const config = {
  // Every page request; static files and build assets skip the proxy.
  matcher: ["/((?!_next/|media/|brand/|icon\\.svg|opengraph-image).*)"],
};

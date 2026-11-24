import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";

import { DocumentChrome } from "@/components/layout/DocumentChrome";
import { getDictionary, isLocale, localeInfo, locales, site } from "@/content";
import { fontClasses } from "../fonts";
import "../globals.css";

// Root layout of every page in each language (/id, /en): home, feature pages and the documentation
// (app/[lang]/docs). "/" and "/docs…" are redirected here by src/proxy.ts. Any other first segment
// (e.g. /xyz) is not a language: notFound() below sends it to app/global-not-found.tsx.
export function generateStaticParams() {
  return locales.map((lang) => ({ lang }));
}

export async function generateMetadata({ params }: LayoutProps<"/[lang]">): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return { metadataBase: new URL(site.url) };
  const t = getDictionary(lang);
  const other = locales.filter((l) => l !== lang);
  return {
    metadataBase: new URL(site.url),
    title: t.meta.title,
    description: t.meta.description,
    applicationName: site.name,
    alternates: {
      canonical: `/${lang}`,
      languages: { id: "/id", en: "/en", "x-default": "/" },
    },
    openGraph: {
      type: "website",
      siteName: site.name,
      title: t.meta.ogTitle,
      description: t.meta.description,
      url: `/${lang}`,
      locale: localeInfo[lang].ogLocale,
      alternateLocale: other.map((l) => localeInfo[l].ogLocale),
    },
    twitter: {
      card: "summary_large_image",
      title: t.meta.ogTitle,
      description: t.meta.description,
    },
  };
}

export const viewport: Viewport = {
  themeColor: "#070c18",
  colorScheme: "dark",
};

export default async function LangLayout({ children, params }: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const t = getDictionary(lang);
  return (
    <html lang={localeInfo[lang].htmlLang} data-scroll-behavior="smooth" className={fontClasses}>
      <body className="min-h-dvh">
        <DocumentChrome skipLabel={t.a11y.skipToContent} />
        {children}
      </body>
    </html>
  );
}

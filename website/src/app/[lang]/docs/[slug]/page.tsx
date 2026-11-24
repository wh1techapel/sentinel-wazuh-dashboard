import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { DocPage, docMetadata } from "@/components/docs/DocPage";
import { isLocale, locales } from "@/content";
import { docSlugs, isDocSlug } from "@/content/docs/nav";
import { docBodies } from "@/content/docs/pages";

// Every page except the docs home, prerendered per language. An unknown slug never reaches this
// route: src/proxy.ts answers it with the 404 page (a partially prerendered route would stream 200).
export function generateStaticParams() {
  return locales.flatMap((lang) => docSlugs.filter(Boolean).map((slug) => ({ lang, slug })));
}

export async function generateMetadata({ params }: PageProps<"/[lang]/docs/[slug]">): Promise<Metadata> {
  const { lang, slug } = await params;
  return isLocale(lang) && isDocSlug(slug) && slug ? docMetadata(lang, slug) : {};
}

export default async function DocsArticle({ params }: PageProps<"/[lang]/docs/[slug]">) {
  const { lang, slug } = await params;
  if (!isLocale(lang) || !isDocSlug(slug) || !slug) notFound();
  const Body = docBodies[lang][slug];
  return (
    <DocPage slug={slug}>
      <Body />
    </DocPage>
  );
}

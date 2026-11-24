import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { DocPage, docMetadata } from "@/components/docs/DocPage";
import { isLocale } from "@/content";
import { docBodies } from "@/content/docs/pages";

export async function generateMetadata({ params }: PageProps<"/[lang]/docs">): Promise<Metadata> {
  const { lang } = await params;
  return isLocale(lang) ? docMetadata(lang, "") : {};
}

/** Docs home: the Introduction page. */
export default async function DocsHome({ params }: PageProps<"/[lang]/docs">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const Body = docBodies[lang][""];
  return (
    <DocPage slug="">
      <Body />
    </DocPage>
  );
}

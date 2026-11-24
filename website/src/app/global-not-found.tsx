import type { Metadata } from "next";

import { ButtonLink } from "@/components/ui/ButtonLink";
import { Wordmark } from "@/components/ui/Wordmark";
import { getDictionary, site } from "@/content";
import { fontClasses } from "./fonts";
import "./globals.css";

// 404 for any unmatched URL. It sits outside app/[lang] (src/proxy.ts sends unknown addresses here
// before a language is known), so it renders its own document and speaks both languages; "/" and
// "/docs" take the visitor to the home page or the docs in their language.
const idText = getDictionary("id").notFound;
const enText = getDictionary("en").notFound;

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: `${idText.title} · ${enText.title}`,
  robots: { index: false },
};

export default function GlobalNotFound() {
  return (
    <html lang="id" className={fontClasses}>
      <body className="min-h-dvh">
        <main id="main" className="container-page flex min-h-dvh flex-col justify-center py-16">
          <Wordmark className="w-[132px]" eager />
          <p className="mono-label mt-12 flex items-center gap-2.5 text-fg-subtle">
            <span aria-hidden="true" className="sq text-amber" />
            Error 404
          </p>
          <h1 className="mt-3 text-[clamp(2rem,1.5rem+2vw,3rem)] leading-tight font-semibold tracking-[-0.03em]">
            {idText.title}
          </h1>
          <p className="text-lead mt-4 max-w-xl text-fg-muted">{idText.body}</p>
          <div lang="en" className="mt-8 border-t border-line pt-6">
            <p className="text-lg font-semibold text-fg">{enText.title}</p>
            <p className="mt-2 max-w-xl text-fg-muted">{enText.body}</p>
          </div>
          <div className="mt-8 flex flex-wrap gap-3">
            {/* Plain links: "/" goes through the proxy to the visitor's language. */}
            <ButtonLink href="/">
              {idText.home} <span lang="en">· {enText.home}</span>
            </ButtonLink>
            <ButtonLink href="/docs" variant="secondary">
              {idText.docs} <span lang="en">· {enText.docs}</span>
            </ButtonLink>
          </div>
        </main>
      </body>
    </html>
  );
}

import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { featurePath, featureSlugs, isFeatureSlug } from "@/components/features/meta";
import { SiteShell } from "@/components/layout/SiteShell";
import { RevealObserver } from "@/components/motion/RevealObserver";
import { FeatureDetail } from "@/components/sections/FeatureDetail";
import { getDictionary, isLocale, localeInfo, locales, mailto } from "@/content";

export function generateStaticParams() {
  return locales.flatMap((lang) => featureSlugs.map((slug) => ({ lang, slug })));
}

export async function generateMetadata({ params }: PageProps<"/[lang]/features/[slug]">): Promise<Metadata> {
  const { lang, slug } = await params;
  if (!isLocale(lang) || !isFeatureSlug(slug)) return {};
  const page = getDictionary(lang).featurePages.pages[slug];
  return {
    title: `${page.title} · SENTINEL`,
    description: page.description,
    alternates: {
      canonical: featurePath(lang, slug),
      languages: { id: featurePath("id", slug), en: featurePath("en", slug) },
    },
    openGraph: {
      title: `${page.title} · SENTINEL`,
      description: page.description,
      url: featurePath(lang, slug),
      locale: localeInfo[lang].ogLocale,
    },
  };
}

export default async function FeaturePage({ params }: PageProps<"/[lang]/features/[slug]">) {
  const { lang, slug } = await params;
  if (!isLocale(lang) || !isFeatureSlug(slug)) notFound();
  const t = getDictionary(lang);
  return (
    <>
      <SiteShell lang={lang}>
        <main id="main" tabIndex={-1} className="outline-none">
          <FeatureDetail
            lang={lang}
            slug={slug}
            features={t.features}
            featurePages={t.featurePages}
            demoHref={mailto(t.mail.demo)}
          />
        </main>
      </SiteShell>
      <RevealObserver />
    </>
  );
}

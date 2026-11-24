import { ArrowLeft, ArrowRight } from "lucide-react";
import Image from "next/image";

import { featureMeta, featureNumber, featurePath } from "@/components/features/meta";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { sectionIds, type Dictionary, type FeatureSlug, type Locale } from "@/content";
import { docsHref } from "@/content/docs/routes";
import { introDelay, reveal, revealGroup, revealItem } from "@/lib/motion";

type Props = {
  lang: Locale;
  slug: FeatureSlug;
  features: Dictionary["features"];
  featurePages: Dictionary["featurePages"];
  demoHref: string;
};

/**
 * One feature on its own page, shaped like a product directory page: back link, where it sits in
 * the dashboard menu, title and claim, three short paragraphs, the real screen, then the other
 * features. Short enough to read in one sitting.
 */
export function FeatureDetail({ lang, slug, features, featurePages, demoHref }: Props) {
  const page = featurePages.pages[slug];
  const meta = featureMeta[slug];
  const summary = features.items.find((item) => item.slug === slug);
  const others = features.items.filter((item) => item.slug !== slug);
  return (
    <article className="pb-20 pt-[calc(var(--nav-height)+2.5rem)] md:pb-28 md:pt-[calc(var(--nav-height)+4rem)]">
      <div className="container-page">
        <a
          href={`/${lang}#${sectionIds.features}`}
          className="intro group mono-label inline-flex min-h-11 items-center gap-2 text-fg-muted transition-colors hover:text-amber"
          style={introDelay(40)}
        >
          <ArrowLeft aria-hidden="true" size={15} className="transition-transform duration-200 ease-[var(--ease-out)] group-hover:-translate-x-0.5" />
          {featurePages.back}
        </a>

        <div className="mt-8 grid gap-10 lg:grid-cols-12 lg:gap-16">
          <header className="lg:col-span-5">
            <p className="intro mono-label flex items-center gap-2.5 text-fg-subtle" style={introDelay(100)}>
              <span aria-hidden="true" className="sq text-amber" />
              {featurePages.label} {featureNumber(slug)} · {summary?.group}
            </p>
            <h1 className="intro text-heading mt-6" style={introDelay(180)}>
              {page.title}
            </h1>
            <p className="intro mt-5 text-[clamp(1.25rem,1.05rem+0.8vw,1.625rem)] leading-snug text-fg-muted" style={introDelay(260)}>
              {page.claim}
            </p>
          </header>

          <div className="lg:col-span-7 lg:pt-14">
            <div className="prose-flow intro" style={introDelay(340)}>
              {page.paragraphs.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
            </div>
            <div className="intro mt-9 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center" style={introDelay(420)}>
              <ButtonLink href={demoHref} size="lg">
                {featurePages.demo}
              </ButtonLink>
              <ButtonLink href={docsHref(lang, meta.docs)} variant="secondary" size="lg" className="group">
                {featurePages.docs}
                <ArrowRight
                  aria-hidden="true"
                  size={15}
                  className="transition-transform duration-200 ease-[var(--ease-out)] group-hover:translate-x-1"
                />
              </ButtonLink>
            </div>
          </div>
        </div>

        <figure className="intro-frame mt-14 md:mt-16" style={introDelay(500)}>
          <Image
            src={meta.image}
            alt={page.imageAlt}
            sizes="(min-width: 1360px) 1280px, 100vw"
            quality={90}
            priority
            className="h-auto w-full rounded-[var(--radius-frame)] border border-line-strong"
          />
          <figcaption className="mt-3 text-xs leading-relaxed text-fg-subtle">{page.imageCaption}</figcaption>
        </figure>

        <nav aria-labelledby="other-features" className="mt-16 md:mt-24">
          <h2 id="other-features" className="mono-label flex items-center gap-2.5 text-fg-subtle" {...reveal("fade")}>
            <span aria-hidden="true" className="sq text-amber" />
            {featurePages.others}
          </h2>
          <ul className="mt-6 grid gap-px border border-line bg-line sm:grid-cols-2 lg:grid-cols-4" {...revealGroup(70)}>
            {others.map((item, i) => (
              <li key={item.slug} className="bg-ink" {...revealItem("up", i)}>
                <a
                  href={featurePath(lang, item.slug)}
                  className="group flex h-full flex-col gap-2 p-5 transition-colors hover:bg-white/[0.03]"
                >
                  <span className="mono-label-sm text-fg-subtle">
                    <span className="text-amber">{featureNumber(item.slug)}</span> · {item.group}
                  </span>
                  <span className="flex items-center justify-between gap-3 font-semibold text-fg transition-colors group-hover:text-amber">
                    {item.title}
                    <ArrowRight aria-hidden="true" size={15} className="shrink-0 transition-transform duration-200 ease-[var(--ease-out)] group-hover:translate-x-1" />
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </article>
  );
}


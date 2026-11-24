import { ArrowRight, BookOpen } from "lucide-react";

import { featureNumber, featurePath } from "@/components/features/meta";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { sectionIds, type Dictionary, type Locale } from "@/content";
import { docsHref } from "@/content/docs/routes";
import { revealGroup, revealItem } from "@/lib/motion";

type Props = { features: Dictionary["features"]; lang: Locale };

const card =
  "relative flex h-full flex-col bg-ink-raised p-6 transition-colors duration-[var(--dur-micro)] hover:bg-[#0e1a30] has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-offset-[-2px] has-[a:focus-visible]:outline-signal-soft md:p-8";
// The title link stretches over the whole card, so the card is one large target with a short accessible name.
const stretched = "after:absolute after:inset-0 focus-visible:outline-none";

/**
 * One card per feature: its place in the dashboard menu, a short claim and one sentence, and a link
 * to the feature's own page (like a product directory). The last card opens the technical docs.
 */
export function Features({ features, lang }: Props) {
  return (
    <section
      id={sectionIds.features}
      aria-labelledby="features-title"
      className="border-t border-line bg-ink-raised py-20 md:py-28"
    >
      <div className="container-page">
        <SectionHeader id="features-title" eyebrow={features.eyebrow} title={features.title} lead={features.lead} />

        <ul className="mt-12 grid gap-px border border-line bg-line md:mt-16 md:grid-cols-2 lg:grid-cols-3" {...revealGroup(80)}>
          {features.items.map((item, i) => (
            <li key={item.slug} className={`group ${card}`} {...revealItem("up", i)}>
              <p className="mono-label-sm text-fg-subtle">
                <span className="text-amber">{featureNumber(item.slug)}</span> · {item.group}
              </p>
              <h3 className="mt-5 text-xl leading-snug font-semibold tracking-[-0.02em] text-fg">
                <a href={featurePath(lang, item.slug)} className={stretched}>
                  {item.title}
                </a>
              </h3>
              <p className="mt-3 flex-1 leading-[1.7] text-fg-muted">{item.body}</p>
              <span aria-hidden="true" className="mono-label mt-7 inline-flex items-center gap-2 text-fg transition-colors group-hover:text-amber">
                {features.more}
                <ArrowRight size={15} className="transition-transform duration-200 ease-[var(--ease-out)] group-hover:translate-x-1" />
              </span>
            </li>
          ))}
          <li className={`group ${card}`} {...revealItem("up", features.items.length)}>
            <p className="mono-label-sm text-fg-subtle">
              <BookOpen aria-hidden="true" size={14} className="-mt-0.5 inline text-amber" /> · Docs
            </p>
            <h3 className="mt-5 text-xl leading-snug font-semibold tracking-[-0.02em] text-fg">
              {/* A full navigation on purpose: see hrefFor() in Navbar. */}
              <a href={docsHref(lang, "")} className={stretched}>
                {features.docsCard.title}
              </a>
            </h3>
            <p className="mt-3 flex-1 leading-[1.7] text-fg-muted">{features.docsCard.body}</p>
            <span aria-hidden="true" className="mono-label mt-7 inline-flex items-center gap-2 text-fg transition-colors group-hover:text-amber">
              {features.docsCard.label}
              <ArrowRight size={15} className="transition-transform duration-200 ease-[var(--ease-out)] group-hover:translate-x-1" />
            </span>
          </li>
        </ul>
      </div>
    </section>
  );
}

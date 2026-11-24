import { ArrowRight } from "lucide-react";

import { ButtonLink } from "@/components/ui/ButtonLink";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { sectionIds, type Dictionary } from "@/content";
import { reveal, revealGroup, revealItem } from "@/lib/motion";

type Props = { forSchool: Dictionary["forSchool"]; demoHref: string };

/**
 * The education edition. Three steps a class follows (accounts, synthetic Attack Replay exercises,
 * teacher review), an honest note (synthetic replay; SENTINEL still only organizes Wazuh alerts),
 * and one call to action. Same patterns as HowItWorks (numbered steps) and Audience (amber note).
 */
export function ForSchool({ forSchool, demoHref }: Props) {
  return (
    <section
      id={sectionIds.forSchool}
      aria-labelledby="for-school-title"
      className="border-t border-line bg-ink-raised py-20 md:py-28"
    >
      <div className="container-page">
        <SectionHeader
          id="for-school-title"
          eyebrow={forSchool.eyebrow}
          title={forSchool.title}
          lead={forSchool.lead}
        />

        <ol className="mt-12 grid gap-px border border-line bg-line md:mt-16 md:grid-cols-3" {...revealGroup(110)}>
          {forSchool.points.map((point, i) => (
            <li key={point.title} className="bg-ink-raised p-6 md:p-8" {...revealItem("up", i)}>
              <span
                aria-hidden="true"
                className="flex size-8 items-center justify-center border border-amber/50 font-mono text-sm text-amber"
              >
                {i + 1}
              </span>
              <h3 className="mt-5 text-xl leading-snug font-semibold tracking-[-0.02em] text-fg">{point.title}</h3>
              <p className="mt-3 leading-[1.7] text-fg-muted">{point.body}</p>
            </li>
          ))}
        </ol>

        <div className="mt-10 flex flex-col gap-8 md:mt-12 lg:flex-row lg:items-center lg:justify-between lg:gap-12">
          <aside className="border-l-2 border-amber bg-white/[0.025] px-6 py-5 lg:max-w-2xl" {...reveal("up", 150)}>
            <p className="leading-relaxed text-fg-muted">{forSchool.note}</p>
          </aside>
          <div className="shrink-0" {...reveal("up", 200)}>
            <ButtonLink href={demoHref} size="lg" className="group">
              {forSchool.cta}
              <ArrowRight
                aria-hidden="true"
                size={16}
                className="transition-transform duration-200 ease-[var(--ease-out)] group-hover:translate-x-0.5"
              />
            </ButtonLink>
          </div>
        </div>
      </div>
    </section>
  );
}

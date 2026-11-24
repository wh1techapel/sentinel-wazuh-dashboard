import { ArrowRight, Play } from "lucide-react";
import Image from "next/image";

import { ButtonLink } from "@/components/ui/ButtonLink";
import { Wordmark } from "@/components/ui/Wordmark";
import { sectionIds, type Dictionary } from "@/content";
import { introDelay } from "@/lib/motion";

type Props = { hero: Dictionary["hero"] };

// Load sequence (ms): label, headline, lead, actions, then who it is built on and by.
const timing = { eyebrow: 60, title: 160, lead: 560, actions: 680, points: 780, credits: 900 };

/** The last character of the headline is a full stop: it takes the signal colour. */
function splitStop(line: string): [string, string] {
  return line.endsWith(".") ? [line.slice(0, -1), "."] : [line, ""];
}

/**
 * The first screen says three things only: the promise, one sentence on what SENTINEL is, and where
 * to go next (the film right below, or how it works). Product footage lives in the film and in
 * "How it works", so nothing here competes with the text.
 */
export function Hero({ hero }: Props) {
  const { partnership, school } = hero;
  const [line2, stop] = splitStop(hero.titleLines[1]);
  return (
    <section
      id="top"
      aria-labelledby="hero-title"
      className="relative overflow-hidden pb-14 pt-[calc(var(--nav-height)+3rem)] md:pb-20 md:pt-[calc(var(--nav-height)+5.5rem)]"
    >
      <div aria-hidden="true" className="dot-field" />

      <div className="container-page relative">
        <div className="max-w-4xl">
          <p className="intro mono-label flex items-center gap-2.5 text-fg-muted" style={introDelay(timing.eyebrow)}>
            <span aria-hidden="true" className="sq signal-breathe text-amber" />
            {hero.eyebrow}
          </p>

          <h1 id="hero-title" className="scan-title text-display mt-7" style={introDelay(timing.title)}>
            <span className="scan-title__text block">
              <span className="block">{hero.titleLines[0]}</span>
              <span className="block text-fg-muted">
                {line2}
                {stop ? <span className="text-amber">{stop}</span> : null}
              </span>
            </span>
            <span aria-hidden="true" className="scan-title__line" />
          </h1>

          <p className="intro text-lead mt-8 max-w-2xl text-fg-muted" style={introDelay(timing.lead)}>
            {hero.lead}
          </p>

          <div className="intro mt-10 flex flex-wrap items-center gap-x-8 gap-y-4" style={introDelay(timing.actions)}>
            <ButtonLink href={`#${sectionIds.film}`} size="lg">
              <Play aria-hidden="true" size={15} className="-ml-0.5" />
              {hero.primaryCta}
            </ButtonLink>
            <ButtonLink href={`#${sectionIds.how}`} variant="ghost" className="group">
              {hero.secondaryCta}
              <ArrowRight
                aria-hidden="true"
                size={15}
                className="transition-transform duration-200 ease-[var(--ease-out)] group-hover:translate-x-1"
              />
            </ButtonLink>
          </div>
        </div>

        {/* Three short lines, each a whole sentence. */}
        <ol className="intro mt-14 grid gap-px border-y border-line bg-line md:mt-16 md:grid-cols-3" style={introDelay(timing.points)}>
          {hero.points.map((point, i) => (
            <li key={point} className="flex gap-4 bg-ink py-5 md:px-6 md:first:pl-0">
              <span aria-hidden="true" className="mono-label-sm pt-1 text-amber">
                {String(i + 1).padStart(2, "0")}
              </span>
              <span className="leading-relaxed text-fg-muted">{point}</span>
            </li>
          ))}
        </ol>

        {/* Who it is built on, and who builds it: one quiet line, not a spec sheet. */}
        <div
          className="intro mt-10 flex flex-col gap-8 md:mt-12 md:flex-row md:items-center md:justify-between md:gap-12"
          style={introDelay(timing.credits)}
        >
          <div className="min-w-0">
            <div role="img" aria-label={partnership.label} className="flex items-center gap-4">
              <Wordmark className="w-[118px] sm:w-[140px]" alt={partnership.sentinelAlt} />
              <span aria-hidden="true" className="text-xl font-light text-fg-subtle">
                ×
              </span>
              <Image
                src="/brand/wazuh-wordmark.svg"
                alt={partnership.wazuhAlt}
                width={753}
                height={154}
                unoptimized
                className="h-auto w-[78px] sm:w-[92px]"
              />
            </div>
            <p className="mt-3 max-w-lg text-sm leading-relaxed text-fg-subtle">{partnership.note}</p>
          </div>
          <div className="flex shrink-0 items-center gap-4">
            <p className="mono-label-sm max-w-[9rem] text-fg-subtle">{school.label}</p>
            <Image
              src="/brand/smk-telkom-purwokerto-reversed.png"
              alt={school.logoAlt}
              width={419}
              height={120}
              unoptimized
              className="h-auto w-[116px]"
            />
          </div>
        </div>
      </div>
    </section>
  );
}

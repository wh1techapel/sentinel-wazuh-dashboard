import { SectionHeader } from "@/components/ui/SectionHeader";
import { sectionIds, type Dictionary } from "@/content";
import { revealGroup, revealItem } from "@/lib/motion";

type Props = { why: Dictionary["why"] };

/** The problem in two moves: one statement sentence, then one paragraph that explains it. */
export function Why({ why }: Props) {
  return (
    <section id={sectionIds.why} aria-labelledby="why-title" className="py-20 md:py-28">
      <div className="container-page grid gap-10 lg:grid-cols-12 lg:gap-16">
        <div className="lg:col-span-5">
          <SectionHeader id="why-title" eyebrow={why.eyebrow} title={why.title} layout="stack" />
        </div>
        <div className="lg:col-span-7 lg:pt-12" {...revealGroup(140)}>
          <p className="text-[clamp(1.375rem,1.1rem+1vw,1.75rem)] leading-snug font-medium tracking-[-0.02em] text-balance text-fg" {...revealItem("up", 0)}>
            {why.statement}
          </p>
          <div className="prose-flow mt-7">
            <p className="!text-fg-muted" {...revealItem("up", 1)}>
              {why.body}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

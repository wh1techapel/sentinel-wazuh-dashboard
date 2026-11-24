import { ArrowRight } from "lucide-react";

import { ButtonLink } from "@/components/ui/ButtonLink";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { sectionIds, type Dictionary } from "@/content";
import { reveal, revealGroup, revealItem } from "@/lib/motion";

type Props = { audience: Dictionary["audience"] };

/** Who SENTINEL is for, where it runs, and an honest note on its status. */
export function Audience({ audience }: Props) {
  return (
    <section id={sectionIds.audience} aria-labelledby="audience-title" className="border-t border-line py-20 md:py-28">
      <div className="container-page grid gap-12 lg:grid-cols-12 lg:gap-16">
        <div className="lg:col-span-5">
          <SectionHeader id="audience-title" eyebrow={audience.eyebrow} title={audience.title} layout="stack" />
          <aside className="mt-10 border-l-2 border-amber bg-white/[0.025] px-6 py-5" {...reveal("up", 150)}>
            <h3 className="font-semibold text-fg">{audience.status.title}</h3>
            <p className="mt-2 leading-relaxed text-fg-muted">{audience.status.body}</p>
          </aside>
        </div>

        <div className="lg:col-span-7 lg:pt-12">
          <div className="prose-flow" {...revealGroup(120)}>
            {audience.paragraphs.map((paragraph, i) => (
              <p key={paragraph} {...revealItem("up", i)}>
                {paragraph}
              </p>
            ))}
          </div>
          <ul className="mt-8 flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:gap-x-8" {...reveal("fade", 200)}>
            {audience.links.map((link) => (
              <li key={link.href}>
                {/* Plain links into the docs: a full navigation (see hrefFor() in Navbar). */}
                <ButtonLink href={link.href} variant="ghost" className="group">
                  {link.label}
                  <ArrowRight
                    aria-hidden="true"
                    size={15}
                    className="transition-transform duration-200 ease-[var(--ease-out)] group-hover:translate-x-1"
                  />
                </ButtonLink>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

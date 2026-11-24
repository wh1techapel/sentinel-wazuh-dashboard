import { ArrowRight } from "lucide-react";

import { ButtonLink } from "@/components/ui/ButtonLink";
import { sectionIds, site, type Dictionary } from "@/content";
import { reveal, revealGroup, revealItem } from "@/lib/motion";

type Props = {
  contact: Dictionary["contact"];
  demoHref: string;
  contactHref: string;
};

/** The closing invitation: one question, one paragraph, two ways to reach the team. */
export function Contact({ contact, demoHref, contactHref }: Props) {
  return (
    <section
      id={sectionIds.contact}
      aria-labelledby="contact-title"
      className="relative overflow-hidden border-t border-line bg-ink-raised py-20 md:py-28"
    >
      <div aria-hidden="true" className="dot-field opacity-70" />
      <div className="container-page relative">
        <div className="max-w-3xl" {...revealGroup(110)}>
          <p className="mono-label flex items-center gap-2.5 text-fg-subtle" {...revealItem("fade", 0)}>
            <span aria-hidden="true" className="sq text-amber" />
            {contact.eyebrow}
          </p>
          <h2 id="contact-title" className="text-hero mt-6 text-balance" {...revealItem("wipe", 1)}>
            {contact.title}
          </h2>
          <p className="text-lead mt-7 max-w-2xl text-fg-muted" {...revealItem("up", 2)}>
            {contact.body}
          </p>
          <div className="mt-10 flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-4" {...revealItem("up", 3)}>
            <ButtonLink href={demoHref} size="lg" className="group">
              {contact.primary}
              <ArrowRight
                aria-hidden="true"
                size={16}
                className="transition-transform duration-200 ease-[var(--ease-out)] group-hover:translate-x-0.5"
              />
            </ButtonLink>
            <ButtonLink href={contactHref} variant="secondary" size="lg">
              {contact.secondary}
            </ButtonLink>
          </div>
          <p className="mt-8 text-fg-subtle" {...reveal("fade", 300)}>
            {contact.emailPrefix}{" "}
            <a
              href={contactHref}
              className="break-all text-fg underline decoration-line-strong underline-offset-4 transition-colors hover:text-amber hover:decoration-amber"
            >
              {site.contactEmail}
            </a>
          </p>
        </div>
      </div>
    </section>
  );
}

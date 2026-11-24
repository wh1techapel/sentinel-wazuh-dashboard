import { Accordion } from "@/components/motion/Accordion";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { sectionIds, site, type Dictionary } from "@/content";
import { reveal } from "@/lib/motion";

type Props = {
  faq: Dictionary["faq"];
  contactHref: string;
};

export function FAQ({ faq, contactHref }: Props) {
  return (
    <section id={sectionIds.faq} aria-labelledby="faq-title" className="border-t border-line py-20 md:py-28">
      <div className="container-page grid gap-12 lg:grid-cols-12 lg:gap-16">
        <div className="lg:col-span-4">
          <div className="lg:sticky lg:top-[calc(var(--nav-height)+3rem)]">
            <SectionHeader id="faq-title" eyebrow={faq.eyebrow} title={faq.title} lead={faq.lead} layout="stack" />
            <p className="mt-6" {...reveal("fade", 300)}>
              <a
                href={contactHref}
                className="break-all text-amber underline decoration-amber/40 underline-offset-4 transition-[text-decoration-color] duration-[var(--dur-micro)] hover:decoration-amber"
              >
                {site.contactEmail}
              </a>
            </p>
          </div>
        </div>

        <div className="lg:col-span-8">
          <Accordion items={faq.items} />
        </div>
      </div>
    </section>
  );
}

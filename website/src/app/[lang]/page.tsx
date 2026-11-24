import { notFound } from "next/navigation";

import { SiteShell } from "@/components/layout/SiteShell";
import { RevealObserver } from "@/components/motion/RevealObserver";
import { Audience } from "@/components/sections/Audience";
import { Contact } from "@/components/sections/Contact";
import { FAQ } from "@/components/sections/FAQ";
import { Features } from "@/components/sections/Features";
import { Film } from "@/components/sections/Film";
import { ForSchool } from "@/components/sections/ForSchool";
import { Hero } from "@/components/sections/Hero";
import { HowItWorks } from "@/components/sections/HowItWorks";
import { Why } from "@/components/sections/Why";
import { film, getDictionary, isLocale, localeInfo, mailto, site } from "@/content";

export default async function Home({ params }: PageProps<"/[lang]">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const t = getDictionary(lang);
  const demoHref = mailto(t.mail.demo);
  const contactHref = mailto(t.mail.contact);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: site.name,
    description: t.meta.description,
    applicationCategory: "SecurityApplication",
    operatingSystem: "Linux (Ubuntu Server)",
    inLanguage: localeInfo[lang].htmlLang,
    url: new URL(`/${lang}`, site.url).toString(),
    video: {
      "@type": "VideoObject",
      name: t.film.title,
      description: t.film.body,
      thumbnailUrl: new URL(film.poster, site.url).toString(),
      contentUrl: new URL(film.mp4, site.url).toString(),
      uploadDate: "2026-11-11",
      duration: "PT1M32S",
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
        }}
      />
      <SiteShell lang={lang} home>
        <main id="main" tabIndex={-1} className="outline-none">
          {/* Story order: the promise, the film, the problem, how it works, what you get, who it is for, the school edition, questions, contact. */}
          <Hero hero={t.hero} />
          <Film film={t.film} languageNames={t.language.names} lang={lang} />
          <Why why={t.why} />
          <HowItWorks how={t.how} />
          <Features features={t.features} lang={lang} />
          <Audience audience={t.audience} />
          <ForSchool forSchool={t.forSchool} demoHref={demoHref} />
          <FAQ faq={t.faq} contactHref={contactHref} />
          <Contact contact={t.contact} demoHref={demoHref} contactHref={contactHref} />
        </main>
      </SiteShell>
      <RevealObserver />
    </>
  );
}

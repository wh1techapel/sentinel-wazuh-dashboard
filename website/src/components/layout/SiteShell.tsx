import type { ReactNode } from "react";

import { Footer } from "@/components/sections/Footer";
import { SmoothAnchors } from "@/components/motion/SmoothAnchors";
import { Navbar, type LanguageSwitch } from "@/components/sections/Navbar";
import { getDictionary, localeInfo, locales, mailto, type Locale } from "@/content";

type Props = {
  children: ReactNode;
  /** Language of the page and its chrome. */
  lang: Locale;
  /** True on the home page (/id, /en): section links stay on the page. */
  home?: boolean;
  /**
   * In-page links ("#section") scroll with the eased curve of lib/scroll (home and feature pages).
   * The documentation passes false and keeps the browser's own anchor jumps.
   */
  easedScroll?: boolean;
};

/**
 * The frame every page shares: global header, the page, global footer.
 * The header reads the current route itself (active link, solid background,
 * where the wordmark points, the same page in the other language), so pages
 * pass only their language.
 */
export function SiteShell({ children, lang, home = false, easedScroll = true }: Props) {
  const t = getDictionary(lang);
  // Section links from other pages go to the home page of the same language.
  const homeBase = `/${lang}`;
  const languages: LanguageSwitch = {
    label: t.language.label,
    current: lang,
    items: locales.map((l) => ({ lang: l, short: localeInfo[l].short, name: t.language.names[l] })),
  };
  return (
    <>
      <Navbar nav={t.nav} a11y={t.a11y} demoHref={mailto(t.mail.demo)} homeBase={homeBase} languages={languages} />
      {children}
      <Footer
        footer={t.footer}
        footerNavLabel={t.a11y.footerNav}
        contactHref={mailto(t.mail.contact)}
        home={home}
        homeBase={homeBase}
      />
      {easedScroll ? <SmoothAnchors /> : null}
    </>
  );
}

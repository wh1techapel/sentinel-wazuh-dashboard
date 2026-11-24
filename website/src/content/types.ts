/**
 * Shape of all user-facing copy on the home page and in the shared chrome.
 * Every language (id, en) implements the same type, so components never
 * hard-code text. The documentation keeps its own copy in content/docs/{id,en}.
 */

export type Locale = "id" | "en";

export type Status = "available" | "labTested" | "inDevelopment" | "planned";

export type Severity = "critical" | "high" | "medium";

/**
 * Primary navigation entries.
 * - section: a part of the home page. On the home page it scrolls there; from
 *   any other page it opens the home page of the same language (/id#id, /en#id).
 * - route: a page of its own (e.g. /id/docs). It is the current page for its
 *   path and everything below it, and never takes part in section tracking.
 */
export type NavItem =
  | { kind: "section"; label: string; id: string }
  | { kind: "route"; label: string; href: string };

type TitledText = { title: string; body: string };

/** Features with a page of their own under /[lang]/features/[slug]. Same slugs in every language. */
export type FeatureSlug = "overview" | "security-alerts" | "attackers" | "jagad-ai" | "reports";

export type Dictionary = {
  notFound: {
    title: string;
    body: string;
    home: string;
    docs: string;
  };
  meta: { title: string; description: string; ogTitle: string };
  statusLabels: Record<Status, string>;
  a11y: {
    skipToContent: string;
    openMenu: string;
    closeMenu: string;
    primaryNav: string;
    home: string;
    footerNav: string;
    backToTop: string;
  };
  /** Language switch in the header. */
  language: {
    /** Accessible name of the switch, e.g. "Bahasa" / "Language". */
    label: string;
    /** Name of each language, written in that language. */
    names: Record<Locale, string>;
  };
  nav: { items: NavItem[]; cta: string };

  hero: {
    eyebrow: string;
    titleLines: [string, string];
    /** Two sentences: what SENTINEL does, and the benefit. */
    lead: string;
    /** Three short lines (about ten words each) under the actions. */
    points: string[];
    primaryCta: string;
    secondaryCta: string;
    partnership: { label: string; sentinelAlt: string; wazuhAlt: string; note: string };
    school: { label: string; logoAlt: string };
  };

  /** The 90-second introduction film. */
  film: {
    eyebrow: string;
    title: string;
    body: string;
    playLabel: string;
    /** Accessible name of the video element. */
    videoLabel: string;
    duration: string;
    captionsNote: string;
    sourcesNote: string;
    transcript: { summary: string; lines: string[] };
  };

  /** One statement sentence, then one paragraph of about sixty words. */
  why: { eyebrow: string; title: string; statement: string; body: string };

  how: {
    eyebrow: string;
    title: string;
    lead: string;
    /** Three steps; each body is two sentences, the last says what SENTINEL does not do. */
    steps: TitledText[];
    video: {
      title: string;
      meta: string;
      label: string;
      play: string;
      pause: string;
      caption: string;
      credits: string;
    };
  };

  features: {
    eyebrow: string;
    title: string;
    lead: string;
    /** Link text on each card, e.g. "Selengkapnya". */
    more: string;
    /** One card per feature page: a short claim sentence, then one sentence of detail. */
    items: { slug: FeatureSlug; group: string; title: string; body: string }[];
    /** Last card: the technical documentation. */
    docsCard: { title: string; body: string; label: string };
  };

  /** The page of each feature (/[lang]/features/[slug]): claim, image, three short paragraphs. */
  featurePages: {
    back: string;
    /** Kicker before the number, e.g. "Fitur" → "Fitur 02 · Pantau". */
    label: string;
    others: string;
    demo: string;
    docs: string;
    pages: Record<
      FeatureSlug,
      { title: string; claim: string; description: string; paragraphs: string[]; imageAlt: string; imageCaption: string }
    >;
  };

  audience: {
    eyebrow: string;
    title: string;
    paragraphs: string[];
    status: TitledText;
    links: { label: string; href: string }[];
  };

  /** The education edition: a safe lab to learn SOC work on the real SENTINEL — synthetic replay, not real attacks. */
  forSchool: {
    eyebrow: string;
    title: string;
    lead: string;
    /** Three points in order: teacher & student accounts, synthetic Attack Replay exercises, teacher review. */
    points: TitledText[];
    /** One honest line: synthetic replay, and SENTINEL still only organizes Wazuh alerts. */
    note: string;
    cta: string;
  };

  faq: {
    eyebrow: string;
    title: string;
    lead: string;
    items: { q: string; a: string }[];
  };

  contact: {
    eyebrow: string;
    title: string;
    body: string;
    primary: string;
    secondary: string;
    emailPrefix: string;
  };

  footer: {
    description: string;
    statusLabel: string;
    status: string;
    columns: { title: string; links: { label: string; href: string }[] }[];
    contactTitle: string;
    attribution: string;
    attributionNote: string;
    schoolLogoAlt: string;
    legal: string;
  };

  mail: {
    demo: { subject: string; body: string };
    contact: { subject: string; body: string };
  };
};

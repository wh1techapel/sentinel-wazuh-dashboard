/**
 * Site-wide configuration that is not copy: contact details, URLs, and
 * section anchors. Change contact details here only.
 */

export const site = {
  name: "SENTINEL",
  /** Set NEXT_PUBLIC_SITE_URL once a public domain exists. */
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3200",
  contactEmail: "glenviorahardjo29@gmail.com",
  copyrightYear: 2026,
} as const;

/** Home-page section anchors. The same in every language, so shared links keep working. */
export const sectionIds = {
  film: "video",
  why: "why",
  how: "how-it-works",
  features: "features",
  audience: "who-its-for",
  forSchool: "for-school",
  faq: "faq",
  contact: "contact",
} as const;

/** The 90-second introduction film in public/media (versioned names, served immutable). */
export const film = {
  mp4: "/media/sentinel-film-v1-1080p.mp4",
  /** VP9/Opus copy for browsers without H.264 (e.g. some Linux Chromium builds). */
  webm: "/media/sentinel-film-v1-1080p.webm",
  poster: "/media/sentinel-film-v1-poster.webp",
  captions: { id: "/media/sentinel-film-v1.id.vtt", en: "/media/sentinel-film-v1.en.vtt" },
  width: 1920,
  height: 1080,
} as const;

type MailDraft = { subject: string; body: string };

export function mailto({ subject, body }: MailDraft): string {
  const params = new URLSearchParams({ subject, body });
  // URLSearchParams encodes spaces as "+", which mail clients show literally.
  return `mailto:${site.contactEmail}?${params.toString().replace(/\+/g, "%20")}`;
}

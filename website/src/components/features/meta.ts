import type { StaticImageData } from "next/image";

import reports from "@/assets/screenshots/reports.webp";
import attackers from "@/assets/web/feature-attackers-v1.webp";
import jagad from "@/assets/web/feature-jagad-v1.webp";
import overview from "@/assets/web/feature-overview-v1.webp";
import securityAlerts from "@/assets/web/feature-security-alerts-v1.webp";
import type { FeatureSlug, Locale } from "@/content";
import type { DocSlug } from "@/content/docs/routes";
import { featureSlugs } from "@/content/features";

export { featureSlugs, isFeatureSlug } from "@/content/features";

/**
 * What each feature page shows besides its copy: a real screen (stills from the lab recording of
 * build 2e59b5f-13 with demonstration data; Reports comes from the documentation screenshots) and
 * its page in the technical documentation (same slug in both languages).
 */
export const featureMeta: Record<FeatureSlug, { image: StaticImageData; docs: DocSlug }> = {
  overview: { image: overview, docs: "overview" },
  "security-alerts": { image: securityAlerts, docs: "security-alerts" },
  attackers: { image: attackers, docs: "attackers" },
  "jagad-ai": { image: jagad, docs: "jagad" },
  reports: { image: reports, docs: "reports" },
};

export function featurePath(lang: Locale, slug: FeatureSlug): string {
  return `/${lang}/features/${slug}`;
}

/** Two-digit position, e.g. "02". */
export function featureNumber(slug: FeatureSlug): string {
  return String((featureSlugs as readonly FeatureSlug[]).indexOf(slug) + 1).padStart(2, "0");
}

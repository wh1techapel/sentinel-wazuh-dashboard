import type { FeatureSlug } from "./types";

// Plain data (no images), so src/proxy.ts can import it to answer unknown feature URLs with a 404.

/** Feature pages in the order of the dashboard's own menu: Pantau, Selidiki, Analisis. */
export const featureSlugs = ["overview", "security-alerts", "attackers", "jagad-ai", "reports"] as const satisfies readonly FeatureSlug[];

export function isFeatureSlug(value: string): value is FeatureSlug {
  return (featureSlugs as readonly string[]).includes(value);
}

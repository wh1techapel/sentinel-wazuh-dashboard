import { en } from "./en";
import { id } from "./id";
import type { Dictionary, Locale } from "./types";

const dictionaries: Record<Locale, Dictionary> = { id, en };

/** Per-language details for <html lang>, Open Graph, and the switch. */
export const localeInfo: Record<Locale, { htmlLang: string; ogLocale: string; short: string }> = {
  id: { htmlLang: "id", ogLocale: "id_ID", short: "ID" },
  en: { htmlLang: "en", ogLocale: "en_US", short: "EN" },
};

/** Single entry point for copy of the home page, feature pages and shared chrome. */
export function getDictionary(locale: Locale): Dictionary {
  return dictionaries[locale];
}

export { isLocale, localeCookie, locales } from "./locale";
export { film, mailto, sectionIds, site } from "./site";
export type { Dictionary, FeatureSlug, Locale, NavItem, Severity, Status } from "./types";

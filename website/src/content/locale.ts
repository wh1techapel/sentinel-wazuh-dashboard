import type { Locale } from "./types";

// Language constants without any copy attached, so client components can import them without
// pulling both dictionaries into the browser bundle.

/** Home-page languages, in the order the language switch shows them. */
export const locales = ["id", "en"] as const satisfies readonly Locale[];

/** Cookie that remembers the visitor's choice from the language switch. Read by src/proxy.ts. */
export const localeCookie = "sentinel_lang";

export function isLocale(value: string): value is Locale {
  return (locales as readonly string[]).includes(value);
}

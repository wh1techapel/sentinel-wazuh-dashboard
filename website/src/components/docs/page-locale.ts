import { lang } from "next/root-params";

import { isLocale } from "@/content/locale";
import type { Locale } from "@/content/types";

/**
 * Language of the page being rendered, for server components anywhere under app/[lang]: the docs
 * primitives use it so page bodies never pass a language around. Client components use
 * usePageLocale() instead (next/root-params fails the build there).
 */
export async function pageLocale(): Promise<Locale> {
  const value = await lang();
  return isLocale(value) ? value : "en";
}

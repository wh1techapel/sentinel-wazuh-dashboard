import { usePathname } from "next/navigation";

import { isLocale } from "@/content/locale";
import type { Locale } from "@/content/types";

/**
 * Language of the current page for client components: every page lives under /id or /en.
 * Server components use pageLocale() from ./page-locale instead.
 */
export function usePageLocale(): Locale {
  const first = usePathname().split("/")[1] ?? "";
  return isLocale(first) ? first : "en";
}

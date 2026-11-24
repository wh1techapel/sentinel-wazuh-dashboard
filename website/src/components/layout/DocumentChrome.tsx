/**
 * The first things inside <body> on every page: the skip link and the no-JavaScript fallback for
 * disclosures. Shared by both root layouts (home in each language, and the English documentation).
 */
export function DocumentChrome({ skipLabel }: { skipLabel: string }) {
  return (
    <>
      {/* Without JavaScript, FAQ answers stay expanded instead of locked shut. */}
      <noscript>
        <style>{`.disclosure-panel{grid-template-rows:1fr!important;visibility:visible!important}.disclosure-panel>div>*{opacity:1!important;transform:none!important}`}</style>
      </noscript>
      <a
        href="#main"
        className="mono-label fixed left-4 top-3 z-[60] -translate-y-24 bg-amber px-4 py-2.5 text-ink transition-transform focus:translate-y-0"
      >
        {skipLabel}
      </a>
    </>
  );
}

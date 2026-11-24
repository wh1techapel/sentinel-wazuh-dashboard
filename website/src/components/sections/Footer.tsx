import Image from "next/image";

import { Wordmark } from "@/components/ui/Wordmark";
import { site, type Dictionary } from "@/content";
import { reveal } from "@/lib/motion";

type Props = {
  footer: Dictionary["footer"];
  footerNavLabel: string;
  contactHref: string;
  /** On the home page, "#section" links stay on the page. */
  home?: boolean;
  /** Elsewhere they point at this home page: "/id", "/en", or "/" from the docs (the proxy picks the language). */
  homeBase?: string;
};

export function Footer({ footer, footerNavLabel, contactHref, home = false, homeBase = "/" }: Props) {
  const resolve = (href: string) => (href.startsWith("#") && !home ? `${homeBase}${href}` : href);
  return (
    <footer className="overflow-hidden border-t border-line bg-[#050913] pt-16 md:pt-20">
      <div className="container-page">
        <div className="grid gap-12 md:grid-cols-12">
          <div className="md:col-span-4">
            <Wordmark className="w-[132px]" />
            <p className="mt-5 max-w-xs text-fg-muted">{footer.description}</p>
            <p className="mt-6 flex items-start gap-2.5 text-sm text-fg-subtle">
              <span aria-hidden="true" className="sq signal-breathe mt-1.5 text-amber" />
              <span>
                <span className="text-fg-muted">{footer.statusLabel}:</span> {footer.status}
              </span>
            </p>
          </div>

          <nav aria-label={footerNavLabel} className="grid grid-cols-2 gap-8 sm:grid-cols-3 md:col-span-5">
            {footer.columns.map((column) => (
              <div key={column.title}>
                <h2 className="mono-label-sm text-fg">{column.title}</h2>
                <ul className="mt-4 space-y-1">
                  {column.links.map((link) => (
                    <li key={link.href}>
                      <a
                        href={resolve(link.href)}
                        className="inline-flex min-h-9 items-center text-sm text-fg-muted transition-colors hover:text-amber"
                      >
                        {link.label}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>

          <div className="md:col-span-3">
            <h2 className="mono-label-sm text-fg">{footer.contactTitle}</h2>
            <a
              href={contactHref}
              className="mt-4 inline-flex min-h-9 items-center break-all text-sm text-fg-muted transition-colors hover:text-amber"
            >
              {site.contactEmail}
            </a>
          </div>
        </div>

        <div className="mt-16 flex flex-col gap-4 border-t border-line pt-8 sm:flex-row sm:items-center sm:gap-5">
          <Image
            src="/brand/smk-telkom-purwokerto-reversed.png"
            alt={footer.schoolLogoAlt}
            width={419}
            height={120}
            unoptimized
            className="h-auto w-[104px] opacity-80"
          />
          <p className="text-sm text-fg-subtle">
            {footer.attribution} {footer.attributionNote}
          </p>
        </div>

        <div className="mt-8 flex flex-col gap-3 text-xs leading-relaxed text-fg-subtle md:flex-row md:justify-between md:gap-10">
          <p className="mono-label-sm shrink-0">
            © {site.copyrightYear} {site.name}
          </p>
          <p className="max-w-2xl md:text-right">{footer.legal}</p>
        </div>

        {/* Sign-off: the owner's wordmark across the full width, in one quiet colour. */}
        <div aria-hidden="true" className="mt-14 pb-2 md:mt-20" {...reveal("wipe")}>
          <span className="wordmark-mask [--mark-color:#142139]" />
        </div>
      </div>
    </footer>
  );
}

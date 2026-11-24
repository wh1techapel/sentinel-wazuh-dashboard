"use client";

import { Maximize2, X } from "lucide-react";
import Image, { type StaticImageData } from "next/image";
import { useEffect, useRef, type ReactNode } from "react";

import { usePageLocale } from "@/components/docs/use-page-locale";
import { docsUi } from "@/content/docs/ui";

type Props = {
  src: StaticImageData;
  alt: string;
  caption?: ReactNode;
  /**
   * Largest width the figure is shown at, in CSS px. Narrow captures (a panel
   * or a phone screen) stay at their natural size instead of being stretched.
   */
  maxWidth?: number;
  /** Load immediately (first screenshot on a page). */
  priority?: boolean;
};

/**
 * A real dashboard capture. Click (or Enter) opens it at full resolution in a
 * native modal dialog, which provides focus trapping and Escape for free.
 */
export function Screenshot({ src, alt, caption, maxWidth, priority = false }: Props) {
  const ui = docsUi[usePageLocale()].screenshot;
  const dialogRef = useRef<HTMLDialogElement>(null);
  const width = maxWidth ?? src.width / 2;

  // Pages stay mounted but hidden after navigation. A modal left open by the
  // browser's Back button would keep the visible page inert, so close it.
  useEffect(() => {
    const dialog = dialogRef.current;
    return () => dialog?.close();
  }, []);

  return (
    <figure className="docs-figure not-prose my-8" style={{ maxWidth: width }}>
      <button
        type="button"
        onClick={() => dialogRef.current?.showModal()}
        className="group relative block w-full cursor-zoom-in overflow-hidden rounded-[var(--radius-frame)] border border-line-strong bg-ink-raised text-left"
        aria-label={`${ui.enlarge}: ${alt}`}
      >
        <Image
          src={src}
          alt={alt}
          quality={90}
          preload={priority}
          sizes={`(min-width: 80rem) min(${width}px, calc(100vw - 38rem)), (min-width: 64rem) min(${width}px, calc(100vw - 21rem)), min(${width}px, calc(100vw - 2.5rem))`}
          className="block h-auto w-full"
        />
        <span
          aria-hidden="true"
          className="absolute right-2 top-2 inline-flex size-8 items-center justify-center rounded-[2px] border border-line-strong bg-ink/85 text-fg-muted opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"
        >
          <Maximize2 size={15} />
        </span>
      </button>
      {caption ? <figcaption className="mt-2.5 text-sm leading-relaxed text-fg-subtle">{caption}</figcaption> : null}

      <dialog
        ref={dialogRef}
        aria-label={alt}
        onClick={(event) => {
          // A click on the backdrop lands on the dialog element itself.
          if (event.target === event.currentTarget) dialogRef.current?.close();
        }}
        className="docs-lightbox m-auto max-h-[calc(100dvh-2rem)] max-w-[calc(100vw-2rem)] overflow-auto rounded-[var(--radius-frame)] border border-line-strong bg-ink p-0 text-fg backdrop:bg-[rgb(4_8_16/0.82)]"
      >
        <div className="sticky top-0 z-10 flex items-center justify-between gap-4 border-b border-line bg-ink/95 px-4 py-2.5">
          <p className="truncate text-sm text-fg-muted">{alt}</p>
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            className="inline-flex size-9 shrink-0 items-center justify-center rounded-[2px] text-fg-muted hover:bg-white/[0.06] hover:text-fg"
            aria-label={ui.close}
          >
            <X aria-hidden="true" size={18} />
          </button>
        </div>
        <Image
          src={src}
          alt=""
          quality={90}
          loading="lazy"
          sizes={`${src.width / 2}px`}
          className="block h-auto max-w-none md:max-w-full"
          style={{ width: src.width / 2 }}
        />
      </dialog>
    </figure>
  );
}

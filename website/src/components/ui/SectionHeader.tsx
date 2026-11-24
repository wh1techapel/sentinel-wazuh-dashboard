import type { ReactNode } from "react";

import { reveal, revealGroup, revealItem } from "@/lib/motion";

type Props = {
  id?: string;
  /** One short label above the title, in plain words. */
  eyebrow: string;
  title: string;
  lead?: ReactNode;
  tone?: "dark" | "light";
  /**
   * "split": title on the left, lead on the right (full-width sections).
   * "stack": lead under the title (sections with a narrow header column).
   */
  layout?: "split" | "stack";
  /** Entrance for the title; "wipe" is reserved for a few key headings. */
  titleReveal?: "up" | "wipe";
  className?: string;
};

/** Section heading: a small label, the title, and an optional lead. No numbering or console chrome. */
export function SectionHeader({
  id,
  eyebrow,
  title,
  lead,
  tone = "dark",
  layout = "split",
  titleReveal = "up",
  className = "",
}: Props) {
  const leadColor = tone === "dark" ? "text-fg-muted" : "text-paper-muted";
  const split = layout === "split";
  return (
    <header className={className}>
      <p className="mono-label flex items-center gap-2.5 text-fg-subtle" {...reveal("fade")}>
        <span aria-hidden="true" className="sq text-amber" />
        {eyebrow}
      </p>
      <div
        className={split ? "mt-6 grid gap-6 lg:grid-cols-12 lg:items-end lg:gap-12" : "mt-5"}
        {...revealGroup()}
      >
        <h2 id={id} className={`text-heading ${split ? "lg:col-span-7" : ""}`} {...revealItem(titleReveal, 1)}>
          {title}
        </h2>
        {lead ? (
          <div className={split ? "lg:col-span-5 lg:pb-1.5" : "mt-5"}>
            <p className={`max-w-xl text-[1.0625rem] leading-relaxed ${leadColor}`} {...revealItem("up", 2)}>
              {lead}
            </p>
          </div>
        ) : null}
      </div>
    </header>
  );
}

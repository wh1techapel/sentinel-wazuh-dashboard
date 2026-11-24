"use client";

import { Plus } from "lucide-react";
import { useId, useState } from "react";

import { revealGroup, revealItem } from "@/lib/motion";

type Item = { q: string; a: string };

type Props = { items: Item[] };

/**
 * Accordion following the WAI-ARIA disclosure pattern: each question is a
 * button inside a heading, with aria-expanded and aria-controls. Panels
 * animate to their natural height through CSS grid rows (.disclosure-panel),
 * so nothing is measured in JavaScript and nothing clips once open.
 * Several answers can be open at once.
 */
export function Accordion({ items }: Props) {
  const baseId = useId();
  const [open, setOpen] = useState<ReadonlySet<number>>(() => new Set());

  const toggle = (index: number) =>
    setOpen((current) => {
      const next = new Set(current);
      if (next.has(index)) next.delete(index);
      else next.add(index);
      return next;
    });

  return (
    <div className="border-t border-line" {...revealGroup(60)}>
      {items.map((item, i) => {
        const expanded = open.has(i);
        const buttonId = `${baseId}-q${i}`;
        const panelId = `${baseId}-a${i}`;
        return (
          <div key={item.q} className="border-b border-line" {...revealItem("up", i)}>
            <h3>
              <button
                id={buttonId}
                type="button"
                aria-expanded={expanded}
                aria-controls={panelId}
                onClick={() => toggle(i)}
                className="group grid min-h-16 w-full cursor-pointer grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 py-5 text-left text-lg font-medium text-fg transition-colors duration-[var(--dur-micro)] hover:text-amber aria-expanded:text-fg"
              >
                <span>{item.q}</span>
                <span
                  aria-hidden="true"
                  className="ml-3 grid size-8 shrink-0 place-items-center rounded-[2px] border border-line-strong text-fg-subtle transition-[transform,border-color,color] duration-300 ease-[var(--ease-out)] group-hover:border-fg-subtle group-hover:text-fg group-aria-expanded:rotate-45 group-aria-expanded:border-amber/60 group-aria-expanded:text-amber"
                >
                  <Plus size={16} />
                </span>
              </button>
            </h3>
            <div
              id={panelId}
              role="region"
              aria-labelledby={buttonId}
              data-open={expanded ? "" : undefined}
              className="disclosure-panel"
            >
              <div>
                <p className="max-w-2xl pb-7 pr-4 leading-[1.75] text-fg-muted sm:pr-14">{item.a}</p>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

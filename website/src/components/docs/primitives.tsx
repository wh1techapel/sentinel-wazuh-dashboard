import { CircleAlert, Clock, Info, TriangleAlert } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { pageLocale } from "@/components/docs/page-locale";
import { StatusPill } from "@/components/ui/StatusPill";
import { getDictionary, type Status } from "@/content";
import { docsHref, type DocSlug } from "@/content/docs/routes";
import { docsUi } from "@/content/docs/ui";

/*
 * Building blocks for docs pages. Long-form copy lives in src/content/docs/{en,id}. Every piece
 * that has words or links of its own reads the page language itself (pageLocale), so the page
 * bodies of both languages use exactly the same components.
 */

type HeadingProps = { id: string; children: ReactNode; toc?: string };

async function Anchor({ id }: { id: string }) {
  const ui = docsUi[await pageLocale()];
  return (
    <a
      href={`#${id}`}
      className="docs-anchor ml-2 font-normal text-fg-subtle no-underline opacity-0 transition-opacity hover:text-signal-soft focus-visible:opacity-100"
      aria-label={ui.anchorLabel}
    >
      #
    </a>
  );
}

export function H2({ id, children, toc }: HeadingProps) {
  return (
    <h2 id={id} data-toc-label={toc}>
      {children}
      <Anchor id={id} />
    </h2>
  );
}

export function H3({ id, children, toc }: HeadingProps) {
  return (
    <h3 id={id} data-toc-label={toc}>
      {children}
      <Anchor id={id} />
    </h3>
  );
}

type Tone = "note" | "important" | "warning" | "status";

const tones: Record<Tone, { icon: typeof Info; box: string; title: string }> = {
  note: { icon: Info, box: "border-line-strong bg-white/[0.02]", title: "text-signal-soft" },
  important: { icon: CircleAlert, box: "border-signal/45 bg-signal/[0.06]", title: "text-signal-soft" },
  warning: { icon: TriangleAlert, box: "border-amber/45 bg-amber/[0.05]", title: "text-amber" },
  status: { icon: Clock, box: "border-line-strong bg-white/[0.02]", title: "text-fg-muted" },
};

/** Note, important, warning, or development-status box. Without a title it is named after its tone. */
export async function Callout({ tone = "note", title, children }: { tone?: Tone; title?: string; children: ReactNode }) {
  const t = tones[tone];
  const Icon = t.icon;
  const label = title ?? docsUi[await pageLocale()].callout[tone];
  return (
    <div role="note" className={`docs-callout not-prose my-6 rounded-[var(--radius-frame)] border px-4 py-3.5 ${t.box}`}>
      <p className={`flex items-center gap-2 text-sm font-medium ${t.title}`}>
        <Icon aria-hidden="true" size={16} className="shrink-0" />
        {label}
      </p>
      <div className="docs-callout-body mt-1.5 text-[0.9375rem] leading-relaxed text-fg-muted">{children}</div>
    </div>
  );
}

/**
 * A label exactly as it appears in the dashboard (Indonesian). `en` is its English meaning, shown
 * after it on English pages only: Indonesian readers need no translation.
 */
export async function Ui({ children, en }: { children: ReactNode; en?: string }) {
  const showMeaning = en && (await pageLocale()) === "en";
  return (
    <>
      <span className="docs-ui">{children}</span>
      {showMeaning ? <span className="text-fg-subtle"> ({en})</span> : null}
    </>
  );
}

export function Kbd({ children }: { children: ReactNode }) {
  return <kbd className="docs-kbd">{children}</kbd>;
}

/** Numbered procedure. Each child is one <Step>. */
export function Steps({ children }: { children: ReactNode }) {
  return <ol className="docs-steps">{children}</ol>;
}

export function Step({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <li>
      <p className="docs-step-title">{title}</p>
      {children}
    </li>
  );
}

/** Internal docs link by slug, in the page's language. Slugs are typed, so renamed pages fail loudly. */
export async function DocLink({ to, hash, children }: { to: DocSlug; hash?: string; children: ReactNode }) {
  const lang = await pageLocale();
  return <Link href={`${docsHref(lang, to)}${hash ? `#${hash}` : ""}`}>{children}</Link>;
}

export async function Status({ status }: { status: Status }) {
  return <StatusPill status={status} label={getDictionary(await pageLocale()).statusLabels[status]} />;
}

/** "Purpose / Prerequisites / Result" summary for procedural guides. */
export async function GuideSummary({
  purpose,
  prerequisites,
  result,
}: {
  purpose: ReactNode;
  prerequisites: ReactNode[];
  result: ReactNode;
}) {
  const labels = docsUi[await pageLocale()].summary;
  return (
    <dl className="docs-summary not-prose my-6 grid gap-4 rounded-[var(--radius-frame)] border border-line bg-ink-raised/60 p-4 text-[0.9375rem] sm:grid-cols-[9rem_1fr]">
      <dt className="font-mono text-xs tracking-wide text-fg-subtle uppercase sm:pt-0.5">{labels.purpose}</dt>
      <dd className="text-fg-muted">{purpose}</dd>
      <dt className="font-mono text-xs tracking-wide text-fg-subtle uppercase sm:pt-0.5">{labels.prerequisites}</dt>
      <dd className="text-fg-muted">
        <ul className="list-disc space-y-1 pl-5 marker:text-fg-subtle">
          {prerequisites.map((p, i) => (
            <li key={i}>{p}</li>
          ))}
        </ul>
      </dd>
      <dt className="font-mono text-xs tracking-wide text-fg-subtle uppercase sm:pt-0.5">{labels.result}</dt>
      <dd className="text-fg-muted">{result}</dd>
    </dl>
  );
}

/** Symptoms → causes → diagnosis → fix → verification, for troubleshooting entries. */
export async function Problem({
  id,
  title,
  symptoms,
  causes,
  diagnose,
  resolve,
  verify,
}: {
  id: string;
  title: string;
  symptoms: ReactNode;
  causes: ReactNode;
  diagnose: ReactNode;
  resolve: ReactNode;
  verify: ReactNode;
}) {
  const labels = docsUi[await pageLocale()].problem;
  const rows: [string, ReactNode][] = [
    [labels.symptoms, symptoms],
    [labels.causes, causes],
    [labels.diagnose, diagnose],
    [labels.resolve, resolve],
    [labels.verify, verify],
  ];
  return (
    <section aria-labelledby={id} className="docs-problem">
      <H3 id={id}>{title}</H3>
      {rows.map(([label, body]) => (
        <div key={label} className="docs-problem-row">
          <p className="docs-problem-label">{label}</p>
          <div>{body}</div>
        </div>
      ))}
    </section>
  );
}

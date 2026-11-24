import type { Status } from "@/content";

const mark: Record<Status, string> = {
  available: "text-ok",
  labTested: "text-amber",
  inDevelopment: "text-signal-soft",
  planned: "text-fg-subtle",
};

const markOnPaper: Record<Status, string> = {
  available: "text-[#0e8a6a]",
  labTested: "text-amber-deep",
  inDevelopment: "text-[#1660c7]",
  planned: "text-paper-muted",
};

type Props = {
  status: Status;
  label: string;
  tone?: "dark" | "light";
  className?: string;
};

/** Small, consistent tag for what is shipped, lab-tested, or still planned. */
export function StatusPill({ status, label, tone = "dark", className = "" }: Props) {
  const surface =
    tone === "dark"
      ? "border-line-strong text-fg-muted"
      : "border-paper-line-strong bg-paper-raised text-paper-muted";
  const square = tone === "dark" ? mark[status] : markOnPaper[status];
  return (
    <span
      className={`mono-label-sm inline-flex items-center gap-2 whitespace-nowrap rounded-[2px] border px-2 py-1 leading-none ${surface} ${className}`}
    >
      <span aria-hidden="true" className={`sq size-1.5 ${square}`} />
      {label}
    </span>
  );
}

import type { ComponentPropsWithoutRef, ReactNode } from "react";

type Variant = "primary" | "secondary" | "ghost" | "primaryOnPaper" | "secondaryOnPaper";
type Size = "md" | "lg";

// Console labels, shield-cut fills. Hover lifts by 1px, press settles: one
// small, consistent physical cue across the site.
const base =
  "mono-label inline-flex items-center justify-center gap-2.5 whitespace-nowrap cursor-pointer transition-[border-color,color,transform] duration-[var(--dur-micro)] ease-[var(--ease-out)] active:translate-y-px active:duration-75";

const variants: Record<Variant, string> = {
  primary:
    "btn-cut text-ink [--btn-fill:var(--color-amber)] hover:-translate-y-px hover:[--btn-fill:var(--color-amber-strong)]",
  secondary:
    "border border-line-strong text-fg hover:-translate-y-px hover:border-fg-subtle hover:bg-white/[0.03]",
  ghost:
    "text-fg underline decoration-line-strong decoration-1 underline-offset-[6px] hover:text-amber hover:decoration-amber",
  primaryOnPaper:
    "btn-cut text-paper [--btn-fill:var(--color-paper-fg)] hover:-translate-y-px hover:[--btn-fill:#1c2c4a]",
  secondaryOnPaper:
    "border border-paper-line-strong text-paper-fg hover:-translate-y-px hover:border-paper-fg",
};

const sizes: Record<Size, string> = {
  md: "min-h-11 px-5",
  lg: "min-h-12 px-6",
};

type Props = ComponentPropsWithoutRef<"a"> & {
  variant?: Variant;
  size?: Size;
  children: ReactNode;
};

/** Anchor styled as a button. Every call-to-action on the site is a real link. */
export function ButtonLink({
  variant = "primary",
  size = "md",
  className = "",
  children,
  ...rest
}: Props) {
  const sizing = variant === "ghost" ? "min-h-11 px-0.5" : sizes[size];
  return (
    <a className={`${base} ${variants[variant]} ${sizing} ${className}`} {...rest}>
      {children}
    </a>
  );
}

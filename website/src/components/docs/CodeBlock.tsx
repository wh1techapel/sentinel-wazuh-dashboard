"use client";

import { Check, Copy } from "lucide-react";
import { useEffect, useState } from "react";

import { usePageLocale } from "@/components/docs/use-page-locale";
import { docsUi } from "@/content/docs/ui";

type Kind = "command" | "output" | "file";

type Props = {
  code: string;
  /**
   * command: something to run (copyable, prompt-free).
   * output: what a command prints (not copyable, muted).
   * file: file content; `title` names the file.
   */
  kind?: Kind;
  title?: string;
};

/**
 * The Clipboard API exists only in secure contexts, and a lab site is often
 * plain HTTP. There the older selection-based copy still works from a click.
 */
async function copyText(text: string) {
  if (navigator.clipboard) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Permission denied: try the fallback below.
    }
  }
  const previous = document.activeElement as HTMLElement | null;
  const area = document.createElement("textarea");
  area.value = text;
  area.readOnly = true;
  area.style.cssText = "position:fixed;top:0;left:0;opacity:0";
  document.body.append(area);
  area.select();
  let copied = false;
  try {
    copied = document.execCommand("copy");
  } catch {
    // Not supported: the code stays selectable by hand.
  }
  area.remove();
  previous?.focus();
  return copied;
}

/** Code sample with a label that says what it is, and a copy button where copying makes sense. */
export function CodeBlock({ code, kind = "command", title }: Props) {
  const ui = docsUi[usePageLocale()].code;
  const [copied, setCopied] = useState(false);
  const text = code.replace(/^\n+|\s+$/g, "");

  useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(false), 1600);
    return () => clearTimeout(t);
  }, [copied]);

  const copy = async () => {
    if (await copyText(text)) setCopied(true);
  };

  return (
    <div
      className={`not-prose my-5 overflow-hidden rounded-[var(--radius-frame)] border ${
        kind === "output" ? "border-line bg-[#0b1426]" : "border-line-strong bg-[#0a1222]"
      }`}
    >
      <div className="flex min-h-10 items-center justify-between gap-3 border-b border-line px-4">
        <span className="font-mono text-xs text-fg-subtle">{title ?? ui[kind]}</span>
        {kind !== "output" ? (
          <button
            type="button"
            onClick={copy}
            className="-mr-2 inline-flex min-h-8 items-center gap-1.5 rounded-[2px] px-2 font-mono text-xs text-fg-subtle transition-colors hover:bg-white/[0.05] hover:text-fg"
            aria-label={copied ? ui.copied : kind === "file" ? ui.copyFile : ui.copyCommand}
          >
            {copied ? <Check aria-hidden="true" size={14} className="text-ok" /> : <Copy aria-hidden="true" size={14} />}
            <span aria-live="polite">{copied ? ui.copied : ui.copy}</span>
          </button>
        ) : null}
      </div>
      <pre
        tabIndex={0}
        className={`overflow-x-auto px-4 py-3.5 font-mono text-[0.8125rem] leading-relaxed ${
          kind === "output" ? "text-fg-muted" : "text-fg"
        }`}
      >
        <code>{text}</code>
      </pre>
    </div>
  );
}

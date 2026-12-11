import { Check, Copy } from "lucide-react";
import { useState, type ReactNode } from "react";
import type { Badge } from "@/data/types";
import { cn } from "@/lib/utils";

export const BADGE_LABEL: Record<Badge, string> = {
  UNIQUE: "Track-specific",
  SHARED: "Shared core",
  STOCK: "Base Halo",
};

export const BADGE_TEXT: Record<Badge, string> = {
  UNIQUE: "text-unique",
  SHARED: "text-shared",
  STOCK: "text-muted-foreground",
};

export const BADGE_BAR: Record<Badge, string> = {
  UNIQUE: "bg-unique",
  SHARED: "bg-shared",
  STOCK: "bg-stock/60",
};

/** Quiet editorial status label: a 6px dot and plain sentence-case words, never a shouting pill. */
export function BadgePill({ badge, short = false, className }: { badge: Badge; short?: boolean; className?: string }) {
  const label = short ? (badge === "UNIQUE" ? "Unique" : badge === "SHARED" ? "Shared" : "Base") : BADGE_LABEL[badge];
  return (
    <span className={cn("inline-flex shrink-0 items-center gap-1.5 text-xs font-medium", BADGE_TEXT[badge], className)}>
      <span className={cn("size-1.5 rounded-full", BADGE_BAR[badge])} aria-hidden />
      {label}
    </span>
  );
}

export function Section({
  id,
  title,
  aside,
  children,
}: {
  id: string;
  title: string;
  aside?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section id={id} className="scroll-mt-20">
      <div className="mb-5 flex flex-wrap items-baseline justify-between gap-2 border-b border-foreground/20 pb-2">
        <h2 className="font-serif-display text-[22px] font-semibold leading-7 tracking-[-0.01em] text-foreground">{title}</h2>
        {aside ? <div className="text-xs text-muted-foreground">{aside}</div> : null}
      </div>
      {children}
    </section>
  );
}

export function CopyButton({ text, label, className }: { text: string; label: string; className?: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={() => {
        void navigator.clipboard.writeText(text).then(() => {
          setDone(true);
          setTimeout(() => setDone(false), 1200);
        });
      }}
      className={cn(
        "inline-flex h-7 items-center gap-1.5 rounded-sm border bg-background px-2 text-xs text-muted-foreground transition-colors hover:border-foreground/40 hover:text-foreground",
        className,
      )}
    >
      {done ? <Check className="size-3 text-unique" /> : <Copy className="size-3" />}
      {done ? "Copied" : label}
    </button>
  );
}

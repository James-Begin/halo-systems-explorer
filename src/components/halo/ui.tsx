import { Check, Copy } from "lucide-react";
import { useState, type ReactNode } from "react";
import type { Badge } from "@/data/types";
import { cn } from "@/lib/utils";

export const BADGE_CLASS: Record<Badge, string> = {
  UNIQUE: "border-unique/40 bg-unique/10 text-unique",
  SHARED: "border-shared/40 bg-shared/10 text-shared",
  STOCK: "border-stock/50 bg-stock/10 text-stock",
};

export const BADGE_BAR: Record<Badge, string> = {
  UNIQUE: "bg-unique",
  SHARED: "bg-shared",
  STOCK: "bg-stock",
};

export function BadgePill({ badge, className }: { badge: Badge; className?: string }) {
  return (
    <span
      className={cn(
        "num inline-flex h-[18px] shrink-0 items-center rounded-sm border px-1.5 text-[10px] font-medium tracking-wider",
        BADGE_CLASS[badge],
        className,
      )}
    >
      {badge}
    </span>
  );
}

export function Section({ id, title, aside, children }: { id: string; title: string; aside?: ReactNode; children: ReactNode }) {
  return (
    <section id={id} className="scroll-mt-28">
      <div className="mb-3 flex flex-wrap items-end justify-between gap-2 border-b pb-2">
        <h2 className="text-[15px] font-semibold tracking-tight">{title}</h2>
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
        "inline-flex h-6 items-center gap-1 rounded-sm border px-1.5 text-[11px] text-muted-foreground transition-colors hover:border-primary/60 hover:text-foreground",
        className,
      )}
    >
      {done ? <Check className="size-3 text-unique" /> : <Copy className="size-3" />}
      {done ? "Copied" : label}
    </button>
  );
}

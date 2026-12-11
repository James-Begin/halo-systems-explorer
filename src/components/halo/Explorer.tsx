import { ArrowLeft, FileCode2 } from "lucide-react";
import { useMemo, useState } from "react";
import { BASE_SHORT, codeKey } from "@/data/codeFiles";
import type { ArchitectureNode, TrackData } from "@/data/types";
import { diffStats, parseUnifiedDiff } from "@/lib/diff";
import { cn } from "@/lib/utils";
import { ArchitectureDiagram } from "./ArchitectureDiagram";
import { CodeViewer, useCodeFile } from "./CodeViewer";
import { BADGE_BAR, BadgePill } from "./ui";

function FileDelta({ branch, path }: { branch: string; path: string }) {
  const { file, loading } = useCodeFile(codeKey(branch, path));
  const stats = useMemo(() => (file?.diffContent ? diffStats(parseUnifiedDiff(file.diffContent)) : null), [file]);
  return (
    <li className="flex items-center gap-2 py-1 text-xs">
      <FileCode2 className="size-3.5 shrink-0 text-muted-foreground" />
      <span className="num min-w-0 truncate text-[12px] text-foreground" title={path}>
        {path}
      </span>
      <span className="num ml-auto shrink-0 text-[11px]">
        {loading ? (
          <span className="text-muted-foreground">...</span>
        ) : stats ? (
          <>
            <span className="text-unique">+{stats.added}</span>{" "}
            <span className="text-removed">-{stats.removed}</span>
          </>
        ) : file?.synced ? (
          <span className="text-muted-foreground">unchanged vs {BASE_SHORT}</span>
        ) : (
          <span className="text-muted-foreground">unsynced</span>
        )}
      </span>
    </li>
  );
}

function EditorialList({ title, items, empty }: { title: string; items: string[]; empty: string }) {
  return (
    <div>
      <h4 className="mb-1.5 text-xs font-semibold text-foreground">{title}</h4>
      {items.length ? (
        <ul className="space-y-1.5 text-[13px] leading-relaxed text-foreground/85">
          {items.map((x) => (
            <li key={x} className="flex gap-2">
              <span className="mt-2 size-1 shrink-0 rounded-full bg-foreground/40" aria-hidden />
              <span>{x}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-[13px] text-muted-foreground">{empty}</p>
      )}
    </div>
  );
}

function Inspector({
  track,
  node,
  onSelect,
  onBack,
}: {
  track: TrackData;
  node: ArchitectureNode;
  onSelect: (id: string) => void;
  onBack: () => void;
}) {
  const all = track.stages.flatMap((s) => s.nodes);
  return (
    <div className="flex h-full flex-col bg-background">
      <div className="shrink-0 border-b bg-card/70">
        <div className="flex items-center justify-between px-4 py-2">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-primary hover:underline underline-offset-4"
          >
            <ArrowLeft className="size-3.5" />
            Back to schematic
          </button>
          <span className="num text-[11px] text-muted-foreground">
            Block {all.findIndex((n) => n.id === node.id) + 1} of {all.length}
          </span>
        </div>
        <div
          className="thin-scroll flex gap-3 overflow-x-auto border-t px-4"
          role="tablist"
          aria-label="Architecture blocks"
        >
          {all.map((n) => (
            <button
              key={n.id}
              type="button"
              role="tab"
              aria-selected={n.id === node.id}
              title={n.name}
              onClick={() => onSelect(n.id)}
              className={cn(
                "inline-flex h-8 max-w-[170px] shrink-0 items-center gap-1.5 border-b-2 text-[11px] transition-colors",
                n.id === node.id
                  ? "border-primary font-medium text-foreground"
                  : "border-transparent text-muted-foreground hover:text-foreground",
              )}
            >
              <span className={cn("size-1.5 shrink-0 rounded-full", BADGE_BAR[n.badge])} />
              <span className="truncate">{n.name}</span>
            </button>
          ))}
        </div>
      </div>

      <div key={node.id} className="thin-scroll animate-inspector-zoom min-h-0 flex-1 space-y-5 overflow-y-auto px-5 py-4">
        <div className="border-b pb-3">
          <div className="mb-1 flex flex-wrap items-center gap-3">
            <BadgePill badge={node.badge} />
            {node.tag ? <span className="num text-xs text-muted-foreground">{node.tag}</span> : null}
          </div>
          <h3 className="font-serif-display text-lg font-semibold leading-snug text-foreground">{node.name}</h3>
          <p className="num mt-0.5 text-xs text-muted-foreground">{node.shape}</p>
        </div>

        <div>
          <h4 className="mb-1 text-xs font-semibold text-foreground">Modified source files vs {BASE_SHORT}</h4>
          {node.files.length ? (
            <ul className="divide-y border-y">
              {node.files.map((f) => (
                <FileDelta key={f} branch={track.branch} path={f} />
              ))}
            </ul>
          ) : (
            <p className="text-[13px] text-muted-foreground">No file modified for this block.</p>
          )}
        </div>

        {node.before.length || node.after.length ? (
          <div className="grid gap-4 border-y py-3 sm:grid-cols-2">
            <div>
              <h4 className="mb-1.5 text-xs font-semibold text-removed">Before ({BASE_SHORT})</h4>
              <ul className="space-y-1 text-[13px] leading-relaxed text-foreground/85">
                {node.before.map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ul>
            </div>
            <div className="sm:border-l sm:pl-4">
              <h4 className="mb-1.5 text-xs font-semibold text-unique">After ({track.branch})</h4>
              <ul className="space-y-1 text-[13px] leading-relaxed text-foreground/85">
                {node.after.map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ul>
            </div>
          </div>
        ) : null}

        {node.what ? (
          <div>
            <h4 className="mb-1 text-xs font-semibold text-foreground">What it does</h4>
            <p className="text-[13px] leading-relaxed text-foreground/85">{node.what}</p>
          </div>
        ) : null}
        {node.why ? (
          <div>
            <h4 className="mb-1 text-xs font-semibold text-foreground">Why it is faster</h4>
            <p className="text-[13px] leading-relaxed text-foreground/85">{node.why}</p>
          </div>
        ) : null}
        {node.badge === "STOCK" ? null : (
          <>
            <EditorialList title="Parity checks" items={node.parity} empty="None listed." />
            <EditorialList
              title="Fallback guards"
              items={node.fallbacks}
              empty="Covered by the reference kit's loss, digest, and ordering checks."
            />
          </>
        )}
      </div>
    </div>
  );
}

export function Explorer({ track }: { track: TrackData }) {
  const [selected, setSelected] = useState<string | null>(null);
  const all = useMemo(() => track.stages.flatMap((s) => s.nodes), [track]);
  const node = all.find((n) => n.id === selected) ?? null;
  const fallback = all.find((n) => n.badge === "UNIQUE" && n.files.length) ?? all.find((n) => n.files.length);
  const shown = node ?? fallback;

  return (
    <figure className="overflow-hidden rounded-md border bg-background">
      <div className="grid lg:grid-cols-[46fr_54fr]">
        <div className="h-[640px] min-w-0 overflow-hidden border-b bg-background lg:h-[750px] lg:border-b-0 lg:border-r">
          {node ? (
            <Inspector track={track} node={node} onSelect={setSelected} onBack={() => setSelected(null)} />
          ) : (
            <div className="thin-scroll h-full overflow-y-auto">
              <ArchitectureDiagram track={track} activeId={shown?.id} onSelect={setSelected} />
            </div>
          )}
        </div>
        <div className="h-[640px] min-w-0 overflow-hidden lg:h-[750px]">
          <CodeViewer
            branch={track.branch}
            files={shown?.files ?? []}
            focusPattern={shown?.focusPattern}
            syncToken={`${track.id}:${shown?.id ?? ""}`}
          />
        </div>
      </div>
    </figure>
  );
}

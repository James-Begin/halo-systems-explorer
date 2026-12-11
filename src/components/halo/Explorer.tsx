import { ArrowLeft, ArrowRight, FileCode2 } from "lucide-react";
import { useMemo, useState } from "react";
import { BASE_SHORT, codeKey } from "@/data/codeFiles";
import type { ArchitectureNode, PipelineStage, TrackData } from "@/data/types";
import { diffStats, parseUnifiedDiff } from "@/lib/diff";
import { cn } from "@/lib/utils";
import { CodeViewer, useCodeFile } from "./CodeViewer";
import { BADGE_BAR, BadgePill } from "./ui";

function Arrow() {
  return (
    <svg width="12" height="18" viewBox="0 0 12 18" className="mx-auto block text-muted-foreground/70" aria-hidden>
      <path d="M6 0v14" stroke="currentColor" strokeWidth="1" />
      <path d="M2.5 11.5 6 16l3.5-4.5" fill="none" stroke="currentColor" strokeWidth="1" />
    </svg>
  );
}

/** Left gutter of a stage: the residual skip line that runs beside the blocks it bypasses. */
function ResidualGutter({ pos, last }: { pos: ArchitectureNode["residual"]; last: boolean }) {
  return (
    <div className="relative w-5 shrink-0" aria-hidden>
      {pos === "start" ? (
        <>
          <span className="absolute left-1.5 top-[22px] h-px w-3.5 bg-primary/50" />
          <span className="absolute bottom-0 left-1.5 top-[22px] w-px bg-primary/50" />
          <span className="absolute left-[3px] top-[19px] size-[7px] rounded-full border border-primary/70 bg-background" />
        </>
      ) : pos === "mid" ? (
        <span className="absolute bottom-0 left-1.5 top-0 w-px bg-primary/50" />
      ) : pos === "end" ? (
        <>
          <span className="absolute left-1.5 top-0 h-[22px] w-px bg-primary/50" />
          <span className="absolute left-1.5 top-[22px] h-px w-3.5 bg-primary/50" />
          <span className="num absolute left-0 top-[15px] flex size-[14px] items-center justify-center rounded-full border border-primary/70 bg-background text-[10px] leading-none text-primary">
            +
          </span>
        </>
      ) : null}
      {last ? null : null}
    </div>
  );
}

function NodeCard({ node, onSelect }: { node: ArchitectureNode; onSelect: (id: string) => void }) {
  return (
    <button
      type="button"
      onClick={() => onSelect(node.id)}
      className="group relative flex w-full items-start gap-3 overflow-hidden rounded-md border bg-panel-2 py-2 pl-3.5 pr-2.5 text-left transition-colors hover:border-primary/60 focus-visible:border-primary focus-visible:outline-hidden"
    >
      <span className={cn("absolute inset-y-0 left-0 w-[3px]", BADGE_BAR[node.badge])} />
      <span className="min-w-0 flex-1">
        <span className="block text-[13px] font-medium leading-5 text-foreground group-hover:text-primary">{node.name}</span>
        <span className="num block truncate text-[11px] leading-4 text-muted-foreground">{node.shape}</span>
      </span>
      <span className="flex shrink-0 flex-col items-end gap-1">
        <BadgePill badge={node.badge} />
        {node.tag ? <span className="num text-[10px] leading-4 text-muted-foreground">{node.tag}</span> : null}
      </span>
    </button>
  );
}

function Stage({ stage, onSelect }: { stage: PipelineStage; onSelect: (id: string) => void }) {
  const hasResidual = stage.nodes.some((n) => n.residual);
  return (
    <div className="rounded-md border bg-card">
      <div className="flex flex-wrap items-baseline gap-x-2 border-b px-3 py-1.5">
        <span className="num text-[10px] tracking-widest text-muted-foreground">STAGE {stage.index}</span>
        <span className="text-xs font-semibold">{stage.title}</span>
        {stage.subtitle ? <span className="num text-[10px] text-muted-foreground">{stage.subtitle}</span> : null}
      </div>
      <div className={cn("px-3", stage.compact ? "py-2" : "py-3")}>
        {stage.nodes.map((node, i) => {
          const last = i === stage.nodes.length - 1;
          return (
            <div key={node.id} className="flex">
              {hasResidual ? <ResidualGutter pos={node.residual} last={last} /> : null}
              <div className="min-w-0 flex-1">
                <NodeCard node={node} onSelect={onSelect} />
                {last ? null : <Arrow />}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function Flowchart({ track, onSelect }: { track: TrackData; onSelect: (id: string) => void }) {
  return (
    <div className="animate-diagram-in p-3">
      <div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
        <span className="font-medium text-foreground">{track.model}</span>
        <span className="num">{track.branch}</span>
        <span className="ml-auto flex items-center gap-1.5">
          <BadgePill badge="UNIQUE" />
          <BadgePill badge="SHARED" />
          <BadgePill badge="STOCK" />
        </span>
      </div>
      {track.stages.map((stage, i) => (
        <div key={stage.id}>
          <Stage stage={stage} onSelect={onSelect} />
          {i < track.stages.length - 1 ? <Arrow /> : null}
        </div>
      ))}
      <p className="mt-3 text-[11px] text-muted-foreground">Click a block to inspect it and open its source on the right.</p>
    </div>
  );
}

function FileDelta({ branch, path }: { branch: string; path: string }) {
  const { file, loading } = useCodeFile(codeKey(branch, path));
  const stats = useMemo(() => (file?.diffContent ? diffStats(parseUnifiedDiff(file.diffContent)) : null), [file]);
  return (
    <li className="flex items-center gap-2">
      <FileCode2 className="size-3 shrink-0 text-muted-foreground" />
      <span className="num min-w-0 truncate text-[11px]" title={path}>
        {path}
      </span>
      <span className="num ml-auto shrink-0 text-[10px]">
        {loading ? (
          <span className="text-muted-foreground">...</span>
        ) : stats ? (
          <>
            <span className="text-unique">+{stats.added}</span> <span className="text-removed">-{stats.removed}</span>
          </>
        ) : file?.synced ? (
          <span className="text-muted-foreground">unchanged vs {BASE_SHORT}</span>
        ) : (
          <span className="text-muted-foreground">delta after sync</span>
        )}
      </span>
    </li>
  );
}

function List({ title, items, empty }: { title: string; items: string[]; empty: string }) {
  return (
    <div>
      <h4 className="num mb-1 text-[10px] uppercase tracking-widest text-muted-foreground">{title}</h4>
      {items.length ? (
        <ul className="space-y-1 text-xs leading-5 text-foreground/90">
          {items.map((x) => (
            <li key={x} className="flex gap-2">
              <span className="mt-2 size-1 shrink-0 rounded-full bg-muted-foreground" />
              {x}
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-xs text-muted-foreground">{empty}</p>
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
    <div className="flex h-full flex-col">
      <div className="shrink-0 border-b bg-card">
        <div className="flex items-center gap-2 px-3 py-1.5">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex h-6 items-center gap-1 rounded-sm border px-1.5 text-[11px] text-muted-foreground transition-colors hover:border-primary/60 hover:text-foreground"
          >
            <ArrowLeft className="size-3" />
            Back to Diagram
          </button>
          <span className="num ml-auto text-[10px] text-muted-foreground">
            {all.findIndex((n) => n.id === node.id) + 1}/{all.length}
          </span>
        </div>
        <div className="thin-scroll flex gap-1 overflow-x-auto px-3 pb-2" role="tablist" aria-label="Blocks">
          {all.map((n) => (
            <button
              key={n.id}
              type="button"
              role="tab"
              aria-selected={n.id === node.id}
              title={n.name}
              onClick={() => onSelect(n.id)}
              className={cn(
                "inline-flex h-6 max-w-[160px] shrink-0 items-center gap-1.5 rounded-full border px-2 text-[10px] transition-colors",
                n.id === node.id ? "border-primary/60 bg-primary/10 text-primary" : "text-muted-foreground hover:text-foreground",
              )}
            >
              <span className={cn("size-1.5 shrink-0 rounded-full", BADGE_BAR[n.badge])} />
              <span className="truncate">{n.name}</span>
            </button>
          ))}
        </div>
      </div>

      <div key={node.id} className="thin-scroll animate-inspector-zoom min-h-0 flex-1 origin-top space-y-4 overflow-y-auto p-4">
        <div>
          <div className="mb-1.5 flex items-center gap-2">
            <BadgePill badge={node.badge} />
            {node.tag ? <span className="num text-[11px] text-muted-foreground">{node.tag}</span> : null}
          </div>
          <h3 className="text-base font-semibold leading-6 tracking-tight">{node.name}</h3>
          <p className="num text-[11px] text-muted-foreground">{node.shape}</p>
        </div>

        <div className="rounded-md border bg-card p-3">
          <h4 className="num mb-1.5 text-[10px] uppercase tracking-widest text-muted-foreground">Files and line delta vs {BASE_SHORT}</h4>
          {node.files.length ? (
            <ul className="space-y-1">
              {node.files.map((f) => (
                <FileDelta key={f} branch={track.branch} path={f} />
              ))}
            </ul>
          ) : (
            <p className="text-xs text-muted-foreground">No file changed for this block.</p>
          )}
          {node.newFiles?.length ? (
            <p className="mt-2 text-[11px] text-muted-foreground">
              New on the branch: <span className="num text-unique">{node.newFiles.join(", ")}</span>. It opens here once the branch is synced.
            </p>
          ) : null}
        </div>

        {node.before.length || node.after.length ? (
          <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-stretch gap-2">
            <div className="rounded-md border border-removed/30 bg-removed/5 p-3">
              <h4 className="num mb-1.5 text-[10px] uppercase tracking-widest text-removed">Before, {BASE_SHORT}</h4>
              <ul className="space-y-1 text-xs leading-5">
                {node.before.map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ul>
            </div>
            <ArrowRight className="size-4 self-center text-muted-foreground" aria-hidden />
            <div className="rounded-md border border-unique/30 bg-unique/5 p-3">
              <h4 className="num mb-1.5 text-[10px] uppercase tracking-widest text-unique">After, {track.branch}</h4>
              <ul className="space-y-1 text-xs leading-5">
                {node.after.map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ul>
            </div>
          </div>
        ) : null}

        {node.what ? (
          <div>
            <h4 className="num mb-1 text-[10px] uppercase tracking-widest text-muted-foreground">What it does</h4>
            <p className="text-xs leading-5 text-foreground/90">{node.what}</p>
          </div>
        ) : null}
        {node.why ? (
          <div>
            <h4 className="num mb-1 text-[10px] uppercase tracking-widest text-muted-foreground">Why it is faster</h4>
            <p className="text-xs leading-5 text-foreground/90">{node.why}</p>
          </div>
        ) : null}
        {node.badge === "STOCK" ? null : (
          <>
            <List title="Parity checks" items={node.parity} empty="None listed." />
            <List title="Fallback guards" items={node.fallbacks} empty="No block-specific guard listed; the kit's loss and order checks cover this path." />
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
  // With the diagram open, the viewer shows the track's first block of its own work.
  const fallback = all.find((n) => n.badge === "UNIQUE" && n.files.length) ?? all.find((n) => n.files.length);
  const shown = node ?? fallback;

  return (
    <div className="grid overflow-hidden rounded-lg border lg:grid-cols-[44fr_56fr]">
      <div className="h-[600px] min-w-0 overflow-hidden border-b bg-background lg:h-[720px] lg:border-b-0 lg:border-r">
        {node ? (
          <Inspector track={track} node={node} onSelect={setSelected} onBack={() => setSelected(null)} />
        ) : (
          <div className="thin-scroll h-full overflow-y-auto">
            <Flowchart track={track} onSelect={setSelected} />
          </div>
        )}
      </div>
      <div className="h-[600px] min-w-0 overflow-hidden lg:h-[720px]">
        <CodeViewer
          branch={track.branch}
          files={shown?.files ?? []}
          focusPattern={shown?.focusPattern}
          syncToken={`${track.id}:${shown?.id ?? ""}`}
        />
      </div>
    </div>
  );
}

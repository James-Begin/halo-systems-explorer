import { benchmarks, H100_GIB } from "@/data/benchmarks";
import { BASE_SHORT, REPO_URL } from "@/data/codeFiles";
import { trackById } from "@/data/tracks";
import type { TrackData } from "@/data/types";
import { Explorer } from "./Explorer";
import { Writeup } from "./Writeup";

const fmt = (v: number, digits = 1) =>
  v.toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits });

function MetricBar({
  label,
  baseLabel,
  headLabel,
  basePct,
  headPct,
  accent = "primary",
  sub,
}: {
  label: string;
  baseLabel: string;
  headLabel: string;
  basePct: number;
  headPct: number;
  accent?: "primary" | "unique";
  sub?: string;
}) {
  return (
    <div className="rounded-sm border bg-[#FAFBFD] px-3.5 py-2.5">
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-xs text-muted-foreground">{label}</span>
        {sub ? <span className="num shrink-0 whitespace-nowrap text-[11px] font-medium text-primary">{sub}</span> : null}
      </div>
      <div className="mt-2 space-y-1.5">
        <div className="flex items-center gap-2">
          <span className="w-8 shrink-0 text-[10px] text-muted-foreground">Base</span>
          <div className="h-2 flex-1 overflow-hidden rounded-[2px] bg-[#E8ECF2]">
            <div className="h-full rounded-[2px] bg-[#94A3B8]" style={{ width: `${Math.max(4, Math.min(100, basePct))}%` }} />
          </div>
          <span className="num shrink-0 whitespace-nowrap text-right text-[11px] text-muted-foreground">{baseLabel}</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-8 shrink-0 text-[10px] font-medium text-foreground">Head</span>
          <div className="h-2 flex-1 overflow-hidden rounded-[2px] bg-[#E8ECF2]">
            <div
              className={accent === "unique" ? "h-full rounded-[2px] bg-[#166534]" : "h-full rounded-[2px] bg-[#1E40AF]"}
              style={{ width: `${Math.max(4, Math.min(100, headPct))}%` }}
            />
          </div>
          <span className="num shrink-0 whitespace-nowrap text-right text-[11px] font-semibold text-foreground">{headLabel}</span>
        </div>
      </div>
    </div>
  );
}

function VisualMetricsStrip({ track }: { track: TrackData }) {
  const rows = benchmarks[track.id]?.rows ?? [];
  const gpuRow = rows.find((r) => r.category === "sft-step-time");
  const dpRow = rows.find((r) => r.category === "data-processing");
  const tokRow = rows.find((r) => r.category === "tokenization");

  if (gpuRow) {
    const counted = gpuRow.points.filter((p) => p.counted && p.base !== undefined && p.head !== undefined);
    const geomBase = Math.exp(counted.reduce((s, p) => s + Math.log(p.base!), 0) / Math.max(1, counted.length));
    const geomHead = Math.exp(counted.reduce((s, p) => s + Math.log(p.head!), 0) / Math.max(1, counted.length));
    const maxVramPt = counted.reduce((best, p) => ((p.baseVram ?? 0) > (best?.baseVram ?? 0) ? p : best), counted[0]);
    const headOnlyFits = gpuRow.points.filter((p) => p.baseFit === "OOM" && p.headFit === "FIT");
    const vramDelta = maxVramPt?.baseVram && maxVramPt?.headVram ? maxVramPt.baseVram - maxVramPt.headVram : 0;

    return (
      <div className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <MetricBar
          label="Geomean throughput"
          baseLabel={`${fmt(geomBase)} t/s`}
          headLabel={`${fmt(geomHead)} t/s`}
          basePct={(geomBase / geomHead) * 100}
          headPct={100}
          sub={`${gpuRow.gain.toFixed(2)}x`}
        />
        {maxVramPt?.baseVram && maxVramPt?.headVram ? (
          <MetricBar
            label={`Peak VRAM (${maxVramPt.label})`}
            baseLabel={`${fmt(maxVramPt.baseVram)} GiB`}
            headLabel={`${fmt(maxVramPt.headVram)} GiB`}
            basePct={(maxVramPt.baseVram / H100_GIB) * 100}
            headPct={(maxVramPt.headVram / H100_GIB) * 100}
            accent="unique"
            sub={`-${fmt(vramDelta)} GiB`}
          />
        ) : null}
        {dpRow ? (
          <MetricBar
            label="16-CPU data bake"
            baseLabel={`${dpRow.points[0]?.baseTime?.toFixed(1)} s`}
            headLabel={`${dpRow.points[0]?.headTime?.toFixed(3)} s`}
            basePct={100}
            headPct={((dpRow.points[0]?.headTime ?? 1) / (dpRow.points[0]?.baseTime ?? 30)) * 100}
            accent="unique"
            sub={`${dpRow.gain.toFixed(1)}x`}
          />
        ) : (
          <div className="rounded-sm border bg-[#FAFBFD] px-3.5 py-2.5">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-xs text-muted-foreground">Context unlocked (80 GiB)</span>
              <span className="num text-[11px] font-medium text-unique">Base OOM</span>
            </div>
            <div className="mt-2.5 flex flex-wrap gap-2">
              {headOnlyFits.map((p) => (
                <div key={p.id} className="rounded-[2px] border border-[#1E6F43]/35 bg-[#F2FAF5] px-2 py-1">
                  <div className="num text-xs font-semibold text-[#166534]">{p.label}</div>
                  <div className="num text-[10px] text-muted-foreground">{p.headVram ? `${fmt(p.headVram)} GiB` : "fits"}</div>
                </div>
              ))}
            </div>
          </div>
        )}
        <div className="rounded-sm border bg-[#FAFBFD] px-3.5 py-2.5">
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-xs text-muted-foreground">Verification</span>
            <span className="num text-[11px] font-semibold text-unique">7/7 pass</span>
          </div>
          <div className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1 text-[11px]">
            <div>
              <span className="text-muted-foreground">Repeats </span>
              <span className="num font-medium text-foreground">3 / side</span>
            </div>
            <div>
              <span className="text-muted-foreground">Seed </span>
              <span className="num font-medium text-foreground">42</span>
            </div>
            <div>
              <span className="text-muted-foreground">Head </span>
              <span className="num font-medium text-foreground">{gpuRow.headCommit}</span>
            </div>
            <div>
              <span className="text-muted-foreground">Kit </span>
              <span className="num font-medium text-unique">clean</span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // CPU-only tracks
  const dp = dpRow?.points[0];
  const tok = tokRow?.points[0];
  return (
    <div className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {dp && dpRow ? (
        <MetricBar
          label="Data-processing wall time"
          baseLabel={`${dp.baseTime?.toFixed(2)} s`}
          headLabel={`${dp.headTime?.toFixed(3)} s`}
          basePct={100}
          headPct={((dp.headTime ?? 1) / (dp.baseTime ?? 30)) * 100}
          accent="unique"
          sub={`${dpRow.gain.toFixed(2)}x`}
        />
      ) : null}
      {dp && dpRow ? (
        <MetricBar
          label="End-to-end throughput"
          baseLabel={`${fmt(dp.base ?? 0, 0)} r/s`}
          headLabel={`${fmt(dp.head ?? 0, 0)} r/s`}
          basePct={((dp.base ?? 1) / (dp.head ?? 1)) * 100}
          headPct={100}
          sub="16 CPUs"
        />
      ) : null}
      {tok && tokRow ? (
        <MetricBar
          label="Standalone tokenization"
          baseLabel={`${((tok.base ?? 0) / 1e6).toFixed(1)}M t/s`}
          headLabel={`${((tok.head ?? 0) / 1e6).toFixed(1)}M t/s`}
          basePct={((tok.base ?? 1) / (tok.head ?? 1)) * 100}
          headPct={100}
          sub={`${tokRow.gain.toFixed(2)}x`}
        />
      ) : null}
      <div className="rounded-sm border bg-[#FAFBFD] px-3.5 py-2.5">
        <div className="flex items-baseline justify-between gap-2">
          <span className="text-xs text-muted-foreground">Verification</span>
          <span className="num text-[11px] font-semibold text-unique">4/4 pass</span>
        </div>
        <div className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1 text-[11px]">
          <div>
            <span className="text-muted-foreground">Repeats </span>
            <span className="num font-medium text-foreground">3 cold</span>
          </div>
          <div>
            <span className="text-muted-foreground">Digests </span>
            <span className="num font-medium text-unique">bit-exact</span>
          </div>
          <div>
            <span className="text-muted-foreground">Unicode </span>
            <span className="num font-medium text-foreground">0 diffs</span>
          </div>
          <div>
            <span className="text-muted-foreground">Head </span>
            <span className="num font-medium text-foreground">{dpRow?.headCommit}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

export function TrackPage({ id }: { id: string }) {
  const track = trackById(id);
  return (
    <main className="mx-auto max-w-[1440px] overflow-x-clip px-4 pb-24 pt-6 sm:px-6">
      <header className="mb-4 flex flex-wrap items-end justify-between gap-x-6 gap-y-2 border-b border-foreground/20 pb-3.5">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
            <span className="num font-medium text-foreground">{track.trackId}</span>
            <span>Team lead: <span className="num text-foreground">@James-Begin</span></span>
            <span>
              Branch:{" "}
              <a
                href={`${REPO_URL}/tree/${track.branch}`}
                target="_blank"
                rel="noreferrer"
                className="num text-primary hover:underline underline-offset-4"
              >
                {track.branch}
              </a>
            </span>
            <span>Base: <span className="num text-foreground">{BASE_SHORT}</span></span>
          </div>
          <h1 className="font-serif-display mt-1 [overflow-wrap:anywhere] text-[24px] font-semibold leading-tight tracking-[-0.015em] text-foreground sm:text-[30px]">
            {track.model}
          </h1>
        </div>
        <div className="text-right">
          <div className="num text-2xl font-semibold tracking-tight text-primary sm:text-[28px]">{track.headline}</div>
          <div className="text-xs text-muted-foreground">{track.setup}</div>
        </div>
      </header>

      <VisualMetricsStrip track={track} />

      <Explorer key={track.id} track={track} />

      <div className="mx-auto mt-12 max-w-[1160px]">
        <Writeup key={`writeup-${track.id}`} track={track} />
      </div>
    </main>
  );
}

export function trackHead(id: string) {
  const t = trackById(id);
  const title = `${t.model} — ${t.headline} | Halo Optimization Notes`;
  return {
    meta: [
      { title },
      { name: "description", content: t.summary },
      { property: "og:title", content: title },
      { property: "og:description", content: t.summary },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary" },
    ],
  };
}

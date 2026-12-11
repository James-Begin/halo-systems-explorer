import { useEffect, useState } from "react";
import { Bar, BarChart, CartesianGrid, Cell, LabelList, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { H100_GIB, RUN, benchmarks } from "@/data/benchmarks";
import { BASE_COMMIT, BASE_SHORT, REPO_URL } from "@/data/codeFiles";
import { CONTAINER, PACKAGE_VERSIONS, PLATFORMS } from "@/data/tracks";
import type { BenchmarkPoint, Kpi, RowResult, TrackData } from "@/data/types";
import { cn } from "@/lib/utils";
import { BadgePill, CopyButton, Section } from "./ui";

const fmt = (v: number | undefined, digits = 1) =>
  v === undefined ? "—" : v.toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits });

const TONE: Record<NonNullable<Kpi["tone"]>, string> = {
  unique: "text-unique",
  shared: "text-shared",
  removed: "text-foreground",
  primary: "text-primary",
};

export function KpiStrip({ kpis }: { kpis: Kpi[] }) {
  return (
    <dl className="grid grid-cols-2 gap-x-8 gap-y-5 border-y border-foreground/20 py-4 md:grid-cols-3 xl:grid-cols-6">
      {kpis.map((k) => (
        <div key={k.label} className="min-w-0">
          <dt className="text-xs text-muted-foreground">{k.label}</dt>
          <dd className={cn("num mt-1 text-lg font-semibold leading-snug", k.tone ? TONE[k.tone] : "text-foreground")}>{k.value}</dd>
          {k.sub ? <div className="mt-0.5 text-[11px] leading-4 text-muted-foreground">{k.sub}</div> : null}
        </div>
      ))}
    </dl>
  );
}

function useMounted() {
  const [m, setM] = useState(false);
  useEffect(() => setM(true), []);
  return m;
}

const AXIS = { fontSize: 11, fontFamily: "var(--font-mono)", fill: "#535A6B" };
const TOOLTIP = {
  contentStyle: { background: "#FFFFFF", border: "1px solid #D5DBE5", borderRadius: 4, fontSize: 12, fontFamily: "var(--font-mono)", boxShadow: "0 2px 8px rgba(15,23,42,0.06)" },
  labelStyle: { color: "#14171F", fontWeight: 600 },
  itemStyle: { color: "#14171F" },
  cursor: { fill: "rgba(30, 64, 175, 0.05)" },
};
const LABEL = { fontSize: 10, fontFamily: "var(--font-mono)" };

type View = "throughput" | "speedup" | "vram";

function compact(v: number) {
  if (v >= 1e6) return `${(v / 1e6).toFixed(1)}M`;
  if (v >= 1e4) return `${(v / 1e3).toFixed(1)}k`;
  return v.toLocaleString("en-US", { maximumFractionDigits: 1 });
}

function ChartBody({ row, view }: { row: RowResult; view: View }) {
  const gpu = row.category === "sft-step-time";
  if (view === "vram" && !gpu) {
    return (
      <p className="flex h-full items-center justify-center text-xs text-muted-foreground">
        CPU-only reference row (16 CPUs): no GPU VRAM is measured.
      </p>
    );
  }
  if (view === "throughput") {
    const data = row.points.map((p) => ({ name: p.label, Base: p.base ?? null, Head: p.head ?? null, baseOom: p.baseFit === "OOM" }));
    return (
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 20, right: 8, left: 0, bottom: 0 }} barGap={3}>
          <CartesianGrid stroke="#E2E8F0" vertical={false} />
          <XAxis dataKey="name" tick={AXIS} tickLine={false} axisLine={{ stroke: "#CBD5E1" }} />
          <YAxis tick={AXIS} tickLine={false} axisLine={false} width={58} tickFormatter={compact} />
          <Tooltip {...TOOLTIP} formatter={(v: number) => `${fmt(v)} ${row.unit}`} />
          <Bar dataKey="Base" fill="#B8C2CE" radius={[2, 2, 0, 0]} isAnimationActive={false}>
            <LabelList dataKey="Base" position="top" formatter={(v: number | null) => (v === null ? "" : compact(v))} style={{ ...LABEL, fill: "#64748B" }} />
          </Bar>
          <Bar dataKey="Head" fill="#1E40AF" radius={[2, 2, 0, 0]} isAnimationActive={false}>
            <LabelList dataKey="Head" position="top" formatter={(v: number | null) => (v === null ? "" : compact(v))} style={{ ...LABEL, fill: "#1E40AF", fontWeight: 500 }} />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    );
  }
  if (view === "speedup") {
    const data = row.points.filter((p) => p.speedup !== undefined).map((p) => ({ name: p.label, Speedup: p.speedup }));
    return (
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 20, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid stroke="#E2E8F0" vertical={false} />
          <XAxis dataKey="name" tick={AXIS} tickLine={false} axisLine={{ stroke: "#CBD5E1" }} />
          <YAxis tick={AXIS} tickLine={false} axisLine={false} width={44} tickFormatter={(v: number) => `${v}x`} />
          <Tooltip {...TOOLTIP} formatter={(v: number) => `${v.toFixed(4)}x`} />
          <ReferenceLine y={1} stroke="#94A3B8" strokeDasharray="3 3" />
          <ReferenceLine
            y={row.gain}
            stroke="#166534"
            strokeDasharray="4 3"
            label={{ value: `geomean ${row.gain.toFixed(4)}x`, position: "insideTopLeft", fill: "#166534", ...LABEL }}
          />
          <Bar dataKey="Speedup" fill="#1E40AF" radius={[2, 2, 0, 0]} maxBarSize={54} isAnimationActive={false}>
            <LabelList dataKey="Speedup" position="top" formatter={(v: number) => `${v.toFixed(2)}x`} style={{ ...LABEL, fill: "#1E40AF", fontWeight: 500 }} />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    );
  }
  const data = row.points.map((p) => ({
    name: p.label,
    Base: p.baseFit === "OOM" ? H100_GIB : (p.baseVram ?? null),
    Head: p.headFit === "OOM" ? H100_GIB : (p.headVram ?? null),
    baseOom: p.baseFit === "OOM",
    headOom: p.headFit === "OOM",
  }));
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data} margin={{ top: 20, right: 8, left: 0, bottom: 0 }} barGap={3}>
        <CartesianGrid stroke="#E2E8F0" vertical={false} />
        <XAxis dataKey="name" tick={AXIS} tickLine={false} axisLine={{ stroke: "#CBD5E1" }} />
        <YAxis tick={AXIS} tickLine={false} axisLine={false} width={44} domain={[0, 90]} ticks={[0, 20, 40, 60, 80]} />
        <Tooltip
          {...TOOLTIP}
          formatter={(v: number, name: string, item: { payload?: { baseOom: boolean; headOom: boolean } }) =>
            (name === "Base" ? item.payload?.baseOom : item.payload?.headOom) ? "OOM" : `${fmt(v)} GiB`
          }
        />
        <ReferenceLine y={H100_GIB} stroke="#991B1B" strokeDasharray="4 3" label={{ value: "H100 80 GiB limit", position: "insideBottomLeft", fill: "#991B1B", ...LABEL }} />
        <Bar dataKey="Base" radius={[2, 2, 0, 0]} isAnimationActive={false}>
          {data.map((d) => (
            <Cell key={d.name} fill={d.baseOom ? "#DC2626" : "#B8C2CE"} fillOpacity={d.baseOom ? 0.28 : 1} />
          ))}
          <LabelList
            dataKey="Base"
            position="top"
            content={(props) => {
              const { x, y, width, index } = props as { x: number; y: number; width: number; index: number };
              const d = data[index];
              if (!d || d.Base === null) return null;
              return (
                <text x={x + width / 2} y={y - 4} textAnchor="middle" style={LABEL} fill={d.baseOom ? "#991B1B" : "#64748B"}>
                  {d.baseOom ? "OOM" : d.Base}
                </text>
              );
            }}
          />
        </Bar>
        <Bar dataKey="Head" radius={[2, 2, 0, 0]} isAnimationActive={false}>
          {data.map((d) => (
            <Cell key={d.name} fill={d.headOom ? "#DC2626" : "#1E40AF"} fillOpacity={d.headOom ? 0.28 : 1} />
          ))}
          <LabelList
            dataKey="Head"
            position="top"
            content={(props) => {
              const { x, y, width, index } = props as { x: number; y: number; width: number; index: number };
              const d = data[index];
              if (!d || d.Head === null) return null;
              return (
                <text x={x + width / 2} y={y - 4} textAnchor="middle" style={LABEL} fill={d.headOom ? "#991B1B" : "#1E40AF"}>
                  {d.headOom ? "OOM" : d.Head}
                </text>
              );
            }}
          />
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

function Fit({ p }: { p: BenchmarkPoint }) {
  if (p.baseFit === "OOM" && p.headFit === "OOM") return <span className="text-removed">OOM on both</span>;
  if (p.baseFit === "OOM") return <span className="text-unique">Head-only fit (not counted)</span>;
  return <span className="text-muted-foreground">Counted</span>;
}

function ResultTable({ row }: { row: RowResult }) {
  const gpu = row.category === "sft-step-time";
  return (
    <div className="mt-6">
      <div className="mb-2 flex flex-wrap items-baseline gap-x-5 gap-y-1 text-xs text-muted-foreground">
        <span className="num font-medium text-foreground">{row.row}</span>
        <span className="num">head {row.headCommit}</span>
        <span className="num">
          gain <span className="font-semibold text-primary">{row.gain.toFixed(4)}x</span>
        </span>
        <span className="num text-unique">
          {gpu ? `${RUN.checksPassed}/${RUN.checksTotal}` : "4/4"} kit checks pass
        </span>
        <span className="num">
          modified={String(RUN.modified)}, kit_modified={String(RUN.kitModified)}
        </span>
      </div>
      <div className="thin-scroll overflow-x-auto">
        <table className="num w-full min-w-[700px] border-y-[1.5px] border-foreground text-right text-xs">
          <thead>
            <tr className="border-b border-foreground/30 font-sans text-muted-foreground">
              <th className="py-2 pr-3 text-left font-medium">Point</th>
              <th className="px-3 py-2 font-medium">Base ({row.unit})</th>
              <th className="px-3 py-2 font-medium">Head ({row.unit})</th>
              <th className="px-3 py-2 font-medium">Speedup</th>
              {gpu ? (
                <>
                  <th className="px-3 py-2 font-medium">Peak VRAM (GiB)</th>
                  <th className="px-3 py-2 font-medium">Step-1 loss</th>
                </>
              ) : (
                <th className="px-3 py-2 font-medium">Wall time (s)</th>
              )}
              <th className="py-2 pl-3 text-left font-medium">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/70">
            {row.points.map((p) => (
              <tr key={p.id} className="hover:bg-card/80">
                <td className="py-2 pr-3 text-left font-medium text-foreground">{p.label}</td>
                <td className={cn("px-3 py-2", p.baseFit === "OOM" && "text-removed")}>{p.baseFit === "OOM" ? "OOM" : fmt(p.base)}</td>
                <td className={cn("px-3 py-2 font-medium", p.headFit === "OOM" ? "text-removed" : "text-foreground")}>{p.headFit === "OOM" ? "OOM" : fmt(p.head)}</td>
                <td className="px-3 py-2 font-semibold text-primary">{p.speedup === undefined ? "—" : `${p.speedup.toFixed(4)}x`}</td>
                {gpu ? (
                  <>
                    <td className="px-3 py-2 text-muted-foreground">
                      {p.baseVram === undefined ? "—" : fmt(p.baseVram)} to {p.headVram === undefined ? "—" : fmt(p.headVram)}
                    </td>
                    <td className="px-3 py-2 text-muted-foreground">
                      {p.baseLoss === undefined ? "—" : `${p.baseLoss.toFixed(4)} / ${p.headLoss?.toFixed(4) ?? "—"}`}
                    </td>
                  </>
                ) : (
                  <td className="px-3 py-2 text-muted-foreground">
                    {fmt(p.baseTime, 3)} to {fmt(p.headTime, 3)}
                  </td>
                )}
                <td className="py-2 pl-3 text-left font-sans text-xs">
                  <Fit p={p} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

const VIEWS: [View, string][] = [
  ["throughput", "Throughput"],
  ["speedup", "Speedup ratio"],
  ["vram", "Peak VRAM (GiB)"],
];

function Benchmarks({ track }: { track: TrackData }) {
  const rows = benchmarks[track.id]?.rows ?? [];
  const [rowIdx, setRowIdx] = useState(0);
  const [view, setView] = useState<View>("throughput");
  const mounted = useMounted();
  const row = rows[rowIdx] ?? rows[0];
  if (!row) return null;
  const gpu = row.category === "sft-step-time";

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-2">
        <div className="flex items-center gap-5" role="group" aria-label="Chart view">
          {VIEWS.filter(([v]) => v !== "vram" || gpu).map(([v, label]) => (
            <button
              key={v}
              type="button"
              aria-pressed={view === v}
              onClick={() => setView(v)}
              className={cn(
                "border-b-2 pb-1 text-xs transition-colors",
                view === v ? "border-primary font-medium text-foreground" : "border-transparent text-muted-foreground hover:text-foreground",
              )}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
          {rows.length > 1 ? (
            <div className="flex items-center gap-3">
              {rows.map((r, i) => (
                <button
                  key={r.row}
                  type="button"
                  onClick={() => {
                    setRowIdx(i);
                    if (r.category !== "sft-step-time" && view === "vram") setView("throughput");
                  }}
                  className={cn(
                    "num text-[11px] transition-colors",
                    i === rowIdx ? "font-semibold text-primary underline underline-offset-4" : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {r.category}
                </button>
              ))}
            </div>
          ) : null}
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block size-2.5 rounded-[1px] bg-[#B8C2CE]" />
            Base {BASE_SHORT}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block size-2.5 rounded-[1px] bg-[#1E40AF]" />
            Head {row.headCommit}
          </span>
        </div>
      </div>

      <div className="mt-4 h-[290px]" data-testid="benchmark-chart">
        {mounted ? <ChartBody row={row} view={view} /> : null}
      </div>

      <p className="mt-2 text-xs text-muted-foreground">
        {view === "throughput"
          ? `${row.unit}, higher is better. Missing base bars at 8k or 16k indicate base OOM on 80 GiB H100.`
          : view === "speedup"
            ? "Per-point head/base ratio over points both sides fit. Dashed line marks the row's geometric mean."
            : "Peak allocated memory (GiB). Faded crimson bars at 80 GiB mark out-of-memory points."}
      </p>

      <ResultTable row={row} />
    </div>
  );
}

function Command({ text }: { text: string }) {
  return (
    <div className="flex items-center gap-2 rounded-sm border bg-card px-3 py-2">
      <code className="num min-w-0 flex-1 overflow-x-auto text-xs text-foreground">{text}</code>
      <CopyButton text={text} label="Copy" className="shrink-0" />
    </div>
  );
}

export function Writeup({ track }: { track: TrackData }) {
  return (
    <div className="space-y-14">
      <section id="summary" className="scroll-mt-20">
        <KpiStrip kpis={track.kpis} />
      </section>

      <Section id="benchmarks" title="Benchmarks" aside={`3 interleaved repeats per side · seed 42 · base ${BASE_SHORT}`}>
        <Benchmarks track={track} />
      </Section>

      <Section id="attribution" title="Unique vs. shared attribution" aside="Each shared component is credited once across tracks.">
        <div className="overflow-x-auto">
          <table className="w-full border-y-[1.5px] border-foreground text-left text-[13px]">
            <thead>
              <tr className="border-b border-foreground/30 text-xs text-muted-foreground">
                <th className="py-2 pr-4 font-medium">Component</th>
                <th className="px-4 py-2 font-medium">Scope</th>
                <th className="hidden py-2 pl-4 font-medium sm:table-cell">Credit</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/70">
              {track.attribution.map((a) => (
                <tr key={a.component}>
                  <td className="py-2.5 pr-4 text-foreground">
                    {a.component}
                    <span className="mt-0.5 block text-xs text-muted-foreground sm:hidden">{a.credit}</span>
                  </td>
                  <td className="px-4 py-2.5">
                    <BadgePill badge={a.badge} short />
                  </td>
                  <td className="hidden py-2.5 pl-4 text-muted-foreground sm:table-cell">{a.credit}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      <Section id="reproduce" title="How to reproduce">
        <div className="grid gap-10 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          <div className="space-y-2.5">
            {track.reproduce.commands.map((c) => (
              <Command key={c} text={c} />
            ))}
            <dl className="grid grid-cols-[110px_minmax(0,1fr)] gap-x-4 gap-y-2 pt-3 text-xs">
              <dt className="text-muted-foreground">Container</dt>
              <dd className="num break-all text-foreground">{CONTAINER}</dd>
              <dt className="text-muted-foreground">Base commit</dt>
              <dd className="num break-all text-foreground">{BASE_COMMIT}</dd>
              <dt className="text-muted-foreground">Branch</dt>
              <dd className="num">
                <a className="text-primary hover:underline underline-offset-4" href={`${REPO_URL}/tree/${track.branch}`} target="_blank" rel="noreferrer">
                  James-Begin/halo@{track.branch}
                </a>
              </dd>
              <dt className="text-muted-foreground">Hardware</dt>
              <dd className="text-foreground">{track.reproduce.hardware}</dd>
              <dt className="text-muted-foreground">Cold start</dt>
              <dd className="text-foreground">{track.reproduce.coldStart}</dd>
            </dl>
          </div>
          <div>
            <h3 className="mb-2 text-xs font-semibold text-foreground">Container package versions</h3>
            <table className="num w-full border-y-[1.5px] border-foreground text-xs">
              <tbody className="divide-y divide-border/70">
                {PACKAGE_VERSIONS.map(([name, version]) => (
                  <tr key={name}>
                    <td className="py-1.5 font-sans text-muted-foreground">{name}</td>
                    <td className="py-1.5 text-right text-foreground">{version}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </Section>

      <Section id="limits" title="Limits & fallbacks">
        <div className="grid gap-10 md:grid-cols-2">
          <div>
            <h3 className="mb-2.5 text-sm font-semibold text-foreground">Limits</h3>
            <ul className="space-y-2 text-[14px] leading-relaxed text-foreground/85">
              {track.limits.map((x) => (
                <li key={x} className="flex gap-2.5">
                  <span className="mt-2.5 size-1 shrink-0 rounded-full bg-foreground/40" aria-hidden />
                  <span>{x}</span>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="mb-2.5 text-sm font-semibold text-foreground">Fallbacks</h3>
            <ul className="space-y-2 text-[14px] leading-relaxed text-foreground/85">
              {track.fallbacks.map((x) => (
                <li key={x} className="flex gap-2.5">
                  <span className="mt-2.5 size-1 shrink-0 rounded-full bg-foreground/40" aria-hidden />
                  <span>{x}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </Section>

      <Section id="platforms" title="Platforms used">
        <div className="overflow-x-auto">
          <table className="w-full border-y-[1.5px] border-foreground text-left text-[13px]">
            <thead>
              <tr className="border-b border-foreground/30 text-xs text-muted-foreground">
                <th className="py-2 pr-4 font-medium">Platform</th>
                <th className="px-4 py-2 font-medium">Product</th>
                <th className="py-2 pl-4 font-medium">What ran there</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/70">
              {PLATFORMS.map((p) => (
                <tr key={p.platform}>
                  <td className="py-2.5 pr-4 font-medium text-foreground">{p.platform}</td>
                  <td className="px-4 py-2.5 text-foreground/85">{p.use}</td>
                  <td className="py-2.5 pl-4 text-muted-foreground">{p.scope}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>
    </div>
  );
}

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
    <div className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border bg-border md:grid-cols-3 xl:grid-cols-6">
      {kpis.map((k) => (
        <div key={k.label} className="min-w-0 bg-card p-3">
          <div className="num text-[10px] uppercase tracking-widest text-muted-foreground">{k.label}</div>
          <div className={cn("num mt-1 text-lg font-semibold leading-6", k.tone ? TONE[k.tone] : "text-foreground")}>{k.value}</div>
          {k.sub ? <div className="num mt-0.5 text-[11px] leading-4 text-muted-foreground">{k.sub}</div> : null}
        </div>
      ))}
    </div>
  );
}

function useMounted() {
  const [m, setM] = useState(false);
  useEffect(() => setM(true), []);
  return m;
}

const AXIS = { fontSize: 11, fontFamily: "var(--font-mono)", fill: "var(--muted-foreground)" };
const TOOLTIP = {
  contentStyle: { background: "var(--card)", border: "1px solid var(--border)", borderRadius: 6, fontSize: 12, fontFamily: "var(--font-mono)" },
  labelStyle: { color: "var(--foreground)" },
  itemStyle: { color: "var(--foreground)" },
  cursor: { fill: "color-mix(in oklab, var(--foreground) 5%, transparent)" },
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
        CPU-only row on 16 CPUs: no GPU memory is measured.
      </p>
    );
  }
  if (view === "throughput") {
    const data = row.points.map((p) => ({ name: p.label, Base: p.base ?? null, Head: p.head ?? null, baseOom: p.baseFit === "OOM" }));
    return (
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 18, right: 8, left: 0, bottom: 0 }} barGap={2}>
          <CartesianGrid stroke="var(--border)" vertical={false} />
          <XAxis dataKey="name" tick={AXIS} tickLine={false} axisLine={{ stroke: "var(--border)" }} />
          <YAxis tick={AXIS} tickLine={false} axisLine={false} width={56} tickFormatter={compact} />
          <Tooltip {...TOOLTIP} formatter={(v: number) => `${fmt(v)} ${row.unit}`} />
          <Bar dataKey="Base" fill="var(--stock)" radius={[2, 2, 0, 0]} isAnimationActive={false}>
            <LabelList dataKey="Base" position="top" formatter={(v: number | null) => (v === null ? "" : compact(v))} style={{ ...LABEL, fill: "var(--muted-foreground)" }} />
          </Bar>
          <Bar dataKey="Head" fill="var(--unique)" radius={[2, 2, 0, 0]} isAnimationActive={false}>
            <LabelList dataKey="Head" position="top" formatter={(v: number | null) => (v === null ? "" : compact(v))} style={{ ...LABEL, fill: "var(--unique)" }} />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    );
  }
  if (view === "speedup") {
    const data = row.points.filter((p) => p.speedup !== undefined).map((p) => ({ name: p.label, Speedup: p.speedup }));
    return (
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 18, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid stroke="var(--border)" vertical={false} />
          <XAxis dataKey="name" tick={AXIS} tickLine={false} axisLine={{ stroke: "var(--border)" }} />
          <YAxis tick={AXIS} tickLine={false} axisLine={false} width={44} tickFormatter={(v: number) => `${v}x`} />
          <Tooltip {...TOOLTIP} formatter={(v: number) => `${v.toFixed(4)}x`} />
          <ReferenceLine y={1} stroke="var(--muted-foreground)" strokeDasharray="3 3" />
          <ReferenceLine y={row.gain} stroke="var(--shared)" strokeDasharray="4 3" label={{ value: `row gain ${row.gain.toFixed(4)}x`, position: "insideTopLeft", fill: "var(--shared)", ...LABEL }} />
          <Bar dataKey="Speedup" fill="var(--primary)" radius={[2, 2, 0, 0]} maxBarSize={56} isAnimationActive={false}>
            <LabelList dataKey="Speedup" position="top" formatter={(v: number) => `${v.toFixed(2)}x`} style={{ ...LABEL, fill: "var(--primary)" }} />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    );
  }
  // Peak VRAM: a side that ran out of memory is drawn as a rose bar at the card's capacity.
  const data = row.points.map((p) => ({
    name: p.label,
    Base: p.baseFit === "OOM" ? H100_GIB : (p.baseVram ?? null),
    Head: p.headFit === "OOM" ? H100_GIB : (p.headVram ?? null),
    baseOom: p.baseFit === "OOM",
    headOom: p.headFit === "OOM",
  }));
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data} margin={{ top: 18, right: 8, left: 0, bottom: 0 }} barGap={2}>
        <CartesianGrid stroke="var(--border)" vertical={false} />
        <XAxis dataKey="name" tick={AXIS} tickLine={false} axisLine={{ stroke: "var(--border)" }} />
        <YAxis tick={AXIS} tickLine={false} axisLine={false} width={44} domain={[0, 90]} ticks={[0, 20, 40, 60, 80]} />
        <Tooltip
          {...TOOLTIP}
          formatter={(v: number, name: string, item: { payload?: { baseOom: boolean; headOom: boolean } }) =>
            (name === "Base" ? item.payload?.baseOom : item.payload?.headOom) ? "OOM" : `${fmt(v)} GiB`
          }
        />
        <ReferenceLine y={H100_GIB} stroke="var(--removed)" strokeDasharray="4 3" label={{ value: "H100 80 GiB", position: "insideBottomLeft", fill: "var(--removed)", ...LABEL }} />
        <Bar dataKey="Base" radius={[2, 2, 0, 0]} isAnimationActive={false}>
          {data.map((d) => (
            <Cell key={d.name} fill={d.baseOom ? "var(--removed)" : "var(--stock)"} fillOpacity={d.baseOom ? 0.55 : 1} />
          ))}
          <LabelList
            dataKey="Base"
            position="top"
            content={(props) => {
              const { x, y, width, index } = props as { x: number; y: number; width: number; index: number };
              const d = data[index];
              if (!d || d.Base === null) return null;
              return (
                <text x={x + width / 2} y={y - 4} textAnchor="middle" style={LABEL} fill={d.baseOom ? "var(--removed)" : "var(--muted-foreground)"}>
                  {d.baseOom ? "OOM" : d.Base}
                </text>
              );
            }}
          />
        </Bar>
        <Bar dataKey="Head" radius={[2, 2, 0, 0]} isAnimationActive={false}>
          {data.map((d) => (
            <Cell key={d.name} fill={d.headOom ? "var(--removed)" : "var(--unique)"} fillOpacity={d.headOom ? 0.55 : 1} />
          ))}
          <LabelList
            dataKey="Head"
            position="top"
            content={(props) => {
              const { x, y, width, index } = props as { x: number; y: number; width: number; index: number };
              const d = data[index];
              if (!d || d.Head === null) return null;
              return (
                <text x={x + width / 2} y={y - 4} textAnchor="middle" style={LABEL} fill={d.headOom ? "var(--removed)" : "var(--unique)"}>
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
  if (p.baseFit === "OOM") return <span className="text-unique">head-only fit, not counted</span>;
  return <span className="text-muted-foreground">counted</span>;
}

function ResultTable({ row }: { row: RowResult }) {
  const gpu = row.category === "sft-step-time";
  return (
    <div className="overflow-hidden rounded-lg border">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-b bg-card px-3 py-2 text-[11px]">
        <span className="num font-medium text-foreground">{row.row}</span>
        <span className="num text-muted-foreground">
          head <span className="text-foreground">{row.headCommit}</span>
        </span>
        <span className="num text-muted-foreground">
          gain <span className="text-primary">{row.gain.toFixed(4)}x</span>
        </span>
        <span className="num text-unique">
          {RUN.checksPassed}/{RUN.checksTotal} checks PASS
        </span>
        <span className="num text-muted-foreground">
          modified: {String(RUN.modified)}, kit_modified: {String(RUN.kitModified)}
        </span>
      </div>
      <div className="thin-scroll overflow-x-auto">
        <table className="num w-full min-w-[720px] text-right text-[11px]">
          <thead className="text-[10px] uppercase tracking-wider text-muted-foreground">
            <tr className="border-b">
              <th className="px-3 py-1.5 text-left font-normal">Point</th>
              <th className="px-3 py-1.5 font-normal">Base ({row.unit})</th>
              <th className="px-3 py-1.5 font-normal">Head ({row.unit})</th>
              <th className="px-3 py-1.5 font-normal">Speedup</th>
              {gpu ? (
                <>
                  <th className="px-3 py-1.5 font-normal">Peak VRAM, GiB</th>
                  <th className="px-3 py-1.5 font-normal">Step-1 loss</th>
                </>
              ) : (
                <th className="px-3 py-1.5 font-normal">Wall time, s</th>
              )}
              <th className="px-3 py-1.5 text-left font-normal">Status</th>
            </tr>
          </thead>
          <tbody>
            {row.points.map((p) => (
              <tr key={p.id} className="border-b last:border-b-0 hover:bg-panel-2">
                <td className="px-3 py-1.5 text-left text-foreground">{p.label}</td>
                <td className={cn("px-3 py-1.5", p.baseFit === "OOM" && "text-removed")}>{p.baseFit === "OOM" ? "OOM" : fmt(p.base)}</td>
                <td className={cn("px-3 py-1.5", p.headFit === "OOM" ? "text-removed" : "text-unique")}>{p.headFit === "OOM" ? "OOM" : fmt(p.head)}</td>
                <td className="px-3 py-1.5 text-primary">{p.speedup === undefined ? "—" : `${p.speedup.toFixed(4)}x`}</td>
                {gpu ? (
                  <>
                    <td className="px-3 py-1.5">
                      {p.baseVram === undefined ? "—" : fmt(p.baseVram)} {"->"} {p.headVram === undefined ? "—" : fmt(p.headVram)}
                    </td>
                    <td className="px-3 py-1.5">
                      {p.baseLoss === undefined ? "—" : `${p.baseLoss.toFixed(4)} -> ${p.headLoss?.toFixed(4) ?? "—"}`}
                    </td>
                  </>
                ) : (
                  <td className="px-3 py-1.5">
                    {fmt(p.baseTime, 3)} {"->"} {fmt(p.headTime, 3)}
                  </td>
                )}
                <td className="px-3 py-1.5 text-left">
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
  ["speedup", "Speedup Ratio"],
  ["vram", "Peak VRAM"],
];

function Benchmarks({ track }: { track: TrackData }) {
  const rows = benchmarks[track.id]?.rows ?? [];
  const [rowIdx, setRowIdx] = useState(0);
  const [view, setView] = useState<View>("throughput");
  const mounted = useMounted();
  const row = rows[rowIdx] ?? rows[0];
  if (!row) return null;
  return (
    <div className="space-y-3">
      <div className="rounded-lg border bg-card">
        <div className="flex flex-wrap items-center gap-2 border-b px-3 py-2">
          <div className="flex overflow-hidden rounded-sm border text-[11px]" role="group" aria-label="Chart metric">
            {VIEWS.map(([v, label]) => (
              <button
                key={v}
                type="button"
                aria-pressed={view === v}
                onClick={() => setView(v)}
                className={cn("px-2.5 py-1 transition-colors", view === v ? "bg-primary/15 text-primary" : "text-muted-foreground hover:text-foreground")}
              >
                {label}
              </button>
            ))}
          </div>
          {rows.length > 1 ? (
            <div className="thin-scroll flex min-w-0 gap-1 overflow-x-auto" role="group" aria-label="Reference row">
              {rows.map((r, i) => (
                <button
                  key={r.row}
                  type="button"
                  aria-pressed={i === rowIdx}
                  onClick={() => setRowIdx(i)}
                  className={cn(
                    "num shrink-0 rounded-sm border px-2 py-1 text-[11px] transition-colors",
                    i === rowIdx ? "border-primary/50 text-primary" : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {r.row}
                </button>
              ))}
            </div>
          ) : (
            <span className="num text-[11px] text-muted-foreground">{row.row}</span>
          )}
          <span className="ml-auto flex items-center gap-3 text-[11px] text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <span className="size-2 rounded-[2px] bg-stock" /> Base {BASE_SHORT}
            </span>
            <span className="flex items-center gap-1.5">
              <span className="size-2 rounded-[2px] bg-unique" /> Head {row.headCommit}
            </span>
            <span className="flex items-center gap-1.5">
              <span className="size-2 rounded-[2px] bg-removed" /> OOM
            </span>
          </span>
        </div>
        <div className="h-[300px] p-3" data-testid="benchmark-chart">
          {mounted ? <ChartBody row={row} view={view} /> : null}
        </div>
        <p className="border-t px-3 py-1.5 text-[11px] text-muted-foreground">
          {view === "throughput"
            ? `${row.unit}, higher is better. A missing bar is a side that ran out of memory.`
            : view === "speedup"
              ? "Head over base at each counted point. Head-only fits have no ratio and are not counted toward the row gain."
              : "Peak VRAM per point. A rose bar at the 80 GiB line is a side that ran out of memory."}
        </p>
      </div>
      {rows.map((r) => (
        <ResultTable key={r.row} row={r} />
      ))}
    </div>
  );
}

function Command({ text }: { text: string }) {
  return (
    <div className="flex items-start gap-2 rounded-md border bg-background px-3 py-2">
      <span className="num select-none text-[11px] leading-5 text-muted-foreground">$</span>
      <code className="num min-w-0 flex-1 break-all text-[11px] leading-5 text-foreground">{text}</code>
      <CopyButton text={text} label="Copy" className="shrink-0" />
    </div>
  );
}

export function Writeup({ track }: { track: TrackData }) {
  return (
    <div className="space-y-10">
      <Section id="summary" title="Executive summary" aside={<span className="num">{track.trackId} / {track.branch}</span>}>
        <KpiStrip kpis={track.kpis} />
      </Section>

      <Section id="benchmarks" title="Benchmarks" aside={<span className="num">3 repeats per side, seed 42, base {BASE_SHORT}</span>}>
        <Benchmarks track={track} />
      </Section>

      <Section id="attribution" title="Unique vs shared attribution" aside="Each optimization is credited once across the seven tracks.">
        <div className="overflow-hidden rounded-lg border">
          <table className="w-full text-left text-xs">
            <thead className="num text-[10px] uppercase tracking-wider text-muted-foreground">
              <tr className="border-b bg-card">
                <th className="px-3 py-1.5 font-normal">Component</th>
                <th className="px-3 py-1.5 font-normal">Status</th>
                <th className="hidden px-3 py-1.5 font-normal sm:table-cell">Credit</th>
              </tr>
            </thead>
            <tbody>
              {track.attribution.map((a) => (
                <tr key={a.component} className="border-b last:border-b-0">
                  <td className="px-3 py-1.5">
                    {a.component}
                    <span className="mt-0.5 block text-[11px] text-muted-foreground sm:hidden">{a.credit}</span>
                  </td>
                  <td className="px-3 py-1.5">
                    <BadgePill badge={a.badge} />
                  </td>
                  <td className="hidden px-3 py-1.5 text-muted-foreground sm:table-cell">{a.credit}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      <Section id="reproduce" title="How to reproduce">
        <div className="grid gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          <div className="space-y-2">
            {track.reproduce.commands.map((c) => (
              <Command key={c} text={c} />
            ))}
            <dl className="num grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1 pt-2 text-[11px]">
              <dt className="text-muted-foreground">Container</dt>
              <dd className="break-all">{CONTAINER}</dd>
              <dt className="text-muted-foreground">Base commit</dt>
              <dd className="break-all">{BASE_COMMIT}</dd>
              <dt className="text-muted-foreground">Branch</dt>
              <dd>
                <a className="text-primary hover:underline" href={`${REPO_URL}/tree/${track.branch}`} target="_blank" rel="noreferrer">
                  James-Begin/halo@{track.branch}
                </a>
              </dd>
              <dt className="text-muted-foreground">Hardware</dt>
              <dd>{track.reproduce.hardware}</dd>
              <dt className="text-muted-foreground">Repeats / seed</dt>
              <dd>3 per side / 42</dd>
              <dt className="text-muted-foreground">Cold start</dt>
              <dd>{track.reproduce.coldStart}</dd>
            </dl>
          </div>
          <div className="overflow-hidden rounded-lg border">
            <div className="num border-b bg-card px-3 py-1.5 text-[10px] uppercase tracking-wider text-muted-foreground">Exact package versions</div>
            <table className="num w-full text-[11px]">
              <tbody>
                {PACKAGE_VERSIONS.map(([name, version]) => (
                  <tr key={name} className="border-b last:border-b-0">
                    <td className="px-3 py-1 text-muted-foreground">{name}</td>
                    <td className="px-3 py-1 text-right">{version}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </Section>

      <Section id="limits" title="Limits & fallbacks">
        <div className="grid gap-4 md:grid-cols-2">
          {(
            [
              ["Limits", track.limits],
              ["Fallbacks", track.fallbacks],
            ] as const
          ).map(([title, items]) => (
            <div key={title} className="rounded-lg border bg-card p-3">
              <h3 className="num mb-2 text-[10px] uppercase tracking-widest text-muted-foreground">{title}</h3>
              <ul className="space-y-1.5 text-xs leading-5">
                {items.map((x) => (
                  <li key={x} className="flex gap-2">
                    <span className="mt-2 size-1 shrink-0 rounded-full bg-muted-foreground" />
                    {x}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </Section>

      <Section id="platforms" title="Platforms used">
        <div className="overflow-hidden rounded-lg border">
          <table className="w-full text-left text-xs">
            <thead className="num text-[10px] uppercase tracking-wider text-muted-foreground">
              <tr className="border-b bg-card">
                <th className="px-3 py-1.5 font-normal">Platform</th>
                <th className="px-3 py-1.5 font-normal">Product</th>
                <th className="px-3 py-1.5 font-normal">Used for</th>
              </tr>
            </thead>
            <tbody>
              {PLATFORMS.map((p) => (
                <tr key={p.platform} className="border-b last:border-b-0">
                  <td className="px-3 py-1.5 font-medium">{p.platform}</td>
                  <td className="num px-3 py-1.5 text-[11px]">{p.use}</td>
                  <td className="px-3 py-1.5 text-muted-foreground">{p.scope}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>
    </div>
  );
}

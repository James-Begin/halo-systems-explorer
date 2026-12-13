import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Bar, BarChart, CartesianGrid, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { BadgePill, Section } from "@/components/halo/ui";
import { RUN, benchmarks } from "@/data/benchmarks";
import { BASE_COMMIT, BASE_SHORT } from "@/data/codeFiles";
import { CONTAINER, MATRIX, PLATFORMS, TEAM_LEAD, tracks } from "@/data/tracks";
import type { RowResult } from "@/data/types";
import { cn } from "@/lib/utils";

const TITLE = "Halo Optimization Notes — White Circle Halo Competition";
const DESCRIPTION =
  "Seven White Circle Halo Competition optimization tracks by @James-Begin: three 1x H100 SFT step-time tracks and four 16-CPU data-processing tracks, with interactive architecture schematics and verbatim source diffs.";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
    ],
  }),
  component: Overview,
});

type Metric = RowResult["category"];
const METRICS: [Metric, string, string][] = [
  ["sft-step-time", "SFT step time (1x H100)", "Geomean tok/s/GPU speedup"],
  ["data-processing", "Data processing (16 CPUs)", "Cold-start rows/s speedup"],
  ["tokenization", "Tokenization (16 CPUs)", "Raw-text tokens/s speedup"],
];

const AXIS = { fontSize: 11, fontFamily: "var(--font-mono)", fill: "#535A6B" };

function Comparison() {
  const [metric, setMetric] = useState<Metric>("sft-step-time");
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const data = tracks.flatMap((t) => {
    const row = benchmarks[t.id]?.rows.find((r) => r.category === metric);
    return row ? [{ name: t.tab, model: t.model, Gain: row.gain, row: row.row }] : [];
  });
  const note = METRICS.find(([m]) => m === metric)?.[2];

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-2">
        <div className="flex flex-wrap items-center gap-5" role="group" aria-label="Comparison metric">
          {METRICS.map(([m, label]) => (
            <button
              key={m}
              type="button"
              aria-pressed={metric === m}
              onClick={() => setMetric(m)}
              className={cn(
                "border-b-2 pb-1 text-xs transition-colors",
                metric === m ? "border-primary font-medium text-foreground" : "border-transparent text-muted-foreground hover:text-foreground",
              )}
            >
              {label}
            </button>
          ))}
        </div>
        <span className="text-xs text-muted-foreground">{note}</span>
      </div>
      <div className="mt-4 h-[260px]" data-testid="overview-chart">
        {mounted ? (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 20, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid stroke="#E2E8F0" vertical={false} />
              <XAxis dataKey="name" tick={AXIS} tickLine={false} axisLine={{ stroke: "#CBD5E1" }} />
              <YAxis tick={AXIS} tickLine={false} axisLine={false} width={44} tickFormatter={(v: number) => `${v}x`} />
              <Tooltip
                contentStyle={{ background: "#FFFFFF", border: "1px solid #D5DBE5", borderRadius: 4, fontSize: 12, fontFamily: "var(--font-mono)" }}
                labelStyle={{ color: "#14171F", fontWeight: 600 }}
                itemStyle={{ color: "#14171F" }}
                cursor={{ fill: "rgba(30, 64, 175, 0.05)" }}
                formatter={(v: number, _n: string, item: { payload?: { row: string } }) => [`${v.toFixed(4)}x`, item.payload?.row ?? "gain"]}
              />
              <Bar dataKey="Gain" fill="#1E40AF" radius={[2, 2, 0, 0]} maxBarSize={64} isAnimationActive={false}>
                <LabelList
                  dataKey="Gain"
                  position="top"
                  formatter={(v: number) => `${v.toFixed(2)}x`}
                  style={{ fontSize: 11, fontFamily: "var(--font-mono)", fill: "#1E40AF", fontWeight: 500 }}
                />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        ) : null}
      </div>
    </div>
  );
}

function trackBarPct(id: string): { pct: number; tone: "gpu" | "cpu" } {
  const rows = benchmarks[id]?.rows ?? [];
  const gpu = rows.find((r) => r.category === "sft-step-time");
  if (gpu) return { pct: Math.min(100, (gpu.gain / 2.5) * 100), tone: "gpu" };
  const dp = rows.find((r) => r.category === "data-processing");
  return { pct: Math.min(100, ((dp?.gain ?? 0) / 68) * 100), tone: "cpu" };
}

function Overview() {
  return (
    <main className="mx-auto max-w-[1160px] space-y-12 px-4 pb-24 pt-8 sm:px-6">
      <header className="space-y-5">
        <div>
          <h1 className="font-serif-display text-[30px] font-semibold leading-[1.18] tracking-[-0.02em] text-foreground sm:text-[36px]">
            Halo Optimization Notes
          </h1>
          <p className="mt-2 max-w-[64ch] text-[15px] text-muted-foreground">
            Interactive architecture schematics, verbatim source diffs, and 3-repeat benchmarks across seven tracks.
          </p>
          <div className="mt-3 flex flex-wrap gap-x-6 gap-y-1 text-xs text-muted-foreground">
            <span>Team lead: <span className="num text-foreground">{TEAM_LEAD}</span></span>
            <span>Base: <span className="num text-foreground" title={BASE_COMMIT}>{BASE_SHORT}</span></span>
            <span>Image: <span className="num text-foreground" title={CONTAINER}>halo:hopper-1.3.0</span></span>
            <span>Protocol: <span className="num text-foreground">{RUN.repeats} repeats · seed {RUN.seed}</span></span>
          </div>
        </div>

        {/* Visual highlight tiles instead of prose with numbers */}
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Link to="/opt-inkling" className="rounded-sm border bg-[#FAFBFD] px-4 py-3 transition-colors hover:border-primary">
            <div className="text-xs text-muted-foreground">Top GPU speedup (1x H100)</div>
            <div className="num mt-1 text-2xl font-semibold text-primary">2.45x</div>
            <div className="mt-1.5 flex items-center gap-2 text-[11px] text-muted-foreground">
              <div className="h-1.5 flex-1 overflow-hidden rounded-[1px] bg-[#E8ECF2]">
                <div className="h-full w-full bg-[#1E40AF]" />
              </div>
              <span className="num">Inkling-2-Mini</span>
            </div>
          </Link>
          <Link to="/opt-hf" className="rounded-sm border bg-[#FAFBFD] px-4 py-3 transition-colors hover:border-primary">
            <div className="text-xs text-muted-foreground">Top CPU data bake (16 CPUs)</div>
            <div className="num mt-1 text-2xl font-semibold text-unique">67.3x</div>
            <div className="mt-1.5 flex items-center gap-2 text-[11px] text-muted-foreground">
              <div className="h-1.5 flex-1 overflow-hidden rounded-[1px] bg-[#E8ECF2]">
                <div className="h-full w-full bg-[#166534]" />
              </div>
              <span className="num">31.8s → 0.47s</span>
            </div>
          </Link>
          <Link to="/opt-meta" className="rounded-sm border bg-[#FAFBFD] px-4 py-3 transition-colors hover:border-primary">
            <div className="text-xs text-muted-foreground">Peak VRAM freed (80 GiB H100)</div>
            <div className="num mt-1 text-2xl font-semibold text-foreground">-16.5 GiB</div>
            <div className="mt-1.5 text-[11px] text-muted-foreground">
              Unlocks <span className="num font-medium text-unique">8k</span> &amp; <span className="num font-medium text-unique">16k</span> where base OOMs
            </div>
          </Link>
          <div className="rounded-sm border bg-[#FAFBFD] px-4 py-3">
            <div className="text-xs text-muted-foreground">Reference-kit verification</div>
            <div className="num mt-1 text-2xl font-semibold text-unique">7 / 7</div>
            <div className="mt-1.5 text-[11px] text-muted-foreground">
              Every row <span className="num">PASS</span> · <span className="num">0</span> Unicode diffs
            </div>
          </div>
        </div>
      </header>

      <Section id="tracks" title="Submitted tracks" aside="Click any track to open its interactive schematic and line-annotated diff.">
        <div className="thin-scroll overflow-x-auto">
          <table className="w-full min-w-[740px] border-y-[1.5px] border-foreground text-left text-[13px]">
            <thead>
              <tr className="border-b border-foreground/30 text-xs text-muted-foreground">
                <th className="py-2.5 pr-4 font-medium">Track</th>
                <th className="px-3 py-2.5 font-medium">Model</th>
                <th className="px-3 py-2.5 font-medium">Hardware</th>
                <th className="px-3 py-2.5 font-medium">Branch</th>
                <th className="py-2.5 pl-3 text-right font-medium">Measured gain</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/70">
              {tracks.map((t) => {
                const bar = trackBarPct(t.id);
                return (
                  <tr key={t.id} className="group transition-colors hover:bg-card">
                    <td className="py-3 pr-4">
                      <Link to={t.route} className="num font-semibold text-primary underline-offset-4 group-hover:underline">
                        {t.trackId}
                      </Link>
                    </td>
                    <td className="px-3 py-3">
                      <Link to={t.route} className="block font-medium text-foreground">
                        {t.model}
                      </Link>
                    </td>
                    <td className="px-3 py-3 text-xs text-muted-foreground">
                      {t.kind === "cpu" ? "16 CPUs" : t.kind === "gpu" ? "1x H100" : "1x H100 + 16 CPUs"}
                    </td>
                    <td className="num px-3 py-3 text-xs text-muted-foreground">{t.branch}</td>
                    <td className="py-3 pl-3 text-right">
                      <div className="ml-auto flex items-center justify-end gap-3">
                        <div className="hidden h-1.5 w-16 shrink-0 overflow-hidden rounded-[1px] bg-[#E8ECF2] md:block">
                          <div
                            className={bar.tone === "gpu" ? "h-full bg-[#1E40AF]" : "h-full bg-[#166534]"}
                            style={{ width: `${bar.pct}%` }}
                          />
                        </div>
                        <span className="num whitespace-nowrap font-semibold text-foreground">{t.headline}</span>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Section>

      <Section id="comparison" title="Cross-track comparison">
        <Comparison />
      </Section>

      <Section id="matrix" title="Unique vs. shared attribution" aside="Shared infrastructure is credited once.">
        <div className="thin-scroll overflow-x-auto">
          <table className="w-full min-w-[820px] border-y-[1.5px] border-foreground text-left text-xs">
            <thead>
              <tr className="border-b border-foreground/30 text-muted-foreground">
                <th className="py-2.5 pr-4 font-medium">Optimization</th>
                {tracks.map((t) => (
                  <th key={t.id} className="px-2 py-2.5 text-center font-medium">
                    <Link to={t.route} className="hover:text-primary hover:underline underline-offset-4">
                      {t.tab}
                    </Link>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border/70">
              {MATRIX.map((row) => (
                <tr key={row.component} className="hover:bg-card/80">
                  <td className="py-2.5 pr-4 text-[13px] text-foreground">{row.component}</td>
                  {tracks.map((t) => {
                    const badge = row.cells[t.id];
                    return (
                      <td key={t.id} className="px-2 py-2.5 text-center">
                        {badge ? <BadgePill badge={badge} short /> : <span className="text-muted-foreground/40">—</span>}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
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
    </main>
  );
}

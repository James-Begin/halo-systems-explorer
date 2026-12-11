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
  ["sft-step-time", "SFT step time (1x H100)", "Geometric mean speedup over base-fitting sweep points, tok/s/GPU."],
  ["data-processing", "Data processing (16 CPUs)", "Cold-start Parquet-to-packed-Arrow bake speedup, rows/s."],
  ["tokenization", "Tokenization (16 CPUs)", "Standalone raw-text tokenize_dataset speedup, tokens/s."],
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
      <div className="mt-4 h-[270px]" data-testid="overview-chart">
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

function Overview() {
  return (
    <main className="mx-auto max-w-[1160px] space-y-14 px-6 pb-24 pt-10">
      <header className="border-b border-foreground/20 pb-8">
        <h1 className="font-serif-display max-w-3xl text-[32px] font-semibold leading-[1.18] tracking-[-0.02em] text-foreground sm:text-[38px]">
          Optimizing Halo Across Seven Tracks: Kernels, Host Dispatch, and Native Data Bakes
        </h1>
        <p className="mt-4 max-w-[68ch] text-[15px] leading-[1.7] text-foreground/85">
          This technical note documents seven optimization branches built on Halo 1.3.0 (base{" "}
          <code className="num text-[13px]">{BASE_SHORT}</code>). Three branches accelerate single-H100 SFT step time
          without changing trained rows, losses, or optimizer updates; four accelerate cold-start 16-CPU data
          processing and tokenization with bit-identical batch digests. Select any track below to open its interactive
          architecture schematic beside the verbatim source diffs.
        </p>

        <dl className="mt-6 grid gap-x-8 gap-y-2 border-t pt-4 text-xs sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <dt className="text-muted-foreground">Team lead</dt>
            <dd className="num mt-0.5 font-medium text-foreground">{TEAM_LEAD}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Base commit</dt>
            <dd className="num mt-0.5 truncate text-foreground" title={BASE_COMMIT}>
              {BASE_COMMIT.slice(0, 12)}
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Image</dt>
            <dd className="num mt-0.5 truncate text-foreground" title={CONTAINER}>
              halo:hopper-1.3.0
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Verification</dt>
            <dd className="mt-0.5 text-foreground">
              {RUN.repeats} interleaved repeats, seed {RUN.seed}, all kit checks pass
            </dd>
          </div>
        </dl>
      </header>

      <Section id="tracks" title="Submitted tracks" aside="Select any row to open its interactive schematic and verbatim diff.">
        <div className="thin-scroll overflow-x-auto">
          <table className="w-full min-w-[760px] border-y-[1.5px] border-foreground text-left text-[13px]">
            <thead>
              <tr className="border-b border-foreground/30 text-xs text-muted-foreground">
                <th className="py-2.5 pr-4 font-medium">Track</th>
                <th className="px-3 py-2.5 font-medium">Model</th>
                <th className="px-3 py-2.5 font-medium">Hardware</th>
                <th className="px-3 py-2.5 font-medium">Branch</th>
                <th className="py-2.5 pl-3 text-right font-medium">Measured result</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/70">
              {tracks.map((t) => (
                <tr key={t.id} className="group transition-colors hover:bg-card">
                  <td className="py-3 pr-4">
                    <Link
                      to={t.route}
                      className="num font-semibold text-primary underline-offset-4 group-hover:underline"
                    >
                      {t.trackId}
                    </Link>
                  </td>
                  <td className="px-3 py-3">
                    <Link to={t.route} className="block font-medium text-foreground">
                      {t.model}
                    </Link>
                    <span className="mt-0.5 block max-w-[46ch] text-xs text-muted-foreground">{t.setup}</span>
                  </td>
                  <td className="px-3 py-3 text-xs text-muted-foreground">
                    {t.kind === "cpu" ? "16 CPUs" : t.kind === "gpu" ? "1x H100 80GB" : "1x H100 + 16 CPUs"}
                  </td>
                  <td className="num px-3 py-3 text-xs text-muted-foreground">{t.branch}</td>
                  <td className="num py-3 pl-3 text-right font-semibold text-foreground">{t.headline}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      <Section id="comparison" title="Cross-track benchmark comparison">
        <Comparison />
      </Section>

      <Section
        id="matrix"
        title="Unique vs. shared attribution matrix"
        aside="Shared infrastructure is credited once so tracks do not double-count work."
      >
        <div className="thin-scroll overflow-x-auto">
          <table className="w-full min-w-[840px] border-y-[1.5px] border-foreground text-left text-xs">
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

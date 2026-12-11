import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { useEffect, useState } from "react";
import { Bar, BarChart, CartesianGrid, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { BadgePill, Section } from "@/components/halo/ui";
import { RUN, benchmarks } from "@/data/benchmarks";
import { BASE_COMMIT } from "@/data/codeFiles";
import { CONTAINER, MATRIX, TEAM_LEAD, tracks } from "@/data/tracks";
import type { RowResult } from "@/data/types";
import { cn } from "@/lib/utils";

const TITLE = "Halo X-Ray | White Circle Halo Competition optimization writeup";
const DESCRIPTION =
  "Seven Halo optimization tracks by @James-Begin: three GPU step-time tracks and four 16-CPU data-processing tracks, with an architecture and code explorer for each.";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Overview,
});

type Metric = RowResult["category"];
const METRICS: [Metric, string, string][] = [
  ["sft-step-time", "SFT step time", "Row gain on 1x H100, tok/s/GPU head over base."],
  ["data-processing", "Data processing", "Row gain on 16 CPUs, rows/s head over base."],
  ["tokenization", "Tokenization", "Row gain on 16 CPUs, tokens/s head over base."],
];

const AXIS = { fontSize: 11, fontFamily: "var(--font-mono)", fill: "var(--muted-foreground)" };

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
    <div className="rounded-lg border bg-card">
      <div className="flex flex-wrap items-center gap-2 border-b px-3 py-2">
        <div className="flex overflow-hidden rounded-sm border text-[11px]" role="group" aria-label="Comparison metric">
          {METRICS.map(([m, label]) => (
            <button
              key={m}
              type="button"
              aria-pressed={metric === m}
              onClick={() => setMetric(m)}
              className={cn("px-2.5 py-1 transition-colors", metric === m ? "bg-primary/15 text-primary" : "text-muted-foreground hover:text-foreground")}
            >
              {label}
            </button>
          ))}
        </div>
        <span className="ml-auto text-[11px] text-muted-foreground">{note}</span>
      </div>
      <div className="h-[280px] p-3" data-testid="overview-chart">
        {mounted ? (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 20, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid stroke="var(--border)" vertical={false} />
              <XAxis dataKey="name" tick={AXIS} tickLine={false} axisLine={{ stroke: "var(--border)" }} />
              <YAxis tick={AXIS} tickLine={false} axisLine={false} width={44} tickFormatter={(v: number) => `${v}x`} />
              <Tooltip
                contentStyle={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: 6, fontSize: 12, fontFamily: "var(--font-mono)" }}
                labelStyle={{ color: "var(--foreground)" }}
                itemStyle={{ color: "var(--foreground)" }}
                cursor={{ fill: "color-mix(in oklab, var(--foreground) 5%, transparent)" }}
                formatter={(v: number, _n: string, item: { payload?: { row: string } }) => [`${v.toFixed(4)}x`, item.payload?.row ?? "gain"]}
              />
              <Bar dataKey="Gain" fill={metric === "sft-step-time" ? "var(--unique)" : "var(--shared)"} radius={[2, 2, 0, 0]} maxBarSize={72} isAnimationActive={false}>
                <LabelList dataKey="Gain" position="top" formatter={(v: number) => `${v.toFixed(2)}x`} style={{ fontSize: 11, fontFamily: "var(--font-mono)", fill: "var(--foreground)" }} />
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
    <main className="mx-auto max-w-[1600px] space-y-10 px-4 pb-20 pt-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">White Circle Halo Competition: optimization submissions</h1>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-muted-foreground">
          Seven tracks from one fork. Three measure SFT step time on a single H100; four measure data processing and tokenization on 16
          CPUs. Every track page opens with the model's architecture next to the source that changed, followed by the full result.
        </p>
        <dl className="num mt-4 grid gap-px overflow-hidden rounded-lg border bg-border text-[11px] sm:grid-cols-2 lg:grid-cols-4">
          {[
            ["Team lead", TEAM_LEAD],
            ["base_commit", BASE_COMMIT],
            ["Container", CONTAINER],
            ["Measurement", `${RUN.repeats} repeats, seed ${RUN.seed}, ${RUN.checksPassed}/${RUN.checksTotal} kit checks PASS on every row`],
          ].map(([k, v]) => (
            <div key={k} className="min-w-0 bg-card p-3">
              <dt className="text-[10px] uppercase tracking-widest text-muted-foreground">{k}</dt>
              <dd className="mt-1 break-all text-foreground">{v}</dd>
            </div>
          ))}
        </dl>
      </div>

      <Section id="tracks" title="Tracks">
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {tracks.map((t) => (
            <Link
              key={t.id}
              to={t.route}
              className="group flex flex-col rounded-lg border bg-card p-3 transition-colors hover:border-primary/60"
            >
              <div className="flex items-center gap-2">
                <span className="num text-[10px] uppercase tracking-widest text-muted-foreground">{t.trackId}</span>
                <span
                  className={cn(
                    "num ml-auto rounded-sm border px-1 text-[10px]",
                    t.kind === "cpu" ? "border-shared/40 text-shared" : "border-unique/40 text-unique",
                  )}
                >
                  {t.kind === "cpu" ? "16 CPU" : t.kind === "gpu" ? "1x H100" : "1x H100 + 16 CPU"}
                </span>
              </div>
              <div className="mt-2 text-sm font-medium">{t.model}</div>
              <div className="num mt-1 text-2xl font-semibold tracking-tight text-primary">{t.headline}</div>
              <p className="mt-2 flex-1 text-xs leading-5 text-muted-foreground">{t.summary}</p>
              <div className="num mt-3 flex items-center gap-1 text-[11px] text-muted-foreground group-hover:text-primary">
                {t.branch}
                <ArrowRight className="ml-auto size-3.5" />
              </div>
            </Link>
          ))}
        </div>
      </Section>

      <Section id="comparison" title="Comparison across tracks">
        <Comparison />
      </Section>

      <Section id="matrix" title="Unique vs shared attribution matrix" aside="A blank cell is stock: the track does not touch that component.">
        <div className="thin-scroll overflow-x-auto rounded-lg border">
          <table className="w-full min-w-[900px] text-xs">
            <thead className="num text-[10px] uppercase tracking-wider text-muted-foreground">
              <tr className="border-b bg-card">
                <th className="px-3 py-1.5 text-left font-normal">Optimization</th>
                {tracks.map((t) => (
                  <th key={t.id} className="px-2 py-1.5 text-center font-normal">
                    {t.tab}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {MATRIX.map((row) => (
                <tr key={row.component} className="border-b last:border-b-0 hover:bg-panel-2">
                  <td className="px-3 py-1.5">{row.component}</td>
                  {tracks.map((t) => {
                    const badge = row.cells[t.id];
                    return (
                      <td key={t.id} className="px-2 py-1.5 text-center">
                        {badge ? <BadgePill badge={badge} /> : <span className="text-stock/60">·</span>}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>
    </main>
  );
}

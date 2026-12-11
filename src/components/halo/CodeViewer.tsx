import { ChevronLeft, ChevronRight, ChevronsDown, ExternalLink, Search } from "lucide-react";
import { memo, useDeferredValue, useEffect, useMemo, useRef, useState, type MouseEvent } from "react";
import { BASE_SHORT, codeKey, githubUrl, loadCodeFile } from "@/data/codeFiles";
import type { CodeFileData } from "@/data/types";
import { createLineExplainer, type LineExplanation } from "@/lib/codeAnnotations";
import { parseUnifiedDiff, type DiffLine } from "@/lib/diff";
import { highlightLines, type Tok } from "@/lib/highlight";
import { cn } from "@/lib/utils";
import { CopyButton } from "./ui";

const ROW = 20;
const CHUNK = 50;

export function useCodeFile(key: string | null) {
  const [state, setState] = useState<{ key: string | null; file: CodeFileData | null; loading: boolean }>({
    key: null,
    file: null,
    loading: false,
  });
  useEffect(() => {
    if (!key) {
      setState({ key: null, file: null, loading: false });
      return;
    }
    let alive = true;
    setState({ key, file: null, loading: true });
    void loadCodeFile(key).then((file) => {
      if (alive) setState({ key, file, loading: false });
    });
    return () => {
      alive = false;
    };
  }, [key]);
  return state.key === key ? state : { key, file: null, loading: key !== null };
}

function Toks({ toks }: { toks: Tok[] }) {
  return (
    <>
      {toks.map((tok, i) =>
        tok.t ? (
          <span key={i} className={`tok-${tok.t}`}>
            {tok.v}
          </span>
        ) : (
          tok.v
        ),
      )}
    </>
  );
}

interface FullProps {
  lines: Tok[][];
  changed: Set<number>;
  focus: number;
  matches: Set<number>;
  noteStarts: Set<number>;
  activeLine: number | null;
  activeSpan: [number, number] | null;
}

const FullRows = memo(function FullRows({ lines, changed, focus, matches, noteStarts, activeLine, activeSpan }: FullProps) {
  const chunks: number[] = [];
  for (let i = 0; i < lines.length; i += CHUNK) chunks.push(i);
  return (
    <>
      {chunks.map((start) => (
        <div key={start} className="code-chunk">
          {lines.slice(start, start + CHUNK).map((toks, j) => {
            const no = start + j + 1;
            const inSpan = activeSpan !== null && no >= activeSpan[0] && no <= activeSpan[1];
            const isHovered = activeLine === no;
            return (
              <div
                key={no}
                data-line={no}
                className={cn(
                  "code-row cursor-pointer",
                  changed.has(no) && "bg-[#ECFDF3]/75",
                  inSpan && "bg-[#EEF3FF]/85",
                  no === focus && "bg-[#E0EAFF]",
                  isHovered && "bg-[#DBEAFE]/90",
                  matches.has(no) && "bg-[#FEF3C7]",
                )}
              >
                <span className={cn("w-[3px] shrink-0", inSpan ? "bg-primary" : changed.has(no) && "bg-[#1E6F43]")} />
                <span className="inline-flex w-13 shrink-0 select-none items-center justify-end gap-1 pr-2.5 text-right text-muted-foreground/70">
                  {noteStarts.has(no) ? (
                    <span className="size-1.5 rounded-full bg-primary/80" title="Annotated section" aria-hidden />
                  ) : null}
                  <span>{no}</span>
                </span>
                <span className="pr-6">
                  <Toks toks={toks} />
                </span>
              </div>
            );
          })}
        </div>
      ))}
    </>
  );
});

interface DiffProps {
  rows: DiffLine[];
  toks: Tok[][];
  focusIdx: number;
  matches: Set<number>;
  noteStarts: Set<number>;
  activeLine: number | null;
  activeSpan: [number, number] | null;
}

const DiffRows = memo(function DiffRows({ rows, toks, focusIdx, matches, noteStarts, activeLine, activeSpan }: DiffProps) {
  const chunks: number[] = [];
  for (let i = 0; i < rows.length; i += CHUNK) chunks.push(i);
  return (
    <>
      {chunks.map((start) => (
        <div key={start} className="code-chunk">
          {rows.slice(start, start + CHUNK).map((r, j) => {
            const i = start + j;
            const sign = r.kind === "add" ? "+" : r.kind === "del" ? "-" : " ";
            const lineNo = r.newNo;
            const inSpan = lineNo !== undefined && activeSpan !== null && lineNo >= activeSpan[0] && lineNo <= activeSpan[1];
            const isHovered = lineNo !== undefined && activeLine === lineNo;
            return (
              <div
                key={i}
                data-line={lineNo}
                className={cn(
                  "code-row",
                  lineNo !== undefined && "cursor-pointer",
                  r.kind === "add" && "bg-[#ECFDF3]",
                  r.kind === "del" && "bg-[#FEF2F2]",
                  inSpan && "bg-[#EEF3FF]",
                  r.kind === "hunk" && "bg-[#EFF4FF] text-primary",
                  r.kind === "meta" && "text-muted-foreground",
                  i === focusIdx && "outline outline-1 -outline-offset-1 outline-primary",
                  isHovered && "bg-[#DBEAFE]",
                  matches.has(i) && "bg-[#FEF3C7]",
                )}
              >
                <span
                  className={cn(
                    "w-[3px] shrink-0",
                    inSpan ? "bg-primary" : r.kind === "add" ? "bg-[#1E6F43]" : r.kind === "del" && "bg-[#B91C1C]",
                  )}
                />
                <span className="w-10 shrink-0 select-none pr-2 text-right text-muted-foreground/65">{r.oldNo ?? ""}</span>
                <span className="inline-flex w-12 shrink-0 select-none items-center justify-end gap-1 pr-2 text-right text-muted-foreground/65">
                  {lineNo !== undefined && noteStarts.has(lineNo) ? (
                    <span className="size-1.5 rounded-full bg-primary/80" title="Annotated section" aria-hidden />
                  ) : null}
                  <span>{lineNo ?? ""}</span>
                </span>
                <span
                  className={cn(
                    "w-4 shrink-0 select-none text-center",
                    r.kind === "add" && "text-unique",
                    r.kind === "del" && "text-removed",
                  )}
                >
                  {r.kind === "hunk" || r.kind === "meta" ? "" : sign}
                </span>
                <span className="pr-6">{r.kind === "hunk" || r.kind === "meta" ? r.text : <Toks toks={toks[i] ?? []} />}</span>
              </div>
            );
          })}
        </div>
      ))}
    </>
  );
});

interface Props {
  branch: string;
  files: string[];
  focusPattern?: string | undefined;
  syncToken: string;
}

export function CodeViewer({ branch, files, focusPattern, syncToken }: Props) {
  const [active, setActive] = useState(0);
  const [mode, setMode] = useState<"diff" | "full">("full");
  const [query, setQuery] = useState("");
  const [cursor, setCursor] = useState(0);
  const [jump, setJump] = useState(0);
  const [hoverLine, setHoverLine] = useState<number | null>(null);
  const [pinnedLine, setPinnedLine] = useState<number | null>(null);
  const [noteCursor, setNoteCursor] = useState(0);
  const scroller = useRef<HTMLDivElement>(null);
  const deferredQuery = useDeferredValue(query.trim().toLowerCase());

  useEffect(() => {
    setActive(0);
    setJump(0);
    setHoverLine(null);
    setPinnedLine(null);
    setNoteCursor(0);
  }, [syncToken]);

  const path = files[Math.min(active, files.length - 1)] ?? null;
  const { file, loading } = useCodeFile(path ? codeKey(branch, path) : null);

  useEffect(() => {
    if (file) {
      setMode(file.synced && file.diffContent ? "diff" : "full");
      setHoverLine(null);
      setPinnedLine(null);
      setNoteCursor(0);
    }
  }, [file]);

  const lines = useMemo(() => (file ? highlightLines(file.fullContent.replace(/\n$/, ""), file.language) : []), [file]);
  const rawLines = useMemo(() => (file ? file.fullContent.toLowerCase().split("\n") : []), [file]);
  const diffRows = useMemo(() => (file?.diffContent ? parseUnifiedDiff(file.diffContent) : []), [file]);
  const diffToks = useMemo(
    () => (file ? diffRows.map((r) => (r.kind === "hunk" || r.kind === "meta" ? [] : (highlightLines(r.text, file.language)[0] ?? []))) : []),
    [diffRows, file],
  );
  const changed = useMemo(() => {
    const s = new Set<number>();
    for (const [a, b] of file?.highlightedRanges ?? []) for (let i = a; i <= b; i++) s.add(i);
    return s;
  }, [file]);

  const explainer = useMemo(
    () => (file ? createLineExplainer(file.path, file.fullContent, file.language) : null),
    [file],
  );
  const noteStarts = useMemo(() => new Set((explainer?.curated ?? []).map((a) => a.startLine)), [explainer]);

  const focusLine = useMemo(() => {
    if (!file) return 1;
    const anchor = focusPattern ? rawLines.findIndex((l) => l.includes(focusPattern.toLowerCase())) + 1 : 0;
    const ranges = file.highlightedRanges;
    if (!ranges.length) return anchor || 1;
    if (!anchor) return file.focusLine;
    for (const [a, b] of ranges) {
      if (anchor >= a && anchor <= b) return anchor;
    }
    let best = file.focusLine;
    let dist = Infinity;
    for (const [a] of ranges) {
      const d = Math.abs(a - anchor);
      if (d < dist) {
        dist = d;
        best = a;
      }
    }
    return best;
  }, [file, focusPattern, rawLines]);

  const focusIdx = useMemo(() => {
    const exact = diffRows.findIndex((r) => r.newNo === focusLine);
    return exact >= 0 ? exact : diffRows.findIndex((r) => r.kind === "add" || r.kind === "del");
  }, [diffRows, focusLine]);

  const scrollToRow = (row: number, smooth = true) => {
    const el = scroller.current;
    if (!el) return;
    el.scrollTo({ top: Math.max(0, row * ROW - el.clientHeight / 3), behavior: smooth ? "smooth" : "auto" });
  };

  const scrollToLine = (lineNo: number) => {
    if (mode === "full") {
      scrollToRow(lineNo - 1);
    } else {
      const idx = diffRows.findIndex((r) => r.newNo === lineNo);
      if (idx >= 0) scrollToRow(idx);
      else {
        setMode("full");
        requestAnimationFrame(() => scrollToRow(lineNo - 1));
      }
    }
  };

  useEffect(() => {
    if (!file) return;
    const id = requestAnimationFrame(() => scrollToRow(mode === "diff" ? Math.max(0, focusIdx) : focusLine - 1));
    return () => cancelAnimationFrame(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [file, mode, focusLine, focusIdx, syncToken]);

  const matchList = useMemo(() => {
    if (!deferredQuery || !file) return [] as number[];
    const out: number[] = [];
    if (mode === "full") rawLines.forEach((l, i) => l.includes(deferredQuery) && out.push(i + 1));
    else diffRows.forEach((r, i) => r.text.toLowerCase().includes(deferredQuery) && out.push(i));
    return out;
  }, [deferredQuery, file, mode, rawLines, diffRows]);
  const matches = useMemo(() => new Set(matchList), [matchList]);

  const nextMatch = (dir: 1 | -1) => {
    if (!matchList.length) return;
    const i = (cursor + dir + matchList.length) % matchList.length;
    setCursor(i);
    const m = matchList[i] ?? 0;
    scrollToRow(mode === "full" ? m - 1 : m);
  };
  useEffect(() => {
    setCursor(-1);
  }, [deferredQuery, mode, file]);

  const hunks = useMemo(
    () =>
      mode === "full"
        ? (file?.highlightedRanges ?? []).map(([a]) => a - 1)
        : diffRows.flatMap((r, i) => (r.kind === "hunk" ? [i] : [])),
    [mode, file, diffRows],
  );
  const jumpToChanges = () => {
    const row = hunks[jump % hunks.length];
    if (row === undefined) return;
    scrollToRow(row);
    setJump((j) => j + 1);
  };

  const activeLine = hoverLine ?? pinnedLine;
  const explanation: LineExplanation | null = useMemo(
    () => (explainer && activeLine !== null ? explainer.explain(activeLine) : null),
    [explainer, activeLine],
  );
  const activeSpan = explanation?.span ?? null;

  const extractLine = (e: MouseEvent<HTMLDivElement>): number | null => {
    const row = (e.target as HTMLElement | null)?.closest<HTMLElement>("[data-line]");
    if (!row?.dataset.line) return null;
    const n = Number(row.dataset.line);
    return Number.isFinite(n) && n > 0 ? n : null;
  };

  const stepNote = (dir: 1 | -1) => {
    const list = explainer?.curated ?? [];
    if (!list.length) return;
    const next = (noteCursor + dir + list.length) % list.length;
    setNoteCursor(next);
    const target = list[next];
    if (!target) return;
    setPinnedLine(target.startLine);
    setHoverLine(null);
    scrollToLine(target.startLine);
  };

  return (
    <div className="flex h-full min-w-0 flex-col bg-[#FAFBFC]">
      <div className="thin-scroll flex h-9 shrink-0 items-stretch overflow-x-auto border-b bg-card" role="tablist" aria-label="Files">
        {files.length === 0 ? (
          <span className="flex items-center px-3 text-xs text-muted-foreground">No source file for this block</span>
        ) : (
          files.map((f, i) => (
            <button
              key={f}
              type="button"
              role="tab"
              aria-selected={i === active}
              onClick={() => setActive(i)}
              className={cn(
                "num shrink-0 border-r px-3 text-[11px] transition-colors",
                i === active
                  ? "bg-background font-medium text-primary shadow-[inset_0_-2px_0_var(--primary)]"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {f.split("/").pop()}
            </button>
          ))
        )}
      </div>

      <div className="flex shrink-0 flex-wrap items-center gap-2 border-b bg-background px-2.5 py-1.5">
        <div className="flex overflow-hidden rounded-sm border text-[11px]">
          {(
            [
              ["diff", `Diff vs ${BASE_SHORT}`],
              ["full", "Full file"],
            ] as const
          ).map(([m, label]) => (
            <button
              key={m}
              type="button"
              aria-pressed={mode === m}
              onClick={() => setMode(m)}
              className={cn("px-2 py-1 transition-colors", mode === m ? "bg-primary/12 font-medium text-primary" : "text-muted-foreground hover:text-foreground")}
            >
              {label}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={jumpToChanges}
          disabled={!hunks.length}
          className="inline-flex h-6 items-center gap-1 rounded-sm border px-1.5 text-[11px] text-unique transition-colors hover:border-unique/60 disabled:text-muted-foreground/50 disabled:hover:border-border"
        >
          <ChevronsDown className="size-3" />
          Jump to changes
          {hunks.length ? <span className="num text-muted-foreground">{hunks.length}</span> : null}
        </button>
        <label className="ml-auto flex h-6 min-w-0 items-center gap-1 rounded-sm border px-1.5 focus-within:border-primary/60">
          <Search className="size-3 shrink-0 text-muted-foreground" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") nextMatch(e.shiftKey ? -1 : 1);
            }}
            placeholder="Search in file"
            aria-label="Search in file"
            className="num w-32 min-w-0 bg-transparent text-[11px] outline-hidden placeholder:text-muted-foreground/60"
          />
          {deferredQuery ? (
            <span className="num shrink-0 text-[10px] text-muted-foreground">
              {matchList.length ? `${Math.max(cursor, 0) + 1}/${matchList.length}` : "0"}
            </span>
          ) : null}
        </label>
      </div>

      {file ? (
        <div className="flex shrink-0 items-center gap-2 border-b bg-background px-2.5 py-1">
          <span className="num min-w-0 truncate text-[11px] text-muted-foreground" title={file.path}>
            <span className="text-foreground/85">{file.ref.length === 40 ? file.ref.slice(0, 8) : file.ref}</span>:{file.path}
          </span>
          <span className="num shrink-0 text-[10px] text-muted-foreground/75">{lines.length} lines</span>
          <CopyButton text={file.path} label="Copy path" className="ml-auto shrink-0" />
          <a
            href={githubUrl(file, activeLine ?? focusLine)}
            target="_blank"
            rel="noreferrer"
            className="inline-flex h-7 shrink-0 items-center gap-1 rounded-sm border bg-background px-2 text-xs text-muted-foreground transition-colors hover:border-foreground/40 hover:text-foreground"
          >
            <ExternalLink className="size-3" />
            GitHub
          </a>
        </div>
      ) : null}

      <div
        ref={scroller}
        data-testid="code-scroller"
        onMouseMove={(e) => {
          const ln = extractLine(e);
          if (ln !== hoverLine) setHoverLine(ln);
        }}
        onMouseLeave={() => setHoverLine(null)}
        onClick={(e) => {
          const ln = extractLine(e);
          if (ln !== null) setPinnedLine((cur) => (cur === ln ? null : ln));
        }}
        className="thin-scroll num min-h-0 flex-1 overflow-auto text-[12px]"
      >
        {loading ? (
          <p className="p-4 font-sans text-xs text-muted-foreground">Loading source...</p>
        ) : !file ? (
          <p className="p-4 font-sans text-xs text-muted-foreground">
            {path ? "This file has not been synced." : "This block has no modified source file. Select another block in the schematic."}
          </p>
        ) : mode === "diff" ? (
          diffRows.length ? (
            <div className="min-w-max py-1">
              <DiffRows
                rows={diffRows}
                toks={diffToks}
                focusIdx={focusIdx}
                matches={matches}
                noteStarts={noteStarts}
                activeLine={activeLine}
                activeSpan={activeSpan}
              />
            </div>
          ) : (
            <p className="p-4 font-sans text-xs text-muted-foreground">No changes to this file against {BASE_SHORT}. Switch to Full file to read base source.</p>
          )
        ) : (
          <div className="min-w-max py-1">
            <FullRows
              lines={lines}
              changed={changed}
              focus={focusLine}
              matches={matches}
              noteStarts={noteStarts}
              activeLine={activeLine}
              activeSpan={activeSpan}
            />
          </div>
        )}
      </div>

      {/* Anchored hover/click line & section explanation readout (zero floating overlay blocking code) */}
      {file ? (
        <div
          data-testid="code-hover-readout"
          className="shrink-0 border-t bg-background px-3.5 py-2.5 text-xs"
        >
          {explanation ? (
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                <span
                  className={cn(
                    "size-1.5 shrink-0 rounded-full",
                    explanation.curated ? "bg-primary" : "bg-muted-foreground/60",
                  )}
                  aria-hidden
                />
                <span className="font-semibold text-foreground">{explanation.title}</span>
                <span className="num text-[11px] text-muted-foreground">
                  {explanation.span ? `L${explanation.span[0]}–L${explanation.span[1]} (line ${explanation.lineNo})` : `L${explanation.lineNo}`}
                </span>
                {pinnedLine !== null && hoverLine === null ? (
                  <button
                    type="button"
                    onClick={() => setPinnedLine(null)}
                    className="ml-auto text-[11px] text-primary hover:underline underline-offset-2"
                  >
                    Pinned · clear
                  </button>
                ) : (explainer?.curated.length ?? 0) > 0 ? (
                  <span className="ml-auto inline-flex items-center gap-1 text-[11px] text-muted-foreground">
                    <button
                      type="button"
                      onClick={() => stepNote(-1)}
                      className="rounded-sm border p-0.5 hover:border-foreground/40 hover:text-foreground"
                      aria-label="Previous annotated section"
                    >
                      <ChevronLeft className="size-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => stepNote(1)}
                      className="rounded-sm border p-0.5 hover:border-foreground/40 hover:text-foreground"
                      aria-label="Next annotated section"
                    >
                      <ChevronRight className="size-3" />
                    </button>
                  </span>
                ) : null}
              </div>
              <p className="leading-5 text-foreground/85">{explanation.summary}</p>
              {explanation.why ? <p className="text-[11px] leading-4 text-muted-foreground">{explanation.why}</p> : null}
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-2 text-muted-foreground">
              <span>
                Hover any line to explain it (click a line to pin).
                {(explainer?.curated.length ?? 0) > 0 ? (
                  <>
                    {" "}
                    Blue margin dots mark{" "}
                    <span className="font-medium text-foreground">{explainer?.curated.length} annotated sections</span>.
                  </>
                ) : null}
              </span>
              {(explainer?.curated.length ?? 0) > 0 ? (
                <div className="inline-flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => stepNote(1)}
                    className="inline-flex h-6 items-center gap-1 rounded-sm border px-2 text-[11px] text-foreground transition-colors hover:border-primary hover:text-primary"
                  >
                    Next note
                    <ChevronRight className="size-3" />
                  </button>
                </div>
              ) : null}
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
}

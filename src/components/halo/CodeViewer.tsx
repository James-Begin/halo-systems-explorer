import { ChevronsDown, ExternalLink, Search } from "lucide-react";
import { memo, useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { BASE_SHORT, codeKey, githubUrl, loadCodeFile } from "@/data/codeFiles";
import type { CodeFileData } from "@/data/types";
import { parseUnifiedDiff, type DiffLine } from "@/lib/diff";
import { highlightLines, type Tok } from "@/lib/highlight";
import { cn } from "@/lib/utils";
import { CopyButton } from "./ui";

const ROW = 20;
const CHUNK = 50;

export function useCodeFile(key: string | null) {
  const [state, setState] = useState<{ key: string | null; file: CodeFileData | null; loading: boolean }>({
    key,
    file: null,
    loading: key !== null,
  });
  useEffect(() => {
    if (!key) {
      setState({ key, file: null, loading: false });
      return;
    }
    let live = true;
    setState((s) => (s.key === key ? s : { key, file: null, loading: true }));
    void loadCodeFile(key).then((file) => {
      if (live) setState({ key, file, loading: false });
    });
    return () => {
      live = false;
    };
  }, [key]);
  return state.key === key ? state : { key, file: null, loading: key !== null };
}

function Toks({ toks }: { toks: Tok[] }) {
  return (
    <>
      {toks.map((t, i) =>
        t.t ? (
          <span key={i} className={`tok-${t.t}`}>
            {t.v}
          </span>
        ) : (
          t.v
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
}

const FullRows = memo(function FullRows({ lines, changed, focus, matches }: FullProps) {
  const chunks: number[] = [];
  for (let i = 0; i < lines.length; i += CHUNK) chunks.push(i);
  return (
    <>
      {chunks.map((start) => (
        <div key={start} className="code-chunk">
          {lines.slice(start, start + CHUNK).map((toks, j) => {
            const no = start + j + 1;
            return (
              <div
                key={no}
                data-line={no}
                className={cn(
                  "code-row",
                  changed.has(no) && "bg-[#ECFDF3]/75",
                  no === focus && "bg-[#E0EAFF]",
                  matches.has(no) && "bg-[#FEF3C7]",
                )}
              >
                <span className={cn("w-[3px] shrink-0", changed.has(no) && "bg-[#1E6F43]")} />
                <span className="w-12 shrink-0 select-none pr-3 text-right text-muted-foreground/70">{no}</span>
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
}

const DiffRows = memo(function DiffRows({ rows, toks, focusIdx, matches }: DiffProps) {
  const chunks: number[] = [];
  for (let i = 0; i < rows.length; i += CHUNK) chunks.push(i);
  return (
    <>
      {chunks.map((start) => (
        <div key={start} className="code-chunk">
          {rows.slice(start, start + CHUNK).map((r, j) => {
            const i = start + j;
            const sign = r.kind === "add" ? "+" : r.kind === "del" ? "-" : " ";
            return (
              <div
                key={i}
                className={cn(
                  "code-row",
                  r.kind === "add" && "bg-[#ECFDF3]",
                  r.kind === "del" && "bg-[#FEF2F2]",
                  r.kind === "hunk" && "bg-[#EFF4FF] text-primary",
                  r.kind === "meta" && "text-muted-foreground",
                  i === focusIdx && "outline outline-1 -outline-offset-1 outline-primary",
                  matches.has(i) && "bg-[#FEF3C7]",
                )}
              >
                <span className={cn("w-[3px] shrink-0", r.kind === "add" && "bg-[#1E6F43]", r.kind === "del" && "bg-[#B91C1C]")} />
                <span className="w-11 shrink-0 select-none pr-2 text-right text-muted-foreground/65">{r.oldNo ?? ""}</span>
                <span className="w-11 shrink-0 select-none pr-2 text-right text-muted-foreground/65">{r.newNo ?? ""}</span>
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
  /** Changes whenever the selected block changes, so the same file re-scrolls to its focus line. */
  syncToken: string;
}

export function CodeViewer({ branch, files, focusPattern, syncToken }: Props) {
  const [active, setActive] = useState(0);
  const [mode, setMode] = useState<"diff" | "full">("full");
  const [query, setQuery] = useState("");
  const [cursor, setCursor] = useState(0);
  const [jump, setJump] = useState(0);
  const scroller = useRef<HTMLDivElement>(null);
  const deferredQuery = useDeferredValue(query.trim().toLowerCase());

  useEffect(() => {
    setActive(0);
    setJump(0);
  }, [syncToken]);

  const path = files[Math.min(active, files.length - 1)] ?? null;
  const { file, loading } = useCodeFile(path ? codeKey(branch, path) : null);

  // A synced file opens on its diff; an unsynced one has no diff to show.
  useEffect(() => {
    if (file) setMode(file.synced && file.diffContent ? "diff" : "full");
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

  /** The line this block points at: the changed range nearest its anchor, or the anchor itself. */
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
                i === active ? "bg-background text-primary shadow-[inset_0_-1px_0_var(--primary)]" : "text-muted-foreground hover:text-foreground",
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
              className={cn("px-2 py-1 transition-colors", mode === m ? "bg-primary/15 text-primary" : "text-muted-foreground hover:text-foreground")}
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
            <span className="text-foreground/80">{file.ref.length === 40 ? file.ref.slice(0, 8) : file.ref}</span>:{file.path}
          </span>
          <span className="num shrink-0 text-[10px] text-muted-foreground/70">{lines.length} lines</span>
          <CopyButton text={file.path} label="Copy path" className="ml-auto shrink-0" />
          <a
            href={githubUrl(file, focusLine)}
            target="_blank"
            rel="noreferrer"
            className="inline-flex h-6 shrink-0 items-center gap-1 rounded-sm border px-1.5 text-[11px] text-muted-foreground transition-colors hover:border-primary/60 hover:text-foreground"
          >
            <ExternalLink className="size-3" />
            GitHub
          </a>
        </div>
      ) : null}

      {file && !file.synced ? (
        <div className="shrink-0 border-b border-shared/30 bg-shared/5 px-2 py-1 text-[11px] text-shared">
          Branch <span className="num">{branch}</span> is not on GitHub yet. Showing this file at base <span className="num">{BASE_SHORT}</span>; the
          diff and change bars appear after the next sync.
        </div>
      ) : null}

      <div ref={scroller} data-testid="code-scroller" className="thin-scroll num min-h-0 flex-1 overflow-auto text-[12px]">
        {loading ? (
          <p className="p-4 text-xs text-muted-foreground">Loading source...</p>
        ) : !file ? (
          <p className="p-4 font-sans text-xs text-muted-foreground">
            {path ? "This file has not been synced from GitHub." : "This block has no source file of its own. Pick another block to open its code."}
          </p>
        ) : mode === "diff" ? (
          diffRows.length ? (
            <div className="min-w-max py-1">
              <DiffRows rows={diffRows} toks={diffToks} focusIdx={focusIdx} matches={matches} />
            </div>
          ) : (
            <p className="p-4 font-sans text-xs text-muted-foreground">
              {file.synced
                ? `No changes to this file against ${BASE_SHORT}.`
                : `No diff yet: ${branch} is not published. Switch to Full File to read the base source.`}
            </p>
          )
        ) : (
          <div className="min-w-max py-1">
            <FullRows lines={lines} changed={changed} focus={focusLine} matches={matches} />
          </div>
        )}
      </div>
    </div>
  );
}

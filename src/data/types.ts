export type Badge = "UNIQUE" | "SHARED" | "STOCK";
export type TrackKind = "gpu" | "gpu+cpu" | "cpu";
export type CodeLanguage = "python" | "c" | "text";

/** One block of the flowchart: a module or pipeline step and what the submission did to it. */
export interface ArchitectureNode {
  id: string;
  name: string;
  /** Shape, dimension or call-count note shown under the name. */
  shape: string;
  /** Short speedup or memory tag. */
  tag?: string;
  badge: Badge;
  /** Repository paths this block touches; each resolves to codeFiles["<branch>:<path>"]. */
  files: string[];
  /** Text to scroll to in the file when the branch diff is not synced yet. */
  focusPattern?: string;
  /** Files the brief names that are new on the branch; they resolve once the branch is synced. */
  newFiles?: string[];
  before: string[];
  after: string[];
  what: string;
  why: string;
  parity: string[];
  fallbacks: string[];
  /** Where this block sits on a residual skip line drawn beside the stage. */
  residual?: "start" | "mid" | "end";
}

export interface PipelineStage {
  id: string;
  index: number;
  title: string;
  subtitle?: string;
  compact?: boolean;
  nodes: ArchitectureNode[];
}

export type FitStatus = "FIT" | "OOM";

/** One measured point of a reference row, as compare.py's result.json reports it. */
export interface BenchmarkPoint {
  id: string;
  label: string;
  /** Rate in the row's unit; undefined when that side ran out of memory. */
  base?: number;
  head?: number;
  /** Undefined for a head-only fit, which the kit does not count toward the gain. */
  speedup?: number;
  baseFit: FitStatus;
  headFit: FitStatus;
  /** Peak VRAM in GiB (GPU rows). */
  baseVram?: number;
  headVram?: number;
  baseLoss?: number;
  headLoss?: number;
  /** Wall time in seconds (CPU rows). */
  baseTime?: number;
  headTime?: number;
  counted: boolean;
}

export interface RowResult {
  row: string;
  category: "sft-step-time" | "data-processing" | "tokenization";
  unit: string;
  headCommit: string;
  gain: number;
  pass: boolean;
  points: BenchmarkPoint[];
}

export interface TrackBenchmarks {
  rows: RowResult[];
}

export interface Kpi {
  label: string;
  value: string;
  sub?: string;
  tone?: "unique" | "shared" | "removed" | "primary";
}

export interface AttributionRow {
  component: string;
  badge: Badge;
  credit: string;
}

export interface ReproduceInfo {
  rows: string[];
  commands: string[];
  hardware: string;
  coldStart: string;
}

export interface TrackData {
  id: string;
  route: "/opt-inkling" | "/opt-meta" | "/opt-hf" | "/opt-mistral" | "/opt-gemma" | "/opt-gpt-oss" | "/opt-nemotron";
  tab: string;
  model: string;
  trackId: string;
  branch: string;
  kind: TrackKind;
  headline: string;
  pill: string;
  summary: string;
  setup: string;
  kpis: Kpi[];
  stages: PipelineStage[];
  attribution: AttributionRow[];
  reproduce: ReproduceInfo;
  limits: string[];
  fallbacks: string[];
}

export interface CodeFileData {
  branch: string;
  path: string;
  language: CodeLanguage;
  /** Git ref the content came from: the branch, or the base commit while the branch is unsynced. */
  ref: string;
  synced: boolean;
  fullContent: string;
  diffContent: string;
  highlightedRanges: [number, number][];
  focusLine: number;
}

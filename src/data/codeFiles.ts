import type { CodeFileData, CodeLanguage } from "./types";

export const REPO_URL = "https://github.com/James-Begin/halo";
export const BASE_COMMIT = "71fadc48426797d70e9f69a90944587dd86d839a";
export const BASE_SHORT = BASE_COMMIT.slice(0, 8);

/**
 * Every file the explorer can open, keyed by "<branch>:<filepath>".
 *
 * The source text itself is not kept in this module. `python3 scripts/sync_code.py` reads the keys
 * below, pulls each file and its unified diff against BASE_COMMIT from GitHub, and writes one JSON
 * per key under public/code/ plus public/code/index.json. To add a file: add its key here, run the
 * script. A branch that is not on GitHub yet falls back to the base commit's copy (synced: false).
 */
export const codeFiles: Record<string, { language: CodeLanguage }> = {
  // opt-inkling-gpu
  "opt-inkling-gpu:halo/models/families/inkling2.py": { language: "python" },
  "opt-inkling-gpu:halo/models/attention/inkling2_relative_flex.py": { language: "python" },
  "opt-inkling-gpu:halo/models/peft_adapters.py": { language: "python" },
  "opt-inkling-gpu:halo/kernels/moe_route_sort.py": { language: "python" },
  "opt-inkling-gpu:halo/kernels/fused_glu.py": { language: "python" },
  "opt-inkling-gpu:halo/kernels/gated_residual.py": { language: "python" },
  "opt-inkling-gpu:halo/kernels/jit_cache.py": { language: "python" },
  "opt-inkling-gpu:halo/kernels/hub_kernel_dispatch.py": { language: "python" },
  "opt-inkling-gpu:halo/model_loading/liger/cross_entropy.py": { language: "python" },
  "opt-inkling-gpu:halo/models/head_transform.py": { language: "python" },
  "opt-inkling-gpu:halo/trainers/head_projection.py": { language: "python" },
  "opt-inkling-gpu:halo/optimizers/adamw_bf16.py": { language: "python" },
  "opt-inkling-gpu:halo/trainers/parallelism/grad_clipping.py": { language: "python" },
  // opt-meta-gpu
  "opt-meta-gpu:halo/model_loading/liger/fused_modules.py": { language: "python" },
  "opt-meta-gpu:halo/model_loading/liger/family_specs.py": { language: "python" },
  "opt-meta-gpu:halo/models/peft_adapters.py": { language: "python" },
  "opt-meta-gpu:halo/models/attention/remote_flash_attention.py": { language: "python" },
  "opt-meta-gpu:halo/models/attention/selection.py": { language: "python" },
  "opt-meta-gpu:halo/kernels/gated_residual.py": { language: "python" },
  "opt-meta-gpu:halo/kernels/fused_glu.py": { language: "python" },
  "opt-meta-gpu:halo/kernels/jit_cache.py": { language: "python" },
  "opt-meta-gpu:halo/kernels/hub_kernel_dispatch.py": { language: "python" },
  "opt-meta-gpu:halo/model_loading/liger/cross_entropy.py": { language: "python" },
  "opt-meta-gpu:halo/models/head_transform.py": { language: "python" },
  "opt-meta-gpu:halo/trainers/head_projection.py": { language: "python" },
  "opt-meta-gpu:halo/optimizers/adamw_bf16.py": { language: "python" },
  "opt-meta-gpu:halo/trainers/parallelism/grad_clipping.py": { language: "python" },
  // opt-hf-gpu
  "opt-hf-gpu:halo/model_loading/liger/fused_modules.py": { language: "python" },
  "opt-hf-gpu:halo/models/attention/remote_flash_attention.py": { language: "python" },
  "opt-hf-gpu:halo/models/attention/selection.py": { language: "python" },
  "opt-hf-gpu:halo/kernels/fused_glu.py": { language: "python" },
  "opt-hf-gpu:halo/kernels/jit_cache.py": { language: "python" },
  "opt-hf-gpu:halo/kernels/hub_kernel_dispatch.py": { language: "python" },
  "opt-hf-gpu:halo/model_loading/liger/cross_entropy.py": { language: "python" },
  "opt-hf-gpu:halo/models/head_transform.py": { language: "python" },
  "opt-hf-gpu:halo/trainers/head_projection.py": { language: "python" },
  "opt-hf-gpu:halo/optimizers/adamw_bf16.py": { language: "python" },
  "opt-hf-gpu:halo/trainers/parallelism/grad_clipping.py": { language: "python" },
  "opt-hf-gpu:scripts/benchmarks/reference/preparation.py": { language: "python" },
  "opt-hf-gpu:halo/data/pipeline/coordinated_map.py": { language: "python" },
  "opt-hf-gpu:halo/model_loading/tokenizer_backend.py": { language: "python" },
  "opt-hf-gpu:halo/data/preprocessed/tokenization.py": { language: "python" },
  "opt-hf-gpu:halo/data/collators/packing.py": { language: "python" },
  "opt-hf-gpu:halo/data/pipeline/column_retyping.py": { language: "python" },
  // work-next
  "work-next:scripts/benchmarks/reference/preparation.py": { language: "python" },
  "work-next:halo/data/pipeline/coordinated_map.py": { language: "python" },
  "work-next:halo/model_loading/tokenizer_backend.py": { language: "python" },
  "work-next:halo/data/preprocessed/tokenization.py": { language: "python" },
  "work-next:halo/data/collators/packing.py": { language: "python" },
  "work-next:halo/data/pipeline/column_retyping.py": { language: "python" },
  // opt-gemma-next
  "opt-gemma-next:scripts/benchmarks/reference/preparation.py": { language: "python" },
  "opt-gemma-next:halo/data/pipeline/coordinated_map.py": { language: "python" },
  "opt-gemma-next:halo/model_loading/tokenizer_backend.py": { language: "python" },
  "opt-gemma-next:halo/data/preprocessed/tokenization.py": { language: "python" },
  "opt-gemma-next:halo/data/collators/packing.py": { language: "python" },
  "opt-gemma-next:halo/data/pipeline/column_retyping.py": { language: "python" },
  // opt-gpt-oss-next
  "opt-gpt-oss-next:scripts/benchmarks/reference/preparation.py": { language: "python" },
  "opt-gpt-oss-next:halo/data/pipeline/coordinated_map.py": { language: "python" },
  "opt-gpt-oss-next:halo/model_loading/tokenizer_backend.py": { language: "python" },
  "opt-gpt-oss-next:halo/data/preprocessed/tokenization.py": { language: "python" },
  "opt-gpt-oss-next:halo/data/collators/packing.py": { language: "python" },
  "opt-gpt-oss-next:halo/data/pipeline/column_retyping.py": { language: "python" },
  // opt-nemotron-next
  "opt-nemotron-next:scripts/benchmarks/reference/preparation.py": { language: "python" },
  "opt-nemotron-next:halo/data/pipeline/coordinated_map.py": { language: "python" },
  "opt-nemotron-next:halo/model_loading/tokenizer_backend.py": { language: "python" },
  "opt-nemotron-next:halo/data/preprocessed/tokenization.py": { language: "python" },
  "opt-nemotron-next:halo/data/collators/packing.py": { language: "python" },
  "opt-nemotron-next:halo/data/pipeline/column_retyping.py": { language: "python" },
};

export const codeKey = (branch: string, path: string) => `${branch}:${path}`;

interface IndexEntry {
  url: string;
  synced: boolean;
}

let indexPromise: Promise<Record<string, IndexEntry>> | null = null;
const cache = new Map<string, Promise<CodeFileData | null>>();

function loadIndex() {
  indexPromise ??= fetch("/code/index.json").then(
    (r) => r.json() as Promise<Record<string, IndexEntry>>,
  );
  return indexPromise;
}

/** Loads one file's verbatim source and diff. Resolves to null when the file was never synced. */
export function loadCodeFile(key: string): Promise<CodeFileData | null> {
  let p = cache.get(key);
  if (!p) {
    p = loadIndex()
      .then((index) => {
        const entry = index[key];
        if (!entry) return null;
        return fetch(entry.url).then((r) => r.json() as Promise<CodeFileData>);
      })
      .catch(() => null);
    cache.set(key, p);
  }
  return p;
}

export function githubUrl(file: Pick<CodeFileData, "ref" | "path">, line?: number) {
  return `${REPO_URL}/blob/${file.ref}/${file.path}${line ? `#L${line}` : ""}`;
}

import type { CodeFileData, CodeLanguage } from "./types";

export const REPO_URL = "https://github.com/James-Begin/halo";
export const BASE_COMMIT = "71fadc48426797d70e9f69a90944587dd86d839a";
export const BASE_SHORT = BASE_COMMIT.slice(0, 8);

/**
 * Every file the explorer can open, keyed by "<branch>:<filepath>".
 *
 * The verbatim source text and unified diffs against BASE_COMMIT live under public/code/
 * (lazy-loaded one JSON per file via public/code/index.json). Regenerate with:
 *   python3 scripts/sync_code.py --repo-dir <path-to-halo-checkout> --no-fetch
 */
export const codeFiles: Record<string, { language: CodeLanguage }> = {
  // opt-inkling-gpu
  "opt-inkling-gpu:halo/data/collators/packing.py": { language: "python" },
  "opt-inkling-gpu:halo/trainers/loop/module_walks.py": { language: "python" },
  "opt-inkling-gpu:halo/trainers/distributed_trainer.py": { language: "python" },
  "opt-inkling-gpu:halo/kernels/triton_launch.py": { language: "python" },
  "opt-inkling-gpu:halo/kernels/fused_inkling2.py": { language: "python" },
  "opt-inkling-gpu:halo/models/families/inkling2.py": { language: "python" },
  "opt-inkling-gpu:halo/kernels/fused_lora.py": { language: "python" },
  "opt-inkling-gpu:halo/kernels/inkling2_flash_attn.py": { language: "python" },
  "opt-inkling-gpu:halo/models/attention/inkling2_relative_flex.py": { language: "python" },
  "opt-inkling-gpu:halo/kernels/fused_glu.py": { language: "python" },
  "opt-inkling-gpu:halo/distributed/expert_parallel/families/inkling2.py": { language: "python" },
  "opt-inkling-gpu:halo/kernels/moe_route_sort.py": { language: "python" },
  "opt-inkling-gpu:halo/kernels/moe_permute.py": { language: "python" },
  "opt-inkling-gpu:halo/model_loading/liger/cross_entropy.py": { language: "python" },
  "opt-inkling-gpu:halo/trainers/sft.py": { language: "python" },
  "opt-inkling-gpu:halo/optimizers/adamw_bf16.py": { language: "python" },
  "opt-inkling-gpu:halo/trainers/parallelism/grad_clipping.py": { language: "python" },

  // opt-meta-gpu
  "opt-meta-gpu:halo/data/collators/packing.py": { language: "python" },
  "opt-meta-gpu:halo/trainers/loop/module_walks.py": { language: "python" },
  "opt-meta-gpu:halo/trainers/distributed_trainer.py": { language: "python" },
  "opt-meta-gpu:halo/kernels/triton_launch.py": { language: "python" },
  "opt-meta-gpu:halo/kernels/fused_muse_glimmer.py": { language: "python" },
  "opt-meta-gpu:halo/models/families/muse_glimmer.py": { language: "python" },
  "opt-meta-gpu:halo/kernels/fused_lora.py": { language: "python" },
  "opt-meta-gpu:halo/kernels/qk_norm_rope.py": { language: "python" },
  "opt-meta-gpu:halo/models/attention/fa3_launch.py": { language: "python" },
  "opt-meta-gpu:halo/models/attention/backend_setup.py": { language: "python" },
  "opt-meta-gpu:halo/kernels/fused_glu.py": { language: "python" },
  "opt-meta-gpu:halo/models/head_transform.py": { language: "python" },
  "opt-meta-gpu:halo/model_loading/liger/cross_entropy.py": { language: "python" },
  "opt-meta-gpu:halo/trainers/sft.py": { language: "python" },
  "opt-meta-gpu:halo/optimizers/adamw_bf16.py": { language: "python" },
  "opt-meta-gpu:halo/trainers/parallelism/grad_clipping.py": { language: "python" },

  // opt-hf-gpu
  "opt-hf-gpu:halo/data/sources/parquet_pages.py": { language: "python" },
  "opt-hf-gpu:halo/data/preprocessed/parquet_text.py": { language: "python" },
  "opt-hf-gpu:halo/model_loading/tokenizer_file.py": { language: "python" },
  "opt-hf-gpu:halo/model_loading/tokenizer_backend.py": { language: "python" },
  "opt-hf-gpu:halo/kernels/launch_library.py": { language: "python" },
  "opt-hf-gpu:halo/model_loading/csrc/byte_level_bpe.c": { language: "c" },
  "opt-hf-gpu:halo/model_loading/byte_level_bpe.py": { language: "python" },
  "opt-hf-gpu:halo/model_loading/csrc/generate_unicode_classes.py": { language: "python" },
  "opt-hf-gpu:halo/data/pipeline/csrc/document_packing.c": { language: "c" },
  "opt-hf-gpu:halo/data/pipeline/document_packing.py": { language: "python" },
  "opt-hf-gpu:halo/data/pipeline/coordinated_map.py": { language: "python" },
  "opt-hf-gpu:halo/trainers/loop/module_walks.py": { language: "python" },
  "opt-hf-gpu:halo/trainers/distributed_trainer.py": { language: "python" },
  "opt-hf-gpu:halo/models/families/qwen3.py": { language: "python" },
  "opt-hf-gpu:halo/kernels/qk_norm_rope.py": { language: "python" },
  "opt-hf-gpu:halo/models/attention/fa3_launch.py": { language: "python" },
  "opt-hf-gpu:halo/models/attention/backend_setup.py": { language: "python" },
  "opt-hf-gpu:halo/kernels/fused_lora.py": { language: "python" },
  "opt-hf-gpu:halo/kernels/fused_glu.py": { language: "python" },
  "opt-hf-gpu:halo/model_loading/liger/cross_entropy.py": { language: "python" },
  "opt-hf-gpu:halo/trainers/sft.py": { language: "python" },
  "opt-hf-gpu:halo/optimizers/adamw_bf16.py": { language: "python" },
  "opt-hf-gpu:halo/trainers/parallelism/grad_clipping.py": { language: "python" },

  // work-next (opt-mistral)
  "work-next:halo/data/sources/parquet_pages.py": { language: "python" },
  "work-next:halo/data/preprocessed/parquet_text.py": { language: "python" },
  "work-next:halo/model_loading/tokenizer_file.py": { language: "python" },
  "work-next:halo/model_loading/tokenizer_backend.py": { language: "python" },
  "work-next:halo/kernels/launch_library.py": { language: "python" },
  "work-next:halo/model_loading/csrc/byte_level_bpe.c": { language: "c" },
  "work-next:halo/model_loading/byte_level_bpe.py": { language: "python" },
  "work-next:halo/model_loading/csrc/generate_unicode_classes.py": { language: "python" },
  "work-next:halo/data/pipeline/csrc/document_packing.c": { language: "c" },
  "work-next:halo/data/pipeline/document_packing.py": { language: "python" },
  "work-next:halo/data/pipeline/coordinated_map.py": { language: "python" },

  // opt-gemma-next (opt-gemma)
  "opt-gemma-next:halo/data/sources/parquet_pages.py": { language: "python" },
  "opt-gemma-next:halo/data/preprocessed/parquet_text.py": { language: "python" },
  "opt-gemma-next:halo/model_loading/tokenizer_file.py": { language: "python" },
  "opt-gemma-next:halo/model_loading/tokenizer_backend.py": { language: "python" },
  "opt-gemma-next:halo/kernels/launch_library.py": { language: "python" },
  "opt-gemma-next:halo/model_loading/csrc/byte_level_bpe.c": { language: "c" },
  "opt-gemma-next:halo/model_loading/byte_level_bpe.py": { language: "python" },
  "opt-gemma-next:halo/model_loading/csrc/generate_unicode_classes.py": { language: "python" },
  "opt-gemma-next:halo/data/pipeline/csrc/document_packing.c": { language: "c" },
  "opt-gemma-next:halo/data/pipeline/document_packing.py": { language: "python" },
  "opt-gemma-next:halo/data/pipeline/coordinated_map.py": { language: "python" },

  // opt-gpt-oss-next (opt-gpt-oss)
  "opt-gpt-oss-next:halo/data/sources/parquet_pages.py": { language: "python" },
  "opt-gpt-oss-next:halo/data/preprocessed/parquet_text.py": { language: "python" },
  "opt-gpt-oss-next:halo/model_loading/tokenizer_file.py": { language: "python" },
  "opt-gpt-oss-next:halo/model_loading/tokenizer_backend.py": { language: "python" },
  "opt-gpt-oss-next:halo/kernels/launch_library.py": { language: "python" },
  "opt-gpt-oss-next:halo/model_loading/csrc/byte_level_bpe.c": { language: "c" },
  "opt-gpt-oss-next:halo/model_loading/byte_level_bpe.py": { language: "python" },
  "opt-gpt-oss-next:halo/model_loading/csrc/generate_unicode_classes.py": { language: "python" },
  "opt-gpt-oss-next:halo/data/pipeline/csrc/document_packing.c": { language: "c" },
  "opt-gpt-oss-next:halo/data/pipeline/document_packing.py": { language: "python" },
  "opt-gpt-oss-next:halo/data/pipeline/coordinated_map.py": { language: "python" },

  // opt-nemotron-next (opt-nemotron)
  "opt-nemotron-next:halo/data/sources/parquet_pages.py": { language: "python" },
  "opt-nemotron-next:halo/data/preprocessed/parquet_text.py": { language: "python" },
  "opt-nemotron-next:halo/model_loading/tokenizer_file.py": { language: "python" },
  "opt-nemotron-next:halo/model_loading/tokenizer_backend.py": { language: "python" },
  "opt-nemotron-next:halo/kernels/launch_library.py": { language: "python" },
  "opt-nemotron-next:halo/model_loading/csrc/byte_level_bpe.c": { language: "c" },
  "opt-nemotron-next:halo/model_loading/byte_level_bpe.py": { language: "python" },
  "opt-nemotron-next:halo/model_loading/csrc/generate_unicode_classes.py": { language: "python" },
  "opt-nemotron-next:halo/data/pipeline/csrc/document_packing.c": { language: "c" },
  "opt-nemotron-next:halo/data/pipeline/document_packing.py": { language: "python" },
  "opt-nemotron-next:halo/data/pipeline/coordinated_map.py": { language: "python" },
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

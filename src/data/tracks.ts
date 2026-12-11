import { BASE_COMMIT } from "./codeFiles";
import type { ArchitectureNode, AttributionRow, Badge, PipelineStage, TrackData } from "./types";

export const TEAM_LEAD = "@James-Begin";
export const CONTAINER = "public.ecr.aws/whitecircle/halo:hopper-1.3.0";

export const PACKAGE_VERSIONS: [string, string][] = [
  ["Python", "3.12.3"],
  ["PyTorch", "2.11.0+cu130"],
  ["Triton", "3.6.0"],
  ["Liger", "0.8.4"],
  ["PEFT", "0.22.0"],
  ["Transformers", "5.24.1"],
  ["Accelerate", "1.11.0"],
  ["TRL", "1.14.2"],
  ["Datasets", "5.0.1"],
  ["Tokenizers", "0.23.1"],
  ["PyArrow", "24.0.0"],
];

export const PLATFORMS: { platform: string; use: string; scope: string }[] = [
  { platform: "Modal", use: "Sandboxes + Volume v2", scope: "Development and iteration runs" },
  { platform: "Lovable", use: "This interactive writeup and the Halo X-Ray explorer", scope: "Presentation only; no measurement" },
  { platform: "Google Cloud", use: "a3-highgpu-1g (1x H100); n2-standard-16", scope: "Final 3-repeat GPU runs; CPU pytest" },
  { platform: "AWS", use: "c7a.8xlarge", scope: "16-CPU data-processing and tokenization runs" },
  { platform: "HuggingFace", use: "Jobs", scope: "Job runs" },
];

type NodeOpts = Partial<Omit<ArchitectureNode, "id" | "name" | "shape" | "badge" | "files">>;

const KIT_PARITY = "compare.py kit: base and head train the same rows to the same losses (7/7 checks PASS).";

function n(id: string, name: string, shape: string, badge: Badge, files: string[], o: NodeOpts = {}): ArchitectureNode {
  return {
    id,
    name,
    shape,
    badge,
    files,
    before: [],
    after: [],
    what: "",
    why: "",
    parity: badge === "STOCK" ? [] : [KIT_PARITY],
    fallbacks: [],
    ...o,
  };
}

const F = {
  inkling: "halo/models/families/inkling2.py",
  inklingAttn: "halo/models/attention/inkling2_relative_flex.py",
  peft: "halo/models/peft_adapters.py",
  routeSort: "halo/kernels/moe_route_sort.py",
  glu: "halo/kernels/fused_glu.py",
  gated: "halo/kernels/gated_residual.py",
  ligerMods: "halo/model_loading/liger/fused_modules.py",
  ligerSpecs: "halo/model_loading/liger/family_specs.py",
  flash: "halo/models/attention/remote_flash_attention.py",
  attnSel: "halo/models/attention/selection.py",
  jit: "halo/kernels/jit_cache.py",
  dispatch: "halo/kernels/hub_kernel_dispatch.py",
  ce: "halo/model_loading/liger/cross_entropy.py",
  headT: "halo/models/head_transform.py",
  headP: "halo/trainers/head_projection.py",
  adamw: "halo/optimizers/adamw_bf16.py",
  clip: "halo/trainers/parallelism/grad_clipping.py",
  prep: "scripts/benchmarks/reference/preparation.py",
  map: "halo/data/pipeline/coordinated_map.py",
  tokBackend: "halo/model_loading/tokenizer_backend.py",
  tok: "halo/data/preprocessed/tokenization.py",
  pack: "halo/data/collators/packing.py",
  retype: "halo/data/pipeline/column_retyping.py",
};

/* ---------------------------------------------------------------- shared stages */

const upstreamDataStage: PipelineStage = {
  id: "data",
  index: 1,
  title: "Data & Tokenization Pipeline",
  subtitle: "upstream of this track",
  compact: true,
  nodes: [
    n("data-upstream", "Packed ultrachat rows", "row config, <= 65,536 batch tokens", "STOCK", [F.pack], {
      focusPattern: "class DataCollatorWithPacking",
      what: "The row's own data preparation and packing collator. This track leaves it as the base commit ships it; the data-pipeline work is credited to the CPU tracks.",
    }),
  ],
};

function dataStage(tokenizer: "bpe" | "sentencepiece", parityBadge: Badge): PipelineStage {
  const sp = tokenizer === "sentencepiece";
  return {
    id: "data",
    index: 1,
    title: "Data & Tokenization Pipeline",
    subtitle: "16 CPUs",
    nodes: [
      n("parquet", "Parquet Page Streaming & Pre-Decode", "pages -> column batches", "SHARED", [F.prep, F.map], {
        tag: "no full-table load",
        focusPattern: "def fetch_sample",
        before: ["Whole table materialized, then mapped row by row"],
        after: ["Parquet pages streamed", "Columns pre-decoded ahead of the tokenizer"],
        what: "Reads the dataset page by page and decodes the text columns before tokenization starts, so the tokenizer is fed contiguous buffers.",
        why: "Removes the load-then-map round trip and the per-row Python object traffic that dominates the base wall time.",
        parity: [KIT_PARITY, "Preparation inputs check: both sides digest the same input rows."],
      }),
      n("parity-gate", "Tokenizer Backend Parity Gate", "probe set -> token-id equality", parityBadge, [F.tokBackend], {
        tag: "exact ids or stock path",
        focusPattern: "def _verify_backend_equivalence",
        before: ["Stock tokenizer backend for every row"],
        after: ["Native backend admitted only after id-for-id agreement on probes"],
        what: "Checks the fast tokenizer backend against the model's reference tokenizer before any row is tokenized with it.",
        why: "Makes the native path safe to enable by default: a tokenizer it cannot reproduce exactly never reaches it.",
        parity: [KIT_PARITY, "Token ids compared against the reference tokenizer on the probe set."],
        fallbacks: ["Any probe mismatch: the stock tokenizer backend is used for the whole run."],
      }),
      n(
        "tokenize",
        sp ? "Equal-Byte SentencePiece Slices + Huge-Page Merge Cache" : "C Byte-Level BPE + Huge-Page Merge Cache",
        sp ? "corpus -> equal-byte slices x 16 workers" : "bytes -> merges -> ids, 16 workers",
        sp ? "UNIQUE" : "SHARED",
        [F.tok],
        {
          tag: sp ? "balanced worker load" : "native merges",
          focusPattern: "def tokenize_dataset",
          before: ["Python-driven tokenization per batch"],
          after: sp
            ? ["Corpus cut into slices of equal byte size", "One SentencePiece worker per slice"]
            : ["Byte-level BPE merge loop in C", "Merge cache backed by huge pages"],
          what: sp
            ? "Gemma's tokenizer is SentencePiece, so the corpus is split into slices of equal byte size and each slice is tokenized by its own worker."
            : "Runs the byte-level BPE merge loop in C and keeps the merge cache on huge pages.",
          why: sp
            ? "Equal bytes, not equal rows, is what balances tokenizer work across 16 CPUs when row lengths vary."
            : "The merge loop is the hot path of tokenization; in C with a TLB-friendly cache it no longer bounces through Python.",
          parity: [KIT_PARITY, "batch_digests_sha256 identical on base and head."],
        },
      ),
      n("packer", "C Best-Fit-Decreasing Packer", "lengths -> bins of seq_length", "SHARED", [F.pack, F.map], {
        tag: "native packing",
        focusPattern: "def _pack_wrapped_with_document_lengths",
        before: ["Packing computed in Python"],
        after: ["Best-fit-decreasing in C over the length array"],
        what: "Packs tokenized rows into fixed-length bins with a best-fit-decreasing pass written in C.",
        why: "Packing is a pure integer problem over row lengths; the C pass does it without building Python lists.",
        parity: [KIT_PARITY, "Packed batches digest to the same sha256 on both sides."],
      }),
      n("arrow", "Zero-Copy Arrow Staging", "ids, labels -> Arrow buffers", "SHARED", [F.map, F.retype], {
        tag: "no copy on write-out",
        focusPattern: "def _retyped_columns",
        before: ["Rows converted back to Python lists before Arrow write"],
        after: ["Native buffers handed to Arrow without a copy"],
        what: "Stages the tokenized, packed output directly as Arrow buffers.",
        why: "Skips the list round trip, the last per-row cost left after tokenization and packing moved to C.",
      }),
    ],
  };
}

const downstreamStockStage: PipelineStage = {
  id: "downstream",
  index: 2,
  title: "Step Loop, Decoder & Head",
  subtitle: "downstream of this track",
  compact: true,
  nodes: [
    n("downstream", "Training stack", "not measured by data-processing rows", "STOCK", [], {
      what: "The data-processing and tokenization rows stop once the prepared dataset is written. The training loop, decoder and output head are untouched on this branch.",
    }),
  ],
};

const stepLoopStage: PipelineStage = {
  id: "loop",
  index: 2,
  title: "Step Loop & Kernel Dispatch",
  nodes: [
    n("module-walks", "Module Walk Cache", "module_walks.py, one walk per run", "SHARED", [F.jit], {
      tag: "no per-step walk",
      newFiles: ["module_walks.py"],
      focusPattern: "def pin_liger_impls",
      before: ["Module tree walked again inside the step"],
      after: ["Walk results cached once and reused every step"],
      what: "Collects the module-tree walks the step loop needs into module_walks.py and caches their results.",
      why: "The module tree does not change between steps, so walking it per step is pure host overhead between kernel launches.",
    }),
    n("cached-launch", "@cached_launch Kernel Dispatch", "launch plan keyed by shape and dtype", "SHARED", [F.dispatch, F.jit], {
      tag: "fewer host-side lookups",
      focusPattern: "def ensure_device_aware_kernel_dispatch",
      before: ["Launch arguments resolved on every call"],
      after: ["Resolved launch cached by @cached_launch"],
      what: "Decorates kernel entry points so the resolved launch for a given shape and dtype is reused.",
      why: "At small sequence lengths host-side dispatch is a visible share of step time; caching removes it from every call after the first.",
    }),
  ],
};

const ceNode = n("ce", "Chunked Fused Linear CE", "hidden -> vocab logits -> loss, in chunks", "SHARED", [F.ce, F.headP], {
  tag: "no full logits tensor",
  focusPattern: "def _fused_causal_lm_loss",
  before: ["Full [tokens x vocab] logits materialized, then cross-entropy"],
  after: ["Head projection and CE fused, computed chunk by chunk"],
  what: "Computes the output projection and the cross-entropy together over chunks of tokens.",
  why: "The logits tensor is the largest single activation at long context; never holding all of it is part of what lets 8k and 16k fit.",
});

const adamNode = n("adamw", "AdamWBF16 + Deferred Clip", "bf16 params, one fused update", "SHARED", [F.adamw, F.clip], {
  tag: "one pass over grads",
  focusPattern: "def _adam_bf16_sr_kernel",
  before: ["Gradient clip as its own pass, then the optimizer step"],
  after: ["Clip coefficient deferred into the fused AdamW update"],
  what: "Runs AdamW on bf16 parameters with a fused kernel and folds the gradient-clip scale into that update.",
  why: "One pass over the gradients instead of two, and no fp32 shadow of the trainable parameters.",
});

/* ---------------------------------------------------------------- per-model decoder stages */

const inklingDecoder: PipelineStage = {
  id: "decoder",
  index: 3,
  title: "Model Decoder Block",
  subtitle: "24 layers, layers 6-17 looped 3x = 48 calls/fwd",
  nodes: [
    n("embed", "Token Embedding", "ids -> hidden", "STOCK", [], {
      what: "Untouched. Experts and embeddings stay frozen in bf16; LoRA r16 trains the attention projections only.",
    }),
    n("block-residual", "Block Attention Residual", "block state + partial block state", "UNIQUE", [F.inkling], {
      tag: "48 calls/fwd",
      residual: "start",
      focusPattern: "def _block_attention_residual_forward",
      before: ["Family patch as shipped at base"],
      after: ["Rewritten residual path for the looped layers"],
      what: "The residual that carries block state into each attention call, including the 3x loop over layers 6-17.",
      why: "It runs 48 times per forward, so every launch saved here is multiplied by 48.",
    }),
    n("short-conv", "Static & Dynamic Short Conv", "short 1-D conv over the sequence", "UNIQUE", [F.dispatch, F.inkling], {
      residual: "mid",
      focusPattern: "def _segmented_conv1d",
      before: ["Convolution dispatched per call"],
      after: ["Static and dynamic short-conv paths specialized"],
      what: "The short convolutions that sit beside attention in each Inkling block.",
      why: "Specializing the static case avoids recomputing what does not change across the 48 calls.",
    }),
    n("lora", "QKV/O LoRA Projections", "LoRA r16: q, k, v, rel-pos bias, o", "UNIQUE", [F.peft, F.inkling], {
      residual: "mid",
      focusPattern: "def _lora_weight",
      before: ["Base linear and LoRA branch as separate launches"],
      after: ["Projection and adapter evaluated together"],
      what: "The only trainable weights of the row: rank-16 adapters on q_proj, k_proj, v_proj, relative_position_bias and o_proj.",
      why: "Five adapted projections per call, 48 calls per forward: the adapter overhead is the trainable path's cost.",
    }),
    n("fa2", "Triton FlashAttention-2 (Sinks + Rel-Bias)", "attention with sinks and relative bias in-kernel", "UNIQUE", [F.inklingAttn], {
      tag: "less peak VRAM",
      residual: "mid",
      focusPattern: "def inkling2_relative_flex_attention",
      before: ["Compiled FlexAttention kernel with a relative-position score_mod"],
      after: ["Triton FlashAttention-2 kernel", "Attention sinks and relative bias applied inside the kernel"],
      what: "Replaces the family's attention call with a Triton FlashAttention-2 kernel that handles Inkling's attention sinks and relative position bias itself.",
      why: "Tiled attention never materializes the score matrix, which is where base runs out of memory at 8k and 16k.",
    }),
    n("message-gate", "Message Attention Residual + Dual-RMSNorm Gate", "two RMSNorms -> gate -> residual add", "UNIQUE", [F.inkling, F.gated], {
      residual: "end",
      focusPattern: "def _message_gate_forward",
      before: ["Two norms, gate and add as separate launches"],
      after: ["Dual-RMSNorm gate and residual fused"],
      what: "The message-attention residual and the gate that mixes it back, which normalizes both inputs.",
      why: "Fusing the two norms with the gate removes intermediate activations that must otherwise be kept for backward.",
    }),
    n("moe", "128-Expert MoE Routing + Softcapped SwiGLU", "128 experts, frozen bf16", "UNIQUE", [F.routeSort, F.glu], {
      tag: "experts frozen",
      focusPattern: "def _counting_sort",
      before: ["Routing sort and SwiGLU with separate softcap"],
      after: ["Routing and softcapped SwiGLU on the fused path"],
      what: "Routes each token to its experts among 128 and runs the softcapped SwiGLU expert MLP.",
      why: "Experts are frozen, so the routed MLP only has to be fast in forward and cheap to keep for the adapters' backward.",
    }),
  ],
};

const metaDecoder: PipelineStage = {
  id: "decoder",
  index: 3,
  title: "Model Decoder Block",
  subtitle: "52 layers, 3:1 Sliding-2048 RoPE / Full NoPE",
  nodes: [
    n("embed", "Token Embedding", "ids -> hidden", "STOCK", [], { what: "Untouched on this branch." }),
    n("rmsnorm", "Centered (1+w) RMSNorm", "weight stored as offset from 1", "UNIQUE", [F.ligerMods, F.ligerSpecs], {
      residual: "start",
      focusPattern: "def native_rms_norm_forward",
      before: ["Norm, then (1+w) scale as separate ops"],
      after: ["One norm call with the centered weight"],
      what: "Muse stores the norm weight centered on zero and scales by (1 + w). The patch evaluates that in a single norm call.",
      why: "Runs before attention and before the MLP in all 52 layers.",
    }),
    n("lora", "QKV/Gate LoRA (Philox4x-7r >= 16M)", "LoRA on q, k, v and gate", "UNIQUE", [F.peft], {
      tag: "counter-based dropout",
      residual: "mid",
      focusPattern: "def _lora_weight",
      before: ["Dropout mask drawn through the default generator"],
      after: ["Philox4x 7-round counter RNG for masks of 16M elements and up"],
      what: "LoRA on the attention projections and the gate, with the adapter's dropout mask generated by a Philox4x-7r counter RNG.",
      why: "A counter RNG produces the mask inside the kernel instead of materializing it first.",
      fallbacks: ["Below 16M elements the default dropout path is kept."],
    }),
    n("qknorm", "Fused Weightless QK-Norm + qk_scale(3.87) + RoPE/NoPE", "q, k normalized, scaled, rotated in one launch", "UNIQUE", [F.ligerMods], {
      residual: "mid",
      focusPattern: "def _norm_epsilon",
      before: ["QK-norm, scale and RoPE as separate launches"],
      after: ["One fused launch; RoPE on sliding layers, none on full layers"],
      what: "Normalizes q and k without learned weights, applies qk_scale 3.87, and rotates positions on the Sliding-2048 layers only.",
      why: "Three elementwise passes over q and k collapse into one, with no intermediate kept.",
    }),
    n("fa3", "Direct FA3 CUDA Op", "FlashAttention-3 called directly", "SHARED", [F.flash, F.attnSel], {
      tag: "shared with opt-hf",
      residual: "mid",
      focusPattern: "def _varlen_flash_attention_forward",
      before: ["Attention reached through the wrapper stack"],
      after: ["FA3 CUDA op invoked directly"],
      what: "Calls the FlashAttention-3 CUDA op directly from the attention forward.",
      why: "Removes wrapper overhead and the reshapes around it on every layer.",
    }),
    n("gate", "Fused Sigmoid Output Gate", "sigmoid(gate) * attn_out", "UNIQUE", [F.gated], {
      residual: "mid",
      focusPattern: "def _mix_fwd_kernel",
      before: ["Sigmoid and multiply as two launches"],
      after: ["One fused launch"],
      what: "Muse gates the attention output with a sigmoid; the gate and the multiply run as one kernel.",
      why: "Saves a launch and an activation per layer.",
    }),
    n("norm-add", "Fused Centered RMSNorm + Residual Add", "norm(x) + residual", "UNIQUE", [F.gated, F.ligerMods], {
      residual: "end",
      focusPattern: "def _norm_fwd_kernel",
      before: ["Norm, then residual add"],
      after: ["One fused launch"],
      what: "Closes the attention sub-block: the centered norm and the residual add in a single kernel.",
      why: "The add no longer needs the normed tensor as a separate saved activation.",
    }),
    n("glu", "1-Pass Recompute-GLU + Philox4x-7r LoRA down_proj", "gate * up -> down_proj", "UNIQUE", [F.glu, F.peft], {
      tag: "less peak VRAM",
      focusPattern: "def silu_mul_eager",
      before: ["GLU intermediates saved for backward"],
      after: ["GLU recomputed in backward in one pass", "down_proj LoRA with Philox4x-7r dropout"],
      what: "The MLP's gated linear unit, with its intermediates recomputed during backward instead of stored, and the LoRA on down_proj.",
      why: "Trading a cheap recompute for stored activations is a direct peak-VRAM cut across 52 layers. The recompute-GLU core is shared with opt-hf.",
    }),
  ],
};

const hfDecoder: PipelineStage = {
  id: "decoder",
  index: 3,
  title: "Model Decoder Block",
  subtitle: "36 dense layers, full fine-tune",
  nodes: [
    n("embed", "Token Embedding", "ids -> 2560", "STOCK", [], { what: "Untouched on this branch." }),
    n("rmsnorm", "Native F.rms_norm", "w = 2560", "UNIQUE", [F.ligerMods], {
      residual: "start",
      focusPattern: "def native_rms_norm_forward",
      before: ["Patched RMSNorm module"],
      after: ["torch.nn.functional.rms_norm"],
      what: "Routes Qwen3's RMSNorm through PyTorch's native F.rms_norm.",
      why: "The native op is a single launch with a native backward at this width.",
    }),
    n("qknorm", "Fused 128-wide QK-Norm + RoPE", "head_dim = 128", "UNIQUE", [F.ligerMods], {
      residual: "mid",
      focusPattern: "def _norm_epsilon",
      before: ["QK-norm and RoPE as separate launches"],
      after: ["One fused launch over 128-wide heads"],
      what: "Normalizes q and k per head and applies the rotary embedding in the same kernel.",
      why: "Two passes over q and k become one, specialized for the fixed head width.",
    }),
    n("fa3", "Direct FA3 CUDA Op", "FlashAttention-3 called directly", "SHARED", [F.flash, F.attnSel], {
      tag: "shared with opt-meta",
      residual: "end",
      focusPattern: "def _varlen_flash_attention_forward",
      before: ["Attention reached through the wrapper stack"],
      after: ["FA3 CUDA op invoked directly"],
      what: "Calls the FlashAttention-3 CUDA op directly from the attention forward.",
      why: "Removes wrapper overhead and the reshapes around it on every layer.",
    }),
    n("glu", "Recompute-GLU Dense down_proj", "gate * up -> down_proj (dense, trained)", "UNIQUE", [F.glu], {
      tag: "less peak VRAM",
      focusPattern: "def silu_mul_eager",
      before: ["GLU intermediates saved for backward"],
      after: ["GLU recomputed in backward"],
      what: "The MLP's gated linear unit with recompute in backward, feeding a dense trained down_proj.",
      why: "In a full fine-tune every layer keeps its MLP activations; recomputing them is what lets 16k fit.",
    }),
  ],
};

const headStage = (extra: ArchitectureNode[] = []): PipelineStage => ({
  id: "head",
  index: 4,
  title: "Output Head & Optimizer",
  nodes: [...extra, ceNode, adamNode],
});

const museHead = n("muse-head", "MuseHeadTransform", "hidden -> head space", "UNIQUE", [F.headT], {
  focusPattern: "class MuseHeadTransform",
  before: ["Head transform over all positions"],
  after: ["Transform applied inside the chunked CE path"],
  what: "Muse applies a transform to the hidden states before the output embedding.",
  why: "Running it per chunk keeps it inside the same memory bound as the chunked CE.",
});

/* ---------------------------------------------------------------- attribution */

const SHARED_GPU: AttributionRow[] = [
  { component: "Step loop: module_walks.py, @cached_launch", badge: "SHARED", credit: "Infrastructure common to the three GPU branches; counted once." },
  { component: "Chunked Fused Linear CE", badge: "SHARED", credit: "Same head path on all three GPU branches; counted once." },
  { component: "AdamWBF16 + Deferred Clip", badge: "SHARED", credit: "Same optimizer path on all three GPU branches; counted once." },
];

const SHARED_CPU: AttributionRow[] = [
  { component: "Parquet page streaming & pre-decode", badge: "SHARED", credit: "Common to opt-hf and the four CPU tracks; counted once." },
  { component: "C byte-level BPE + huge-page merge cache", badge: "SHARED", credit: "Common to every BPE tokenizer track; counted once." },
  { component: "C best-fit-decreasing packer", badge: "SHARED", credit: "Common to opt-hf and the four CPU tracks; counted once." },
  { component: "Zero-copy Arrow staging", badge: "SHARED", credit: "Common to opt-hf and the four CPU tracks; counted once." },
];

const cpuAttribution = (model: string, sentencepiece = false): AttributionRow[] => [
  { component: `${model} tokenizer backend parity gate`, badge: "UNIQUE", credit: "Tokenizer-specific probes and id equality for this model." },
  ...(sentencepiece
    ? [{ component: "Equal-byte SentencePiece slices", badge: "UNIQUE" as const, credit: "Only this track; Gemma does not use the BPE path." }]
    : []),
  ...SHARED_CPU.filter((r) => !sentencepiece || !r.component.startsWith("C byte-level BPE")),
  { component: "Step loop, decoder, head, optimizer", badge: "STOCK", credit: "Untouched on this branch." },
];

/* ---------------------------------------------------------------- reproduce */

const compare = (row: string) => [
  `python scripts/benchmarks/reference/compare.py run ${row} --base ${BASE_COMMIT}`,
  `python scripts/benchmarks/reference/compare.py report <root>/results/${row}`,
];

const GPU_HW = "1x H100 80 GiB (Google Cloud a3-highgpu-1g), single node";
const CPU_HW = "16 CPUs (AWS c7a.8xlarge), no GPU";

function cpuTrack(
  t: Pick<TrackData, "id" | "route" | "tab" | "model" | "trackId" | "branch" | "pill" | "headline" | "summary"> & {
    rowPrefix: string;
    base: string;
    head: string;
    rows: string;
    baseRows: string;
    tokTime: string;
    dp: string;
    tok: string;
    sentencepiece?: boolean;
  },
): TrackData {
  return {
    ...t,
    kind: "cpu",
    setup: "16 CPUs, data-processing and tokenization rows",
    kpis: [
      { label: "Baseline", value: `${t.base} s`, sub: `data processing, ${t.baseRows} rows/s` },
      { label: "Head", value: `${t.head} s`, sub: `${t.rows} rows/s`, tone: "unique" },
      { label: "Speedup", value: `${t.dp}x`, sub: `tokenization ${t.tok}x (${t.tokTime})`, tone: "primary" },
      { label: "Peak VRAM / OOM unlock", value: "n/a", sub: "CPU-only rows" },
      { label: "Repeats / Seed", value: "3 / 42", sub: "repeats per side / seed" },
      { label: "Kit checks", value: "7/7 PASS", tone: "unique" },
    ],
    stages: [dataStage(t.sentencepiece ? "sentencepiece" : "bpe", "UNIQUE"), downstreamStockStage],
    attribution: cpuAttribution(t.model, t.sentencepiece),
    reproduce: {
      rows: [`${t.rowPrefix}-data-processing-cpu16`, `${t.rowPrefix}-tokenization-cpu16`],
      commands: [...compare(`${t.rowPrefix}-data-processing-cpu16`), ...compare(`${t.rowPrefix}-tokenization-cpu16`)],
      hardware: CPU_HW,
      coldStart: "—",
    },
    limits: [
      "Measured at 16 CPUs only; scaling at other core counts is not measured.",
      "Covers the data-processing and tokenization rows. SFT step time is unchanged on this branch.",
      ...(t.sentencepiece
        ? ["Tokenization gains less than the BPE tracks (8.57x): SentencePiece is parallelized by slicing, not replaced."]
        : []),
    ],
    fallbacks: [
      "Tokenizer parity gate: any token-id mismatch on the probe set keeps the stock tokenizer backend.",
      "Outputs are checked by digest: batch_digests_sha256 must match the base commit.",
    ],
  };
}

/* ---------------------------------------------------------------- tracks */

export const tracks: TrackData[] = [
  {
    id: "inkling",
    route: "/opt-inkling",
    tab: "Inkling",
    model: "Inkling-2-Mini",
    trackId: "opt-inkling",
    branch: "opt-inkling-gpu",
    kind: "gpu",
    pill: "2.45x",
    headline: "2.4460x (+144.60%)",
    summary:
      "SFT LoRA step time on one H100: 2,059.5 -> 5,037.6 tok/s/GPU. Head fits 8k and 16k context where base runs out of memory; peak VRAM 75.5 -> 59.0 GiB.",
    setup: "1x H100, SFT LoRA r16, EP1",
    kpis: [
      { label: "Baseline", value: "2,059.5", sub: "tok/s/GPU, base commit" },
      { label: "Head", value: "5,037.6", sub: "tok/s/GPU", tone: "unique" },
      { label: "Speedup", value: "2.4460x", sub: "+144.60%", tone: "primary" },
      { label: "Peak VRAM / OOM unlock", value: "75.5 -> 59.0 GiB", sub: "8k, 16k: base OOM -> head fits", tone: "removed" },
      { label: "Repeats / Seed", value: "3 / 42", sub: "repeats per side / seed" },
      { label: "Kit checks", value: "7/7 PASS", tone: "unique" },
    ],
    stages: [upstreamDataStage, stepLoopStage, inklingDecoder, headStage()],
    attribution: [
      { component: "Block Attention Residual (48 calls/fwd)", badge: "UNIQUE", credit: "Inkling-2 family patch; this track only." },
      { component: "Static & Dynamic Short Conv", badge: "UNIQUE", credit: "This track only." },
      { component: "QKV/O LoRA projections", badge: "UNIQUE", credit: "This track only." },
      { component: "Triton FlashAttention-2 (sinks + rel-bias)", badge: "UNIQUE", credit: "This track only." },
      { component: "Message Attention Residual + Dual-RMSNorm Gate", badge: "UNIQUE", credit: "This track only." },
      { component: "128-expert MoE routing + softcapped SwiGLU", badge: "UNIQUE", credit: "This track only." },
      ...SHARED_GPU,
      { component: "Data & tokenization pipeline", badge: "STOCK", credit: "Untouched here; credited to the CPU tracks." },
    ],
    reproduce: { rows: ["inkling2-mini-sft-lora-1gpu"], commands: compare("inkling2-mini-sft-lora-1gpu"), hardware: GPU_HW, coldStart: "—" },
    limits: [
      "Measured on 1x H100 only; other GPU types are not measured.",
      "8k and 16k are head-only fits: base runs out of memory, so the kit does not count them toward the 2.4460x gain. 32k runs out of memory on both sides.",
      "LoRA row only. Mini has no full fine-tune recipe at the base commit.",
      "EP1 on one GPU. Halo refuses CP, TP, PP, MTP, routing replay and adapter sync for Mini.",
    ],
    fallbacks: ["Experts stay frozen in bf16; only the attention adapters train, as in the base row."],
  },
  {
    id: "meta",
    route: "/opt-meta",
    tab: "Meta",
    model: "Muse-Glimmer-30B",
    trackId: "opt-meta",
    branch: "opt-meta-gpu",
    kind: "gpu",
    pill: "1.49x",
    headline: "1.4853x (+48.53%)",
    summary:
      "SFT LoRA step time on one H100: 2,122.0 -> 3,151.9 tok/s/GPU. Head fits 8k and 16k context where base runs out of memory; peak VRAM 78.0 -> 64.0 GiB.",
    setup: "1x H100, SFT LoRA",
    kpis: [
      { label: "Baseline", value: "2,122.0", sub: "tok/s/GPU, base commit" },
      { label: "Head", value: "3,151.9", sub: "tok/s/GPU", tone: "unique" },
      { label: "Speedup", value: "1.4853x", sub: "+48.53%", tone: "primary" },
      { label: "Peak VRAM / OOM unlock", value: "78.0 -> 64.0 GiB", sub: "8k, 16k: base OOM -> head fits", tone: "removed" },
      { label: "Repeats / Seed", value: "3 / 42", sub: "repeats per side / seed" },
      { label: "Kit checks", value: "7/7 PASS", tone: "unique" },
    ],
    stages: [upstreamDataStage, stepLoopStage, metaDecoder, headStage([museHead])],
    attribution: [
      { component: "Centered (1+w) RMSNorm", badge: "UNIQUE", credit: "This track only." },
      { component: "QKV/Gate LoRA with Philox4x-7r dropout", badge: "UNIQUE", credit: "This track only." },
      { component: "Fused weightless QK-norm + qk_scale(3.87) + RoPE/NoPE", badge: "UNIQUE", credit: "This track only." },
      { component: "Fused sigmoid output gate", badge: "UNIQUE", credit: "This track only." },
      { component: "Fused centered RMSNorm + residual add", badge: "UNIQUE", credit: "This track only." },
      { component: "1-pass recompute-GLU + LoRA down_proj", badge: "UNIQUE", credit: "LoRA variant is this track's; the recompute core is shared with opt-hf." },
      { component: "MuseHeadTransform", badge: "UNIQUE", credit: "This track only." },
      { component: "Direct FA3 CUDA op", badge: "SHARED", credit: "Shared with opt-hf; counted once." },
      ...SHARED_GPU,
      { component: "Data & tokenization pipeline", badge: "STOCK", credit: "Untouched here; credited to the CPU tracks." },
    ],
    reproduce: { rows: ["muse-glimmer-30b-sft-lora-1gpu"], commands: compare("muse-glimmer-30b-sft-lora-1gpu"), hardware: GPU_HW, coldStart: "—" },
    limits: [
      "Measured on 1x H100 only; other GPU types are not measured.",
      "8k and 16k are head-only fits: base runs out of memory, so the kit does not count them toward the 1.4853x gain. 32k runs out of memory on both sides.",
      "LoRA row only; the FSDP2, CP2 and TP2 Muse-Glimmer rows are not measured.",
      "Muse support is on the competition branch, not in the 1.3.0 image's own Halo: launch from the checkout.",
    ],
    fallbacks: ["Philox4x-7r dropout applies from 16M mask elements; smaller masks keep the default path."],
  },
  {
    id: "hf",
    route: "/opt-hf",
    tab: "HF",
    model: "Qwen3-4B",
    trackId: "opt-hf",
    branch: "opt-hf-gpu",
    kind: "gpu+cpu",
    pill: "1.14x",
    headline: "1.1355x (+13.55%)",
    summary:
      "Full SFT step time on one H100: 15,543.3 -> 17,649.4 tok/s/GPU, 1.500x at 1k batch 1, 16k fits where base runs out of memory, peak VRAM 78.4 -> 62.7 GiB. On 16 CPUs: data processing 67.28x (31.82 s -> 0.474 s), tokenization 16.01x (29.07 s -> 1.823 s).",
    setup: "1x H100 full SFT + 16-CPU data rows",
    kpis: [
      { label: "Baseline", value: "15,543.3", sub: "tok/s/GPU, base commit" },
      { label: "Head", value: "17,649.4", sub: "tok/s/GPU", tone: "unique" },
      { label: "Speedup", value: "1.1355x", sub: "+13.55%; 1.500x at 1k x1", tone: "primary" },
      { label: "Peak VRAM / OOM unlock", value: "78.4 -> 62.7 GiB", sub: "16k: base OOM -> head fits", tone: "removed" },
      { label: "Data processing", value: "67.28x", sub: "31.82 s -> 0.474 s; tokenization 16.01x", tone: "shared" },
      { label: "Repeats / Seed / Checks", value: "3 / 42 / 7 of 7", sub: "all kit checks PASS", tone: "unique" },
    ],
    stages: [dataStage("bpe", "UNIQUE"), stepLoopStage, hfDecoder, headStage()],
    attribution: [
      { component: "Native F.rms_norm (w=2560)", badge: "UNIQUE", credit: "This track only." },
      { component: "Fused 128-wide QK-norm + RoPE", badge: "UNIQUE", credit: "This track only." },
      { component: "Recompute-GLU dense down_proj", badge: "UNIQUE", credit: "Dense variant is this track's; the recompute core is shared with opt-meta." },
      { component: "Qwen3 tokenizer backend parity gate", badge: "UNIQUE", credit: "Tokenizer-specific probes for this model." },
      { component: "Direct FA3 CUDA op", badge: "SHARED", credit: "Shared with opt-meta; counted once." },
      ...SHARED_GPU,
      ...SHARED_CPU,
    ],
    reproduce: {
      rows: ["qwen3-4b-sft-1gpu", "qwen3-4b-data-processing-cpu16", "qwen3-4b-tokenization-cpu16"],
      commands: [...compare("qwen3-4b-sft-1gpu"), ...compare("qwen3-4b-data-processing-cpu16"), ...compare("qwen3-4b-tokenization-cpu16")],
      hardware: `${GPU_HW}; ${CPU_HW} for the data rows`,
      coldStart: "—",
    },
    limits: [
      "Step-time gain is largest at short context (1.5002x at 1k batch 1) and falls to 1.05-1.08x at the largest batches and at 8k; 1.1355x over the row.",
      "16k is a head-only fit and is not counted toward the gain. 32k runs out of memory on both sides.",
      "Measured on 1x H100 only; the LoRA Qwen3 row is not measured.",
      "Data rows measured at 16 CPUs only.",
    ],
    fallbacks: [
      "Tokenizer parity gate: any token-id mismatch on the probe set keeps the stock tokenizer backend.",
      "Data outputs are checked by digest: batch_digests_sha256 must match the base commit.",
    ],
  },
  cpuTrack({
    id: "mistral",
    route: "/opt-mistral",
    tab: "Mistral",
    model: "Mistral-Small-4-119B",
    trackId: "opt-mistral",
    branch: "work-next",
    pill: "63.0x",
    headline: "63.01x",
    summary: "Data processing on 16 CPUs: 29.69 s -> 0.457 s (212,314 rows/s), 63.01x. Tokenization 13.34x.",
    rowPrefix: "mistral-small-4",
    base: "29.69",
    head: "0.457",
    rows: "212,314",
    baseRows: "3,369.4",
    tokTime: "25.404 s -> 1.896 s",
    dp: "63.01",
    tok: "13.34",
  }),
  cpuTrack({
    id: "gemma",
    route: "/opt-gemma",
    tab: "Gemma",
    model: "Gemma-4-26B-A4B",
    trackId: "opt-gemma",
    branch: "opt-gemma-next",
    pill: "50.4x",
    headline: "50.36x",
    summary:
      "Data processing on 16 CPUs: 33.41 s -> 0.666 s (150,150 rows/s), 50.36x. Tokenization 8.57x with equal-byte SentencePiece slices.",
    rowPrefix: "gemma4-26b-a4b",
    base: "33.41",
    head: "0.666",
    rows: "150,150",
    baseRows: "2,981.7",
    tokTime: "30.349 s -> 3.561 s",
    dp: "50.36",
    tok: "8.57",
    sentencepiece: true,
  }),
  cpuTrack({
    id: "gpt-oss",
    route: "/opt-gpt-oss",
    tab: "gpt-oss",
    model: "gpt-oss-20b",
    trackId: "opt-gpt-oss",
    branch: "opt-gpt-oss-next",
    pill: "65.3x",
    headline: "65.30x",
    summary: "Data processing on 16 CPUs: 31.09 s -> 0.468 s (214,592 rows/s), 65.30x. Tokenization 13.30x.",
    rowPrefix: "gpt-oss-20b",
    base: "31.09",
    head: "0.468",
    rows: "214,592",
    baseRows: "3,286.3",
    tokTime: "26.559 s -> 2.027 s",
    dp: "65.30",
    tok: "13.30",
  }),
  cpuTrack({
    id: "nemotron",
    route: "/opt-nemotron",
    tab: "Nemotron",
    model: "Nemotron-3.5-Lightning-30B-A3B",
    trackId: "opt-nemotron",
    branch: "opt-nemotron-next",
    pill: "65.6x",
    headline: "65.60x",
    summary: "Data processing on 16 CPUs: 28.87 s -> 0.443 s (227,273 rows/s), 65.60x. Tokenization 15.26x.",
    rowPrefix: "nemotron-3.5-lightning",
    base: "28.87",
    head: "0.443",
    rows: "227,273",
    baseRows: "3,464.4",
    tokTime: "24.65 s -> 1.641 s",
    dp: "65.60",
    tok: "15.26",
  }),
];

export const trackById = (id: string): TrackData => {
  const t = tracks.find((x) => x.id === id);
  if (!t) throw new Error(`Unknown track ${id}`);
  return t;
};

/** Overview matrix: one row per optimization, one cell per track. */
export const MATRIX: { component: string; cells: Record<string, Badge> }[] = [
  { component: "Inkling decoder block (residuals, short conv, FA2, gate, MoE)", cells: { inkling: "UNIQUE" } },
  { component: "Muse decoder block (centered norm, QK-norm, gate, Philox LoRA)", cells: { meta: "UNIQUE" } },
  { component: "Qwen3 decoder block (F.rms_norm, 128-wide QK-norm + RoPE)", cells: { hf: "UNIQUE" } },
  { component: "Recompute-GLU", cells: { meta: "UNIQUE", hf: "UNIQUE" } },
  { component: "Direct FA3 CUDA op", cells: { meta: "SHARED", hf: "SHARED" } },
  { component: "MuseHeadTransform", cells: { meta: "UNIQUE" } },
  { component: "Step loop: module_walks.py, @cached_launch", cells: { inkling: "SHARED", meta: "SHARED", hf: "SHARED" } },
  { component: "Chunked Fused Linear CE", cells: { inkling: "SHARED", meta: "SHARED", hf: "SHARED" } },
  { component: "AdamWBF16 + Deferred Clip", cells: { inkling: "SHARED", meta: "SHARED", hf: "SHARED" } },
  { component: "Tokenizer backend parity gate", cells: { hf: "UNIQUE", mistral: "UNIQUE", gemma: "UNIQUE", "gpt-oss": "UNIQUE", nemotron: "UNIQUE" } },
  { component: "Equal-byte SentencePiece slices", cells: { gemma: "UNIQUE" } },
  { component: "C byte-level BPE + huge-page merge cache", cells: { hf: "SHARED", mistral: "SHARED", "gpt-oss": "SHARED", nemotron: "SHARED" } },
  { component: "Parquet page streaming & pre-decode", cells: { hf: "SHARED", mistral: "SHARED", gemma: "SHARED", "gpt-oss": "SHARED", nemotron: "SHARED" } },
  { component: "C best-fit-decreasing packer", cells: { hf: "SHARED", mistral: "SHARED", gemma: "SHARED", "gpt-oss": "SHARED", nemotron: "SHARED" } },
  { component: "Zero-copy Arrow staging", cells: { hf: "SHARED", mistral: "SHARED", gemma: "SHARED", "gpt-oss": "SHARED", nemotron: "SHARED" } },
];

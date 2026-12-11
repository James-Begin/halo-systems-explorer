import { BASE_COMMIT } from "./codeFiles";
import type { ArchitectureNode, AttributionRow, Badge, PipelineStage, TrackData } from "./types";

export const TEAM_LEAD = "@James-Begin";
export const CONTAINER = "public.ecr.aws/whitecircle/halo:hopper-1.3.0";

export const PACKAGE_VERSIONS: [string, string][] = [
  ["Python", "3.12.3"],
  ["PyTorch", "2.11.0+cu130"],
  ["Triton", "3.6.0"],
  ["FlashAttention-3", "Hopper image build"],
  ["Liger Kernel", "0.8.4"],
  ["PEFT", "0.22.0"],
  ["Transformers", "5.24.1"],
  ["Accelerate", "1.11.0"],
  ["TRL", "1.14.2"],
  ["Datasets", "5.0.1"],
  ["Tokenizers", "0.23.1"],
  ["PyArrow", "24.0.0"],
];

export const PLATFORMS: { platform: string; use: string; scope: string }[] = [
  {
    platform: "Modal",
    use: "Sandboxes + Volume v2 (Hopper 1.3.0 image)",
    scope:
      "H200 development runs, Philox4x-7r Triton microbenchmarks, exact-mask fp32 parity tests, earlier 3-repeat H200 compare.py runs, and 16-CPU bakes (~15.5 GPU-hours / ~$70 Modal credits across tracks).",
  },
  {
    platform: "Lovable",
    use: "Interactive technical writeup & Halo X-Ray explorer",
    scope:
      "Built and hosts this seven-track interactive architecture visualizer, real-source diff explorer, and benchmark dashboard (GitHub-synced; presentation only, no measurements).",
  },
  {
    platform: "Google Cloud",
    use: "Spot a3-highgpu-1g (1x H100 80GB HBM3); n2-standard-16",
    scope:
      "All submitted 3-repeat GPU compare.py runs in judge-style containers (read-only root/cache, --network none), GPU kernel tests, torch.profiler & py-spy traces, and full pytest -m cpu suites.",
  },
  {
    platform: "AWS",
    use: "c7a.8xlarge (16 pinned AMD EPYC 9R14 CPUs) & c7i.8xlarge",
    scope:
      "All submitted 3-repeat 16-CPU data-processing and tokenization benchmarks (AMD EPYC 9R14 primary; cross-checked on Intel Xeon Platinum 8488C).",
  },
  {
    platform: "HuggingFace",
    use: "HuggingFace Jobs (H200 & cpu-upgrade)",
    scope:
      "Earlier H200 development sweeps, ruff lint checks, and multi-rank Gloo pytest -m cpu verification runs.",
  },
];

type NodeOpts = Partial<Omit<ArchitectureNode, "id" | "name" | "shape" | "badge" | "files">>;

const KIT_PARITY =
  "compare.py kit: 3 interleaved repeats per side pass finite_loss, batch_digests, order, data, step1_loss, loss_band, and loss_mean (7/7 PASS).";
const CPU_PARITY =
  "compare.py CPU kit: 3 cold interleaved repeats pass inputs, batch_digests, cold_launches, and whole_launch with bit-identical output SHA-256 digests.";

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
  // Inkling
  inklingKernels: "halo/kernels/fused_inkling2.py",
  inklingFa2: "halo/kernels/inkling2_flash_attn.py",
  inklingFamily: "halo/models/families/inkling2.py",
  inklingRelFlex: "halo/models/attention/inkling2_relative_flex.py",
  inklingEp: "halo/distributed/expert_parallel/families/inkling2.py",
  routeSort: "halo/kernels/moe_route_sort.py",
  moePermute: "halo/kernels/moe_permute.py",

  // Muse Glimmer
  museKernels: "halo/kernels/fused_muse_glimmer.py",
  museFamily: "halo/models/families/muse_glimmer.py",
  headT: "halo/models/head_transform.py",

  // Qwen3 / Shared GPU
  qwen3Family: "halo/models/families/qwen3.py",
  qkNormRope: "halo/kernels/qk_norm_rope.py",
  fa3Launch: "halo/models/attention/fa3_launch.py",
  backendSetup: "halo/models/attention/backend_setup.py",
  lora: "halo/kernels/fused_lora.py",
  glu: "halo/kernels/fused_glu.py",
  tritonLaunch: "halo/kernels/triton_launch.py",
  ce: "halo/model_loading/liger/cross_entropy.py",
  sft: "halo/trainers/sft.py",
  adamw: "halo/optimizers/adamw_bf16.py",
  clip: "halo/trainers/parallelism/grad_clipping.py",
  moduleWalks: "halo/trainers/loop/module_walks.py",
  distTrainer: "halo/trainers/distributed_trainer.py",
  packCollator: "halo/data/collators/packing.py",

  // CPU Data & Tokenization
  parquetPages: "halo/data/sources/parquet_pages.py",
  parquetText: "halo/data/preprocessed/parquet_text.py",
  tokFile: "halo/model_loading/tokenizer_file.py",
  tokBackend: "halo/model_loading/tokenizer_backend.py",
  launchLib: "halo/kernels/launch_library.py",
  bpeC: "halo/model_loading/csrc/byte_level_bpe.c",
  bpePy: "halo/model_loading/byte_level_bpe.py",
  unicodeGen: "halo/model_loading/csrc/generate_unicode_classes.py",
  packC: "halo/data/pipeline/csrc/document_packing.c",
  packPy: "halo/data/pipeline/document_packing.py",
  coordMap: "halo/data/pipeline/coordinated_map.py",
};

/* ---------------------------------------------------------------- shared stages */

const upstreamDataStage: PipelineStage = {
  id: "data",
  index: 1,
  title: "Data & Tokenization Pipeline",
  subtitle: "upstream of this track",
  compact: true,
  nodes: [
    n("data-upstream", "Packed UltraChat Rows", "pinned canonical dataset, <= 65,536 batch tokens", "STOCK", [F.packCollator], {
      focusPattern: "class DataCollatorWithPacking",
      what: "Uses Halo's stock data preparation and packing collator unchanged on this GPU branch. All CPU data-processing and C tokenizer changes live on opt-hf and the dedicated CPU tracks.",
    }),
  ],
};

function dataStage(mode: "bpe" | "sentencepiece", badge: Badge, tokenizerLabel: string): PipelineStage {
  const sp = mode === "sentencepiece";
  return {
    id: "data",
    index: 1,
    title: "Data & Tokenization Pipeline",
    subtitle: "16 pinned CPUs, cold start",
    nodes: [
      n("parquet", "Parquet Page Streaming & Parallel Pre-Decode", "mmap page windows -> 16 worker threads", badge, [F.parquetPages, F.parquetText], {
        tag: "overlaps tokenizer load",
        focusPattern: "def _column_windows",
        before: ["Whole Parquet table loaded into Arrow/datasets", "Single-threaded row-group decode before map"],
        after: ["Compact Parquet page headers parsed over mmap", "Up to 16 page windows decoded in parallel while tokenizer compiles/loads"],
        what: "Parses Parquet page boundaries directly via halo/data/sources/parquet_pages.py and prefetches up to 16 independent page windows concurrently in halo/data/preprocessed/parquet_text.py.",
        why: "Eliminates full-table load latency and Python per-row object materialization, hiding Parquet decompression behind background C tokenizer setup.",
        parity: [CPU_PARITY, "Input row SHA-256 and row ordering match base 71fadc48 exactly."],
        fallbacks: ["Multi-file datasets, test splits, or unsupported Parquet encodings fall back to stock datasets.load_dataset."],
      }),
      n("parity-gate", "Background C Compile & Parity Gate", "LaunchLibrary + child HF token-ID probe", badge, [F.tokBackend, F.tokFile, F.launchLib], {
        tag: "0 / 1,112,064 Unicode diffs",
        focusPattern: "def _verify_backend_equivalence",
        before: ["Full tokenizer.json parsed synchronously through Rust/Python wrappers"],
        after: [
          "LaunchLibrary compiles C encoder in background child with dynamic unicode_classes.h",
          "Second child verifies token IDs against HF Tokenizers on trimmed merge table before publish",
        ],
        what: "Generates unicode_classes.h from the installed tokenizers package, compiles the C encoder asynchronously at import, and runs equivalence probes against Hugging Face Tokenizers before admitting any fast path.",
        why: "Makes native C tokenization safe under cold-start runs with zero prebuilt binaries and guarantees exact ID parity before a single document is encoded.",
        parity: [CPU_PARITY, "Audited: 0 token-ID mismatches across all 1,112,064 non-surrogate Unicode code points and 108/108 hidden edge cases."],
        fallbacks: ["Missing C compiler, unsupported pre-tokenizer/normalizer, or any probe mismatch falls back to Gigatoken or stock HF Tokenizers."],
      }),
      n(
        "tokenize",
        sp ? "C SentencePiece-BPE Encoder (encode_spm)" : `C Byte-Level BPE Encoder (${tokenizerLabel})`,
        sp ? "SentencePiece BPE + byte fallback, huge-page cache" : "16 threads, huge-page merge & piece caches",
        badge,
        [F.bpeC, F.bpePy, F.unicodeGen],
        {
          tag: sp ? "8.57x tok (50.36x e2e)" : "13-16x tok (63-67x e2e)",
          focusPattern: sp ? "static void encode_spm" : "static inline void encode_piece",
          before: ["Per-row Python/HF datasets.map tokenization overhead"],
          after: [
            sp
              ? "C SentencePiece-style BPE (SPLIT_NONE, encode_spm) with byte fallback"
              : "C byte-level BPE pre-tokenizer + merge loop in byte_level_bpe.c",
            "Merge and piece caches mapped on huge pages (madvise) to cut TLB misses",
          ],
          what: sp
            ? "Loads Gemma 4's tokenizer.json (SentencePiece-style BPE with byte fallback) directly into Halo's C encoder (encode_spm), processing Arrow string buffers in parallel across 16 threads."
            : `Loads ${tokenizerLabel} tokenizer.json directly into Halo's multi-threaded C byte-level BPE encoder with dynamically generated Unicode class tables and huge-page piece/merge caches.`,
          why: "Replaces Python/Rust FFI transitions and per-row list allocations with a single contiguous C pass over Arrow UTF-8 buffers, eliminating TLB thrashing on large vocabularies.",
          parity: [CPU_PARITY, "Bit-identical token IDs on every document against stock HF Tokenizers."],
          fallbacks: ["Uncovered tokenizer specs fall back automatically to Gigatoken or Hugging Face Tokenizers."],
        },
      ),
      n("packer", "C Best-Fit-Decreasing Packer", "O(N) counting sort + 64-bit bitmask FIFO queues", badge, [F.packC, F.packPy], {
        tag: "93-line C pass",
        focusPattern: "int64_t bfd_pack",
        before: ["Python/TRL BFD packing over Python lists of token arrays"],
        after: ["Single C pass: stable counting sort + uint64 bitmask over open bin rooms", "Exact FIFO tie-breaking into contiguous int32 output"],
        what: "Reimplements TRL's exact best-fit-decreasing packing in 93 lines of C (bfd_pack): stable counting sort by descending document length and 64-bit bitmask scan over open-room FIFO queues.",
        why: "Eliminates Python heap/list overhead during packing while preserving the exact document order, tie-breaking, and EOS placement of base Halo.",
        parity: [CPU_PARITY, "Packed batch_digests_sha256 match base 71fadc48 bit for bit."],
        fallbacks: ["Invalid inputs or missing native library fall back transparently to _bfd_layout in Python."],
      }),
      n("arrow", "Streaming Zero-Copy Arrow Staging", "packed int32 buffers -> final Arrow shards", badge, [F.parquetText, F.coordMap], {
        tag: "no datasets.map round-trip",
        focusPattern: "def tokenize_text_dataset",
        before: ["Tokenized rows serialized to temp Arrow, remapped, repacked, and rewritten"],
        after: ["Packed Arrow batches streamed directly in source order to the final output artifact"],
        what: "Bypasses datasets.map temp cache files and Python list conversions by writing packed C buffers directly into Arrow ListArrays and final dataset shards.",
        why: "Cuts disk write amplification and Arrow/Python marshaling, bringing end-to-end 100k-row FineWeb bakes from ~30 s down to 0.44-0.67 s.",
        parity: [CPU_PARITY, "Final Arrow dataset schema, row counts, token counts, and digests match base."],
        fallbacks: ["Non-raw-text modes, chat templates, or multi-split datasets use the standard coordinated_map pipeline."],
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
    n("downstream", "Training Stack (Untouched)", "not measured by 16-CPU data-processing rows", "STOCK", [], {
      what: "The data-processing and tokenization reference rows stop once the prepared Arrow artifact is written and digested. The GPU training loop, decoder, and optimizer are untouched on this CPU branch.",
    }),
  ],
};

function stepLoopStage(opts: { moduleWalksBadge: Badge; includeCachedLaunch: boolean; cachedLaunchBadge?: Badge; walkGain: string; launchGain?: string }): PipelineStage {
  const nodes: ArchitectureNode[] = [
    n("module-walks", "Flat Module Walks", "module_walks.py: train(), zero_grad(), _clip_grad_norm()", opts.moduleWalksBadge, [F.moduleWalks, F.distTrainer], {
      tag: opts.walkGain,
      focusPattern: "def install_module_walks",
      before: [
        "model.train() recurses every submodule before every step",
        "model.zero_grad() and _clip_grad_norm walk generators across 1,000+ modules",
      ],
      after: [
        "First training_step flattens modules & parameters into tuples once",
        "train() returns immediately when all modules match mode; zero_grad & clip scan flat tuples",
      ],
      what: "Installs idempotent flat-tuple shadows on model.train and model.zero_grad and overrides DistributedTrainerMixin._clip_grad_norm to pass walks.trainable_parameters().",
      why: "MoE and deep models hold thousands of nn.Modules; eliminating three recursive generator walks per step removes milliseconds of CPU bubble on host-bound short sequences.",
      parity: [KIT_PARITY, "CPU tests verify eval() mode transitions, set_to_none=False fallback, frozen-param grad clearing, and live requires_grad filtering."],
      fallbacks: ["Any mode mismatch calls upstream train(mode); set_to_none=False calls upstream zero_grad; mixed-mesh grads call super()._clip_grad_norm."],
    }),
  ];
  if (opts.includeCachedLaunch) {
    nodes.push(
      n("cached-launch", "@cached_launch Triton Dispatcher", "skips JITFunction.run binder: 11.4 us -> 8.9 us", opts.cachedLaunchBadge ?? "SHARED", [F.tritonLaunch], {
        tag: opts.launchGain ?? "+3.5-5.3% at bs=1",
        focusPattern: "class CachedLaunchKernel",
        before: ["Every Triton launch binds, specializes, hashes args & builds hook metadata (~11.4 us host)"],
        after: ["First launch per specialization key compiles via Triton; subsequent calls invoke compiled kernel.run directly (~8.9 us)"],
        what: "Wraps non-autotuned @triton.jit kernels with @cached_launch, keying on constexpr values, launch options, tensor dtype + 16-byte alignment, and int width/divisibility classes.",
        why: "Host-bound 1x H100 LoRA steps execute up to ~3,700 small Triton launches per step; cutting ~2.5 us of Python dispatch per launch yields 3.5-5.3% end-to-end step-time gain at zero VRAM cost.",
        parity: [KIT_PARITY, "test_triton_launch.py checks every specialization class, misaligned views, launch hooks, fallbacks, and cleared Triton caches bit-for-bit against Triton."],
        fallbacks: ["torch.compile tracing, pre_run_hooks, add_stages_inspection_hook, autotuned kernels, and unreadable arg types (e.g. tensor descriptors) take Triton's normal path."],
      }),
    );
  }
  return {
    id: "loop",
    index: 2,
    title: "Step Loop & Kernel Dispatch",
    subtitle: "host-overhead elimination",
    nodes,
  };
}

const makeCeNode = (badge: Badge) =>
  n("ce", "Chunked Fused Linear Cross-Entropy", "supervised tokens only, <= 1 GiB logit chunks", badge, [F.ce, F.sft], {
    tag: "no [B,S,V] logits",
    focusPattern: "class _ChunkedFusedHeadCE",
    before: ["Full [batch, seq, vocab] logits materialized (~6-10 GiB at 8k-16k), model unwrapped every step"],
    after: ["Liger in-place Triton CE over <= 1 GiB chunks of supervised tokens only", "Model wrapper unwrapped once per wrapper instance in sft.py"],
    what: "Scores shifted supervised hidden states against lm_head.weight in chunks capped at 512M bf16 elements (1 GiB), reading lm_head once per chunk without materializing full logits.",
    why: "Removes the largest single activation spike at long sequence lengths (enabling 8k/16k fits on 80 GiB H100) while keeping cuBLAS GEMMs large and skipping masked prompt tokens.",
    parity: [KIT_PARITY, "Step-1 loss and 25-100 step loss curves match base within kit tolerance."],
    fallbacks: ["Unsupported head transforms, custom loss kwargs, or prediction_loss_only fall back to stock model forward."],
  });

const makeAdamNode = (badge: Badge, updatesText: string) =>
  n("adamw", "AdamWBF16 (sm_90) + Deferred Grad Clip", `multi-tensor Hopper kernel, ${updatesText}`, badge, [F.adamw, F.clip], {
    tag: "1 pass over grads",
    focusPattern: "def defer_grad_scale",
    before: ["Separate _foreach_mul_ pass scales every gradient tensor, then per-tensor optimizer launches"],
    after: ["Clip coefficient passed to AdamWBF16.defer_grad_scale and folded into sm_90 multi-tensor step"],
    what: "Enables AdamWBF16's multi-tensor fused launch on Hopper sm_90 and folds the global L2 clip scale directly into the optimizer kernel instead of launching a separate gradient scaling pass.",
    why: "Halves memory traffic over gradient buffers and collapses hundreds of optimizer kernel launches into one multi-tensor launch.",
    parity: [KIT_PARITY, `Exact optimizer update record: ${updatesText} matched to first base repeat.`],
    fallbacks: ["Non-AdamWBF16 optimizers or mismatched clipped parameter sets fall back immediately to standard in-place _foreach_mul_ scaling."],
  });

/* ---------------------------------------------------------------- per-model decoder stages */

const inklingDecoder: PipelineStage = {
  id: "decoder",
  index: 3,
  title: "Model Decoder Block",
  subtitle: "24 layers, layers 6-17 looped 3x = 48 calls/fwd",
  nodes: [
    n("embed", "Token Embedding", "ids -> hidden (frozen bf16)", "STOCK", [], {
      what: "Untouched. Embeddings and all 128 routed experts remain frozen in bf16; LoRA r16 (alpha=32, 240 tensors) adapts attention projections only.",
    }),
    n("block-residual", "Block Attention Residual", "48 fwd + 48 recompute + 48 bwd calls/step", "UNIQUE", [F.inklingKernels, F.inklingFamily], {
      tag: "-1,400 launches/step",
      residual: "start",
      focusPattern: "def _attn_res_bwd_dx_kernel",
      before: ["torch.cat([block_states, partial]).float() allocates full fp32 stack", "Separate backward launches compute per-block attention residual coefficients"],
      after: ["Fused Triton stats + mix forward kernels with zero fp32 cat", "Backward derives per-block coefficients inside _attn_res_bwd_dx_kernel"],
      what: "Replaces eager fp32 torch.cat + RMSNorm + softmax mixing across stacked block states with fused Triton kernels and folds backward coefficient derivation directly into the dx kernel.",
      why: "Eliminates ~1,400 small kernel launches per step at 1k x1 and multi-GiB fp32 temporary copies across 48 looped layer calls.",
      parity: [KIT_PARITY, "test_inkling2_kernels.py verifies forward and backward against upstream reference."],
      fallbacks: ["Non-CUDA tensors or hidden widths above _MAX_RES_H (8192) fall back to upstream eager residual."],
    }),
    n("short-conv", "Static & Dynamic Short Conv", "causal 1-D short conv beside attention", "UNIQUE", [F.inklingKernels, F.inklingFamily], {
      tag: "fused fwd + bwd",
      residual: "mid",
      focusPattern: "def fused_short_conv",
      before: ["Eager PyTorch pad/conv/slice launches on every looped layer call"],
      after: ["Dedicated Triton _short_conv and _dyn_short_conv kernels wrapped with @cached_launch"],
      what: "Fuses Inkling-2's static and input-dependent dynamic short 1-D convolutions (forward and backward) into single-pass Triton kernels.",
      why: "Removes redundant padding/slicing allocations and cuts host launch count across all 48 decoder calls.",
      parity: [KIT_PARITY, "Output and input/weight gradients verified against upstream conv implementation."],
      fallbacks: ["Dynamic short conv falls back to eager above head_dim 256 or on CPU."],
    }),
    n("lora", "Frozen-Base LoRA Projections (r16)", "q_proj, k_proj, v_proj, rel_pos_bias, o_proj", "SHARED", [F.lora], {
      tag: "addmm_ + folded alpha",
      residual: "mid",
      focusPattern: "class _FusedFrozenBaseLoRA",
      before: ["PEFT runs base linear, lora_A, lora_B, scaling mul, and residual add as separate ops"],
      after: ["cuBLAS addmm_(h, B.T, beta=1, alpha=scaling) fuses output add", "Backward folds LoRA scale into GEMM epilogue alpha (-2 launches/proj)"],
      what: "Replaces PEFT's multi-op linear adapter forward/backward with cuBLAS addmm_ epilogues and folds the LoRA scaling factor (alpha/r = 2.0) directly into backward GEMM alpha.",
      why: "Eliminates full-width lora_B temporaries and two elementwise scaling launches per adapted projection across 5 projections x 48 calls; at scale 2.0 gradients are bit-identical.",
      parity: [KIT_PARITY, "Bit-identical gradients at scale=2.0; 240/240 LoRA parameter updates match base."],
      fallbacks: ["Active dropout, DoRA, multiple adapters, merged layers, or non-nn.Linear bases fall back to PEFT's original forward."],
    }),
    n("fa2", "Triton FlashAttention-2 (Sinks + Rel-Bias)", "all batch rows in 1 launch, no atomic d_bias", "UNIQUE", [F.inklingFa2, F.inklingRelFlex], {
      tag: "3.17x at 1k x6",
      residual: "mid",
      focusPattern: "def _fwd_kernel",
      before: ["Compiled FlexAttention with relative-position score_mod", "Per-row overhead and high memory footprint OOMs at 8k and 16k"],
      after: [
        "Custom Triton FA2 kernel runs all batch rows in one launch, tuned for H100",
        "Folds softmax sinks into online normalizer, skips bias loads past rel_extent, atomic-free d_position_bias",
      ],
      what: "Replaces FlexAttention on single-document causal rows with a Hopper-tuned Triton FlashAttention-2 kernel natively supporting Inkling-2's attention sinks and bounded relative position bias.",
      why: "Avoids FlexAttention overhead and atomic contention in d_position_bias while cutting peak activation VRAM (75.5 -> 59.0 GiB at 1k x6 and unlocking 8k/16k).",
      parity: [KIT_PARITY, "Forward and dq/dk/dv/d_sinks/d_position_bias verified against FlexAttention reference."],
      fallbacks: ["Padded batches, packed multi-document rows (non-consecutive position_ids), query.shape[2] != key.shape[2], fp32, head_dim > 128, or KV-cache decode fall back to FlexAttention/eager."],
    }),
    n("message-gate", "Message Residual + Dual-RMSNorm Gate", "dual norm + tanh mix + sigmoid output gate", "UNIQUE", [F.inklingKernels, F.inklingFamily], {
      tag: "fused glue kernels",
      residual: "end",
      focusPattern: "def fused_dual_rms_norm_cat",
      before: ["Two separate RMSNorms, concat, tanh mix, sigmoid gate, and native norms as eager ops"],
      after: ["fused_dual_rms_norm_cat, fused_tanh_mix, fused_gated_sigmoid_mul, and F.rms_norm in Triton"],
      what: "Fuses Inkling-2's message-passing dual-RMSNorm gate, tanh state mixing, sigmoid-gated output projection, and L2 clip into dedicated Triton kernels.",
      why: "Eliminates intermediate activation buffers and hundreds of small elementwise launches per step.",
      parity: [KIT_PARITY, "Matched against upstream message gate and output projection modules in GPU kernel tests."],
      fallbacks: ["CPU inputs or unsupported shapes take the upstream PyTorch path."],
    }),
    n("moe", "128-Expert MoE + Softcapped SwiGLU", "frozen experts, gate_cap=4, up_cap=25", "UNIQUE", [F.glu, F.inklingEp, F.routeSort, F.moePermute], {
      tag: "fixes 8k/16k OOM",
      focusPattern: "_SOFTCAPPED_SILU",
      before: ["Eager fp32 Inkling2SoftcappedSwiGLU with chunk(2) forward & torch.cat backward (144x/step)", "5-6 huge fp32 intermediates cause OOM from ~12.8k tokens"],
      after: ["GluCombine.softcapped_silu (_SOFTCAPPED_SILU = 3) in fused_glu.py reads packed gate_up in place", "Zero fp32 intermediates, @cached_launch on permute/route_sort/GLU"],
      what: "Adds _SOFTCAPPED_SILU mode to halo/kernels/fused_glu.py and binds it in EPInkling2MoELayer._adopt_expert_compute, fusing fp32 tanh softcaps and analytical derivatives over packed [N, 2I] buffers.",
      why: "Removes 144 chunk/cat copies and multi-hundred-MB fp32 temporary buffers per step, cutting peak VRAM by 16.5 GiB at max batch and enabling 8k/16k sequences on 80 GiB H100.",
      parity: [KIT_PARITY, "Behavioral probe verifies softcapped_silu matches upstream act_fn numerically before enabling."],
      fallbacks: ["Mismatched upstream activation probe or CPU execution falls back to softcapped_silu_mul_eager."],
    }),
  ],
};

const metaDecoder: PipelineStage = {
  id: "decoder",
  index: 3,
  title: "Model Decoder Block",
  subtitle: "52 layers, 3:1 Sliding-2048 RoPE / Full NoPE (hidden=6656, inter=19968)",
  nodes: [
    n("embed", "Token Embedding + Weightless Norm", "ids -> 6656 (frozen bf16)", "STOCK", [], {
      what: "Untouched. Vision tower and text backbone stay frozen in bf16; LoRA r64 (alpha=128, 728 tensors) adapts q/k/v/o/gate/up/down across 52 text layers.",
    }),
    n("rmsnorm", "Centered (1 + w) RMSNorm & Native F.rms_norm", "pre-attn & pre-MLP norms across 52 layers", "UNIQUE", [F.museKernels, F.museFamily], {
      tag: "DTensor-safe",
      residual: "start",
      focusPattern: "def _centered_rms_norm_fwd_kernel",
      before: ["Eager PyTorch fp32 cast, variance, rsqrt, and (1 + w) multiply"],
      after: ["Single-pass Triton _centered_rms_norm kernels (@cached_launch) + native F.rms_norm"],
      what: "Replaces Muse-Glimmer's Gemma-2-style centered (1 + w) RMSNorm with fused Triton forward/backward kernels and routes standard norms to torch.nn.functional.rms_norm.",
      why: "Eliminates eager fp32 intermediate tensors across 208 norm invocations per forward pass.",
      parity: [KIT_PARITY, "test_muse_glimmer_kernels.py checks outputs, dx, and dw against eager fp64 reference."],
      fallbacks: ["DTensor weights/inputs (TP/FSDP), CPU tensors, or widths > 16384 fall back cleanly to _centered_rms_norm_eager."],
    }),
    n("lora", "Frozen-Base LoRA + Coalesced Philox4x-7r Dropout", "r64 on q, k, v, o, gate, up, down (728 params)", "UNIQUE", [F.lora], {
      tag: "seed-only >= 16M",
      residual: "mid",
      focusPattern: "def _philox4x_drop_kernel",
      before: ["PEFT saves full [N, H] x_drop and dropout mask buffers for every LoRA projection"],
      after: [
        "Below 16M elems: ATen F.dropout + cuBLAS addmm_ (zero Triton launch overhead)",
        "At >= 16M elems: coalesced 4-lane Philox4x-7r saves only an 8-byte seed and recomputes mask in backward",
      ],
      what: "Combines cuBLAS addmm_ epilogue fusion and folded backward scaling with coalesced 4-lane Philox4x-7r counter-RNG dropout recomputation above launch-bound sizes.",
      why: "Saves GiB of activation memory on large batches/contexts without slowing down launch-bound 1k x1 steps.",
      parity: [KIT_PARITY, "Exact-mask fp32 parity tests within <= 2.24e-07; 728/728 optimizer updates match base."],
      fallbacks: ["Below 16M elements uses ATen F.dropout; DoRA, multi-adapter, or non-nn.Linear bases fall back to PEFT."],
    }),
    n("qknorm", "Fused Weightless QK-Norm + qk_scale(3.87) + RoPE/NoPE", "32 Q heads, 2 KV heads, head_dim=128", "UNIQUE", [F.qkNormRope, F.museFamily], {
      tag: "+8.9% at 1k x1 (w/ FA3)",
      residual: "mid",
      focusPattern: "def _qk_norm_rope_fwd_kernel",
      before: ["2 weightless QK norms + qk_scale multiply + Liger RoPE = 3-4 launches each way per layer"],
      after: ["1 Triton launch fwd + 1 bwd on contiguous [B, S, H, D] before transpose", "Skips RoPE on NoPE full-attention layers; keeps module.scaling intact"],
      what: "Extends halo/kernels/qk_norm_rope.py to accept weight=None, cos/sin=None (NoPE), and q_scale=3.87 so Muse-Glimmer's entire Q/K prep executes in one launch each way.",
      why: "Cuts 200+ kernel launches per step on a 52-layer model while preserving exact module.scaling for FlexAttention warm-up and staying as close to fp64 as stock norms + Liger RoPE.",
      parity: [KIT_PARITY, "test_muse_glimmer_kernels.py verifies RoPE and NoPE layers against upstream forward/backward and fp64."],
      fallbacks: ["CPU tensors fall back to upstream norm + apply_rotary_pos_emb."],
    }),
    n("fa3", "Direct FA3 CUDA Op Launch", "torch.ops.flash_attn_3.fwd / bwd", "SHARED", [F.fa3Launch, F.backendSetup], {
      tag: "skips ~0.4 ms/call host",
      residual: "mid",
      focusPattern: "class Fa3Attention",
      before: ["transformers -> flash_attn_interface -> torch.library wrappers (~0.4 ms Python/dispatch per call)"],
      after: ["Single autograd.Function calling torch.ops.flash_attn_3 directly", "Saves unit-strided launched inputs; yields to transformers when entry points are wrapped"],
      what: "Registers a direct FlashAttention-3 autograd function on ALL_ATTENTION_FUNCTIONS that bypasses flash_attn_interface's Python/torch.library layers while keeping identical layouts and num_splits=1.",
      why: "Across 52 layers, cutting ~0.4 ms of host overhead per FA3 call significantly accelerates short-context host-bound steps.",
      parity: [KIT_PARITY, "test_fa3_launch.py verifies dense, varlen, sliding-window, and strided inputs bit-equal under deterministic backward."],
      fallbacks: ["Masked calls, softcap, sinks, paged KV-cache, torch.compile, non-bf16/fp16, or wrapped flash_attn_interface entry points fall back to transformers' interface."],
    }),
    n("gate", "Fused Sigmoid Output Gate", "sigmoid(gate_proj(x)) * attn_out", "UNIQUE", [F.museKernels, F.museFamily], {
      tag: "1 launch vs 2",
      residual: "mid",
      focusPattern: "def _sigmoid_mul_fwd_kernel",
      before: ["Separate sigmoid and elementwise multiply launches + extra saved activation"],
      after: ["Fused Triton _sigmoid_mul_fwd / _bwd wrapped with @cached_launch"],
      what: "Fuses Muse-Glimmer's attention output gating sigmoid(gate) * attn_output into one Triton launch forward and backward.",
      why: "Halves memory bandwidth and launch overhead on the attention output path across 52 layers.",
      parity: [KIT_PARITY, "Verified in test_muse_glimmer_kernels.py."],
      fallbacks: ["CPU or mismatched dtypes fall back to x * torch.sigmoid(gate)."],
    }),
    n("norm-add", "Fused Centered RMSNorm + Residual Add", "residual + centered_rms_norm(x)", "UNIQUE", [F.museKernels, F.museFamily], {
      tag: "post-attn & post-MLP",
      residual: "end",
      focusPattern: "def centered_rms_norm_residual_add",
      before: ["Post-attention and post-MLP sandwich norms write full [B,S,6656] buffer, then separate residual add"],
      after: ["Single Triton kernel adds residual inside the store pass (104 calls/fwd)"],
      what: "Fuses the centered (1 + w) post-norm and residual addition at both the end of attention and the end of the MLP block.",
      why: "Eliminates 104 full-hidden-size global memory round-trips per forward pass.",
      parity: [KIT_PARITY, "Matches eager residual + centered_rms_norm within bf16 rounding."],
      fallbacks: ["DTensor or CPU inputs fall back to eager residual + _centered_rms_norm_eager."],
    }),
    n("glu", "1-Pass Recompute-GLU + Philox4x-7r LoRA down_proj", "inter=19968, BLOCK=1024, 2,929 GB/s on H200", "UNIQUE", [F.glu, F.lora], {
      tag: "3.455 -> 1.726 GiB/layer",
      focusPattern: "def _glu_bwd_fused_lora_drop_kernel",
      before: ["Saves act, act_drop, and dropout mask ([N, 19968] each) = 3.455 GiB/layer"],
      after: ["Saves only gate and up; backward fuses dropout-masked grad add + GLU bwd + in-place dropped act recompute in 1 Triton pass"],
      what: "Fuses SiLU*up backward, Philox4x-7r LoRA dropout gradient masking, and in-place recomputation of the dropped activation into one coalesced 4-lane Triton kernel (_glu_bwd_fused_lora_drop_kernel).",
      why: "Cuts saved MLP activation VRAM in half (3.455 -> 1.726 GiB/layer), dropping peak H100 VRAM from 78.0 -> 64.0 GiB at 1k x6 / 2k x3 and unlocking 8k and 16k sequences.",
      parity: [KIT_PARITY, "Exact-mask fp32 parity <= 2.24e-07; 728/728 optimizer updates matched."],
      fallbacks: ["Active dropout below 32M elements falls back to ATen dropout + standard down_proj; hooks or non-CUDA tensors fall back to eager."],
    }),
  ],
};

const hfDecoder: PipelineStage = {
  id: "decoder",
  index: 3,
  title: "Model Decoder Block",
  subtitle: "36 dense layers, full fine-tune (no gradient checkpointing, w=2560)",
  nodes: [
    n("embed", "Token Embedding", "ids -> 2560 (full fine-tune)", "STOCK", [], {
      what: "Untouched. All 398 Qwen3-4B parameters train in full fine-tuning without gradient checkpointing.",
    }),
    n("rmsnorm", "Native F.rms_norm (w = 2560)", "2 hidden-width norms/layer = 72 calls/fwd", "UNIQUE", [F.qwen3Family], {
      tag: "122 -> 111 ms at 1k x1",
      residual: "start",
      focusPattern: "def _rms_norm_forward",
      before: ["Liger Triton RMSNorm wrapper carries ~3x higher host dispatch time at width 2,560"],
      after: ["Calls torch.nn.functional.rms_norm directly when CUDA, plain weight, no hooks"],
      what: "Routes Qwen3's two hidden-width RMSNorms per layer to PyTorch's native C++ F.rms_norm when the module is a llama-mode Qwen3/Liger RMSNorm on CUDA with matching dtype and no hooks.",
      why: "Runs at the same GPU speed as Liger at width 2,560 for ~1/3 the host time (cutting 1k x1 step time from 122 to 111 ms) and multiplies weight before rounding (closer to fp64).",
      parity: [KIT_PARITY, "Step-1 loss and 100-step loss_mean match base; 398/398 parameter updates matched."],
      fallbacks: ["DTensor/sharded weights, hooked modules, mismatched dtypes, or non-CUDA tensors keep the stock RMSNorm module."],
    }),
    n("qknorm", "Fused 128-Wide QK-Norm + RoPE", "head_dim=128, llama-mode rounding", "UNIQUE", [F.qkNormRope, F.qwen3Family], {
      tag: "111 -> 95 ms at 1k x1",
      residual: "mid",
      focusPattern: "def _qk_norm_rope_fwd_kernel",
      before: ["Liger launches q_norm, k_norm, and RoPE separately (3 fwd + 3 bwd launches/layer)"],
      after: ["Single Triton launch fwd + single launch bwd over both Q and K heads"],
      what: "Fuses Qwen3's per-head q_norm, k_norm, and half-split rotary embedding into one Triton launch each way, preserving Liger's exact llama-mode rounding points.",
      why: "Eliminates 4 kernel launches per layer (144 launches/step across 36 layers), cutting 1k x1 step time from 111 to 95 ms.",
      parity: [KIT_PARITY, "GPU test holds outputs and gradients to Liger; step-1 loss at 1k x1 matches base to 3 decimals (2.1129 vs 2.1134)."],
      fallbacks: ["KV-cache decode, non-Liger RoPE, sharded/hooked head norms, or CPU tensors run the stock Qwen3 attention forward."],
    }),
    n("fa3", "Direct FA3 CUDA Op Launch", "torch.ops.flash_attn_3.fwd / bwd", "UNIQUE", [F.fa3Launch, F.backendSetup], {
      tag: "136 -> 123 ms at 1k x1",
      residual: "end",
      focusPattern: "class Fa3Attention",
      before: ["transformers -> flash_attn_interface -> torch.library Python wrappers"],
      after: ["Direct single-autograd call to torch.ops.flash_attn_3.fwd / bwd (credited on opt-hf)"],
      what: "Calls FA3's CUDA ops directly from one torch.autograd.Function, saving the unit-strided inputs it launched and yielding to transformers whenever entry points are wrapped.",
      why: "Alone drops Qwen3-4B 1k x1 step time from 136 to 123 ms by stripping host dispatch overhead on 36 attention layers.",
      parity: [KIT_PARITY, "test_fa3_launch.py holds outputs and dq/dk/dv bit-equal to transformers under deterministic backward (including strided inputs)."],
      fallbacks: ["Masks, softcap, sinks, paged KV-cache, torch.compile, non-bf16/fp16, or wrapped entry points route to transformers' FA3 interface."],
    }),
    n("glu", "Recompute-GLU Dense down_proj", "gate * up recomputed in-place during backward", "UNIQUE", [F.lora, F.glu, F.qwen3Family], {
      tag: "78.4 -> 62.7 GiB (16k fits)",
      focusPattern: "class _FusedGLUDownProjDense",
      before: ["Saves full [N, intermediate] SiLU(gate)*up activation across all 36 uncheckpointed layers"],
      after: ["Saves only gate and up; backward recomputes activated tensor in place over d_act"],
      what: "Runs Qwen3's MLP through fused_glu_down_proj (_FusedGLUDownProjDense), recomputing the GLU activation in place during the fused Triton backward before the d_weight GEMM.",
      why: "With gradient checkpointing off, eliminating 36 saved MLP activations cuts max-batch VRAM from 78.4 to 62.7 GiB and unlocks 16k x1 on 80 GiB H100.",
      parity: [KIT_PARITY, "All 7 points outside noise; 398/398 full-FT parameter updates match base."],
      fallbacks: ["Hooked down_proj, FSDP-wrapped linear, mismatched dtypes, or CPU inputs fall back to standard down_proj(glu(gate, up))."],
    }),
  ],
};

const headStage = (ceBadge: Badge, adamBadge: Badge, updatesText: string, extra: ArchitectureNode[] = []): PipelineStage => ({
  id: "head",
  index: 4,
  title: "Output Head & Optimizer",
  nodes: [...extra, makeCeNode(ceBadge), makeAdamNode(adamBadge, updatesText)],
});

const museHead = n("muse-head", "MuseHeadTransform (Stock)", "0.196x output_multiplier + 20*tanh(x/20) softcap", "STOCK", [F.headT], {
  focusPattern: "class MuseHeadTransform",
  what: "Untouched base Halo head transform for Muse-Glimmer-30B. Our chunked fused cross-entropy composes cleanly with MuseHeadTransform per chunk without materializing full [B, S, 202048] logits.",
});

/* ---------------------------------------------------------------- attribution */

const SHARED_GPU_CREDITED_HF: AttributionRow[] = [
  { component: "Flat module walks (module_walks.py)", badge: "SHARED", credit: "Credited once on opt-hf; reused across all 3 GPU tracks." },
  { component: "Chunked Fused Linear CE (cross_entropy.py, sft.py)", badge: "SHARED", credit: "Credited once on opt-hf; reused across all 3 GPU tracks." },
  { component: "AdamWBF16 sm_90 + Deferred Grad Clip", badge: "SHARED", credit: "Credited once on opt-hf; reused across all 3 GPU tracks." },
];

const SHARED_CPU_CORE: AttributionRow[] = [
  { component: "Streaming Parquet page reader & parallel pre-decode", badge: "SHARED", credit: "Shared CPU raw-text pipeline (credited once on opt-hf)." },
  { component: "C byte-level & SentencePiece BPE encoder + huge-page caches", badge: "SHARED", credit: "Shared C encoder across all covered tokenizers (credited once on opt-hf)." },
  { component: "C best-fit-decreasing document packer (document_packing.c)", badge: "SHARED", credit: "Shared 93-line C packer across all CPU rows (credited once on opt-hf)." },
  { component: "Background LaunchLibrary compile & child HF parity check", badge: "SHARED", credit: "Shared tokenizer verification pipeline (credited once on opt-hf)." },
];

const cpuAttribution = (model: string, tokKind: string): AttributionRow[] => [
  { component: `${model} (${tokKind}) verified bake & tokenization`, badge: "UNIQUE", credit: `Model-specific tokenizer probe, 16-CPU AMD c7a + Intel c7i validation, and exact batch-digest proof.` },
  ...SHARED_CPU_CORE,
  { component: "GPU step loop, decoder, output head, optimizer", badge: "STOCK", credit: "Untouched on this CPU-only branch." },
];

/* ---------------------------------------------------------------- reproduce */

const compareGpu = (row: string, measurePoint: string) => [
  `python scripts/benchmarks/reference/compare.py measure ${row} --point ${measurePoint}`,
  `python scripts/benchmarks/reference/compare.py run ${row} --base ${BASE_COMMIT}`,
];

const compareCpu = (row: string, envPrefix = "") => [
  `${envPrefix}python scripts/benchmarks/reference/compare.py measure ${row}`,
  `${envPrefix}python scripts/benchmarks/reference/compare.py run ${row} --base ${BASE_COMMIT} --repeats 3`,
];

const GPU_HW = "1x NVIDIA H100 80GB HBM3 (Google Cloud a3-highgpu-1g), single node";
const CPU_HW = "16 pinned AMD EPYC 9R14 CPUs (AWS c7a.8xlarge; also verified on Intel c7i.8xlarge), no GPU";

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
    tokenizerLabel: string;
    sentencepiece?: boolean;
    intelNote: string;
  },
): TrackData {
  return {
    ...t,
    kind: "cpu",
    setup: `16 pinned CPUs, ${t.tokenizerLabel}, data-processing & tokenization rows`,
    kpis: [
      { label: "Baseline", value: `${t.base} s`, sub: `data processing, ${t.baseRows} rows/s` },
      { label: "Head", value: `${t.head} s`, sub: `${t.rows} rows/s`, tone: "unique" },
      { label: "Data-Proc Speedup", value: `${t.dp}x`, sub: `tokenization ${t.tok}x (${t.tokTime})`, tone: "primary" },
      { label: "Cross-CPU Check", value: t.intelNote, sub: "Intel Xeon 8488C (c7i.8xlarge)" },
      { label: "Repeats / Mode", value: "3 cold", sub: "interleaved, deterministic" },
      { label: "Kit Checks", value: "4/4 PASS", sub: "bit-identical SHA-256 digests", tone: "unique" },
    ],
    stages: [dataStage(t.sentencepiece ? "sentencepiece" : "bpe", "SHARED", t.tokenizerLabel), downstreamStockStage],
    attribution: cpuAttribution(t.model, t.tokenizerLabel),
    reproduce: {
      rows: [`${t.rowPrefix}-data-processing-cpu16`, `${t.rowPrefix}-tokenization-cpu16`],
      commands: [
        ...compareCpu(`${t.rowPrefix}-data-processing-cpu16`, "HALO_RAW_TEXT_GIGATOKEN=1 "),
        ...compareCpu(`${t.rowPrefix}-tokenization-cpu16`, "HALO_RAW_TEXT_GIGATOKEN=1 "),
      ],
      hardware: CPU_HW,
      coldStart: "~1 min per measure launch (download + background C compile included); ~12 min full 3-repeat pair",
    },
    limits: [
      "Streaming packed bakes apply to packed raw text from a single local Parquet file with no test split.",
      "Measured at 16 pinned CPUs (AMD c7a.8xlarge and Intel c7i.8xlarge); GPU SFT step time is untouched on this branch.",
      ...(t.sentencepiece
        ? ["Gemma 4 SentencePiece-BPE with byte fallback achieves 8.57x tokenization / 50.36x end-to-end (slightly lower than byte-level BPE due to SentencePiece normalization and byte-fallback rules)."]
        : []),
    ],
    fallbacks: [
      "Child-process parity check: any token-ID mismatch on trimmed merge probes or missing C compiler falls back to Gigatoken or stock HF Tokenizers.",
      "Multi-file datasets, chat templates, or unsupported Parquet encodings fall back to stock datasets.map.",
    ],
  };
}

/* ---------------------------------------------------------------- tracks */

export const tracks: TrackData[] = [
  {
    id: "inkling",
    route: "/opt-inkling",
    tab: "Inkling",
    model: "thinkingmachines/Inkling-2-Mini",
    trackId: "opt-inkling",
    branch: "opt-inkling-gpu",
    kind: "gpu",
    pill: "2.45x",
    headline: "2.4460x (+144.60%)",
    summary:
      "Pure-kernel Inkling-2-Mini LoRA SFT optimization on 1x H100 (no selective GC): geometric mean rises from 2,059.5 to 5,037.6 tok/s/GPU (+144.60%), peak VRAM drops 75.5 -> 59.0 GiB, and 8k/16k contexts fit cleanly where base OOMs.",
    setup: "1x H100 80GB, SFT LoRA r16 (240 trainable params), EP1",
    kpis: [
      { label: "Baseline", value: "2,059.5", sub: "tok/s/GPU geomean (5 pts)" },
      { label: "Head", value: "5,037.6", sub: "tok/s/GPU geomean (5 pts)", tone: "unique" },
      { label: "Speedup", value: "2.4460x", sub: "+144.60% (up to 3.173x at 1k x6)", tone: "primary" },
      { label: "Peak VRAM / OOM Unlock", value: "75.5 -> 59.0 GiB", sub: "8k & 16k fit (base OOM)", tone: "removed" },
      { label: "Repeats / Seed", value: "3 / 42", sub: "interleaved, 25 steps" },
      { label: "Kit Checks", value: "7/7 PASS", sub: "240/240 updates matched", tone: "unique" },
    ],
    stages: [
      upstreamDataStage,
      stepLoopStage({
        moduleWalksBadge: "SHARED",
        includeCachedLaunch: true,
        cachedLaunchBadge: "UNIQUE",
        walkGain: "+3.2% at 1k x1",
        launchGain: "+3.5-5.2% (26 kernels)",
      }),
      inklingDecoder,
      headStage("SHARED", "SHARED", "240/240 updates"),
    ],
    attribution: [
      { component: "Triton FlashAttention-2 with sinks & atomic-free rel-bias (inkling2_flash_attn.py)", badge: "UNIQUE", credit: "Primary Inkling-2 kernel (~830 lines); this track only." },
      { component: "Fused Inkling-2 residuals, short convs, dual-RMSNorm gate & mix (fused_inkling2.py)", badge: "UNIQUE", credit: "Primary Inkling-2 kernels (~1,428 lines); this track only." },
      { component: "Softcapped SwiGLU packed MoE kernel (_SOFTCAPPED_SILU in fused_glu.py)", badge: "UNIQUE", credit: "Inkling-2 softcap mode & EP adoption hook; this track only." },
      { component: "@cached_launch Triton dispatcher (triton_launch.py)", badge: "UNIQUE", credit: "Credited on opt-inkling (wraps 26 kernels; reused on opt-meta)." },
      { component: "Frozen-base PEFT LoRA addmm_ epilogues (fused_lora.py)", badge: "SHARED", credit: "Credited once on opt-hf; reused here." },
      ...SHARED_GPU_CREDITED_HF,
      { component: "Data & tokenization pipeline", badge: "STOCK", credit: "Untouched here; credited on opt-hf." },
    ],
    reproduce: {
      rows: ["inkling2-mini-sft-lora-1gpu"],
      commands: compareGpu("inkling2-mini-sft-lora-1gpu", "4096x1"),
      hardware: GPU_HW,
      coldStart: "~5-6 min from empty HF cache (~1 min warm measure launch; step 1 finishes in ~35 s)",
    },
    limits: [
      "Measured on 1x H100 80GB; 8k and 16k fit on head only (base OOMs, so not counted in the 2.4460x geomean); 32k OOMs on both sides.",
      "Triton FA2 covers unpadded single-document causal rows with query.shape[2] == key.shape[2], bf16/fp16, and head_dim <= 128.",
      "Selective gradient checkpointing (HALO_SELECTIVE_GC=1) is opt-in and was OFF for every submitted measurement.",
    ],
    fallbacks: [
      "Padded batches, packed multi-document rows (non-consecutive position_ids), fp32, head_dim > 128, and KV-cache decode fall back to FlexAttention or eager.",
      "Dynamic short conv falls back to eager above head_dim 256; fused LoRA falls back to PEFT on DoRA, multiple adapters, or non-nn.Linear bases.",
    ],
  },
  {
    id: "meta",
    route: "/opt-meta",
    tab: "Meta",
    model: "meta-models/Muse-Glimmer-30B",
    trackId: "opt-meta",
    branch: "opt-meta-gpu",
    kind: "gpu",
    pill: "1.49x",
    headline: "1.4853x (+48.53%)",
    summary:
      "Muse-Glimmer-30B LoRA SFT on 1x H100 (no selective GC): geometric mean rises from 2,122.0 to 3,151.9 tok/s/GPU (+48.53%), peak VRAM drops 78.0 -> 64.0 GiB, and 8k/16k contexts fit cleanly where base OOMs.",
    setup: "1x H100 80GB, SFT LoRA r64 (728 trainable params, 52 text layers)",
    kpis: [
      { label: "Baseline", value: "2,122.0", sub: "tok/s/GPU geomean (5 pts)" },
      { label: "Head", value: "3,151.9", sub: "tok/s/GPU geomean (5 pts)", tone: "unique" },
      { label: "Speedup", value: "1.4853x", sub: "+48.53% (1.44x-1.53x across all pts)", tone: "primary" },
      { label: "Peak VRAM / OOM Unlock", value: "78.0 -> 64.0 GiB", sub: "8k & 16k fit (base OOM)", tone: "removed" },
      { label: "Repeats / Seed", value: "3 / 42", sub: "interleaved, 25 steps" },
      { label: "Kit Checks", value: "7/7 PASS", sub: "728/728 updates matched", tone: "unique" },
    ],
    stages: [
      upstreamDataStage,
      stepLoopStage({
        moduleWalksBadge: "SHARED",
        includeCachedLaunch: true,
        cachedLaunchBadge: "SHARED",
        walkGain: "+1.9% at 1k x1",
        launchGain: "+5.3% at 1k x1",
      }),
      metaDecoder,
      headStage("SHARED", "SHARED", "728/728 updates", [museHead]),
    ],
    attribution: [
      { component: "Muse-Glimmer centered (1+w) RMSNorm, norm+residual & sigmoid gate (fused_muse_glimmer.py)", badge: "UNIQUE", credit: "Primary Muse-Glimmer kernels (328 lines) + DTensor guards; this track only." },
      { component: "Weightless QK-norm + qk_scale(3.87) + RoPE/NoPE extension (qk_norm_rope.py, muse_glimmer.py)", badge: "UNIQUE", credit: "Muse-Glimmer extension of QK-norm/RoPE (+8.9% at 1k x1 with FA3)." },
      { component: "Coalesced 4-lane Philox4x-7r LoRA dropout & 1-pass recompute-GLU down_proj", badge: "UNIQUE", credit: "Halves saved MLP VRAM (3.455 -> 1.726 GiB/layer, 2,929 GB/s on H200); this track only." },
      { component: "Direct FA3 CUDA op launch (fa3_launch.py)", badge: "SHARED", credit: "Credited once on opt-hf; reused here." },
      { component: "@cached_launch Triton dispatcher (triton_launch.py)", badge: "SHARED", credit: "Credited once on opt-inkling; reused here." },
      ...SHARED_GPU_CREDITED_HF,
      { component: "MuseHeadTransform & Data pipeline", badge: "STOCK", credit: "Untouched base Halo components." },
    ],
    reproduce: {
      rows: ["muse-glimmer-30b-sft-lora-1gpu"],
      commands: compareGpu("muse-glimmer-30b-sft-lora-1gpu", "4096x1"),
      hardware: GPU_HW,
      coldStart: "~8-10 min from empty HF cache (~60 GB checkpoint; ~1 min warm measure launch)",
    },
    limits: [
      "Measured on 1x H100 80GB; 8k and 16k fit on head only (not counted in 1.4853x geomean); 32k OOMs on both sides.",
      "Muse-Glimmer bf16 single-row gradients have documented upstream instability (agent-docs/models/muse-glimmer.md), so step-1 grad norm varies on multi-row batches while step-1 loss (<=0.0009), 25-step loss_mean (<=0.0013), and median grad norm match base.",
      "Selective gradient checkpointing (HALO_SELECTIVE_GC=1) is opt-in and was OFF for every submitted measurement.",
    ],
    fallbacks: [
      "DTensor weights/inputs or CPU tensors fall back to upstream eager centered RMSNorm and Python modules.",
      "Philox4x-7r dropout activates at >= 16M elements (linear LoRA) / >= 32M (GLU-down) and keeps ATen F.dropout below those thresholds.",
    ],
  },
  {
    id: "hf",
    route: "/opt-hf",
    tab: "HF",
    model: "Qwen/Qwen3-4B-Instruct-2507",
    trackId: "opt-hf",
    branch: "opt-hf-gpu",
    kind: "gpu+cpu",
    pill: "1.14x / 67x",
    headline: "1.1355x GPU + 67.28x CPU",
    summary:
      "Flagship HuggingFace-ecosystem stack on 1x H100 full SFT (15,543.3 -> 17,649.4 tok/s/GPU, 1.500x at 1k x1, peak VRAM 78.4 -> 62.7 GiB, 16k unlocked) combined with our 16-CPU streaming Parquet + C BPE + C BFD packer (67.28x data processing, 16.01x tokenization).",
    setup: "1x H100 80GB Full SFT (398 trainable params, no GC) + 16-CPU data rows",
    kpis: [
      { label: "GPU Baseline -> Head", value: "15.5k -> 17.6k", sub: "tok/s/GPU geomean (7 pts)", tone: "unique" },
      { label: "GPU Speedup", value: "1.1355x", sub: "+13.55% (1.500x at 1k x1)", tone: "primary" },
      { label: "Peak VRAM / OOM Unlock", value: "78.4 -> 62.7 GiB", sub: "16k fits (base OOM)", tone: "removed" },
      { label: "CPU Data Processing", value: "67.28x", sub: "31.82 s -> 0.474 s (211k rows/s)", tone: "unique" },
      { label: "CPU Tokenization", value: "16.01x", sub: "29.07 s -> 1.823 s (57.3M tok/s)", tone: "shared" },
      { label: "Kit Checks", value: "7/7 + 4/4 PASS", sub: "398/398 updates + bit-exact digests", tone: "unique" },
    ],
    stages: [
      dataStage("bpe", "UNIQUE", "Qwen3 Byte-Level BPE"),
      stepLoopStage({
        moduleWalksBadge: "UNIQUE",
        includeCachedLaunch: false,
        walkGain: "+1.9% at 1k x1",
      }),
      hfDecoder,
      headStage("UNIQUE", "UNIQUE", "398/398 updates"),
    ],
    attribution: [
      { component: "Direct FA3 CUDA op launch (fa3_launch.py)", badge: "UNIQUE", credit: "Credited on opt-hf (reused on opt-meta)." },
      { component: "Dense Qwen3 F.rms_norm (w=2560), 128-wide QK-norm+RoPE, & dense recompute-GLU", badge: "UNIQUE", credit: "Primary Qwen3-4B full-FT kernels (qwen3.py, qk_norm_rope.py, fused_lora.py)." },
      { component: "C byte-level BPE encoder, C BFD packer & streaming Parquet page reader", badge: "UNIQUE", credit: "Flagship home of the HF-ecosystem CPU stack (67.28x data-processing, 16.01x tokenization)." },
      { component: "Flat module walks (module_walks.py), Chunked Fused CE, & AdamWBF16 deferred clip", badge: "UNIQUE", credit: "Shared Halo training-loop core credited once on opt-hf." },
    ],
    reproduce: {
      rows: ["qwen3-4b-sft-1gpu", "qwen3-4b-data-processing-cpu16", "qwen3-4b-tokenization-cpu16"],
      commands: [
        ...compareGpu("qwen3-4b-sft-1gpu", "1024x1"),
        ...compareCpu("qwen3-4b-data-processing-cpu16"),
        ...compareCpu("qwen3-4b-tokenization-cpu16"),
      ],
      hardware: `${GPU_HW}; ${CPU_HW} for CPU rows`,
      coldStart: "~4-5 min GPU measure from empty cache (~2 min warm); ~12 min combined 3-repeat CPU rows",
    },
    limits: [
      "Qwen3-4B full SFT is cuBLAS-GEMM-bound at large batches (4k-8k: 1.049x-1.075x) and host-bound at short context (1k x1: 1.500x, 2k x1: 1.210x); geomean is 1.1355x over all 7 base-fitting points.",
      "16k x1 fits on head only (75.2 GiB, not counted); 32k OOMs on both sides. GPU result measured at e43bcbb5; CPU rows measured at 5dc5aa4b (e43bcbb5 modifies only the training step loop, not data/tokenization).",
      "Selective gradient checkpointing (HALO_SELECTIVE_GC=1) is opt-in and was OFF for every measurement.",
    ],
    fallbacks: [
      "Direct FA3 falls back to transformers on masks, softcap, sinks, paged cache, torch.compile, or wrapped entry points.",
      "Hidden-width norms and QK-norm+RoPE fall back to stock Qwen3 modules on hooked, sharded, or mismatched-dtype weights or KV-cache decode.",
      "C BPE encoder falls back to stock HF Tokenizers if pre-tokenizer/merge verification does not match.",
    ],
  },
  cpuTrack({
    id: "mistral",
    route: "/opt-mistral",
    tab: "Mistral",
    model: "mistralai/Mistral-Small-4-119B-2603",
    trackId: "opt-mistral",
    branch: "work-next",
    pill: "63.0x",
    headline: "63.01x Data / 13.34x Tok",
    summary:
      "16-CPU raw-text data processing for Mistral-Small-4 (Tekken byte-level BPE): 29.69 s -> 0.457 s (212,314 rows/s, 63.01x) and standalone tokenization 13.34x (54.96M tok/s) with bit-identical batch digests.",
    rowPrefix: "mistral-small-4",
    base: "29.69",
    head: "0.457",
    rows: "212,314",
    baseRows: "3,369.4",
    tokTime: "25.404 s -> 1.896 s",
    dp: "63.01",
    tok: "13.34",
    tokenizerLabel: "Tekken Byte-Level BPE",
    intelNote: "53.10x data / 10.29x tok",
  }),
  cpuTrack({
    id: "gemma",
    route: "/opt-gemma",
    tab: "Gemma",
    model: "google/gemma-4-26B-A4B-it",
    trackId: "opt-gemma",
    branch: "opt-gemma-next",
    pill: "50.4x",
    headline: "50.36x Data / 8.57x Tok",
    summary:
      "16-CPU raw-text data processing for Gemma-4-26B-A4B (SentencePiece-style BPE with byte fallback compiled natively in C encode_spm): 33.41 s -> 0.666 s (150,150 rows/s, 50.36x) and tokenization 8.57x (29.22M tok/s).",
    rowPrefix: "gemma4-26b-a4b",
    base: "33.41",
    head: "0.666",
    rows: "150,150",
    baseRows: "2,981.7",
    tokTime: "30.349 s -> 3.561 s",
    dp: "50.36",
    tok: "8.57",
    tokenizerLabel: "SentencePiece-BPE + Byte Fallback",
    sentencepiece: true,
    intelNote: "44.27x data / 7.54x tok",
  }),
  cpuTrack({
    id: "gpt-oss",
    route: "/opt-gpt-oss",
    tab: "gpt-oss",
    model: "openai/gpt-oss-20b",
    trackId: "opt-gpt-oss",
    branch: "opt-gpt-oss-next",
    pill: "65.3x",
    headline: "65.30x Data / 13.30x Tok",
    summary:
      "16-CPU raw-text data processing for gpt-oss-20b (o200k byte-level BPE): 31.09 s -> 0.468 s (214,592 rows/s, 65.30x) and standalone tokenization 13.30x (49.57M tok/s) with bit-identical batch digests.",
    rowPrefix: "gpt-oss-20b",
    base: "31.09",
    head: "0.468",
    rows: "214,592",
    baseRows: "3,286.3",
    tokTime: "26.559 s -> 2.027 s",
    dp: "65.30",
    tok: "13.30",
    tokenizerLabel: "o200k Byte-Level BPE",
    intelNote: "56.44x data / 10.41x tok",
  }),
  cpuTrack({
    id: "nemotron",
    route: "/opt-nemotron",
    tab: "Nemotron",
    model: "nvidia/NVIDIA-Nemotron-3.5-Lightning-30B-A3B-BF16",
    trackId: "opt-nemotron",
    branch: "opt-nemotron-next",
    pill: "65.6x",
    headline: "65.60x Data / 15.26x Tok",
    summary:
      "16-CPU raw-text data processing for Nemotron-3.5-Lightning (Tekken byte-level BPE + huge-page caches): 28.87 s -> 0.443 s (227,273 rows/s, 65.60x) and standalone tokenization 15.26x (64.05M tok/s).",
    rowPrefix: "nemotron-3.5-lightning",
    base: "28.87",
    head: "0.443",
    rows: "227,273",
    baseRows: "3,464.4",
    tokTime: "24.65 s -> 1.641 s",
    dp: "65.60",
    tok: "15.26",
    tokenizerLabel: "Tekken Byte-Level BPE",
    intelNote: "54.92x data / 11.30x tok",
  }),
];

export const trackById = (id: string): TrackData => {
  const t = tracks.find((x) => x.id === id);
  if (!t) throw new Error(`Unknown track ${id}`);
  return t;
};

/** Overview matrix: one row per optimization, one cell per track. */
export const MATRIX: { component: string; cells: Record<string, Badge> }[] = [
  { component: "Inkling-2 Triton FA2 (sinks + rel-bias), residuals, short convs & softcapped SwiGLU", cells: { inkling: "UNIQUE" } },
  { component: "@cached_launch Triton dispatcher (triton_launch.py)", cells: { inkling: "UNIQUE", meta: "SHARED" } },
  { component: "Muse-Glimmer centered (1+w) RMSNorm, norm+add, sigmoid gate & weightless QK-norm/NoPE", cells: { meta: "UNIQUE" } },
  { component: "Coalesced 4-lane Philox4x-7r LoRA dropout & 1-pass recompute-GLU down_proj", cells: { meta: "UNIQUE" } },
  { component: "Qwen3 native F.rms_norm (w=2560), 128-wide QK-norm+RoPE & dense recompute-GLU", cells: { hf: "UNIQUE" } },
  { component: "Direct FA3 CUDA op launch (fa3_launch.py)", cells: { hf: "UNIQUE", meta: "SHARED" } },
  { component: "Flat module walks (module_walks.py)", cells: { hf: "UNIQUE", inkling: "SHARED", meta: "SHARED" } },
  { component: "Chunked Fused Linear CE + AdamWBF16 (sm_90) deferred clip", cells: { hf: "UNIQUE", inkling: "SHARED", meta: "SHARED" } },
  { component: "Streaming Parquet page reader & parallel pre-decode", cells: { hf: "UNIQUE", mistral: "SHARED", gemma: "SHARED", "gpt-oss": "SHARED", nemotron: "SHARED" } },
  { component: "C byte-level & SentencePiece BPE encoder + huge-page caches", cells: { hf: "UNIQUE", mistral: "SHARED", gemma: "SHARED", "gpt-oss": "SHARED", nemotron: "SHARED" } },
  { component: "C best-fit-decreasing packer (document_packing.c) & zero-copy Arrow staging", cells: { hf: "UNIQUE", mistral: "SHARED", gemma: "SHARED", "gpt-oss": "SHARED", nemotron: "SHARED" } },
];

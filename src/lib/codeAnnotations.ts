import type { CodeLanguage } from "@/data/types";

export interface RawSectionAnnotation {
  /** Substring matched against a line in the file (case-sensitive) to anchor the section start. */
  startPattern: string;
  /** Optional end substring (exclusive) or fixed line count; defaults to enclosing Python/C block. */
  endPattern?: string;
  maxLines?: number;
  title: string;
  summary: string;
  why?: string;
}

export interface ResolvedAnnotation {
  id: string;
  startLine: number;
  endLine: number;
  title: string;
  summary: string;
  why?: string;
  curated: true;
}

export interface LineExplanation {
  lineNo: number;
  span?: [number, number];
  title: string;
  summary: string;
  why?: string;
  curated: boolean;
}

/**
 * Curated engineering notes anchored by real code substrings (keyed by repo path so shared files
 * automatically annotate across every branch and resolve exact line numbers even when files differ slightly).
 */
export const FILE_ANNOTATIONS: Record<string, RawSectionAnnotation[]> = {
  "halo/kernels/inkling2_flash_attn.py": [
    {
      startPattern: "def _fwd_kernel(",
      endPattern: "far_limit = tl.maximum",
      title: "Single-launch Hopper FlashAttention-2 forward",
      summary: "Processes all batch rows, heads, and query blocks in one Triton launch, keeping Q in SRAM and streaming K/V tiles with Inkling-2's attention sinks folded directly into the online softmax normalizer.",
      why: "Eliminates FlexAttention's score_mod dispatch overhead and avoids materializing the [B, H, Q, K] score matrix.",
    },
    {
      startPattern: "far_limit = tl.maximum(0, q_start - rel_extent + 1)",
      maxLines: 38,
      title: "Split bias-free far keys vs. bounded rel_extent loop",
      summary: "Partitions the causal K/V sweep into far keys (distance >= rel_extent, zero relative-bias reads) and near keys where position_bias applies.",
      why: "Skips redundant HBM reads of position_bias for the vast majority of long-context K/V tiles.",
    },
    {
      startPattern: "def _bwd_preprocess_kernel(",
      maxLines: 55,
      title: "Fused backward preprocess & d_sinks",
      summary: "Computes row-wise delta = sum(dO * O) alongside exact attention-sink gradients in one @cached_launch Triton pass.",
      why: "Avoids a separate reduction kernel for sink gradients and feeds delta directly into both dQ and dK/dV passes.",
    },
    {
      startPattern: "def _bwd_dq_dpb_kernel(",
      maxLines: 95,
      title: "Atomic-free dQ and d_position_bias backward",
      summary: "Each program owns a contiguous query block and writes its d_position_bias entries directly without global atomic adds.",
      why: "Eliminates GPU atomic contention on d_position_bias, a major bottleneck on short and medium sequence lengths.",
    },
    {
      startPattern: "def _bwd_dkdv_kernel(",
      maxLines: 95,
      title: "K/V-parallel dK/dV backward with bounded bias window",
      summary: "Iterates query tiles per K/V block and caps position_bias loads at pb_end = min(q_hi, k_start + BLOCK_N + rel_extent - 1).",
      why: "Prevents unnecessary position_bias loads during dK/dV accumulation while matching FlexAttention gradients.",
    },
    {
      startPattern: "def supports_inkling2_triton_attention(",
      maxLines: 22,
      title: "Exact Triton FA2 eligibility guard",
      summary: "Admits only unpadded single-document causal bf16/fp16 calls with query_len == kv_len, head_dim <= 128, and matching sink tensor layout.",
      why: "Guarantees padded batches, packed multi-doc rows, fp32 inputs, and KV-cache decode fall back safely to FlexAttention or eager.",
    },
  ],
  "halo/kernels/fused_inkling2.py": [
    {
      startPattern: "def _attn_res_stats_kernel(",
      endPattern: "def _attn_res_bwd_stats_kernel(",
      title: "Zero-concat attention residual forward",
      summary: "Computes per-block RMS stats and softmax-weighted state mixing directly across block_states and partial_block_states without torch.cat(...).float().",
      why: "Removes multi-GiB fp32 temporary stacks across 48 looped layer calls per forward.",
    },
    {
      startPattern: "def _attn_res_bwd_dx_kernel(",
      maxLines: 65,
      title: "In-kernel backward coefficient derivation (-1,400 launches/step)",
      summary: "Derives per-block attention residual backward coefficients directly inside _attn_res_bwd_dx_kernel instead of launching small helper kernels per layer.",
      why: "Eliminates ~1,400 host launches per step at 1k x1 where CPU launch time dominates.",
    },
    {
      startPattern: "def _short_conv_fwd_kernel(",
      endPattern: "def fused_short_conv(",
      title: "Fused static causal short 1-D convolution",
      summary: "Runs causal short depthwise convolution forward and backward in single-pass Triton kernels wrapped with @cached_launch.",
      why: "Avoids PyTorch pad/conv/slice intermediates across all 48 looped calls.",
    },
    {
      startPattern: "def _dyn_short_conv_fwd_kernel(",
      endPattern: "def fused_dynamic_short_conv(",
      title: "Fused input-dependent dynamic short convolution",
      summary: "Fuses Inkling-2's dynamic per-token short convolution weights and causal taps in SRAM (falls back to eager above head_dim 256).",
      why: "Removes eager unfold/broadcast memory copies in the attention prelude.",
    },
    {
      startPattern: "def _dual_rms_norm_cat_fwd_kernel(",
      endPattern: "def _tanh_mix_fwd_kernel(",
      title: "Fused dual-RMSNorm + concat message gate",
      summary: "Normalizes hidden and message streams in fp32 and writes the concatenated output in one memory pass.",
      why: "Cuts launch count and saved activation traffic in Inkling-2's looped message-passing residual.",
    },
    {
      startPattern: "def _gated_sigmoid_mul_fwd_kernel(",
      maxLines: 45,
      title: "Fused sigmoid-gated output projection multiply",
      summary: "Evaluates x * sigmoid(gate) forward and analytical dx, dgate backward in a single elementwise Triton launch.",
      why: "Replaces separate sigmoid and multiply launches and avoids saving the sigmoid intermediate.",
    },
  ],
  "halo/kernels/triton_launch.py": [
    {
      startPattern: "def _key(args, constexprs)",
      maxLines: 20,
      title: "Specialization cache key matching Triton 3.6",
      summary: "Captures constexpr values, tensor dtype + 16-byte pointer alignment, and int width / eq-1 / mod-16 classes in a flat tuple.",
      why: "Guarantees every call routes to the exact same compiled cubin Triton's native binder would select.",
    },
    {
      startPattern: "class CachedLaunchKernel:",
      endPattern: "def _device_launches(",
      title: "Direct compiled-kernel launch (11.4 us -> 8.9 us)",
      summary: "Routes first-seen keys through Triton to compile, then invokes compiled kernel.run directly while skipping empty HookChain metadata construction.",
      why: "Saves ~2.5 us of Python host time per launch across ~3,700 Triton calls/step (+3.5-5.2% on Inkling, +5.3% on Muse at 1k x1). Defers cleanly on torch.compile, pre_run_hooks, or stage inspection.",
    },
    {
      startPattern: "def _device_launches(",
      maxLines: 22,
      title: "Cache invalidation & positional/keyword binder plan",
      summary: "Tracks Triton's per-device cache tuple identity so clearing Triton's cache drops cached launches automatically, and records argument tail positions once via Triton's binder.",
      why: "Keeps default arguments, keyword order, and callable grids identical to JITFunction.run.",
    },
  ],
  "halo/kernels/fused_glu.py": [
    {
      startPattern: "_SOFTCAPPED_SILU = 3",
      maxLines: 10,
      title: "Inkling-2 softcapped SwiGLU mode (_SOFTCAPPED_SILU)",
      summary: "Adds tanh-softcapped gate (cap=4) and up (cap=25) arithmetic directly inside Halo's packed Triton GLU kernel.",
      why: "Reads packed [N, 2I] expert outputs in place without eager fp32 chunk/cat copies, eliminating the 8k/16k OOM.",
    },
    {
      startPattern: "def _glu_bwd_fused_lane(",
      endPattern: "def _glu_bwd_fused_lora_drop_kernel(",
      title: "Single-pass GLU backward + LoRA dropout + in-place act recompute",
      summary: "Combines dact_base + masked dact_lora, computes analytical dgate and dup, and overwrites dact_base in place with the recomputed dropped activation for d_lora_A.",
      why: "Eliminates saving act, act_drop, and the dropout mask — halving MLP activation VRAM from 3.455 to 1.726 GiB/layer on Muse-Glimmer-30B.",
    },
    {
      startPattern: "def _glu_bwd_fused_lora_drop_kernel(",
      maxLines: 55,
      title: "Coalesced 4-lane Philox4x-7r backward kernel (2,929 GB/s on H200)",
      summary: "Generates 4 uniform random lanes per thread via tl.rand4x(seed, q_idx, n_rounds=7) at BLOCK=1024, num_warps=8 and streams all 4 coalesced lanes through _glu_bwd_fused_lane.",
      why: "Hits near-peak HBM bandwidth while storing only an 8-byte CPU RNG seed instead of multi-GiB dropout masks.",
    },
  ],
  "halo/kernels/fused_lora.py": [
    {
      startPattern: "def _scaled_mm(",
      maxLines: 6,
      title: "LoRA scale folded into cuBLAS GEMM epilogue alpha",
      summary: "Uses addmm_(a, b, beta=0.0, alpha=scaling) to apply alpha/r inside the GEMM epilogue with zero extra elementwise kernel launches.",
      why: "Drops two scaling launches per adapted projection; at scaling=2.0 the resulting gradients are bit-identical.",
    },
    {
      startPattern: "def _philox4x_drop_kernel(",
      maxLines: 35,
      title: "Coalesced 4-lane Philox4x-7r seed-only LoRA dropout",
      summary: "Applies dropout with deterministic CPU-generated 8-byte seed so backward recomputes the exact same mask without saving x_drop or mask tensors.",
      why: "Cuts activation memory on large tensors (>= 16M elements) while keeping exact checkpoint-recompute determinism.",
    },
    {
      startPattern: "class _FusedFrozenBaseLoRA(",
      endPattern: "def _can_use_fused_lora(",
      title: "Fused frozen-base PEFT LoRA autograd function",
      summary: "Fuses base + scaling * (drop(x) @ A.T @ B.T) into out.addmm_(h, b_w.t(), beta=1.0, alpha=scaling) so no full-width lora_B temporary is allocated.",
      why: "Eliminates redundant full-width HBM writes in both forward and backward across every adapted linear layer.",
    },
    {
      startPattern: "def fused_peft_lora_forward(",
      maxLines: 18,
      title: "Launch-bound threshold dispatch (16M elements)",
      summary: "Below _PHILOX_LINEAR_MIN_ELEMENTS (16M), uses ATen C++ F.dropout + addmm_ to avoid Python Triton dispatch overhead; above 16M switches to seed-only Philox4x-7r.",
      why: "Protects launch-bound 1k x1 throughput while unlocking big VRAM savings on large batches and long contexts.",
    },
    {
      startPattern: "class _FusedGLUDownProjLoRA(",
      endPattern: "class _FusedGLUDownProjDense(",
      title: "Recompute-GLU fused into LoRA down_proj",
      summary: "Saves only gate and up (never act or act_drop) and invokes _glu_backward_fused_lora_drop in backward to recompute dropped act in place for d_lora_A.",
      why: "Primary driver of Muse-Glimmer's 78.0 -> 64.0 GiB VRAM drop and 8k/16k H100 fit.",
    },
    {
      startPattern: "class _FusedGLUDownProjDense(",
      endPattern: "def _has_module_hooks(",
      title: "Recompute-GLU fused into dense full-FT down_proj",
      summary: "Recomputes the SiLU*up activation in place over d_act during backward before computing d_weight = dy.T @ d_act for full fine-tuning.",
      why: "Cuts Qwen3-4B uncheckpointed full-FT peak VRAM from 78.4 to 62.7 GiB and unlocks 16k x1 on 80 GiB H100.",
    },
  ],
  "halo/kernels/fused_muse_glimmer.py": [
    {
      startPattern: "def _centered_rms_norm_fwd_kernel(",
      maxLines: 36,
      title: "Fused centered (1 + w) RMSNorm + optional residual add",
      summary: "Evaluates Gemma-2/Muse-style x * rsqrt(mean(x^2) + eps) * (1 + w) in fp32 and optionally adds the residual stream inside the same global store.",
      why: "Replaces eager fp32 casts, weight-shift temporaries, and 104 separate post-norm residual adds across 52 layers.",
    },
    {
      startPattern: "def _takes_kernel(",
      maxLines: 14,
      title: "DTensor & CUDA safety guard",
      summary: "Checks plain torch.Tensor data (rejecting DTensor weights/inputs) and width <= _MAX_NORM_BLOCK (16,384) before entering Triton.",
      why: "Ensures tensor-parallel or FSDP sharded weights always dispatch safely through eager PyTorch ops.",
    },
    {
      startPattern: "def _sigmoid_mul_fwd_kernel(",
      maxLines: 30,
      title: "Fused sigmoid attention output gate",
      summary: "Computes x * sigmoid(g) forward and analytical dx, dg backward in one @cached_launch Triton kernel.",
      why: "Halves memory traffic and launch count on Muse-Glimmer's attention output gate across all 52 layers.",
    },
  ],
  "halo/kernels/qk_norm_rope.py": [
    {
      startPattern: "def _norm_rope_heads_fwd(",
      maxLines: 48,
      title: "Single-launch per-head QK-norm + q_scale + RoPE/NoPE",
      summary: "Normalizes all query and key heads on contiguous [B, S, H, D], applies optional weight (Qwen3 llama-mode rounding) or weightless q_scale (Muse 3.87), and rotates unless HAS_ROPE is False (NoPE layers).",
      why: "Replaces 3-4 separate launches each way with 1 Triton launch (Qwen3: 111 -> 95 ms; Muse: +8.9% at 1k x1 with FA3).",
    },
    {
      startPattern: "def _qk_norm_rope_bwd_kernel(",
      maxLines: 70,
      title: "Persistent SM-scaled backward with register dW accumulation",
      summary: "Launches 4 programs per SM looping over token rows, keeping d_q_weight and d_k_weight partial sums in registers before a final reduction.",
      why: "Avoids atomic weight-gradient writes and maximizes SM occupancy on short sequences.",
    },
  ],
  "halo/models/attention/fa3_launch.py": [
    {
      startPattern: "class Fa3Attention(",
      endPattern: "def _varlen_args(",
      title: "Direct torch.ops.flash_attn_3 autograd bridge",
      summary: "Calls torch.ops.flash_attn_3.fwd and .bwd directly with num_splits=1 and saves the unit-strided inputs it launched so dq/dk/dv allocations are always valid for backward.",
      why: "Skips ~0.4 ms/call of flash_attn_interface Python and torch.library dispatch overhead (Qwen3 1k x1: 136 -> 123 ms).",
    },
    {
      startPattern: "def _takes_direct_path(",
      maxLines: 22,
      title: "Direct-path eligibility guard",
      summary: "Matches transformers' exact fast-path conditions: CUDA bf16/fp16, matching Q/V head dims, no attention_mask/softcap/sinks/paged cache, outside torch.compile, and leaves single-row packed position_ids probing to transformers.",
      why: "Ensures bit-identical fallback on every specialized attention call.",
    },
    {
      startPattern: "def entry_points_unwrapped(",
      maxLines: 18,
      title: "Profiler & test wrapper fallback check",
      summary: "Checks whether flash_attn_interface.flash_attn_varlen_func and flash_attn_func are still the original functions; if wrapped (e.g. by kernel_calls), routes back through transformers.",
      why: "Keeps test hooks and profilers observing every attention call, then restores direct launch once unwrapped.",
    },
  ],
  "halo/models/families/qwen3.py": [
    {
      startPattern: "def _is_plain_rms_norm(",
      maxLines: 32,
      title: "Native F.rms_norm fast path for width-2560 norms",
      summary: "Routes unhooked, plain-weight CUDA Qwen3/Liger RMSNorm modules directly to PyTorch C++ F.rms_norm.",
      why: "Matches Liger GPU speed at width 2,560 for ~1/3 the host launch overhead (122 -> 111 ms at 1k x1) and sits closer to fp64.",
    },
    {
      startPattern: "def _attention_forward(",
      maxLines: 50,
      title: "Patched Qwen3 attention using fused qk_norm_rope",
      summary: "Applies qk_norm_rope on contiguous [B, S, H, D] before transpose when head norms and RoPE are eligible, falling back to stock attention for KV-cache or hooked norms.",
      why: "Collapses 3 forward + 3 backward launches per layer into 1 each way across all 36 dense layers.",
    },
  ],
  "halo/trainers/loop/module_walks.py": [
    {
      startPattern: "def install_module_walks(",
      maxLines: 32,
      title: "Flattened per-step module & parameter walks",
      summary: "Flattens model.modules() and model.parameters() into tuples on step 1, shadowing model.train() (instant no-op when all modes match) and model.zero_grad(set_to_none=True).",
      why: "Eliminates recursive Python generator walks across thousands of modules on every training step (+3.2% Inkling, +1.9% Meta & HF at 1k x1).",
    },
  ],
  "halo/trainers/distributed_trainer.py": [
    {
      startPattern: "def _clip_grad_norm(",
      maxLines: 10,
      title: "Flat-tuple gradient clipping override",
      summary: "Hands accelerator.clip_grad_norm_ the pre-flattened trainable parameters instead of calling recursive model.parameters(), falling back to super() on mixed-mesh grads.",
      why: "Matches transformers v5.24.1 _clip_grad_norm semantics while cutting host walk overhead every optimizer step.",
    },
  ],
  "halo/model_loading/liger/cross_entropy.py": [
    {
      startPattern: "class _ChunkedFusedHeadCE(",
      maxLines: 95,
      title: "Big-chunk fused linear cross-entropy (<= 1 GiB logits)",
      summary: "Iterates only supervised (non-ignored) hidden tokens in chunks up to 512M bf16 logit elements, running Liger in-place Triton CE and accumulating d_weight via dw.addmm_.",
      why: "Eliminates full [B, S, V] logits materialization (unlocking 8k/16k contexts on 80 GiB H100) while keeping lm_head GEMMs large.",
    },
  ],
  "halo/optimizers/adamw_bf16.py": [
    {
      startPattern: "def _tensors_per_launch(",
      maxLines: 16,
      title: "Hopper sm_90 multi-tensor AdamWBF16 enablement",
      summary: "Enables batched multi-tensor AdamWBF16 launches on Hopper sm_90 alongside Blackwell sm_100/103.",
      why: "Collapses hundreds of per-parameter optimizer launches into a single multi-tensor Triton launch.",
    },
    {
      startPattern: "def defer_grad_scale(",
      maxLines: 20,
      title: "Deferred clip coefficient folded into optimizer step",
      summary: "Stores the device-resident gradient clip scale tensor and applies it inside the AdamW update instead of running a separate _foreach_mul_ pass.",
      why: "Eliminates an entire global HBM read/write pass over all gradient buffers every step.",
    },
  ],
  "halo/data/sources/parquet_pages.py": [
    {
      startPattern: "def _column_windows(",
      maxLines: 48,
      title: "Compact Parquet page header scanner over mmap",
      summary: "Walks Thrift compact page headers directly on an mmap'd Parquet file to split a single large row group into balanced byte-budgeted decode windows.",
      why: "Allows 16 CPU threads to decompress independent page windows concurrently without loading the full table first.",
    },
  ],
  "halo/data/preprocessed/parquet_text.py": [
    {
      startPattern: "def prefetch_parquet_text(",
      maxLines: 42,
      title: "Overlapped 16-window Parquet pre-decode",
      summary: "Submits up to 16 Parquet page windows to a background thread pool immediately so decompression runs while the C tokenizer compiles and verifies.",
      why: "Hides Parquet I/O and decompression latency behind cold-start tokenizer setup.",
    },
    {
      startPattern: "def tokenize_text_dataset(",
      maxLines: 60,
      title: "Streaming C-tokenized Arrow pipeline",
      summary: "Feeds contiguous Arrow string arrays straight into the multi-threaded C BPE/SentencePiece encoder without converting rows to Python strings or lists.",
      why: "Drives 8.6x-16.0x standalone tokenization speedups with bit-identical token IDs.",
    },
    {
      startPattern: "def pack_parquet_text(",
      maxLines: 65,
      title: "Zero-copy end-to-end bake (30 s -> 0.44-0.67 s)",
      summary: "Streams C-encoded document buffers straight into C best-fit-decreasing packing and promotes packed Arrow shards directly as the final artifact.",
      why: "Eliminates datasets.map temp files, Python row marshaling, and double Arrow serialization (50x-67x end-to-end speedup).",
    },
  ],
  "halo/model_loading/csrc/byte_level_bpe.c": [
    {
      startPattern: "static void* huge_zalloc(",
      maxLines: 14,
      title: "Transparent huge-page cache allocator (MADV_HUGEPAGE)",
      summary: "Allocates open-addressed merge and piece hash tables via anonymous mmap + MADV_HUGEPAGE.",
      why: "Dramatically reduces dTLB misses when probing multi-megabyte 200k-vocab BPE tables across 16 CPU threads.",
    },
    {
      startPattern: "static void load_merges(",
      maxLines: 65,
      title: "Parallel multi-threaded tokenizer.json merge loader",
      summary: "Partitions the JSON merge list across worker threads to parse and populate the merge hash table in parallel during cold start.",
      why: "Cuts cold-start tokenizer load time down to milliseconds on 16 CPUs.",
    },
    {
      startPattern: "static void encode_piece_uncached(",
      endPattern: "static inline void encode_piece(",
      title: "Min-heap BPE merge engine",
      summary: "Applies highest-priority BPE merges over a doubly-linked byte/symbol list using a compact binary min-heap.",
      why: "Handles long uncached pieces in O(m log m) time with zero heap allocations per piece.",
    },
    {
      startPattern: "static inline void encode_piece(",
      maxLines: 28,
      title: "Fast <= 16-byte direct-mapped piece cache",
      summary: "Hashes short pre-tokenized pieces (<= 16 bytes) into a huge-page piece cache, copying cached token IDs directly on hit.",
      why: "Over 90% of natural-language pieces hit this cache, bypassing the BPE merge loop entirely.",
    },
    {
      startPattern: "static void encode_spm(",
      maxLines: 20,
      title: "Native C SentencePiece-BPE path (Gemma 4)",
      summary: "Handles SentencePiece-style BPE (SPLIT_NONE, lower-one-eighth-block word boundary + byte fallback) directly inside C.",
      why: "Brings Gemma 4's non-GPT-style tokenizer onto the exact same 16-thread C pipeline (50.36x e2e, 0 Unicode mismatches).",
    },
    {
      startPattern: "static void* run_worker(",
      maxLines: 52,
      title: "16-thread zero-copy Arrow buffer worker",
      summary: "Reads UTF-8 document slices directly from Arrow string offset/data buffers into per-thread int32 output chunks with zero Python GIL contention.",
      why: "Sustains 29M-64M tokens/s across 16 pinned CPUs.",
    },
  ],
  "halo/data/pipeline/csrc/document_packing.c": [
    {
      startPattern: "int64_t bfd_pack(",
      endPattern: "for (int64_t k = 0; k < n; ++k)",
      title: "O(N) stable counting sort by descending document length",
      summary: "Validates inputs and sorts all document indices by descending token length in linear O(N + seq_len) time while preserving exact source tie order.",
      why: "Replaces Python O(N log N) sorting and object-list shuffling.",
    },
    {
      startPattern: "for (int64_t k = 0; k < n; ++k)",
      maxLines: 42,
      title: "64-bit bitmask FIFO best-fit bin scan (__builtin_ctzll)",
      summary: "Maintains a uint64_t bitmap of non-empty remaining-room FIFO queues and finds the tightest fitting open bin in O(1) machine instructions via __builtin_ctzll.",
      why: "Matches TRL's exact best-fit-decreasing packing order and batch SHA-256 digests in 93 lines of C.",
    },
  ],
  "halo/model_loading/tokenizer_backend.py": [
    {
      startPattern: "def _verify_backend_equivalence(",
      maxLines: 20,
      title: "Strict token-ID equivalence gate",
      summary: "Encodes probe strings spanning ASCII, Unicode, whitespace, and edge cases through both stock HF Tokenizers and the native backend, rejecting on any single ID difference.",
      why: "Guarantees bit-identical token IDs before enabling the native encoder on any tokenizer.",
    },
  ],
};

function findBlockEnd(lines: string[], startIdx: number, lang: CodeLanguage, maxLines = 60): number {
  const startLine = lines[startIdx] ?? "";
  const indent = startLine.length - startLine.trimStart().length;
  const cap = Math.min(lines.length - 1, startIdx + maxLines);
  if (lang === "c") {
    let depth = 0;
    let sawBrace = false;
    for (let i = startIdx; i <= cap; i++) {
      for (const ch of lines[i] ?? "") {
        if (ch === "{") {
          depth++;
          sawBrace = true;
        } else if (ch === "}") {
          depth--;
          if (sawBrace && depth <= 0) return i;
        }
      }
    }
    return Math.min(cap, startIdx + 24);
  }
  // Python: scan until next non-empty line at <= indent (past signature/docstring)
  for (let i = startIdx + 1; i <= cap; i++) {
    const raw = lines[i] ?? "";
    const trimmed = raw.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const curIndent = raw.length - raw.trimStart().length;
    if (curIndent <= indent && !trimmed.startsWith(")") && !trimmed.startsWith("]")) {
      return i - 1;
    }
  }
  return cap;
}

export function resolveFileAnnotations(path: string, fullContent: string, language: CodeLanguage): ResolvedAnnotation[] {
  const defs = FILE_ANNOTATIONS[path];
  if (!defs?.length) return [];
  const lines = fullContent.split("\n");
  const out: ResolvedAnnotation[] = [];
  for (let idx = 0; idx < defs.length; idx++) {
    const def = defs[idx];
    const sIdx = lines.findIndex((l) => l.includes(def.startPattern));
    if (sIdx < 0) continue;
    let eIdx: number;
    if (def.endPattern) {
      const found = lines.findIndex((l, i) => i > sIdx && l.includes(def.endPattern!));
      eIdx = found > sIdx ? found - 1 : findBlockEnd(lines, sIdx, language, def.maxLines ?? 60);
    } else if (def.maxLines !== undefined) {
      eIdx = Math.min(lines.length - 1, sIdx + def.maxLines - 1);
    } else {
      eIdx = findBlockEnd(lines, sIdx, language, 65);
    }
    // Trim trailing blank lines from span
    while (eIdx > sIdx && !(lines[eIdx] ?? "").trim()) eIdx--;
    out.push({
      id: `${path}:${idx}`,
      startLine: sIdx + 1,
      endLine: eIdx + 1,
      title: def.title,
      summary: def.summary,
      why: def.why,
      curated: true,
    });
  }
  return out;
}

interface EnclosingScope {
  name: string;
  startLine: number;
  doc?: string;
}

function buildScopeIndex(lines: string[], lang: CodeLanguage): (EnclosingScope | null)[] {
  const scopes: (EnclosingScope | null)[] = new Array(lines.length).fill(null);
  let cur: EnclosingScope | null = null;
  for (let i = 0; i < lines.length; i++) {
    const raw = lines[i] ?? "";
    const trimmed = raw.trim();
    if (lang === "python") {
      const m = /^(\s*)(?:async\s+)?(def|class)\s+([A-Za-z_]\w*)/.exec(raw);
      if (m && m[1].length <= 4) {
        // Grab first docstring line if present right below
        let doc: string | undefined;
        for (let k = i + 1; k < Math.min(lines.length, i + 10); k++) {
          const t = (lines[k] ?? "").trim();
          if (t.startsWith('"""') || t.startsWith("'''")) {
            doc = t.replace(/^["']{3}|["']{3}$/g, "").trim();
            if (!doc && k + 1 < lines.length) doc = (lines[k + 1] ?? "").trim().replace(/["']{3}$/, "").trim();
            break;
          }
          if (t && !t.endsWith(",") && !t.startsWith(")") && !t.endsWith(":")) break;
        }
        cur = { name: `${m[2]} ${m[3]}`, startLine: i + 1, doc };
      }
    } else if (lang === "c") {
      const m = /^(?:static\s+)?(?:inline\s+)?(?:const\s+)?[A-Za-z_][\w\s*]*?\b([A-Za-z_]\w*)\s*\([^;]*$/.exec(raw);
      if (m && !trimmed.startsWith("//") && !trimmed.startsWith("*") && !/^(if|for|while|switch|return)$/.test(m[1])) {
        cur = { name: `${m[1]}()`, startLine: i + 1 };
      }
    }
    scopes[i] = cur;
  }
  return scopes;
}

function explainSingleLine(raw: string, lang: CodeLanguage): string {
  const s = raw.trim();
  if (!s) return "Blank separator line.";
  if (s.startsWith("#include")) return `Includes C header ${s.replace(/^#include\s*/, "")}.`;
  if (s.startsWith("#define")) return `Defines C preprocessor constant/macro (${s.slice(0, 60)}).`;
  if (s.startsWith("#") && lang === "python") return `Author comment: ${s.slice(1).trim()}`;
  if (s.startsWith("//") || s.startsWith("/*") || s.startsWith("*")) return `Source comment: ${s.replace(/^\/\/\s*|^\/\*+\s*|\*+\/$/g, "").trim()}`;
  if (s.startsWith("@cached_launch")) return "Wraps this Triton kernel with Halo's direct-dispatch cache to bypass Triton's per-call argument binder.";
  if (s.startsWith("@triton.jit")) return "Compiles this function into a GPU Triton kernel (do_not_specialize prevents dynamic-shape recompiles).";
  if (s.startsWith("@")) return `Decorator ${s.split("(")[0]} applied to the definition below.`;
  if (s.startsWith("import ") || s.startsWith("from ")) return `Imports module symbols (${s.slice(0, 72)}).`;
  if (s.includes("tl.load(")) return "Masked Triton SRAM load from global HBM memory.";
  if (s.includes("tl.store(")) return "Masked Triton store writing computed tile results back to global HBM.";
  if (s.includes("tl.dot(")) return "Tensor-core matrix multiply-accumulate on SRAM tiles inside the Triton kernel.";
  if (s.includes("tl.rand4x(")) return "Counter-based 4-lane Philox PRNG generating dropout uniforms on the fly without storing masks.";
  if (s.includes("tl.program_id(")) return "Reads this CTA/block's parallel program index along the Triton launch grid.";
  if (s.includes("tl.arange(")) return "Builds a vectorized thread-block lane offset vector in registers.";
  if (s.includes("rsqrt(")) return "Reciprocal square root for fp32 RMS normalization.";
  if (s.includes("addmm_(")) return "In-place cuBLAS GEMM with alpha/beta epilogue fusion — avoids allocating a temporary output buffer.";
  if (s.includes("torch.ops.flash_attn_3.")) return "Direct C++/CUDA FlashAttention-3 op invocation bypassing Python wrapper layers.";
  if (s.includes("ctx.save_for_backward(")) return "Saves minimal activation/metadata tensors required by the custom autograd backward pass.";
  if (s.includes("F.rms_norm(")) return "Calls PyTorch's native C++ fused RMSNorm kernel directly.";
  if (s.includes("madvise(")) return "Advises the Linux kernel to back this hash table mapping with transparent huge pages to cut TLB misses.";
  if (s.includes("__builtin_ctzll(")) return "Hardware count-trailing-zeros instruction locating the tightest open BFD packing bin in O(1).";
  if (s.startsWith("return ")) return `Returns ${s.slice(7, 80)}${s.length > 87 ? "..." : ""}.`;
  if (/^(def |class )/.test(s)) return `Declares ${s.replace(/:$/, "").slice(0, 80)}.`;
  if (/^if\b|^elif\b|^else:/.test(s)) return `Control-flow guard / branch (${s.slice(0, 76)}).`;
  if (/^for\b|^while\b/.test(s)) return `Loop iteration (${s.slice(0, 76)}).`;
  return `Executes ${s.slice(0, 86)}${s.length > 86 ? "..." : ""}.`;
}

export function createLineExplainer(path: string, fullContent: string, language: CodeLanguage) {
  const lines = fullContent.split("\n");
  const curated = resolveFileAnnotations(path, fullContent, language);
  const scopes = buildScopeIndex(lines, language);

  function explain(lineNo: number): LineExplanation | null {
    if (lineNo < 1 || lineNo > lines.length) return null;
    // Prefer the most specific (narrowest) curated annotation covering lineNo
    let best: ResolvedAnnotation | null = null;
    for (const ann of curated) {
      if (lineNo >= ann.startLine && lineNo <= ann.endLine) {
        if (!best || ann.endLine - ann.startLine < best.endLine - best.startLine) {
          best = ann;
        }
      }
    }
    const raw = lines[lineNo - 1] ?? "";
    const lineDetail = explainSingleLine(raw, language);
    if (best) {
      return {
        lineNo,
        span: [best.startLine, best.endLine],
        title: best.title,
        summary: best.summary,
        why: best.why ? `${best.why} (Line ${lineNo}: ${lineDetail})` : `Line ${lineNo}: ${lineDetail}`,
        curated: true,
      };
    }
    const scope = scopes[lineNo - 1];
    return {
      lineNo,
      title: scope ? `${scope.name} (L${scope.startLine})` : `${path.split("/").pop()} · Line ${lineNo}`,
      summary: lineDetail,
      why: scope?.doc,
      curated: false,
    };
  }

  return { curated, explain };
}

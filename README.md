# Halo Systems Explorer

Build "Halo X-Ray", a crisp, precision systems-engineering interactive technical writeup and model-architecture code explorer for our White Circle Halo Competition optimization submissions (Team lead: @James-Begin, base_commit: 71fadc48426797d70e9f69a90944587dd86d839a, container: public.ecr.aws/whitecircle/halo:hopper-1.3.0).



DESIGN AESTHETIC:

- High-craft dark systems-engineering aesthetic (Linear / Nsight / Compiler Explorer feel): deep obsidian canvas (#0B0D12), elevated slate panels (#121621), crisp 1px borders (#222939), monospace numbers/code (JetBrains Mono / ui-monospace), clean sans prose (Inter).

- Restrained semantic color palette: Cyan (#38BDF8) for active selection, Emerald (#34D399) for track-UNIQUE optimizations and added (+) diff lines, Amber (#FBBF24) for SHARED cross-track infrastructure, Slate (#64748B) for STOCK untouched modules, Rose (#FB7185) for removed (-) diff lines and Base OOM markers.

- Zero marketing fluff, zero emojis, dense technical clarity.



ROUTING (react-router-dom, one unified app with 8 routes):

- "/" — Overview comparing all 7 optimization tracks (3 GPU+Full-Stack tracks + 4 16-CPU Data-Processing tracks), interactive comparison charts, unique-vs-shared attribution matrix, and jump cards.

- "/opt-inkling" — Inkling-2-Mini (opt-inkling-gpu): 2.4460x (+144.60%) on 1x H100 SFT LoRA (2,059.5 -> 5,037.6 tok/s/GPU; fits 8k & 16k where base OOMs; peak VRAM 75.5 -> 59.0 GiB).

- "/opt-meta" — Muse-Glimmer-30B (opt-meta-gpu): 1.4853x (+48.53%) on 1x H100 SFT LoRA (2,122.0 -> 3,151.9 tok/s/GPU; fits 8k & 16k where base OOMs; peak VRAM 78.0 -> 64.0 GiB).

- "/opt-hf" — Qwen3-4B (opt-hf-gpu): 1.1355x (+13.55%) on 1x H100 Full SFT (15,543.3 -> 17,649.4 tok/s/GPU; 1.500x at 1k x1; fits 16k where base OOMs; peak VRAM 78.4 -> 62.7 GiB) PLUS 67.28x Data Processing (31.82s -> 0.474s) and 16.01x Tokenization (29.07s -> 1.823s) on 16 CPUs.

- "/opt-mistral" — Mistral-Small-4-119B (work-next): 63.01x Data Processing (29.69s -> 0.457s, 212,314 rows/s) & 13.34x Tokenization on 16 CPUs.

- "/opt-gemma" — Gemma-4-26B-A4B (opt-gemma-next): 50.36x Data Processing (33.41s -> 0.666s, 150,150 rows/s) & 8.57x Tokenization on 16 CPUs (equal-byte SentencePiece slices).

- "/opt-gpt-oss" — gpt-oss-20b (opt-gpt-oss-next): 65.30x Data Processing (31.09s -> 0.468s, 214,592 rows/s) & 13.30x Tokenization on 16 CPUs.

- "/opt-nemotron" — Nemotron-3.5-Lightning-30B-A3B (opt-nemotron-next): 65.60x Data Processing (28.87s -> 0.443s, 227,273 rows/s) & 15.26x Tokenization on 16 CPUs.



Sticky top bar: "HALO X-RAY" brand, "Team lead: @James-Begin", and compact track tabs with speedup pills.



CORE FEATURE — INTERACTIVE SPLIT-PANE ARCHITECTURE & CODE EXPLORER (above the fold on every /opt-* route, ~720px tall fixed split-pane with independent scrolling):

1. LEFT PANE (~44% width) — Technical Model & Pipeline Flowchart + Click-to-Zoom Inspector:

   - Default state shows a crisp, accurate vertical architecture flowchart grouped into stages with SVG/CSS dataflow arrows and residual skip lines:

     * Stage 1: Data & Tokenization Pipeline (expanded on /opt-hf and the 4 CPU tracks; compact upstream stage on /opt-inkling & /opt-meta)

     * Stage 2: Step Loop & Kernel Dispatch (module_walks.py, @cached_launch)

     * Stage 3: Model Decoder Block — accurate to each model:

       - Inkling-2-Mini: 24 layers (layers 6-17 looped 3x = 48 calls/fwd): Block Attention Residual, Static & Dynamic Short Conv, QKV/O LoRA Projections, Triton FlashAttention-2 (Sinks + Rel-Bias), Message Attention Residual + Dual-RMSNorm Gate, 128-Expert MoE Routing + Softcapped SwiGLU.

       - Muse-Glimmer-30B: 52 layers (3:1 Sliding-2048 RoPE / Full NoPE): Centered (1+w) RMSNorm, QKV/Gate LoRA (Philox4x-7r >=16M), Fused Weightless QK-Norm + qk_scale(3.87) + RoPE/NoPE, Direct FA3 CUDA Op, Fused Sigmoid Output Gate, Fused Centered RMSNorm + Residual Add, 1-Pass Recompute-GLU + Philox4x-7r LoRA down_proj.

       - Qwen3-4B (opt-hf): Streaming Parquet -> C Byte-Level BPE -> C BFD Packer -> 36 Dense Full-FT Layers: Native F.rms_norm (w=2560), Fused 128-wide QK-Norm + RoPE, Direct FA3 CUDA Op, Recompute-GLU Dense down_proj.

       - CPU Data-Processing tracks (Mistral, Gemma, gpt-oss, Nemotron): Parquet Page Streaming & Pre-Decode -> Tokenizer Backend Parity Gate -> C Byte-Level BPE (or Equal-Byte SentencePiece on Gemma) + Huge-Page Merge Cache -> C Best-Fit-Decreasing Packer -> Zero-Copy Arrow Staging.

     * Stage 4: Output Head & Optimizer (Chunked Fused Linear CE / MuseHeadTransform -> AdamWBF16 + Deferred Clip).

   - Every node displays its exact technical name, shape/dimension note, speedup/memory tag, and badge ("UNIQUE", "SHARED", or "STOCK").

   - CLICK-TO-ZOOM BEHAVIOR: Clicking any block smoothly zooms/transitions the left pane into a Detailed Block Inspector (with a "<- Back to Diagram" button and a compact horizontal mini-map pill strip to switch sibling blocks in one click). The zoomed inspector shows:

     * Status badge + exact file path(s) + line delta

     * Visual Before -> After launch/memory breakdown card

     * Technical explanation of what it does and why it is faster

     * Parity checks and exact fallback guards

2. RIGHT PANE (~56% width) — Real Scrollable Code & Diff Viewer:

   - Automatically syncs to the clicked block's file(s) and smoothly scrolls to the block's focusLine / highlighted diff hunk while remaining 100% freely scrollable across the entire file.

   - Multi-file tab bar when a block touches multiple files (e.g. kernel + model family patch).

   - Mode toggle: "Diff vs 71fadc48" (unified diff highlighting green '+' and red '-' lines) AND "Full File" (syntax-highlighted full source with line numbers and emerald highlight bars on modified/added line ranges).

   - Quick "Jump to changes" button, inline code search, copy path button, and external GitHub link to https://github.com/James-Begin/halo/blob/<branch>/<path>#L<line>.



BELOW-THE-FOLD COMPLETE STANDALONE WRITEUP (rendered on EVERY /opt-* route so each route is a complete rubric-compliant standalone writeup):

1. Executive KPI Strip (Baseline, Head, Speedup, Peak VRAM / OOM Unlock, Repeats/Seed, 7/7 Kit Checks PASS).

2. Interactive Benchmark Charts (Recharts): toggle between Throughput (Base vs Head), Speedup Ratio (x), and Peak VRAM (GiB, showing Base OOM vs Head Fit at 8k/16k), plus full exact numerical table with every sweep point and check.

3. Unique vs Shared Attribution Table (clear anti-duplication credit).

4. How to Reproduce (copyable compare.py command, hardware, cold-start time) & Exact Package Versions (Python 3.12.3, PyTorch 2.11.0+cu130, Triton 3.6.0, Liger 0.8.4, PEFT 0.22.0, Transformers 5.24.1, Accelerate 1.11.0, TRL 1.14.2, Datasets 5.0.1, Tokenizers 0.23.1, PyArrow 24.0.0).

5. Limits & Fallbacks section.

6. "Platforms used" section (exact heading) with disclosure table for Modal (Sandboxes + Volume v2), Lovable (this interactive writeup & Halo X-Ray explorer), Google Cloud (a3-highgpu-1g 1x H100 final 3-repeat runs, n2-standard-16 CPU pytest), AWS (c7a.8xlarge 16-CPU runs), and HuggingFace Jobs.



IMPORTANT CODE ARCHITECTURE:

Keep ALL data cleanly separated in typed TypeScript modules under src/data/:

- src/data/types.ts (TrackData, PipelineStage, ArchitectureNode, BenchmarkPoint, CodeFileData with fullContent, diffContent, highlightedRanges, focusLine)

- src/data/tracks.ts

- src/data/benchmarks.ts

- src/data/codeFiles.ts (keyed by "<branch>:<filepath>", clean map so full verbatim repository source files and unified diffs can be synced directly via GitHub).

Also add a lightweight custom syntax highlighter (Python + C) and unified diff renderer with smooth scroll-to-line via ref so large 1,000+ line source files scroll smoothly with zero lag.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/7458507f-fee8-4586-97ee-686b792ec0f4).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```

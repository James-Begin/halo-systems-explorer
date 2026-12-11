import type { KeyboardEvent } from "react";
import type { Badge, TrackData } from "@/data/types";

interface BlockProps {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  title: string;
  sub?: string;
  metric?: string;
  badge: Badge;
  selected?: boolean;
  onSelect: (id: string) => void;
}

const STYLE: Record<Badge, { fill: string; stroke: string; dash?: string; title: string; accent: string }> = {
  UNIQUE: { fill: "#F2FAF5", stroke: "#1E6F43", title: "#111827", accent: "#166534" },
  SHARED: { fill: "#FDF9F0", stroke: "#B45309", dash: "4 2.5", title: "#111827", accent: "#92400E" },
  STOCK: { fill: "#FFFFFF", stroke: "#CBD5E1", dash: "2.5 2.5", title: "#475569", accent: "#64748B" },
};

function Block({ id, x, y, w, h, title, sub, metric, badge, selected, onSelect }: BlockProps) {
  const s = STYLE[badge];
  const stroke = selected ? "#1E40AF" : s.stroke;
  const fill = selected ? "#EEF3FF" : s.fill;
  const onKeyDown = (e: KeyboardEvent<SVGGElement>) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onSelect(id);
    }
  };
  const midY = sub ? y + h * 0.41 : y + h * 0.54;
  return (
    <g
      role="button"
      tabIndex={0}
      aria-label={`${title}${sub ? `, ${sub}` : ""}`}
      onClick={() => onSelect(id)}
      onKeyDown={onKeyDown}
      className="cursor-pointer outline-none group"
    >
      <rect
        x={x}
        y={y}
        width={w}
        height={h}
        rx={3}
        fill={fill}
        stroke={stroke}
        strokeWidth={selected ? 1.8 : 1.15}
        strokeDasharray={selected ? undefined : s.dash}
      />
      <text
        x={x + 10}
        y={midY}
        fontSize={11.5}
        fontWeight={600}
        fill={selected ? "#1E3A8A" : s.title}
        fontFamily="var(--font-sans)"
      >
        {title}
      </text>
      {sub ? (
        <text x={x + 10} y={y + h - 8} fontSize={9.5} fill="#535A6B" fontFamily="var(--font-mono)">
          {sub}
        </text>
      ) : null}
      {metric ? (
        <text
          x={x + w - 9}
          y={midY}
          textAnchor="end"
          fontSize={9.5}
          fontWeight={500}
          fill={selected ? "#1E40AF" : s.accent}
          fontFamily="var(--font-mono)"
        >
          {metric}
        </text>
      ) : null}
    </g>
  );
}

function Wire({ d, dashed = false, color = "#64748B", arrow = true }: { d: string; dashed?: boolean; color?: string; arrow?: boolean }) {
  return (
    <path
      d={d}
      fill="none"
      stroke={color}
      strokeWidth={1.1}
      strokeDasharray={dashed ? "3 2.5" : undefined}
      markerEnd={arrow ? "url(#arrow-ink)" : undefined}
    />
  );
}

function SumNode({ cx, cy }: { cx: number; cy: number }) {
  return (
    <g aria-hidden>
      <circle cx={cx} cy={cy} r={8} fill="#FFFFFF" stroke="#1E40AF" strokeWidth={1.15} />
      <line x1={cx - 4} y1={cy} x2={cx + 4} y2={cy} stroke="#1E40AF" strokeWidth={1.15} />
      <line x1={cx} y1={cy - 4} x2={cx} y2={cy + 4} stroke="#1E40AF" strokeWidth={1.15} />
    </g>
  );
}

function InklingSchematic({ activeId, onSelect }: { activeId?: string; onSelect: (id: string) => void }) {
  return (
    <svg viewBox="0 0 540 726" className="block h-auto w-full select-none" role="img" aria-label="Inkling-2-Mini architecture schematic">
      <defs>
        <marker id="arrow-ink" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="5.5" markerHeight="5.5" orient="auto-start-reverse">
          <path d="M0.5 1 L7 4 L0.5 7" fill="none" stroke="#64748B" strokeWidth="1.2" />
        </marker>
      </defs>

      {/* Stage 1 + 2: Data & Step Loop */}
      <text x={16} y={18} fontSize={10.5} fontWeight={500} fill="#535A6B" fontFamily="var(--font-sans)">
        Input &amp; host dispatch
      </text>
      <Block id="data-upstream" x={16} y={26} w={156} h={42} title="UltraChat packed" sub="<= 65,536 tok" badge="STOCK" selected={activeId === "data-upstream"} onSelect={onSelect} />
      <Block id="module-walks" x={188} y={26} w={162} h={42} title="Flat module walks" sub="module_walks.py" metric="+3.2%" badge="SHARED" selected={activeId === "module-walks"} onSelect={onSelect} />
      <Block id="cached-launch" x={366} y={26} w={158} h={42} title="@cached_launch" sub="11.4 -> 8.9 us" metric="+3.5-5.2%" badge="UNIQUE" selected={activeId === "cached-launch"} onSelect={onSelect} />
      <Wire d="M172 47 L186 47" />
      <Wire d="M350 47 L364 47" dashed />
      <Wire d="M269 68 L269 92" />

      {/* Decoder frame */}
      <rect x={16} y={94} width={508} height={514} rx={4} fill="#FAFBFD" stroke="#D5DBE5" strokeWidth={1} />
      <text x={28} y={113} fontSize={11} fontWeight={600} fill="#14171F" fontFamily="var(--font-sans)">
        Inkling-2-Mini decoder block
      </text>
      <text x={512} y={113} textAnchor="end" fontSize={9.5} fill="#535A6B" fontFamily="var(--font-mono)">
        24 layers (6-17 looped 3x = 48 calls/fwd)
      </text>

      {/* Token Embedding */}
      <Block id="embed" x={58} y={126} w={420} h={36} title="Token embedding" sub="frozen bf16" badge="STOCK" selected={activeId === "embed"} onSelect={onSelect} />
      <Wire d="M268 162 L268 182" />

      {/* x3 Loop Bracket around layers 6-17 */}
      <path d="M488 186 L502 186 L502 586 L488 586" fill="none" stroke="#1E40AF" strokeWidth={1.1} strokeDasharray="3 2" />
      <text x={511} y={388} textAnchor="middle" fontSize={9.5} fontWeight={500} fill="#1E40AF" fontFamily="var(--font-mono)" transform="rotate(90 511 388)">
        layers 6-17 repeated 3x (48 calls)
      </text>

      {/* Residual bypass rail */}
      <path d="M58 206 L34 206 L34 480 L48 480" fill="none" stroke="#1E40AF" strokeWidth={1.1} />
      <circle cx={58} cy={206} r={2.5} fill="#1E40AF" />
      <SumNode cx={58} cy={480} />

      {/* Block Attention Residual */}
      <Block id="block-residual" x={76} y={184} w={402} h={46} title="Block attention residual" sub="fused_inkling2.py · coeffs derived in dx kernel" metric="-1,400 launches" badge="UNIQUE" selected={activeId === "block-residual"} onSelect={onSelect} />
      <Wire d="M180 230 L180 250" />
      <Wire d="M368 230 L368 250" />

      {/* Parallel Short Conv + LoRA Projections */}
      <Block id="short-conv" x={76} y={252} w={194} h={56} title="Static & dynamic conv" sub="short 1-D causal · hd<=256" badge="UNIQUE" selected={activeId === "short-conv"} onSelect={onSelect} />
      <Block id="lora" x={282} y={252} w={196} h={56} title="QKV / O LoRA (r16)" sub="addmm_ + folded bwd alpha" badge="SHARED" selected={activeId === "lora"} onSelect={onSelect} />
      <Wire d="M173 308 L173 324 L240 324 L240 338" />
      <Wire d="M380 308 L380 324 L310 324 L310 338" />

      {/* Triton FA2 */}
      <Block id="fa2" x={76} y={340} w={402} h={56} title="Triton FlashAttention-2 (sinks + rel-bias)" sub="inkling2_flash_attn.py · 1 launch all rows, atomic-free d_bias" metric="3.17x at 1k x6" badge="UNIQUE" selected={activeId === "fa2"} onSelect={onSelect} />
      <Wire d="M277 396 L277 416" />

      {/* Message Gate */}
      <Block id="message-gate" x={76} y={418} w={402} h={52} title="Message residual & dual-RMSNorm gate" sub="fused_dual_rms_norm_cat · tanh mix · sigmoid gate" badge="UNIQUE" selected={activeId === "message-gate"} onSelect={onSelect} />
      <Wire d="M277 470 L277 480 L68 480" arrow={false} />
      <Wire d="M277 480 L277 506" />

      {/* Second residual rail around MoE */}
      <path d="M58 488 L34 488 L34 576 L48 576" fill="none" stroke="#1E40AF" strokeWidth={1.1} />
      <SumNode cx={58} cy={576} />

      {/* 128-Expert MoE + Softcapped SwiGLU */}
      <Block id="moe" x={76} y={508} w={402} h={62} title="128-expert MoE + softcapped SwiGLU" sub="fused_glu.py (_SOFTCAPPED_SILU=3) · gate_cap=4, up_cap=25" metric="8k/16k fit" badge="UNIQUE" selected={activeId === "moe"} onSelect={onSelect} />
      <Wire d="M277 570 L277 576 L68 576" arrow={false} />
      <Wire d="M268 570 L268 630" />

      {/* Stage 4: Head & Optimizer */}
      <text x={16} y={626} fontSize={10.5} fontWeight={500} fill="#535A6B" fontFamily="var(--font-sans)">
        Output head &amp; optimizer
      </text>
      <Block id="ce" x={16} y={634} w={248} h={52} title="Chunked fused linear CE" sub="<= 1 GiB supervised chunks" badge="SHARED" selected={activeId === "ce"} onSelect={onSelect} />
      <Block id="adamw" x={280} y={634} w={244} h={52} title="AdamWBF16 + deferred clip" sub="sm_90 multi-tensor · 240/240" badge="SHARED" selected={activeId === "adamw"} onSelect={onSelect} />
      <Wire d="M264 660 L278 660" />

      <text x={16} y={710} fontSize={10} fill="#64748B" fontFamily="var(--font-sans)">
        Click any block to inspect its before/after mechanics and open its real diff on the right.
      </text>
    </svg>
  );
}

function MetaSchematic({ activeId, onSelect }: { activeId?: string; onSelect: (id: string) => void }) {
  return (
    <svg viewBox="0 0 540 782" className="block h-auto w-full select-none" role="img" aria-label="Muse-Glimmer-30B architecture schematic">
      <defs>
        <marker id="arrow-ink" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="5.5" markerHeight="5.5" orient="auto-start-reverse">
          <path d="M0.5 1 L7 4 L0.5 7" fill="none" stroke="#64748B" strokeWidth="1.2" />
        </marker>
      </defs>

      <text x={16} y={18} fontSize={10.5} fontWeight={500} fill="#535A6B" fontFamily="var(--font-sans)">
        Input &amp; host dispatch
      </text>
      <Block id="data-upstream" x={16} y={26} w={156} h={42} title="UltraChat packed" sub="<= 65,536 tok" badge="STOCK" selected={activeId === "data-upstream"} onSelect={onSelect} />
      <Block id="module-walks" x={188} y={26} w={162} h={42} title="Flat module walks" sub="module_walks.py" metric="+1.9%" badge="SHARED" selected={activeId === "module-walks"} onSelect={onSelect} />
      <Block id="cached-launch" x={366} y={26} w={158} h={42} title="@cached_launch" sub="triton_launch.py" metric="+5.3%" badge="SHARED" selected={activeId === "cached-launch"} onSelect={onSelect} />
      <Wire d="M172 47 L186 47" />
      <Wire d="M350 47 L364 47" dashed />
      <Wire d="M269 68 L269 90" />

      {/* Decoder frame */}
      <rect x={16} y={92} width={508} height={560} rx={4} fill="#FAFBFD" stroke="#D5DBE5" strokeWidth={1} />
      <text x={28} y={111} fontSize={11} fontWeight={600} fill="#14171F" fontFamily="var(--font-sans)">
        Muse-Glimmer-30B text decoder
      </text>
      {/* 3:1 Sliding RoPE / Full NoPE cadence strip */}
      <g aria-label="3 to 1 Sliding RoPE to Full NoPE layer cadence">
        {[0, 1, 2, 3].map((i) => (
          <g key={i} transform={`translate(${332 + i * 44}, 99)`}>
            <rect width={40} height={16} rx={2} fill={i === 3 ? "#EEF3FF" : "#F1F5F9"} stroke={i === 3 ? "#1E40AF" : "#CBD5E1"} strokeWidth={0.9} />
            <text x={20} y={11.5} textAnchor="middle" fontSize={8.5} fill={i === 3 ? "#1E40AF" : "#475569"} fontFamily="var(--font-mono)">
              {i === 3 ? "NoPE" : "S2k"}
            </text>
          </g>
        ))}
        <text x={516} y={110} textAnchor="end" fontSize={8.5} fill="#64748B" fontFamily="var(--font-mono)">
          x13
        </text>
      </g>

      <Block id="embed" x={58} y={124} w={450} h={34} title="Token embedding + weightless norm" sub="hidden=6656 · frozen bf16" badge="STOCK" selected={activeId === "embed"} onSelect={onSelect} />
      <Wire d="M283 158 L283 174" />

      {/* Residual rail 1 (Attention) */}
      <path d="M58 188 L34 188 L34 494 L48 494" fill="none" stroke="#1E40AF" strokeWidth={1.1} />
      <circle cx={58} cy={188} r={2.5} fill="#1E40AF" />
      <SumNode cx={58} cy={494} />

      <Block id="rmsnorm" x={76} y={176} w={432} h={42} title="Centered (1 + w) RMSNorm & F.rms_norm" sub="fused_muse_glimmer.py · DTensor eager guard" badge="UNIQUE" selected={activeId === "rmsnorm"} onSelect={onSelect} />
      <Wire d="M235 218 L235 234" />
      <Wire d="M438 218 L438 416" dashed />

      {/* Q/K/V LoRA + QK-Norm/RoPE + FA3 on left branch; Output Gate bypass on right */}
      <Block id="lora" x={76} y={236} w={322} h={46} title="Q / K / V / O LoRA (r64, Philox4x-7r)" sub="fused_lora.py · seed-only dropout >= 16M" metric="728 params" badge="UNIQUE" selected={activeId === "lora"} onSelect={onSelect} />
      <Wire d="M237 282 L237 298" />

      <Block id="qknorm" x={76} y={300} w={322} h={48} title="Fused weightless QK-norm + 3.87x + RoPE" sub="qk_norm_rope.py · 1 launch, skips NoPE" metric="+8.9% 1k" badge="UNIQUE" selected={activeId === "qknorm"} onSelect={onSelect} />
      <Wire d="M237 348 L237 364" />

      <Block id="fa3" x={76} y={366} w={322} h={44} title="Direct FA3 CUDA op" sub="fa3_launch.py · skips torch.library" metric="-0.4 ms/call" badge="SHARED" selected={activeId === "fa3"} onSelect={onSelect} />
      <Wire d="M237 410 L237 424" />

      <text x={450} y={322} textAnchor="middle" fontSize={9} fill="#64748B" fontFamily="var(--font-mono)" transform="rotate(90 450 322)">
        self_attn.gate_proj (unadapted)
      </text>

      <Block id="gate" x={76} y={426} w={432} h={42} title="Fused sigmoid output gate" sub="sigmoid(gate) * attn_out -> o_proj" badge="UNIQUE" selected={activeId === "gate"} onSelect={onSelect} />
      <Wire d="M283 468 L283 482" />

      <Block id="norm-add" x={76} y={484} w={432} h={44} title="Fused centered RMSNorm + residual add" sub="post-attn & post-MLP sandwich norm (104x/fwd)" badge="UNIQUE" selected={activeId === "norm-add"} onSelect={onSelect} />
      <Wire d="M76 506 L68 506" arrow={false} />
      <Wire d="M283 528 L283 552" />

      {/* Residual rail 2 (MLP) */}
      <path d="M58 504 L34 504 L34 622 L48 622" fill="none" stroke="#1E40AF" strokeWidth={1.1} />
      <SumNode cx={58} cy={622} />

      <Block id="glu" x={76} y={554} w={432} h={64} title="1-pass recompute-GLU + Philox4x-7r down_proj" sub="fused_glu.py · inter=19968 · 2,929 GB/s on H200" metric="3.46 -> 1.73 GiB" badge="UNIQUE" selected={activeId === "glu"} onSelect={onSelect} />
      <Wire d="M283 618 L283 680" />

      {/* Output head & optimizer */}
      <text x={16} y={676} fontSize={10.5} fontWeight={500} fill="#535A6B" fontFamily="var(--font-sans)">
        Output head &amp; optimizer
      </text>
      <Block id="muse-head" x={16} y={684} w={156} h={52} title="MuseHeadTransform" sub="0.196x, cap 20" badge="STOCK" selected={activeId === "muse-head"} onSelect={onSelect} />
      <Block id="ce" x={186} y={684} w={164} h={52} title="Chunked fused CE" sub="<= 1 GiB chunks" badge="SHARED" selected={activeId === "ce"} onSelect={onSelect} />
      <Block id="adamw" x={364} y={684} w={160} h={52} title="AdamWBF16 + clip" sub="728/728 updates" badge="SHARED" selected={activeId === "adamw"} onSelect={onSelect} />
      <Wire d="M172 710 L184 710" />
      <Wire d="M350 710 L362 710" />

      <text x={16} y={764} fontSize={10} fill="#64748B" fontFamily="var(--font-sans)">
        Click any block to inspect its before/after mechanics and open its real diff on the right.
      </text>
    </svg>
  );
}

function HfSchematic({ activeId, onSelect }: { activeId?: string; onSelect: (id: string) => void }) {
  return (
    <svg viewBox="0 0 540 778" className="block h-auto w-full select-none" role="img" aria-label="Qwen3-4B end-to-end CPU and GPU optimization schematic">
      <defs>
        <marker id="arrow-ink" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="5.5" markerHeight="5.5" orient="auto-start-reverse">
          <path d="M0.5 1 L7 4 L0.5 7" fill="none" stroke="#64748B" strokeWidth="1.2" />
        </marker>
      </defs>

      {/* Phase I: 16-CPU Pipeline */}
      <rect x={16} y={12} width={508} height={240} rx={4} fill="#FAFBFD" stroke="#D5DBE5" strokeWidth={1} />
      <text x={28} y={31} fontSize={11} fontWeight={600} fill="#14171F" fontFamily="var(--font-sans)">
        Phase 1 — 16-CPU data &amp; tokenization pipeline
      </text>
      <text x={512} y={31} textAnchor="end" fontSize={9.5} fill="#166534" fontFamily="var(--font-mono)">
        67.28x bake · 16.01x tok
      </text>

      <Block id="parquet" x={28} y={42} w={236} h={46} title="Parquet page streaming" sub="parquet_pages.py · 16w prefetch" badge="UNIQUE" selected={activeId === "parquet"} onSelect={onSelect} />
      <Block id="parity-gate" x={276} y={42} w={236} h={46} title="C compile & HF parity gate" sub="0 / 1,112,064 Unicode diffs" badge="UNIQUE" selected={activeId === "parity-gate"} onSelect={onSelect} />
      <Wire d="M146 88 L146 104 L240 104 L240 114" />
      <Wire d="M394 88 L394 104 L300 104 L300 114" />

      <Block id="tokenize" x={28} y={116} w={484} h={48} title="C byte-level BPE encoder" sub="byte_level_bpe.c · huge-page merge & piece caches" metric="57.3M tok/s" badge="UNIQUE" selected={activeId === "tokenize"} onSelect={onSelect} />
      <Wire d="M146 164 L146 180" />
      <Wire d="M394 164 L394 180" />

      <Block id="packer" x={28} y={182} w={236} h={54} title="C BFD packer (bfd_pack)" sub="93-line C · O(N) bitmask FIFO" badge="UNIQUE" selected={activeId === "packer"} onSelect={onSelect} />
      <Block id="arrow" x={276} y={182} w={236} h={54} title="Zero-copy Arrow staging" sub="direct shards · no datasets.map" metric="0.474 s" badge="UNIQUE" selected={activeId === "arrow"} onSelect={onSelect} />
      <Wire d="M264 209 L274 209" />

      {/* Handoff into Step Loop */}
      <Wire d="M270 252 L270 274" />
      <Block id="module-walks" x={16} y={276} w={508} h={42} title="Flat module walks (step loop)" sub="module_walks.py · train(), zero_grad(), _clip_grad_norm()" metric="+1.9% 1k" badge="UNIQUE" selected={activeId === "module-walks"} onSelect={onSelect} />
      <Wire d="M270 318 L270 338" />

      {/* Phase II: 36-Layer Qwen3-4B Decoder */}
      <rect x={16} y={340} width={508} height={316} rx={4} fill="#FAFBFD" stroke="#D5DBE5" strokeWidth={1} />
      <text x={28} y={359} fontSize={11} fontWeight={600} fill="#14171F" fontFamily="var(--font-sans)">
        Phase 2 — Qwen3-4B full fine-tune decoder
      </text>
      <text x={512} y={359} textAnchor="end" fontSize={9.5} fill="#535A6B" fontFamily="var(--font-mono)">
        36 dense layers · no GC · 1x H100
      </text>

      <Block id="embed" x={58} y={370} w={450} h={34} title="Token embedding" sub="ids -> 2560 (full fine-tune)" badge="STOCK" selected={activeId === "embed"} onSelect={onSelect} />
      <Wire d="M283 404 L283 418" />

      {/* Attention residual rail */}
      <path d="M58 436 L34 436 L34 570 L48 570" fill="none" stroke="#1E40AF" strokeWidth={1.1} />
      <circle cx={58} cy={436} r={2.5} fill="#1E40AF" />
      <SumNode cx={58} cy={570} />

      <Block id="rmsnorm" x={76} y={420} w={432} h={42} title="Native F.rms_norm (w = 2560)" sub="qwen3.py · ~1/3 host time of Liger" metric="122 -> 111 ms" badge="UNIQUE" selected={activeId === "rmsnorm"} onSelect={onSelect} />
      <Wire d="M283 462 L283 476" />

      <Block id="qknorm" x={76} y={478} w={432} h={42} title="Fused 128-wide QK-norm + RoPE" sub="qk_norm_rope.py · llama-mode rounding, 1 launch" metric="111 -> 95 ms" badge="UNIQUE" selected={activeId === "qknorm"} onSelect={onSelect} />
      <Wire d="M283 520 L283 534" />

      <Block id="fa3" x={76} y={536} w={432} h={42} title="Direct FA3 CUDA op" sub="fa3_launch.py · skips flash_attn_interface" metric="136 -> 123 ms" badge="UNIQUE" selected={activeId === "fa3"} onSelect={onSelect} />
      <Wire d="M76 570 L68 570" arrow={false} />
      <Wire d="M283 578 L283 594" />

      {/* MLP residual rail */}
      <path d="M58 578 L34 578 L34 624 L48 624" fill="none" stroke="#1E40AF" strokeWidth={1.1} />
      <SumNode cx={58} cy={624} />

      <Block id="glu" x={76} y={596} w={432} h={46} title="Recompute-GLU dense down_proj" sub="fused_lora.py · recomputes act in-place over d_act" metric="78.4 -> 62.7 GiB" badge="UNIQUE" selected={activeId === "glu"} onSelect={onSelect} />
      <Wire d="M270 656 L270 682" />

      {/* Head & Optimizer */}
      <text x={16} y={678} fontSize={10.5} fontWeight={500} fill="#535A6B" fontFamily="var(--font-sans)">
        Output head &amp; optimizer (credited on opt-hf)
      </text>
      <Block id="ce" x={16} y={686} w={248} h={52} title="Chunked fused linear CE" sub="<= 1 GiB supervised chunks" badge="UNIQUE" selected={activeId === "ce"} onSelect={onSelect} />
      <Block id="adamw" x={280} y={686} w={244} h={52} title="AdamWBF16 + deferred clip" sub="sm_90 multi-tensor · 398/398" badge="UNIQUE" selected={activeId === "adamw"} onSelect={onSelect} />
      <Wire d="M264 712 L278 712" />

      <text x={16} y={762} fontSize={10} fill="#64748B" fontFamily="var(--font-sans)">
        Click any CPU or GPU block to inspect its mechanics and open the real diff on the right.
      </text>
    </svg>
  );
}

function CpuSchematic({ track, activeId, onSelect }: { track: TrackData; activeId?: string; onSelect: (id: string) => void }) {
  const sp = track.id === "gemma";
  return (
    <svg viewBox="0 0 540 584" className="block h-auto w-full select-none" role="img" aria-label={`${track.model} 16-CPU data processing pipeline schematic`}>
      <defs>
        <marker id="arrow-ink" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="5.5" markerHeight="5.5" orient="auto-start-reverse">
          <path d="M0.5 1 L7 4 L0.5 7" fill="none" stroke="#64748B" strokeWidth="1.2" />
        </marker>
      </defs>

      <rect x={16} y={14} width={508} height={440} rx={4} fill="#FAFBFD" stroke="#D5DBE5" strokeWidth={1} />
      <text x={28} y={34} fontSize={11} fontWeight={600} fill="#14171F" fontFamily="var(--font-sans)">
        Cold-start 16-CPU raw-text bake ({track.model.split("/").pop()})
      </text>
      <text x={512} y={34} textAnchor="end" fontSize={9.5} fill="#92400E" fontFamily="var(--font-mono)">
        {track.headline}
      </text>

      {/* Parallel start annotation */}
      <text x={146} y={54} textAnchor="middle" fontSize={9.5} fill="#535A6B" fontFamily="var(--font-mono)">
        Parallel I/O prefetch
      </text>
      <text x={394} y={54} textAnchor="middle" fontSize={9.5} fill="#535A6B" fontFamily="var(--font-mono)">
        Background child build + check
      </text>

      <Block id="parquet" x={28} y={62} w={236} h={64} title="Parquet page streaming" sub="parquet_pages.py · mmap 16w" metric="overlapped" badge="SHARED" selected={activeId === "parquet"} onSelect={onSelect} />
      <Block id="parity-gate" x={276} y={62} w={236} h={64} title="LaunchLibrary & parity gate" sub="unicode_classes.h · HF child probe" metric="0 diffs" badge="SHARED" selected={activeId === "parity-gate"} onSelect={onSelect} />

      {/* Convergence wires */}
      <Wire d="M146 126 L146 150 L240 150 L240 166" />
      <Wire d="M394 126 L394 150 L300 150 L300 166" />

      <Block
        id="tokenize"
        x={28}
        y={168}
        w={484}
        h={66}
        title={sp ? "C SentencePiece-BPE encoder (encode_spm)" : "C byte-level BPE encoder (encode_piece)"}
        sub={sp ? "byte_level_bpe.c · SPLIT_NONE + byte fallback · huge-page cache" : "byte_level_bpe.c · 16 threads · huge-page merge & piece caches"}
        metric={track.pill}
        badge="SHARED"
        selected={activeId === "tokenize"}
        onSelect={onSelect}
      />
      <Wire d="M270 234 L270 260" />

      <Block
        id="packer"
        x={28}
        y={262}
        w={484}
        h={66}
        title="C best-fit-decreasing packer (bfd_pack)"
        sub="document_packing.c (93 lines) · counting sort + uint64 bitmask FIFO"
        metric="exact order"
        badge="SHARED"
        selected={activeId === "packer"}
        onSelect={onSelect}
      />
      <Wire d="M270 328 L270 354" />

      <Block
        id="arrow"
        x={28}
        y={356}
        w={484}
        h={64}
        title="Streaming zero-copy Arrow staging"
        sub="parquet_text.py · packed int32 buffers -> final Arrow shards"
        metric="bit-exact SHA256"
        badge="SHARED"
        selected={activeId === "arrow"}
        onSelect={onSelect}
      />

      <Wire d="M270 454 L270 480" />
      <Block id="downstream" x={16} y={482} w={508} h={52} title="Downstream training loop, decoder & optimizer" sub="untouched on this 16-CPU branch" badge="STOCK" selected={activeId === "downstream"} onSelect={onSelect} />

      <text x={16} y={562} fontSize={10} fill="#64748B" fontFamily="var(--font-sans)">
        Click any pipeline stage to inspect its before/after mechanics and open its real source diff on the right.
      </text>
    </svg>
  );
}

export function ArchitectureDiagram({
  track,
  activeId,
  onSelect,
}: {
  track: TrackData;
  activeId?: string;
  onSelect: (id: string) => void;
}) {
  return (
    <div className="p-3">
      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 border-b pb-2 text-xs text-muted-foreground">
        <span className="font-medium text-foreground">Figure 1. Interactive architecture schematic</span>
        <span className="flex items-center gap-3 text-[11px]">
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-3.5 rounded-[2px] border border-[#1E6F43] bg-[#F2FAF5]" />
            Track-specific
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-3.5 rounded-[2px] border border-dashed border-[#B45309] bg-[#FDF9F0]" />
            Shared
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-3.5 rounded-[2px] border border-dashed border-[#CBD5E1] bg-white" />
            Base
          </span>
        </span>
      </div>
      {track.id === "inkling" ? (
        <InklingSchematic activeId={activeId} onSelect={onSelect} />
      ) : track.id === "meta" ? (
        <MetaSchematic activeId={activeId} onSelect={onSelect} />
      ) : track.id === "hf" ? (
        <HfSchematic activeId={activeId} onSelect={onSelect} />
      ) : (
        <CpuSchematic track={track} activeId={activeId} onSelect={onSelect} />
      )}
    </div>
  );
}

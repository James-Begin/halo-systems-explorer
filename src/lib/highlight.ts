import type { CodeLanguage } from "@/data/types";

/** Lightweight tokenizer for the code viewer: Python and C, one regex pass over the whole file. */
export type TokType = "kw" | "str" | "num" | "com" | "fn" | "dec" | "bi" | "pp" | "";
export interface Tok {
  t: TokType;
  v: string;
}

const PY_KW = new Set(
  "False None True and as assert async await break class continue def del elif else except finally for from global if import in is lambda nonlocal not or pass raise return try while with yield match case self cls".split(
    " ",
  ),
);
const PY_BI = new Set(
  "int float str bool bytes list dict set tuple range len print isinstance getattr setattr hasattr enumerate zip map filter sorted sum min max abs any all open super type object property staticmethod classmethod Exception ValueError TypeError RuntimeError KeyError torch nn np".split(
    " ",
  ),
);
const C_KW = new Set(
  "auto break case const continue default do else enum extern for goto if inline register restrict return sizeof static struct switch typedef union volatile while NULL".split(
    " ",
  ),
);
const C_BI = new Set(
  "void char short int long float double signed unsigned size_t ssize_t uint8_t uint16_t uint32_t uint64_t int8_t int16_t int32_t int64_t bool PyObject Py_ssize_t".split(
    " ",
  ),
);

const NUM = String.raw`\b(?:0[xXbBoO][\da-fA-F_]+|\d[\d_]*(?:\.\d+)?(?:[eE][+-]?\d+)?)[uUlLfFj]*\b`;
const PY_RE = new RegExp(
  [
    String.raw`(#[^\n]*)`,
    String.raw`((?:[rbfuRBFU]{1,2})?(?:"""[\s\S]*?"""|'''[\s\S]*?'''|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'))`,
    String.raw`(@[A-Za-z_][\w.]*)`,
    `(${NUM})`,
    String.raw`([A-Za-z_]\w*)`,
    String.raw`([\s\S])`,
  ].join("|"),
  "g",
);
const C_RE = new RegExp(
  [
    String.raw`(\/\/[^\n]*|\/\*[\s\S]*?\*\/)`,
    String.raw`("(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*')`,
    String.raw`(^[ \t]*#[ \t]*\w+)`,
    `(${NUM})`,
    String.raw`([A-Za-z_]\w*)`,
    String.raw`([\s\S])`,
  ].join("|"),
  "gm",
);

function push(lines: Tok[][], t: TokType, v: string) {
  const parts = v.split("\n");
  parts.forEach((part, i) => {
    if (i > 0) lines.push([]);
    if (!part) return;
    const line = lines[lines.length - 1];
    if (!line) return;
    const last = line[line.length - 1];
    if (last && last.t === t) last.v += part;
    else line.push({ t, v: part });
  });
}

export function highlightLines(src: string, lang: CodeLanguage): Tok[][] {
  const lines: Tok[][] = [[]];
  if (lang === "text") {
    push(lines, "", src);
    return lines;
  }
  const py = lang === "python";
  const re = py ? PY_RE : C_RE;
  const kw = py ? PY_KW : C_KW;
  const bi = py ? PY_BI : C_BI;
  re.lastIndex = 0;
  let prevWord = "";
  let m: RegExpExecArray | null;
  while ((m = re.exec(src))) {
    if (m[1] !== undefined) push(lines, "com", m[1]);
    else if (m[2] !== undefined) push(lines, "str", m[2]);
    else if (m[3] !== undefined) push(lines, py ? "dec" : "pp", m[3]);
    else if (m[4] !== undefined) push(lines, "num", m[4]);
    else if (m[5] !== undefined) {
      const w = m[5];
      let t: TokType = "";
      if (kw.has(w)) t = "kw";
      else if (prevWord === "def" || prevWord === "class") t = "fn";
      else if (bi.has(w)) t = "bi";
      else if (src.charCodeAt(re.lastIndex) === 40) t = "fn";
      push(lines, t, w);
      prevWord = w;
    } else if (m[6] !== undefined) push(lines, "", m[6]);
  }
  return lines;
}

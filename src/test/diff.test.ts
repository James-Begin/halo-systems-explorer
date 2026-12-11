import { describe, expect, it } from "vitest";
import { diffStats, parseUnifiedDiff } from "@/lib/diff";
import { highlightLines } from "@/lib/highlight";

const DIFF = `diff --git a/x.py b/x.py
index 1..2 100644
--- a/x.py
+++ b/x.py
@@ -10,4 +10,5 @@ def f():
 a = 1
-b = 2
+b = 3
+c = 4
 return a
`;

describe("parseUnifiedDiff", () => {
  it("numbers old and new lines across a hunk", () => {
    const lines = parseUnifiedDiff(DIFF);
    const body = lines.filter((l) => l.kind !== "meta" && l.kind !== "hunk");
    expect(body.map((l) => [l.kind, l.oldNo, l.newNo])).toEqual([
      ["ctx", 10, 10],
      ["del", 11, undefined],
      ["add", undefined, 11],
      ["add", undefined, 12],
      ["ctx", 12, 13],
    ]);
    expect(diffStats(lines)).toEqual({ added: 2, removed: 1 });
  });
});

describe("highlightLines", () => {
  it("keeps one row per source line, through multi-line strings", () => {
    const src = 'def f(x):\n    """doc\n    more"""\n    return x  # done\n';
    const lines = highlightLines(src, "python");
    expect(lines).toHaveLength(src.split("\n").length);
    expect(lines.map((l) => l.map((t) => t.v).join("")).join("\n")).toBe(src);
    expect(lines[0]?.[0]).toEqual({ t: "kw", v: "def" });
    expect(lines[1]?.some((t) => t.t === "str")).toBe(true);
    expect(lines[3]?.at(-1)?.t).toBe("com");
  });
});

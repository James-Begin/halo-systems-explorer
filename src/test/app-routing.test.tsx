import fs from "node:fs";
import path from "node:path";
import { QueryClient } from "@tanstack/react-query";
import { createRouter, rootRouteId } from "@tanstack/react-router";
import { describe, expect, it } from "vitest";

import { codeFiles, codeKey } from "@/data/codeFiles";
import { tracks } from "@/data/tracks";
import type { CodeFileData } from "@/data/types";
import { routeTree } from "@/routeTree.gen";

describe("App routing and synced code integrity", () => {
  it("matches every overview and track route", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });
    for (const url of ["/", ...tracks.map((t) => t.route)]) {
      const matches = router.matchRoutes(url);
      expect(matches.at(-1)?.routeId, `route ${url}`).not.toBe(rootRouteId);
    }
  });

  it("has synced real branch source and valid focusPattern for every node file", () => {
    const publicDir = path.resolve(process.cwd(), "public");
    const index = JSON.parse(fs.readFileSync(path.join(publicDir, "code/index.json"), "utf8")) as Record<
      string,
      { url: string; synced: boolean }
    >;

    for (const track of tracks) {
      for (const stage of track.stages) {
        for (const node of stage.nodes) {
          for (const [idx, filePath] of node.files.entries()) {
            const key = codeKey(track.branch, filePath);
            expect(codeFiles[key], `missing codeFiles key ${key}`).toBeDefined();
            const entry = index[key];
            expect(entry, `missing public/code/index.json entry ${key}`).toBeDefined();
            expect(entry.synced, `unsynced ${key}`).toBe(true);

            const payload = JSON.parse(
              fs.readFileSync(path.join(publicDir, entry.url.replace(/^\//, "")), "utf8"),
            ) as CodeFileData;
            expect(payload.fullContent.length, `empty source for ${key}`).toBeGreaterThan(50);

            if (node.badge !== "STOCK") {
              expect(payload.diffContent.length, `empty diff for changed file ${key}`).toBeGreaterThan(20);
              expect(payload.highlightedRanges.length, `empty highlightedRanges for ${key}`).toBeGreaterThan(0);
            }
            if (idx === 0 && node.focusPattern) {
              expect(
                payload.fullContent.toLowerCase().includes(node.focusPattern.toLowerCase()),
                `focusPattern "${node.focusPattern}" not found in ${key}`,
              ).toBe(true);
            }
          }
        }
      }
    }
  });
});

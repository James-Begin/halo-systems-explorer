import type { TrackBenchmarks } from "./types";

/**
 * compare.py result.json for every reference row, entered verbatim. Rates are tokens/s/GPU for SFT rows,
 * rows/s for data processing and tokens/s for tokenization. A side that ran out of memory has no rate.
 */
export const RUN = { repeats: 3, seed: 42, checksPassed: 7, checksTotal: 7, modified: false, kitModified: false };
export const H100_GIB = 80;

export const benchmarks: Record<string, TrackBenchmarks> = {
  "inkling": {
    rows: [
      {
        row: "inkling2-mini-sft-lora-1gpu", category: "sft-step-time", unit: "tok/s/GPU", headCommit: "d46ed93b", gain: 2.446, pass: true,
        points: [
          { id: "1kx1", label: "1k x1", base: 1337.7, head: 2173.1, speedup: 1.6246, baseFit: "FIT", headFit: "FIT", baseVram: 53.6, headVram: 51.2, baseLoss: 1.2751, headLoss: 1.2777, counted: true },
          { id: "1kx6", label: "1k x6", base: 2362.7, head: 7495.8, speedup: 3.1726, baseFit: "FIT", headFit: "FIT", baseVram: 75.5, headVram: 59.0, baseLoss: 0.9221, headLoss: 0.9204, counted: true },
          { id: "2kx1", label: "2k x1", base: 2077.9, head: 4298.8, speedup: 2.0688, baseFit: "FIT", headFit: "FIT", baseVram: 58.0, headVram: 53.2, baseLoss: 1.3998, headLoss: 1.4019, counted: true },
          { id: "2kx3", label: "2k x3", base: 2419.8, head: 7159.9, speedup: 2.9589, baseFit: "FIT", headFit: "FIT", baseVram: 75.5, headVram: 59.0, baseLoss: 1.1503, headLoss: 1.1493, counted: true },
          { id: "4kx1", label: "4k x1", base: 2331.8, head: 6470.7, speedup: 2.775, baseFit: "FIT", headFit: "FIT", baseVram: 66.7, headVram: 56.4, baseLoss: 1.213, headLoss: 1.2135, counted: true },
          { id: "8kx1", label: "8k x1", head: 7041.4, baseFit: "OOM", headFit: "FIT", headVram: 62.2, counted: false },
          { id: "16kx1", label: "16k x1", head: 7101.5, baseFit: "OOM", headFit: "FIT", headVram: 75.1, counted: false },
          { id: "32kx1", label: "32k x1", baseFit: "OOM", headFit: "OOM", counted: false },
        ],
      },
    ],
  },
  "meta": {
    rows: [
      {
        row: "muse-glimmer-30b-sft-lora-1gpu", category: "sft-step-time", unit: "tok/s/GPU", headCommit: "7566eaa0", gain: 1.4853, pass: true,
        points: [
          { id: "1kx1", label: "1k x1", base: 1753.2, head: 2675.7, speedup: 1.5262, baseFit: "FIT", headFit: "FIT", baseVram: 61.1, headVram: 59.1, baseLoss: 0.9757, headLoss: 0.9777, counted: true },
          { id: "1kx6", label: "1k x6", base: 2297.7, head: 3398.4, speedup: 1.479, baseFit: "FIT", headFit: "FIT", baseVram: 78.0, headVram: 64.0, baseLoss: 0.8584, headLoss: 0.8593, counted: true },
          { id: "2kx1", label: "2k x1", base: 2070.8, head: 3128.1, speedup: 1.5106, baseFit: "FIT", headFit: "FIT", baseVram: 64.4, headVram: 60.5, baseLoss: 1.1906, headLoss: 1.1923, counted: true },
          { id: "2kx3", label: "2k x3", base: 2282.5, head: 3364.5, speedup: 1.474, baseFit: "FIT", headFit: "FIT", baseVram: 78.0, headVram: 64.0, baseLoss: 1.0262, headLoss: 1.0264, counted: true },
          { id: "4kx1", label: "4k x1", base: 2259.8, head: 3250.3, speedup: 1.4383, baseFit: "FIT", headFit: "FIT", baseVram: 71.2, headVram: 62.5, baseLoss: 1.0681, headLoss: 1.0686, counted: true },
          { id: "8kx1", label: "8k x1", head: 3315.3, baseFit: "OOM", headFit: "FIT", headVram: 65.7, counted: false },
          { id: "16kx1", label: "16k x1", head: 3263.9, baseFit: "OOM", headFit: "FIT", headVram: 73.8, counted: false },
          { id: "32kx1", label: "32k x1", baseFit: "OOM", headFit: "OOM", counted: false },
        ],
      },
    ],
  },
  "hf": {
    rows: [
      {
        row: "qwen3-4b-sft-1gpu", category: "sft-step-time", unit: "tok/s/GPU", headCommit: "e43bcbb5", gain: 1.1355, pass: true,
        points: [
          { id: "1kx1", label: "1k x1", base: 7903.4, head: 11856.9, speedup: 1.5002, baseFit: "FIT", headFit: "FIT", baseVram: 31.5, headVram: 30.8, baseLoss: 2.1129, headLoss: 2.1134, counted: true },
          { id: "1kx12", label: "1k x12", base: 20663.5, head: 21952.2, speedup: 1.0624, baseFit: "FIT", headFit: "FIT", baseVram: 78.4, headVram: 62.7, baseLoss: 1.5809, headLoss: 1.5776, counted: true },
          { id: "2kx1", label: "2k x1", base: 13545.2, head: 16393.8, speedup: 1.2103, baseFit: "FIT", headFit: "FIT", baseVram: 31.8, headVram: 30.8, baseLoss: 2.3348, headLoss: 2.335, counted: true },
          { id: "2kx6", label: "2k x6", base: 19961.4, head: 21152.2, speedup: 1.0597, baseFit: "FIT", headFit: "FIT", baseVram: 78.4, headVram: 62.7, baseLoss: 1.6108, headLoss: 1.6078, counted: true },
          { id: "4kx1", label: "4k x1", base: 16496.1, head: 17738.1, speedup: 1.0753, baseFit: "FIT", headFit: "FIT", baseVram: 41.1, headVram: 37.8, baseLoss: 1.8124, headLoss: 1.8105, counted: true },
          { id: "4kx3", label: "4k x3", base: 18725.9, head: 19769.9, speedup: 1.0558, baseFit: "FIT", headFit: "FIT", baseVram: 78.4, headVram: 62.7, baseLoss: 1.5874, headLoss: 1.5839, counted: true },
          { id: "8kx1", label: "8k x1", base: 16068.8, head: 16854.6, speedup: 1.0489, baseFit: "FIT", headFit: "FIT", baseVram: 59.8, headVram: 50.2, baseLoss: 1.5885, headLoss: 1.5864, counted: true },
          { id: "16kx1", label: "16k x1", head: 14331.4, baseFit: "OOM", headFit: "FIT", headVram: 75.2, counted: false },
          { id: "32kx1", label: "32k x1", baseFit: "OOM", headFit: "OOM", counted: false },
        ],
      },
      {
        row: "qwen3-4b-data-processing-cpu16", category: "data-processing", unit: "rows/s", headCommit: "5dc5aa4b", gain: 67.2785, pass: true,
        points: [
          { id: "whole", label: "whole sample", base: 3135.8, head: 210970.5, speedup: 67.2785, baseFit: "FIT", headFit: "FIT", baseTime: 31.816, headTime: 0.474, counted: true },
        ],
      },
      {
        row: "qwen3-4b-tokenization-cpu16", category: "tokenization", unit: "tok/s", headCommit: "5dc5aa4b", gain: 16.0063, pass: true,
        points: [
          { id: "whole", label: "whole sample", base: 3577451.5, head: 57261762.3, speedup: 16.0063, baseFit: "FIT", headFit: "FIT", baseTime: 29.07, headTime: 1.823, counted: true },
        ],
      },
    ],
  },
  "mistral": {
    rows: [
      {
        row: "mistral-small-4-data-processing-cpu16", category: "data-processing", unit: "rows/s", headCommit: "93d77b62", gain: 63.0127, pass: true,
        points: [
          { id: "whole", label: "whole sample", base: 3369.4, head: 212314.2, speedup: 63.0127, baseFit: "FIT", headFit: "FIT", baseTime: 29.693, headTime: 0.457, counted: true },
        ],
      },
      {
        row: "mistral-small-4-tokenization-cpu16", category: "tokenization", unit: "tok/s", headCommit: "93d77b62", gain: 13.3419, pass: true,
        points: [
          { id: "whole", label: "whole sample", base: 4119141.7, head: 54957030.5, speedup: 13.3419, baseFit: "FIT", headFit: "FIT", baseTime: 25.404, headTime: 1.896, counted: true },
        ],
      },
    ],
  },
  "gemma": {
    rows: [
      {
        row: "gemma4-26b-a4b-data-processing-cpu16", category: "data-processing", unit: "rows/s", headCommit: "20788287", gain: 50.3574, pass: true,
        points: [
          { id: "whole", label: "whole sample", base: 2981.7, head: 150150.2, speedup: 50.3574, baseFit: "FIT", headFit: "FIT", baseTime: 33.407, headTime: 0.666, counted: true },
        ],
      },
      {
        row: "gemma4-26b-a4b-tokenization-cpu16", category: "tokenization", unit: "tok/s", headCommit: "20788287", gain: 8.5657, pass: true,
        points: [
          { id: "whole", label: "whole sample", base: 3411223.0, head: 29219667.2, speedup: 8.5657, baseFit: "FIT", headFit: "FIT", baseTime: 30.349, headTime: 3.561, counted: true },
        ],
      },
    ],
  },
  "gpt-oss": {
    rows: [
      {
        row: "gpt-oss-20b-data-processing-cpu16", category: "data-processing", unit: "rows/s", headCommit: "411a0ee1", gain: 65.2983, pass: true,
        points: [
          { id: "whole", label: "whole sample", base: 3286.3, head: 214592.3, speedup: 65.2983, baseFit: "FIT", headFit: "FIT", baseTime: 31.092, headTime: 0.468, counted: true },
        ],
      },
      {
        row: "gpt-oss-20b-tokenization-cpu16", category: "tokenization", unit: "tok/s", headCommit: "411a0ee1", gain: 13.2978, pass: true,
        points: [
          { id: "whole", label: "whole sample", base: 3727460.0, head: 49566997.7, speedup: 13.2978, baseFit: "FIT", headFit: "FIT", baseTime: 26.559, headTime: 2.027, counted: true },
        ],
      },
    ],
  },
  "nemotron": {
    rows: [
      {
        row: "nemotron-3.5-lightning-data-processing-cpu16", category: "data-processing", unit: "rows/s", headCommit: "d46c16a4", gain: 65.6023, pass: true,
        points: [
          { id: "whole", label: "whole sample", base: 3464.4, head: 227272.7, speedup: 65.6023, baseFit: "FIT", headFit: "FIT", baseTime: 28.865, headTime: 0.443, counted: true },
        ],
      },
      {
        row: "nemotron-3.5-lightning-tokenization-cpu16", category: "tokenization", unit: "tok/s", headCommit: "d46c16a4", gain: 15.2559, pass: true,
        points: [
          { id: "whole", label: "whole sample", base: 4198188.2, head: 64047271.1, speedup: 15.2559, baseFit: "FIT", headFit: "FIT", baseTime: 24.65, headTime: 1.641, counted: true },
        ],
      },
    ],
  },
};

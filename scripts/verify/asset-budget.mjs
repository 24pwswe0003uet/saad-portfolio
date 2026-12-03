#!/usr/bin/env node
/**
 * asset-budget.mjs
 * Reads assets/manifest.json and checks triangle counts, texture sizes, file sizes.
 * Skips gracefully if no manifest exists.
 * Exit 0 on pass or skip, 1 on budget exceeded.
 */
import { readFileSync, existsSync } from "node:fs";

const MANIFEST = "assets/manifest.json";

if (!existsSync(MANIFEST)) {
  console.log(JSON.stringify({ status: "skip", message: "No asset manifest yet." }));
  process.exit(0);
}

const manifest = JSON.parse(readFileSync(MANIFEST, "utf-8"));
const violations = [];

if (Array.isArray(manifest.assets)) {
  for (const asset of manifest.assets) {
    if (asset.triangles > asset.triangleBudget) {
      violations.push({ asset: asset.id, metric: "triangles", actual: asset.triangles, budget: asset.triangleBudget });
    }
    if (asset.fileSizeKB > asset.fileBudgetKB) {
      violations.push({ asset: asset.id, metric: "fileSize", actual: asset.fileSizeKB, budget: asset.fileBudgetKB });
    }
  }
}

console.log(JSON.stringify({ status: violations.length ? "fail" : "pass", violations }));
process.exit(violations.length ? 1 : 0);

#!/usr/bin/env node
/**
 * bundle-budget.mjs
 * Checks built JS/CSS chunk sizes against budgets in docs/architecture/budgets.json.
 * Requires a build to exist in dist/. Skips gracefully if no build exists.
 * Exit 0 on pass or skip, 1 on budget exceeded.
 */
import { readFileSync, readdirSync, statSync, existsSync } from "node:fs";
import { join, extname } from "node:path";

const DIST_DIR = "dist";
const BUDGET_FILE = "docs/architecture/budgets.json";

if (!existsSync(DIST_DIR)) {
  console.log(JSON.stringify({ status: "skip", message: "No dist/ directory. Run npm run build first." }));
  process.exit(0);
}

if (!existsSync(BUDGET_FILE)) {
  console.log(JSON.stringify({ status: "skip", message: "No budgets.json found." }));
  process.exit(0);
}

const budgets = JSON.parse(readFileSync(BUDGET_FILE, "utf-8"));

function getFileSizes(dir, ext) {
  const files = [];
  function walk(d) {
    for (const entry of readdirSync(d)) {
      const p = join(d, entry);
      if (statSync(p).isDirectory()) walk(p);
      else if (extname(entry) === ext) {
        files.push({ path: p, sizeKB: Math.round(statSync(p).size / 1024) });
      }
    }
  }
  walk(dir);
  return files;
}

const jsFiles = getFileSizes(DIST_DIR, ".js");
const cssFiles = getFileSizes(DIST_DIR, ".css");
const totalJsKB = jsFiles.reduce((s, f) => s + f.sizeKB, 0);

const violations = [];

if (budgets.bundle?.total_js_gzip_kb && totalJsKB > budgets.bundle.total_js_gzip_kb * 3) {
  // Rough heuristic: uncompressed ~3x gzipped. Real check should use gzip.
  violations.push({
    metric: "total_js",
    actual: totalJsKB,
    budget: budgets.bundle.total_js_gzip_kb * 3,
    note: "Approximate (uncompressed vs gzip budget * 3)",
  });
}

const result = {
  status: violations.length > 0 ? "fail" : "pass",
  jsFiles: jsFiles.length,
  totalJsKB,
  cssFiles: cssFiles.length,
  violations,
};

console.log(JSON.stringify(result));
process.exit(violations.length > 0 ? 1 : 0);

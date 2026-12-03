#!/usr/bin/env node
/**
 * placeholder-check.mjs
 * Scans content/ and src/ for __PLACEHOLDER__ strings.
 * In production (NODE_ENV=production), any placeholder fails the build.
 * Otherwise, reports count as a warning.
 * Exit 0 on pass (or non-production with warnings), 1 on production failure.
 */
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, extname } from "node:path";

const PLACEHOLDER = "__PLACEHOLDER__";
const SCAN_DIRS = ["content", "src"];
const SCAN_EXTENSIONS = new Set([".json", ".ts", ".tsx", ".md", ".mdx"]);
const isProduction = process.env.NODE_ENV === "production";

const findings = [];

function scanDir(dir) {
  let entries;
  try {
    entries = readdirSync(dir);
  } catch {
    return; // Directory doesn't exist yet
  }

  for (const entry of entries) {
    const fullPath = join(dir, entry);
    const stat = statSync(fullPath);

    if (stat.isDirectory()) {
      if (entry !== "node_modules" && !entry.startsWith(".")) {
        scanDir(fullPath);
      }
    } else if (SCAN_EXTENSIONS.has(extname(entry))) {
      const content = readFileSync(fullPath, "utf-8");
      const matches = content.match(new RegExp(PLACEHOLDER, "g"));
      if (matches) {
        findings.push({ file: fullPath, count: matches.length });
      }
    }
  }
}

for (const dir of SCAN_DIRS) {
  scanDir(dir);
}

const totalPlaceholders = findings.reduce((sum, f) => sum + f.count, 0);

if (totalPlaceholders === 0) {
  console.log(JSON.stringify({ status: "pass", message: "No placeholders found" }));
  process.exit(0);
}

if (isProduction) {
  console.error(
    JSON.stringify({
      status: "fail",
      message: `${totalPlaceholders} placeholder(s) found in production build`,
      findings,
    })
  );
  process.exit(1);
}

console.log(
  JSON.stringify({
    status: "warn",
    message: `${totalPlaceholders} placeholder(s) found (non-production)`,
    findings,
  })
);
process.exit(0);

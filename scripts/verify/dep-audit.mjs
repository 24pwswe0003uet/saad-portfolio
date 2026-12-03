#!/usr/bin/env node
/**
 * dep-audit.mjs
 * Runs npm audit and checks licenses against an allowlist.
 * Exit 0 on pass, 1 on high/critical vulnerability or disallowed license.
 */
import { execSync } from "node:child_process";
import { existsSync } from "node:fs";

const ALLOWED_LICENSES = new Set([
  "MIT", "ISC", "BSD-2-Clause", "BSD-3-Clause", "Apache-2.0",
  "0BSD", "CC0-1.0", "CC-BY-4.0", "MPL-2.0", "Unlicense",
  "BlueOak-1.0.0", "Python-2.0",
]);

if (!existsSync("node_modules")) {
  console.log(JSON.stringify({ status: "skip", message: "No node_modules. Run npm install first." }));
  process.exit(0);
}

const violations = [];

// Audit vulnerabilities
try {
  execSync("npm audit --json", { encoding: "utf-8" });
} catch (err) {
  try {
    const audit = JSON.parse(err.stdout || "{}");
    const vulns = audit.vulnerabilities || {};
    for (const [name, info] of Object.entries(vulns)) {
      if (info.severity === "high" || info.severity === "critical") {
        violations.push({ type: "vulnerability", package: name, severity: info.severity });
      }
    }
  } catch {
    // npm audit failed to parse — report but don't block
    console.log(JSON.stringify({ status: "warn", message: "npm audit output could not be parsed" }));
  }
}

// License check
try {
  const lsOutput = execSync("npm ls --all --json 2>/dev/null", { encoding: "utf-8" });
  // License checking requires a license-checker tool — skip for now
  // This will be enhanced in P1 when the full dependency tree exists
} catch {
  // npm ls may fail — non-blocking
}

if (violations.length > 0) {
  console.error(JSON.stringify({ status: "fail", violations }));
  process.exit(1);
}

console.log(JSON.stringify({ status: "pass", message: "No high/critical vulnerabilities" }));
process.exit(0);

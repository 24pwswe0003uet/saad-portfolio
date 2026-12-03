#!/usr/bin/env node
/**
 * report-check.mjs
 * Compares files listed in a completion report against git diff.
 * Usage: node scripts/verify/report-check.mjs <report-path>
 * Exit 0 on match, 1 on mismatch.
 */
import { execSync } from "node:child_process";
import { readFileSync, existsSync } from "node:fs";

const reportPath = process.argv[2];

if (!reportPath || !existsSync(reportPath)) {
  console.log(JSON.stringify({ status: "skip", message: "No report path provided or file missing" }));
  process.exit(0);
}

try {
  const report = readFileSync(reportPath, "utf-8");

  // Extract "Files modified" section — looks for a list after the heading
  const filesSection = report.match(/files modified[:\s]*\n([\s\S]*?)(?=\n##|\n\d+\.|$)/i);
  if (!filesSection) {
    console.log(JSON.stringify({ status: "skip", message: "No 'Files modified' section found" }));
    process.exit(0);
  }

  const reportedFiles = filesSection[1]
    .split("\n")
    .map((l) => l.replace(/^[\s\-*]+/, "").trim())
    .filter((l) => l && !l.startsWith("#"));

  const diffOutput = execSync("git diff --cached --name-only", { encoding: "utf-8" }).trim();
  const actualFiles = diffOutput ? diffOutput.split("\n").filter(Boolean) : [];

  const missingFromReport = actualFiles.filter((f) => !reportedFiles.includes(f));
  const extraInReport = reportedFiles.filter((f) => !actualFiles.includes(f));

  if (missingFromReport.length > 0 || extraInReport.length > 0) {
    console.error(
      JSON.stringify({
        status: "fail",
        missingFromReport,
        extraInReport,
      })
    );
    process.exit(1);
  }

  console.log(JSON.stringify({ status: "pass", fileCount: actualFiles.length }));
  process.exit(0);
} catch (err) {
  if (err.message?.includes("not a git repository")) {
    console.log(JSON.stringify({ status: "skip", message: "Not a git repository" }));
    process.exit(0);
  }
  console.error(JSON.stringify({ status: "error", message: err.message }));
  process.exit(1);
}

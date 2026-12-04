#!/usr/bin/env node
/**
 * report-check.mjs
 * Compares the files listed in a completion report against the actual git change set.
 * Usage: node scripts/verify/report-check.mjs [--base <ref>] <report-path>
 * Exit 0 on match/skip, 1 on mismatch/error.
 *
 * Basis (P0-T4 [D] approved: index-with-range-fallback):
 *   - non-empty index  -> evaluate staged files, basis "index"
 *   - empty index      -> evaluate <base>..HEAD plus untracked files, basis "range"
 *   - neither          -> status "skip" with a reason; never "pass"
 *   base defaults to the repository root commit.
 *
 * Report format for the "Files modified" section:
 *   - one repo-relative path per line; backticks, quotes and list markers are stripped
 *   - lines inside fenced code blocks (``` or ~~~) are ignored
 *   - prose lines (anything containing whitespace once decoration is stripped) are ignored
 *   - the report file itself is excluded from the compared set, because a task's own report
 *     is an unreported change by construction and can never list itself
 */

import { execSync } from "node:child_process";
import { readFileSync, existsSync } from "node:fs";
import path from "node:path";

function parseArgs(argv) {
  let base = null;
  const positional = [];
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--base") {
      i++;
      base = argv[i] ?? null;
      continue;
    }
    if (a.startsWith("--base=")) {
      base = a.slice("--base=".length);
      continue;
    }
    positional.push(a);
  }
  return { base, reportPath: positional[0] || null };
}

function toPosix(p) {
  return p.split(path.sep).join("/");
}

function getRepoRoot() {
  try {
    return toPosix(execSync("git rev-parse --show-toplevel", { encoding: "utf-8" }).trim());
  } catch {
    return null;
  }
}

function getRepoRootBase() {
  try {
    const out = execSync("git rev-list --max-parents=0 HEAD", { encoding: "utf-8" }).trim();
    const first = out.split(/\r?\n/)[0]?.trim();
    return first || "HEAD";
  } catch {
    return "HEAD";
  }
}

function getStagedFiles() {
  const out = execSync("git diff --cached --name-only", { encoding: "utf-8" }).trim();
  return out ? out.split(/\r?\n/).filter(Boolean) : [];
}

function getRangeAndUntrackedFiles(base) {
  const ref = base || getRepoRootBase();
  const files = new Set();
  try {
    const out = execSync(`git diff --name-only ${ref}..HEAD`, { encoding: "utf-8" }).trim();
    if (out) {
      for (const f of out.split(/\r?\n/).filter(Boolean)) files.add(f);
    }
  } catch {
    // ignore: an unresolvable base is reported as an empty range
  }
  // -uall: without it git collapses untracked directories (e.g. "tasks/P0/") to one entry,
  // which makes file-level comparison impossible for any newly added directory.
  try {
    const out = execSync("git status --porcelain -uall", { encoding: "utf-8" });
    for (const line of out.split(/\r?\n/)) {
      if (!line) continue;
      const pathPart = line.slice(3);
      if (!pathPart) continue;
      if (pathPart.includes(" -> ")) {
        const parts = pathPart.split(" -> ");
        const np = parts[parts.length - 1]?.trim();
        if (np) files.add(np);
      } else {
        files.add(pathPart.trim());
      }
    }
  } catch {
    // ignore: not a git repository is handled by the caller
  }
  return Array.from(files);
}

/**
 * Extract repo-relative paths from the report's "Files modified" section.
 * Returns null when the report has no such section.
 */
function extractReportedFiles(report) {
  const lines = report.split(/\r?\n/);

  let start = -1;
  let level = 0;
  let bareLabel = false;
  for (let i = 0; i < lines.length; i++) {
    const heading = lines[i].match(/^\s{0,3}(#{1,6})\s+(?:\d+\.\s*)?\**files modified\b/i);
    if (heading) {
      start = i + 1;
      level = heading[1].length;
      break;
    }
    if (/^\s{0,3}(?:\d+\.\s*)?\**files modified\**\s*:?\s*$/i.test(lines[i])) {
      start = i + 1;
      bareLabel = true;
      break;
    }
  }
  if (start === -1) return null;

  const reported = [];
  let inFence = false;
  for (let i = start; i < lines.length; i++) {
    const raw = lines[i];
    if (/^\s*(```|~~~)/.test(raw)) {
      inFence = !inFence;
      continue;
    }
    if (inFence) continue;
    if (bareLabel) {
      if (/^\s{0,3}#{1,6}\s/.test(raw) || /^\s*\d+\.\s/.test(raw)) break;
    } else {
      const next = raw.match(/^\s{0,3}(#{1,6})\s+/);
      if (next && next[1].length <= level) break;
    }

    let text = raw.trim();
    if (!text) continue;
    text = text.replace(/^(?:[-*+]|\d+\.)\s+/, "").trim();
    text = text.replace(/`/g, "").trim();
    text = text.replace(/^["']|["']$/g, "").trim();
    text = text.replace(/[.,;:]+$/, "").trim();
    if (!text) continue;
    // Prose, not a path: any internal whitespace.
    if (/\s/.test(text)) continue;
    // Path-shaped token only.
    if (!/^[\w.@+\-~/\\]+$/.test(text)) continue;
    // Must look like a path: has a separator or a file extension.
    if (!/[/\\]/.test(text) && !/\.[A-Za-z0-9]+$/.test(text)) continue;
    reported.push(toPosix(text));
  }
  return reported;
}

const { base, reportPath } = parseArgs(process.argv.slice(2));

if (!reportPath || !existsSync(reportPath)) {
  console.log(
    JSON.stringify({
      status: "skip",
      message: "No report path provided or file missing",
      evaluatedFiles: 0,
      basis: "unknown",
    })
  );
  process.exit(0);
}

try {
  const report = readFileSync(reportPath, "utf-8");

  const reportedFiles = extractReportedFiles(report);
  if (!reportedFiles) {
    console.log(
      JSON.stringify({
        status: "skip",
        message: "No 'Files modified' section found",
        evaluatedFiles: 0,
        basis: "unknown",
      })
    );
    process.exit(0);
  }

  let actualFiles = [];
  let basis = "index";

  const staged = getStagedFiles();
  if (staged.length > 0) {
    actualFiles = staged;
    basis = "index";
  } else {
    actualFiles = getRangeAndUntrackedFiles(base);
    basis = "range";
  }

  // Self-reference: the report under evaluation is itself an uncommitted change, so it would
  // always appear as "missing from report". Exclude it before comparing.
  const repoRoot = getRepoRoot();
  if (repoRoot) {
    const relReport = toPosix(path.relative(repoRoot, path.resolve(reportPath)));
    if (relReport && !relReport.startsWith("../") && !path.isAbsolute(relReport)) {
      const fold = process.platform === "win32" ? (s) => s.toLowerCase() : (s) => s;
      actualFiles = actualFiles.filter((f) => fold(f) !== fold(relReport));
    }
  }

  actualFiles = Array.from(new Set(actualFiles)).sort();

  if (actualFiles.length === 0) {
    const msg =
      basis === "index"
        ? "No staged changes to compare"
        : `No changes found for range ${base || getRepoRootBase()}..HEAD (including untracked) to compare`;
    console.log(JSON.stringify({ status: "skip", message: msg, evaluatedFiles: 0, basis }));
    process.exit(0);
  }

  const missingFromReport = actualFiles.filter((f) => !reportedFiles.includes(f)).sort();
  const extraInReport = reportedFiles.filter((f) => !actualFiles.includes(f)).sort();

  if (missingFromReport.length > 0 || extraInReport.length > 0) {
    console.error(
      JSON.stringify({
        status: "fail",
        missingFromReport,
        extraInReport,
        evaluatedFiles: actualFiles.length,
        basis,
      })
    );
    process.exit(1);
  }

  console.log(
    JSON.stringify({
      status: "pass",
      fileCount: actualFiles.length,
      evaluatedFiles: actualFiles.length,
      basis,
    })
  );
  process.exit(0);
} catch (err) {
  if (err.message?.includes("not a git repository")) {
    console.log(JSON.stringify({ status: "skip", message: "Not a git repository", evaluatedFiles: 0, basis: "index" }));
    process.exit(0);
  }
  console.error(JSON.stringify({ status: "error", message: err.message, evaluatedFiles: 0, basis: "unknown" }));
  process.exit(1);
}

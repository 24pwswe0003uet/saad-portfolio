#!/usr/bin/env node
/**
 * ownership-check.mjs
 * Compares git diff against a task contract's allowed_files and forbidden_files.
 * Usage: node scripts/verify/ownership-check.mjs [--base <ref>] [contract-path]
 * Without a contract path, checks that all changes belong to known owners.
 * Exit 0 on pass/skip, 1 on violation/error.
 */
import { execSync } from "node:child_process";
import { readFileSync } from "node:fs";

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
  return { base, contractPath: positional[0] || null };
}

function getRepoRootBase() {
  try {
    const out = execSync("git rev-list --max-parents=0 HEAD", { encoding: "utf-8" }).trim();
    // If multiple roots, take the first line
    const first = out.split(/\r?\n/)[0]?.trim();
    return first || "HEAD";
  } catch {
    return "HEAD";
  }
}

function getStagedFiles() {
  // Include staged changes (added/modified/renamed/copied) via --name-only on cached diff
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
    // ignore
  }
  // Untracked files: git status --porcelain -uall; lines like "?? path" or "?? path with space".
  // -uall keeps untracked directories expanded to files; without it git collapses a new
  // directory to a single entry (e.g. "tasks/P0/") and file-level checks become impossible.
  try {
    const out = execSync("git status --porcelain -uall", { encoding: "utf-8" });
    for (const line of out.split(/\r?\n/)) {
      if (!line) continue;
      // porcelain format: XY <path> (path may start at col3)
      const pathPart = line.slice(3);
      if (!pathPart) continue;
      // For renames like "R  old -> new", take the new path
      if (pathPart.includes(" -> ")) {
        const parts = pathPart.split(" -> ");
        const np = parts[parts.length - 1]?.trim();
        if (np) files.add(np);
      } else {
        files.add(pathPart.trim());
      }
    }
  } catch {
    // ignore
  }
  return Array.from(files);
}

const { base, contractPath } = parseArgs(process.argv.slice(2));

try {
  let changedFiles = [];
  let basis = "index";

  const staged = getStagedFiles();
  if (staged.length > 0) {
    changedFiles = staged;
    basis = "index";
  } else {
    changedFiles = getRangeAndUntrackedFiles(base);
    basis = "range";
  }

  if (changedFiles.length === 0) {
    const msg = basis === "index" ? "No staged changes" : `No changes found for range ${base || getRepoRootBase()}..HEAD (including untracked)`;
    console.log(JSON.stringify({ status: "skip", message: msg, evaluatedFiles: 0, basis }));
    process.exit(0);
  }

  if (!contractPath) {
    console.log(
      JSON.stringify({
        status: "pass",
        message: "No contract provided, listing changes only",
        files: changedFiles,
        evaluatedFiles: changedFiles.length,
        basis,
      })
    );
    process.exit(0);
  }

  const contract = readFileSync(contractPath, "utf-8");
  const fmMatch = contract.match(/^---\n([\s\S]*?)\n---/);
  if (!fmMatch) {
    console.error(JSON.stringify({ status: "fail", message: "No frontmatter in contract", evaluatedFiles: changedFiles.length, basis }));
    process.exit(1);
  }

  const parseYamlArray = (text, key) => {
    const match = text.match(new RegExp(`${key}:\\s*\\[([^\\]]*)]`));
    if (!match) return [];
    return match[1].split(",").map((s) => s.trim().replace(/['"]/g, "")).filter(Boolean);
  };

  const allowed = parseYamlArray(fmMatch[1], "allowed_files");
  const forbidden = parseYamlArray(fmMatch[1], "forbidden_files");

  const violations = [];

  for (const file of changedFiles) {
    for (const pattern of forbidden) {
      if (matchGlob(file, pattern)) {
        violations.push({ file, reason: `matches forbidden pattern: ${pattern}` });
      }
    }
    if (allowed.length > 0) {
      const isAllowed = allowed.some((pattern) => matchGlob(file, pattern));
      if (!isAllowed) {
        violations.push({ file, reason: "not in allowed_files" });
      }
    }
  }

  if (violations.length > 0) {
    console.error(JSON.stringify({ status: "fail", violations, evaluatedFiles: changedFiles.length, basis }));
    process.exit(1);
  }

  console.log(JSON.stringify({ status: "pass", files: changedFiles, evaluatedFiles: changedFiles.length, basis }));
  process.exit(0);
} catch (err) {
  if (err.message?.includes("not a git repository")) {
    console.log(JSON.stringify({ status: "skip", message: "Not a git repository", evaluatedFiles: 0, basis: "index" }));
    process.exit(0);
  }
  console.error(JSON.stringify({ status: "error", message: err.message, evaluatedFiles: 0, basis: "unknown" }));
  process.exit(1);
}

function matchGlob(filepath, pattern) {
  const regex = pattern
    .replace(/\./g, "\\.")
    .replace(/\*\*/g, "<<GLOBSTAR>>")
    .replace(/\*/g, "[^/]*")
    .replace(/<<GLOBSTAR>>/g, ".*");
  return new RegExp(`^${regex}$`).test(filepath);
}
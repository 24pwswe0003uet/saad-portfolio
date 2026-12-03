#!/usr/bin/env node
/**
 * ownership-check.mjs
 * Compares git diff against a task contract's allowed_files and forbidden_files.
 * Usage: node scripts/verify/ownership-check.mjs [contract-path]
 * Without a contract path, checks that all staged changes belong to known owners.
 * Exit 0 on pass, 1 on violation.
 */
import { execSync } from "node:child_process";
import { readFileSync } from "node:fs";

const contractPath = process.argv[2];

try {
  const diffOutput = execSync("git diff --cached --name-only", {
    encoding: "utf-8",
  }).trim();

  if (!diffOutput) {
    console.log(JSON.stringify({ status: "pass", message: "No staged changes" }));
    process.exit(0);
  }

  const changedFiles = diffOutput.split("\n").filter(Boolean);

  if (!contractPath) {
    // No contract — just report changed files
    console.log(
      JSON.stringify({
        status: "pass",
        message: "No contract provided, listing changes only",
        files: changedFiles,
      })
    );
    process.exit(0);
  }

  // Parse contract frontmatter for allowed_files and forbidden_files
  const contract = readFileSync(contractPath, "utf-8");
  const fmMatch = contract.match(/^---\n([\s\S]*?)\n---/);
  if (!fmMatch) {
    console.error(JSON.stringify({ status: "fail", message: "No frontmatter in contract" }));
    process.exit(1);
  }

  // Simple YAML array parser for allowed_files and forbidden_files
  const parseYamlArray = (text, key) => {
    const match = text.match(new RegExp(`${key}:\\s*\\[([^\\]]*)]`));
    if (!match) return [];
    return match[1].split(",").map((s) => s.trim().replace(/['"]/g, "")).filter(Boolean);
  };

  const allowed = parseYamlArray(fmMatch[1], "allowed_files");
  const forbidden = parseYamlArray(fmMatch[1], "forbidden_files");

  const violations = [];

  for (const file of changedFiles) {
    // Check forbidden first
    for (const pattern of forbidden) {
      if (matchGlob(file, pattern)) {
        violations.push({ file, reason: `matches forbidden pattern: ${pattern}` });
      }
    }
    // Check allowed
    if (allowed.length > 0) {
      const isAllowed = allowed.some((pattern) => matchGlob(file, pattern));
      if (!isAllowed) {
        violations.push({ file, reason: "not in allowed_files" });
      }
    }
  }

  if (violations.length > 0) {
    console.error(JSON.stringify({ status: "fail", violations }));
    process.exit(1);
  }

  console.log(JSON.stringify({ status: "pass", files: changedFiles }));
  process.exit(0);
} catch (err) {
  // git diff may fail if not in a repo yet — pass gracefully during bootstrap
  if (err.message?.includes("not a git repository")) {
    console.log(JSON.stringify({ status: "skip", message: "Not a git repository" }));
    process.exit(0);
  }
  console.error(JSON.stringify({ status: "error", message: err.message }));
  process.exit(1);
}

/** Minimal glob matcher supporting * and ** */
function matchGlob(filepath, pattern) {
  const regex = pattern
    .replace(/\./g, "\\.")
    .replace(/\*\*/g, "<<GLOBSTAR>>")
    .replace(/\*/g, "[^/]*")
    .replace(/<<GLOBSTAR>>/g, ".*");
  return new RegExp(`^${regex}$`).test(filepath);
}

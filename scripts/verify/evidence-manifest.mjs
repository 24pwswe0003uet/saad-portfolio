#!/usr/bin/env node
/**
 * evidence-manifest.mjs
 * Validates docs/evidence/P<n>.manifest.json.
 * Usage: node scripts/verify/evidence-manifest.mjs <phase>
 * Exit 0 on valid, 1 on invalid.
 */
import { readFileSync, existsSync } from "node:fs";

const phase = process.argv[2];

if (!phase) {
  console.log(JSON.stringify({ status: "skip", message: "No phase specified" }));
  process.exit(0);
}

const manifestPath = `docs/evidence/${phase}.manifest.json`;

if (!existsSync(manifestPath)) {
  console.log(JSON.stringify({ status: "skip", message: `No manifest at ${manifestPath}` }));
  process.exit(0);
}

try {
  const manifest = JSON.parse(readFileSync(manifestPath, "utf-8"));
  const errors = [];

  if (!manifest.phase) errors.push("Missing 'phase' field");
  if (!manifest.date) errors.push("Missing 'date' field");
  if (!Array.isArray(manifest.criteria)) errors.push("Missing or invalid 'criteria' array");

  if (Array.isArray(manifest.criteria)) {
    for (let i = 0; i < manifest.criteria.length; i++) {
      const c = manifest.criteria[i];
      if (!c.task) errors.push(`criteria[${i}]: missing 'task'`);
      if (!c.criterion) errors.push(`criteria[${i}]: missing 'criterion'`);
      if (!c.evidence_type) errors.push(`criteria[${i}]: missing 'evidence_type'`);
      if (!c.evidence_path) errors.push(`criteria[${i}]: missing 'evidence_path'`);
      if (!c.result) errors.push(`criteria[${i}]: missing 'result'`);
    }

    const withoutEvidence = manifest.criteria.filter((c) => !c.evidence_path);
    if (withoutEvidence.length > 0) {
      errors.push(`${withoutEvidence.length} criteria without evidence paths`);
    }
  }

  if (errors.length > 0) {
    console.error(JSON.stringify({ status: "fail", errors }));
    process.exit(1);
  }

  console.log(
    JSON.stringify({
      status: "pass",
      phase: manifest.phase,
      criteriaCount: manifest.criteria.length,
    })
  );
  process.exit(0);
} catch (err) {
  console.error(JSON.stringify({ status: "error", message: err.message }));
  process.exit(1);
}

#!/usr/bin/env node
/**
 * passive-listener-audit.mjs
 * Scans src/ for addEventListener calls on touch/wheel events without { passive: true }.
 * Exit 0 on pass, 1 if non-passive listeners found.
 */
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, extname } from "node:path";

const SRC_DIR = "src";
const EXTENSIONS = new Set([".ts", ".tsx", ".js", ".jsx"]);
const TOUCH_EVENTS = ["touchstart", "touchmove", "wheel"];
const findings = [];

function scan(dir) {
  let entries;
  try { entries = readdirSync(dir); } catch { return; }

  for (const entry of entries) {
    const p = join(dir, entry);
    if (statSync(p).isDirectory()) {
      if (entry !== "node_modules") scan(p);
    } else if (EXTENSIONS.has(extname(entry))) {
      const content = readFileSync(p, "utf-8");
      const lines = content.split("\n");
      for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        for (const evt of TOUCH_EVENTS) {
          if (line.includes(`addEventListener`) && line.includes(`'${evt}'`) || line.includes(`"${evt}"`)) {
            // Check if passive is set in this or next few lines
            const context = lines.slice(i, i + 3).join(" ");
            if (!context.includes("passive") && !context.includes("// passive-exempt")) {
              findings.push({ file: p, line: i + 1, event: evt, text: line.trim() });
            }
          }
        }
      }
    }
  }
}

scan(SRC_DIR);

if (findings.length > 0) {
  console.error(JSON.stringify({ status: "fail", message: `${findings.length} non-passive listener(s)`, findings }));
  process.exit(1);
}

console.log(JSON.stringify({ status: "pass", message: "No non-passive touch/wheel listeners found" }));
process.exit(0);

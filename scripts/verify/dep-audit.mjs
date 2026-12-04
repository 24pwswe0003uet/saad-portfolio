#!/usr/bin/env node
/**
 * dep-audit.mjs - dependency gate: vulnerability scan plus a real, full-tree license scan.
 *
 * Why this file exists
 * --------------------
 * The previous version declared ALLOWED_LICENSES and never referenced it, ran a package listing
 * whose output was thrown away, and swallowed every failure in an empty catch. It also embedded a
 * POSIX stderr redirect in a command string, which cmd.exe does not understand: the child command
 * failed and the failure was invisible. A "pass" from that script meant "npm audit exited 0" and
 * nothing else. This version makes both verdicts real, and makes "could not determine" a distinct
 * non-zero outcome instead of a silent pass.
 *
 * License source of truth
 * -----------------------
 * package-lock.json, lockfileVersion 3, the "packages" map. It holds one entry per resolved
 * package path, so nested duplicates (node_modules/a/node_modules/b) appear as their own entries.
 * That makes it a superset of the installed tree on this machine and of what a top-level
 * node_modules listing can see, which is why it is the primary source. lockfileVersion 1 carries
 * no license metadata at all; there the nested "dependencies" tree is walked instead and any
 * package whose license cannot be found in an installed package.json is reported as
 * license-unknown rather than assumed clean.
 *
 * Missing-license policy
 * ----------------------
 * A package with no discoverable license is a violation (license-unknown -> exit 1), not a pass:
 * with no license the terms of use are unknown, so the dependency cannot be cleared. The same
 * applies to license values that are not parseable SPDX expressions (UNLICENSED, "SEE LICENSE IN
 * <file>", bare "BSD"). This is deliberate - a scan that cannot read a license must say so.
 *
 * Expression policy
 * -----------------
 * OR   -> at least one operand must be in the allowlist
 * AND  -> every operand must be in the allowlist
 * WITH -> the base license governs; an SPDX exception never widens the allowlist
 *          (e.g. "GPL-2.0-only WITH Classpath-exception-2.0" stays disallowed)
 *
 * Exit codes
 * ----------
 * 0 - pass or skip  (no high/critical vulnerability, no license violation)
 * 1 - fail          (high/critical vulnerability, or disallowed/unknown/unrecognised license)
 *     error         (could not determine: missing or malformed lockfile, npm audit unreachable,
 *                    unparseable audit JSON, spawn failure, inconsistent audit output)
 *
 * Output
 * ------
 * Exactly one JSON object on stdout. status is one of pass | fail | error | skip. Consumers such
 * as verify:full may keep relying on the exit code alone.
 */
import { existsSync, readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import path from "node:path";
import { pathToFileURL } from "node:url";

export const TOOL = "dep-audit";

/**
 * Permissive-license allowlist. SPDX identifiers, compared case-insensitively.
 * Changing this list is a policy decision for the Product Owner, not for a test run:
 * adding an entry to turn a red gate green would defeat the point of the gate.
 */
export const ALLOWED_LICENSES = Object.freeze([
  "0BSD",
  "Apache-2.0",
  "BlueOak-1.0.0",
  "BSD-2-Clause",
  "BSD-3-Clause",
  "CC-BY-4.0",
  "CC0-1.0",
  "ISC",
  "MIT",
  "MIT-0",
  "MPL-2.0",
  "Python-2.0",
  "Unlicense",
]);

export const BLOCKING_SEVERITIES = Object.freeze(["high", "critical"]);
export const KNOWN_SEVERITIES = Object.freeze(["info", "low", "moderate", "high", "critical"]);

export const LICENSE_SOURCE_OF_TRUTH = 'package-lock.json "packages" map';
export const LICENSE_SOURCE_COMPLETENESS =
  'The lockfileVersion 3 "packages" map records one entry per resolved package path, including ' +
  "nested duplicates and every optional platform binary in the resolution, so direct plus " +
  "transitive and prod plus dev are all covered. A walk of top-level node_modules entries would " +
  "miss nested duplicates and every package not installed on this machine, so the lockfile is " +
  "the superset and is the source used here.";

const USAGE = [
  "dep-audit.mjs - dependency gate (vulnerabilities plus licenses)",
  "",
  "Usage: node scripts/verify/dep-audit.mjs [--pretty] [--cwd <dir>] [--lockfile <path>]",
  "",
  "Exit codes: 0 = pass or skip, 1 = fail or error (could not determine).",
  "Stdout: exactly one JSON object with status in {pass, fail, error, skip}.",
  "",
].join("\n");

/* ------------------------------------------------------------------ licenses */

export class LicenseExpressionError extends Error {}

function tokenizeLicenseExpression(expression) {
  return expression
    .replace(/\(/g, " ( ")
    .replace(/\)/g, " ) ")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
}

/**
 * Parse an SPDX license expression into a small AST.
 * Throws LicenseExpressionError for anything that is not a well-formed expression.
 */
export function parseLicenseExpression(expression) {
  if (typeof expression !== "string" || expression.trim() === "") {
    throw new LicenseExpressionError("empty license expression");
  }
  const tokens = tokenizeLicenseExpression(expression);
  let index = 0;

  const peek = () => tokens[index];
  const isOperator = (token, name) => typeof token === "string" && token.toUpperCase() === name;

  function parseAtom() {
    const token = peek();
    if (token === undefined) throw new LicenseExpressionError("unexpected end of expression");
    if (token === "(") {
      index += 1;
      const node = parseOr();
      if (peek() !== ")") throw new LicenseExpressionError("missing closing parenthesis");
      index += 1;
      return node;
    }
    if (token === ")") throw new LicenseExpressionError("unexpected closing parenthesis");
    if (isOperator(token, "AND") || isOperator(token, "OR") || isOperator(token, "WITH")) {
      throw new LicenseExpressionError('unexpected operator "' + token + '"');
    }
    index += 1;
    return { op: "license", id: token };
  }

  function parseWith() {
    let node = parseAtom();
    while (isOperator(peek(), "WITH")) {
      index += 1;
      const exception = parseAtom();
      node = { op: "with", license: node, exception: exception.op === "license" ? exception.id : null };
    }
    return node;
  }

  function parseAnd() {
    let left = parseWith();
    while (isOperator(peek(), "AND")) {
      index += 1;
      left = { op: "and", left, right: parseWith() };
    }
    return left;
  }

  function parseOr() {
    let left = parseAnd();
    while (isOperator(peek(), "OR")) {
      index += 1;
      left = { op: "or", left, right: parseAnd() };
    }
    return left;
  }

  const ast = parseOr();
  if (index !== tokens.length) {
    throw new LicenseExpressionError('unexpected token "' + tokens[index] + '"');
  }
  return ast;
}

function toAllowedSet(allowedLicenses) {
  if (allowedLicenses instanceof Set) return allowedLicenses;
  const source = allowedLicenses ?? ALLOWED_LICENSES;
  return new Set(Array.from(source, (license) => String(license).toLowerCase()));
}

function evaluateNode(node, allowedSet) {
  if (!node || typeof node !== "object") throw new LicenseExpressionError("invalid expression node");
  if (node.op === "license") {
    // npm metadata occasionally carries a trailing asterisk ("MIT*").
    const normalized = node.id.replace(/\*+$/, "").toLowerCase();
    if (normalized !== "" && allowedSet.has(normalized)) return { allowed: true, offending: [] };
    return { allowed: false, offending: [node.id] };
  }
  if (node.op === "with") {
    const base = evaluateNode(node.license, allowedSet);
    return { allowed: base.allowed, offending: base.offending };
  }
  if (node.op === "and") {
    const left = evaluateNode(node.left, allowedSet);
    const right = evaluateNode(node.right, allowedSet);
    return {
      allowed: left.allowed && right.allowed,
      offending: [...left.offending, ...right.offending],
    };
  }
  if (node.op === "or") {
    const left = evaluateNode(node.left, allowedSet);
    const right = evaluateNode(node.right, allowedSet);
    if (left.allowed || right.allowed) return { allowed: true, offending: [] };
    return { allowed: false, offending: [...left.offending, ...right.offending] };
  }
  throw new LicenseExpressionError('unknown operator "' + String(node.op) + '"');
}

/** Evaluate a parsed expression against an allowlist. Returns { allowed, offending }. */
export function evaluateLicenseExpression(node, allowedLicenses = ALLOWED_LICENSES) {
  return evaluateNode(node, toAllowedSet(allowedLicenses));
}

/**
 * Pull a license expression out of a package manifest or lockfile entry.
 * Handles the string form, the legacy { type } object and the legacy licenses array
 * (which npm treats as a choice, hence the OR join).
 */
export function extractLicense(meta) {
  if (!meta || typeof meta !== "object") return { expression: null, field: null };
  const direct = meta.license;
  if (typeof direct === "string" && direct.trim() !== "") {
    return { expression: direct.trim(), field: "license" };
  }
  if (direct && typeof direct === "object" && typeof direct.type === "string" && direct.type.trim() !== "") {
    return { expression: direct.type.trim(), field: "license.type" };
  }
  if (Array.isArray(meta.licenses)) {
    const types = meta.licenses
      .map((item) => (typeof item === "string" ? item : item && typeof item.type === "string" ? item.type : null))
      .filter((item) => typeof item === "string" && item.trim() !== "")
      .map((item) => item.trim());
    if (types.length === 1) return { expression: types[0], field: "licenses" };
    if (types.length > 1) return { expression: "(" + types.join(" OR ") + ")", field: "licenses" };
  }
  return { expression: null, field: null };
}

function packageNameFromKey(key) {
  const marker = "node_modules/";
  const at = key.lastIndexOf(marker);
  if (at === -1) return null;
  const name = key.slice(at + marker.length);
  return name === "" ? null : name;
}

function lockRecord(name, version, packagePath, meta) {
  const extracted = extractLicense(meta);
  return {
    name,
    version: typeof version === "string" && version !== "" ? version : null,
    path: packagePath,
    license: extracted.expression,
    licenseField: extracted.field,
    licenseSource: extracted.expression ? "lockfile" : null,
    dev: meta?.dev === true,
    optional: meta?.optional === true,
    devOptional: meta?.devOptional === true,
    peer: meta?.peer === true,
  };
}

function walkDependencyTree(dependencies, prefix, records, skipped, depth) {
  if (depth > 100) {
    skipped.push({ path: prefix, reason: "depth-limit" });
    return;
  }
  for (const [name, meta] of Object.entries(dependencies)) {
    if (!meta || typeof meta !== "object") {
      skipped.push({ path: prefix + name, reason: "malformed-entry" });
      continue;
    }
    const packagePath = prefix + "node_modules/" + name;
    records.push(lockRecord(name, meta.version, packagePath, meta));
    if (meta.dependencies && typeof meta.dependencies === "object") {
      walkDependencyTree(meta.dependencies, packagePath + "/", records, skipped, depth + 1);
    }
  }
}

/**
 * Parse a lockfile into flat {name, version, license, ...} records.
 * Returns { source, lockfileVersion, records, root, skipped }.
 * The root package (lockfile key "") is returned separately and must not be classified:
 * this repository's root package is private and carries no license field on purpose.
 */
export function recordsFromLockfile(lock) {
  if (!lock || typeof lock !== "object" || Array.isArray(lock)) {
    throw new Error("lockfile is not a JSON object");
  }
  const lockfileVersion = typeof lock.lockfileVersion === "number" ? lock.lockfileVersion : null;
  const packages = lock.packages;

  if (packages && typeof packages === "object" && !Array.isArray(packages)) {
    const records = [];
    const skipped = [];
    let root = null;
    for (const key of Object.keys(packages).sort()) {
      const meta = packages[key];
      if (key === "") {
        const extracted = extractLicense(meta);
        root = {
          name: (meta && meta.name) || lock.name || null,
          version: (meta && meta.version) || lock.version || null,
          private: Boolean(meta && meta.private === true),
          license: extracted.expression,
        };
        continue;
      }
      if (!meta || typeof meta !== "object") {
        skipped.push({ path: key, reason: "malformed-entry" });
        continue;
      }
      if (meta.link === true) {
        skipped.push({ path: key, reason: "workspace-link" });
        continue;
      }
      const name = (typeof meta.name === "string" && meta.name !== "" ? meta.name : null) || packageNameFromKey(key);
      if (!name) {
        skipped.push({ path: key, reason: "unnamed-entry" });
        continue;
      }
      records.push(lockRecord(name, meta.version, key, meta));
    }
    return {
      source: LICENSE_SOURCE_OF_TRUTH,
      lockfileVersion,
      records: sortRecords(records),
      root,
      skipped,
    };
  }

  if (lock.dependencies && typeof lock.dependencies === "object") {
    const records = [];
    const skipped = [];
    walkDependencyTree(lock.dependencies, "", records, skipped, 0);
    return {
      source: 'package-lock.json "dependencies" tree (lockfileVersion 1)',
      lockfileVersion,
      records: sortRecords(records),
      root: {
        name: lock.name ?? null,
        version: lock.version ?? null,
        private: lock.private === true,
        license: null,
      },
      skipped,
    };
  }

  throw new Error('lockfile has neither a "packages" map nor a "dependencies" tree');
}

/** Deterministic ordering so repeated runs produce identical output. */
export function sortRecords(records) {
  return [...records].sort((a, b) => {
    if (a.name !== b.name) return a.name < b.name ? -1 : 1;
    const av = a.version ?? "";
    const bv = b.version ?? "";
    if (av !== bv) return av < bv ? -1 : 1;
    const ap = a.path ?? "";
    const bp = b.path ?? "";
    if (ap === bp) return 0;
    return ap < bp ? -1 : 1;
  });
}

/**
 * Secondary source: for records whose lockfile entry has no license field, look at the installed
 * package manifest. A failure to read it is not swallowed into a pass - the record keeps
 * licenseSource "none" and is reported as license-unknown by classifyLicenses.
 */
export function enrichLicensesFromInstalledTree(records, cwd) {
  let fromNodeModules = 0;
  let readFailures = 0;
  const enriched = records.map((record) => {
    if (record.license) return record;
    const packagePath = record.path ?? "";
    if (!packagePath.includes("node_modules/") || packagePath.split("/").includes("..")) {
      readFailures += 1;
      return { ...record, licenseSource: "none" };
    }
    try {
      const manifest = JSON.parse(readFileSync(path.join(cwd, packagePath, "package.json"), "utf8"));
      const found = extractLicense(manifest);
      if (found.expression) {
        fromNodeModules += 1;
        return { ...record, license: found.expression, licenseField: found.field, licenseSource: "node_modules" };
      }
      return { ...record, licenseSource: "none" };
    } catch {
      readFailures += 1;
      return { ...record, licenseSource: "none" };
    }
  });
  return { records: enriched, fromNodeModules, readFailures };
}

function licenseViolation(record, reason, detail) {
  const versioned = record.version ? record.name + "@" + record.version : record.name;
  return {
    type: "license",
    package: record.name,
    version: record.version ?? null,
    path: record.path ?? null,
    license: record.license ?? null,
    reason,
    detail,
    message: versioned + " (" + (record.path ?? "unknown path") + ") " + reason + ": " + detail,
  };
}

/**
 * Classify every record against the allowlist. No filtering by dev/prod: the whole tree is checked.
 */
export function classifyLicenses(records, options = {}) {
  const allowedSet = toAllowedSet(options.allowedLicenses ?? ALLOWED_LICENSES);
  const sorted = sortRecords(records ?? []);
  const violations = [];
  let allowed = 0;
  let notAllowed = 0;
  let unknown = 0;
  let unrecognized = 0;

  for (const record of sorted) {
    const expression =
      typeof record.license === "string" && record.license.trim() !== "" ? record.license.trim() : null;
    if (!expression) {
      unknown += 1;
      violations.push(
        licenseViolation(record, "license-unknown", "no license field in the lockfile entry or the installed package.json"),
      );
      continue;
    }
    let verdict;
    try {
      verdict = evaluateLicenseExpression(parseLicenseExpression(expression), allowedSet);
    } catch (err) {
      unrecognized += 1;
      violations.push(licenseViolation(record, "license-unrecognized", err.message));
      continue;
    }
    if (verdict.allowed) {
      allowed += 1;
      continue;
    }
    notAllowed += 1;
    violations.push(
      licenseViolation(record, "license-not-allowed", "not in the allowlist (offending: " + verdict.offending.join(", ") + ")"),
    );
  }

  const devPackages = sorted.filter((record) => record.dev === true).length;
  const licenseSources = { lockfile: 0, nodeModules: 0, none: 0 };
  for (const record of sorted) {
    if (record.licenseSource === "node_modules") licenseSources.nodeModules += 1;
    else if (record.license) licenseSources.lockfile += 1;
    else licenseSources.none += 1;
  }

  return {
    status: sorted.length === 0 ? "skip" : violations.length > 0 ? "fail" : "pass",
    packagesChecked: sorted.length,
    prodPackages: sorted.length - devPackages,
    devPackages,
    allowed,
    notAllowed,
    unknown,
    unrecognized,
    licenseSources,
    violations,
    error: null,
  };
}

/* ------------------------------------------------------------ vulnerabilities */

function severityRank(severity) {
  const order = ["info", "low", "moderate", "high", "critical"];
  const index = order.indexOf(severity);
  return index === -1 ? -1 : index;
}

function compareFindings(a, b) {
  const bySeverity = severityRank(b.severity) - severityRank(a.severity);
  if (bySeverity !== 0) return bySeverity;
  if (a.package === b.package) return 0;
  return a.package < b.package ? -1 : 1;
}

function summarizeAdvisories(via) {
  if (!Array.isArray(via)) return [];
  const advisories = [];
  for (const item of via) {
    if (typeof item === "string") {
      advisories.push({ package: item, title: null, url: null, severity: null, source: null });
      continue;
    }
    if (item && typeof item === "object") {
      advisories.push({
        package: typeof item.name === "string" ? item.name : null,
        title: typeof item.title === "string" ? item.title : null,
        url: typeof item.url === "string" ? item.url : null,
        severity: typeof item.severity === "string" ? item.severity.toLowerCase() : null,
        source: typeof item.source === "number" ? item.source : null,
      });
    }
  }
  return advisories;
}

/**
 * Validate and normalise `npm audit --json` output. Throws on anything that is not a decided
 * report, so the caller reports an error instead of inventing a clean result.
 */
export function extractVulnerabilities(auditJson) {
  if (!auditJson || typeof auditJson !== "object" || Array.isArray(auditJson)) {
    throw new Error("npm audit output is not a JSON object");
  }
  const totals =
    auditJson.metadata && auditJson.metadata.vulnerabilities && typeof auditJson.metadata.vulnerabilities === "object"
      ? auditJson.metadata.vulnerabilities
      : null;
  const raw = auditJson.vulnerabilities;
  if (raw === undefined) {
    if (totals) return { findings: [], totals };
    throw new Error('npm audit output has no "vulnerabilities" object');
  }
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    throw new Error('npm audit "vulnerabilities" is not an object');
  }
  const findings = [];
  for (const [name, info] of Object.entries(raw)) {
    if (!info || typeof info !== "object" || Array.isArray(info)) {
      throw new Error('npm audit entry for "' + name + '" is not an object');
    }
    if (typeof info.severity !== "string") {
      throw new Error('npm audit entry for "' + name + '" has no severity');
    }
    const severity = info.severity.toLowerCase();
    if (!KNOWN_SEVERITIES.includes(severity)) {
      throw new Error('npm audit entry for "' + name + '" has unrecognised severity "' + info.severity + '"');
    }
    findings.push({
      package: name,
      severity,
      direct: info.isDirect === true,
      range: typeof info.range === "string" ? info.range : null,
      fixAvailable: info.fixAvailable === undefined ? null : info.fixAvailable,
      advisories: summarizeAdvisories(info.via),
    });
  }
  findings.sort(compareFindings);
  return { findings, totals };
}

function truncate(value, max = 400) {
  const text = String(value).replace(/\s+/g, " ").trim();
  return text.length <= max ? text : text.slice(0, max) + "...";
}

/**
 * Turn one npm audit invocation result into a section verdict.
 * run: { command, exitCode, stdout, stderr, spawnError, timedOut }
 * "Could not determine" is always status error, never pass.
 */
export function classifyAuditRun(run) {
  const base = {
    source: "npm audit --json",
    command: run && Array.isArray(run.command) ? run.command : null,
    shell: false,
    exitCode: run && typeof run.exitCode === "number" ? run.exitCode : null,
    auditReportVersion: null,
    totals: null,
    findings: [],
    highOrCritical: [],
    moderateLow: [],
    error: null,
  };

  if (!run || typeof run !== "object") {
    return { ...base, status: "error", error: { code: "audit-runner-invalid", message: "audit runner returned no result" } };
  }
  if (run.spawnError) {
    return {
      ...base,
      status: "error",
      error: {
        code: run.timedOut ? "audit-timeout" : "audit-spawn-failed",
        message: String(run.spawnError),
      },
    };
  }

  const stdout = typeof run.stdout === "string" ? run.stdout : "";
  const stderr = typeof run.stderr === "string" ? run.stderr : "";
  if (stdout.trim() === "") {
    const suffix = stderr ? " (stderr: " + truncate(stderr) + ")" : "";
    return {
      ...base,
      status: "error",
      error: { code: "audit-empty-output", message: "npm audit produced no JSON on stdout" + suffix },
    };
  }

  let parsed;
  try {
    parsed = JSON.parse(stdout);
  } catch (err) {
    return {
      ...base,
      status: "error",
      error: { code: "audit-malformed-json", message: err.message + "; stdout began: " + truncate(stdout) },
    };
  }
  if (parsed && typeof parsed === "object" && parsed.error) {
    const detail =
      parsed.error.summary || parsed.error.detail || parsed.error.message || "npm audit returned an error payload";
    return { ...base, status: "error", error: { code: "audit-command-error", message: String(detail) } };
  }

  let extracted;
  try {
    extracted = extractVulnerabilities(parsed);
  } catch (err) {
    return { ...base, status: "error", error: { code: "audit-unrecognised-payload", message: err.message } };
  }

  const highOrCritical = extracted.findings.filter((finding) => BLOCKING_SEVERITIES.includes(finding.severity));
  const moderateLow = extracted.findings.filter((finding) => !BLOCKING_SEVERITIES.includes(finding.severity));
  const decided = {
    ...base,
    auditReportVersion: typeof parsed.auditReportVersion === "number" ? parsed.auditReportVersion : null,
    totals: extracted.totals,
    findings: extracted.findings,
    highOrCritical,
    moderateLow,
  };

  if (base.exitCode !== null && base.exitCode !== 0 && extracted.findings.length === 0) {
    return {
      ...decided,
      status: "error",
      error: {
        code: "audit-inconsistent",
        message: "npm audit exited " + base.exitCode + " but its JSON reported no vulnerabilities; refusing to report pass",
      },
    };
  }

  return { ...decided, status: highOrCritical.length > 0 ? "fail" : "pass" };
}

/* ------------------------------------------------------------------ plumbing */

const NPM_AUDIT_ARGS = Object.freeze(["audit", "--json"]);

/**
 * Decide how to reach npm without a shell. Preference order:
 *   1. node executing the npm CLI script npm itself sets in npm_execpath (set when the gate is run
 *      through an npm script, which is how verify:full invokes it)
 *   2. node executing an npm-cli.js found next to the running node binary
 *   3. the npm launcher on PATH, still spawned with shell disabled
 * No step builds a command string, so there is no place for a redirect or a chain to hide.
 */
export function resolveNpmInvocation(options = {}) {
  const execPath = options.execPath ?? process.execPath;
  const platform = options.platform ?? process.platform;
  const env = options.env ?? process.env;
  const fileExists = options.fileExists ?? existsSync;

  const npmExecPath = env && env.npm_execpath;
  if (typeof npmExecPath === "string" && /\.(cjs|mjs|js)$/i.test(npmExecPath)) {
    return {
      command: execPath,
      args: [npmExecPath, ...NPM_AUDIT_ARGS],
      shell: false,
      how: "node plus npm_execpath",
    };
  }

  const nodeDir = path.dirname(execPath);
  const candidates = [
    path.join(nodeDir, "node_modules", "npm", "bin", "npm-cli.js"),
    path.join(nodeDir, "..", "lib", "node_modules", "npm", "bin", "npm-cli.js"),
  ];
  for (const candidate of candidates) {
    if (fileExists(candidate)) {
      return { command: execPath, args: [candidate, ...NPM_AUDIT_ARGS], shell: false, how: "node plus derived npm-cli.js" };
    }
  }

  return {
    command: platform === "win32" ? "npm.cmd" : "npm",
    args: [...NPM_AUDIT_ARGS],
    shell: false,
    how: "npm launcher on PATH",
  };
}

export function createNpmAuditRunner(options = {}) {
  const invocation = options.invocation ?? resolveNpmInvocation();
  const cwd = options.cwd ?? process.cwd();
  const timeoutMs = options.timeoutMs ?? 180000;
  const spawn = options.spawn ?? spawnSync;

  return function npmAuditRunner() {
    const result = spawn(invocation.command, invocation.args, {
      cwd,
      shell: false,
      encoding: "utf8",
      timeout: timeoutMs,
      windowsHide: true,
      maxBuffer: 64 * 1024 * 1024,
      env: { ...process.env, npm_config_update_notifier: "false", NO_COLOR: "1" },
    });
    const error = result.error ?? null;
    return {
      command: [invocation.command, ...invocation.args],
      how: invocation.how,
      exitCode: typeof result.status === "number" ? result.status : null,
      signal: result.signal ?? null,
      stdout: typeof result.stdout === "string" ? result.stdout : "",
      stderr: typeof result.stderr === "string" ? result.stderr : "",
      spawnError: error ? String(error.code ?? error.name) + ": " + error.message : null,
      timedOut: Boolean(error && (error.code === "ETIMEDOUT" || result.signal === "SIGTERM" || result.signal === "SIGKILL")),
    };
  };
}

function readLockedVersion(lock, name) {
  const entry = lock && lock.packages ? lock.packages["node_modules/" + name] : null;
  return entry && typeof entry.version === "string" ? entry.version : null;
}

function emptyLicenseSection(status, error) {
  return {
    status,
    error,
    packagesChecked: 0,
    prodPackages: 0,
    devPackages: 0,
    allowed: 0,
    notAllowed: 0,
    unknown: 0,
    unrecognized: 0,
    licenseSources: { lockfile: 0, nodeModules: 0, none: 0 },
    violations: [],
    rootExcluded: null,
    skipped: [],
  };
}

function buildMessage(status, licenses, vulnerabilities) {
  const licensePart = !licenses
    ? "license scan not run"
    : licenses.status === "error"
      ? "license scan ERROR (" + licenses.error.code + ": " + licenses.error.message + ")"
      : "licenses " +
        licenses.status +
        ": " +
        licenses.allowed +
        " of " +
        licenses.packagesChecked +
        " packages allowed, " +
        licenses.violations.length +
        " violation(s)";
  const vulnerabilityPart = !vulnerabilities
    ? "vulnerability scan not run"
    : vulnerabilities.status === "error"
      ? "vulnerability scan ERROR (" + vulnerabilities.error.code + ": " + vulnerabilities.error.message + ")"
      : "vulnerabilities " +
        vulnerabilities.status +
        ": " +
        vulnerabilities.highOrCritical.length +
        " high/critical, " +
        vulnerabilities.moderateLow.length +
        " moderate or lower";
  return status.toUpperCase() + " - " + licensePart + "; " + vulnerabilityPart;
}

/**
 * Combine section verdicts into the single envelope.
 * Precedence: error (could not determine) beats fail, fail beats pass. A license violation or a
 * blocking vulnerability is never hidden: exit code is 1 either way and the findings stay in the
 * payload. All sections skipped (nothing to check) is the only skip.
 */
export function buildResult(input) {
  const sectionStatuses = [input.licenses?.status, input.vulnerabilities?.status].filter(Boolean);
  let status;
  if (sectionStatuses.includes("error")) status = "error";
  else if (sectionStatuses.includes("fail")) status = "fail";
  else if (sectionStatuses.length > 0 && sectionStatuses.every((value) => value === "skip")) status = "skip";
  else status = "pass";

  return {
    tool: TOOL,
    status,
    exitCode: status === "pass" || status === "skip" ? 0 : 1,
    generatedAt: input.generatedAt ?? new Date().toISOString(),
    durationMs: input.durationMs ?? null,
    cwd: input.cwd ?? null,
    lockfile: input.lockfile ?? null,
    policy: {
      allowedLicenses: [...(input.allowedLicenses ?? ALLOWED_LICENSES)],
      missingLicense: "license-unknown -> fail",
      unrecognizedExpression: "license-unrecognized -> fail",
      expressionSemantics: {
        OR: "at least one operand must be allowed",
        AND: "every operand must be allowed",
        WITH: "the base license governs; an SPDX exception never widens the allowlist",
      },
      vulnerabilityBlockingSeverities: [...BLOCKING_SEVERITIES],
      vulnerabilityNonBlockingSeverities: KNOWN_SEVERITIES.filter((severity) => !BLOCKING_SEVERITIES.includes(severity)),
    },
    licenses: input.licenses ?? null,
    vulnerabilities: input.vulnerabilities ?? null,
    observed: input.observed ?? null,
    message: buildMessage(status, input.licenses, input.vulnerabilities),
  };
}

/**
 * Full gate. Pure with respect to its injected dependencies: the only impure parts are
 * readFileSync for the lockfile (and the node_modules enrichment) and the auditRunner.
 */
export function runDepAudit(options = {}) {
  const startedMs = Date.now();
  const cwd = options.cwd ? path.resolve(options.cwd) : process.cwd();
  const lockfilePath = options.lockfilePath
    ? path.resolve(cwd, options.lockfilePath)
    : path.join(cwd, "package-lock.json");
  const allowedLicenses = options.allowedLicenses ?? ALLOWED_LICENSES;
  const auditRunner = options.auditRunner ?? createNpmAuditRunner({ cwd, timeoutMs: options.auditTimeoutMs });

  const lockfileInfo = {
    path: lockfilePath,
    lockfileVersion: null,
    sourceOfTruth: LICENSE_SOURCE_OF_TRUTH,
    completeness: LICENSE_SOURCE_COMPLETENESS,
    nodeModulesPresent: existsSync(path.join(cwd, "node_modules")),
  };
  const observed = { node: process.version, vite: null, vitest: null };

  let licenses;
  if (!existsSync(lockfilePath)) {
    licenses = emptyLicenseSection("error", {
      code: "lockfile-missing",
      message: "No lockfile at " + lockfilePath,
    });
  } else {
    let lock = null;
    try {
      lock = JSON.parse(readFileSync(lockfilePath, "utf8"));
    } catch (err) {
      licenses = emptyLicenseSection("error", {
        code: "lockfile-malformed",
        message: "Could not parse " + lockfilePath + ": " + err.message,
      });
    }
    if (lock) {
      lockfileInfo.lockfileVersion = typeof lock.lockfileVersion === "number" ? lock.lockfileVersion : null;
      observed.vite = readLockedVersion(lock, "vite");
      observed.vitest = readLockedVersion(lock, "vitest");
      try {
        const parsed = recordsFromLockfile(lock);
        lockfileInfo.sourceOfTruth = parsed.source;
        const enrichment = enrichLicensesFromInstalledTree(parsed.records, cwd);
        const classified = classifyLicenses(enrichment.records, { allowedLicenses });
        licenses = {
          ...classified,
          rootExcluded: parsed.root,
          skipped: parsed.skipped,
          enrichedFromNodeModules: enrichment.fromNodeModules,
          manifestReadFailures: enrichment.readFailures,
        };
      } catch (err) {
        licenses = emptyLicenseSection("error", { code: "lockfile-unusable", message: err.message });
      }
    }
  }

  let vulnerabilities;
  try {
    vulnerabilities = classifyAuditRun(auditRunner({ cwd }));
  } catch (err) {
    vulnerabilities = {
      status: "error",
      source: "npm audit --json",
      command: null,
      shell: false,
      exitCode: null,
      auditReportVersion: null,
      totals: null,
      findings: [],
      highOrCritical: [],
      moderateLow: [],
      error: { code: "audit-runner-failed", message: err && err.message ? err.message : String(err) },
    };
  }

  return buildResult({
    generatedAt: options.now ? new Date(options.now).toISOString() : new Date().toISOString(),
    durationMs: Date.now() - startedMs,
    cwd,
    lockfile: lockfileInfo,
    allowedLicenses,
    licenses,
    vulnerabilities,
    observed,
  });
}

export function parseCliArgs(argv) {
  const options = { pretty: false, help: false, cwd: null, lockfilePath: null };
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === "--help" || arg === "-h") {
      options.help = true;
      continue;
    }
    if (arg === "--pretty") {
      options.pretty = true;
      continue;
    }
    if (arg === "--cwd") {
      options.cwd = argv[index + 1] ?? null;
      index += 1;
      continue;
    }
    if (arg.startsWith("--cwd=")) {
      options.cwd = arg.slice("--cwd=".length);
      continue;
    }
    if (arg === "--lockfile") {
      options.lockfilePath = argv[index + 1] ?? null;
      index += 1;
      continue;
    }
    if (arg.startsWith("--lockfile=")) {
      options.lockfilePath = arg.slice("--lockfile=".length);
      continue;
    }
    throw new Error("Unknown argument: " + arg);
  }
  return options;
}

/** CLI entry point. Returns the process exit code; never calls process.exit. */
export function main(argv = [], deps = {}) {
  const write = deps.stdout ?? ((chunk) => process.stdout.write(chunk));
  let parsedArgs;
  try {
    parsedArgs = parseCliArgs(argv);
  } catch (err) {
    write(
      JSON.stringify({
        tool: TOOL,
        status: "error",
        exitCode: 1,
        error: { code: "bad-arguments", message: err.message },
        message: "ERROR - " + err.message,
      }) + "\n",
    );
    return 1;
  }
  if (parsedArgs.help) {
    write(USAGE);
    return 0;
  }
  const result = runDepAudit({
    cwd: parsedArgs.cwd ?? undefined,
    lockfilePath: parsedArgs.lockfilePath ?? undefined,
    auditRunner: deps.auditRunner,
    auditTimeoutMs: deps.auditTimeoutMs,
  });
  write((parsedArgs.pretty ? JSON.stringify(result, null, 2) : JSON.stringify(result)) + "\n");
  return result.exitCode;
}

function isDirectInvocation() {
  const entry = process.argv[1];
  if (!entry) return false;
  try {
    return import.meta.url === pathToFileURL(path.resolve(entry)).href;
  } catch {
    return false;
  }
}

if (isDirectInvocation()) {
  process.exitCode = main(process.argv.slice(2));
}

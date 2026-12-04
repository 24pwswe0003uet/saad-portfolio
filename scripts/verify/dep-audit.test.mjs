/**
 * Offline unit tests for dep-audit.mjs.
 * Run with either:
 *   node --test scripts/verify/dep-audit.test.mjs
 *   node scripts/verify/dep-audit.test.mjs
 * No network, no dependence on the live node_modules license set: every case is a fixture.
 */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

import {
  ALLOWED_LICENSES,
  BLOCKING_SEVERITIES,
  classifyAuditRun,
  classifyLicenses,
  enrichLicensesFromInstalledTree,
  evaluateLicenseExpression,
  extractLicense,
  parseLicenseExpression,
  recordsFromLockfile,
  resolveNpmInvocation,
  runDepAudit,
  main,
} from "./dep-audit.mjs";

/* ------------------------------------------------------------------ fixtures */

const ROOT_ENTRY = { name: "fixture-app", version: "1.0.0", private: true, dependencies: { react: "^19.0.0" } };

function lockfileWith(packages) {
  return {
    name: "fixture-app",
    version: "1.0.0",
    lockfileVersion: 3,
    requires: true,
    packages: { "": ROOT_ENTRY, ...packages },
  };
}

function entry(version, license, extra = {}) {
  const value = { version, resolved: "https://example.test/tarball.tgz", integrity: "sha512-fixture", ...extra };
  if (license !== undefined) value.license = license;
  return value;
}

function cleanAudit() {
  return {
    auditReportVersion: 2,
    vulnerabilities: {},
    metadata: { vulnerabilities: { info: 0, low: 0, moderate: 0, high: 0, critical: 0, total: 0 } },
  };
}

function auditWith(severities) {
  const vulnerabilities = {};
  for (const [name, severity] of Object.entries(severities)) {
    vulnerabilities[name] = {
      name,
      severity,
      isDirect: false,
      range: "*",
      via: [
        {
          source: 1,
          name,
          dependency: name,
          title: name + " advisory",
          url: "https://example.test/advisories/" + name,
          severity,
        },
      ],
      fixAvailable: false,
    };
  }
  return { auditReportVersion: 2, vulnerabilities, metadata: { vulnerabilities: {} } };
}

function fakeRunner(payload, options = {}) {
  const calls = [];
  const runner = (context) => {
    calls.push(context);
    const stdout =
      typeof payload === "function"
        ? payload(context)
        : typeof payload === "string"
          ? payload
          : JSON.stringify(payload);
    return {
      command: ["fake-npm", "audit", "--json"],
      how: "fixture",
      shell: false,
      exitCode: options.exitCode ?? 0,
      signal: null,
      stdout,
      stderr: options.stderr ?? "",
      spawnError: options.spawnError ?? null,
      timedOut: options.timedOut ?? false,
    };
  };
  runner.calls = calls;
  return runner;
}

function makeTempDir(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "dep-audit-test-"));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  return dir;
}

function runWithLockfile(t, lock, options = {}) {
  const dir = makeTempDir(t);
  fs.writeFileSync(path.join(dir, "package-lock.json"), typeof lock === "string" ? lock : JSON.stringify(lock));
  return runDepAudit({
    cwd: dir,
    auditRunner: options.auditRunner ?? fakeRunner(cleanAudit()),
  });
}

/* ------------------------------------------------------- expression handling */

test("allowlist is referenced by executable code and admits the permissive set", () => {
  assert.ok(ALLOWED_LICENSES.includes("MIT"));
  assert.ok(ALLOWED_LICENSES.includes("ISC"));
  assert.ok(ALLOWED_LICENSES.includes("Apache-2.0"));
  const result = classifyLicenses([{ name: "ok", version: "1.0.0", path: "node_modules/ok", license: "MIT" }]);
  assert.equal(result.status, "pass");
  assert.equal(result.allowed, 1);
  assert.deepEqual(result.violations, []);
});

test("SPDX expressions: OR needs one allowed operand, AND needs all of them", () => {
  const allowed = (expression) => evaluateLicenseExpression(parseLicenseExpression(expression)).allowed;
  assert.equal(allowed("MIT"), true);
  assert.equal(allowed("(MIT OR GPL-3.0-only)"), true);
  assert.equal(allowed("(MIT AND Apache-2.0)"), true);
  assert.equal(allowed("MIT AND GPL-3.0-only"), false);
  assert.equal(allowed("GPL-3.0-only"), false);
  assert.equal(allowed("mit"), true);
  assert.equal(allowed("MIT*"), true);
});

test("SPDX WITH: the base license governs, exceptions do not widen the allowlist", () => {
  const allowed = (expression) => evaluateLicenseExpression(parseLicenseExpression(expression)).allowed;
  assert.equal(allowed("Apache-2.0 WITH LLVM-exception"), true);
  assert.equal(allowed("GPL-2.0-only WITH Classpath-exception-2.0"), false);
});

test("unparseable license values are rejected, not guessed", () => {
  // Malformed SPDX expressions throw at parse time.
  assert.throws(() => parseLicenseExpression("SEE LICENSE IN LICENSE.txt"));
  assert.throws(() => parseLicenseExpression("MIT AND"));
  assert.throws(() => parseLicenseExpression("(MIT"));
  assert.throws(() => parseLicenseExpression(""));
  assert.throws(() => parseLicenseExpression(null));

  // "UNLICENSED" is a parseable SPDX token but not on the allowlist; it must be
  // rejected at evaluation time (never silently passed).
  const unlicensed = evaluateLicenseExpression(parseLicenseExpression("UNLICENSED"));
  assert.equal(unlicensed.allowed, false);
  assert.deepEqual(unlicensed.offending, ["UNLICENSED"]);
});

test("extractLicense handles string, legacy object and legacy licenses array", () => {
  assert.deepEqual(extractLicense({ license: "MIT" }), { expression: "MIT", field: "license" });
  assert.deepEqual(extractLicense({ license: { type: "ISC" } }), { expression: "ISC", field: "license.type" });
  assert.deepEqual(extractLicense({ licenses: [{ type: "MIT" }] }), { expression: "MIT", field: "licenses" });
  assert.deepEqual(extractLicense({ licenses: [{ type: "MIT" }, { type: "Apache-2.0" }] }), {
    expression: "(MIT OR Apache-2.0)",
    field: "licenses",
  });
  assert.deepEqual(extractLicense({}), { expression: null, field: null });
  assert.deepEqual(extractLicense(null), { expression: null, field: null });
});

/* ------------------------------------------------------------ tree coverage */

test("recordsFromLockfile walks the packages map: nested duplicates, dev flags, root, links", () => {
  const lock = lockfileWith({
    "node_modules/left-pad": entry("1.0.0", "MIT", { dev: true }),
    "node_modules/left-pad/node_modules/inner": entry("2.0.0", "ISC", { dev: true }),
    "node_modules/react": entry("19.0.0", "MIT"),
    "node_modules/@scope/pkg": entry("3.0.0", "Apache-2.0", { dev: true }),
    "node_modules/workspace-link": { link: true, resolved: "../workspace-link" },
  });
  const parsed = recordsFromLockfile(lock);
  assert.equal(parsed.lockfileVersion, 3);
  assert.equal(parsed.root.private, true);
  assert.equal(parsed.root.license, null);
  assert.equal(parsed.records.length, 4);
  const names = parsed.records.map((record) => record.path);
  // Deterministic sort is by (name, version, path). "inner" sorts before "left-pad" by name.
  assert.deepEqual(names, [
    "node_modules/@scope/pkg",
    "node_modules/left-pad/node_modules/inner",
    "node_modules/left-pad",
    "node_modules/react",
  ]);
  const classified = classifyLicenses(parsed.records);
  assert.equal(classified.packagesChecked, 4);
  assert.equal(classified.devPackages, 3);
  assert.equal(classified.prodPackages, 1);
  assert.equal(classified.status, "pass");
  assert.deepEqual(parsed.skipped, [{ path: "node_modules/workspace-link", reason: "workspace-link" }]);
});

test("the private root package is excluded from the scan and never reported as a violation", (t) => {
  const result = runWithLockfile(t, lockfileWith({}));
  assert.equal(result.licenses.packagesChecked, 0);
  assert.equal(result.licenses.status, "skip");
  assert.equal(result.licenses.rootExcluded.private, true);
  assert.equal(result.licenses.rootExcluded.license, null);
  assert.deepEqual(result.licenses.violations, []);
  assert.equal(result.status, "pass");
  assert.equal(result.exitCode, 0);
});

test("lockfileVersion 1 falls back to the nested dependencies tree", () => {
  const lock = { name: "old", version: "1.0.0", lockfileVersion: 1, dependencies: { foo: { version: "1.0.0", dependencies: { bar: { version: "2.0.0" } } } } };
  const parsed = recordsFromLockfile(lock);
  assert.match(parsed.source, /dependencies/);
  assert.equal(parsed.records.length, 2);
  // Deterministic sort is by (name, version, path). "bar" sorts before "foo" by name.
  assert.deepEqual(parsed.records.map((record) => record.path), [
    "node_modules/foo/node_modules/bar",
    "node_modules/foo",
  ]);
  assert.equal(parsed.records.find((r) => r.name === "foo").license, null);
});

test("a lockfile with neither map nor tree is an error, not an empty pass", () => {
  assert.throws(() => recordsFromLockfile({ name: "x", version: "1.0.0" }), /neither/);
  assert.throws(() => recordsFromLockfile(null), /not a JSON object/);
});

/* --------------------------------------------------------- license verdicts */

test("a GPL package fails the scan and the violation names it", (t) => {
  const lock = lockfileWith({ "node_modules/copyleft": entry("1.0.0", "GPL-3.0-only", { dev: true }) });
  const result = runWithLockfile(t, lock);
  assert.equal(result.status, "fail");
  assert.equal(result.exitCode, 1);
  assert.equal(result.licenses.status, "fail");
  assert.equal(result.licenses.notAllowed, 1);
  const violation = result.licenses.violations[0];
  assert.equal(violation.package, "copyleft");
  assert.equal(violation.reason, "license-not-allowed");
  assert.match(violation.message, /copyleft@1\.0\.0/);
});

test("a missing license is reported as license-unknown and fails instead of passing silently", (t) => {
  const lock = lockfileWith({ "node_modules/mystery": entry("1.0.0", undefined, { dev: true }) });
  const result = runWithLockfile(t, lock);
  assert.equal(result.status, "fail");
  assert.equal(result.exitCode, 1);
  assert.equal(result.licenses.unknown, 1);
  assert.equal(result.licenses.violations[0].reason, "license-unknown");
  assert.equal(result.licenses.violations[0].package, "mystery");
  assert.equal(result.licenses.licenseSources.none, 1);
});

test("an unparseable license value fails as license-unrecognized", (t) => {
  const lock = lockfileWith({ "node_modules/proprietary": entry("1.0.0", "SEE LICENSE IN LICENSE.txt", { dev: true }) });
  const result = runWithLockfile(t, lock);
  assert.equal(result.status, "fail");
  assert.equal(result.licenses.unrecognized, 1);
  assert.equal(result.licenses.violations[0].reason, "license-unrecognized");
});

test("license lookup falls back to the installed package.json, and its absence stays unknown", (t) => {
  const dir = makeTempDir(t);
  fs.mkdirSync(path.join(dir, "node_modules", "from-disk"), { recursive: true });
  fs.writeFileSync(path.join(dir, "node_modules", "from-disk", "package.json"), JSON.stringify({ name: "from-disk", license: "ISC" }));

  const records = [
    { name: "from-disk", version: "1.0.0", path: "node_modules/from-disk", license: null, licenseSource: null },
    { name: "not-installed", version: "1.0.0", path: "node_modules/not-installed", license: null, licenseSource: null },
  ];
  const enriched = enrichLicensesFromInstalledTree(records, dir);
  assert.equal(enriched.fromNodeModules, 1);
  assert.equal(enriched.readFailures, 1);
  assert.equal(enriched.records[0].license, "ISC");
  assert.equal(enriched.records[0].licenseSource, "node_modules");
  assert.equal(enriched.records[1].license, null);
  assert.equal(enriched.records[1].licenseSource, "none");

  const classified = classifyLicenses(enriched.records);
  assert.equal(classified.status, "fail");
  assert.equal(classified.violations.length, 1);
  assert.equal(classified.violations[0].package, "not-installed");
});

/* --------------------------------------------------------- audit verdicts */

test("high or critical vulnerabilities fail the gate", (t) => {
  const lock = lockfileWith({ "node_modules/ok": entry("1.0.0", "MIT") });
  const result = runWithLockfile(t, lock, { auditRunner: fakeRunner(auditWith({ bad: "critical" }), { exitCode: 1 }) });
  assert.equal(result.vulnerabilities.status, "fail");
  assert.equal(result.vulnerabilities.highOrCritical.length, 1);
  assert.equal(result.vulnerabilities.highOrCritical[0].package, "bad");
  assert.equal(result.status, "fail");
  assert.equal(result.exitCode, 1);
  assert.deepEqual(BLOCKING_SEVERITIES, ["high", "critical"]);
});

test("moderate and low vulnerabilities do not fail the gate, even when npm exits 1", (t) => {
  const lock = lockfileWith({ "node_modules/ok": entry("1.0.0", "MIT") });
  const runner = fakeRunner(auditWith({ meh: "moderate", tiny: "low" }), { exitCode: 1 });
  const result = runWithLockfile(t, lock, { auditRunner: runner });
  assert.equal(result.vulnerabilities.status, "pass");
  assert.equal(result.vulnerabilities.highOrCritical.length, 0);
  assert.equal(result.vulnerabilities.moderateLow.length, 2);
  assert.equal(result.status, "pass");
  assert.equal(result.exitCode, 0);
});

test("unparseable npm audit output is an error with a non-zero exit, never a pass", (t) => {
  const lock = lockfileWith({ "node_modules/ok": entry("1.0.0", "MIT") });
  const result = runWithLockfile(t, lock, { auditRunner: fakeRunner("this is not json", { exitCode: 1 }) });
  assert.equal(result.vulnerabilities.status, "error");
  assert.equal(result.vulnerabilities.error.code, "audit-malformed-json");
  assert.equal(result.status, "error");
  assert.equal(result.exitCode, 1);
  assert.notEqual(result.status, "pass");
  assert.deepEqual(result.vulnerabilities.highOrCritical, []);
});

test("empty npm audit stdout is an error, not a clean result", (t) => {
  const lock = lockfileWith({ "node_modules/ok": entry("1.0.0", "MIT") });
  const result = runWithLockfile(t, lock, { auditRunner: fakeRunner("", { exitCode: 1, stderr: "ENOTFOUND registry" }) });
  assert.equal(result.vulnerabilities.status, "error");
  assert.equal(result.vulnerabilities.error.code, "audit-empty-output");
  assert.match(result.vulnerabilities.error.message, /ENOTFOUND/);
  assert.equal(result.exitCode, 1);
});

test("npm audit error payloads and spawn failures are errors, not passes", (t) => {
  const lock = lockfileWith({ "node_modules/ok": entry("1.0.0", "MIT") });
  const payloadError = runWithLockfile(t, lock, {
    auditRunner: fakeRunner({ error: { code: "ENETUNREACH", summary: "network unreachable" } }, { exitCode: 1 }),
  });
  assert.equal(payloadError.vulnerabilities.status, "error");
  assert.equal(payloadError.vulnerabilities.error.code, "audit-command-error");
  assert.equal(payloadError.exitCode, 1);

  const spawnFailure = runWithLockfile(t, lock, {
    auditRunner: fakeRunner("", { spawnError: "ENOENT: npm not found" }),
  });
  assert.equal(spawnFailure.vulnerabilities.status, "error");
  assert.equal(spawnFailure.vulnerabilities.error.code, "audit-spawn-failed");
  assert.equal(spawnFailure.exitCode, 1);
});

test("a non-zero audit exit with zero parsed findings is inconsistent and errors", (t) => {
  const lock = lockfileWith({ "node_modules/ok": entry("1.0.0", "MIT") });
  const result = runWithLockfile(t, lock, { auditRunner: fakeRunner(cleanAudit(), { exitCode: 1 }) });
  assert.equal(result.vulnerabilities.status, "error");
  assert.equal(result.vulnerabilities.error.code, "audit-inconsistent");
  assert.equal(result.exitCode, 1);
});

test("classifyAuditRun rejects malformed vulnerability entries", () => {
  const section = classifyAuditRun({ command: null, exitCode: 0, stdout: JSON.stringify({ vulnerabilities: { x: { severity: "spicy" } } }) });
  assert.equal(section.status, "error");
  assert.equal(section.error.code, "audit-unrecognised-payload");
});

/* ------------------------------------------------------------ tool failures */

test("a missing lockfile errors out instead of skipping to a pass", (t) => {
  const dir = makeTempDir(t);
  const result = runDepAudit({ cwd: dir, auditRunner: fakeRunner(cleanAudit()) });
  assert.equal(result.licenses.status, "error");
  assert.equal(result.licenses.error.code, "lockfile-missing");
  assert.equal(result.status, "error");
  assert.equal(result.exitCode, 1);
});

test("a malformed lockfile errors out", (t) => {
  const result = runWithLockfile(t, "{ not json");
  assert.equal(result.licenses.status, "error");
  assert.equal(result.licenses.error.code, "lockfile-malformed");
  assert.equal(result.status, "error");
  assert.equal(result.exitCode, 1);
});

/* --------------------------------------------------------------- CLI contract */

test("CLI prints exactly one JSON object on stdout and returns the gate exit code", (t) => {
  const dir = makeTempDir(t);
  fs.writeFileSync(
    path.join(dir, "package-lock.json"),
    JSON.stringify(lockfileWith({ "node_modules/copyleft": entry("1.0.0", "GPL-3.0-only", { dev: true }) })),
  );
  const chunks = [];
  const code = main(["--cwd", dir, "--lockfile", "package-lock.json"], {
    stdout: (chunk) => chunks.push(chunk),
    auditRunner: fakeRunner(cleanAudit()),
  });
  const text = chunks.join("");
  assert.equal(text.trimEnd().split("\n").length, 1);
  const parsed = JSON.parse(text);
  assert.equal(parsed.tool, "dep-audit");
  assert.equal(parsed.status, "fail");
  assert.equal(parsed.exitCode, 1);
  assert.equal(code, 1);
  assert.match(parsed.message, /FAIL/);
});

test("CLI rejects unknown arguments with a machine-readable error", () => {
  const chunks = [];
  const code = main(["--nope"], { stdout: (chunk) => chunks.push(chunk) });
  const parsed = JSON.parse(chunks.join(""));
  assert.equal(code, 1);
  assert.equal(parsed.status, "error");
  assert.equal(parsed.error.code, "bad-arguments");
});

test("two runs over the same fixture produce identical output apart from timing", (t) => {
  const dir = makeTempDir(t);
  fs.writeFileSync(
    path.join(dir, "package-lock.json"),
    JSON.stringify(
      lockfileWith({
        "node_modules/a": entry("1.0.0", "MIT", { dev: true }),
        "node_modules/b": entry("2.0.0", "GPL-3.0-only", { dev: true }),
        "node_modules/c": entry("3.0.0", undefined, { dev: true }),
      }),
    ),
  );
  const once = runDepAudit({ cwd: dir, auditRunner: fakeRunner(auditWith({ b: "high" }), { exitCode: 1 }) });
  const twice = runDepAudit({ cwd: dir, auditRunner: fakeRunner(auditWith({ b: "high" }), { exitCode: 1 }) });
  const stable = (result) => JSON.stringify({ ...result, generatedAt: null, durationMs: null });
  assert.equal(stable(once), stable(twice));
  assert.equal(once.licenses.violations.length, 2);
});

/* ------------------------------------------------------- cross-platform spawn */

test("npm is located without a shell and without any redirection in its arguments", () => {
  const viaEnv = resolveNpmInvocation({
    execPath: "C:\\nodejs\\node.exe",
    platform: "win32",
    env: { npm_execpath: "C:\\nodejs\\node_modules\\npm\\bin\\npm-cli.js" },
  });
  assert.equal(viaEnv.shell, false);
  assert.equal(viaEnv.command, "C:\\nodejs\\node.exe");
  assert.deepEqual(viaEnv.args, ["C:\\nodejs\\node_modules\\npm\\bin\\npm-cli.js", "audit", "--json"]);

  const noEnv = resolveNpmInvocation({
    execPath: "/usr/local/bin/node",
    platform: "linux",
    env: {},
    fileExists: () => false,
  });
  assert.equal(noEnv.shell, false);
  assert.equal(noEnv.command, "npm");

  for (const invocation of [viaEnv, noEnv]) {
    for (const arg of invocation.args) {
      assert.equal(/[<>|&]/.test(arg), false, "argument must not contain shell metacharacters: " + arg);
    }
  }
});

test("source hygiene: no shell redirects, no exec helpers, shell disabled", () => {
  const here = path.dirname(fileURLToPath(import.meta.url));
  const source = fs.readFileSync(path.join(here, "dep-audit.mjs"), "utf8");
  for (const needle of ["/dev/null", "NUL", "execSync(", "shell: true", "exec("]) {
    assert.equal(source.includes(needle), false, 'dep-audit.mjs must not contain "' + needle + '"');
  }
  assert.ok(source.includes("spawnSync"), "dep-audit.mjs must spawn children with spawnSync");
  assert.ok(source.includes("shell: false"), "dep-audit.mjs must spawn children with the shell disabled");
});

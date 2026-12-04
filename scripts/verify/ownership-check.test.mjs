import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';

function run(cmd, args, cwd) {
  const res = spawnSync(cmd, args, { cwd, encoding: 'utf-8' });
  return { status: res.status ?? 0, stdout: (res.stdout || '').trim(), stderr: (res.stderr || '').trim() };
}

function initTempRepo() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'oc-ownership-'));
  run('git', ['init'], dir);
  run('git', ['config', 'user.email', 'test@example.com'], dir);
  run('git', ['config', 'user.name', 'Test User'], dir);
  // Create initial commit
  fs.writeFileSync(path.join(dir, 'README.md'), '# test\n');
  run('git', ['add', 'README.md'], dir);
  run('git', ['commit', '-m', 'init'], dir);
  return dir;
}

test('ownership-check: empty repo changes -> skip with basis range and evaluatedFiles 0', () => {
  const dir = initTempRepo();
  const script = path.resolve('scripts/verify/ownership-check.mjs');
  const res = run('node', [script], dir);
  // Should skip (no staged, no changes vs root..HEAD in clean state? Or depending on base logic)
  assert.equal(res.status, 0);
  const json = JSON.parse(res.stdout || res.stderr);
  assert.equal(json.status, 'skip');
  assert.equal(json.evaluatedFiles, 0);
  assert.ok(json.basis === 'range' || json.basis === 'index');
});

test('ownership-check: untracked file causes evaluation in range mode and can violate contract (exit 1)', () => {
  const dir = initTempRepo();
  // Create an untracked file
  fs.writeFileSync(path.join(dir, 'forbidden.txt'), 'nope');
  const script = path.resolve('scripts/verify/ownership-check.mjs');
  // Create a temp contract file that forbids forbidden.txt
  const contractPath = path.join(dir, 'contract.md');
  fs.writeFileSync(
    contractPath,
    `---\nallowed_files: ["README.md"]\nforbidden_files: ["forbidden.txt"]\n---\n`
  );
  const res = run('node', [script, contractPath], dir);
  assert.equal(res.status, 1);
  const out = res.stderr || res.stdout;
  const json = JSON.parse(out);
  assert.equal(json.status, 'fail');
  assert.equal(json.basis, 'range');
  assert.ok(json.evaluatedFiles >= 1);
  assert.ok(Array.isArray(json.violations));
});

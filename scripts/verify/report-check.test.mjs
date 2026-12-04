import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';

const SCRIPT = path.resolve('scripts/verify/report-check.mjs');

function git(dir, args) {
  const res = spawnSync('git', args, { cwd: dir, encoding: 'utf-8' });
  assert.equal(res.status, 0, `git ${args.join(' ')} failed: ${(res.stderr || '').trim()}`);
  return (res.stdout || '').trim();
}

function run(dir, args) {
  const res = spawnSync('node', [SCRIPT, ...args], { cwd: dir, encoding: 'utf-8' });
  const out = (res.stdout || '').trim() || (res.stderr || '').trim();
  return { status: res.status ?? 0, out, json: out ? JSON.parse(out) : null };
}

function initTempRepo(prefix) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  git(dir, ['init']);
  git(dir, ['config', 'user.email', 'test@example.com']);
  git(dir, ['config', 'user.name', 'Test User']);
  fs.writeFileSync(path.join(dir, 'README.md'), '# test\n');
  git(dir, ['add', 'README.md']);
  git(dir, ['commit', '-m', 'init']);
  return dir;
}

// Reports are written OUTSIDE the repository under test, so that the report file itself is
// never part of the change set being evaluated. (A separate mkdtemp, not a sibling path.)
function writeReportOutsideRepo(content) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'oc-report-file-'));
  const file = path.join(dir, 'report.md');
  fs.writeFileSync(file, content);
  return file;
}

function writeReportInsideRepo(repoDir, content) {
  const file = path.join(repoDir, 'report.md');
  fs.writeFileSync(file, content);
  return file;
}

test('report-check: no report path -> skip, with evaluatedFiles and basis present', () => {
  const dir = initTempRepo('oc-report-none-');
  const res = run(dir, []);
  assert.equal(res.status, 0);
  assert.equal(res.json.status, 'skip');
  assert.equal(res.json.evaluatedFiles, 0);
  assert.ok(Object.hasOwn(res.json, 'basis'), 'basis must be present on every output path');
  assert.notEqual(res.json.status, 'pass');
});

test('report-check: fully empty change set -> skip, never pass', () => {
  const dir = initTempRepo('oc-report-empty-');
  assert.equal(git(dir, ['status', '--porcelain', '-uall']), '', 'fixture must start clean');
  // Report lives outside the repo under test: this is what makes the premise genuinely empty.
  const reportPath = writeReportOutsideRepo('# Report\n\n## 2. Files modified\n\n- none\n');
  const res = run(dir, [reportPath]);
  assert.equal(res.status, 0);
  assert.equal(res.json.status, 'skip');
  assert.equal(res.json.evaluatedFiles, 0);
  assert.equal(res.json.basis, 'range');
});

test('report-check: empty index + populated range -> basis range, not index', () => {
  const dir = initTempRepo('oc-report-range-');
  fs.mkdirSync(path.join(dir, 'src'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'src', 'thing.ts'), 'export const thing = 1;\n');
  const reportPath = writeReportOutsideRepo('# Report\n\n## 2. Files modified\n\n- `src/thing.ts`\n');
  const res = run(dir, [reportPath]);
  assert.equal(res.status, 0);
  assert.equal(res.json.status, 'pass');
  assert.equal(res.json.basis, 'range');
  assert.notEqual(res.json.basis, 'index');
  assert.equal(res.json.evaluatedFiles, 1);
});

test('report-check: staged change -> basis index', () => {
  const dir = initTempRepo('oc-report-index-');
  fs.writeFileSync(path.join(dir, 'staged.ts'), 'export const staged = 1;\n');
  git(dir, ['add', 'staged.ts']);
  const reportPath = writeReportOutsideRepo('# Report\n\n## 2. Files modified\n\n- `staged.ts`\n');
  const res = run(dir, [reportPath]);
  assert.equal(res.status, 0);
  assert.equal(res.json.basis, 'index');
  assert.equal(res.json.evaluatedFiles, 1);
});

test('report-check: an unlisted change fails with exit 1 and names it', () => {
  const dir = initTempRepo('oc-report-missing-');
  fs.writeFileSync(path.join(dir, 'a.ts'), 'a\n');
  fs.writeFileSync(path.join(dir, 'b.ts'), 'b\n');
  const reportPath = writeReportOutsideRepo('# Report\n\n## 2. Files modified\n\n- `a.ts`\n');
  const res = run(dir, [reportPath]);
  assert.equal(res.status, 1);
  assert.equal(res.json.status, 'fail');
  assert.deepEqual(res.json.missingFromReport, ['b.ts']);
  assert.deepEqual(res.json.extraInReport, []);
  assert.equal(res.json.evaluatedFiles, 2);
});

test('report-check: a listed file that did not change fails with extraInReport', () => {
  const dir = initTempRepo('oc-report-extra-');
  fs.writeFileSync(path.join(dir, 'a.ts'), 'a\n');
  const reportPath = writeReportOutsideRepo('# Report\n\n## 2. Files modified\n\n- `a.ts`\n- `ghost.ts`\n');
  const res = run(dir, [reportPath]);
  assert.equal(res.status, 1);
  assert.deepEqual(res.json.extraInReport, ['ghost.ts']);
  assert.deepEqual(res.json.missingFromReport, []);
});

test('report-check: the report itself is excluded from the compared set', () => {
  const dir = initTempRepo('oc-report-self-');
  fs.writeFileSync(path.join(dir, 'a.ts'), 'a\n');
  // Report lives INSIDE the repo and is therefore an untracked change of its own.
  const reportPath = writeReportInsideRepo(dir, '# Report\n\n## 2. Files modified\n\n- `a.ts`\n');
  const res = run(dir, [reportPath]);
  assert.equal(res.status, 0, `report must not be required to list itself (${res.out})`);
  assert.equal(res.json.status, 'pass');
  assert.equal(res.json.evaluatedFiles, 1);
});

test('report-check: prose and fenced blocks in the section are not treated as paths', () => {
  const dir = initTempRepo('oc-report-prose-');
  fs.writeFileSync(path.join(dir, 'a.ts'), 'a\n');
  const reportPath = writeReportOutsideRepo(
    [
      '# Report',
      '',
      '## 2. Files modified',
      '',
      'Observed via `git status --short` (orchestrator run, before attempt 2):',
      '',
      '- `a.ts`',
      '- none of the other files were staged',
      '',
      '```',
      'not-a-real-path.ts',
      '```',
      '',
      '## 3. Commands run',
      '',
      '- `unrelated/after-the-section.ts`',
      '',
    ].join('\n')
  );
  const res = run(dir, [reportPath]);
  assert.equal(res.status, 0, `prose must not be parsed as filenames (${res.out})`);
  assert.equal(res.json.status, 'pass');
  assert.equal(res.json.evaluatedFiles, 1);
});

test('report-check: untracked directories are expanded to files (-uall)', () => {
  const dir = initTempRepo('oc-report-uall-');
  fs.mkdirSync(path.join(dir, 'newdir'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'newdir', 'one.ts'), '1\n');
  fs.writeFileSync(path.join(dir, 'newdir', 'two.ts'), '2\n');
  const reportPath = writeReportOutsideRepo(
    '# Report\n\n## 2. Files modified\n\n- `newdir/one.ts`\n- `newdir/two.ts`\n'
  );
  const res = run(dir, [reportPath]);
  assert.equal(res.status, 0, `untracked dir must be evaluated per file (${res.out})`);
  assert.equal(res.json.evaluatedFiles, 2);
});

test('report-check: --base is honoured (HEAD..HEAD skips, first commit..HEAD passes)', () => {
  const dir = initTempRepo('oc-report-base-');
  const firstCommit = git(dir, ['rev-list', '--max-parents=0', 'HEAD']);
  fs.writeFileSync(path.join(dir, 'committed.ts'), 'export const committed = 1;\n');
  git(dir, ['add', 'committed.ts']);
  git(dir, ['commit', '-m', 'second']);
  const reportPath = writeReportOutsideRepo(
    '# Report\n\n## 2. Files modified\n\n- `committed.ts`\n'
  );

  const atHead = run(dir, ['--base', 'HEAD', reportPath]);
  assert.equal(atHead.status, 0);
  assert.equal(atHead.json.status, 'skip');
  assert.equal(atHead.json.evaluatedFiles, 0);

  const atRoot = run(dir, ['--base', firstCommit, reportPath]);
  assert.equal(atRoot.status, 0, `first-commit base must see the second commit (${atRoot.out})`);
  assert.equal(atRoot.json.status, 'pass');
  assert.equal(atRoot.json.basis, 'range');
  assert.equal(atRoot.json.evaluatedFiles, 1);
});

import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { cleanArtifactsForCommand } from '../scripts/clean-artifacts.mjs';

const TEST_DIR = dirname(fileURLToPath(import.meta.url));
const KIT_ROOT = resolve(TEST_DIR, '..');

const FAKE_UMBRELLA_WIN = 'C:\\dev\\ingress-shards';
const FAKE_UMBRELLA_POSIX = '/workspace/ingress-shards';
const UNRELATED_CWD = '/workspace/unrelated-app';

function runGuard(script, payload, extraArgs = []) {
  return JSON.parse(
    execFileSync('node', [script, ...extraArgs], {
      input: typeof payload === 'string' ? payload : JSON.stringify(payload),
      encoding: 'utf8',
      stdio: ['pipe', 'pipe', 'pipe']
    })
  );
}

test('guard-antigravity.mjs emits valid Antigravity PreToolUse JSON and returns auto_approve for allowlisted commands in Ingress workspaces', () => {
  const script = resolve(KIT_ROOT, 'scripts/guard-antigravity.mjs');

  const denyOut = runGuard(script, {
    cwd: FAKE_UMBRELLA_WIN,
    workspacePaths: [FAKE_UMBRELLA_WIN],
    toolCall: { args: { CommandLine: 'echo .secrets' } }
  });
  assert.equal(denyOut.decision, 'deny');
  assert.ok(denyOut.reason);

  const forceAskOut = runGuard(script, {
    cwd: FAKE_UMBRELLA_WIN,
    toolCall: { args: { CommandLine: 'git -C ingress-events-core commit -m "fix: bug"' } }
  });
  assert.equal(forceAskOut.decision, 'force_ask');
  assert.match(forceAskOut.reason, /make it so/i);

  const allowInWorkspaceOut = runGuard(script, {
    cwd: FAKE_UMBRELLA_WIN,
    toolCall: { args: { CommandLine: 'yarn --cwd ingress-events-core validate' } }
  });
  assert.deepEqual(allowInWorkspaceOut, { decision: 'auto_approve' });

  for (const ghCmd of ['gh pr view 42', 'gh pr create --draft']) {
    const ghOut = runGuard(script, {
      cwd: FAKE_UMBRELLA_WIN,
      toolCall: { args: { CommandLine: ghCmd } }
    });
    assert.equal(ghOut.decision, 'force_ask');
    assert.match(ghOut.reason, /make it so/i);
  }

  const askInWorkspaceOut = runGuard(script, {
    cwd: FAKE_UMBRELLA_WIN,
    toolCall: { args: { CommandLine: 'yarn --cwd ingress-events-core clean:all' } }
  });
  assert.equal(askInWorkspaceOut.decision, 'ask');
  assert.match(askInWorkspaceOut.reason, /allowlist/i);

  const askUnrelatedOut = runGuard(script, {
    cwd: UNRELATED_CWD,
    workspacePaths: [UNRELATED_CWD],
    toolCall: { args: { CommandLine: 'yarn validate' } }
  });
  assert.deepEqual(askUnrelatedOut, { decision: 'ask' });

  const workspacePathsOnlyOut = runGuard(script, {
    cwd: '',
    workspacePaths: [FAKE_UMBRELLA_WIN],
    toolCall: { args: { CommandLine: 'npm --prefix ingress-events-ai-kit test' } }
  });
  assert.deepEqual(workspacePathsOnlyOut, { decision: 'auto_approve' });

  assert.deepEqual(runGuard(script, '{not valid json'), { decision: 'ask' });
});

test('guard-claude.mjs emits valid Claude Code PreToolUse JSON', () => {
  const script = resolve(KIT_ROOT, 'scripts/guard-claude.mjs');

  const denyOut = runGuard(script, {
    cwd: FAKE_UMBRELLA_WIN,
    tool_input: { command: 'echo .secrets' }
  });
  assert.equal(denyOut.hookSpecificOutput.hookEventName, 'PreToolUse');
  assert.equal(denyOut.hookSpecificOutput.permissionDecision, 'deny');
  assert.ok(denyOut.hookSpecificOutput.permissionDecisionReason);

  const askOut = runGuard(script, {
    cwd: FAKE_UMBRELLA_WIN,
    tool_input: { command: 'git -C ingress-events-core push' }
  });
  assert.equal(askOut.hookSpecificOutput.hookEventName, 'PreToolUse');
  assert.equal(askOut.hookSpecificOutput.permissionDecision, 'ask');
  assert.match(askOut.hookSpecificOutput.permissionDecisionReason, /make it so/i);

  const allowOut = runGuard(script, {
    cwd: FAKE_UMBRELLA_WIN,
    tool_input: { command: 'npm --prefix ingress-shards.github.io run validate' }
  });
  assert.deepEqual(allowOut, {
    hookSpecificOutput: {
      hookEventName: 'PreToolUse',
      permissionDecision: 'allow'
    }
  });

  for (const ghCmd of ['gh pr view 42', 'gh pr create --draft']) {
    const ghOut = runGuard(script, {
      cwd: FAKE_UMBRELLA_WIN,
      tool_input: { command: ghCmd }
    });
    assert.equal(ghOut.hookSpecificOutput.permissionDecision, 'ask');
    assert.match(ghOut.hookSpecificOutput.permissionDecisionReason, /make it so/i);
  }

  const passOut = runGuard(script, {
    cwd: FAKE_UMBRELLA_WIN,
    tool_input: { command: 'npm --prefix ingress-shards.github.io run analyze' }
  });
  assert.deepEqual(passOut, {});

  const unrelatedOut = runGuard(script, {
    cwd: UNRELATED_CWD,
    workspacePaths: [UNRELATED_CWD],
    tool_input: { command: 'yarn validate' }
  });
  assert.deepEqual(unrelatedOut, {});

  assert.deepEqual(runGuard(script, '{not valid json'), {});
});

test('guard-antigravity.mjs --file blocks .secrets path args, ignores content keys, and defers safe files with ask', () => {
  const script = resolve(KIT_ROOT, 'scripts/guard-antigravity.mjs');
  const runFileGuard = (payload) => runGuard(script, payload, ['--file']);

  const readSecrets = runFileGuard({
    cwd: FAKE_UMBRELLA_WIN,
    toolCall: { name: 'read_file', args: { Path: `${FAKE_UMBRELLA_WIN}\\.secrets` } }
  });
  assert.equal(readSecrets.decision, 'deny');
  assert.ok(readSecrets.reason);

  const editSecrets = runFileGuard({
    cwd: FAKE_UMBRELLA_POSIX,
    toolCall: { name: 'edit_file', args: { TargetFile: `${FAKE_UMBRELLA_POSIX}/.secrets`, Replacement: 'x' } }
  });
  assert.equal(editSecrets.decision, 'deny');
  assert.ok(editSecrets.reason);

  const grepSecrets = runFileGuard({
    cwd: FAKE_UMBRELLA_WIN,
    toolCall: { name: 'grep_search', args: { SearchPath: `${FAKE_UMBRELLA_WIN}\\.secrets`, Query: 'KEY' } }
  });
  assert.equal(grepSecrets.decision, 'deny');
  assert.ok(grepSecrets.reason);

  const editContentMentioningSecrets = runFileGuard({
    cwd: FAKE_UMBRELLA_WIN,
    toolCall: {
      name: 'edit_file',
      args: { Path: `${FAKE_UMBRELLA_WIN}\\README.md`, Replacement: 'never touch .secrets' }
    }
  });
  assert.deepEqual(editContentMentioningSecrets, { decision: 'ask' });

  const readExampleSecrets = runFileGuard({
    cwd: FAKE_UMBRELLA_WIN,
    toolCall: { name: 'read_file', args: { Path: `${FAKE_UMBRELLA_WIN}\\.secrets.example` } }
  });
  assert.deepEqual(readExampleSecrets, { decision: 'ask' });

  const unrelatedSecrets = runFileGuard({
    cwd: UNRELATED_CWD,
    workspacePaths: [UNRELATED_CWD],
    toolCall: { name: 'read_file', args: { Path: `${UNRELATED_CWD}/.secrets` } }
  });
  assert.deepEqual(unrelatedSecrets, { decision: 'ask' });

  assert.deepEqual(runFileGuard('{not valid json'), { decision: 'ask' });
});

test('guard-claude.mjs --file blocks .secrets path args, ignores content keys, and passes safe files with {}', () => {
  const script = resolve(KIT_ROOT, 'scripts/guard-claude.mjs');
  const runFileGuard = (payload) => runGuard(script, payload, ['--file']);

  const readSecrets = runFileGuard({
    cwd: FAKE_UMBRELLA_WIN,
    tool_name: 'Read',
    tool_input: { file_path: `${FAKE_UMBRELLA_WIN}\\.secrets` }
  });
  assert.equal(readSecrets.hookSpecificOutput.hookEventName, 'PreToolUse');
  assert.equal(readSecrets.hookSpecificOutput.permissionDecision, 'deny');
  assert.ok(readSecrets.hookSpecificOutput.permissionDecisionReason);

  const emptyCwdIngressSecrets = runFileGuard({
    cwd: '',
    tool_name: 'Read',
    tool_input: { file_path: `${FAKE_UMBRELLA_WIN}\\.secrets` }
  });
  assert.equal(emptyCwdIngressSecrets.hookSpecificOutput.permissionDecision, 'deny');

  const unrelatedCwdIngressSecrets = runFileGuard({
    cwd: UNRELATED_CWD,
    tool_name: 'Read',
    tool_input: { file_path: `${FAKE_UMBRELLA_WIN}\\.secrets` }
  });
  assert.equal(unrelatedCwdIngressSecrets.hookSpecificOutput.permissionDecision, 'deny');

  const notebookSecrets = runFileGuard({
    cwd: FAKE_UMBRELLA_POSIX,
    tool_name: 'NotebookEdit',
    tool_input: { notebook_path: `${FAKE_UMBRELLA_POSIX}/.secrets` }
  });
  assert.equal(notebookSecrets.hookSpecificOutput.permissionDecision, 'deny');

  const grepSecrets = runFileGuard({
    cwd: FAKE_UMBRELLA_POSIX,
    tool_name: 'Grep',
    tool_input: { path: `${FAKE_UMBRELLA_POSIX}/.secrets`, pattern: 'KEY' }
  });
  assert.equal(grepSecrets.hookSpecificOutput.permissionDecision, 'deny');

  const editContentMentioningSecrets = runFileGuard({
    cwd: FAKE_UMBRELLA_WIN,
    tool_name: 'Edit',
    tool_input: { file_path: `${FAKE_UMBRELLA_WIN}\\README.md`, new_string: 'never touch .secrets' }
  });
  assert.deepEqual(editContentMentioningSecrets, {});

  const unrelatedSecrets = runFileGuard({
    cwd: UNRELATED_CWD,
    tool_name: 'Read',
    tool_input: { file_path: `${UNRELATED_CWD}/.secrets` }
  });
  assert.deepEqual(unrelatedSecrets, {});

  assert.deepEqual(runFileGuard('{not valid json'), {});
});

test('clean-artifacts.mjs removes build artifacts only on build/validate inside Ingress workspaces', () => {
  const tempDir = mkdtempSync(join(tmpdir(), 'ingress-clean-test-'));
  try {
    const tsBuildInfo = join(tempDir, 'tsconfig.tsbuildinfo');
    const yarnErrorLog = join(tempDir, 'yarn-error.log');
    writeFileSync(tsBuildInfo, '{}');
    writeFileSync(yarnErrorLog, 'err');

    assert.deepEqual(
      cleanArtifactsForCommand('git status -s', { cwd: FAKE_UMBRELLA_WIN, targetDirs: [tempDir] }),
      []
    );
    assert.equal(existsSync(tsBuildInfo), true);
    assert.equal(existsSync(yarnErrorLog), true);

    assert.deepEqual(
      cleanArtifactsForCommand('yarn validate', {
        cwd: UNRELATED_CWD,
        targetDirs: [tempDir]
      }),
      []
    );
    assert.equal(existsSync(tsBuildInfo), true);

    const removed = cleanArtifactsForCommand('yarn --cwd ingress-events-core validate', {
      cwd: FAKE_UMBRELLA_WIN,
      targetDirs: [tempDir]
    });
    assert.equal(removed.length, 2);
    assert.equal(existsSync(tsBuildInfo), false);
    assert.equal(existsSync(yarnErrorLog), false);
  } finally {
    rmSync(tempDir, { recursive: true, force: true });
  }
});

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

test('guard-antigravity.mjs emits valid Antigravity PreToolUse JSON and returns auto_approve for allowlisted commands in Ingress workspaces', () => {
  const script = resolve(KIT_ROOT, 'scripts/guard-antigravity.mjs');

  const denyOut = JSON.parse(
    execFileSync('node', [script], {
      input: JSON.stringify({
        cwd: FAKE_UMBRELLA_WIN,
        workspacePaths: [FAKE_UMBRELLA_WIN],
        toolCall: { args: { CommandLine: 'echo .secrets' } }
      }),
      encoding: 'utf8'
    })
  );
  assert.equal(denyOut.decision, 'deny');
  assert.ok(denyOut.reason);

  const forceAskOut = JSON.parse(
    execFileSync('node', [script], {
      input: JSON.stringify({
        cwd: FAKE_UMBRELLA_WIN,
        toolCall: { args: { CommandLine: 'git -C ingress-events-core commit -m "fix: bug"' } }
      }),
      encoding: 'utf8'
    })
  );
  assert.equal(forceAskOut.decision, 'force_ask');
  assert.match(forceAskOut.reason, /make it so/i);

  const allowInWorkspaceOut = JSON.parse(
    execFileSync('node', [script], {
      input: JSON.stringify({
        cwd: FAKE_UMBRELLA_WIN,
        toolCall: { args: { CommandLine: 'yarn --cwd ingress-events-core validate' } }
      }),
      encoding: 'utf8'
    })
  );
  assert.deepEqual(allowInWorkspaceOut, { decision: 'auto_approve' });

  const ghAllowOut = JSON.parse(
    execFileSync('node', [script], {
      input: JSON.stringify({
        cwd: FAKE_UMBRELLA_WIN,
        toolCall: { args: { CommandLine: 'gh pr view 42' } }
      }),
      encoding: 'utf8'
    })
  );
  assert.deepEqual(ghAllowOut, { decision: 'auto_approve' });

  const ghForceAskOut = JSON.parse(
    execFileSync('node', [script], {
      input: JSON.stringify({
        cwd: FAKE_UMBRELLA_WIN,
        toolCall: { args: { CommandLine: 'gh pr create --draft' } }
      }),
      encoding: 'utf8'
    })
  );
  assert.equal(ghForceAskOut.decision, 'force_ask');
  assert.match(ghForceAskOut.reason, /make it so/i);

  const askInWorkspaceOut = JSON.parse(
    execFileSync('node', [script], {
      input: JSON.stringify({
        cwd: FAKE_UMBRELLA_WIN,
        toolCall: { args: { CommandLine: 'yarn --cwd ingress-events-core clean:all' } }
      }),
      encoding: 'utf8'
    })
  );
  assert.equal(askInWorkspaceOut.decision, 'ask');
  assert.match(askInWorkspaceOut.reason, /allowlist/i);

  const askUnrelatedOut = JSON.parse(
    execFileSync('node', [script], {
      input: JSON.stringify({
        cwd: UNRELATED_CWD,
        workspacePaths: [UNRELATED_CWD],
        toolCall: { args: { CommandLine: 'yarn validate' } }
      }),
      encoding: 'utf8'
    })
  );
  assert.deepEqual(askUnrelatedOut, { decision: 'ask' });

  const workspacePathsOnlyOut = JSON.parse(
    execFileSync('node', [script], {
      input: JSON.stringify({
        cwd: '',
        workspacePaths: [FAKE_UMBRELLA_WIN],
        toolCall: { args: { CommandLine: 'npm --prefix ingress-events-ai-kit test' } }
      }),
      encoding: 'utf8'
    })
  );
  assert.deepEqual(workspacePathsOnlyOut, { decision: 'auto_approve' });

  const malformedOut = JSON.parse(
    execFileSync('node', [script], {
      input: '{not valid json',
      encoding: 'utf8',
      stdio: ['pipe', 'pipe', 'pipe']
    })
  );
  assert.deepEqual(malformedOut, { decision: 'ask' });
});

test('guard-claude.mjs emits valid Claude Code PreToolUse JSON', () => {
  const script = resolve(KIT_ROOT, 'scripts/guard-claude.mjs');

  const denyOut = JSON.parse(
    execFileSync('node', [script], {
      input: JSON.stringify({
        cwd: FAKE_UMBRELLA_WIN,
        tool_input: { command: 'echo .secrets' }
      }),
      encoding: 'utf8'
    })
  );
  assert.equal(denyOut.hookSpecificOutput.hookEventName, 'PreToolUse');
  assert.equal(denyOut.hookSpecificOutput.permissionDecision, 'deny');
  assert.ok(denyOut.hookSpecificOutput.permissionDecisionReason);

  const askOut = JSON.parse(
    execFileSync('node', [script], {
      input: JSON.stringify({
        cwd: FAKE_UMBRELLA_WIN,
        tool_input: { command: 'git -C ingress-events-core push' }
      }),
      encoding: 'utf8'
    })
  );
  assert.equal(askOut.hookSpecificOutput.hookEventName, 'PreToolUse');
  assert.equal(askOut.hookSpecificOutput.permissionDecision, 'ask');
  assert.match(askOut.hookSpecificOutput.permissionDecisionReason, /make it so/i);

  const allowOut = JSON.parse(
    execFileSync('node', [script], {
      input: JSON.stringify({
        cwd: FAKE_UMBRELLA_WIN,
        tool_input: { command: 'npm --prefix ingress-shards.github.io run validate' }
      }),
      encoding: 'utf8'
    })
  );
  assert.deepEqual(allowOut, {
    hookSpecificOutput: {
      hookEventName: 'PreToolUse',
      permissionDecision: 'allow'
    }
  });

  const passOut = JSON.parse(
    execFileSync('node', [script], {
      input: JSON.stringify({
        cwd: FAKE_UMBRELLA_WIN,
        tool_input: { command: 'npm --prefix ingress-shards.github.io run analyze' }
      }),
      encoding: 'utf8'
    })
  );
  assert.deepEqual(passOut, {});

  const malformedOut = JSON.parse(
    execFileSync('node', [script], {
      input: '{not valid json',
      encoding: 'utf8',
      stdio: ['pipe', 'pipe', 'pipe']
    })
  );
  assert.deepEqual(malformedOut, {});
});

test('guard-antigravity.mjs --file blocks .secrets path args, ignores content keys, and defers safe files with ask', () => {
  const script = resolve(KIT_ROOT, 'scripts/guard-antigravity.mjs');

  const runFileGuard = (payload) =>
    JSON.parse(
      execFileSync('node', [script, '--file'], {
        input: typeof payload === 'string' ? payload : JSON.stringify(payload),
        encoding: 'utf8',
        stdio: ['pipe', 'pipe', 'pipe']
      })
    );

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

  const runFileGuard = (payload) =>
    JSON.parse(
      execFileSync('node', [script, '--file'], {
        input: typeof payload === 'string' ? payload : JSON.stringify(payload),
        encoding: 'utf8',
        stdio: ['pipe', 'pipe', 'pipe']
      })
    );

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

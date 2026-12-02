import { readFileSync } from 'node:fs';
import { evaluateCommand, evaluateFileAccess, extractFilePaths } from './evaluate-command.mjs';

const isFileMode = process.argv.includes('--file');

function emitDecision(permissionDecision, reason) {
  const hookSpecificOutput = {
    hookEventName: 'PreToolUse',
    permissionDecision,
    ...(reason ? { permissionDecisionReason: reason } : {})
  };
  process.stdout.write(JSON.stringify({ hookSpecificOutput }));
}

try {
  const raw = readFileSync(0, 'utf8');
  const input = raw ? JSON.parse(raw) : {};
  const cwd = input?.cwd ?? '';
  const workspacePaths = cwd ? [cwd] : [];

  if (isFileMode) {
    const filePaths = extractFilePaths(input?.tool_input);
    const result = evaluateFileAccess(filePaths, { cwd, workspacePaths });
    if (result.action === 'deny') {
      emitDecision('deny', result.reason);
    } else {
      process.stdout.write(JSON.stringify({}));
    }
  } else {
    const cmd = input?.tool_input?.command ?? '';
    const result = evaluateCommand(cmd, { cwd, workspacePaths });

    if (result.action === 'deny' || result.action === 'force_ask' || result.action === 'allow') {
      emitDecision(result.action === 'force_ask' ? 'ask' : result.action, result.reason);
    } else {
      // Intentional {} passthrough on generic ask so native Claude Code permission rules still apply.
      process.stdout.write(JSON.stringify({}));
    }
  }
} catch (error) {
  console.error('[guard-claude] Failed to evaluate tool call:', error);
  process.stdout.write(JSON.stringify({}));
}

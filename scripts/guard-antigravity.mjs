import { readFileSync } from 'node:fs';
import { evaluateCommand, evaluateFileAccess, extractFilePaths } from './evaluate-command.mjs';

const isFileMode = process.argv.includes('--file');

try {
  const raw = readFileSync(0, 'utf8');
  const input = raw ? JSON.parse(raw) : {};
  const cwd = input?.cwd ?? '';
  const workspacePaths = input?.workspacePaths ?? [];

  if (isFileMode) {
    const filePaths = extractFilePaths(input?.toolCall?.args);
    const result = evaluateFileAccess(filePaths, { cwd, workspacePaths });
    const payload = result.action === 'deny' ? { decision: 'deny', reason: result.reason } : { decision: 'ask' };
    process.stdout.write(JSON.stringify(payload));
  } else {
    const cmd = input?.toolCall?.args?.CommandLine ?? '';
    const result = evaluateCommand(cmd, { cwd, workspacePaths });
    const decision = result.action === 'allow' ? 'auto_approve' : result.action;
    const payload = result.reason ? { decision, reason: result.reason } : { decision };
    process.stdout.write(JSON.stringify(payload));
  }
} catch (error) {
  console.error('[guard-antigravity] Failed to evaluate tool call:', error);
  process.stdout.write(JSON.stringify({ decision: 'ask' }));
}

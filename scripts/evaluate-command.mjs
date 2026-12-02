/**
 * Cooperative mistake-catcher and read-only auto-approval floor for Ingress Shards workspaces
 * (not a hostile-input sandbox). Consumed by `guard-antigravity.mjs` and `guard-claude.mjs`.
 *
 * Tiers: outside workspace -> `ask`/`pass` | `.secrets` -> `deny` |
 * non-read-only/complex `git`/`gh` & live `sync.mjs` -> `force_ask` |
 * simple read-only `git`/`gh`, stack-matched whole-repo scripts, `sync.mjs --dry-run` -> `allow` | else -> `ask`.
 */

import { existsSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';

const PRODUCT_REPOS = ['ingress-events-core', 'iitc-plugin-site-observer', 'ingress-shards.github.io'];
const YARN_REPOS = new Set(['ingress-events-core', 'iitc-plugin-site-observer']);
const NPM_REPOS = new Set(['ingress-shards.github.io', 'ingress-events-ai-kit']);
const INGRESS_DIRS = new Set(['ingress-shards', ...YARN_REPOS, ...NPM_REPOS]);

const SECRETS_SHELL_RE = /(?:^|[\s"'`\\/<>=;|&({:,]|:[+-=?])\.secrets[\s.]*(?:$|[\s"'`\\/>;|&)}:,*?[\]])/i;
const SECRETS_FILE_RE = /(?:^|[/:])\.secrets[\s.]*(?:[/:]|$)/i;
const SHELL_COMPLEX_RE = /[;&|<>`$\r\n]/;
const FILE_PATH_KEYS = ['Path', 'AbsolutePath', 'TargetFile', 'FilePath', 'TargetPath', 'SearchPath', 'DirectoryPath', 'File', 'path', 'file_path', 'notebook_path'];

const READ_ONLY_GIT = new Set([
  'status', 'diff', 'log', 'show', 'grep', 'ls-files', 'ls-tree', 'rev-parse',
  'describe', 'shortlog', 'blame', 'cat-file', 'merge-base', 'for-each-ref', 'name-rev', 'show-ref', 'rev-list'
]);
const BRANCH_FLAGS = new Set(['--show-current', '-a', '--all', '-r', '--remotes', '-v', '-vv', '-av', '--verbose', '--list']);
const YARN_SCRIPTS = new Set(['validate', 'validate:check', 'lint', 'test', 'test:unit', 'build', 'generate']);
const NPM_SCRIPTS = new Set(['validate', 'validate:check', 'lint', 'build', 'prepare:data']);
const READ_ONLY_GH = {
  pr: new Set(['view', 'checks']),
  auth: new Set(['status'])
};

const ASK_REASON = 'Not in ingress-events-ai-kit allowlist (evaluate-command).';
const GIT_FORCE_ASK = { action: 'force_ask', reason: 'Non-read-only or complex git commands require explicit user approval ("make it so").' };
const GH_FORCE_ASK = { action: 'force_ask', reason: 'Non-read-only or complex gh commands require explicit user approval ("make it so").' };
const SYNC_FORCE_ASK = { action: 'force_ask', reason: 'Running `sync.mjs` without `--dry-run` executes mutating git commands and requires explicit approval ("make it so").' };

const normPath = (v) => String(v ?? '').replace(/\\/g, '/').toLowerCase();
const normBin = (v) => basename(String(v ?? '').replace(/\\/g, '/')).replace(/\.(exe|cmd)$/i, '').toLowerCase();
const hasDirSegment = (pathStr, set) => normPath(pathStr).split('/').some((seg) => set.has(seg));

/** Checks whether cwd or any workspace path belongs to the Ingress Shards repositories. */
export function isIngressWorkspace(cwd = '', workspacePaths = []) {
  const candidates = [cwd, ...(Array.isArray(workspacePaths) ? workspacePaths : [])].filter(Boolean);
  if (candidates.some((c) => hasDirSegment(c, INGRESS_DIRS))) return true;
  return candidates.some((c) => {
    try { return existsSync(c) && PRODUCT_REPOS.some((r) => existsSync(join(c, r))); } catch { return false; }
  });
}

/** Extracts trimmed path-bearing string arguments from tool payloads via an explicit key allowlist. */
export function extractFilePaths(args) {
  if (!args || typeof args !== 'object') return [];
  return FILE_PATH_KEYS.map((k) => (typeof args[k] === 'string' ? args[k].trim() : '')).filter(Boolean);
}

/** Evaluates file-tool access in Ingress Shards workspaces, denying direct `.secrets` path references. */
export function evaluateFileAccess(filePaths, { cwd = '', workspacePaths = [], inWorkspace } = {}) {
  const paths = (Array.isArray(filePaths) ? filePaths : [filePaths]).map((v) => (typeof v === 'string' ? v.trim() : '')).filter(Boolean);
  if (paths.length === 0) return { action: 'pass' };
  const ws = [...(Array.isArray(workspacePaths) ? workspacePaths : []), ...paths, ...paths.map((p) => dirname(p)), ...paths.map((p) => dirname(dirname(p)))];
  if (!(inWorkspace ?? isIngressWorkspace(cwd, ws))) return { action: 'pass' };
  if (paths.some((p) => SECRETS_FILE_RE.test(normPath(p)))) {
    return { action: 'deny', reason: 'Direct file-tool access to `.secrets` is forbidden to prevent leaking or modifying secret values.' };
  }
  return { action: 'pass' };
}

function splitSimpleCommand(text) {
  if (SHELL_COMPLEX_RE.test(text)) return null;
  const tokens = [];
  let cursor = 0;
  for (const m of text.matchAll(/"([^"]*)"|'([^']*)'|([^\s"']+)/g)) {
    if (!/^\s*$/.test(text.slice(cursor, m.index))) return null;
    const part = m[1] ?? m[2] ?? m[3];
    if (cursor > 0 && m.index === cursor && tokens.length > 0) tokens[tokens.length - 1] += part;
    else tokens.push(part);
    cursor = m.index + m[0].length;
  }
  return /^\s*$/.test(text.slice(cursor)) && tokens.length > 0 ? tokens : null;
}

function evaluateGit(args) {
  let i = 0;
  while (i < args.length) {
    if (args[i] === '-C' && i + 1 < args.length) { i += 2; continue; }
    if (args[i] === '--no-pager') { i += 1; continue; }
    break;
  }
  const sub = (args[i] ?? '').toLowerCase();
  const rest = args.slice(i + 1);
  const remoteRest = sub === 'remote' && (rest[0] === '-v' || rest[0] === '--verbose') ? rest.slice(1) : rest;
  const isReadOnly =
    READ_ONLY_GIT.has(sub) ||
    (sub === 'branch' && rest.every((a) => BRANCH_FLAGS.has(a))) ||
    (sub === 'tag' && rest.every((a) => a === '-l' || a === '--list' || a.startsWith('--sort='))) ||
    (sub === 'stash' && (rest[0] === 'list' || rest[0] === 'show')) ||
    (sub === 'remote' && (remoteRest.length === 0 || remoteRest[0] === 'show' || remoteRest[0] === 'get-url'));
  if (isReadOnly) return { action: 'allow' };
  return sub === 'fetch' ? { action: 'ask', reason: ASK_REASON } : GIT_FORCE_ASK;
}

function evaluateGh(args) {
  const group = (args[0] ?? '').toLowerCase();
  const sub = (args[1] ?? '').toLowerCase();
  const rest = args.slice(2);
  if (group === 'auth' && rest.some((a) => a === '-t' || a === '--show-token' || a.startsWith('--show-token='))) {
    return GH_FORCE_ASK;
  }
  const allowedSubs = READ_ONLY_GH[group];
  return allowedSubs && allowedSubs.has(sub) ? { action: 'allow' } : GH_FORCE_ASK;
}

function isAllowedPackageScript(bin, args, cwd) {
  const isYarn = bin === 'yarn';
  const [flag, ownRepos, otherRepos] = isYarn ? ['--cwd', YARN_REPOS, NPM_REPOS] : ['--prefix', NPM_REPOS, YARN_REPOS];
  let rest = args;
  if (args[0] === flag) {
    if (args.length < 3 || !ownRepos.has(args[1])) return false;
    rest = args.slice(2);
  } else if (hasDirSegment(cwd, otherRepos)) {
    return false;
  }
  return isYarn
    ? rest.length === 1 && YARN_SCRIPTS.has(rest[0])
    : (rest.length === 1 && rest[0] === 'test') || (rest.length === 2 && rest[0] === 'run' && NPM_SCRIPTS.has(rest[1]));
}

/** Evaluates Ingress Shards workspace guardrails and the single-command read-only floor. */
export function evaluateCommand(commandLine, { cwd = '', workspacePaths = [], inWorkspace } = {}) {
  if (typeof commandLine !== 'string' || !commandLine || !(inWorkspace ?? isIngressWorkspace(cwd, workspacePaths))) {
    return { action: 'ask' };
  }
  if (SECRETS_SHELL_RE.test(commandLine)) {
    return { action: 'deny', reason: 'Shell commands referencing `.secrets` are forbidden to prevent leaking or staging secret values.' };
  }

  const tokens = splitSimpleCommand(commandLine);
  if (!tokens || tokens[0].includes('=') || normBin(tokens[0]) === 'env') {
    if (/\bgit(?:\.exe)?\b/i.test(commandLine)) return GIT_FORCE_ASK;
    if (/\bgh(?:\.exe)?\b/i.test(commandLine)) return GH_FORCE_ASK;
    if (/\bsync\.mjs\b/i.test(commandLine)) return SYNC_FORCE_ASK;
    return { action: 'ask', reason: ASK_REASON };
  }

  let bin = normBin(tokens[0]);
  let args = tokens.slice(1);
  if (bin === 'corepack' && (normBin(args[0]) === 'yarn' || normBin(args[0]) === 'npm')) {
    bin = normBin(args[0]);
    args = args.slice(1);
  }

  if (bin === 'git') return evaluateGit(args);
  if (bin === 'gh') return evaluateGh(args);
  if ((bin === 'yarn' || bin === 'npm') && isAllowedPackageScript(bin, args, cwd)) return { action: 'allow' };
  if (bin === 'node') {
    if (args.length === 1 && args[0] === '--test') return { action: 'allow' };
    if (args.some((a) => /(?:^|[\\/])sync\.mjs$/i.test(a))) {
      if (!args.includes('--dry-run')) return SYNC_FORCE_ASK;
      return /(?:^|\/)skills\/post-release-sync\/scripts\/sync\.mjs$/i.test(normPath(args[0]))
        ? { action: 'allow' }
        : { action: 'ask', reason: ASK_REASON };
    }
  }
  return { action: 'ask', reason: ASK_REASON };
}

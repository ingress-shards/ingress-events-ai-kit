import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import {
  evaluateCommand,
  evaluateFileAccess,
  isIngressWorkspace
} from '../scripts/evaluate-command.mjs';

const FAKE_UMBRELLA_WIN = 'C:\\dev\\ingress-shards';
const FAKE_UMBRELLA_POSIX = '/workspace/ingress-shards';
const CORE_CWD = `${FAKE_UMBRELLA_WIN}\\ingress-events-core`;
const OBSERVER_CWD = `${FAKE_UMBRELLA_WIN}\\iitc-plugin-site-observer`;
const MAP_CWD = `${FAKE_UMBRELLA_WIN}\\ingress-shards.github.io`;
const KIT_CWD = '/workspace/tools/ingress-events-ai-kit';
const UNRELATED_CWD = '/workspace/unrelated-app';

test('isIngressWorkspace matches Ingress repos, arbitrary parent folders with product repos, and ignores unrelated projects', () => {
  assert.equal(isIngressWorkspace(FAKE_UMBRELLA_WIN), true);
  assert.equal(isIngressWorkspace(FAKE_UMBRELLA_POSIX), true);
  assert.equal(isIngressWorkspace(CORE_CWD), true);
  assert.equal(isIngressWorkspace(OBSERVER_CWD), true);
  assert.equal(isIngressWorkspace(MAP_CWD), true);
  assert.equal(isIngressWorkspace('', [KIT_CWD]), true);
  assert.equal(isIngressWorkspace(UNRELATED_CWD, [UNRELATED_CWD]), false);

  const customParent = mkdtempSync(join(tmpdir(), 'custom-dev-'));
  try {
    mkdirSync(join(customParent, 'ingress-events-core'));
    assert.equal(isIngressWorkspace(customParent), true);
  } finally {
    rmSync(customParent, { recursive: true, force: true });
  }
});

test('passes through commands in unrelated workspaces', () => {
  const result = evaluateCommand('npm --prefix ingress-events-core test && git push', {
    cwd: UNRELATED_CWD,
    workspacePaths: [UNRELATED_CWD]
  });
  assert.equal(result.action, 'ask');
});

test('denies shell commands referencing .secrets and ignores safe variants', () => {
  for (const cmd of [
    'git add .secrets',
    'echo .secrets',
    'node script.mjs .secrets',
    'node --env-file=.secrets script.mjs',
    'ENV=.secrets node script.mjs',
    'cat .secrets; ls',
    '(cat .secrets)',
    'echo ok;.secrets',
    '(.secrets)',
    'echo x>.secrets',
    'sort <.secrets',
    'cat {.secrets,README.md}',
    'echo ${X:-.secrets}',
    'cat C:.secrets',
    'cat .secrets.',
    'cat .secrets::$DATA',
    'cat .secrets*'
  ]) {
    const result = evaluateCommand(cmd, { cwd: FAKE_UMBRELLA_WIN });
    assert.equal(result.action, 'deny', `Expected deny for: ${cmd}`);
  }

  assert.equal(evaluateCommand('cat .secrets.example', { cwd: FAKE_UMBRELLA_WIN }).action, 'ask');
  assert.equal(evaluateCommand('docker build .', { cwd: FAKE_UMBRELLA_WIN }).action, 'ask');
  assert.equal(evaluateCommand('git grep ".secrets.example"', { cwd: FAKE_UMBRELLA_WIN }).action, 'allow');
});

test('auto-allows stack-matched whole-repo scripts and defers cross-stack or unlisted scripts to ask', () => {
  const allowed = [
    { cmd: 'yarn --cwd ingress-events-core validate', cwd: FAKE_UMBRELLA_WIN },
    { cmd: 'yarn --cwd ingress-events-core build', cwd: FAKE_UMBRELLA_WIN },
    { cmd: 'yarn --cwd ingress-events-core generate', cwd: FAKE_UMBRELLA_WIN },
    { cmd: 'corepack yarn --cwd ingress-events-core test', cwd: FAKE_UMBRELLA_WIN },
    { cmd: 'yarn validate', cwd: CORE_CWD },
    { cmd: 'npm --prefix ingress-shards.github.io run validate', cwd: FAKE_UMBRELLA_WIN },
    { cmd: 'npm --prefix ingress-shards.github.io run build', cwd: FAKE_UMBRELLA_WIN },
    { cmd: 'npm --prefix ingress-shards.github.io run prepare:data', cwd: FAKE_UMBRELLA_WIN },
    { cmd: 'npm --prefix ingress-events-ai-kit test', cwd: FAKE_UMBRELLA_WIN },
    { cmd: 'npm test', cwd: MAP_CWD },
    { cmd: 'node --test', cwd: KIT_CWD }
  ];

  for (const { cmd, cwd } of allowed) {
    assert.equal(evaluateCommand(cmd, { cwd }).action, 'allow', `Expected allow for: ${cmd}`);
  }

  assert.equal(
    evaluateCommand('git -C ingress-events-core status -s && npm test', { cwd: MAP_CWD }).action,
    'force_ask'
  );

  const deferredToAsk = [
    { cmd: 'npm --prefix ingress-events-core test', cwd: FAKE_UMBRELLA_WIN },
    { cmd: 'npm --prefix=ingress-events-core test', cwd: FAKE_UMBRELLA_WIN },
    { cmd: 'npm -C ingress-events-core test', cwd: FAKE_UMBRELLA_WIN },
    { cmd: 'npm test', cwd: CORE_CWD },
    { cmd: 'npm run validate', cwd: OBSERVER_CWD },
    { cmd: 'yarn --cwd ingress-shards.github.io validate', cwd: FAKE_UMBRELLA_WIN },
    { cmd: 'yarn validate', cwd: MAP_CWD },
    { cmd: 'yarn --cwd ingress-events-ai-kit test', cwd: FAKE_UMBRELLA_WIN },
    { cmd: 'yarn test', cwd: KIT_CWD },
    { cmd: 'yarn --cwd new-sibling-repo validate:check', cwd: MAP_CWD },
    { cmd: 'npm --prefix new-npm-repo test', cwd: CORE_CWD },
    { cmd: 'yarn --cwd ingress-events-core clean:all', cwd: FAKE_UMBRELLA_WIN },
    { cmd: 'npm --prefix ingress-shards.github.io run analyze', cwd: FAKE_UMBRELLA_WIN },
    { cmd: 'yarn --cwd ingress-events-core validate 2>&1', cwd: FAKE_UMBRELLA_WIN },
    { cmd: 'yarn --cwd /tmp/evil validate', cwd: FAKE_UMBRELLA_WIN },
    { cmd: 'npm --prefix ../../outside test', cwd: FAKE_UMBRELLA_WIN },
    { cmd: 'NODE_OPTIONS="--require ./evil.js" yarn --cwd ingress-events-core validate', cwd: FAKE_UMBRELLA_WIN },
    { cmd: 'npm --prefix ingress-shards.github.io run lint -c ingress-events-core', cwd: FAKE_UMBRELLA_WIN },
    { cmd: 'npm --prefix ingress-shards.github.io test -- src/foo.test.ts', cwd: FAKE_UMBRELLA_WIN },
    { cmd: 'node --test tests/foo.test.mjs', cwd: KIT_CWD },
    { cmd: 'npm install @ingress-shards/ingress-events-core@^0.9.1', cwd: MAP_CWD },
    {
      cmd: 'npm --prefix ingress-shards.github.io install @ingress-shards/ingress-events-core@^0.9.1',
      cwd: FAKE_UMBRELLA_WIN
    }
  ];

  for (const { cmd, cwd } of deferredToAsk) {
    assert.equal(evaluateCommand(cmd, { cwd }).action, 'ask', `Expected ask for: ${cmd}`);
  }
});

test('flags mutating or complex git commands with force_ask, auto-allows flag-flexible read-only git, and asks on fetch', () => {
  const nonReadOnly = [
    'git -C ingress-events-core commit -m "feat: add ornament"',
    'git -C ingress-events-core commit -m "docs: mention npm"',
    'git -C ingress-events-core push origin main',
    'git -C ingress-events-core pull --ff-only',
    'git -C ingress-events-core add .',
    'git -C ingress-events-core rm foo.ts',
    'git -C ingress-events-core mv a.ts b.ts',
    'git -C ingress-events-core restore foo.ts',
    'git -C ingress-events-core checkout main',
    'git -C ingress-events-core checkout -b feat/new',
    'git -C ingress-events-core switch main',
    'git -C ingress-events-core switch -c feat/new',
    'git -C iitc-plugin-site-observer merge feature/test',
    'git -C ingress-shards.github.io rebase main',
    'git -C ingress-events-core reset --hard HEAD',
    'git -C ingress-events-core worktree add ../wt feat/x',
    'git -C ingress-events-core clean -fd',
    'git -C ingress-events-core am patch.diff',
    'git -C ingress-events-core apply patch.diff',
    'git -C ingress-events-core tag -d v1.0.0',
    'git -C ingress-events-core tag -ld v1.0.0',
    'git -C ingress-events-core tag v1.0.1',
    'git -C ingress-events-core tag --sort=-v:refname v1.0.0',
    'git -C ingress-events-core tag --delete v1.0.0',
    'git -C ingress-events-core branch -D old-branch',
    'git -C ingress-events-core branch -l feat-reflog',
    'git -C ingress-events-core branch -lv',
    'git -C ingress-events-core branch --list -D old',
    'git -C ingress-events-core branch -avd old',
    'git -C ingress-events-core branch --delete old-branch',
    'git -C ingress-events-core branch new-feat',
    'git -C ingress-events-core remote prune origin',
    'git -C ingress-events-core remote -v add evil https://example.com',
    'git -C ingress-events-core remote -v prune origin',
    'git -C ingress-events-core stash',
    'git -C ingress-events-core stash save "wip"',
    'git -C ingress-events-core stash pop',
    'git -C ingress-events-core -c core.pager=evil log',
    'git -C ingress-events-core --exec-path=/tmp status',
    'git -C ingress-events-core config user.name test',
    'git init',
    'git.exe commit -m "x"',
    '/usr/bin/git push',
    'FOO=1 git push',
    'env -i git push',
    'git -C ingress-events-core status -s && git -C ingress-events-core push',
    "git -C ingress-events-core log ' && git push",
    "git -C ingress-events-core log \\'; git push; echo \\'",
    'git -C ingress-events-core grep "foo\\"; git push; echo \\""',
    'git -C ingress-events-core log $(git push)',
    'git -C ingress-events-core log "$(git push)"',
    'git -C ingress-events-core grep `git push`',
    'git -C ingress-events-core grep "`git push`"',
    "git -C ingress-events-core log 'unclosed",
    "git -C ingress-events-core log \\'",
    'git -C ingress-events-core grep "foo\\"bar"',
    'git -C ingress-events-core log > README.md',
    'git -C ingress-events-core log 2>&1',
    'git -C ingress-events-core show HEAD < /etc/passwd'
  ];

  for (const cmd of nonReadOnly) {
    const result = evaluateCommand(cmd, { cwd: FAKE_UMBRELLA_WIN });
    assert.equal(result.action, 'force_ask', `Expected force_ask for: ${cmd}`);
    assert.match(result.reason, /make it so/i, `Expected "make it so" in reason for: ${cmd}`);
  }

  const allowedReadOnly = [
    'git status',
    'git -C ingress-events-core status -s',
    'git -C ingress-events-core status --short',
    'git --no-pager status',
    'git -C ingress-events-core branch --show-current',
    'git -C ingress-events-core branch -a',
    'git -C ingress-events-core branch -av',
    'git -C ingress-events-core tag',
    'git -C ingress-events-core tag --list',
    'git -C ingress-events-core tag --sort=-v:refname',
    'git tag --sort=-v:refname',
    'git -C ingress-events-core diff',
    'git -C ingress-events-core diff --stat',
    'git -C ingress-events-core diff --staged',
    'git -C ingress-events-core diff README.md',
    'git -C ingress-events-core diff v2...HEAD',
    'git -C ingress-events-core log -n 5 --oneline',
    'git -C ingress-events-core show --stat',
    'git -C ingress-events-core grep -c "foo"',
    'git -C ingress-events-core grep "git push"',
    'git -C ingress-events-core ls-files',
    'git -C ingress-events-core rev-parse HEAD',
    'git -C ingress-events-core stash list',
    'git -C ingress-events-core stash show',
    'git -C ingress-events-core remote -v',
    'git -C ingress-events-core remote -v show origin',
    'git -C ingress-events-core remote get-url origin'
  ];

  for (const cmd of allowedReadOnly) {
    const result = evaluateCommand(cmd, { cwd: FAKE_UMBRELLA_WIN });
    assert.equal(result.action, 'allow', `Expected allow for read-only git: ${cmd}`);
  }

  assert.equal(evaluateCommand('git -C ingress-events-core fetch origin --tags', { cwd: FAKE_UMBRELLA_WIN }).action, 'ask');
});

test('auto-allows read-only gh inspection and flags mutating or complex gh commands with force_ask', () => {
  const allowedGh = [
    'gh pr view 42',
    'gh pr view 42 --repo ingress-shards/ingress-events-core',
    'gh pr checks 42',
    'gh auth status'
  ];

  for (const cmd of allowedGh) {
    const result = evaluateCommand(cmd, { cwd: FAKE_UMBRELLA_WIN });
    assert.equal(result.action, 'allow', `Expected allow for read-only gh: ${cmd}`);
  }

  const gatedGh = [
    'gh pr create --draft --title "feat: test"',
    'gh pr review 42 --approve',
    'gh pr merge 42 --squash',
    'gh pr edit 42 --title "x"',
    'gh pr close 42',
    'gh pr list',
    'gh run list --limit 5',
    'gh release list',
    'gh release create v1.0.0',
    'gh api repos/x/y',
    'gh auth login',
    'gh auth token',
    'gh auth status --show-token',
    'gh auth status -t',
    'gh auth status --show-token=true',
    'gh.exe pr create',
    '/usr/bin/gh pr create',
    'FOO=1 gh pr list',
    'gh pr list && gh pr merge 1',
    'gh pr view $(whoami)'
  ];

  for (const cmd of gatedGh) {
    const result = evaluateCommand(cmd, { cwd: FAKE_UMBRELLA_WIN });
    assert.equal(result.action, 'force_ask', `Expected force_ask for: ${cmd}`);
    assert.match(result.reason, /make it so/i, `Expected "make it so" in reason for: ${cmd}`);
  }
});

test('sync.mjs requires force_ask without --dry-run, auto-allows strict dry-run path, and asks on unexpected node flags', () => {
  assert.equal(
    evaluateCommand('node "/tools/skills/post-release-sync/scripts/sync.mjs" --all --dry-run', {
      cwd: FAKE_UMBRELLA_POSIX
    }).action,
    'allow'
  );
  assert.equal(
    evaluateCommand('node -e "evil()" skills/post-release-sync/scripts/sync.mjs --dry-run', {
      cwd: FAKE_UMBRELLA_POSIX
    }).action,
    'ask'
  );
  assert.equal(
    evaluateCommand('node /tmp/evil-sync.mjs --dry-run', {
      cwd: FAKE_UMBRELLA_POSIX
    }).action,
    'ask'
  );

  for (const cmd of [
    'node "/tools/skills/post-release-sync/scripts/sync.mjs" --all',
    'node "/tools/skills/post-release-sync/scripts/sync.mjs" --all --dry-run && node "/tools/skills/post-release-sync/scripts/sync.mjs" --all',
    'echo --dry-run && node "/tools/skills/post-release-sync/scripts/sync.mjs" --all'
  ]) {
    const result = evaluateCommand(cmd, { cwd: FAKE_UMBRELLA_POSIX });
    assert.equal(result.action, 'force_ask', `Expected force_ask for: ${cmd}`);
    assert.match(result.reason, /make it so/i);
  }
});

test('evaluateFileAccess denies .secrets file paths in Ingress workspaces and passes safe or unrelated paths', () => {
  for (const filePath of [
    '.secrets',
    './.secrets',
    ' .secrets ',
    '.secrets.',
    '.secrets .',
    'C:.secrets',
    `${FAKE_UMBRELLA_WIN}\\.secrets`,
    `${FAKE_UMBRELLA_WIN}\\.secrets::$DATA`,
    `${FAKE_UMBRELLA_POSIX}/.secrets`,
    'ingress-events-core/.secrets',
    `${FAKE_UMBRELLA_WIN}\\.secrets\\token`,
    '.SECRETS'
  ]) {
    const result = evaluateFileAccess(filePath, { cwd: FAKE_UMBRELLA_WIN });
    assert.equal(result.action, 'deny', `Expected deny for: ${filePath}`);
    assert.ok(result.reason && result.reason.length > 0, `Expected non-empty reason for: ${filePath}`);
  }

  const customParent = mkdtempSync(join(tmpdir(), 'custom-secrets-dev-'));
  try {
    mkdirSync(join(customParent, 'ingress-events-core'));
    for (const customSecrets of [join(customParent, '.secrets'), join(customParent, '.secrets', 'token')]) {
      const customResult = evaluateFileAccess(customSecrets, { cwd: '', workspacePaths: [] });
      assert.equal(customResult.action, 'deny', `Expected deny in custom umbrella via dirname: ${customSecrets}`);
      assert.ok(customResult.reason && customResult.reason.length > 0);
    }
  } finally {
    rmSync(customParent, { recursive: true, force: true });
  }

  for (const filePath of ['.secrets.example', '.secrets-template', 'docs/secrets.md', 'my.secrets', 'README.md', '']) {
    const result = evaluateFileAccess(filePath, { cwd: FAKE_UMBRELLA_WIN });
    assert.equal(result.action, 'pass', `Expected pass for: ${filePath}`);
  }

  const unrelatedResult = evaluateFileAccess('C:\\other\\app\\.secrets', {
    cwd: UNRELATED_CWD,
    workspacePaths: [UNRELATED_CWD]
  });
  assert.equal(unrelatedResult.action, 'pass');
});

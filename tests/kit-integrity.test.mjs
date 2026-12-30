import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const TEST_DIR = dirname(fileURLToPath(import.meta.url));
const KIT_ROOT = resolve(TEST_DIR, '..');

const PLATFORM_TOOL_RE =
  /\b(?:run_command|read_file|view_file|grep_search|edit_file|write_file|write_to_file|replace_file_content|multi_replace_file_content)\b|`(?:Bash|Grep|Glob|Read|Edit|Write|MultiEdit|NotebookEdit)`/;
const IDE_SLASH_RE = /(?:^|[\s`"'(])\/(?:learn|compact|grill-me)\b/;
const IDE_MODEL_RE = /\b(?:flash|inherit)\b/;

function assertToolAgnostic(content, label) {
  assert.equal(PLATFORM_TOOL_RE.test(content), false, `Found platform-specific tool name in ${label}`);
  assert.equal(IDE_SLASH_RE.test(content), false, `Found IDE-specific slash command in ${label}`);
  assert.equal(IDE_MODEL_RE.test(content), false, `Found IDE-specific model name in ${label}`);
}

test('manifests parse cleanly, versions match, and kit AGENTS.md exists', () => {
  const parsed = {};
  for (const relPath of ['package.json', 'plugin.json', '.claude-plugin/plugin.json', 'hooks.json', 'hooks/hooks.json']) {
    parsed[relPath] = JSON.parse(readFileSync(resolve(KIT_ROOT, relPath), 'utf8'));
    assert.equal(typeof parsed[relPath], 'object');
  }

  const pkgVersion = parsed['package.json'].version;
  assert.ok(pkgVersion);
  assert.equal(parsed['plugin.json'].version, pkgVersion);
  assert.equal(parsed['.claude-plugin/plugin.json'].version, pkgVersion);
  assert.equal(existsSync(resolve(KIT_ROOT, 'AGENTS.md')), true);
});

test('all skills on disk have valid frontmatter, tool-agnostic copy, resolving script links, and registration in rules and README', () => {
  const skillsDir = resolve(KIT_ROOT, 'skills');
  const skillNames = readdirSync(skillsDir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name);

  assert.ok(skillNames.length >= 9, `Expected at least 9 skills, found ${skillNames.length}`);

  const rulesText = readFileSync(resolve(KIT_ROOT, 'rules/AGENTS.md'), 'utf8');
  const readmeText = readFileSync(resolve(KIT_ROOT, 'README.md'), 'utf8');

  for (const skillName of skillNames) {
    const skillDir = join(skillsDir, skillName);
    const skillFile = join(skillDir, 'SKILL.md');
    assert.equal(existsSync(skillFile), true, `Missing SKILL.md in ${skillName}`);
    const content = readFileSync(skillFile, 'utf8');
    assert.match(content, /^---\r?\n[\s\S]*?\r?\n---/, `Missing YAML frontmatter in ${skillName}`);
    assert.match(content, new RegExp(`^name:\\s*${skillName}\\s*$`, 'm'), `Mismatched name in ${skillName}`);
    assert.match(content, /^description:\s*\S+/m, `Missing description in ${skillName}`);
    assertToolAgnostic(content, `skills/${skillName}/SKILL.md`);

    for (const match of content.matchAll(/\]\(\.\/(scripts\/[^)]+)\)/g)) {
      const scriptPath = resolve(skillDir, match[1]);
      assert.equal(existsSync(scriptPath), true, `Missing referenced script in ${skillName}: ${match[1]}`);
    }

    for (const match of content.matchAll(/\]\(\.\/(references\/[^)]+)\)/g)) {
      const refPath = resolve(skillDir, match[1]);
      assert.equal(existsSync(refPath), true, `Missing referenced template in ${skillName}: ${match[1]}`);
    }

    const refsDir = join(skillDir, 'references');
    if (existsSync(refsDir)) {
      for (const refFile of readdirSync(refsDir).filter((f) => f.endsWith('.md'))) {
        const refText = readFileSync(join(refsDir, refFile), 'utf8');
        assertToolAgnostic(refText, `skills/${skillName}/references/${refFile}`);
        assert.equal(
          /^---(?:\r?\n)+## /m.test(refText),
          false,
          `skills/${skillName}/references/${refFile} must not place --- directly above ##`
        );
      }
    }

    assert.ok(rulesText.includes(skillName), `rules/AGENTS.md must reference skill: ${skillName}`);
    assert.ok(readmeText.includes(skillName), `README.md must reference skill: ${skillName}`);
  }
});

test('all agents on disk have tool-agnostic valid frontmatter and registration in rules and README', () => {
  const agentsDir = resolve(KIT_ROOT, 'agents');
  const agentFiles = readdirSync(agentsDir, { withFileTypes: true })
    .filter((entry) => entry.isFile() && entry.name.endsWith('.md'))
    .map((entry) => entry.name);

  assert.ok(agentFiles.length >= 3, `Expected at least 3 agents, found ${agentFiles.length}`);

  const rulesText = readFileSync(resolve(KIT_ROOT, 'rules/AGENTS.md'), 'utf8');
  const readmeText = readFileSync(resolve(KIT_ROOT, 'README.md'), 'utf8');

  for (const fileName of agentFiles) {
    const agentName = fileName.replace(/\.md$/, '');
    const content = readFileSync(join(agentsDir, fileName), 'utf8');
    const fmMatch = content.match(/^---\r?\n([\s\S]*?)\r?\n---/);
    assert.ok(fmMatch, `Missing YAML frontmatter in ${fileName}`);
    const keys = fmMatch[1]
      .split(/\r?\n/)
      .filter((line) => line.trim())
      .map((line) => line.split(':')[0].trim());
    assert.deepEqual(keys, ['name', 'description'], `Frontmatter keys in ${fileName} must be strictly name and description`);
    assert.match(fmMatch[1], new RegExp(`^name:\\s*${agentName}\\s*$`, 'm'));
    assert.match(fmMatch[1], /^description:\s*\S+/m);
    assertToolAgnostic(content, `agents/${fileName}`);
    assert.ok(rulesText.includes(agentName), `rules/AGENTS.md must reference agent: ${agentName}`);
    assert.ok(readmeText.includes(agentName), `README.md must reference agent: ${agentName}`);
  }
});

test('rules/AGENTS.md retains core invariants and kit docs avoid legacy/IDE-specific leakage', () => {
  const rulesText = readFileSync(resolve(KIT_ROOT, 'rules/AGENTS.md'), 'utf8');
  const requiredInvariants = [
    'Development Lifecycle',
    'Red-Green',
    'make it so',
    'SOLID',
    'Inversion of Control',
    '.secrets',
    'portal:',
    '150 lines',
    '0.0.0-semantically-released',
    'validate:check',
    'git worktree',
    'branch --show-current',
    'ingress-events-ai-kit',
    'Fast Track',
    'Standard Slice',
    'Multi-Slice',
    'Outer Gate',
    'Review Brief',
    'Checkpoint Review Brief',
    'Short-lived branch',
    'Squash & Merge',
    'Target PR Title',
    'PostToolUse',
    'Prepare git commits',
    'Explain Design Decisions',
    'Kit evolution',
    'git mv',
    'git grep',
    'eslint.config.js',
    'main...HEAD',
    'parity',
    'YAGNI',
    'Artifacts First',
    'Shared API',
    'Next Checkpoint',
    'review-checkpoint',
    'Decisions Log',
    'Fix Now'
  ];
  for (const phrase of requiredInvariants) {
    assert.ok(rulesText.includes(phrase), `rules/AGENTS.md missing required invariant: ${phrase}`);
  }

  const planSliceSkillText = readFileSync(resolve(KIT_ROOT, 'skills/plan-slice/SKILL.md'), 'utf8');
  for (const phrase of ['Use Cases', './references/plan-template.md']) {
    assert.ok(planSliceSkillText.includes(phrase), `skills/plan-slice/SKILL.md missing required phrase: ${phrase}`);
  }

  const checkpointSkillText = readFileSync(resolve(KIT_ROOT, 'skills/review-checkpoint/SKILL.md'), 'utf8');
  for (const phrase of [
    'Checkpoint Review Brief',
    'checkpoint_review_brief.md',
    'git status -s',
    'Deferred',
    './references/checkpoint-brief-template.md'
  ]) {
    assert.ok(checkpointSkillText.includes(phrase), `skills/review-checkpoint/SKILL.md missing required phrase: ${phrase}`);
  }

  const branchSkillText = readFileSync(resolve(KIT_ROOT, 'skills/review-branch/SKILL.md'), 'utf8');
  for (const phrase of ['<base>...HEAD', './references/pre-pr-report-template.md']) {
    assert.ok(branchSkillText.includes(phrase), `skills/review-branch/SKILL.md missing required phrase: ${phrase}`);
  }

  const syncSkillText = readFileSync(resolve(KIT_ROOT, 'skills/post-release-sync/SKILL.md'), 'utf8');
  assert.ok(syncSkillText.includes('./references/sync-plan-template.md'), 'skills/post-release-sync/SKILL.md missing required template link');

  const templateHeadings = [
    {
      relPath: 'skills/plan-slice/references/plan-template.md',
      required: ['## Use Cases', '## Key Decisions', '## Execution Plan', '## Explicitly Deferred (YAGNI)', '## Repo State, Branches & Target PR Title'],
      forbidden: ['Planned Atomic Commits']
    },
    {
      relPath: 'skills/review-checkpoint/references/checkpoint-brief-template.md',
      required: ['## Verdict & Status', '## What Changed (Before → After)', '## Fix Now', '## Needs Your Input', '## Review Walkthrough', '## Decisions Log', '## Planned Atomic Commits'],
      forbidden: []
    },
    {
      relPath: 'skills/review-branch/references/pre-pr-report-template.md',
      required: ['## Verdict & Status', '**Plan:**', '**Checkpoint Brief(s):**', '## Review Triage', '## Parity Gaps', '## Review Walkthrough', '## Merge & Release Readiness'],
      forbidden: []
    },
    {
      relPath: 'skills/post-release-sync/references/sync-plan-template.md',
      required: ['## Needs Attention', '## Skipped', '## Up to Date', '## Suggested Sync Plan'],
      forbidden: []
    },
    {
      relPath: 'skills/handoff/references/handoff-template.md',
      required: ['### Handoff', '**Context**', '**Done**', '**Next Step**'],
      forbidden: []
    }
  ];
  for (const { relPath, required, forbidden } of templateHeadings) {
    const templateText = readFileSync(resolve(KIT_ROOT, relPath), 'utf8');
    for (const heading of required) {
      assert.ok(templateText.includes(heading), `${relPath} missing required heading: ${heading}`);
    }
    for (const phrase of forbidden) {
      assert.equal(templateText.includes(phrase), false, `${relPath} must not include: ${phrase}`);
    }
  }

  assertToolAgnostic(rulesText, 'rules/AGENTS.md');

  for (const forbidden of [
    'impact-researcher',
    'antigravity-permissions.json',
    'git diff <file>'
  ]) {
    assert.equal(
      rulesText.includes(forbidden),
      false,
      `rules/AGENTS.md must not include removed/IDE-specific phrase: ${forbidden}`
    );
  }

  const skillReferencePaths = readdirSync(resolve(KIT_ROOT, 'skills'), { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .flatMap((entry) => {
      const refsDir = resolve(KIT_ROOT, 'skills', entry.name, 'references');
      if (!existsSync(refsDir)) {
        return [];
      }
      return readdirSync(refsDir)
        .filter((fileName) => fileName.endsWith('.md'))
        .map((fileName) => `skills/${entry.name}/references/${fileName}`);
    });
  const kitDocPaths = [
    'AGENTS.md',
    'README.md',
    'rules/AGENTS.md',
    ...readdirSync(resolve(KIT_ROOT, 'skills'), { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) => `skills/${entry.name}/SKILL.md`),
    ...skillReferencePaths,
    ...readdirSync(resolve(KIT_ROOT, 'agents'), { withFileTypes: true })
      .filter((entry) => entry.isFile() && entry.name.endsWith('.md'))
      .map((entry) => `agents/${entry.name}`)
  ];
  const retiredTerms = [
    'Lane 1',
    'Lane 2',
    'Lane 3',
    'slice branch',
    'Per-Slice Review Brief',
    'slice_review_brief.md',
    'Mode A',
    'Mode B'
  ];
  for (const relPath of kitDocPaths) {
    const lowerText = readFileSync(resolve(KIT_ROOT, relPath), 'utf8').toLowerCase();
    for (const term of retiredTerms) {
      assert.equal(
        lowerText.includes(term.toLowerCase()),
        false,
        `${relPath} must not include retired phrase: ${term}`
      );
    }
  }

  for (const relPath of [
    'rules/AGENTS.md',
    'skills/prepare-commits/SKILL.md',
    'skills/post-release-sync/SKILL.md',
    'scripts/evaluate-command.mjs',
    'README.md'
  ]) {
    const fileText = readFileSync(resolve(KIT_ROOT, relPath), 'utf8');
    assert.equal(
      fileText.includes('Execute git commands'),
      false,
      `${relPath} must not include removed trigger phrase: Execute git commands`
    );
  }
});

test('no personal home paths exist in ingress-events-ai-kit files', () => {
  const personalPathPattern =
    /(?:[A-Z]:[\\/]+Users[\\/]+|(?:^|[\s"'`(])\/(?:Users|home)\/)(?!<you>\b)[a-z0-9._-]+/i;
  const filesToCheck = [];

  function collectFiles(dir) {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      if (entry.name === 'node_modules' || entry.name === '.git') {
        continue;
      }
      const fullPath = join(dir, entry.name);
      if (entry.isDirectory()) {
        collectFiles(fullPath);
      } else if (/\.(md|mjs|cjs|js|json|ya?ml)$/i.test(entry.name)) {
        filesToCheck.push(fullPath);
      }
    }
  }

  collectFiles(KIT_ROOT);
  for (const filePath of filesToCheck) {
    const text = readFileSync(filePath, 'utf8');
    assert.equal(personalPathPattern.test(text), false, `Found personal home path in ${filePath}`);
  }
});

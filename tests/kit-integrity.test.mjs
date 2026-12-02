import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const TEST_DIR = dirname(fileURLToPath(import.meta.url));
const KIT_ROOT = resolve(TEST_DIR, '..');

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

test('all skills on disk have valid frontmatter, resolving script links, and registration in rules and README', () => {
  const skillsDir = resolve(KIT_ROOT, 'skills');
  const skillNames = readdirSync(skillsDir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name);

  assert.ok(skillNames.length >= 6, `Expected at least 6 skills, found ${skillNames.length}`);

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

    for (const match of content.matchAll(/\]\(\.\/(scripts\/[^)]+)\)/g)) {
      const scriptPath = resolve(skillDir, match[1]);
      assert.equal(existsSync(scriptPath), true, `Missing referenced script in ${skillName}: ${match[1]}`);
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
  const platformToolPattern =
    /\b(?:run_command|read_file|view_file|grep_search|edit_file|write_file|write_to_file|replace_file_content|multi_replace_file_content)\b|`(?:Bash|Grep|Glob|Read|Edit|Write|MultiEdit|NotebookEdit)`/;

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
    assert.equal(platformToolPattern.test(content), false, `Found platform-specific tool name in ${fileName}`);
    assert.ok(rulesText.includes(agentName), `rules/AGENTS.md must reference agent: ${agentName}`);
    assert.ok(readmeText.includes(agentName), `README.md must reference agent: ${agentName}`);
  }
});

test('rules/AGENTS.md retains core invariants and avoids IDE-specific leakage', () => {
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
    'Lane 1',
    'Lane 2',
    'Lane 3',
    'Outer Gate',
    'Review Brief',
    'Squash & Merge',
    'Target PR Title',
    'PostToolUse'
  ];
  for (const phrase of requiredInvariants) {
    assert.ok(rulesText.includes(phrase), `rules/AGENTS.md missing required invariant: ${phrase}`);
  }

  for (const forbidden of [
    '/learn',
    '/compact',
    '/grill-me',
    'read_file',
    'edit_file',
    'write_file',
    'run_command',
    'impact-researcher',
    'antigravity-permissions.json',
    'Execute git commands',
    'git diff <file>'
  ]) {
    assert.equal(
      rulesText.includes(forbidden),
      false,
      `rules/AGENTS.md must not include removed/IDE-specific phrase: ${forbidden}`
    );
  }

  assert.equal(
    /\b(?:flash|inherit)\b/.test(rulesText),
    false,
    'rules/AGENTS.md must not include IDE-specific model names (flash/inherit)'
  );
});

test('no personal usernames or machine-specific paths exist in ingress-events-ai-kit files', () => {
  const forbiddenPattern = new RegExp(`Users[\\\\/]Lew` + `is|yeggs-git` + `hub`, 'i');
  const filesToCheck = [];

  function collectFiles(dir) {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      if (entry.name === 'node_modules' || entry.name === '.git') {
        continue;
      }
      const fullPath = join(dir, entry.name);
      if (entry.isDirectory()) {
        collectFiles(fullPath);
      } else if (/\.(md|mjs|json)$/i.test(entry.name)) {
        filesToCheck.push(fullPath);
      }
    }
  }

  collectFiles(KIT_ROOT);
  for (const filePath of filesToCheck) {
    const text = readFileSync(filePath, 'utf8');
    assert.equal(forbiddenPattern.test(text), false, `Found hardcoded personal path in ${filePath}`);
  }
});

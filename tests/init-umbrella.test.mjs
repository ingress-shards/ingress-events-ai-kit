import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { initUmbrella } from '../scripts/init-umbrella.mjs';

const TEST_DIR = dirname(fileURLToPath(import.meta.url));
const KIT_ROOT = resolve(TEST_DIR, '..');

test('init-umbrella.mjs dynamically reads core Yarn config, respects dry-run/force, and handles missing core', () => {
  const initScript = resolve(KIT_ROOT, 'scripts/init-umbrella.mjs');
  const tempUmbrella = mkdtempSync(join(tmpdir(), 'ingress-umbrella-test-'));
  const tempEmpty = mkdtempSync(join(tmpdir(), 'ingress-umbrella-empty-'));

  try {
    const coreDir = join(tempUmbrella, 'ingress-events-core');
    mkdirSync(coreDir, { recursive: true });
    writeFileSync(join(coreDir, 'package.json'), JSON.stringify({ packageManager: 'yarn@4.99.0' }));
    writeFileSync(join(coreDir, '.yarnrc.yml'), 'yarnPath: ".yarn\\releases\\yarn-4.99.0.cjs" # bundled yarn\n');

    // Dry-run plans all 3 files without writing
    const dryResult = initUmbrella({ targetDir: tempUmbrella, dryRun: true });
    assert.equal(dryResult.planned.length, 3);
    assert.equal(existsSync(join(tempUmbrella, 'package.json')), false);

    // Real write dynamically extracts yarn@4.99.0 and yarnPath
    const writeResult = initUmbrella({ targetDir: tempUmbrella });
    assert.equal(writeResult.written.length, 3);
    const writtenPkg = JSON.parse(readFileSync(join(tempUmbrella, 'package.json'), 'utf8'));
    assert.equal(writtenPkg.packageManager, 'yarn@4.99.0');
    const writtenYarnrc = readFileSync(join(tempUmbrella, '.yarnrc.yml'), 'utf8');
    assert.match(writtenYarnrc, /yarnPath: ingress-events-core\/\.yarn\/releases\/yarn-4\.99\.0\.cjs/);
    assert.equal(existsSync(join(tempUmbrella, 'AGENTS.md')), true);
    const writtenAgentsMd = readFileSync(join(tempUmbrella, 'AGENTS.md'), 'utf8');
    assert.match(writtenAgentsMd, /<repo>\/AGENTS\.md/);

    // Non-destructive default skips existing files; --force overwrites
    writeFileSync(join(tempUmbrella, 'package.json'), '{"custom":true}\n');
    const skipResult = initUmbrella({ targetDir: tempUmbrella });
    assert.equal(skipResult.skipped.length, 3);
    assert.equal(readFileSync(join(tempUmbrella, 'package.json'), 'utf8'), '{"custom":true}\n');

    const forceResult = initUmbrella({ targetDir: tempUmbrella, force: true });
    assert.equal(forceResult.written.length, 3);
    assert.equal(JSON.parse(readFileSync(join(tempUmbrella, 'package.json'), 'utf8')).packageManager, 'yarn@4.99.0');

    // Missing ingress-events-core gracefully skips .yarnrc.yml with warnings
    const emptyResult = initUmbrella({ targetDir: tempEmpty });
    assert.equal(emptyResult.written.length, 2);
    assert.equal(emptyResult.warnings.length, 2);
    assert.equal(existsSync(join(tempEmpty, '.yarnrc.yml')), false);

    // CLI dry-run and invalid --dir error exit
    const cliOut = execFileSync('node', [initScript, '--dir', tempUmbrella, '--dry-run'], { encoding: 'utf8' });
    assert.match(cliOut, /Skipped \(already exists\)/);

    const badCli = spawnSync('node', [initScript, '--dir', '--dry-run'], { encoding: 'utf8' });
    assert.notEqual(badCli.status, 0);
    assert.match(badCli.stderr, /--dir requires a directory path/);
  } finally {
    rmSync(tempUmbrella, { recursive: true, force: true });
    rmSync(tempEmpty, { recursive: true, force: true });
  }
});

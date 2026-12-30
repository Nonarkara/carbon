// The release must publish the commit, not whatever the working tree happened to contain.
//
// This test reproduces the failure that shipped once: the tree was checked for dirt, then
// the build copied it, and between those two moments another agent wrote a file. The
// manifest named one commit and the served bytes were another agent's uncommitted work.
//
// The fix is structural — the release exports the commit into a pristine worktree and builds
// there — so the property under test is direct: a pristine tree holds the committed bytes
// even when the working tree it came from has since changed, and a tree that no longer
// matches its commit is refused.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp, mkdir, writeFile, readFile, rm} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join, dirname} from 'node:path';
import {execFileSync} from 'node:child_process';
import {createPristineTree, assertBuiltTreeMatchesCommit} from '../scripts/lib/release-tree.mjs';

const git = (root, ...args) => execFileSync('git', args, {cwd: root, encoding: 'utf8'}).trim();

async function scratchRepo() {
  const root = await mkdtemp(join(tmpdir(), 'carbon-release-test-'));
  git(root, 'init', '-q', '-b', 'main');
  git(root, 'config', 'user.email', 'release-test@example.com');
  git(root, 'config', 'user.name', 'Release Test');
  await writeFile(join(root, 'committed.txt'), 'the committed truth\n');
  await mkdir(join(root, 'node_modules'), {recursive: true});
  git(root, 'add', '-A');
  git(root, 'commit', '-q', '-m', 'the commit under test');
  return root;
}

test('a pristine release tree holds the commit even when the working tree changes', async () => {
  const root = await scratchRepo();
  try {
    // What another agent's edit looks like: a tracked file changed, a new file uncommitted.
    await writeFile(join(root, 'committed.txt'), 'a later, uncommitted edit\n');
    await writeFile(join(root, 'untracked.txt'), 'never committed\n');

    const tree = await createPristineTree({cwd: root});
    try {
      assert.equal(dirname(dirname(tree.dir)), dirname(root), 'the release tree must sit beside the repository, on its drive');
      const published = await readFile(join(tree.dir, 'committed.txt'), 'utf8');
      assert.equal(published, 'the committed truth\n', 'the release tree must hold the committed bytes');
      assert.equal(existsSync(join(tree.dir, 'untracked.txt')), false, 'uncommitted work must not reach the release');
      assert.equal(tree.commit.short, git(root, 'rev-parse', '--short', 'HEAD'));
    } finally {
      await tree.remove();
    }
  } finally {
    await rm(root, {recursive: true, force: true});
  }
});

test('a built tree that no longer matches its commit is refused', async () => {
  const root = await scratchRepo();
  try {
    const tree = await createPristineTree({cwd: root});
    try {
      const before = await assertBuiltTreeMatchesCommit(tree.dir);
      assert.equal(before.ok, true, 'an untouched export matches its commit');

      await writeFile(join(tree.dir, 'committed.txt'), 'changed after the export\n');
      const after = await assertBuiltTreeMatchesCommit(tree.dir);
      assert.equal(after.ok, false, 'a changed file must be reported');
      assert.deepEqual(after.changed, ['committed.txt']);
    } finally {
      await tree.remove();
    }
  } finally {
    await rm(root, {recursive: true, force: true});
  }
});

test('capturing A then moving HEAD to B still exports A without caller dependencies', async () => {
  const root = await scratchRepo();
  try {
    const captured = git(root, 'rev-parse', 'HEAD');
    await writeFile(join(root, 'committed.txt'), 'new commit B\n');
    git(root, 'add', '-A');
    git(root, 'commit', '-qm', 'B must not replace captured A');
    await writeFile(join(root, 'node_modules', 'unlocked.txt'), 'caller dependency contamination');
    const tree = await createPristineTree({cwd: root, commit: captured});
    try {
      assert.equal(tree.commit.sha, captured);
      assert.equal(git(tree.dir, 'rev-parse', 'HEAD'), captured);
      assert.equal(await readFile(join(tree.dir, 'committed.txt'), 'utf8'), 'the committed truth\n');
      assert.equal(existsSync(join(tree.dir, 'node_modules')), false, 'a release must install its own candidate-locked dependencies');
    } finally { await tree.remove(); }
    await assert.rejects(createPristineTree({cwd: root, commit: 'not-a-commit'}));
  } finally { await rm(root, {recursive: true, force: true}); }
});

test('the release tree reports itself clean, so the uploader is told the truth', async () => {
  const root = await scratchRepo();
  try {
    const tree = await createPristineTree({cwd: root});
    try {
      // The linked node_modules is a harness artefact. If it shows up in git status, the
      // uploader reads the tree it runs in, sees dirt, and warns that a release of
      // uncommitted work is being published — which is false.
      const status = execFileSync('git', ['status', '--porcelain'], {cwd: tree.dir, encoding: 'utf8'}).trim();
      assert.equal(status, '', 'the release tree must report itself clean');
    } finally {
      await tree.remove();
    }
  } finally {
    await rm(root, {recursive: true, force: true});
  }
});

test('the release names the production branch explicitly', async () => {
  const pkg = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8'));
  assert.equal(pkg.scripts.deploy, 'node scripts/release.mjs', 'the release goes through scripts/release.mjs');

  const script = await readFile(new URL('../scripts/release.mjs', import.meta.url), 'utf8');
  assert.match(script, /'--branch', productionBranch/, 'the upload must name the production branch');
  assert.match(script, /assertBuiltTreeMatchesCommit/, 'the release must check the built tree against the commit');
  assert.match(script, /verdicts\.push\(\{name: 'the browser suites', ok: await run\('npm', \['run', 'test:browser:all', '--', '--no-build'\]/, 'the release must count the full browser suite as a blocking verdict');
  assert.ok(script.indexOf("step('browser flows')") < script.indexOf("step('upload')"), 'browser interactions must be checked before publication');
  assert.ok(script.indexOf("step('publishing access')") > 0 && script.indexOf("step('publishing access')") < script.indexOf("step('unit tests')"), 'the release must know it can publish before it spends ten minutes measuring');
  assert.match(script, /runCommand\(command, args, \{\.\.\.options, env: localReleaseEnv\(\), signal: cancellation\.signal/, 'every release command must use an environment without an inherited BASE_URL');
});

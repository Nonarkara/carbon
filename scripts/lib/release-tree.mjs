// The tree a release is built from.
//
// A release must be exactly the commit it names. The obvious way to arrange that is to check
// the working tree for dirt and then build it — and that is wrong in two ways that were both
// observed on this machine.
//
//   1. Time of check, time of use. The check runs, then the build copies files. If anything
//      writes to the tree in between, the published bytes are NOT the commit's, while
//      /version.json still names the commit. A release went out that way: the manifest said
//      3901f15 and the served CSS was another agent's uncommitted work.
//
//   2. The tree is shared. This repository is worked on by more than one agent at the same
//      time, on the same checkout. "The tree was clean when I looked" is not a property of the
//      tree, it is a moment in time.
//
// So the release does not build the tree it was invoked in. It exports the commit into a
// pristine worktree — a separate checkout at that exact commit, with no shared mutable state
// — builds there, measures there, and uploads from there. A write to the caller's tree during
// the release cannot reach the published bytes, because the published bytes were never read
// from the caller's tree.
import {execFileSync, execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {mkdtemp, rm, mkdir, appendFile, readFile} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import {join, resolve, dirname} from 'node:path';
import {fileURLToPath} from 'node:url';

const exec = promisify(execFile);

/** The root of this repository, whichever directory the command was launched from. */
export function repoRoot() {
  // scripts/lib/release-tree.mjs -> scripts -> the repository root
  return resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
}

const git = (args, cwd) =>
  execFileSync('git', args, {encoding: 'utf8', cwd: cwd ?? repoRoot()}).trim();

/** The commit the caller is releasing: full sha, short sha and subject. */
export function headCommit(cwd, revision = 'HEAD') {
  const root = cwd ?? repoRoot();
  const sha = git(['rev-parse', '--verify', '--end-of-options', `${revision}^{commit}`], root);
  return {
    sha,
    short: git(['rev-parse', '--short', sha], root),
    subject: git(['log', '-1', '--pretty=%s', sha], root),
  };
}

// Files that never reach public/ cannot make the served bytes differ from the commit.
const NOT_SHIPPED = [/^public\/version\.json$/, /^public\/js\/geometry\.js$/];

// The release installs candidate-locked node_modules inside the exported tree. It is a harness artefact of the
// export, never a published file, and in a scratch repository it is not gitignored.
const isHarnessArtefact = path => path === 'node_modules' || path.startsWith('node_modules/');

/**
 * What is not committed in this tree. Returns the changed and untracked paths.
 * @param {string} [cwd]
 */
export function treeState(cwd) {
  const root = cwd ?? repoRoot();
  const lines = git(['status', '--porcelain'], root).split('\n').filter(Boolean);
  const changed = [];
  const untracked = [];
  for (const line of lines) {
    const path = line.slice(3).trim();
    if (line.startsWith('??')) {
      if (!isHarnessArtefact(path)) untracked.push(path);
    } else if (!NOT_SHIPPED.some(re => re.test(path))) changed.push(path);
  }
  return {changed, untracked, clean: changed.length === 0 && untracked.length === 0};
}

/**
 * Refuse to release a build that does not match the commit it claims to be.
 * Throws with an actionable message rather than exiting, so the release script can use it
 * as a step and a human can run it as a command.
 * @param {string} [cwd]
 */
export function assertCleanTree(cwd) {
  const root = cwd ?? repoRoot();
  let state;
  try {
    state = treeState(root);
  } catch {
    throw new Error('this is not a git repository, so the build cannot name a commit');
  }
  if (!state.clean) {
    const lines = [
      'the working tree is not the commit that would be published.',
      ...state.changed.map(p => `  changed   ${p}`),
      ...state.untracked.map(p => `  untracked ${p}`),
      '',
      'The build manifest would name a commit whose bytes are not what gets served. ' +
        'Commit the work, or stash it, and release again.',
    ];
    throw new Error(lines.join('\n'));
  }
  return headCommit(root);
}

/**
 * Export a commit into a pristine worktree and build-ready directory.
 *
 * The worktree is a real checkout (it carries its own .git file), so the build script can
 * still ask git which commit it is building. Dependencies are installed separately by the
 * release runner with npm ci in this tree. No mutable caller dependency directory is shared.
 * Resolve an explicit revision once, before creating any temporary files.
 *
 * @param {{commit?:string, cwd?:string}} [opts]
 * @returns {Promise<{dir:string, commit:object, remove:() => Promise<void>}>}
 */
export async function createPristineTree({commit, cwd} = {}) {
  const root = cwd ?? repoRoot();
  const target = headCommit(root, commit ?? 'HEAD');
  // Beside the repository, so it stays on the repository's own drive. The system temporary
  // directory is the Mac Studio's internal SSD, which may never hold a checkout. It must not sit
  // inside the repository either: Node would then resolve packages from the caller's node_modules.
  const parent = await mkdtemp(join(dirname(root), '.carbon-release-'));
  const dir = join(parent, 'tree');
  try {
    await exec('git', ['worktree', 'add', '--detach', dir, target.sha], {cwd: root});
    await excludeFromGit(dir, 'node_modules');
  } catch (error) {
    await exec('git', ['worktree', 'remove', '--force', dir], {cwd: root}).catch(() => {});
    await rm(parent, {recursive: true, force: true});
    throw error;
  }

  return {
    dir,
    commit: target,
    async remove() {
      try {
        // No time limit: removing the installed packages has taken over 30 minutes on the
        // spinning Data drive, and stopping it half way leaves a tree and fails a good release.
        await exec('git', ['worktree', 'remove', '--force', dir], {cwd: root});
      } catch (error) {
        // A disposable directory is not permission to hide a failed unregister. Retain it
        // for inspection if Git still knows it; only an already-removed tree is harmless.
        const {stdout} = await exec('git', ['worktree', 'list', '--porcelain'], {cwd: root, timeout: 5000});
        if (stdout.split('\n').includes(`worktree ${dir}`)) throw error;
      }
      await rm(parent, {recursive: true, force: true});
    },
  };
}

/**
 * Keep a path out of git's status for this repository's worktrees.
 *
 * The installed node_modules is a harness artefact of the export. Left visible, it makes the
 * published tree look dirty to git — and to the uploader, which reads the tree it runs in and
 * warns that a release of uncommitted work is being published. The dependencies are instead
 * installed from this candidate's package-lock.json.
 *
 * Git reads the exclude file from the common directory, not from the worktree's own, so that
 * is where the pattern goes. It is a local, uncommitted file, and the pattern it carries is
 * already covered by .gitignore.
 *
 * @param {string} dir the worktree
 * @param {string} pattern a gitignore pattern
 */
async function excludeFromGit(dir, pattern) {
  const {stdout} = await exec('git', ['rev-parse', '--git-common-dir'], {cwd: dir});
  const exclude = join(resolve(dir, stdout.trim()), 'info', 'exclude');
  await mkdir(dirname(exclude), {recursive: true});
  const current = existsSync(exclude) ? await readFile(exclude, 'utf8') : '';
  if (current.split('\n').includes(pattern)) return;
  await appendFile(exclude, `\n${pattern}\n`);
}

/**
 * Confirm that the built tree still equals the commit it was exported from.
 *
 * Two build products are allowed to differ from the commit: the manifest (it carries the
 * build time) and the bundled geometry module. Everything else must be byte-identical, or
 * the release is publishing something the commit does not contain.
 *
 * @param {string} dir the pristine tree
 * @returns {Promise<{ok:boolean, changed:string[]}>}
 */
export async function assertBuiltTreeMatchesCommit(dir) {
  const {stdout} = await exec('git', ['status', '--porcelain'], {cwd: dir});
  const changed = stdout
    .split('\n')
    .filter(Boolean)
    .map(line => line.slice(3).trim())
    .filter(path => !NOT_SHIPPED.some(re => re.test(path)))
    .filter(path => !isHarnessArtefact(path));
  return {ok: changed.length === 0, changed};
}

export {exec};

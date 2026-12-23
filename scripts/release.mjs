// The release.
//
// A release must be exactly the commit it names, and the law must pass on the bytes that
// are actually published. This script arranges both, in one place:
//
//   1. The calling tree must be clean. Uncommitted work is not published, and saying so
//      loudly is better than shipping one agent's half-finished file under another's name.
//   2. The commit is exported into a pristine worktree and everything happens THERE: the
//      build, the unit tests, the law's gates, the 546-page audit. Nothing reads the
//      caller's mutable tree, so a concurrent write cannot reach the published bytes.
//   3. The uploaded directory is the one that was measured. The gates ran on these bytes;
//      these bytes go out.
//   4. The upload names the production branch explicitly, so the release lands on
//      carbon.nonarkara.org whether it was launched from a branch or from a detached
//      worktree.
//
// Usage: npm run deploy
import {resolve} from 'node:path';
import {execFileSync} from 'node:child_process';
import {acquireReleaseLock, createReleaseReceipt, lockfileIdentity, finishRelease} from './lib/release-operations.mjs';
import {assertCleanTree, createPristineTree, assertBuiltTreeMatchesCommit, headCommit, repoRoot, treeState} from './lib/release-tree.mjs';
import {run as runCommand, INTERRUPTED, NETWORK_DROP, localReleaseEnv} from './lib/release-run.mjs';
const root = repoRoot();
const cancellation = new AbortController();
let evidence, ownedLock, pristine;
const run = (command, args, options) => runCommand(command, args, {...options, env: localReleaseEnv(), signal: cancellation.signal, onResult: evidence?.recordPhase});
const cancel = signal => { console.error(`Release cancellation requested (${signal}); stopping owned children and preserving the receipt.`); cancellation.abort(); };
const onTerm = () => cancel('SIGTERM');
const onInt = () => cancel('SIGINT');
process.on('SIGTERM', onTerm);
process.on('SIGINT', onInt);

// A release that stops must still clean up after itself: the pristine worktree it exported
// lives in the repository's worktree list and in the temporary directory. process.exit() would
// skip that, so a failed release is a thrown error and the exit happens after the cleanup.
class ReleaseFailure extends Error {}
const fail = message => {
  throw new ReleaseFailure(message);
};

const project = process.env.CLOUDFLARE_PROJECT || 'forest-carbon-thailand';
const productionBranch = process.env.CLOUDFLARE_BRANCH || 'main';
// The live surface the release must prove. It is deliberately NOT BASE_URL: that variable
// points a gate at whatever server a caller chooses, and a release must be verified against the
// surface its users reach.
const liveBase = process.env.CLOUDFLARE_LIVE_URL || 'https://carbon.nonarkara.org';
const liveDomains = [...new Set([liveBase, 'https://carbon.nonarkara.org', 'https://forest-carbon-thailand.pages.dev'])];
for (const domain of liveDomains) {
  const url = new URL(domain);
  if (url.protocol !== 'https:' || url.username || url.password || url.search || url.hash || url.pathname !== '/') throw new Error('Release verification URLs must be HTTPS origins without credentials or query state');
}

/**
 * Wait for the edge to serve the commit that was just uploaded.
 *
 * An upload is not a release until the domain serves it, and the edge can take a moment to
 * propagate a new deployment. The wait is generous on purpose: a slow edge is a condition to
 * wait out, not a failure, and a tight budget here would fail releases that did ship.
 */
async function waitForLiveCommit(short, base = liveBase, budgetMs = 180000) {
  const deadline = Date.now() + budgetMs;
  let served = null;
  while (Date.now() < deadline) {
    if (cancellation.signal.aborted) fail('FAIL release: cancelled before live verification');
    try {
      const res = await fetch(`${base}/version.json`, {signal: AbortSignal.timeout(5000)});
      if (res.ok) {
        const body = await res.json();
        served = body?.commit || null;
        if (served === short) return true;
      }
    } catch {
      // The edge is not answering yet. Wait and look again.
    }
    await new Promise(r => setTimeout(r, 3000));
  }
  fail(`FAIL release: the live site still serves ${served || 'nothing'} after ${Math.round(budgetMs / 1000)}s; the upload was ${short}.`);
}

function step(name) {
  console.log(`\n--- ${name} ---`);
}


/**
 * What the deep audit actually found, read from its own report.
 *
 * A finding and a page that could not be measured are different facts about the release, and
 * the release treats them differently: one is the site, the other is the machine.
 *
 * @param {string} dir the tree the audit ran in
 * @returns {Promise<{findings:number, unmeasurable:number}>}
 */
async function readAuditVerdict(dir) {
  try {
    const {readFile} = await import('node:fs/promises');
    const report = JSON.parse(await readFile(resolve(dir, 'test-results/spatial/deep-report.json'), 'utf8'));
    let findings = 0;
    let unmeasurable = 0;
    for (const row of report.report || []) {
      if (row.error) unmeasurable++;
      findings += (row.offenders || []).length + (row.lawFindings || []).length;
    }
    return {findings, unmeasurable};
  } catch {
    // No report means the audit never got far enough to write one. Nothing was measured, and
    // nothing was found; treating that as "no findings" would be a pass the audit never gave.
    return {findings: 0, unmeasurable: -1};
  }
}

async function main() {
  // 1. The tree the command was launched in must be clean.
  step('release tree');
  let commit;
  try {
    commit = assertCleanTree(root);
  } catch (err) {
    fail(`FAIL release: ${err.message}`);
  }
  console.log(`release tree is clean at ${commit.short}`);
  ownedLock = await acquireReleaseLock(root, commit.sha);
  evidence = await createReleaseReceipt(root, commit);
  evidence.receipt.project = project;
  evidence.receipt.branch = productionBranch;
  evidence.receipt.npm = execFileSync('npm', ['--version'], {encoding: 'utf8'}).trim();
  await evidence.save();
  console.log(`durable release receipt: ${evidence.dir}`);
  if (cancellation.signal.aborted) fail('FAIL release: cancelled before export');

  // 2. Export the commit. Everything below happens in the export, never in the caller's tree.
  step('pristine release tree');
  const tree = pristine = await createPristineTree({commit: commit.sha});
  console.log(`exported ${commit.short} to ${tree.dir}`);
  console.log(`  ${commit.subject}`);

    step('candidate dependencies');
    const lockHash = await lockfileIdentity(tree.dir);
    evidence.receipt.lockSha256 = lockHash;
    evidence.receipt.dependencyMode = 'isolated npm ci --include=dev';
    await evidence.save();
    if (await run('npm', ['ci', '--include=dev', '--ignore-scripts=false', '--no-audit', '--no-fund'], {cwd: tree.dir, label: 'candidate dependency install'}) !== 0) fail('FAIL release: candidate dependencies did not install');
    if (await lockfileIdentity(tree.dir) !== lockHash) fail('FAIL release: the candidate lockfile changed during dependency installation');

    // Ask Cloudflare for this project before spending ten minutes on the gates. A missing login,
    // or a login that sees two accounts, otherwise only shows itself at the upload.
    step('publishing access');
    if (await run('npx', ['--no-install', 'wrangler', 'pages', 'deployment', 'list', '--project-name', project], {cwd: tree.dir, label: 'the publishing access check', retryOnceOn: NETWORK_DROP, retryDelayMs: 15000}) !== 0) {
      fail(`FAIL release: this machine cannot reach the Cloudflare project ${project}. Nothing was measured or uploaded. See "more than one Cloudflare account" in docs/DEPLOYMENT.md.`);
    }
    step('build');
    if (await run('npm', ['run', 'build'], {cwd: tree.dir, label: 'the build'}) !== 0) fail('FAIL release: the build failed');

    // The measurement phases all run, and every one of them reports.
    //
    // The release used to stop at the first phase that failed. That made a broken build cost
    // one fix cycle per defect: the owner was shown one complaint, fixed it, and was then
    // shown the next complaint. The law this project works under says the opposite — when you
    // find spatial hallucination, massacre it, and a massacre is the whole census in one pass.
    // The instrument that measures the site now reports its own census; the release reports
    // the census of the phases.
    //
    // Nothing is uploaded unless every phase passed. The upload is still the last thing that
    // happens, and it still only happens on a clean run.
    const verdicts = [];

    step('unit tests');
    verdicts.push({name: 'the unit tests', ok: await run('npm', ['test'], {cwd: tree.dir, label: 'the unit tests', retryOnceOn: INTERRUPTED}) === 0});

    step('browser flows');
    verdicts.push({name: 'the browser suites', ok: await run('npm', ['run', 'test:browser:all', '--', '--no-build'], {cwd: tree.dir, label: 'the browser suites', retryOnceOn: INTERRUPTED}) === 0});

    step('law gates');
    verdicts.push({name: 'the spatial law gates', ok: await run('npm', ['run', 'test:spatial', '--', '--no-build'], {cwd: tree.dir, label: 'the spatial law gates', retryOnceOn: INTERRUPTED}) === 0});

    step('deep content audit');
    // The audit fails in two different ways, and they must not be treated alike. A FINDING is
    // a property of the site: it is reproduced on the next run, so it is never retried. An
    // UNMEASURABLE page is the instrument failing — the machine ran out of memory, the
    // browser would not start — and that is worth one more attempt, because a release must
    // not be refused for a condition that a second run will not have. If the second run also
    // cannot measure, the release fails: an audit that did not run is not a clean audit.
    let auditOk = false;
    let auditReason = 'the deep content audit did not run';
    for (let attempt = 1; attempt <= 2 && !auditOk; attempt++) {
      if (attempt > 1) console.log('\n(retrying the deep content audit — the first run could not measure, not the site being wrong)');
      const code = await run('npm', ['run', 'test:deep'], {cwd: tree.dir, label: 'the deep content audit'});
      auditOk = code === 0;
      if (auditOk) break;
      const verdict = await readAuditVerdict(tree.dir);
      if (verdict.findings > 0) {
        auditReason = `the deep content audit found ${verdict.findings} spatial hallucination(s) in the content — that is the site, not the instrument, so it is not retried`;
        break;
      }
      auditReason = verdict.unmeasurable < 0
        ? 'the deep content audit did not write a report, so nothing was measured'
        : `${verdict.unmeasurable} page(s) could not be measured`;
    }
    verdicts.push({name: 'the deep content audit', ok: auditOk, reason: auditReason});

    const failed = verdicts.filter(v => !v.ok);
    if (failed.length) {
      console.error('\n--- verdict ---');
      for (const v of verdicts) console.error(`  ${v.ok ? 'ok  ' : 'FAIL'}  ${v.name}${v.ok ? '' : ` — ${v.reason ?? 'the phase failed'}`}`);
      fail(`FAIL release: ${failed.length} of ${verdicts.length} measurement phases failed — ${failed.map(v => v.name).join(', ')}. Nothing was uploaded.`);
    }

    // 3. The built tree must still be the commit.
    step('built tree');
    await evidence.captureAssets(resolve(tree.dir, 'public'));
    const built = await assertBuiltTreeMatchesCommit(tree.dir);
    if (!built.ok) {
      fail(`FAIL release: the build changed files the commit does not contain:\n${built.changed.map(p => '  ' + p).join('\n')}`);
    }
    const dirty = !treeState(tree.dir).clean;
    console.log(`built tree equals ${commit.short}${dirty ? ' (build products only)' : ''}`);

    // 4. Upload the measured bytes, naming the production branch explicitly. The uploader runs
    // inside the pristine tree, so the tree it inspects for dirt is the tree it publishes —
    // not the caller's, which another agent may be writing to at this moment.
    step('upload');
    const code = await run('npx', [
      '--no-install', 'wrangler', 'pages', 'deploy',
      '--project-name', project,
      '--branch', productionBranch,
      '--commit-hash', commit.sha,
      '--commit-message', commit.subject,
      '--commit-dirty', String(dirty),
    ], {cwd: tree.dir, label: 'the upload', retryOnceOn: NETWORK_DROP, retryDelayMs: 15000});
    if (code !== 0) fail('FAIL release: the upload failed');

    // 5. The live site must serve this commit and behave. An uploaded tree that the domain does
    //    not serve is not a release, and a release nobody has opened is an unverified one. The
    //    edge needs a moment to propagate, so wait for the commit, then walk the live pages.
    step('live verification');
    await waitForLiveCommit(commit.short);
    console.log(`the live site serves ${commit.short}`);
    const liveCode = await run('node', ['scripts/live-verify.mjs', liveBase], {cwd: tree.dir, label: 'the live verification', retryOnceOn: INTERRUPTED});
    if (liveCode !== 0) fail(`FAIL release: the live site did not verify at ${liveBase}`);

    step('both-domain exact-byte and security verification');
    for (const base of liveDomains) {
      await waitForLiveCommit(commit.short, base);
      const domainCode = await runCommand('node', ['scripts/release-smoke.mjs'], {cwd: tree.dir, label: `release smoke ${base}`, env: {...localReleaseEnv(), BASE_URL: base}, signal: cancellation.signal, onResult: evidence.recordPhase, retryOnceOn: INTERRUPTED});
      evidence.receipt.domains.push({base, commit: commit.short, ok: domainCode === 0});
      await evidence.save();
      if (domainCode !== 0) fail(`FAIL release: exact-byte/security verification failed at ${base}`);
    }
    evidence.receipt.status = 'verified';
    await evidence.save();

}


try {
  await main();
} catch (err) {
  process.exitCode = cancellation.signal.aborted ? 130 : 1;
  if (evidence) evidence.receipt.status = cancellation.signal.aborted ? 'cancelled' : 'failed';
  if (err instanceof ReleaseFailure) console.error(err.message);
  else {
    console.error('FAIL release: the release could not be completed');
    console.error(err?.message || 'Unknown operational failure');
  }
} finally {
  const cleanupErrors = await finishRelease({tree: pristine, evidence, lock: ownedLock});
  if (cleanupErrors.length) {
    process.exitCode = process.exitCode || 1;
    console.error(`FAIL release: ${cleanupErrors.join(', ')}; inspect the durable receipt and exact lock/worktree owner`);
  }
  if (evidence) console.log(`Release receipt retained at ${evidence.dir}`);
  if (!process.exitCode && evidence?.receipt.status === 'verified') console.log(`\nPASS release: ${evidence.receipt.commit.short} built, measured, uploaded to ${project} (${productionBranch}) and verified live on ${liveDomains.join(', ')}. Receipt: ${evidence.dir}`);
  process.removeListener('SIGTERM', onTerm);
  process.removeListener('SIGINT', onInt);
}

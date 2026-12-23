// The release runner, and the difference between a failure and an interruption.
//
// A release that dies because another process on a shared machine sent a signal to its test
// runner is a release that fails for a condition outside the site. A release that retries that
// is honest. A release that retries a real failure is not — so that case must stay fatal, and
// this test proves both halves.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, existsSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {run, INTERRUPTED, NETWORK_DROP, waitForSteadyCommit, localReleaseEnv} from '../scripts/lib/release-run.mjs';

test('release children cannot measure an inherited BASE_URL instead of their pristine tree', async () => {
  const inherited = {...process.env, BASE_URL:'https://old-release.invalid', CARBON_ENV_PROBE:'retained'};
  const code = await run(process.execPath, ['-e', `
    require('node:assert/strict').equal(process.env.BASE_URL, undefined);
    require('node:assert/strict').equal(process.env.CARBON_ENV_PROBE, 'retained');
  `], {env:localReleaseEnv(inherited)});
  assert.equal(code, 0);
  assert.equal(inherited.BASE_URL, 'https://old-release.invalid', 'sanitizing a child must not mutate the caller');
});

// A child that counts its own attempts, so the test can prove how many times it was tried.
const counting = (marker, behaviour) => `
  const fs=require('fs');
  const marker=process.env.CARBON_RELEASE_RUN_MARKER;
  const seen=fs.existsSync(marker)?Number(fs.readFileSync(marker,'utf8')):0;
  fs.writeFileSync(marker,String(seen+1));
  ${behaviour}
`;

function marker() {
  const path = join(tmpdir(), `carbon-release-run-${process.pid}-${Math.random().toString(36).slice(2)}.txt`);
  rmSync(path, {force: true});
  process.env.CARBON_RELEASE_RUN_MARKER = path;
  return path;
}

const attempts = path => (existsSync(path) ? Number(readFileSync(path, 'utf8')) : 0);

test('a command that succeeds returns zero', async () => {
  const code = await run(process.execPath, ['-e', 'process.stdout.write("hello from the gate")']);
  assert.equal(code, 0);
});

test('a command that fails returns non-zero and is not retried', async () => {
  const path = marker();
  const code = await run(process.execPath, ['-e', counting(path, 'process.stderr.write("x a real failure");process.exit(1);')]);
  assert.notEqual(code, 0);
  assert.equal(attempts(path), 1, 'a real failure is tried once');
});

test('an interrupted run is retried once and a clean second attempt passes', async () => {
  const path = marker();
  const code = await run(process.execPath, ['-e', counting(path, `
    if(seen===0){process.stderr.write('Interrupted while running:\\n\u26a0 tests/other.test.mjs');process.exit(1);}
    process.stdout.write('the second attempt ran every test');
  `)], {retryOnceOn: INTERRUPTED});
  assert.equal(code, 0, 'an interruption followed by a clean run is a pass');
  assert.equal(attempts(path), 2, 'the interrupted run was tried twice');
});

test('two interruptions are still a failure', async () => {
  const path = marker();
  const code = await run(process.execPath, ['-e', counting(path, `
    process.stderr.write('Interrupted while running:\\n\u26a0 tests/other.test.mjs');
    process.exit(1);
  `)], {retryOnceOn: INTERRUPTED});
  assert.notEqual(code, 0, 'the machine does not get to veto the release forever');
  assert.equal(attempts(path), 2, 'it was tried twice and no more');
});

test('a real failure is not retried, even when a retry is allowed', async () => {
  const path = marker();
  const code = await run(process.execPath, ['-e', counting(path, `
    process.stderr.write('\u2716 something is genuinely wrong');
    process.exit(1);
  `)], {retryOnceOn: INTERRUPTED});
  assert.notEqual(code, 0);
  assert.equal(attempts(path), 1, 'a real failure is tried once');
});

test('a dropped connection is retried once, and a refusal by Cloudflare is not', async () => {
  const dropped = marker();
  assert.equal(await run(process.execPath, ['-e', counting(dropped, `
    if(seen===0){process.stderr.write('A fetch request failed, likely due to a connectivity issue.\\nfetch failed');process.exit(1);}
  `)], {retryOnceOn: NETWORK_DROP, retryDelayMs: 1}), 0);
  assert.equal(attempts(dropped), 2, 'the connection was given a second chance');

  // Wrangler's own words for the same condition, copied from wrangler 4.171.
  for (const words of ["The request to Cloudflare's API timed out", "Unable to resolve Cloudflare's API hostname"]) assert.match(words, NETWORK_DROP);

  const refused = marker();
  assert.notEqual(await run(process.execPath, ['-e', counting(refused, `
    process.stderr.write('More than one account available but unable to select one in non-interactive mode.');
    process.exit(1);
  `)], {retryOnceOn: NETWORK_DROP, retryDelayMs: 1}), 0);
  assert.equal(attempts(refused), 1, 'an account problem is not a network problem');
});

test('a site that still flickers back to the old release is not accepted as live', async () => {
  const fast = {need: 3, intervalMs: 1, budgetMs: 2000};
  const answers = ['old', 'new', 'old', 'new', 'new', null, 'new', 'new', 'new'];
  let asked = 0;
  assert.deepEqual(await waitForSteadyCommit(async () => answers[asked++], 'new', fast), {ok: true, served: 'new'});
  assert.equal(asked, 9, 'the old answer and the dropped one each restart the count');
  let turn = 0;
  assert.equal((await waitForSteadyCommit(async () => (turn++ % 2 ? 'old' : 'new'), 'new', {...fast, budgetMs: 100})).ok, false);
});

test('cancelling while waiting to retry ends the wait and starts nothing', async () => {
  const path = marker(), controller = new AbortController(), started = Date.now();
  // Abort only once the first attempt has run and had time to exit, however busy the machine is.
  const watch = setInterval(() => { if (attempts(path)) { clearInterval(watch); setTimeout(() => controller.abort(), 1500); } }, 50);
  assert.equal(await run(process.execPath, ['-e', counting(path, "process.stderr.write('fetch failed');process.exit(1);")], {retryOnceOn: NETWORK_DROP, retryDelayMs: 20000, signal: controller.signal}), 130);
  assert.ok(Date.now() - started < 18000, 'the wait must not outlive the cancellation');
  assert.equal(attempts(path), 1);
});

test('cancellation stops only owned descendants and is recorded without retry', async () => {
  const {spawn} = await import('node:child_process');
  const innocent = spawn(process.execPath, ['-e', 'setInterval(()=>{},1000)'], {stdio: 'ignore'});
  const path = marker();
  const controller = new AbortController();
  let receipt;
  try {
    const running = run(process.execPath, ['-e', `
      const {spawn}=require('node:child_process');
      const child=spawn(process.execPath,['-e','setInterval(()=>{},1000)'],{stdio:'inherit'});
      require('node:fs').writeFileSync(process.env.CARBON_RELEASE_RUN_MARKER, String(child.pid));
      setInterval(()=>{},1000);
    `], {signal: controller.signal, label: 'owned cancellation fixture', retryOnceOn: INTERRUPTED, onResult: value => { receipt = value; }});
    for (let i = 0; i < 100 && !existsSync(path); i++) await new Promise(resolve => setTimeout(resolve, 20));
    assert.ok(existsSync(path), 'owned descendant started');
    const childPid = Number(readFileSync(path, 'utf8'));
    controller.abort();
    assert.equal(await running, 130);
    assert.equal(receipt.cancelled, true);
    assert.equal(receipt.attempts, 1);
    assert.doesNotThrow(() => process.kill(innocent.pid, 0), 'unrelated runner stays alive');
    // The OS can briefly retain a terminated child as a zombie; ps state distinguishes it
    // from an executable orphan without sending signals to unrelated processes.
    const {execFileSync} = await import('node:child_process');
    let state = '';
    // On a busy machine a killed child can be seen part-way through exiting. Give it two seconds
    // to finish; one that was never stopped is still running after any wait.
    for (let i = 0; i < 40; i++) {
      state = '';
      try { state = execFileSync('ps', ['-o', 'stat=', '-p', String(childPid)], {encoding: 'utf8'}).trim(); } catch {}
      if (!state || state.startsWith('Z')) break;
      await new Promise(resolve => setTimeout(resolve, 50));
    }
    assert.ok(!state || state.startsWith('Z'), `owned child must be stopped, got ${state}`);
  } finally {
    innocent.kill();
    rmSync(path, {force: true});
  }
});

test('cancellation before launch starts no child and a failed executable records failure', async () => {
  const controller = new AbortController(); controller.abort();
  assert.equal(await run(process.execPath, ['-e', 'process.exit(0)'], {signal: controller.signal}), 130);
  assert.equal(await run('carbon-no-such-executable', [], {label: 'missing executable fixture'}), 1);
});

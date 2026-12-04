# Forest Carbon Thailand — project instructions

Read `context.md`, the bilingual guides, and `RESEARCH.md` before changes. User approved the implementation plan and GitHub/Cloudflare release.

**`docs/MSH.md` is the owner's design law — Massacre Spatial Hallucination. Read it before designing, building, or reviewing any interface, at any viewport.** When you find SH, massacre it: an interface that invents a reason for things to occupy space, instead of arranging them around how people read, choose and act. The test for every region is "Why is this here? Why this size? Why this far from that?" — "the grid put it there" is a failed answer. Measure the geometry; do not judge it from a screenshot. `scripts/spatial-gate.mjs` guards the shells, `scripts/spatial-deep-probe.mjs` audits the content, `scripts/lib/msh-law.mjs` is the instrument for chrome cost and the law's symptom classes (giant top bar, overlapping chrome, inflated control, empty hero, equal weight, unreachable content, nested scroll area), `scripts/spatial-detector-self-test.mjs` proves every detector can fail, and `scripts/msh-table-proof.mjs` proves the table repair cannot come back. A table wider than its column scrolls in ONE place: the `.table-scroll` frame the builders emit (`scripts/lib/table-wrap.mjs`), never inside the table itself. Capture 390×844, 1024×768 and 1440×900. Report found / changed / verified / remaining, and never claim a clean pass while anything remains.

**Run the law as one command: `npm run test:spatial`** (add `-- --deep` for the 582-page content audit). It builds first, starts this project's own server on a port it chooses, and measures that server — never one another app happens to be holding. `npm run deploy` runs it, so a release cannot ship without the law passing. The browser suites have the same runner: `npm run test:browser:all`. Both runners report every gate's verdict, not only the first failure — read the census, not the headline. Never measure a layout on a server whose `/version.json` does not carry a commit.

- Preserve the exact Malaysia visual reference; do not replace the map or existing flows with cards.
- Keep stock, monitoring-period estimates and issued credits separate. No connected model or registry may be implied without a real integration.
- User files remain browser-local unless a future request explicitly changes privacy scope.
- A unit or parameter transition must never silently reinterpret a baseline or retain a stale plot expansion. Run browser regressions after related changes.
- Source periods and quality labels travel into display and exports. Historical province records are context, never parcel carbon inputs.
- Do not republish upstream credentials or personal contact fields (emails, telephone numbers) from catalogues. Raw-file hashes may predate public sanitization; see evidence-checks.json.
- Validate new geometry/CSV behaviors in `tests/`; test phone navigation in a browser.
- Carbon map: landscape figures never feed the workbench. Never add rows from different datasets; the only net is GFW's own. Regenerate `public/data/ledger/` only through `scripts/ingest/build_ledger.py`; never hand-edit it. Keep `tests/ledger.test.mjs` conservation checks green and cite every manifest dataset version in both research notebooks.
- Release: test → commit with agent trailer → push → `npm run deploy` → verify live browser and `/version.json` → `npm run test:release` for exact deployed bytes. Push alone does not deploy.
- A release is the commit it names, byte for byte. `npm run deploy` exports HEAD into a pristine worktree (`scripts/release.mjs`, `scripts/lib/release-tree.mjs`) and builds, tests and measures the law there, then uploads that measured directory with `--branch main`. Never build a release from a shared working tree: a concurrent write between the clean check and the build ships one agent's uncommitted file under another agent's commit name. `scripts/lib/assert-clean-tree.mjs` is the human-readable form of the same check.
- Public assets live in `public/` only. Never expose `.env`, raw research, npm modules or internal metadata through the server.

## Working alongside other agents

Several agents (Claude, Codex, GLM, OpenCode, MiniMax) work this repository in turn. Two of their releases undid each other in November 2026; these rules are what stopped it.

- **Pull and read before you write.** `git pull`, then read the newest `docs/audits/*/` record and `git log -10`. A change that an audit reverted stays reverted: re-applying it is a defect, not a contribution.
- **Settled questions are enforced by tests. Do not weaken a test to make your change pass.** Research comparisons are tables, not card strips (`tests/research-strips.test.mjs` rejects strip markup and recomputes the inventory cells from `nfi-check.json`). The strip, panel and net units follow `tests/selection-view.test.mjs` and `scripts/browser-test.mjs`. To change one of these decisions, record why in an audit note first.
- **Every published number traces to a file in `public/data/` or a cited source.** A figure written by hand gets a test that recomputes it, in the same commit. A percentage the data do not give is a defect.
- **Report what this repository's run printed.** Quote the counts from this checkout's `npm test`, `npm run test:spatial` and `npm run test:browser:all`, not from another project or a previous run.
- **Builder is not auditor.** Ask a different agent to walk your change on the live site before calling it done, and record the verdict in the audit note.
- **Repository settings, branch deletion and account steps belong to the owner.** Name them in your report; do not work around a refused permission.

<!-- non-slop:start -->
## Design quality: Non-Slop
Before any UI, page, dashboard, deck or visual work, read `.non-slop/AGENTS.md` and follow it.
`STYLE.md` lists this repo's deliberate choices: it wins over every generic rule, and nothing listed there is stripped.
Check with `node .non-slop/bin/non-slop.mjs scan .` (and `render <url>` when Playwright is installed). A different agent or person reviews; never self-review.
<!-- non-slop:end -->

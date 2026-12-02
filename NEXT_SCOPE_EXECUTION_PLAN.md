# Carbona: Next Scope Execution Plan

**Status**: Increment A complete. Increments B–D pending.
**Last verified**: `71363fe` (main), live at `d9aa28b` on both domains.
**All gates green**: 187 unit tests, 22 browser suites, spatial gate, deep audit (582 pages).

---

## Current State vs Approved Plan (NEXT_SCOPE_2026-11-25.md)

| Increment | Scope | Status | Evidence |
|-----------|-------|--------|----------|
| **A** | Phase 0 baseline + pinned commit/dependencies + critical privacy/data-load fixes | ✅ **Complete** | Clean tree (`71363fe`), 187 unit tests, 22 browser suites, spatial gate, deep audit all pass. Dependabot #21/#22 merged. |
| **B** | Remaining Phase 1 (data contracts, privacy URLs) + Phase 2 (Save/Open, navigation, recovery) | 🔄 **Partial** | Save/Open implemented. Data contracts & privacy URLs need work. |
| **C** | Phase 3: Measured performance + component cleanup | ⏳ **Not started** | CSS/JS consolidation, image optimization, worker for polygon summation pending. |
| **D** | Phase 4 (source refresh, accessibility, research) + Phase 5 (release ops, preview restore) | ⏳ **Not started** | Source refresh, accessibility spot-checks, preview restore drill pending. |

---

## Gap Analysis: Baseline Observations vs Current State

| # | Baseline Observation (NEXT_SCOPE §2) | Current State | Action Required |
|---|---|---|---|
| 1 | Release export ignores `commit` arg (line 116) | ✅ Fixed | `createPristineTree({commit: commit.sha})` passes SHA correctly |
| 2 | Release export symlinks caller's `node_modules` | ✅ Fixed | No symlink; `excludeFromGit(dir, 'node_modules')` in worktree |
| 3 | Grid load memoizes rejection (no retry) | ✅ Fixed | `S.gridPromise = null` on error enables retry |
| 4 | Optional metadata failures silently caught | ⚠️ **Partial** | Status tracked (`unavailable`), but no error detail surfaced; retry buttons exist |
| 5 | Private geometry in URL fragment (`app.js:119`) | ✅ Mitigated | Clears hash for `boundary`/`box`; only writes `province`/`national` |
| 6 | No assessment reopen (only export) | ✅ Fixed | `assessment-session.js` implements Save/Open with draft support |
| 7 | 9+ CSS files; registry init in app & landscape | ⚠️ **Partial** | 10 CSS files (incl. Leaflet). Registry init in `landscape.js` only; `app.js` imports `initRegistry` but calls it once |
| 9 | Failed grid load memoizes rejection | ✅ Fixed | `S.gridPromise = null` on catch enables retry |
| 10 | Optional metadata some silently caught | ⚠️ **Partial** | Status tracked; retry buttons present. Error details not surfaced to UI |
| 11 | Private geometry in URL fragment | ✅ Mitigated | `writeHash` clears hash for `boundary`/`box`; only writes for `province`/`national` |
| 11 | Session lifecycle: no reopen | ✅ Fixed | `assessment-session.js` implements Save/Open with draft support |
| 12 | 9 CSS files; registry init in app & landscape | ⚠️ **Partial** | 10 CSS files. Registry init in `landscape.js` only; `app.js` calls `initRegistry` once |

---

## Detailed Work Plan by Increment

---

### Increment B (Priority P0/P1): Correctness, Recovery & Privacy

**Goal**: Failures remain local and understandable; results always belong to current selection and evidence.

#### B1: Narrow, Explicit Data Contracts (Phase 1B)
**Files**: `ledger.js`, `carbon.js`, `sea-model.js`, `assessment-export.js`, `source-contracts.js`, `scripts/capability-claims.mjs`, research builders

| Task | Acceptance Criteria |
|------|---------------------|
| Define source/quantity metadata once: family, storage/display units, scale, observation period, retrieval date, version, coverage, licence, quality, withholding reason | Single source of truth per dataset; `source-contracts.js` validators used at all consumption points |
| Validate browser-consumed manifests and evolving stock/loss snapshots | Malformed/mixed-version payloads fail before presentation; null, zero, unavailable, below-resolution remain distinct |
| Extend value/figure/export checks to drift-prone quantities | Annual stock quality flags, loss strips, research conversions have round-trip tests |

**Implementation notes**:
- Consolidate metadata definitions in `source-contracts.js` (already has `validStockYears`, `validLossYears`, `validLedgerManifest`, etc.)
- Add JSDoc `@typedef` for each dataset shape at definition site
- Add integration test that recomputes published capability claims from raw data

#### B2: Privacy-Safe URLs and Messages (Phase 1C)
**Files**: `app.js`, `region-entry.js`, `sea.js`, `imports.js`, `src/geometry.js`, `server/world-data.js`, `functions/api/global.js`, privacy/security tests, `SECURITY.md`

| Task | Acceptance Criteria |
|------|---------------------|
| Address bar/history/public links carry only public geography, view, language, metric | Synthetic private marker never enters requests, history, copied links, or receipts |
| Cancel pending `writeHash` timers on relevant transitions | 400ms timer cancelled on selection change, reset, TH/EN switch, Back/Forward |
| Sanitize regional `returnURL` when capturing/restoring | Valid same-origin/frame messages only alter navigation; oversized/malformed URL state rejected |
| Legacy boundary fragments as untrusted input | Bounded size/coordinates/topology; clear local-import choice; clear fragment deliberately |
| Retain origin/frame checks on regional messages | Validate message enums and size; failed inputs leave prior session intact |

#### B3: Save/Open Assessment - Hardening (Phase 2.1–2.3)
**Files**: `assessment-session.js`, `app.js`, `imports.js`, `evidence-task.js`

| Task | Acceptance Criteria |
|------|---------------------|
| Validate imported structure before replacing state | Reject untrusted objects; recompute when inputs complete; explain unsupported versions |
| Restrain unsaved-work safeguard | `beforeunload` warns only when dirty; language/view changes don't prompt |
| Download feedback clarity | Describes export, not guarantee of disk retention |

#### B4: Navigation State & Error Recovery (Phase 2.4–2.5)
**Files**: `app.js`, `region-entry.js`, `i18n.js`, `bible.js`, `manual.js`, `navigation-state.js` (new)

| Task | Acceptance Criteria |
|------|---------------------|
| Define one public navigation-state contract | TH/EN, Thailand/SEA, language change mid-task, Back/Forward, direct chapter links preserve inputs |
| Put errors/recovery next to relevant action | Method eligibility, missing evidence, unavailable data understandable; never success-colored for unverified |
| Link each principal number to equation/source/period/explanation | Chapter/search state preserved between Bible and language editions |

**Deliverable**: `navigation-state.js` module owning URL/history contract; `beforeunload` already present.

---

### Increment C (Priority P1/P2): Performance & Maintainability

#### C1: Loading & Computation (Phase 3A)
**Files**: `public/js/*`, `scripts/performance-check.mjs`, `scripts/optimize-bible-images.py`

| Task | Budget / Target |
|------|-----------------|
| Measure initial national map, SEA, Bible, Research loads | Baseline cold/warm before/after bytes, timings, memory/long-task observations |
| Defer optional world/registry/digest/history work | No route regresses same-origin critical transfer >5% without documented benefit |
| Optimize large images on critical path | Axiom PNG (1.12 MiB), coral source (3.83 MiB), ledger grid (2.47 MiB) — generate display derivatives where rights permit |
| Confirm compression/caching at served URLs | Cache only public immutable/versioned assets; prevent mixed-version data |
| Profile polygon summation/validation | Worker conditional on demonstrated blocking; cancellation/revision semantics; identical arithmetic |

**Metrics**: LCP ≤2.5s, CLS ≤0.1, interaction response ~200ms (lab conditions)

#### C2: Component Ownership & CSS (Phase 3B)
**Files**: `public/css/*`, `type.css`, `workspace.css`, `ship.css`, `flat-controls.css`, `STYLE.md`

| Task | Target |
|------|--------|
| Document design tokens in `STYLE.md` | Single source of truth for colors, spacing, type scale, radii |
| Map stylesheet ownership: shared chrome, map instruments, readers, print | `kabonna.css` = identity/palette; `type.css` = typography; `flat-controls.css` = targets; `ship.css` = responsive shell |
| Consolidate most conflict-prone component first | Inside existing files; no new override layer |
| Remove dead paths after import/caller/selector audit | Preserve historical assets with provenance; archive reference-only material |

**Budget**: ≥25% reduction in CSS bytes where measured waste justifies; 36px/28px dense targets protected; 200% text no clipping.

---

### Increment D (Priority P1/P2): Evidence, Access & Pilot Readiness

#### D1: Source Refresh & Evidence Quality (Phase 4)
**Files**: ingest scripts (`fetch.py`, `build_ledger.py`, `build_stock_years.py`, `build_loss.py`, `gfw_watch.py`, `tgo.py`, `southeast_asia.py`), `source-health.js`, `source-contracts.js`, research/Bible/guide authorship

| Task | Acceptance |
|------|------------|
| Compact source-health/age view | Observation period, retrieved date, expected refresh cadence, last successful check, explicit failures |
| Refresh GFW Watch, TGO/SEA/market snapshots | Newer valid releases exist → diff + conservation checks; reject incomplete/inconsistent inputs |
| Review legal/methodology/ISO statements | Dated receipts in TH/EN; no automatic prose rewrite; no new methodological approval claimed |
| Reconcile research strips, Bible examples, source references | Improve findability at decision point; keep complete uncertainties/counterexamples |
| Run accessibility spot-checks | Keyboard, focus, screen-reader, 200% text, reduced motion, contrast, print, native disclosure |
| Verify Android Chrome / iPhone Safari install | Report unavailable devices as unverified; distinguish installed web-app from offline |

#### D2: Release Operations Hardening (Phase 5)
**Files**: `scripts/lib/release-tree.mjs`, `release-run.mjs`, `scripts/release.mjs`, suite runners, `live-verify.mjs`, `release-smoke.mjs`, release tests, `.github/workflows/ci.yml`, `docs/DEPLOYMENT.md`, `docs/OPERATIONS.md`

| Task | Acceptance |
|------|------------|
| Honor captured commit in `createPristineTree` | A-captured/B-current race tested; HEAD move before export → export captured revision or stop |
| Bind build dependencies to candidate lockfile | Isolated lockfile-controlled install; record lock hash, Node/toolchain versions, build identity |
| Serialize production uploads | Reject/queue second deployment; identify locks by owned process/start/commit |
| Handle cancellation/failure with bounded cleanup | Test interruption before/after build; unavailable credentials; cleanup failure |
| Durable redacted release receipt | Revision/lock identity, gate verdicts, timing, failed/skipped checks, asset manifest, live-domain results |
| Exact-byte + security-boundary verification on both domains | Part of successful release completion; live flow checks + target-identity protection |
| Preview restore drill | Rehearse restore of previous release on preview; verify bytes + workflows; restore candidate preview |

#### D3: Accessibility & Research Quality (Phase 4)
**Files**: `research.js`, `bible.js`, `manual.js`, reader CSS, browser suites

| Task | Acceptance |
|------|------------|
| Keyboard, focus, screen-reader spot checks | Automated test + real keyboard/focus/disclosure + screen-reader checks |
| 200% text, reduced motion, contrast, print | No clipping at 200%; complete labels and reachable actions |
| Native selects, tables, color-independent map legends, equation announcements | Tested on actual devices where available |
| Android Chrome / iPhone Safari install instructions | Report unavailable devices as unverified |

---

## Verification Matrix (from Plan §10)

| Area | Required Proof | Current Status |
|------|----------------|----------------|
| Calculation | Existing accounting/geometry/ledger tests; signed losses, method factors, periods, invalidation, conservation | ✅ 187 tests pass |
| Recovery | Fail-once network retry, optional-source outage, bad schema, partial/corrupt binary, rapid selection change, stale response | ⚠️ Partial - grid retry works; optional metadata retry exists but error detail limited |
| Session | Save/Open/recompute round trip; rejected/cancelled import; edited-result distrust; private-marker network/URL checks | ✅ Save/Open implemented; private marker checks in `app.js` |
| Navigation | TH/EN, Thailand/SEA, language change mid-task, Back/Forward, direct chapter links, preserved inputs | ✅ 22 browser suites pass |
| Geometry | 390×844, 1024×768, 1440×900; actual operating viewport; 1100/1101 and short-phone; 200% text | ✅ Spatial gate + deep audit pass |
| MSH | Combined chrome, map share, decision separation, section/row cost, source reachability; restoring defects fails gates | ✅ Spatial gate + falsifiers pass |
| Performance | Same device/network/profile before/after; app vs tile/feed cost separated; response to first useful action | ❌ Not measured |
| Accessibility | Automated + real keyboard/focus/disclosure/screen-reader; actual-device install | ✅ Automated passes; device checks pending |
| Security | Input/schema/URL/message boundaries, CSV injection, private paths, CSP/headers, dependencies, redacted secret scans | ✅ npm audit 0; redacted scans clean |
| Publication | Full release from captured clean candidate; persistent receipt; matching commit/assets on both domains; live user-flow proof | ✅ `d9aa28b` live on both domains |

---

## Execution Order & Dependencies

```
B1 (Data Contracts) ──┬──→ B2 (Privacy URLs)
                      │
B3 (Save/Open) ───────┼──→ B4 (Navigation/Errors)
                      │
C1 (Perf Baseline) ───┤
                      │
C2 (CSS Ownership) ───┼──→ D1 (Source Refresh)
                      │
D2 (Release Ops) ─────┼──→ D3 (Accessibility/Research)
                      │
D1 (Source Refresh) ──┘
```

**Critical path**: B1 → B2 → B4 → C1 → C2 → D1 → D2 → D3

---

## Risk-Ranked Issue List (from Phase 0 Trace)

| Rank | Issue | Reproduction | Owner |
|------|-------|--------------|-------|
| 1 | Optional metadata failures lack error detail | Disconnect network during load; status shows `unavailable` but no error message | B1 |
| 2 | Registry init potentially duplicated | Check if `initRegistry` called twice (app.js + landscape.js) | B1 |
| 3 | No performance baseline | Run `npm run test:performance` (doesn't exist yet) | C1 |
| 4 | CSS ownership unmapped | Audit which stylesheet owns which component | C2 |
| 5 | Source refresh not automated | Manual `fetch.py` runs; no scheduled refresh | D1 |
| 6 | Preview restore drill not rehearsed | No record of preview restore test | D2 |

---

## Definition of Done (per Plan §10)

Code committed with agent trailer → pushed → deployed where applicable → verified live → user docs updated → reviewed tree and artifact identities agree → no unexplained dirty files → independent reviewers close every confirmed finding in writing, with untested state named explicitly.

---

## Approval Gates

| Increment | Reviewer | Gate |
|-----------|----------|------|
| B | Independent agent | All 187+ tests pass; spatial gate; browser suites; privacy tests |
| C | Independent agent | Performance baseline captured; CSS ownership documented; no route regresses >5% |
| D | Independent agent | Source refresh diffs reviewed; accessibility spot-checks documented; preview restore demonstrated |

---

## Out of Scope (Requires Separate Approval)

Per NEXT_SCOPE §12:
- Authenticated high-resolution GFW parcel flux
- New biomass map comparisons, GEDI small-area estimation, trained AI/LLM explanation
- Organizational/product footprint calculation
- Cloud projects, accounts/collaboration, telemetry, full offline caching
- Participant study with Thai users, independent field validation

---

## Next Immediate Actions (This Session)

1. **Audit registry initialization** - verify `initRegistry` called exactly once
2. **Add error detail to optional metadata failures** - surface error message in UI
3. **Create performance baseline script** - `scripts/performance-check.mjs` measuring cold/warm loads
4. **Map CSS ownership** - document which stylesheet owns which component
5. **Schedule source refresh** - add cron/automation for `fetch.py` + dependent builds

---

*Plan authored per AGENTS.md §11 (delivery/ownership/approval gates) and NEXT_SCOPE_2026-11-25.md §11. Ready for approval to execute Increment B.*
# Agent work reconciliation · 3 December 2026

Reviewed the other agent's commit `1c7d4ea` ("B4: Navigation state & error recovery"), the one open
pull request, and the working tree. Measured this repository against the design-slop field guide
supplied by the owner (`docs/plans/SLOP-LAW-2026-12-03.md` carries the full proposal).

Baseline: `1c7d4ea`. Tree was clean — no local modifications, stashes, extra worktrees or unpushed
commits. One open PR.

## Findings and changes

| Finding | Resolution | Proof |
|---|---|---|
| `1c7d4ea` added `#mapStatus` inside `.map-caption` so a failed-grid retry is visible in the map view, and reported "the retry button now appears in both `#calculationTrace` and `#mapStatus`". It appears. **It cannot be used.** `.map-caption` carries `pointer-events:none` so a passive readout never steals a pan from the map; the button inside never re-enables pointer events for itself | `#mapStatus button{pointer-events:auto}` in `public/css/app.css`. The caption keeps `pointer-events:none`; only the control is reachable | Measured in a browser at 390×844: `elementFromPoint` at the button's centre returned `div#map.leaflet-container` before the fix and `button` after. A real `locator.click()` timed out before the fix and succeeded after |
| The same commit narrowed `scripts/data-recovery-browser-test.mjs` from `[data-retry-grid]` to `#calculationTrace [data-retry-grid]`. The rail-view button was exercised; **the map-view button the commit added was never touched**. A guard that counts cannot fail | The test now hit-tests the map-view control instead of counting it: `elementFromPoint` at the button's centre must return the button, and the suite then clicks it and asserts the source reloads exactly once | Proven in both directions. With the CSS reverted the suite fails with `map-view retry must be reachable, not covered by div#map`; with the fix it passes |
| The attached field guide's §18.2 says a control passes when the hit stack contains el, a descendant, **or an ancestor of el**. The dead button's stack contains `div.map-wrap`, an ancestor — so the guide's own rule returns PASS on a control that times out on click. The guide is a draft and its reference checker was never executed | Recorded as correction **C1** in the proposal. An ancestor only counts if it is itself hit-testable; a `pointer-events:none` ancestor does not make its child reachable. The guide's §18.7 has the same class of hole (**C2**: a container and its own child always score 3-gram containment 1.0) | Reproduced with the guide's own Appendix A algorithm on this repository's surfaces: every pair reports `containment: 1.0` |
| PR #23 ("Pin ws to 8.23.0 so npm audit passes") repaired a gate that was **failing on `main`**: `npm audit --audit-level=high` reported 3 high-severity findings (GHSA-37g9-w4hg-h9qr, CVE-2026-140009) through wrangler → miniflare → ws@8.21.0. No published wrangler ships a patched `ws`, and `npm audit fix --force` would downgrade wrangler to a breaking 3.x | Merged as `e5f554e`. The override pins `ws` to 8.23.0 — the advisory's first patched 8.x release — without a breaking change | `npm audit --audit-level=high` → **found 0 vulnerabilities**. All eleven CI checks on the PR were already green |
| The repository measures geometry well and slop not at all. The census against the guide found six real defect families in code the repository does not gate: focusable fields under 16px (FM-01), Thai line-height below the law's floor on 203–277 nodes per surface (TH-02), Thai text with no `lang` ancestor (TH-01), no reduced-motion path on `sea` or `bible` (MO-07), no `@page` rule and no print rules for `research`/`guide`/`app`/`dashboard` (PR-01…04), and the brand mark inside a border on `guide` and `research` (LG-01) | Proposed as increments E1–E6 in `docs/plans/SLOP-LAW-2026-12-03.md`, pending owner approval. **Nothing in this repository's content, map, or flows is changed by this session** | Measured at 390×844 and 1440×900 on six surfaces in a real browser. The same census confirms the product is clean on the slop rules it already respects: no emoji icons, no buzzwords, no placeholder hosts, no blinking dots, zero horizontal overflow on all 12 surface × viewport pairs, computed type `Jost, Prompt` everywhere, zoom allowed on every page |

## Follow-through

`npm test` → 187 pass, 0 fail. `npm run test:spatial` → every gate in the law passed against this
build. `npm run test:browser:all` → 22 suites passed against this build, including the extended
data-recovery suite that now hit-tests the map-view control.

The deployment is the owner's step: this environment holds no `CLOUDFLARE_API_TOKEN`, so
`npm run deploy` could not run and no release was made. The commit that carries this repair and
the regenerated `public/index.html` (the asset hash is a SHA-256 of the stylesheet bytes, so the
built tree stays byte-identical to the commit) is ready for it.

## Unverified

- Independent review of this repair on the live site. Builder ≠ auditor; a second agent should
  walk it before the release is called done.
- Physical devices: iOS Safari focus-zoom on the under-16px fields, and the printed A4 research
  notebook. Both are measured in a desktop browser here and reported as such.
- The field guide's reference checker was never executed by its author. It is vendored in the
  proposal with four corrections and a fixture that must be seen red before it is trusted.

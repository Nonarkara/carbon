# Readability: phone fields, Thai, motion and paper · 4–5 December 2026

Increment E3 of `docs/plans/SLOP-LAW-2026-12-03.md`, approved by the owner. Each finding was measured again before it was repaired.

| Plan | Measured | Repair |
|---|---|---|
| FM-01 | Every text field and selector on a phone was 12–14px, which makes iOS zoom the page on focus | 16px on phones and touch screens. **Exception:** the regional page at 350px and below stays at 12px, because the longest country name does not fit at 16px |
| TH-02 | About 25 distinct rules under the floor, not the 60–277 nodes a page the plan counted | Raised in each owning rule to 1.5, or 1.3 for headings and text from 20px |
| TH-01 | Thai on English pages carried no language mark: registry developers, research text, skip links, the ไทย button | `public/js/thai-lang.js` marks Thai runs in the build and in the registry panel |
| MO-07 | The regional map's zoom had no reduced-motion path. The Bible has no motion | One rule in `sea.css` |
| PR-01…04 | The site menu printed, headings were stranded, pages had no numbers, and the workbench printed a black map without its figures | `public/css/print.css`, loaded for paper only. No paper size is forced, so A4, A5 and Letter all work |
| LG-01 | The research lockup sat in a filled panel with a yellow bar | Panel and bar removed. The guide's mark sits under a heading rule, not in a box, and was left alone |
| SP-21 | Already repaired in `fb574a9` | — |

Guard: `scripts/readability-browser-test.mjs`, in `npm run test:browser:all`. It reported 388 problems on `d4e1ac1` (some of them only baht signs, since excluded).

**Not checked:** a real iPhone (this Mac has no full Xcode), a real printer, a screen reader. E1, E2, E4, E5 and E6 of the plan were not started: the vendored Non-Slop scanner already covers much of E1 and E2.

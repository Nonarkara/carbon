# Readability: phone fields, Thai, motion and paper · 4–5 December 2026

Increment E3 of `docs/plans/SLOP-LAW-2026-12-03.md`, approved by the owner. Each finding was measured again before it was repaired.

| Plan | Measured | Repair |
|---|---|---|
| FM-01 | Every text field and selector on a phone was 12–14px, which makes iOS zoom the page on focus | 16px on phones and touch screens. **Exception:** the regional page below 375px stays at 12px, because the longest country name does not fit at 16px |
| TH-02 | About 25 distinct rules under the floor, not the 60–277 nodes a page the plan counted | Raised in each owning rule to 1.5, or 1.3 for headings and text from 20px |
| TH-01 | Thai on English pages carried no language mark: registry developers, research text, skip links, the ไทย button | `public/js/thai-lang.js` marks Thai runs in the build and in the registry panel |
| MO-07 | The regional map's zoom had no reduced-motion path. The Bible has no motion | One rule in `sea.css` |
| PR-01…04 | The site menu printed, headings were stranded, pages had no numbers, and the workbench printed a black map without its figures | `public/css/print.css`, loaded for paper only. No paper size is forced, so A4, A5 and Letter all work |
| LG-01 | The research lockup sat in a filled panel with a yellow bar | Panel and bar removed. The guide's mark sits under a heading rule, not in a box, and was left alone |
| SP-21 | Already repaired in `fb574a9` | — |

Guard: `scripts/readability-browser-test.mjs`, in `npm run test:browser:all`. It reported 388 problems on `d4e1ac1` (some of them only baht signs, since excluded).

**Not checked:** a real iPhone (this Mac has no full Xcode), a real printer, a screen reader. E1, E2, E4, E5 and E6 of the plan were not started: the vendored Non-Slop scanner already covers much of E1 and E2.

## Independent walk of `6c0454a`

A second agent walked the live site in Chromium and WebKit and printed every page. Verdict: REVISE. Phone drawing, Cancel and the retry button passed, which closes the open re-check in `PHONE-DRAWING.md`.

| Found | Repair |
|---|---|
| The 77-province list printed with no provinces: its rows are buttons, and `print.css` hid every button | Rows that carry data print |
| The Calculate form was wider than Android phones up to 360px, because a 16px date field will not shrink | Paired fields stack when they cannot both have 150px |
| กรุงเทพมหานคร was cut off in the 390px header | The narrow-phone header spacing now applies up to 430px; every Thai name fits from 360px. The longest names are still cut at 320px |
| The regional page printed neither the map nor the chosen country | Both print |
| The regional table's headings printed pale grey | Black |
| An open layer menu printed over the map | Hidden on paper |

Kept on purpose: reference sections the reader left closed print as headings (opened, the guide is 17 pages instead of 6). Left for a real iPhone: the regional selectors may lose a letter in Safari at 320px.

GitHub's checks then failed on `6c0454a` and `45be39b`: Linux draws Thai slightly wider than macOS, and two regional labels were cut at 360px. The 12px exception was widened from 350px to 374px, which adds no iPhone.

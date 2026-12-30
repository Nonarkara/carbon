# Working from the Studio's Data drive: what was checked, what changed

29 December 2026. Work was done in `/Volumes/Data/Projects/carbon` on branch
`studio/2026-12-29-release`, from `9de0b27`. The live site before it was `d0cabcc`.

Two agents that did not write the changes audited the starting point: one the maths and papers,
one the rendered pages. The second returned REVISE with 13 findings.

## System

| Fault | Evidence | Change |
|---|---|---|
| The EU CBAM price stuck on Q2 | Live `/api/global` served the stored 75.28; the Commission publishes 82.32 for Q3 2026 | The parser accepts a decimal comma as well as a point |
| A changed upstream page looked like an outage | Both gave the same fallback | A feed now says `upstream unavailable` or `upstream format changed`; the release smoke fails on the second |
| The fallback snapshot was old | Hand-kept | `scripts/ingest/world_snapshot.mjs` rewrites it only when every feed was fetched |
| A release built on the system SSD | `mkdtemp(tmpdir())` | The pristine tree is made beside the repository, on the Data drive |

## Maths and papers

The calculation code and the ledger had no error, and neither was changed. The errors were in prose:

- WMO's 2024 figure is 1.55 °C ± 0.13.
- Thailand's NDC 3.0: net zero by 2050 and 152 MtCO₂e by 2035, replacing the 2065 pledge.
- Vietnam's pilot market runs through 2028, with full operation in 2029.
- The Global Carbon Budget is the 2026 edition: 38.2 GtCO₂ from fossil sources.
- The El Niño passage uses NOAA's advisory of 10 December 2026 and names the relative index.
- Credits are no longer called durable removals. Low T-VER issuance is explained by timing: 200 of
  the 257 projects were registered in 2024–2026.
- The troposphere diagram reads 0–16 km and the stratosphere 16–50 km.

Forest alerts were rebuilt from release `v20261228` (28 November to 27 December 2026).

## Rank: one answer wins on every screen

The suite had switched `/sea` to its evidence view before measuring at 1100px and below. The map a
phone or tablet opens on was therefore never judged, and it had no answer on it. The suite now
judges the map as it opens and the evidence after it. It also covers the calculator with a result,
the calculator with empty fields, and the phone World view.

| Screen | Before | After |
|---|---|---|
| Regional map, ≤1100px | No figure for the metric on the map | Place, metric and figure under the map, 30px |
| Calculator strip | Net change was third of four equals | Net change first, 30px; area and stock support it |
| Calculate | Result appeared below the fold | Focus and scroll go to the result |
| Calculate with gaps | One error code | Every empty field named and marked; focus on the first |
| Phone World view | Thailand's strip led | CO₂ concentration leads |
| Regional comparison | Fixed column and row order | The metric on the map leads and sorts; missing values last |
| Bible on a phone | Index before the chapter | Chapter first; index opens from Contents or search |
| Research | Contents several screens down | One link under the introduction |

A failed regional load now speaks the reader's language, offers a retry and hides the exports.

## Settled decision changed

`STYLE.md` allows 30px for one answer on a map screen. The calculator's result card was also 30px,
which made two. The card is now 20px because the strip above it carries the same figure as the answer. On a phone
the strip scrolls away with the form, so the card keeps 30px there.

## Kept on purpose

The About page's blue portrait band, the partner marks, the forest and signed-net palettes, and the
country names and source names as their publishers print them.

## Second look, 30 December

The full suites on the first commit failed five gates, all from this pass: the new regional answer
line pushed the map under its 60% floor on a short phone and spilled at 200% text; the folded Bible
index hid a link a suite clicks; a Thai title had a 1.4 line height. The reviewer who had returned
REVISE with 13 findings then re-read the build: REVISE, small.

Fixed: a short phone shows the regional answer on one row, without the source line (the legend names
the period, Evidence names the source); it wraps at large text. Searching the Bible on a phone opens
results only, so the box stays under the finger. A refused calculator value is marked and focused like
an empty one. A message sits above the real height of the wrapped navigation. The failed regional page
speaks one language. The bible suite now opens the index through Contents, as a phone reader does.

Left for later: while Forest Watch is open the national figure is still louder than the alert area; the
Thai word "มาบวก" can split across two lines.

Not verified: real phones and keyboards, Safari, Firefox, screen readers, browser zoom, print and a
fluent Thai reading. Marked and Wrangler were updated; Playwright is held at 1.66.0 because 1.66.1
needs a new browser download.
The first release attempt stopped before uploading: the answer label had a 1.4 Thai line height
(now 1.5), and removing the temporary release copy outran its 30-second limit on the spinning Data
drive (then 30 minutes). A release on this drive spends many minutes on that clean-up.

## Released

`ce70991` is live on both domains (built 30 December, 03:52 UTC). Unit, browser (25 suites),
spatial, deep (582 pages) and live checks passed, and `npm run test:release` passed afterwards. The
receipt is marked failed for one reason: the clean-up ran past 30 minutes and was stopped, after the
upload and live checks. The time limit is now removed, and the leftover copy was deleted by hand.


## Forest Watch and the Thai split, 30 December

The two items left above are fixed. While the Forest Watch alert area is on screen it is the one
answer (30px) and the national figure steps down; the rank follows what is visible, so no route in or
out needs its own rule. "ไม่นำมาบวกกัน" no longer splits. The rank suite covers opening the panel,
picking a province, returning from the map and closing it (234 page states), and fails if the figure
is shrunk. A separate reviewer passed it; one minor note stands: a sliver of the figure behind the
phone navigation still counts as on screen.

# Phone drawing and recovery · 4 December 2026

Walked by Claude, which built neither `1c7d4ea` (the map-view retry) nor `fb574a9` (its repair). Live site `ec1b98b`, touch emulation, WebKit (iPhone 13) and Chromium (Pixel 7), Thai and English, with the area data held unavailable.

**The retry button works.** In three of four runs a persistent outage showed it in the map view, one tap caused one download, the figure appeared and the error cleared. The fourth run never got that far, which is how the faults below were found.

| Found | Repair |
|---|---|
| Drawing and measuring could be active together. In English the measure button is wider, so the second corner of a box landed on it, opened measuring, and the box was never finished | The measure control is hidden while drawing, and starting to draw ends a measurement |
| Drawing ends as the finger lifts, so the browser's follow-up click landed on the measure button as it reappeared | Clicks on the map are ignored for 0.4 s after a box is drawn, the guard provinces already had |
| The drawing prompt covered the zoom buttons | It stops short of them |
| The place selector was blank for a drawn area | It reads "Selected area" / "พื้นที่ที่เลือก" |
| The measuring panel had a 6px radius and a drop shadow | Removed |

Guard: `scripts/data-recovery-browser-test.mjs` now draws a box by touch at 390px in both languages with its second corner on the measure button, then taps the retry. The earlier guard ran only at 1440px. Each of the first four repairs was reverted in turn and the test failed each time.

Release note: `ec1b98b` is recorded as a failed release because its last check hit a connection timeout. All 208 served files were then compared with its receipt on both domains and matched, and the security smoke passed on both.

## Independent walk of `d47cc54`

A second agent walked the live site by touch at 390, 412 and 320 px and returned REVISE. Drawing, the Tools entry, drawing while measuring and recovery from an outage all worked. Three faults reproduced, all repaired:

| Found | Repair |
|---|---|
| The map legend swallowed corner taps (6 of 6) | A corner tapped on the legend goes through to the map |
| At 320×568 the map ran under the fixed bottom menu. The English retry button was fully covered, so tapping it changed screens | The whole map is brought above the menu when drawing starts and when an error appears |
| The prompt said "Esc cancels" on phones, and nothing else on screen cancelled | A Cancel button in the prompt. Esc still works |

The phone test now covers 390×664 and 320×568, puts one corner on the legend and the other on the measure button, and checks Cancel, the prompt's position and that the retry button is uncovered. Reverting each repair made it fail.

The same day, a dropping internet connection failed a different browser suite on each release attempt, because page loads waited on map tiles from other servers. The local suites now answer those images themselves (`scripts/lib/local-tiles.mjs`), and the live byte check retries dropped connections but never a wrong answer.

# Forest atlas · 31 December 2026

The owner found the released pass "too much the same", was shown three looks on the real pages and
chose Forest atlas.

Changed: palette by role across pages, diagrams and map drawing; a pale sage basemap in both
workspaces; deeper stock ramp (generator, overlay palette and legend together; values unchanged);
card-shaped figures with one filled answer card; larger answer; 14px/8px corners. Tokens are in
`STYLE.md` and `kabonna.css`.

Tests updated because they described the old look: map button radius, world rail ground, selection
outline colour.

Checks: 194 unit tests, 25 browser suites and every spatial gate passed. A separate reviewer blocked
the first build (white news links on pale ground, a heading printing over content), then confirmed
those and the other findings fixed; the last one (a curled divider in the guide) was fixed after.

Kept as before: province legend swatches are solid while map fills are 75% opaque; the zoom signs
are 22px. Not verified: real phones, Safari, Firefox, screen readers, true browser zoom, paper print,
200% text by the reviewer, satellite and atmosphere layers, a fluent Thai reading.

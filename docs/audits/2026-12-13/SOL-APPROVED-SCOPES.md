# Carbona delivery audit · 13 December 2026

Approved scope is in the [Sol plan](https://github.com/Nonarkara/carbon/blob/d613bad/docs/plans/SOL_NEXT_SCOPES_2026-12-13.md). The production baseline was `324701d` on both domains.

## Workbench and guide

The intended reader is a provincial or forestry officer. The shared map stays the visual entry in the existing modular dashboard. The two totals lead the comparison rail, then come the observation period and source, then the actions. Copy and print travel together in the action row. Forest Watch keeps coverage beside the date range already above the figure.

| Found | Changed | Proof |
|---|---|---|
| If a phone reader opened the guide contents while the module was blocked, the module closed it on arrival. The walkthrough also used the opener’s width to decide whether to toggle the popup's contents. | Preserve early native disclosure on phone. Follow the real popup disclosure and assert the fragment the user reached. | Production baseline reproduced `true → false` with the module delayed. Five consecutive local cold walkthroughs passed after the repair. |
| A province pair existed in memory. Print recorded the figures, but the workbench URL did not identify the pair. | Share two public province codes, their order, language and GFW version from a clean base URL. Restore the comparison from that public route. Show a version difference beside the current source and provide a selectable link when clipboard permission is unavailable. | The regression walks swap, language change, refresh, Back/Forward and a regional round trip. A separate browser context recomputes the same values from the public ledger. An invalid, duplicate, retired or national code prompts for a valid pair. |
| The latest covered day and latest detected alert were both available, but a field reader had to work out how recent the coverage was. | Show age on the Thai calendar within the existing coverage line and refresh the staged snapshot. | Fixed-clock tests cover the earlier 19-day case, the midnight boundary in Bangkok, same-day readings, invalid and future dates. The TH/EN browser also reads the date after opening Forest Watch and checks the JSON export. |

The independent reviewer identified and the builder addressed a national code accepted as a province, no visible clipboard confirmation, an isolated print button at phone width, 32px touch controls and locale-formatted date parsing. Forest Watch also recalculates its coverage age each time the reader opens it. The release receipt records the deployed revision and byte checks. Human first-use sessions and physical devices remain open.

## Forest Watch refresh record

The [dataset catalogue](https://data-api.globalforestwatch.org/dataset/gadm__integrated_alerts__adm1_daily_alerts) listed `v20261211` and `v20261212` at the time of the check. The earlier snapshot covered 26 October–24 November. The candidate covers 12 November–11 December, with 12 December excluded. Its most recent recorded alert was 7 December. The candidate was retrieved at 01:41 ICT on 13 December, recorded in UTC in the file. These are three different dates. [Publisher metadata](https://data-api.globalforestwatch.org/dataset/gfw_integrated_alerts)

The ingest read 493 grouped source rows. All 77 province identities and the independent national query reconcile by confidence in both area and pixel counts. The nominal, high and highest areas are **124.82**, **795.42**, and **3.54 ha** respectively. Totals cover this query and detection window. They do not estimate actual forest loss, flux or a trend between the two windows. The JSON records the mask, licence, exact queries and both raw SHA-256 hashes. [Snapshot](../../../public/data/gfw/watch.json)

To stage a refresh, select a listed version and pass its date to the existing ingest. Example from the repository root:

```sh
carbon_watch_review=$(mktemp -d)
python3 scripts/ingest/gfw_watch.py --date YYYY-MM-DD --output "$carbon_watch_review/watch.json"
```

A date at or before the published interval returns a no-update verdict and creates no candidate. The tool prints the window and confidence totals before promotion. Inspect the exact hashes and country differences, promote the reviewed file to `public/data/gfw/watch.json`, update the dated examples in both notebooks and run the release gates. A mocked upstream timeout and a mocked national mismatch each stopped before publication and left the public snapshot SHA-256 intact. The Bible builds its source card from the selected JSON.

## Bible measurement

I measured the deployed `324701d` direct Thai forest-flux chapter in Chromium 159 at 390×844. The lab profile used 100 ms of emulated network latency, 200,000 B/s download, 100,000 B/s upload and 4× CPU slowdown. Five new contexts each had a cold load followed by a warm reload. I waited for the actual chapter title and reader readiness. Search measured from entering `เครดิตคาร์บอน` to the first matching expected chapter, and the English switch waited for the English title. The median looks like this:

| Metric | Cold | Warm |
|---|---:|---:|
| Chapter usable | 2,793 ms | 525 ms |
| First correct Thai search result | 561 ms | 289 ms |
| English chapter title | 709 ms | 458 ms |
| Encoded first-party response bodies, including cache entries | 323,075 B | 323,075 B |
| First-party browser transfers including headers | 329,075 B | 1,995 B |

The cold load reported 20 first-party resources including the document. The bilingual Bible JSON accounted for 185,140 encoded bytes. The sizing prototype kept both language bodies for full-text search. Gzip at Node's default level put the independently compressed chapter and its navigation/source data at about **9 KB**, and the separate bilingual index at **128 KB**. Using the observed 138 KB for all other resources, loading both upfront predicts about **276 KB**, about **15%** below the measured baseline. Deferring the full-text index until the first search predicts about **147 KB** for a direct chapter, about **54%** below baseline. These are sizing estimates. They exclude integration effects and do not establish the effect of the extra index request on the first search. A follow-up needs to measure that trade-off before committing to a split corpus. This spike made no Bible loading architecture change.

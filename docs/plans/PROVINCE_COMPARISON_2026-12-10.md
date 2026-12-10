# Carbona’s next release for provincial analysts

Proposed for Dr Non’s approval on 10 December 2026. GPT‑6.2 Astra reviewed the product paths and field-data constraints. The planning baseline is Git revision `7d83df3`, also returned by remote HEAD. The latest local release receipt identifies that revision as verified on 4 December. Both production version requests timed out from the study machine on 10 December. The observations below come from the checkout.

## What the analyst should be able to do

A provincial officer brings a phone to a meeting. Someone asks which of two provinces absorbed more carbon than it released, over what period, and where the figure came from. The officer selects the two places on the Thailand workbench, reads the answer in Thai or English and prints it for the meeting. A colleague can check it against the published data without having to recreate the officer’s clicks.

The implementation should first serve this one question. The SEA workspace already compares countries. Use its practice of keeping periods and units with figures. The Thai project workbench serves a different job and must retain any private draft while someone explores public geography.

## Why this release

- The [quickstart](../QUICKSTART.en.md#province) calls the task “Compare provinces” and sends the reader back to the ranking to open province two. On a 390 × 844 phone the first action sits inside Tools. The guide directs the reader to the top of the screen without that step.
- A Thai Chromium walkthrough at that size returned 77 rows. On opening the ranking, its metric was fossil emissions while the overlay was forest flux. After selecting tree-cover loss and then annual net flux, the map still showed loss. Selecting stock also left the loss overlay active. The [ranking and layer handlers](../../public/js/landscape.js) can therefore answer different questions even while each number is valid.
- The forest-flux overlay colours by annual net per hectare of province area. The ranking shows the annual total for the province. A large province can have the greater total and the lighter colour. Both quantities and their denominators need to be visible at the point of comparison.
- The [implementation record](../audits/2026-11-25/CORE_IMPLEMENTATION.md) already covers local Save/Open, worker cancellation, source contracts and performance measurement. Reconcile the older execution checklist against the code and release receipt as part of planning the first change. Preserve the existing evidence links, map, formulas and bilingual readers.

## Approval A · map comparison, recommended

| Delivery order | Work | Acceptance |
|---|---|---|
| 1. Correct the current journey | In the existing ranking, synchronize the mapped quantity, legend and list when opening or changing metric. For a quantity with no suitable map, use boundaries only and say which quantity the list shows. Distinguish stock density and total stock just as for forest flux. Keep independently chosen layers available in normal map exploration. Correct the phone path in both quickstarts. | Walk fossil → loss → annual net → stock → projects → reopen. No previous metric’s legend survives as the current one. An unavailable source stays unavailable. Keyboard and touch users can get to the same first result by following the manual. |
| 2. Compare two provinces | Offer a comparison action inside the annual-net ranking. Keep A selected while the reader chooses B. Outline both on the existing map. Use a two-row table containing province, signed annual total and plain-language interpretation, with the GFW period and source adjacent. Support replacing or removing a province and a simple return to its detail. | Each row reconciles to its province detail. Swapping reverses the order and preserves each signed value. A true zero, missing record and net sink have distinct text. Unsupported selections cannot inherit values. Switching language retains the pair. Exploring preserves unsaved private inputs. |
| 3. Bring evidence to the meeting | Print the current pair, figures, unit, model period, sign convention and source using the existing print path. Give the reader direct access to the existing equation and Bible chapter. The brief should make sense on its own in either language. | Both rows, source and period survive A4 and Letter print. Nothing from a private project enters the brief. A colleague can explain the result and find its source using the printout. |
| 4. Prove the improvement | Record the current task on the same device/profile before implementation and replay it after. Use a small formative test with five first-time users drawn from Thai provincial or forestry staff and analysts. Record elapsed time, help requested, interpretation and finding the source. | Proposed pilot target: at least four of five independently identify both results, their period and source within 90 seconds. Any participant interpreting modeled flux as issued credits triggers a wording review and retest. Report actual counts and mistakes. Recruitment and device availability are separate from engineering completion. |

**Demonstration fixture.** For 2001–2025 the published model gives Kanchanaburi approximately −2.73 million tCO₂e/year and Surat Thani +4.70 million tCO₂e/year. Compute from each province’s GFW period total divided by the manifest’s 25 years. The first is a modeled net sink and the second a modeled net source. The figures describe forest flux. Credit issuance requires project and registry evidence. Use the fixture as a regression example and derive all displayed answers from the selected records. [Province records](../../public/data/ledger/provinces.json) · [Manifest](../../public/data/ledger/manifest.json)

**Efficiency budget.** Selecting province B after the public ledger is ready should make zero additional requests for carbon data and add no external service. Compare same-device cold and warm measurements using the existing performance profile. Record transferred first-party bytes, time until the first province can be selected and time until both results appear. Investigate any increase in initial payload or map-ready time before release. Reuse one Leaflet map and the existing data. The header gets no additional row. Keep the existing 60% initial map floor and test complete names and keyboard focus at enlarged text.

**Likely files.** Limit implementation to the ranking markup in `public/index.html`, selection and layer handling in `public/js/landscape.js`, relevant calculation formatting in `public/js/selection-view.js`, bilingual labels, the owning dashboard and print styles, the two quickstarts and targeted tests. Use the ledger and manifest as read-only inputs. Expose a shared calculation function only where ranking and detail currently repeat a formula.

**Release evidence.** Run the unit, full browser and deep spatial suites. Include TH/EN interaction at 360px, owner captures at 390 × 844, 1024 × 768 and 1440 × 900, enlarged text, keyboard operation, print, and a failure case in which the source is absent. Reintroduce the wrong-overlay transition once to prove the new test detects it. A different reviewer walks the comparison on the deployed release. Verify the exact revision and public bytes on both Cloudflare domains. Record human pilot findings separately.

**Planning estimate.** Three to five engineering days for the baseline, implementation, tests and release verification. Allow another half day to run and summarize five short sessions once participants are available. This is a sizing estimate, not a measured delivery time.

## Approval B · measured empty plots, separate field pilot

The current tree CSV format requires a tree on every row. The [field guide](../GUIDE.en.md#4-import-measured-trees) sends people with surveyed plots containing zero eligible trees to an external calculation. Omitting such plots can inflate density because their surveyed area belongs in the denominator.

First review an anonymized example with a field lead and confirm how the survey records a completed visit, an empty plot and an unvisited plot. Then support an explicit surveyed-empty record through the template, import preview, area-weighted calculation, Save/Open and export. Count area once per surveyed plot. Reject contradictory records and preserve compatibility with valid existing tree-only files. A blank measurement carries no zero-tree assertion.

**Deciding test.** One occupied plot plus one equally sized surveyed-empty plot gives exactly half the occupied plot’s density for the same homogeneous stratum. The two plot IDs, areas and visit statuses survive reopening. An unvisited plot contributes neither area nor biomass. Check all-empty surveys, unequal areas, conflicting plot IDs and the existing boundary-change invalidation. A field practitioner independently checks the fixture and printed explanation. See the [plot calculation](../../public/js/carbon.js) and [project file contract](../PROJECT_FILE.md).

**Planning estimate.** Two to four engineering days after a field lead validates the record format. Approve separately if field import is the client’s immediate bottleneck.

## Expansion decision

Try the same task with another pair after the pilot. If readers can explain the result and ask for a second metric, extend the comparison to one additional quantity with its own units and period. If the obstacle is finding the first action, spend the next iteration on that path. If field staff bring inventories the importer cannot represent, prioritize B. These observations give the next approval a concrete basis.

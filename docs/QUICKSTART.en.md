# Use Carbona

Pick the result you need. No account or API key is needed for these steps. Keep this guide open beside the map; your project inputs stay in the original tab.

<div class="manual-routes"><a href="#province"><b>Compare provinces</b><span>Start here · no files needed →</span></a><a href="#area"><b>Check an area</b><span>Select two corners on the map →</span></a><a href="#project"><b>Calculate a project</b><span>Try the example, then use measurements →</span></a></div>

<figure class="screen-guide"><figcaption>Where to look on a computer</figcaption><div class="screen-top">TOP · Province search / ↖ Select an area / T-VER project tools</div><div class="screen-columns"><span>LEFT<br><b>World indicators</b><br>Different sources and dates</span><span>CENTRE<br><b>Your map</b><br>Click a province or select an area</span><span>RIGHT<br><b>Your result</b><br>Inputs → equation → estimate</span></div><p>On a phone or tablet: use Map, Carbon, Project and Calculate in the bottom bar. Open More for Evidence, Sources and World & markets. Read → About opens the research; Read → User guide opens this manual.</p></figure>

<section id="province">

## Compare provinces · about 1 minute

1. [Open the Thailand map](https://carbon.nonarkara.org/?lang=en). Choose **Explore 77 provinces**. On a phone, open **Tools** first.
2. Choose **Compare forest net flux**, then select two provinces. Try **Kanchanaburi** and **Surat Thani**. The table shows the modeled annual totals, what their signs mean and the period they cover.
3. Press **Show both on map** to see the outlined provinces. The map colours show flux per hectare of province land. The table shows whole-province totals. On a phone, tap **Carbon** to return to the table.
4. Choose **Copy comparison link** to send the two provinces to a colleague. Choose **Print brief** to keep a dated record of the figures and their source version. Open **Equation and source notes** to check how the model’s period total becomes an annual mean. Select a province name in the table to open its full calculation.

**You are done when:** you can name the modeled net sink and net source, tell someone the observation period, and point them to the source. Use **Ranking** to return to the list and explore other quantities.

|What you see|What it means|
|---|---|
|Forest carbon stock · tCO₂e|Carbon held in the forest, using 2020 data. This is not an annual credit.|
|Annual forest net · tCO₂e/yr|Forest emissions minus removals, averaged over 2001–2025. Negative means net absorption.|
|Fossil CO₂ · tCO₂/yr|Territorial fossil emissions, using 2024 data. This is not the forest's emissions.|

</section>
<section id="area">

## Select your own area · about 1 minute

1. Move and zoom the map to the place you want **before** selecting.
2. Press **↖ Select an area**. Click/tap one corner, then the opposite corner. On a computer you can also drag a rectangle.
3. Release the mouse or complete the second tap. The system calculates automatically; there is no second Calculate button for the map.
4. Read **Selected area** and the substituted equations. On a phone the results panel opens automatically.
5. To save the result, scroll down the result panel to **Export JSON** or **Export CSV**. Keep JSON for source versions and the selection geometry.

**You are done when:** a rectangle remains on the map and the result title says **Selected area**. Press the arrow button again, or Escape, to cancel while drawing.

**A dash is a result, too.** Small selections below the served 2.8 km resolution are withheld; fire needs about 28 km. Enlarge the area for landscape screening. For a small parcel, use field measurements in the project workflow. Forest flux for drawn areas is not ingested, so enlarging the box will not unlock that field. No Thai land cells means no estimate.

</section>
<section id="project">

## Calculate a project · practise first

This is a separate workflow. Province and rectangle estimates do not fill project measurements.

<div class="task-flow"><span>Boundary</span><b>→</b><span>Dated measurements</span><b>→</b><span>Calculate</span><b>→</b><span>Export evidence</span></div>

1. Open **T-VER project tools → Project**. On a phone you can use **Project** in the bottom bar.
2. Press **Try illustrative example**. Wait until the boundary confirmation appears. A sample boundary and sample measurements are loaded; this is not a real registered project.
3. Open **Calculate** and press **Calculate estimate**.
4. Check that the period result is **218.86 tCO₂e**. The example uses AGB growth from 1,000 to 1,100 tonnes: `100 × 1.27 × 0.47 × 44/12`.
5. Save **Export assessment JSON** and **Export table CSV** from the result. JSON keeps inputs, boundary and assumptions; CSV is the summary.
6. Go back to **Project → Start over** before entering real data.

**For your own project, prepare:** a WGS84 GeoJSON boundary; baseline/last-credited and monitoring dates; total dry aboveground biomass in tonnes for the entire net project area at both dates **or** total tree stock already in tCO₂e; measurement source; burned-area percentage and canopy-fire status. Unknown fire status blocks calculation. Do not enter tonnes per hectare into a total-tonnes field.

To use measured trees, open **Evidence** (**More → Evidence** on a phone/tablet), download the CSV template, confirm the equation applies to the forest type, upload your file, and apply the plot result. The file format and supported forest types are in **Detailed reference** below. Changing the boundary or factors invalidates affected results; calculate again.

**Before closing the tab, export.** Inputs are held in browser memory. Refreshing or closing the original tab loses them. The system produces an estimate for review, not issued credits.

</section>
<section id="install">
<img class="install-mark" src="images/brand/ct-app.png" alt="Carbona web app">

## Available on Android and iPhone · add the web app

Use the system in your browser now, or add Carbona to your Home Screen for the next visit.

- **Android / Chrome:** open [carbon.nonarkara.org](https://carbon.nonarkara.org/?lang=en) → **⋮** menu → **Add to Home screen** or **Install app** → confirm.
- **iPhone / Safari:** open the website → **Share** (under More in some layouts) → **Add to Home Screen** → enable **Open as Web App** if offered → **Add**.

**You are done when:** the Carbona icon appears on your Home Screen. Tap it to open the map. An internet connection is required. Export your project before closing the app; entered data stays in session memory.

Instructions: [Apple Support](https://support.apple.com/guide/iphone/open-as-web-app-iphea86e5236/ios) · [Google Chrome Help](https://support.google.com/chrome/answer/9658361?co=GENIE.Platform%3DAndroid&hl=en)

</section>
<section id="layers">

## Use layers and world data

- **Vegetation** shows the JAXA forest map. **Aerosols** shows particles in the atmosphere; it does not measure forest credits. Open **Layers & Watch → Vegetation**, **Aerosols** or **More layers** on every screen size.
- Read the date and legend before comparing colours. The basemap is for location, not proof of a monitoring date.
- World indicators are on the left (**More → World & markets** on a phone/tablet). **Refresh** checks the feed cache. Read the observation date: daily concentrations, half-hour electricity data and quarterly auctions do not share a clock or unit.
- **Read → About** explains methods, diagrams, sources and ISO reference scope. It preserves your inputs.

</section>
<section id="help">

## If something stops you

|What happened|What to do next|
|---|---|
|I cannot see the map on my phone|Press **Map** in the bottom bar.|
|The map will not pan|Area selection is active. Press the arrow again or Escape to cancel.|
|A value shows — / unavailable|Read its note. It may be below resolution, outside Thai data coverage, or a dataset not yet ingested. It is not zero.|
|My GeoJSON is rejected|Use WGS84 longitude/latitude, closed non-overlapping polygons, and a file under 2 MB. See the boundary reference below.|
|Calculate does not produce a result|Read the message under the form. Check dates, units, source and fire status. Do not guess missing evidence.|
|My previous result disappeared|An input, boundary or factor changed. Review the fields and calculate again.|
|A world feed says fallback/out of date|The saved observation is still dated. Refresh later; do not present it as current.|
|I need certified credits|Use the applicable T-VER project, validation, monitoring and verification process. This app cannot issue them.|

</section>

import {designDiagramIds,designSvg} from '../public/js/bible-design-diagrams.js';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {auditView} from './audit-view.mjs';
import {marked} from 'marked';
import {markThai} from '../public/js/thai-lang.js';
import {chapters} from '../docs/bible/content.mjs';
import {stock,treeAGB,FACTORS} from '../public/js/carbon.js';
import {ledgerRows} from '../public/js/ledger.js';
import {creditChapters,creditMarket,creditSnapshot,creditFigures} from '../docs/bible/credits.mjs';
const market=creditMarket;
const seaSnapshot=creditSnapshot;
const read=async p=>JSON.parse(await readFile(p,'utf8'));
const manifest=await read('public/data/ledger/manifest.json'),province=await read('public/data/ledger/provinces.json'),registry=await read('public/data/tgo/tver-forestry.json'),version=await read('public/version.json');
const forestWatch=await read('public/data/gfw/watch.json');
chapters.find(chapter=>chapter.id==='forest-watch').reviewed=forestWatch.retrievedAt.slice(0,10);
const source=(name,url,detail='')=>({name,url,detail});
const audit=await read('public/data/scientific-audit.json');
const reports={en:await readFile('docs/ACADEMIC_AUDIT.en.md','utf8'),th:await readFile('docs/ACADEMIC_AUDIT.th.md','utf8')};
const chapterBody=(c,lang)=>marked.parse(c.body[lang])+(c.id==='scientific-audit'?marked.parse(reports[lang].replace('<!-- scientific-results -->',auditView(audit,lang))):'');
const chapterHtml=(c,lang)=>lang==='en'?markThai(chapterBody(c,lang)):chapterBody(c,lang);
const sources={
 'factor-guide':source('GHG Protocol · Calculation tools and guidance','https://ghgprotocol.org/calculation-tools-and-guidance','Unit and method selection · accessed 2026-10-07'),
 'gwp-guide':source('GHG Protocol · Global warming potential values','https://ghgprotocol.org/sites/default/files/2022-12/Global%20Warming%20Potential.pdf','Choose the required programme convention; do not apply twice'),
 'scope3-calculation':source('GHG Protocol · Scope 3 calculation guidance','https://ghgprotocol.org/scope-3-calculation-guidance-2','Category-specific methods · accessed 2026-10-07'),
 'product-standard':source('GHG Protocol · Product Standard','https://ghgprotocol.org/product-standard','2011 standard; revision work does not imply an adopted new edition'),
 'ipcc-syr':source('IPCC · AR6 Synthesis Report 2023','https://www.ipcc.ch/report/ar6/syr/','Climate assessment, not local-event attribution'),
 'impact-glacier':source('USGS · Grinnell Glacier 1938–2019','https://www.usgs.gov/media/images/grinnell-glacier-1938-2019-glacier-national-park','Individual image page states public domain · checked 2026-10-07'),
 'impact-drought':source('USGS/NASA · Lake Mead 2000–2021','https://www.usgs.gov/media/images/long-term-drought-lake-mead-colorado-river','Individual image page states public domain · checked 2026-10-07'),
 'impact-coral':source('USGS · Fire coral bleaching 2014','https://commons.wikimedia.org/wiki/File:Fire_Coral_Bleaching.jpg','Individual file: US government work / public-domain mark · checked 2026-10-07'),
 'artifact-register':source('Downloadable artifact provenance register','data/bible-artifacts.json','Individual rights, dates, unchanged downloaded bytes and SHA-256'),
 'usgs-rights':source('USGS · Copyrights and credits','https://www.usgs.gov/information-policies-and-instructions/copyrights-and-credits','Check individual media; no agency endorsement'),
 'gfw-watch':source(`GFW integrated deforestation alerts · ${forestWatch.version}`,'data/gfw/watch.json',`${forestWatch.dates[0]}–${forestWatch.dates.at(-1)} · hectares · tree-cover mask 2022 · raw SHA-256`),
 'gfw-alert-method':source('GFW / GNW alert metadata · UMD/GLAD + WUR',forestWatch.metadata,`10 m integrated grid; GLAD-L resampled from 30 m · CC BY 4.0 · accessed ${forestWatch.retrievedAt.slice(0,10)}`),
 'audit-data':source('Executed scientific diagnostics · 2026-10-02','data/scientific-audit.json','Hypothetical sensitivities + deployed input SHA-256; not field accuracy'),
 'source-review':source('Targeted scientific source review','https://github.com/Nonarkara/carbon/blob/main/research/scientific-sources.json','Accessed 2026-10-02 · source age · contrary evidence · limitations'),
 gfoi:source('GFOI biomass-map guidance 2025 v1.1','https://www.reddcompass.org/mgd/resources/GFOI_BiomassMaps_Guidance-20251022.pdf','Chapter 2; Chapter 3 table · state of practice, not a ban on research'),
 'cci-pug':source('ESA CCI Biomass PUG v7.0','https://climate.esa.int/media/documents/Product_User_Guide_PUG_V7.0.pdf','19 March 2026 · sections 3.3–3.4, 4–6'),
 ceos:source('CEOS biomass validation protocol v1.0','https://lpvs.gsfc.nasa.gov/PDF/CEOS_WGCV_LPV_Biomass_Protocol_2021_V1.0.pdf','2021 · reference data, support and validation design'),
 'gedi-v3':source('GEDI L4A AGB Density v3 guide','https://daac.ornl.gov/GEDI/guides/GEDI_L4A_AGB_Density_V3.html','Model revision 5 June; guide revision 2 September 2026 · candidate, not ingested'),
 roberts:source('Roberts et al. 2017 · cross-validation','https://www.biom.uni-freiburg.de/mitarbeiter/dormann/roberts-et-al-2017-ecography.pdf/at_download/file','Ecography 40:913–929 · doi:10.1111/ecog.02881'),
 west:source('West et al. 2023 · forest counterfactuals','https://research.vu.nl/ws/portalfiles/portal/290140632/Action_needed_to_make_carbon_offsets_from_forest_conservation_work_for_climate_change_mitigation.pdf','Science 381:873–877 · corrected 31 January 2024; not Thai T-VER evidence'),
 'west-rebuttal':source('Rebuttal of West et al. · preprint','https://arxiv.org/abs/2312.06793','2023 · contested analysis, not peer-reviewed confirmation'),
 manifest:source('Deployed ledger manifest','data/ledger/manifest.json','Versions · hashes · conversion · uncertainty · conservation'),
 code:source('Calculation source and tests','https://github.com/Nonarkara/carbon','carbon.js · ledger.js · selection-view.js · tests/'),
 method:source('T-VER-S-METH-13-01 v2 / T-VER-S-TOOL-01-01 v2','https://tver.tgo.or.th/database/Uploads/Methodology/482ce748-b43f-4432-aef8-d7745dcc2692.pdf','Implemented method and tree-tool convention; applicable case requires review'),
 nfi:source('Thailand FREL/FRL · national inventory comparison','data/ledger/nfi-check.json','2017 reference · field plots 2013–2018 · links to UNFCCC submission'),
 'registry-data':source('TGO FOR & AGR · deployed snapshot','data/tgo/tver-forestry.json',registry.snapshot),
 tver:source('TGO T-VER project database','https://tver.tgo.or.th/','Program rules and individual registry records'),
 protocol:source('GHG Protocol · Corporate Standard','https://ghgprotocol.org/corporate-standard'),
 scope2:source('GHG Protocol · Scope 2 Guidance','https://ghgprotocol.org/scope-2-guidance'),
 scope3:source('GHG Protocol · Scope 3 Standard','https://ghgprotocol.org/corporate-value-chain-scope-3-standard'),
 'tgo-cfo':source('TGO · Carbon Label / CFO','https://thaicarbonlabel.tgo.or.th/?lang=en','Official organizational footprint resources'),
 cfolite:source('TGO · CFO Lite web app','https://cfolite.thaicfcalculator.com/','Public UI inspected 2026-10-02; authenticated calculation not reviewed'),
 'cfo-store':source('TGO · CFO Lite official Google Play listing','https://play.google.com/store/apps/details?id=th.or.tgo.cfolite','Published feature description; not a calculation audit'),
 iso1:source('ISO 14064-1:2018','https://www.iso.org/standard/66453.html','Organizational quantification and reporting'),
 iso2:source('ISO 14064-2:2019','https://www.iso.org/standard/66454.html','Project reductions / removal enhancements'),
 iso3:source('ISO 14064-3:2019','https://www.iso.org/standard/66455.html','Validation and verification'),
 iso67:source('ISO 14067:2018','https://www.iso.org/standard/71206.html','Product carbon footprints'),
 gibs:source('NASA · Global Imagery Browse Services','https://www.earthdata.nasa.gov/eosdis/science-system-description/eosdis-standard-products/gibs','Dated imagery; not calculation input'),
 noaa:source('NOAA GML · CO₂ trends','https://gml.noaa.gov/ccgg/trends/','Atmospheric concentration · ppm'),
 neso:source('NESO · Carbon Intensity API','https://carbonintensity.org.uk/','Great Britain · gCO₂/kWh · actual / forecast'),
 rggi:source('RGGI · Auction results','https://www.rggi.org/auctions/auction-results','USD per short ton allowance'),
 cbam:source('European Commission · CBAM','https://taxation-customs.ec.europa.eu/carbon-border-adjustment-mechanism_en','EUR per tCO₂ reference; not a forest credit price'),
 gcb:source('Global Carbon Budget 2026, reported by Carbon Brief','https://www.carbonbrief.org/analysis-fossil-fuel-co2-emissions-set-to-dip-in-2026-as-iran-conflict-hits-oil-use','2026 projection · published November 2026'),
 worldbank:source('World Bank · State and Trends of Carbon Pricing 2026','https://www.worldbank.org/en/news/press-release/2026/05/19/direct-carbon-pricing-covers-nearly-one-third-of-global-emissions','Published 2026-05-19 · 2025 context'),
 rfd:source('Royal Forest Department dashboard','https://fp.forest.go.th/rfd_app/rfd_dashboard_m/app/main.php','Historical province context; not parcel carbon input'),
 datagoth:source('data.go.th · forest catalogue','https://data.go.th/dataset/?q=ป่าไม้','Discovery catalogue; integration status must be checked')
};
const sea=await read('public/data/sea/snapshot.json');
sources['sea-snapshot']=source('Southeast Asia · source receipts and checks','data/sea/snapshot.json',sea.retrievedAt);
sources['sea-forest']=source("FAO / World Bank WDI","https://data.worldbank.org/indicator/AG.LND.FRST.K2","WDI 2026-11-11 \u00b7 2023 \u00b7 CC BY 4.0");
sources['sea-cover']=source("FAO / World Bank WDI","https://data.worldbank.org/indicator/AG.LND.FRST.ZS","WDI 2026-11-11 \u00b7 2023 \u00b7 CC BY 4.0");
sources['sea-co2']=source("EDGAR / IEA / World Bank WDI","https://data.worldbank.org/indicator/EN.GHG.CO2.MT.CE.AR5","WDI 2026-11-11 \u00b7 2023 \u00b7 CC BY 4.0");
sources['sea-gfw']=source("GFW forest carbon flux","https://data-api.globalforestwatch.org/dataset/carbonflux_adm1_summary/v20260327","v1.4.3 \u00b7 v20260327 \u00b7 2001\u20132025 mean \u00b7 CC BY 4.0");
sources['sea-geometry']=source("Natural Earth 1:50m Admin 0","https://www.naturalearthdata.com/downloads/50m-cultural-vectors/","v5.1.2 \u00b7 cartographic release; not observation year \u00b7 Public domain");
sources["fra-platform"]=source("FAO \u00b7 FRA country reports 2025","https://www.fao.org/forest-resources-assessment/fra-2025-country-reports/",'Research route · reviewed 2026-10-15; no legal eligibility determination');
sources["asean-neutrality"]=source("ASEAN Strategy for Carbon Neutrality \u00b7 2023","https://asean.org/asean-charts-course-for-a-sustainable-future-with-ambitious-asean-strategy-for-carbon-neutrality/",'Research route · reviewed 2026-10-15; no legal eligibility determination');
// Sources for the 2026-10-20 credit-teaching chapters. Every figure in those diagrams is drawn from the
// deployed snapshots, so a diagram cannot drift from the numbers printed beside it.
sources["sea-market"]=source("ISEAS Perspective 2026/53 \u00b7 Ludher & Teng","https://www.iseas.edu.sg/articles-commentaries/iseas-perspective/2026-53-can-carbon-markets-finance-climate-action-in-southeast-asias-agri-food-sector-by-elyssa-ludher-and-paul-teng/","Cumulative issuance 1996-2024 by country and sector; underlying data Berkeley Carbon Trading Project. Database-specific: the World Bank records >350 million for the same period");
sources["sea-market-data"]=source("Deployed ASEAN market snapshot","data/sea/carbon-market.json",`Snapshot ${market.snapshot} \u00b7 ${market.issuance.totals.million} million credits \u00b7 ${market.article6.counts.total_ia_partners_listed} Singapore partners: negotiations concluded or IAs signed; ${market.article6.counts.partners_marked_in_force} marked in force`);
sources["sg-art6"]=source("Singapore Carbon Markets Cooperation \u00b7 Article 6 Cooperation","https://www.carbonmarkets-cooperation.gov.sg/our-art6-cooperation/","Qualified partner list and explicitly marked in-force status; publisher updated 2026-11-20; checked 2026-11-25");
for(const id of ['unfccc-art6-manual','sg-icc-criteria','sg-icc-rollover']){const entry=market.sources[id];sources[id]=source(entry.name,entry.url,[entry.note,entry.checked&&`Checked ${entry.checked}`].filter(Boolean).join(' · '));}
sources["sg-th-ia"]=source("Singapore NEA \u00b7 Annex C, Singapore-Thailand Implementation Agreement","https://www.nea.gov.sg/docs/default-source/carbon-credits/annex-c_information-on-the-singapore-thailand-implementation-agreement3514af14-4079-4d2f-803e-214623c14faa.pdf","Signed 19 August 2025 \u00b7 states the corresponding-adjustment arithmetic drawn in the diagram");
sources["acmf-vcm"]=source("ACMF \u00b7 Voluntary Carbon Market Development Plan","https://www.sc.com.my/api/documentms/download.ashx?id=dace64b6-e3a5-4b75-bed9-923f5568acb5","Nature-based concentration 5.3% of projects / 73% of issuance; retirement gap 1.73 of 65.76 Mt. Underlying data Climate Focus (2023), Allied Offsets (2025)");
sources["accf"]=source("ASEAN Common Carbon Framework \u00b7 five industry associations","https://www.bangchak.co.th/en/newsroom/bangchak-news/1916/asean-common-carbon-framework-advances-regional-coordination-and-moves-toward-practical-implementation","Signed at COP29 November 2024 \u00b7 an industry framework, not an ASEAN treaty; does not seek uniformity");
sources["sea-layers"]=source("GFW integrated layers \u00b7 carbonflux_adm1_summary v20260327","https://data-api.globalforestwatch.org/dataset/carbonflux_adm1_summary/v20260327",`Tree cover loss, carbon stock by pool, gas split, mangrove and peat carbon \u00b7 ${seaSnapshot.retrievedAt.slice(0,10)} \u00b7 CC BY 4.0`);
sources["ipcc-wetlands"]=source("IPCC \u00b7 2013 Wetlands Supplement","https://www.ipcc-nggip.iges.or.jp/public/wetlands/",'Research route · reviewed 2026-10-15; no legal eligibility determination');
sources["redd-reference"]=source("UNFCCC \u00b7 forest reference levels","https://redd.unfccc.int/fact-sheets/forest-reference-emission-levels.html",'Research route · reviewed 2026-10-15; no legal eligibility determination');
sources["article6"]=source("UNFCCC \u00b7 Article 6","https://unfccc.int/process-and-meetings/the-paris-agreement/article6",'Research route · reviewed 2026-10-15; no legal eligibility determination');
sources["fra-brn"]=source("FAO FRA 2025 \u00b7 Brunei Darussalam","https://fra-data.fao.org/assessments/fra/2025/BRN/home/",'Research route · reviewed 2026-10-15; no legal eligibility determination');
sources["fra-khm"]=source("FAO FRA 2025 \u00b7 Cambodia","https://fra-data.fao.org/assessments/fra/2025/KHM/home/",'Research route · reviewed 2026-10-15; no legal eligibility determination');
sources["fra-idn"]=source("FAO FRA 2025 \u00b7 Indonesia","https://fra-data.fao.org/assessments/fra/2025/IDN/home/",'Research route · reviewed 2026-10-15; no legal eligibility determination');
sources["fra-lao"]=source("FAO FRA 2025 \u00b7 Lao PDR","https://fra-data.fao.org/assessments/fra/2025/LAO/home/",'Research route · reviewed 2026-10-15; no legal eligibility determination');
sources["fra-mys"]=source("FAO FRA 2025 \u00b7 Malaysia","https://fra-data.fao.org/assessments/fra/2025/MYS/home/",'Research route · reviewed 2026-10-15; no legal eligibility determination');
sources["fra-mmr"]=source("FAO FRA 2025 \u00b7 Myanmar","https://fra-data.fao.org/assessments/fra/2025/MMR/home/",'Research route · reviewed 2026-10-15; no legal eligibility determination');
sources["fra-phl"]=source("FAO FRA 2025 \u00b7 Philippines","https://fra-data.fao.org/assessments/fra/2025/PHL/home/",'Research route · reviewed 2026-10-15; no legal eligibility determination');
sources["fra-sgp"]=source("FAO FRA 2025 \u00b7 Singapore","https://fra-data.fao.org/assessments/fra/2025/SGP/home/",'Research route · reviewed 2026-10-15; no legal eligibility determination');
sources["fra-tha"]=source("FAO FRA 2025 \u00b7 Thailand","https://fra-data.fao.org/assessments/fra/2025/THA/home/",'Research route · reviewed 2026-10-15; no legal eligibility determination');
sources["fra-tls"]=source("FAO FRA 2025 \u00b7 Timor-Leste","https://fra-data.fao.org/assessments/fra/2025/TLS/home/",'Research route · reviewed 2026-10-15; no legal eligibility determination');
sources["fra-vnm"]=source("FAO FRA 2025 \u00b7 Viet Nam","https://fra-data.fao.org/assessments/fra/2025/VNM/home/",'Research route · reviewed 2026-10-15; no legal eligibility determination');
for(const [key,d] of Object.entries(manifest.datasets)){
 const first=Object.values(d.files||{}).find(v=>v?.url);
 const url=d.url||(d.doi?`https://doi.org/${d.doi}`:first?.url)||'data/ledger/manifest.json';
 sources[key]=source(d.name,url,[d.version||'',d.period||d.year||'',d.resolution||'',d.unit||'',d.licence||''].filter(Boolean).join(' · '));
}
sources["inventory-project"]=source("GHG Protocol \u00b7 Inventory and Project Accounting: A Comparative Review","https://ghgprotocol.org/blog/inventory-and-project-accounting","2023-12-20 \u00b7 accounting distinction; historical guidance, not later standard adoption \u00b7 reviewed 2026-10-15");
sources["ipcc-qc"]=source("IPCC 2006 \u00b7 Volume 1 chapter 6 \u00b7 QA/QC and Verification","https://www.ipcc-nggip.iges.or.jp/public/2006gl/pdf/1_Volume1/V1_6_Ch6_QA_QC.pdf","Sections 6.1\u20136.8 \u00b7 historical methodological reference \u00b7 reviewed 2026-10-15");
sources["ipcc-uncertainty"]=source("IPCC 2006 \u00b7 Volume 1 chapter 3 \u00b7 Uncertainties","https://www.ipcc-nggip.iges.or.jp/public/2006gl/pdf/1_Volume1/V1_3_Ch3_Uncertainties.pdf","Chapter 3 \u00b7 propagation assumptions and quantitative uncertainty \u00b7 reviewed 2026-10-15");
sources["gfw-framework"]=source("Gibbs et al. 2025 \u00b7 revised forest flux framework","https://essd.copernicus.org/articles/17/1217/2025/","ESSD 17, 1217\u20131249 \u00b7 doi:10.5194/essd-17-1217-2025; framework, not independent validation of this deployment \u00b7 reviewed 2026-10-15");
const f=n=>new Intl.NumberFormat('en-US',{maximumFractionDigits:4}).format(n);
const n=province.national,rows=ledgerRows(n,manifest.datasets),s=rows.find(r=>r.id==='stock_forest');
const examples={
 registry:{label:{en:`Deployed registry snapshot · ${registry.snapshot}`,th:`snapshot ทะเบียนที่ใช้อยู่ · ${registry.snapshot}`},formula:`${registry.national.projects} projects; expected ${f(registry.national.expected_tco2e_yr)} tCO₂e/year; issued ${f(registry.national.issued_tco2e)} tCO₂e across ${registry.national.projects_with_issuance} projects`,note:{en:'Annual forecasts and issuance amounts remain separate. No assignment of multi-province tonnes to each province.',th:'แยกยอดคาดการณ์รายปีจากยอดรับรอง ไม่แจกตันหลายจังหวัดซ้ำให้ทุกจังหวัด'}},
 fire:{label:{en:'Deployed national example · GFED5.1 · 2013–2022 mean',th:'ตัวอย่างประเทศจากข้อมูลที่ใช้อยู่ · GFED5.1 · เฉลี่ย 2013–2022'},formula:`${f(n.fire_co2_t)} tCO₂/year`,note:{en:'Historical landscape average; not the project fire deduction.',th:'ค่าเฉลี่ยภูมิทัศน์ย้อนหลัง ไม่ใช่ค่าหักไฟของโครงการ'}},
 'forest-stock':{label:{en:'Deployed national example · 2020 · biomass only',th:'ตัวอย่างประเทศจากข้อมูลที่ใช้อยู่ · 2020 · เฉพาะมวลชีวภาพ'},formula:`${f(n.forest_agb_mg)} t AGB × (1 + ${FACTORS.general.r}) × ${FACTORS.general.cf} × 44 / 12 = ${f(s.value)} tCO₂e`,note:{en:`Central random-error 95% band: ${f(s.central[0])}–${f(s.central[1])} tCO₂e. Systematic bias excluded; read the NFI warning.`,th:`ช่วง 95% แบบกลางสำหรับความคลาดเคลื่อนสุ่ม: ${f(s.central[0])}–${f(s.central[1])} tCO₂e ไม่รวมอคติเชิงระบบ อ่านคำเตือน NFI ด้วย`}},
 fossil:{label:{en:'Deployed national example · ODIAC2025 · 2024',th:'ตัวอย่างประเทศจากข้อมูลที่ใช้อยู่ · ODIAC2025 · 2024'},formula:`${f(n.fossil_c_t)} t C × 44 / 12 = ${f(n.fossil_c_t*44/12)} tCO₂/year`},
 'forest-flux':{label:{en:'Deployed national example · GFW · 2001–2025 mean',th:'ตัวอย่างประเทศจากข้อมูลที่ใช้อยู่ · GFW · เฉลี่ย 2001–2025'},formula:`(${f(n.gfw_emissions_mg_co2e)} − ${f(n.gfw_removals_mg_co2)}) / ${manifest.datasets.gfw.years} = ${f((n.gfw_emissions_mg_co2e-n.gfw_removals_mg_co2)/manifest.datasets.gfw.years)} tCO₂e/year`},
 'project-change':{label:{en:'Illustrative inputs · not a registered project',th:'ข้อมูลสมมติ · ไม่ใช่โครงการขึ้นทะเบียน'},formula:`(1,100 − 1,000) t AGB × (1 + 0.27) × 0.47 × 44 / 12 − 0 = ${f(stock(100,.27,.47))} tCO₂e`},
 trees:{label:{en:'Illustrative single tree · DBH 20 cm · height 10 m',th:'ต้นไม้สมมติหนึ่งต้น · DBH 20 ซม. · สูง 10 ม.'},formula:`x = 20² × 10 = 4,000; AGB = ${f(treeAGB(20,10))} t`}
};
const displays=(await read('public/data/bible-display-images.json')).images;
const artifacts=(await read('public/data/bible-artifacts.json')).artifacts.map(a=>({...a,display:displays.find(d=>d.id===a.id)}));
await mkdir('public/images/bible/diagrams',{recursive:true});
for(const id of designDiagramIds)for(const lang of ['en','th'])await writeFile(`public/images/bible/diagrams/${id}-${lang}.svg`,designSvg(id,lang));
const data={artifacts,version:2,reviewed:'2026-10-02',commit:version.commit,sources,chapters:chapters.map(c=>({...c,body:c.id==='scientific-audit'?{en:c.body.en+'\n'+reports.en,th:c.body.th+'\n'+reports.th}:c.body,html:{en:chapterHtml(c,'en'),th:chapterHtml(c,'th')},example:examples[c.id]||null})),coverage:{stock:'forest-stock',flux:'forest-flux',fossil:'fossil',fire:'fire',area:'geometry',uncertainty:'uncertainty',nfi:'nfi',registry:'registry',markets:'markets',world:'world',project:'project-change',plots:'trees',atmosphere:'atmosphere',rfd:'sources',btr1:'sources',climatetrace:'fossil'}};
await writeFile('public/data/bible.json',JSON.stringify(data));
// The credit figures are generated here, from the deployed ASEAN market snapshot, and written into
// public/ as a browser module. docs/bible/credits.mjs reads node:fs and must never be imported by
// browser code: the site serves public/ only, so a browser import of docs/ 404s and takes the
// whole Bible page down with it.
const creditFigureData={en:creditFigures('en'),th:creditFigures('th')};
await writeFile('public/js/bible-credit-figures.js',`// Generated by scripts/build-bible.mjs from the deployed ASEAN market snapshot. Do not edit.\nexport const creditFigures=lang=>FIGURES[lang]||FIGURES.en;\nconst FIGURES=${JSON.stringify(creditFigureData)};\n`);
await writeFile('public/bible.html',`<!doctype html><html lang="th"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Carbon Bible · Carbona</title><meta name="description" content="Searchable Thai and English carbon footprint and forest credit reference: equations, worked examples, sources and limits."><link rel="icon" href="images/brand/icon-32.png"><link rel="stylesheet" href="css/bible.css"><link rel="stylesheet" href="css/type.css"><link rel="stylesheet" href="css/reading.css"><link rel="stylesheet" href="css/flat-controls.css"><link rel="stylesheet" media="print" href="css/print.css"></head><body><a class="skip" href="#article"><span lang="en">Skip to chapter</span> / <span lang="th">ไปที่บท</span></a><header><a id="back" href="/?lang=th"><img src="images/brand/ct-mark.png" alt="คาร์บอนนะ"><span id="backText">เครื่องมือ ↗</span></a><a id="indexJump" href="#reader-index"><span class="indexJump-wide">Search / </span>ค้น</a><strong id="brand">คู่มือคาร์บอน</strong><div class="language"><button data-lang="th" lang="th" aria-pressed="true">TH</button><button data-lang="en" aria-pressed="false">EN</button></div></header><p id="readerLoading" role="status"><span lang="en">Loading chapters</span> / <span lang="th">กำลังโหลดบท</span>… · <a href="research-th.html" lang="th">งานวิจัยไทย</a> · <a href="research-en.html">English research</a></p><main aria-busy="true"><aside class="index" id="reader-index"><p id="readerTitle" class="reader-title">สูตรคาร์บอนและแหล่งข้อมูล</p><p id="intro">ค้นสูตร อ่านสมมติฐาน แล้วเปิดแหล่งอ้างอิง</p><nav id="readingPaths" aria-label="Reading paths"></nav><form id="searchForm" role="search"><label for="search" id="searchLabel">ค้นคู่มือ</label><div class="search-row"><input type="search" id="search" placeholder="เช่น Scope 2, มวลชีวภาพ, เครดิต"><button id="clear" type="button">ล้าง</button></div></form><div id="filters" aria-label="Categories"></div><p id="count" role="status"></p><nav id="results" aria-label="Chapters"></nav></aside><section class="reading"><article id="article" tabindex="-1"><p>Loading / กำลังโหลด…</p></article><nav id="chapterNav" aria-label="Previous and next chapter"></nav></section><aside class="evidence"><h2 id="evidenceTitle">หลักฐานที่ใช้ในบทนี้</h2><div id="sources"></div><div class="reader-tools"><button id="share">คัดลอกลิงก์บท</button><button id="print">พิมพ์บทนี้</button><a id="research" href="research-th.html">สมุดวิจัยฉบับเต็ม ↗</a><a id="guide" href="guide-th.html">คู่มือใช้งาน ↗</a></div><p id="receipt"></p><p id="shareStatus" role="status"></p></aside></main><footer id="fineprint"></footer><noscript>Enable JavaScript for search. <a href="research-th.html" lang="th">งานวิจัยไทย</a> · <a href="research-en.html">English research</a></noscript><script type="module" src="js/bible.js"></script></body></html>`);
console.log(`Built bilingual Bible: ${chapters.length} chapters, ${Object.keys(sources).length} sources`);

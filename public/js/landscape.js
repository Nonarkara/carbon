import {createEvidenceTask} from './evidence-task.js';
import {renderForestWatch,watchRecord,validWatch} from './forest-watch.js';
// Carbon map lens: province / drawn box / project boundary → landscape ledger. Rendering only; arithmetic lives in ledger.js.
import {readGrid,sumSelection,ledgerRows,polygonsOf,boxSideKm,bboxOf,annualForestNet} from './ledger.js';

import {renderCalculations} from './selection-view.js';
import {lossHTML,lossFigures,driverName} from './loss-view.js';
import {stockHTML} from './stock-view.js';
import {initRegistry} from './registry.js';
import {loadJSON,loadBinary,resourceStatus} from './data-load.js';
import {validStockYears,validLossYears,validLedgerManifest,validProvinceLedger,validProvinceGeometry,validNFI} from './source-contracts.js';
import {sourceHealthHTML} from './source-health.js';
const TVER_CLASSES=[[0,'#f3efe0'],[1,'#d9c98f'],[2,'#b89b3c'],[5,'#7a6200'],[10,'#3d3100']];
// Non's Digest surfaces a moving-bar block on the carbon map when the digest module is wired in.
let digestBars=()=>'';

const GIBS='https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/';
const ATMOS={
  aod:{layer:'VIIRS_NOAA20_AOD_Deep_Blue_Land_Ocean',matrix:'GoogleMapsCompatible_Level6',max:6,lag:2,note:'aerosolNote'},
  co:{layer:'AIRS_L3_Carbon_Monoxide_500hPa_Volume_Mixing_Ratio_Monthly_Day',matrix:'GoogleMapsCompatible_Level6',max:6,lag:70,monthly:true,note:'coNote'},
  xco2:{layer:'OCO-2_Carbon_Dioxide_Total_Column_Average',matrix:'GoogleMapsCompatible_Level8',max:8,lag:70,note:'xco2Note'},
  fire:{wms:'VIIRS_NOAA20_Thermal_Anomalies_375m_All',lag:2,note:'fireDetNote'},
};
const FLUX_CLASSES=[[-Infinity,'#1f5f4a'],[-1,'#5e9480'],[-.25,'#d9d6cc'],[.25,'#d39a6a'],[1,'#9c4a1a']]; // diverging, neutral midpoint
const LOSS_CLASSES=[[0,'#f3efe0'],[.1,'#e3c89a'],[.25,'#cf9a5f'],[.5,'#a8602a'],[1,'#6a3210']]; // % of tree cover outside plantations lost per year
const GROUP_ORDER=['forest','savanna_shrub_grass','cropland','deforestation','peat','other'];
const RANK_LAYERS={fossil:'none',stock:'stock',net:'flux',tver:'tver',loss:'loss'};

export function initLandscape({map,t,fmt,getLang,getBoundary,download,message,onSelect=()=>{},onOpenRanking=()=>{},onState,onComparison}){
  const $=s=>document.querySelector(s),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const S={data:null,manifest:null,grid:null,gridPromise:null,sel:null,src:null,rows:[],layer:null,shape:null,overlay:null,atmos:null,drawing:false};
  const byCode=new Map();let watchData=null,watchStatus='loading';
  const pairSelects=[$('#compareProvinceA'),$('#compareProvinceB')];
  const comparison=$('#provinceComparison'),ranking=$('#provinceBrowser');
  let pair=['',''],previousRankLayer=null,sharedVersion=null,invalidPair=false;
  const kpiStatus=status=>['#kArea','#kStock','#kNet','#kFlows'].forEach(id=>$(id).dataset.status=status);kpiStatus('pending');
  const optionalStatus={watch:{state:'loading'},loss:{state:'loading'},stockYears:{state:'loading'},nfi:{state:'loading'}};
  const optionalPaths={watch:'data/gfw/watch.json',loss:'data/gfw/loss-years.json',stockYears:'data/cci/stock-years.json',nfi:'data/ledger/nfi-check.json'};
  const validators={watch:validWatch,loss:validLossYears,stockYears:validStockYears,nfi:validNFI};
  async function loadOptional(key){
    optionalStatus[key]={state:'loading'};
    try{const data=await loadJSON(optionalPaths[key],{validate:validators[key]});
      if(key==='watch'){watchData=data;watchStatus='ready';}else S[key]=data;
      optionalStatus[key]={state:'ready'};
    }catch(err){optionalStatus[key]={state:'unavailable',error:String(err.message||err)};if(key==='watch')watchStatus='unavailable';}
    if(S.manifest){applyMetricLabels();if(key==='loss'&&!ranking.hidden&&comparison.hidden)refreshRanking();}if(S.src)render();
  }
  const watchReady=loadOptional('watch'),lossReady=loadOptional('loss');let suppressMapClickUntil=0;let selectionRevision=0;const selectionTask=createEvidenceTask();
  const applyMetricLabels=()=>{const ds=S.manifest?.datasets;if(!ds)return;
    const o=$('#provinceMetric').options;
    o[0].textContent=`${t('metricFossil')} · ${ds.odiac.year}`;
    o[1].textContent=`${t('metricStock')} · ${ds.cci.year}`;
    o[2].textContent=getLang()==='th'?`${t('metricNet')} · เฉลี่ย ${ds.gfw.period}`:`${t('metricNet')} · ${ds.gfw.period} mean`;
    o[3].textContent=`${t('tverMetric')} · ${registry?.data()?.snapshot?.slice(0,4)||(getLang()==='th'?'ยังไม่มีข้อมูล':'unavailable')}`.trim();o[3].disabled=!registry.data();
    o[4].textContent=S.loss?`${t('metricLoss')} · ${S.loss.meta.years.at(-5)}–${S.loss.meta.years.at(-1)}`:`${t('metricLoss')} · ${getLang()==='th'?'ข้อมูลไม่พร้อม':'unavailable'}`;o[4].disabled=!S.loss;document.querySelector('input[name=overlay][value=loss]').disabled=!S.loss;
    const overlay=document.querySelector('input[name=overlay][value=tver]');if(overlay)overlay.disabled=!registry.data();};

  const registry=initRegistry({t,fmt,getLang});
  // Optional context must never reject the landscape's operating readiness. Attach now,
  // before the independently fetched ledger finishes, to avoid an unhandled rejection.
  const registryReady=registry.ready.catch(()=>null);
  async function loadCore(){
    try{return await Promise.all([loadJSON('data/ledger/manifest.json',{validate:validLedgerManifest}),loadJSON('data/ledger/provinces.json',{validate:validProvinceLedger}),loadJSON('data/ledger/provinces.geojson',{validate:validProvinceGeometry})]);}
    catch{
      // Keep operating readiness pending while the user chooses a retry; callers do
      // not inherit a permanently rejected promise after a transient source outage.
      kpiStatus('unavailable');['#kArea','#kStock','#kNet','#kFlows'].forEach(id=>$(id).textContent='—');
      const notice=document.createElement('div');notice.className='lrow unavailable';
      const copy=document.createElement('p');copy.setAttribute('role','alert');copy.textContent=getLang()==='th'?'โหลดแหล่งข้อมูลแผนที่ไม่สำเร็จ ยังไม่มีผลคำนวณ ลองโหลดอีกครั้งได้':'Map source files could not be loaded. No result is available. Retry when ready.';
      const retry=Object.assign(document.createElement('button'),{type:'button',className:'btn small',textContent:getLang()==='th'?'ลองโหลดข้อมูลแผนที่อีกครั้ง':'Retry map sources'});retry.dataset.retryCore='';
      notice.append(copy,retry);$('#ledger').replaceChildren(notice);$('#ledgerDetails').open=true;
      if(document.body.dataset.view==='map'&&!document.body.dataset.about&&(!document.body.dataset.mode||document.body.dataset.mode==='carbon')){document.body.dataset.view='rail';document.querySelectorAll('.bottom-nav button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.tab==='carbon')));}
      await new Promise(resolve=>{retry.onclick=()=>{retry.disabled=true;copy.textContent=t('loading');resolve();};});
      return loadCore();
    }
  }
  const ready=loadCore()
    .then(([manifest,data,geo])=>{
      S.manifest=manifest;S.data=data;
      // National forest-inventory check (optional file): shown beside the map figure, never applied to it.
      loadOptional('stockYears');loadOptional('nfi');
      data.provinces.forEach(p=>byCode.set(p.pcode,p));byCode.set('TH',data.national);
      S.layer=L.geoJSON(geo,{style:()=>({color:'#f6f4ec',weight:.6,opacity:.45,fillOpacity:0}),
        onEachFeature:(f,l)=>l.on('click',()=>{if(!S.drawing&&!map.getContainer().classList.contains('measuring')&&Date.now()>suppressMapClickUntil)select({kind:'province',code:f.properties.pcode});})}).addTo(map);
      // At tablet width a panel opening or closing resizes the map; the frame must follow, or Thailand runs off its edge.
      let framedSize='';new ResizeObserver(([e])=>{const {width:w,height:h}=e.contentRect,key=`${w}:${h}`;if(key===framedSize||!w||!h)return;framedSize=key;
        if(innerWidth<768||innerWidth>1100)return;map.invalidateSize({pan:false});
        if(!comparison.hidden&&pair.some(Boolean)){framePair();return;}
        if(S.sel?.kind==='national')fitThailand();else if(S.sel?.kind==='province')S.layer.eachLayer(l=>{if(l.feature.properties.pcode===S.sel.code)map.fitBounds(l.getBounds(),{padding:[30,30],animate:false});});}).observe(map.getContainer());
      fillPlaces();select({kind:'national',code:'TH'},false,false);setOverlay('stock');fitThailand();applyMetricLabels();
      registryReady.then(()=>{applyMetricLabels();if(S.src)render();});
    });

  function fillPlaces(){
    const name=p=>getLang()==='th'?p.name_th:p.name_en,cur=$('#place').value;
    const opts=[...S.data.provinces].sort((a,b)=>name(a).localeCompare(name(b),getLang()));
    $('#place').innerHTML=`<option value="TH">${esc(t('thailand'))}</option>`+opts.map(p=>`<option value="${p.pcode}">${esc(name(p))}</option>`).join('')+`<option value="box" hidden>${esc(t('selection'))}</option>`;
    $('#place').value=S.sel?.kind==='box'||S.sel?.kind==='boundary'?'box':cur||'TH';
  }
  const placeName=p=>p.pcode==='TH'?t('verdictNational'):getLang()==='th'?p.name_th:p.name_en;

  async function loadGrid(){
    if(S.grid)return S.grid;
    S.gridPromise??=loadBinary('data/ledger/grid.bin',{validate:b=>{readGrid(b,S.manifest.grid);return true;}}).then(b=>S.grid=readGrid(b,S.manifest.grid)).catch(error=>{S.gridPromise=null;throw error;});
    return S.gridPromise;
  }

  // user=false for the default selection made when data arrive: it must not pull the reader off another tab.
  async function select(sel,fit=true,user=true){
    if(!S.data||!S.manifest){message(getLang()==='th'?'ข้อมูลแผนที่ยังไม่พร้อม กดลองโหลดข้อมูลแผนที่อีกครั้ง แล้วเลือกพื้นที่ใหม่':'Map sources are not ready. Retry map data, then select the area again.');return false;}
    const revision=++selectionRevision;selectionTask.cancel();if(user)onSelect();S.sel=sel;closeRanking();if(S.shape){map.removeLayer(S.shape);S.shape=null;}
    if(user){const ms=$('#mapStatus');if(ms)ms.textContent='';}
    styleProvinces();
    // At tablet width the map stays beside the panel, so the view changes before the fit, or the fit frames the wrong size.
    if(user&&innerWidth>=768&&innerWidth<=1100&&sel.kind!=='national'){document.body.dataset.view='rail';document.querySelectorAll('.bottom-nav button').forEach(e=>e.setAttribute('aria-pressed',String(e.dataset.tab==='carbon')));map.invalidateSize();}
    if(sel.kind==='province'||sel.kind==='national'){
      S.src=byCode.get(sel.code);$('#place').value=sel.code;
      if(fit){if(sel.kind==='national')fitThailand();else S.layer.eachLayer(l=>{if(l.feature.properties.pcode===sel.code)map.fitBounds(l.getBounds(),{padding:[30,30]});});}
    }else{
      kpiStatus('pending');$('#place').value='box';S.src=null;$('#calculationTrace').textContent=t('loading');$('#ledger').replaceChildren();$('#kStock').textContent=t('loading');$('#kNet').textContent=$('#kFlows').textContent='—';
      $('#kArea').textContent='—';['#kAreaHint','#kStockHint','#kNetHint','#kFlowsHint'].forEach(id=>$(id).textContent=t('loading'));$('#carbonVerdict').textContent=t('loading');$('#selectionName').textContent=$('#mapLabel').textContent=getLang()==='th'?'พื้นที่ที่เลือก':'Selected area';
      let grid,selectionResult;
      try{grid=await loadGrid();if(revision!==selectionRevision)return;selectionResult=sel.box?sumSelection(grid,{box:sel.box}):await selectionTask.run('landscape',{grid,selection:{polygons:sel.polygons}});}catch(error){
        if(revision!==selectionRevision)return;
        kpiStatus('unavailable');$('#kStock').textContent='—';['#kAreaHint','#kStockHint','#kNetHint','#kFlowsHint'].forEach(id=>$(id).textContent='—');$('#carbonVerdict').textContent=getLang()==='th'?'ข้อมูลพื้นที่ไม่พร้อม':'Area data unavailable';
        const msg=getLang()==='th'?'ข้อมูลพื้นที่หรือการคำนวณยังไม่พร้อม ลองอีกครั้งได้':'Area data or calculation is unavailable. No selection result is available. You can retry.';
        $('#calculationTrace').textContent=msg;
        const retry=Object.assign(document.createElement('button'),{type:'button',className:'btn small',textContent:getLang()==='th'?'ลองโหลดพื้นที่อีกครั้ง':'Retry area data'});
        retry.dataset.retryGrid='';retry.onclick=()=>select(sel,fit,false);$('#calculationTrace').append(' ',retry);
        // Also show in map view via mapStatus
        const mapStatus=$('#mapStatus');
        if(mapStatus){mapStatus.textContent=msg;mapStatus.append(' ');mapStatus.append(retry.cloneNode(true));mapStatus.querySelector('button').onclick=()=>select(sel,fit,false);showMapWhole();}
        return;
      }
      const {totals,cells}=selectionResult;
      if(revision!==selectionRevision)return;S.src={...totals,cells,pcode:null};
      S.shape=(sel.box?L.rectangle([[sel.box.south,sel.box.west],[sel.box.north,sel.box.east]]):L.geoJSON(sel.geojson)).setStyle({color:'#ffcc00',weight:3,fillOpacity:.08,interactive:false}).addTo(map);
      if(fit&&sel.kind==='boundary')map.fitBounds(S.shape.getBounds(),{padding:[30,30]});
    }
    const ms=$('#mapStatus');if(ms)ms.textContent='';
    render();if(innerWidth<=1100&&sel.kind!=='national'){document.body.dataset.view='rail';document.querySelectorAll('.bottom-nav button').forEach(e=>e.setAttribute('aria-pressed',String(e.dataset.tab==='carbon')));}
  }

  function rowsFor(){
    const s=S.src,side=S.sel.kind==='box'?boxSideKm(S.sel.box):S.sel.kind==='boundary'?Math.min(boxSideKm(bboxOf(S.sel.polygons)),Math.sqrt(S.src.area_ha||0)/10):null;
    return ledgerRows(s,S.manifest.datasets,{minSideKm:side});
  }
  const num=(v,d=0)=>v==null?'—':fmt(v,d);
  const big=v=>v==null?'—':Math.abs(v)>=1e6?`${fmt(v/1e6,2)} M`:fmt(v,0);

  // Frame Thailand in the part of the map no instrument covers. A fixed centre and zoom put the
  // legend on Chiang Rai on a phone: the country's most forested corner, under its own key.
  function fitThailand(){
    const m=map.getContainer().getBoundingClientRect(),box=q=>{const e=document.querySelector(q);return e?.getClientRects().length?e.getBoundingClientRect():null};
    // ponytail: only the legend is cleared; the caption sits over the Andaman Sea at this framing.
    const k=box('.overlay-legend');
    map.fitBounds([[5.6,97.3],[20.5,105.7]],{paddingTopLeft:[8,k?Math.max(8,k.bottom-m.top+8):8],paddingBottomRight:[8,8],animate:false});
  }
  function render(){
    if(!S.src)return;
    const s=S.src;S.rows=rowsFor();const r=id=>S.rows.find(x=>x.id===id);
    if(onState)onState({kind:S.sel.kind,code:S.sel.code,box:S.sel.box,polygons:S.sel.polygons,geojson:S.sel.geojson});
    const stock=r('stock_forest'),rem=r('forest_removals'),em=r('forest_emissions');
    kpiStatus('ready');$('#kStock').dataset.status=stock?.tooCoarse||stock?.value==null?'unavailable':'ready';$('#kNet').dataset.status=r('forest_net')?.value==null?'unavailable':'ready';$('#kFlows').dataset.status=rem?'ready':'unavailable';
    $('#kArea').replaceChildren(`${big(s.area_ha)} `,Object.assign(document.createElement('span'),{className:'unit',textContent:t('ha')}));
    $('#kAreaHint').textContent=s.cells!=null?t('boxHint').replace('{c}',fmt(s.cells)):t('forestShare').replace('{f}',fmt(100*s.forest_area_ha/s.area_ha,1));
    // Satellite tree cover is not Thailand's official forest statistic; the strip says tree cover, the title says why.
    $('#kAreaHint').title=s.cells!=null?'':t('treeCoverNote');
    $('#kStock').textContent=stock?.tooCoarse?'—':big(stock?.value);
    const pct=b=>fmt(100*(b[1]-stock.value)/stock.value,b[1]-stock.value<.01*stock.value?2:0);
    $('#kStockHint').textContent=stock?.tooCoarse?t('tooCoarseGrid'):stock?.value!=null&&stock.value>0?`${S.manifest.datasets.cci.year} · ${stock.central?`±${pct(stock.central)}–${pct(stock.conservative)}%`:`±${pct(stock.optimistic)}–${pct(stock.conservative)}%`} · CCI ${S.manifest.datasets.cci.version}`:'—';
    // The strip shows the range from the central band to its ceiling, one line at every width; the title and the ledger name all three.
    $('#kStockHint').title=stock?.central?`${t('band')} ±${pct(stock.central)}% · ${t('bandSpan')} ±${pct(stock.optimistic)}–${pct(stock.conservative)}%`:'';
    // The answer first: is this forest a net sink or a net source? Removals and emissions are its two parts.
    const net=r('forest_net'),gfwTag=`GFW ${S.manifest.datasets.gfw.version.split(' ')[0]} · ${S.manifest.datasets.gfw.period}`;
    // The net and its two parts share one unit, so the three compare at a glance.
    // Once any figure in the strip reaches a million, every figure is in millions; a small one keeps two significant digits.
    const loc=getLang()==='th'?'th-TH':'en-GB',oneDp=new Intl.NumberFormat(loc,{minimumFractionDigits:1,maximumFractionDigits:1}),sig2=new Intl.NumberFormat(loc,{maximumSignificantDigits:2});
    const mega=Math.max(Math.abs(stock?.tooCoarse?0:stock?.value||0),Math.abs(rem?.value||0),Math.abs(em?.value||0))>=1e6;
    const part=v=>!mega?fmt(v,0):Math.abs(v)>=1e6?oneDp.format(v/1e6):sig2.format(v/1e6);
    $('#kNet').textContent=net?.value==null?'—':!mega?fmt(net.value,0):`${Math.abs(net.value)>=1e6?fmt(net.value/1e6,2):sig2.format(net.value/1e6)} M`;
    // A bare minus can read as a loss, so the label line itself names the sign.
    const netLabel=net?.value==null?'kNet':net.value<0?'netSink':net.value>0?'netSource':'provincePairZero';
    $('.kpis [data-i18n=kNet]').textContent=netLabel==='kNet'?t(netLabel):`${t(netLabel)} · tCO₂e/${getLang()==='th'?'ปี':'yr'}`;
    $('#kNetHint').textContent=net?.value!=null?t('gfwAverage').replace('{p}',S.manifest.datasets.gfw.period):t(s.pcode?'provincePairMissing':'gridNotIngested').split('.')[0];
    if(rem){const token=(value,suffix='')=>Object.assign(document.createElement('span'),{className:'numeric-token',textContent:part(value)+suffix});$('#kFlows').replaceChildren(token(rem.value),'\u2009/\u2009',token(em.value,mega?' M':''));}else $('#kFlows').textContent='—';
    $('#kFlowsHint').textContent=rem?gfwTag:t('gridNotIngested').split('.')[0];
    $('#carbonVerdict').textContent=rem?t('verdictLine').replace('{n}',placeName(s)).replace('{r}',big(rem.value)).replace('{e}',big(em.value)):!s.area_ha?t('emptySelection'):stock?.tooCoarse?t('tooCoarseGrid'):t('verdictBox').replace('{s}',big(stock?.value));
    $('#ledger').innerHTML=ledgerHTML(s);
    const pcode=s.pcode||(S.sel.kind==='national'?'TH':null);
    if(pcode&&watchData){$('#ledger').insertAdjacentHTML('beforeend',renderForestWatch(watchData,pcode,{lang:getLang(),fmt,esc,provinces:S.data.provinces}));
      $('#ledger').querySelectorAll('[data-watch-province]').forEach(b=>b.onclick=()=>select({kind:'province',code:b.dataset.watchProvince}));}
    else $('#ledger').insertAdjacentHTML('beforeend',`<p class="hint watch-status">${getLang()==='th'?'เฝ้าดูป่า GFW: ':'GFW Forest Watch: '}${pcode?(watchStatus==='loading'?t('loading'):(getLang()==='th'?'ข้อมูลไม่พร้อมใช้งาน':'snapshot unavailable')):(getLang()==='th'?'มีเฉพาะระดับจังหวัดและประเทศ ไม่จัดสรรยอดจังหวัดให้แปลง':'province and national context only; no parcel allocation')}</p>`);
    const tverHTML=registry.section(pcode);
    if(tverHTML)$('#ledger').insertAdjacentHTML('beforeend',tverHTML);
    if(S.sel.kind==='national'){const bars=digestBars();if(bars)$('#ledger').insertAdjacentHTML('beforeend',bars);}
    $('#ledger').insertAdjacentHTML('beforeend',sourceHealthHTML({manifest:S.manifest,status:optionalStatus,paths:optionalPaths,resourceStatus,watch:watchData,registry:registry.data(),lang:getLang(),esc}));
    watchAnswer();
    $('#ledger').querySelectorAll('[data-retry-source]').forEach(button=>button.onclick=()=>loadOptional(button.dataset.retrySource));
    const retryRegistry=$('#ledger [data-retry-registry]');if(retryRegistry)retryRegistry.onclick=()=>{retryRegistry.disabled=true;registry.retry().then(()=>{applyMetricLabels();render();}).catch(()=>render());};
    $('#selectionName').textContent=S.sel.kind==='province'||S.sel.kind==='national'?placeName(s):getLang()==='th'?'พื้นที่ที่เลือก':'Selected area';
    updateMapLabel();
    $('#calculationTrace').innerHTML=renderCalculations({src:s,rows:S.rows,datasets:S.manifest.datasets,conv:S.manifest.conversion,t,fmt,esc,getLang,nfi:S.nfi})+(s.area_ha?lossHTML({data:S.loss,code:S.sel.kind==='national'?'TH':S.sel.kind==='province'?S.sel.code:null,lang:getLang(),fmt,esc})+stockHTML({data:S.stockYears,code:S.sel.kind==='national'?'TH':S.sel.kind==='province'?S.sel.code:null,lang:getLang(),fmt,esc,toCo2e:S.manifest.conversion.agb_to_co2e}):'');
    if(!$('#provinceBrowser').hidden)renderProvinces();
  }

  function line(label,value,unit,meta,note,cls=''){
    return `<div class="lrow ${cls}"><div class="lhead"><span>${esc(label)}</span><b>${value}</b><small>${esc(unit)}</small></div>${meta?`<p class="lmeta">${esc(meta)}</p>`:''}${note?`<p class="hint">${esc(note)}</p>`:''}</div>`;
  }
  const dsMeta=d=>[d.name,d.version,d.year||d.period,d.resolution].filter(Boolean).join(' · ');

  function ledgerHTML(s){
    const r=id=>S.rows.find(x=>x.id===id),ds=S.manifest.datasets,h=[];
    const sf=r('stock_forest'),sa=r('stock_all');
    h.push(`<h3 class="lside">${esc(t('absorbSide'))}</h3>`);
    if(sf&&sf.tooCoarse)h.push(line(t('rStockForest'),'—','tCO₂e',dsMeta(ds.cci),t('tooCoarseGrid'),'unavailable'));
    else if(sf&&sf.value!=null)h.push(line(t('rStockForest'),big(sf.value),'tCO₂e',dsMeta(ds.cci)+' · '+dsMeta(ds.fnf),'',`verdict-row`)+
(S.nfi?`<p class="hint nfi-note">${esc(t('nfiNote').replace('{r}',fmt(S.nfi.comparison.mean_ratio_map_over_nfi,1)))}</p>`:'')+
      `<p class="band">${esc(t('band'))}: ${sf.central?`<b>${big(sf.central[0])}–${big(sf.central[1])}</b> <small>${esc(t('bandBlock'))}</small><br>`:''}${big(sf.optimistic[0])}–${big(sf.optimistic[1])} <small>${esc(t('bandOpt'))}</small><br>${big(sf.conservative[0])}–${big(sf.conservative[1])} <small>${esc(t('bandCons'))}</small></p><p class="hint">${esc(t('bandNote'))}</p>`);
    if(sa&&!sa.tooCoarse)h.push(line(t('rStockAll'),big(sa.value),'tCO₂e',dsMeta(ds.cci)));
    const rem=r('forest_removals'),em=r('forest_emissions'),net=r('forest_net'),fl=r('forest_flux');
    if(rem)h.push(line(t('rRemovals'),big(rem.value),'tCO₂e/yr',dsMeta(ds.gfw),t('gfwNote')));
    if(fl)h.push(line(t('rFlux'),'—','tCO₂e/yr',dsMeta(ds.gfw),t('gridNotIngested'),'unavailable'));
    h.push(`<h3 class="lside">${esc(t('emitSide'))}</h3>`);
    if(em)h.push(line(t('rEmissions'),big(em.value),'tCO₂e/yr',dsMeta(ds.gfw)));
    if(net)h.push(line(t('rNet'),big(net.value),'tCO₂e/yr','GFW',net.value==null?t('provincePairMissing'):net.value<0?t('provincePairSink'):'',net.value==null?'unavailable':''));
    const nat=S.data?.national;
    if(net?.value!=null&&nat&&nat.gfw_net_mg_co2e!=null&&nat.area_ha&&s.area_ha){
      const selPerHa=s.gfw_net_mg_co2e/s.area_ha;const natPerHa=nat.gfw_net_mg_co2e/nat.area_ha;
      const diff=selPerHa-natPerHa;
      h.push(`<p class="hint">${t('refFlux')}: ${fmt(diff>=0?'+':'')}${fmt(diff,2)} ${t('perHa')} ${esc(t('refVsNational'))} (${fmt(natPerHa,2)} ${t('perHa')})</p>`);
    }
    const fire=r('fire');
    if(fire)h.push(line(t('rFire'),fire.tooCoarse?'—':big(fire.value),'tCO₂/yr',dsMeta(ds.gfed),fire.tooCoarse?t('tooCoarse'):t('fireNote'),fire.tooCoarse?'unavailable':'')+(fire.tooCoarse||fire.value==null?'':fireCharts(s)));
    const fos=r('fossil');
    if(fos)h.push(line(t('rFossil'),fos.tooCoarse?'—':big(fos.value),'tCO₂/yr',dsMeta(ds.odiac),fos.tooCoarse?t('tooCoarse'):t('fossilNote'),fos.tooCoarse?'unavailable':''));
    if(s.climatetrace_2024||s.btr1_2022||(S.nfi&&s.pcode==='TH'))h.push(`<h3 class="lside">${esc(t('crossSide'))}</h3>`);
    const ct=s.climatetrace_2024;
    if(ct)h.push(`<div class="lrow"><p class="lmeta">${esc(t('ctTitle'))}</p><dl class="cross"><dt>${esc(t('ctFires'))}</dt><dd>${big(ct['forest-land-fires'])}</dd><dt>${esc(t('ctClearing'))}</dt><dd>${big(ct['forest-land-clearing'])}</dd><dt>${esc(t('ctNet'))}</dt><dd>${big(ct['net-forest-land'])}</dd></dl></div>`);
    const nfi=S.nfi&&s.pcode==='TH'?S.nfi:null;
    if(nfi)h.push(`<div class="lrow"><p class="lmeta">${esc(t('nfiTitle'))}</p><dl class="cross"><dt>${esc(t('nfiStock'))}</dt><dd>${big(nfi.nfi.national.carbon_stock_tco2e)} ± ${big(nfi.nfi.national.carbon_stock_ci95_tco2e)} (${big(nfi.nfi.national_allometry_corrected.carbon_stock_tco2e)})</dd><dt>${esc(t('nfiArea'))}</dt><dd>${big(nfi.nfi.national.forest_area_ha)} / ${big(nfi.map.forest_area_ha)}</dd><dt>${esc(t('nfiMean'))}</dt><dd>${fmt(nfi.nfi.national.agb_mean_t_ha,1)} / ${fmt(nfi.map.agb_mean_t_ha,1)}</dd></dl><p class="hint">${esc(t('nfiExplain').replace('{d}',fmt(nfi.comparison.implied_agb_t_ha_of_extra_tree_cover_if_map_unbiased_on_nfi_forest,0)).replace('{da}',fmt(nfi.comparison.allometry_corrected.implied_agb_t_ha_of_extra_tree_cover,0)))}</p></div>`);
    const b=s.btr1_2022;
    if(b)h.push(`<div class="lrow"><p class="lmeta">${esc(t('btrTitle'))}</p><dl class="cross"><dt>${esc(t('btrForest'))}</dt><dd>${big(b.forest_remaining_emissions*1e3)} / ${big(b.forest_remaining_removals*1e3)} / ${big(b.forest_remaining_net*1e3)}</dd><dt>${esc(t('btrConv'))}</dt><dd>${big(b.land_to_cropland*1e3)}</dd><dt>${esc(t('btrCrop'))}</dt><dd>${big(b.cropland_remaining_net*1e3)}</dd><dt>${esc(t('btrTotal'))}</dt><dd>${big(b.lulucf_net*1e3)}</dd></dl><p class="hint">${esc(t('btrNote'))}</p></div>`);
    return h.join('');
  }

  function fireCharts(s){
    if(!s.fire_c_t_monthly)return '';
    const m=s.fire_c_t_monthly,max=Math.max(...m,1e-9),months=getLang()==='th'?['ม.ค.','ก.พ.','มี.ค.','เม.ย.','พ.ค.','มิ.ย.','ก.ค.','ส.ค.','ก.ย.','ต.ค.','พ.ย.','ธ.ค.']:['J','F','M','A','M','J','J','A','S','O','N','D'];
    const bars=m.map((v,i)=>`<div class="bar${i>=1&&i<=3?' season':''}" title="${esc(months[i])}: ${fmt(v,0)} t C"><i style="height:${(100*v/max).toFixed(1)}%"></i><span>${esc(months[i])}</span></div>`).join('');
    const g=s.fire_c_t_groups,total=Object.values(g).reduce((a,b)=>a+b,0)||1;
    const groups=GROUP_ORDER.filter(k=>g[k]>0).map(k=>`<div class="share"><span>${esc(t('g_'+k))}</span><i style="width:${(100*g[k]/total).toFixed(1)}%"></i><b>${fmt(100*g[k]/total,1)}%</b></div>`).join('');
    const table=m.map((v,i)=>`<tr><td>${esc(months[i])}</td><td>${fmt(v,0)}</td></tr>`).join('');
    return `<figure class="fire-chart"><figcaption>${esc(t('fireMonthly'))} · <span class="season-key">${esc(t('season'))}</span></figcaption><div class="bars" role="img" aria-label="${esc(t('fireMonthly'))}">${bars}</div><details><summary>${getLang()==='th'?'ตารางข้อมูล':'Data table'}</summary><table>${table}</table></details></figure><figure class="fire-share"><figcaption>${esc(t('fireByGroup'))}</figcaption>${groups}<p class="hint">${esc(t('defNote'))}</p></figure>`;
  }

  // ---- drawing a box: pointer events, touch-friendly; map panning paused while drawing ----
  const box={start:null,rect:null,pointer:null,second:false};
  // The page cannot be scrolled by touch while drawing, so the whole map has to be on screen first.
  const showMapWhole=()=>{if(innerWidth<=1100&&document.body.dataset.view==='map')$('.map-wrap').scrollIntoView({block:'nearest'});};
  function setDrawing(on){
    if(on&&map.getContainer().classList.contains('measuring'))document.getElementById('measureDone').click();
    S.drawing=on;$('#drawBox').setAttribute('aria-pressed',String(on));$('#drawBox').textContent=t(on?'drawing':'drawBox');$('#pickArea').setAttribute('aria-pressed',String(on));$('#drawHint').hidden=!on;$('#drawPrompt').hidden=!on;
    map.getContainer().classList.toggle('drawing',on);on?map.dragging.disable():map.dragging.enable();
    if(on){onSelect();closeRanking();document.body.dataset.view='map';delete document.body.dataset.layers;map.invalidateSize();showMapWhole();loadGrid().catch(()=>{});}
    else{box.start=null;box.rect?.remove();box.rect=null;box.pointer=null;}
  }
  const el=map.getContainer();
  // The click a browser sends after the finger lifts belongs to the drawing, not to whatever control reappears under it.
  el.addEventListener('click',e=>{if(Date.now()<suppressMapClickUntil){e.stopPropagation();e.preventDefault();}},true);
  el.addEventListener('pointerdown',e=>{if(!S.drawing||e.target.closest('.leaflet-control'))return;e.preventDefault();el.setPointerCapture(e.pointerId);box.pointer={x:e.clientX,y:e.clientY};box.second=!!box.start;if(!box.start){box.start=map.mouseEventToLatLng(e);box.rect=L.rectangle([box.start,box.start],{color:'#ffcc00',weight:2,dashArray:'4 4',fillOpacity:.05,interactive:false}).addTo(map);}});
  el.addEventListener('pointermove',e=>{if(S.drawing&&box.start)box.rect.setBounds([box.start,map.mouseEventToLatLng(e)]);});
  el.addEventListener('pointerup',e=>{
    if(!S.drawing||!box.start||!box.pointer)return;
    const moved=Math.hypot(e.clientX-box.pointer.x,e.clientY-box.pointer.y)>5;
    if(!moved&&!box.second){box.pointer=null;return;}
    const end=map.mouseEventToLatLng(e),a=box.start;
    const b={west:Math.min(a.lng,end.lng),east:Math.max(a.lng,end.lng),south:Math.min(a.lat,end.lat),north:Math.max(a.lat,end.lat)};
    suppressMapClickUntil=Date.now()+400;setDrawing(false);if(b.east-b.west<1e-4||b.north-b.south<1e-4)return;
    select({kind:'box',box:b}).catch(err=>message(String(err.message||err)));
  });
  el.addEventListener('pointercancel',()=>setDrawing(false));
  document.addEventListener('keydown',e=>{if(e.key==='Escape')setDrawing(false);});
  $('#drawBox').onclick=()=>setDrawing(!S.drawing);
  $('#cancelDraw').onclick=()=>setDrawing(false);
  $('#pickArea').onclick=()=>ready.then(()=>setDrawing(!S.drawing));
  // Centralised view switch: every action that shows the map also keeps the bottom-nav button
  // aria-pressed in agreement with the visible pane. The F05 audit caught that layers and
  // drawing left the bottom-nav button stuck on a different view from the actual visible pane.
  const setView=(view,tab)=>{
    document.body.dataset.view=view;
    document.querySelectorAll('.bottom-nav button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.view===view&&(view!=='rail'||b.dataset.tab===tab))));
  };
  $('#moreLayers').onclick=()=>{document.body.dataset.layers=document.body.dataset.layers==='open'?'closed':'open';$('#layerMore').open=true;setView('map');map.invalidateSize();};
  const showMap=()=>{onSelect();closeRanking();setView('map');map.invalidateSize();};
  $('#showVegetation').onclick=()=>ready.then(()=>{showMap();document.querySelector('input[name=overlay][value=fnf]').checked=true;setOverlay('fnf');});
  $('#showAerosol').onclick=()=>{showMap();document.body.dataset.layers='open';$('#layerMore').open=true;$('#atmos').value=$('#atmos').value==='aod'?'':'aod';$('#atmosDate').value='';setAtmos();};
  function renderProvinces(){
    const metric=$('#provinceMetric').value,ds=S.manifest.datasets;
    const isTver=metric==='tver',isLoss=metric==='loss';
    const lossOf=p=>lossFigures(S.loss.provinces[p.pcode],S.loss.meta.years);
    if(isLoss&&!S.loss){$('#provinceRanking').textContent='';return;}
    if(isLoss){const lang=getLang(),rows=S.data.provinces.map(p=>[p,lossOf(p)]).sort((a,b)=>b[1].rate-a[1].rate);
      const trend=f=>f.prior?`${f.recent>=f.prior?'▲':'▼'}${fmt(Math.abs(100*(f.recent-f.prior)/f.prior),0)}%`:'—';
      $('#provinceRanking').innerHTML=`<p class="hint">${esc(t('lossRankNote'))}</p>`+rows.map(([p,f])=>`<button class="province-row" data-province="${p.pcode}"><span>${esc(placeName(p))}</span><b>${f.rate.toFixed(2)}%</b><small>${fmt(f.recent,0)} ${lang==='th'?'เฮกตาร์/ปี':'ha/yr'} · ${trend(f)} · ${esc(driverName(f.topDriver[0],lang))} ${fmt(100*f.topDriver[1],0)}%</small></button>`).join('');
      $('#provinceRanking').querySelectorAll('button').forEach(b=>b.onclick=()=>select({kind:'province',code:b.dataset.province}));return;}
    const value=isTver?(p)=>registry.data()?.provinces?.[p.pcode]?.projects??null
      :metric==='stock'?p=>p.forest_agb_mg*S.manifest.conversion.agb_to_co2e
      :metric==='net'?p=>annualForestNet(p,ds.gfw)
      :p=>p.fossil_c_t*44/12;
    const unit=isTver?'projects':metric==='stock'?'tCO₂e':metric==='net'?'tCO₂e / yr':'tCO₂ / yr';
    const source=isTver?`TGO T-VER · FOR&AGR · ${registry.data()?.snapshot?.slice(0,10)||''}`
      :metric==='stock'?`CCI + JAXA · ${ds.cci.year}`
      :metric==='net'?`GFW · ${ds.gfw.period}`
      :`${ds.odiac.version} · ${ds.odiac.year}`;
    const fmtVal=v=>v===null?'—':isTver?fmt(v,0):fmt(v/1e6,2)+' M';
    $('#provinceRanking').innerHTML=[...S.data.provinces].sort((a,b)=>(value(b)??-Infinity)-(value(a)??-Infinity)).map(p=>`<button class="province-row" data-province="${p.pcode}"><span>${esc(placeName(p))}</span><b>${fmtVal(value(p))}</b><small>${unit} · ${source} · ${esc(t('globalRef'))}</small></button>`).join('');
    $('#provinceRanking').querySelectorAll('button').forEach(b=>b.onclick=()=>select({kind:'province',code:b.dataset.province}));
  }
  // One answer per screen: while the Forest Watch alert area is on screen it is that answer, and
  // the national figure steps down to support. It follows what is visible, so every route in or
  // out (tabs, map, ranking, closing the panel, scrolling) hands the rank over without its own rule.
  function rankAnswer(area,shown){
    $('#kNet').dataset.rank=shown?'2':'1';
    if(shown)area.dataset.rank='1';else if(area)delete area.dataset.rank;
  }
  const watchSeen=new IntersectionObserver(seen=>{const {target,isIntersecting}=seen.at(-1);rankAnswer(target,isIntersecting);});
  // Each render rebuilds the panel, so the new figure is watched and the old one dropped.
  function watchAnswer(){watchSeen.disconnect();const area=$('#watchArea');if(area)watchSeen.observe(area);else rankAnswer(null,false);}
  $('#openForestWatch').onclick=()=>Promise.all([ready,watchReady]).then(()=>{
    setDrawing(false);
    onSelect();
    closeRanking();
    setView('rail','carbon');
    if(S.src)render();
    $('#ledgerDetails').open=true;
    ($('#ledger .forest-watch')||$('#ledger .watch-status'))?.scrollIntoView({block:'start'});
  });
  function showOverlay(kind){
    document.querySelector(`input[name=overlay][value=${kind}]`).checked=true;
    setOverlay(kind);
  }
  function refreshRanking(){
    const metric=$('#provinceMetric').value;
    const unavailable=(metric==='tver'&&!registry.data())||(metric==='loss'&&!S.loss);
    const notes={fossil:'rankBoundaries',stock:'rankStockDensity',net:'rankNetDensity'};
    const note=unavailable?'rankLayerUnavailable':notes[metric];
    $('#provinceMapNote').textContent=note?t(note):'';
    renderProvinces();
    const layer=unavailable?'none':RANK_LAYERS[metric];
    if(S.overlayKind!==layer)showOverlay(layer);
  }
  function closeRanking(restore=true){
    if(ranking.hidden)return;
    if(!comparison.hidden)onComparison(null);
    ranking.hidden=true;
    comparison.hidden=true;
    $('#provinceRankControls').hidden=false;
    delete document.body.dataset.provinces;
    if(restore&&previousRankLayer&&S.overlayKind!==previousRankLayer)showOverlay(previousRankLayer);
    else styleProvinces();
    previousRankLayer=null;
    updateMapLabel();
    if(map.getContainer().clientWidth)map.invalidateSize({pan:false});
  }
  const openRanking=(metric,focus=true)=>ready.then(()=>{
    if(ranking.hidden)previousRankLayer=S.overlayKind;
    setDrawing(false);
    onSelect();
    onOpenRanking();
    ranking.hidden=false;
    comparison.hidden=true;
    $('#provinceRankControls').hidden=false;
    document.body.dataset.provinces='open';
    setView('rail','carbon');
    if(metric)$('#provinceMetric').value=metric;
    refreshRanking();
    styleProvinces();
    updateMapLabel();
    $('#tabBody').scrollTop=0;
    if(focus)$('#provinceMetric').focus({preventScroll:true});
  });
  $('#exploreProvinces').onclick=()=>openRanking();
  $('#calculationTrace').addEventListener('click',e=>{if(e.target.closest('[data-loss-rank]'))openRanking('loss');});
  $('#provinceMetric').onchange=refreshRanking;
  document.addEventListener('langchange',()=>{
    applyMetricLabels();
    if(!ranking.hidden){
      if(comparison.hidden)refreshRanking();
      else renderProvinceComparison();
    }
  });
  $('#closeProvinces').onclick=()=>{closeRanking();$('#tabBody').focus();};

  function updateMapLabel(){
    const names=comparison.hidden?[]:pair.filter(Boolean).map(code=>placeName(byCode.get(code)));
    $('#mapLabel').textContent=names.length?names.join(' / '):$('#selectionName').textContent;
  }
  function framePair(){
    map.invalidateSize({pan:false});
    const bounds=L.latLngBounds();
    S.layer.eachLayer(layer=>{
      if(pair.includes(layer.feature.properties.pcode))bounds.extend(layer.getBounds());
    });
    if(!bounds.isValid())return;
    const frame=map.getContainer().getBoundingClientRect();
    const legend=$('#overlayLegend').getBoundingClientRect();
    const caption=$('.map-caption').getBoundingClientRect();
    map.fitBounds(bounds,{
      paddingTopLeft:[24,Math.max(24,legend.bottom-frame.top+8)],
      paddingBottomRight:[24,Math.max(24,frame.bottom-caption.top+8)],
      animate:false,
    });
  }
  function renderProvinceComparison({announce=false,frame=false}={}){
    const gfw=S.manifest.datasets.gfw;
    const provinces=[...S.data.provinces].sort((a,b)=>placeName(a).localeCompare(placeName(b),getLang()));
    pairSelects.forEach((select,index)=>{
      select.innerHTML=`<option value="">${esc(t('provinceChoose'))}</option>`+provinces.map(province=>
        `<option value="${province.pcode}"${province.pcode===pair[1-index]?' disabled':''}>${esc(placeName(province))}</option>`
      ).join('');
      select.value=pair[index];
      select.nextElementSibling.textContent=select.selectedOptions[0]?.textContent||'';
    });
    const complete=pair.every(Boolean);
    $('#provincePairHelp').textContent=t(invalidPair?'provincePairInvalid':'provincePairHelp');
    $('#provincePairHelp').hidden=complete;
    $('#provinceComparisonResult').hidden=!complete;
    $('#provincePairRows').innerHTML=complete?pair.map(code=>{
      const province=byCode.get(code),net=annualForestNet(province,gfw);
      const result=net===null?'provincePairMissing':net<0?'provincePairSink':net>0?'provincePairEmitter':'provincePairZero';
      const millions=net===null?null:Math.abs(net)/1e6;
      const precision=millions>0&&millions<.01?{maximumSignificantDigits:2}:{minimumFractionDigits:2,maximumFractionDigits:2};
      const rounded=new Intl.NumberFormat(getLang(),precision).format(millions);
      const value=net===null?'—':`${net<0?'−':net>0?'+':''}${rounded}`;
      return `<tr><th scope="row"><button type="button" class="province-pair-detail" data-pair-province="${code}">${esc(placeName(province))}</button></th><td><b>${esc(value)}</b><small>${esc(t(result))}</small></td></tr>`;
    }).join(''):'';
    $('#provincePairSource').textContent=`Global Forest Watch · ${gfw.version} · ${gfw.period} · ${t('provincePairPeriod')}`;
    const mismatch=sharedVersion&&sharedVersion!==gfw.version;
    $('#provincePairVersion').hidden=!mismatch;
    $('#provincePairVersion').textContent=mismatch?t('provincePairVersion').replace('{shared}',sharedVersion).replace('{current}',gfw.version):'';
    $('#copyProvincePair').textContent=t('provincePairCopy');
    $('#provincePairLink').hidden=true;
    $('#provincePairMethod').href=`bible.html?lang=${getLang()}#forest-flux`;
    $('#provincePairStatus').textContent=announce&&complete?t('provincePairUpdated'):'';
    updateMapLabel();
    styleProvinces();
    if(frame&&map.getContainer().clientWidth)framePair();
  }
  function showComparison(){
    comparison.hidden=false;
    $('#provinceRankControls').hidden=true;
    showOverlay('flux');
    renderProvinceComparison({frame:true});
  }
  function comparisonState(){
    return pair.every(Boolean)?{pair:[...pair],version:sharedVersion||S.manifest.datasets.gfw.version}:null;
  }
  async function restoreComparison({pair:codes,version}){
    await openRanking('net',false);
    invalidPair=!version||codes[0]===codes[1]||!codes.every(code=>/^TH\d{2}$/.test(code)&&byCode.has(code));
    pair=invalidPair?['','']:codes;
    sharedVersion=invalidPair?null:version;
    showComparison();
  }
  $('#startProvinceComparison').onclick=()=>{
    if(pair.every(code=>!code)&&S.sel?.kind==='province')pair[0]=S.sel.code;
    showComparison();
    onComparison(comparisonState());
    (pair[0]?pairSelects[1]:pairSelects[0]).focus();
  };
  $('#backToProvinceRanking').onclick=()=>{
    onComparison(null);
    comparison.hidden=true;
    $('#provinceRankControls').hidden=false;
    refreshRanking();
    updateMapLabel();
    styleProvinces();
    $('#startProvinceComparison').focus();
  };
  pairSelects.forEach((select,index)=>select.onchange=()=>{
    pair[index]=select.value;
    sharedVersion=null;
    invalidPair=false;
    renderProvinceComparison({announce:true,frame:true});
    onComparison(comparisonState());
  });
  $('#swapProvincePair').onclick=()=>{pair.reverse();renderProvinceComparison({announce:true});onComparison(comparisonState());};
  $('#copyProvincePair').onclick=async()=>{
    const url=onComparison(comparisonState());
    if(!url)return;
    try{
      await navigator.clipboard.writeText(url);
      $('#copyProvincePair').textContent=t('provincePairCopied');
      $('#provincePairStatus').textContent=t('provincePairCopied');
    }catch{
      const fallback=$('#provincePairLink'),input=fallback.querySelector('input');
      fallback.hidden=false;
      input.value=url;
      input.focus();
      input.select();
    }
  };
  $('#showProvincePairMap').onclick=()=>{
    setView('map');
    framePair();
    map.getContainer().focus({preventScroll:true});
  };
  $('#provincePairRows').onclick=e=>{
    const button=e.target.closest('[data-pair-province]');
    if(button)select({kind:'province',code:button.dataset.pairProvince}).then(()=>$('#tabBody').focus());
  };
  $('#printProvincePair').onclick=()=>window.print();
  $('#nationalView').onclick=()=>select({kind:'national',code:'TH'});
  $('#useBoundary').onclick=()=>{const b=getBoundary();if(!b){message(t('noBoundaryYet'));return;}const polygons=polygonsOf(b.geojson);select({kind:'boundary',polygons,geojson:b.geojson,box:null}).catch(err=>message(String(err.message||err)));};
  $('#place').addEventListener('change',()=>{setDrawing(false);const v=$('#place').value;if(v==='TH')select({kind:'national',code:'TH'});else if(byCode.has(v))select({kind:'province',code:v});});

  // ---- overlays ----
  function legend(html){$('#overlayLegend').innerHTML=html;$('#overlayLegend').hidden=!html;}
  // One place decides province styling: selection outline plus, when chosen, the flux choropleth.
  function styleProvinces(){
    if(!S.layer)return;
    const flux=S.overlayKind==='flux',tver=S.overlayKind==='tver'&&!!registry.data(),loss=S.overlayKind==='loss'&&!!S.loss;
    const gfw=S.manifest.datasets.gfw;
    S.layer.setStyle(f=>{
      const code=f.properties.pcode,p=byCode.get(code);
      const sel=comparison.hidden?code===S.sel?.code:pair.includes(code);
      const net=annualForestNet(p,gfw),vflux=net===null||!p?.area_ha?null:net/p.area_ha;
      const vTver=(registry.data()?.provinces?.[f.properties.pcode]?.projects)||0;
      const vLoss=loss?lossFigures(S.loss.provinces[f.properties.pcode],S.loss.meta.years).rate:0;
      const fillColor=loss?[...LOSS_CLASSES].reverse().find(([lo])=>vLoss>=lo)[1]:tver?[...TVER_CLASSES].reverse().find(([lo])=>vTver>=lo)[1]:flux&&vflux!==null?[...FLUX_CLASSES].reverse().find(([lo])=>vflux>=lo)[1]:undefined;
      return {color:sel?'#ffcc00':(flux||tver||loss)?'#1b2140':'#f6f4ec',weight:sel?3:.6,opacity:sel?1:(flux||tver||loss)?.6:.45,
        fillOpacity:fillColor ? .75 : 0,fillColor};
    });
    if(!comparison.hidden)S.layer.eachLayer(layer=>{
      if(pair.includes(layer.feature.properties.pcode))layer.bringToFront();
    });
  }
  function setOverlay(kind){
    if(kind==='tver'&&!registry.data()){message(getLang()==='th'?'ข้อมูลทะเบียน T-VER ยังไม่พร้อม ใช้ชั้นข้อมูลอื่นได้':'T-VER registry context is unavailable. Other map layers remain usable.');const previous=document.querySelector(`input[name=overlay][value="${S.overlayKind||''}"]`);if(previous)previous.checked=true;return;}
    S.overlayKind=kind;
    if(S.overlay){map.removeLayer(S.overlay);S.overlay=null;}
    styleProvinces();
    const b=S.manifest.overlayBounds;
    if(kind==='stock'){S.overlay=L.imageOverlay('data/ledger/overlay-stock.png',b,{opacity:.85,interactive:false}).addTo(map);legend(swatches([['#e5efd8','1'],['#bcd9a3','50'],['#8fbf6f','100'],['#5f9e48','200'],['#356f2e','350'],['#17441c','500+']],t('legendStock')));}
    else if(kind==='fnf'){S.overlay=L.imageOverlay('data/ledger/overlay-fnf.png',b,{opacity:.8,interactive:false}).addTo(map);legend(swatches([['#00b200','≥90%'],['#83ef62','10–90%']],t('legendFnf')));}
    else if(kind==='flux'){
      legend(swatches([['#1f5f4a','< −1'],['#5e9480','−1…−0.25'],['#d9d6cc','±0.25'],['#d39a6a','0.25…1'],['#9c4a1a','> 1']],t('legendFlux')));
    }else if(kind==='tver'){
      legend(swatches([['#f3efe0','0'],['#d9c98f','1'],['#b89b3c','2'],['#7a6200','5'],['#3d3100','10+']],t('legendTver')));
    }else if(kind==='loss'){
      legend(swatches([['#f3efe0','<0.1'],['#e3c89a','0.1–0.25'],['#cf9a5f','0.25–0.5'],['#a8602a','0.5–1'],['#6a3210','≥1']],t('legendLoss')));
    }else legend('');
  }
  const swatches=(items,title)=>`<b>${esc(title)}</b>`+items.map(([c,l])=>`<span><i style="background:${c}"></i>${esc(l)}</span>`).join('');
  document.querySelectorAll('input[name=overlay]').forEach(i=>i.addEventListener('change',()=>Promise.all([ready,lossReady]).then(()=>{
    if(!i.checked)return;
    closeRanking(false);
    setOverlay(i.value);
  })));

  const iso=d=>d.toISOString().slice(0,10);
  function setAtmos(){
    if(S.atmos){map.removeLayer(S.atmos);S.atmos=null;}
    const k=$('#atmos').value,cfg=ATMOS[k];$('#atmosNote').hidden=!cfg;$('#atmosDate').hidden=!cfg;if(!cfg)return;
    $('#atmosNote').textContent=t(cfg.note);
    let date=$('#atmosDate').value||iso(new Date(Date.now()-cfg.lag*864e5));if(cfg.monthly)date=date.slice(0,8)+'01';$('#atmosDate').value=date;
    const attribution='NASA EOSDIS GIBS';
    S.atmos=cfg.wms?L.tileLayer.wms('https://gibs.earthdata.nasa.gov/wms/epsg3857/best/wms.cgi',{layers:cfg.wms,format:'image/png',transparent:true,version:'1.3.0',time:date,attribution,opacity:.9})
      :L.tileLayer(`${GIBS}${cfg.layer}/default/${date}/${cfg.matrix}/{z}/{y}/{x}.png`,{maxNativeZoom:cfg.max,maxZoom:18,opacity:.7,attribution});
    S.atmos.addTo(map);
  }
  $('#atmos').addEventListener('change',setAtmos);$('#atmosDate').addEventListener('change',setAtmos);$('#atmosDate').hidden=true;
  $('#atmosDate').max=iso(new Date());

  // ---- export ----
  function payload(){
    const pcode=S.src?.pcode;const td=registry.data();
    const tverInfo=pcode&&td?.provinces?.[pcode]?{scope:'province',pcode,projects:td.provinces[pcode].projects,expected_tco2e_yr:td.provinces[pcode].expected_tco2e_yr,issued_tco2e:td.provinces[pcode].issued_tco2e,multi_province_projects:td.provinces[pcode].multi_province_projects,snapshotDate:td.snapshot}:(S.sel.kind==='national'&&td?{scope:'national',projects:td.national.projects,expected_tco2e_yr:td.national.expected_tco2e_yr,issued_tco2e:td.national.issued_tco2e,projects_with_issuance:td.national.projects_with_issuance,snapshotDate:td.snapshot}:null);
    return {schemaVersion:1,exportedAt:new Date().toISOString(),language:getLang(),kind:'landscape-screening-estimate',notCredits:true,
      selection:S.sel.kind==='box'?{kind:'box',bbox:S.sel.box}:S.sel.kind==='boundary'?{kind:'project-boundary',geojson:S.sel.geojson}:{kind:S.sel.kind,pcode:S.src.pcode,name_en:S.src.name_en,name_th:S.src.name_th},
      rows:S.rows,crossChecks:{climatetrace_2024:S.src.climatetrace_2024||null,btr1_2022:S.src.btr1_2022||null},
      tverRegistry:tverInfo,
      sourceStatus:Object.fromEntries(Object.entries(optionalPaths).map(([key,path])=>[key,{...resourceStatus(path),status:optionalStatus[key].state,error:optionalStatus[key].error||null}])),
      optionalEvidence:{stockYears:S.stockYears?{meta:S.stockYears.meta,scope:'national-and-province-only',notParcelInput:true}:null,loss:S.loss?{meta:S.loss.meta,scope:'national-and-province-only',notParcelInput:true}:null,nfi:S.nfi?{source:S.nfi.nfi.source,url:S.nfi.nfi.url,referenceYear:S.nfi.nfi.reference_year,plotYears:S.nfi.nfi.plot_years,caveats:S.nfi.caveats,notParcelInput:true}:null},
      forestWatch:pcode&&watchData?{dataset:watchData.dataset,version:watchData.version,window:watchData.window,mask:watchData.mask,unit:watchData.unit,lastAlertDate:watchData.lastAlertDate,attribution:watchData.attribution,source:watchData.source,rawSha256:watchData.rawSha256,countryCheck:watchData.countryCheck,retrievedAt:watchData.retrievedAt,licence:watchData.licence,limitations:watchData.limitations,dates:watchData.dates,record:watchRecord(watchData,pcode)}:null,
      conversion:S.manifest.conversion,conservation:S.manifest.conservation,datasets:S.manifest.datasets};
  }
  $('#ledgerJSON').onclick=()=>S.src&&download('carbon-ledger.json',JSON.stringify(payload(),null,2),'application/json');
  $('#ledgerCSV').onclick=()=>{if(!S.src)return;const head=['row','value','unit','dataset','version','period','low95_block','high95_block','low95_correlated','high95_correlated','low95_independent','high95_independent','note'];
    const body=S.rows.map(r=>[r.id,r.value??'',r.unit,r.dataset.name,r.dataset.version||'',r.dataset.year||r.dataset.period||'',r.central?.[0]??'',r.central?.[1]??'',r.conservative?.[0]??'',r.conservative?.[1]??'',r.optimistic?.[0]??'',r.optimistic?.[1]??'',r.unavailable||(r.tooCoarse?'below-dataset-resolution':'')]);
    download('carbon-ledger.csv','﻿'+[head,...body].map(x=>x.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(',')).join('\r\n'),'text/csv;charset=utf-8');};

  return {ready,select,fitThailand,closeRanking,restoreComparison,dismissComparison:()=>{if(!comparison.hidden)closeRanking();},clearProjectSelection:()=>{if(S.sel?.kind==='boundary')select({kind:'national',code:'TH'},false,false);},render:()=>{if(S.data){fillPlaces();render();if(S.overlayKind)setOverlay(S.overlayKind);}if(S.atmos)$('#atmosNote').textContent=t(ATMOS[$('#atmos').value].note);},invalidate:()=>{},setDigestBars:fn=>{digestBars=fn;if(S.data)render();}};
}

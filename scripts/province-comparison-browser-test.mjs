import assert from 'node:assert/strict';
import {mkdir,readFile} from 'node:fs/promises';
import {chromium} from 'playwright';
import {gotoRetry} from './lib/browser-nav.mjs';
import {measurementTarget} from './lib/local-server.mjs';

const target=await measurementTarget();
const browser=await chromium.launch();
const output=process.env.PROVINCE_PROOF_DIR;
const ledger=JSON.parse(await readFile('public/data/ledger/provinces.json'));
const {datasets:{gfw}}=JSON.parse(await readFile('public/data/ledger/manifest.json'));
const codes=['TH71','TH84'];
const totals=codes.map(code=>ledger.provinces.find(province=>province.pcode===code).gfw_net_mg_co2e/gfw.years);
const openRanking=async page=>{
  if(await page.locator('#mapChromeToggle').isVisible())await page.locator('#mapChromeToggle').click();
  await page.locator('#exploreProvinces').click();
  await page.locator('#provinceRanking [data-province]').first().waitFor();
};

try{
  if(output)await mkdir(output,{recursive:true});
  for(const [width,height,lang] of [[360,740,'th'],[390,844,'en'],[1024,768,'th'],[1440,900,'en']]){
    const context=await browser.newContext({viewport:{width,height},hasTouch:width<768,reducedMotion:'reduce'});
    const page=await context.newPage();
    if(!process.env.BASE_URL)await page.route('**/api/global*',route=>route.fulfill({json:{feeds:[]}}));
    await gotoRetry(page,`${target.base}/?lang=${lang}`,{waitUntil:'domcontentloaded'});
    const requests=[];
    page.on('request',request=>{if(new URL(request.url()).pathname.startsWith('/data/'))requests.push(request.url());});
    await page.waitForFunction(()=>document.querySelector('#kNet')?.dataset.status==='ready');
    const openProject=async()=>{
      if(width>1100)await page.locator('.advanced-tools > summary').click();
      await page.locator(width>1100?'.lenses [data-tab=project]':'.bottom-nav [data-tab=project]').click();
    };
    if(width===360){
      await openProject();
      await page.locator('#projectName').fill('PRIVATE comparison print sentinel');
      await page.locator('.bottom-nav [data-view=map]').click();
    }
    await openRanking(page);
    const metric=page.locator('#provinceMetric');
    const overlay=()=>page.locator('input[name=overlay]:checked').inputValue();
    assert.equal(await overlay(),'none','fossil ranking opens on province boundaries');
    assert.ok(await page.locator('#overlayLegend').isHidden());
    await page.waitForFunction(()=>[...document.querySelector('#provinceMetric').options].every(option=>!option.disabled));
    for(const [value,kind] of [['loss','loss'],['net','flux'],['stock','stock'],['tver','tver'],['fossil','none']]){
      await metric.selectOption(value);
      assert.equal(await overlay(),kind,`the ${value} ranking needs its own map layer`);
    }
    await page.locator('#closeProvinces').click();
    assert.equal(await overlay(),'stock','closing restores the pre-ranking overlay');
    if(width<768)await page.locator('.bottom-nav [data-view=map]').click();
    await openRanking(page);
    assert.equal(await overlay(),'none','reopening uses the visible metric');
    if(width===390){
      await page.locator('#startProvinceComparison').focus();
      await page.keyboard.press('Enter');
      assert.equal(await page.locator(':focus').getAttribute('id'),'compareProvinceA');
    }else await page.locator('#startProvinceComparison').click();
    if(width>360){
      await page.evaluate(()=>{document.documentElement.style.fontSize='200%';});
      await page.locator('#compareProvinceA').selectOption('TH14');
      const selected=page.locator('#compareProvinceA + .province-choice-name');
      assert.equal(await selected.innerText(),ledger.provinces.find(p=>p.pcode==='TH14')[`name_${lang}`]);
      const size=await selected.evaluate(el=>({width:el.clientWidth,scroll:el.scrollWidth,height:el.clientHeight,line:parseFloat(getComputedStyle(el).lineHeight)}));
      assert.ok(size.scroll<=size.width&&size.height<=size.line*3+10,'full name fits in at most three lines at 200% text');
      await page.evaluate(()=>{document.documentElement.style.fontSize='';});
    }
    const start=performance.now();
    await page.locator('#compareProvinceA').selectOption(codes[0]);
    assert.ok(await page.locator('#provinceComparisonResult').isHidden());
    const requestCount=requests.length;
    await page.locator('#compareProvinceB').selectOption(codes[1]);
    const rows=page.locator('#provincePairRows tr');
    assert.equal(await rows.count(),2);
    const signed=totals.map(value=>`${value<0?'−':'+'}${(Math.abs(value)/1e6).toFixed(2)}`);
    assert.deepEqual(await rows.locator('td b').allTextContents(),signed);
    assert.match(await rows.first().locator('td small').innerText(),lang==='th'?/ดูดซับสุทธิ/:/Net sink/);
    assert.match(await rows.last().locator('td small').innerText(),lang==='th'?/ปล่อยสุทธิ/:/Net source/);
    assert.ok((await page.locator('#provincePairSource').innerText()).includes(gfw.period));
    assert.equal(requests.length,requestCount,'second selection uses the ledger already in memory');
    console.log(`${width}px ${lang}: both province selections to verified result ${Math.round(performance.now()-start)}ms`);
    await page.locator('#swapProvincePair').click();
    assert.deepEqual(await rows.locator('td b').allTextContents(),signed.toReversed());
    await page.locator(`[data-lang=${lang==='th'?'en':'th'}]`).click();
    assert.deepEqual(await rows.locator('[data-pair-province]').evaluateAll(list=>list.map(e=>e.dataset.pairProvince)),codes.toReversed());
    await page.locator('#showProvincePairMap').click();
    assert.equal(await page.locator('#map path[stroke="#ffcc00"]').count(),2,'both provinces are outlined');
    const map=await page.locator('#map').boundingBox();
    assert.ok(map.width*map.height>=width*height*.6,`${width}px comparison map keeps the 60% floor`);
    if(width>1100){
      assert.ok(map.y+map.height>=height-2,'the map extends to the bottom of the desktop grid');
    }else{
      const nav=await page.locator('.bottom-nav').boundingBox();
      assert.ok(nav.y-(map.y+map.height)<=12,'the comparison map extends to the phone/tablet navigation');
    }
    if(output)await page.screenshot({path:`${output}/comparison-map-${width}.png`});
    if(width<=1100)await page.locator('.bottom-nav [data-tab=carbon]').click();
    else await page.locator('#tabBody').evaluate(el=>el.scrollTop=0);

    if(output)await page.screenshot({path:`${output}/comparison-${width}.png`});
    await page.emulateMedia({media:'print'});
    assert.ok(await page.locator('#provincePairRows').isVisible());
    assert.ok(await page.locator('.kpis').first().isHidden());
    assert.ok(await page.locator('#selectionCalculation').isHidden());
    assert.ok(await page.locator('#provinceRanking').isHidden());
    for(const format of ['A4','Letter']){
      const pdf=await page.pdf({format,path:output?`${output}/province-${width}-${format}.pdf`:undefined});
      assert.equal((pdf.toString().match(/\/Type\s*\/Page\b/g)||[]).length,1,`${format} comparison fits one page`);
    }
    await page.emulateMedia({media:'screen'});
    if(width===360){
      await openProject();
      assert.equal(await page.locator('#projectName').inputValue(),'PRIVATE comparison print sentinel');
      assert.ok(await page.locator('#provinceBrowser').isHidden());
      await page.locator('.bottom-nav [data-view=map]').click();
      await openRanking(page);
      await page.locator('#startProvinceComparison').click();
    }
    await rows.first().locator('button').click();
    assert.equal(await page.locator('#place').inputValue(),codes[1]);
    assert.ok(await page.locator('#provinceBrowser').isHidden());
    const detail=await page.locator('[data-calculation=net] .calc-answer').textContent();
    assert.equal(Number.parseFloat(detail),Number((totals[1]/1e6).toFixed(2)),detail);
    await context.close();
  }
  if(!process.env.BASE_URL){
    const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true});
    await page.route('**/data/gfw/loss-years.json',route=>route.abort());
    await gotoRetry(page,`${target.base}/?lang=en`,{waitUntil:'domcontentloaded'});
    await openRanking(page);
    assert.ok(await page.locator('#provinceMetric option[value=loss]').isDisabled());
    await page.locator('#startProvinceComparison').click();
    assert.ok(await page.locator('#compareProvinceA').isVisible());
    await page.close();

    const gap=await browser.newPage();
    const fixture=structuredClone(ledger);
    fixture.provinces.find(p=>p.pcode===codes[0]).gfw_net_mg_co2e=null;
    fixture.provinces.find(p=>p.pcode===codes[1]).gfw_net_mg_co2e=0;
    await gap.route('**/data/ledger/provinces.json',route=>route.fulfill({json:fixture}));
    await gotoRetry(gap,`${target.base}/?lang=en`,{waitUntil:'domcontentloaded'});
    await openRanking(gap);
    await gap.locator('#startProvinceComparison').click();
    await gap.locator('#compareProvinceA').selectOption(codes[0]);
    await gap.locator('#compareProvinceB').selectOption(codes[1]);
    assert.deepEqual(await gap.locator('#provincePairRows td b').allTextContents(),['—','0.00']);
    assert.deepEqual(await gap.locator('#provincePairRows td small').allTextContents(),['Unavailable','Zero net flux']);
    await gap.locator(`[data-pair-province=${codes[0]}]`).click();
    assert.equal(await gap.locator('#kNet').textContent(),'—');
    assert.match(await gap.locator('[data-calculation=net]').innerText(),/Unavailable/);
    await gap.close();
  }
  console.log('PASS province comparison: layer sync, signed figures, outlines, private draft and one-page print');
}finally{
  await browser.close();
  await target.stop();
}

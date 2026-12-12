import {clickControl,revealControl} from './browser-controls.mjs';
import {chromium} from 'playwright';import assert from 'node:assert/strict';import {mkdir,writeFile} from 'node:fs/promises';
import {measurementTarget} from './lib/local-server.mjs';
import {gotoRetry} from './lib/browser-nav.mjs';
const base=(await measurementTarget()).base;await mkdir('test-results',{recursive:true});const b=await chromium.launch();const errors=[],failed=[];
for(const lang of ['th','en'])for(const width of [1280,390]){
 const context=await b.newContext({viewport:{width,height:900}}),page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));page.on('requestfailed',r=>failed.push({url:r.url(),error:r.failure()?.errorText}));
 const cdp=await context.newCDPSession(page);await cdp.send('Network.enable');await cdp.send('Network.emulateNetworkConditions',{offline:false,latency:100,downloadThroughput:1500000,uploadThroughput:750000});
 await gotoRetry(page, `${base}/?lang=${lang}`,{waitUntil:'domcontentloaded'});await page.locator('#kStock').filter({hasText:'M'}).waitFor();await revealControl(page,'#guideLink');assert.ok(await page.locator('#guideLink').isVisible());
 const popup=page.waitForEvent('popup');await clickControl(page,'#guideLink');const guide=await popup;await guide.waitForLoadState();assert.equal(await guide.locator('html').getAttribute('lang'),lang);
 // A popup can have a different viewport from its opener.
 if(width===1280&&lang==='th'){
  await guide.setViewportSize({width:390,height:900});
  // Resize changes the layout immediately. The media-query handler settles the native pane on its next turn.
  await guide.waitForFunction(()=>innerWidth===390&&!document.querySelector('.manual-contents').open);
 }
 const province=guide.locator('.manual-index a[href="#province"]');
 if(!await province.isVisible())await guide.locator('.manual-contents>summary').click();
 for(const id of ['province','area','project','layers','help','reference']){
  await guide.locator(`.manual-index a[href="#${id}"]`).click();
  assert.equal(new URL(guide.url()).hash,`#${id}`);
  assert.equal(await guide.locator(`#${id}`).count(),1);
 }
 assert.ok(await guide.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await guide.locator('.manual-index a[href="#province"]').click();await guide.screenshot({path:`test-results/manual-${lang}-${width}.png`});
 // First visit: follow province route, no supplied files.
 await clickControl(page,'#exploreProvinces');await page.locator('.province-row').first().waitFor();assert.equal(await page.locator('.province-row').count(),77);await page.locator('#place').selectOption('TH50');assert.match(await page.locator('#selectionName').innerText(),lang==='th'?/เชียงใหม่/:/Chiang Mai/);
 // Returning user: find example and export using the guide's project route.
 await clickControl(page,'.advanced-tools>summary');await clickControl(page,'.lenses [data-tab=project]');await page.locator('#example').click();await page.locator('#boundaryInfo').waitFor({state:'visible'});await clickControl(page,'.advanced-tools>summary');await clickControl(page,'.lenses [data-tab=calculate]');await page.locator('[type=submit]').click();assert.match(await page.locator('#result').innerText(),/218\.86/);
 const dl=page.waitForEvent('download');await page.locator('#exportJSON').click();assert.ok((await dl).suggestedFilename().endsWith('.json'));
 // Edge case: guide stays separate and explains withheld resolution for small imported boundary.
 await clickControl(page,'#aboutTab');await page.locator('#aboutBody h1').waitFor();await revealControl(page,'#guideLink');assert.ok(await page.locator('#guideLink').isVisible());await page.locator('.reference-menu>summary').click();await page.locator('.about-links [data-tab=carbon]').first().click();await page.locator('#useBoundary').click();await page.waitForFunction(()=>document.querySelector('#kStock').textContent==='—');assert.equal(await page.locator('[data-calculation=stock] .calc-answer').innerText(),'— tCO₂e');
 await guide.locator('.manual-index a[href="#help"]').click();assert.ok(await guide.locator('#help table').isVisible());await page.screenshot({path:`test-results/manual-flow-${lang}-${width}.png`});
 await context.close();
}
const delayed=await b.newPage({viewport:{width:390,height:844}});
let releaseModule;
const loadingModule=new Promise(resolve=>{releaseModule=resolve;});
await delayed.route('**/js/manual.js*',async route=>{await loadingModule;await route.continue();});
try{
 await delayed.goto(`${base}/guide-th.html`,{waitUntil:'commit'});
 await delayed.locator('.manual-contents>summary').click();
 releaseModule();
 await delayed.waitForLoadState('load');
 assert.ok(await delayed.locator('.manual-index a[href="#province"]').isVisible(),'late startup must preserve contents opened by the reader');
}finally{
 releaseModule();
 await delayed.close();
 await b.close();
}
assert.deepEqual(errors,[]);await writeFile('test-results/manual-walkthrough.json',JSON.stringify({base,checkedAt:new Date().toISOString(),errors,failed,scenarios:['new user: province','returning: example and export','edge: withheld small boundary','popup width differs from opener','open contents before script loads'],note:'Simulated cognitive walkthrough; not a study with recruited users.'},null,2));console.log('PASS manual-led journeys, TH/EN, desktop/mobile, slow Wi-Fi');

import {clickControl} from './browser-controls.mjs';
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {measurementTarget} from './lib/local-server.mjs';
import {gotoRetry} from './lib/browser-nav.mjs';
const target=await measurementTarget(),browser=await chromium.launch({headless:true});
const grid=await readFile('public/data/ledger/grid.bin');
async function draw(page){
 await page.locator('#pickArea').click();const b=await page.locator('#map').boundingBox();
 await page.mouse.move(b.x+b.width*.35,b.y+b.height*.3);await page.mouse.down();
 await page.mouse.move(b.x+b.width*.6,b.y+b.height*.6,{steps:8});await page.mouse.up();
 await page.waitForFunction(()=>document.querySelector('#place').value==='box');
}
try{
 {
  const page=await browser.newPage({viewport:{width:390,height:844}});let coreAttempts=0;
  await page.route('**/data/ledger/manifest.json',r=>++coreAttempts===1?r.fulfill({status:503,body:'source outage'}):r.continue());
  await gotoRetry(page,target.base+'/?lang=en');
  await page.locator('[data-retry-core]').waitFor({state:'visible'});
  assert.equal(await page.locator('#kStock').textContent(),'—');
  await clickControl(page,'.advanced-tools>summary');await clickControl(page,'.lenses [data-tab=project]');
  const boundary={type:'Feature',properties:{name:'recovery'},geometry:{type:'Polygon',coordinates:[[[100,14],[100.01,14],[100.01,14.01],[100,14.01],[100,14]]]}};
  await page.locator('#boundaryFile').setInputFiles({name:'recovery.geojson',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(boundary))});await page.locator('#boundaryInfo').filter({hasText:'recovery.geojson'}).waitFor();
  await clickControl(page,'.advanced-tools>summary');await clickControl(page,'.lenses [data-tab=carbon]');await page.locator('#useBoundary').click();
  assert.equal(await page.locator('[data-retry-core]').count(),1,'premature boundary selection preserves core recovery');assert.equal(await page.locator('[data-retry-grid]').count(),0,'must not substitute a grid retry before core sources exist');
  await page.locator('[data-retry-core]').click();
  await page.waitForFunction(()=>document.querySelector('#kStock').textContent.includes('M'));
  assert.equal(coreAttempts,2);assert.equal(await page.locator('#place option[value=TH50]').count(),1);
  await page.close();
 }
 for(const lang of ['en','th']){
  const page=await browser.newPage({viewport:{width:1440,height:900}}),errors=[],requests={};let held,attempts=0;
  page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{const path=new URL(r.url()).pathname;requests[path]=(requests[path]||0)+1;});
  await page.route('**/data/cci/stock-years.json',r=>r.fulfill({status:200,contentType:'application/json',body:'{"meta":{"units":"wrong-family"}}'}));
  await page.route('**/data/ledger/nfi-check.json',r=>r.fulfill({status:404,body:'not found'}));
  await page.route('**/data/ledger/grid.bin',r=>++attempts===1?new Promise(resolve=>{held=async()=>{await r.fulfill({status:503,body:'temporary outage'});resolve();};}):r.fulfill({status:200,body:grid}));
  await gotoRetry(page,target.base+'/?lang='+lang);
  await page.waitForFunction(()=>/M/.test(document.querySelector('#kStock').textContent));
  await page.waitForFunction(()=>document.querySelector('[data-retry-source="stockYears"]')&&document.querySelector('[data-retry-source="nfi"]'));
  assert.equal(await page.locator('[data-calculation=stock-years]').count(),0,'bad schema never reaches a figure');
  await draw(page);assert.ok(held);await held();
  await page.locator('#calculationTrace [data-retry-grid]').waitFor({state:'attached'});
  assert.equal(await page.locator('#kStock').textContent(),'—','failed grid is unavailable, never zero');
  await page.locator('#calculationTrace').evaluate(e=>{e.closest('details')?.setAttribute('open','');});
  // This is the actual recovery action; it does not reload the document or discard inputs.
  await page.locator('#calculationTrace [data-retry-grid]').click();
  await page.waitForFunction(()=>/\d/.test(document.querySelector('#kStock').textContent));
  assert.equal(attempts,2);assert.equal(await page.locator('#place').inputValue(),'box');
  assert.equal(requests['/data/tgo/tver-forestry.json'],1,'two registry views share one source transfer');
  assert.equal(requests['/data/ledger/provinces.geojson'],1,'registry and landscape share province parsing');
  assert.deepEqual(errors,[]);await page.close();
 }
 const page=await browser.newPage({viewport:{width:1440,height:900}});let release;
 await page.route('**/data/ledger/grid.bin',route=>new Promise(resolve=>{release=async()=>{await route.fulfill({status:200,body:grid});resolve();};}));
 await gotoRetry(page,target.base+'/?lang=en');await page.waitForFunction(()=>/M/.test(document.querySelector('#kStock').textContent));
 await draw(page);await page.locator('#place').selectOption('TH50');
 await page.waitForFunction(()=>document.querySelector('#carbonVerdict').textContent.startsWith('Chiang Mai'));
 const response=page.waitForResponse('**/data/ledger/grid.bin');await release();await (await response).finished();
 await page.waitForFunction(()=>document.querySelector('#kStock').textContent.includes('M'));
 assert.equal(await page.locator('#place').inputValue(),'TH50');assert.match(await page.locator('#carbonVerdict').textContent(),/^Chiang Mai/);
 await page.close();
 // The map view carries its own copy of the recovery control, because on a phone the rail
 // that holds the other one is not the screen the reader is looking at.
 //
 // It has to be OPERABLE, not merely visible. The map caption is pointer-events:none so a
 // passive readout never steals a pan or a zoom from the map underneath it. A control inside
 // that caption has to say so itself, and when it does not, the reader is shown a button that
 // cannot be pressed: the error says "you can retry" and the retry is unreachable. The test
 // below hit-tests the control instead of counting it, because counting it cannot fail.
 {
  const page=await browser.newPage({viewport:{width:1440,height:900}});let held,attempts=0;
  await page.route('**/data/ledger/grid.bin',r=>++attempts===1?new Promise(resolve=>{held=async()=>{await r.fulfill({status:503,body:'temporary outage'});resolve();};}):r.fulfill({status:200,body:grid}));
  await gotoRetry(page,target.base+'/?lang=en');
  await page.waitForFunction(()=>/M/.test(document.querySelector('#kStock').textContent));
  await draw(page);assert.ok(held);await held();
  await page.locator('#mapStatus [data-retry-grid]').waitFor({state:'attached'});
  const reach=await page.locator('#mapStatus [data-retry-grid]').evaluate(btn=>{
   const b=btn.getBoundingClientRect();const x=b.left+b.width/2,y=b.top+b.height/2;
   const stack=document.elementsFromPoint(x,y);
   return {onTop:stack[0]===btn,top:stack[0]?stack[0].tagName.toLowerCase()+(stack[0].id?'#'+stack[0].id:''):'none'};
  });
  assert.ok(reach.onTop,`map-view retry must be reachable, not covered by ${reach.top}`);
  await page.locator('#mapStatus [data-retry-grid]').click();
  await page.waitForFunction(()=>/\d/.test(document.querySelector('#kStock').textContent));
  assert.equal(attempts,2,'the map-view retry reloads the failed source exactly once');
  await page.close();
 }
 // The same control on the screen it was made for: phones, drawn by touch. One corner lands on the legend and
 // the other where the measure button sits. Both used to swallow the tap, and in English the second one opened
 // the measuring tool instead. On the short phone the retry button used to sit under the bottom menu.
 for(const [width,height] of [[390,664],[320,568]])for(const lang of ['th','en']){
  const at=`${lang}@${width}x${height}`,phone=await browser.newContext({viewport:{width,height},isMobile:true,hasTouch:true,serviceWorkers:'block'}),page=await phone.newPage();
  let up=false;await page.route('**/data/ledger/grid.bin',r=>up?r.fulfill({status:200,body:grid}):r.fulfill({status:503,body:'outage'}));
  await gotoRetry(page,target.base+`/?lang=${lang}`);
  await page.waitForFunction(()=>/M/.test(document.querySelector('#kStock').textContent));
  const centre=q=>page.locator(q).evaluate(e=>{const r=e.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2};});
  const before=await page.locator('#map').boundingBox(),button=await centre('#measureBtn'),start=async()=>{await page.evaluate(()=>document.querySelector('#pickArea').click());await page.waitForTimeout(300);};
  await start();const clear=await page.evaluate(()=>{const b=q=>document.querySelector(q).getBoundingClientRect(),hit=(a,c)=>Math.min(a.right,c.right)-Math.max(a.left,c.left)>0&&Math.min(a.bottom,c.bottom)-Math.max(a.top,c.top)>0,p=b('#drawPrompt');return {zoom:!hit(p,b('.leaflet-control-zoom')),nav:!hit(p,b('.bottom-nav')),place:!hit(p,b('.map-caption'))};});
  assert.deepEqual(clear,{zoom:true,nav:true,place:true},`${at}: the drawing prompt covers the zoom buttons or the place name, or sits under the menu`);
  await page.locator('#cancelDraw').tap();assert.equal(await page.locator('#drawPrompt').isVisible(),false,`${at}: Cancel does not end the drawing`);await page.waitForTimeout(500);
  await start();const now=await page.locator('#map').boundingBox(),legend=await centre('#overlayLegend');
  await page.touchscreen.tap(legend.x,legend.y);await page.waitForTimeout(150);await page.touchscreen.tap(button.x-before.x+now.x,button.y-before.y+now.y);
  const retry=page.locator('#mapStatus [data-retry-grid]');
  await retry.waitFor({state:'visible',timeout:15000}).catch(()=>assert.fail(`${at}: a corner tap was swallowed and the box never finished`));
  assert.equal(await page.locator('#measurePanel').isVisible(),false,`${at}: drawing a box opened the measuring tool`);
  assert.ok((await page.locator('#place').evaluate(e=>e.selectedOptions[0].text)).trim(),`${at}: the place selector is blank for a drawn area`);
  assert.equal(await retry.evaluate(b=>{const r=b.getBoundingClientRect();return document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)===b&&r.bottom<=document.querySelector('.bottom-nav').getBoundingClientRect().top;}),true,`${at}: the retry button is covered`);
  up=true;await retry.tap();await page.waitForFunction(()=>/\d/.test(document.querySelector('#kStock').textContent));
  await phone.close();
 }
 console.log('PASS data recovery: critical source fail/retry, TH/EN grid fail/retry, optional outage/schema, shared transport, stale-selection protection, operable map-view recovery');
}finally{await browser.close();await target.stop();}

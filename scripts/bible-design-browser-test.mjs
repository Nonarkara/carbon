import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {measurementTarget} from './lib/local-server.mjs';
import {gotoRetry} from './lib/browser-nav.mjs';
const base=(await measurementTarget()).base;
const browser=await chromium.launch();const page=await browser.newPage({acceptDownloads:true});const errors=[];
page.on('pageerror',e=>errors.push(e.message));await mkdir('test-results',{recursive:true});
for(const lang of ['th','en'])for(const width of [375,1440]){
 await page.setViewportSize({width,height:1000});
 await gotoRetry(page, `${base}/bible.html?lang=${lang}#sme-worked`);await page.locator('.prose').waitFor();
 // The chapter counter is written by the Bible's script when its data lands, not by the prose
 // that is already on screen. Wait for the counter itself.
 await page.waitForFunction(()=>/\d+\s*\/\s*\d+/.test(document.querySelector('#count')?.textContent||''),null,{timeout:30000});
 assert.match(await page.locator('#count').textContent(),/68/);
 assert.ok((await page.locator('.prose').textContent()).includes('41.42'));
 assert.equal(await page.locator('.design-illustration svg').count(),1);
 if(!await page.locator('[data-section]').first().isVisible())await page.locator('.chapter-outline>summary').click();
 const hash=new URL(page.url()).hash;await page.locator('[data-section]').first().click();assert.equal(new URL(page.url()).hash,hash);
 assert.ok(await page.locator('[data-section]').count()>=4);
 await page.locator('.design-illustration a[download]').scrollIntoViewIfNeeded();
 const diagramDownload=page.waitForEvent('download');await page.locator('.design-illustration a[download]').click();assert.equal((await diagramDownload).suggestedFilename(),`sme-worked-${lang}.svg`);
 if(!await page.locator('#readingPaths').isVisible())await page.locator('#indexJump').click();
 await page.locator('#readingPaths a[href="#climate-impacts"]').click();await page.locator('.artifact-gallery').waitFor();
 const images=page.locator('.artifact-gallery img');assert.equal(await images.count(),3);
 for(const img of await images.all()){await img.scrollIntoViewIfNeeded();await img.evaluate(e=>e.decode());assert.ok(await img.evaluate(e=>e.naturalWidth>0));assert.ok((await img.getAttribute('alt')).length>20);}
 assert.equal(await page.locator('.artifact-gallery a[download]').count(),4);
 const imageDownload=page.waitForEvent('download');await page.locator('.artifact-gallery a[download]').first().click();assert.equal((await imageDownload).suggestedFilename(),'grinnell.jpg');
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 assert.deepEqual(await page.evaluate(()=>[...document.querySelectorAll('body *')].filter(e=>e.getClientRects().length).filter(e=>getComputedStyle(e).boxShadow!=='none'||getComputedStyle(e).textShadow!=='none').map(e=>e.tagName)),[]);
 await page.locator('#article').scrollIntoViewIfNeeded();await page.screenshot({path:`test-results/bible-impacts-${lang}-${width}.png`,fullPage:false});
 await page.locator('[data-group="design"]').click();await page.locator('#search').fill(lang==='th'?'หน่วยหน้าที่':'functional unit');
 assert.ok(await page.locator('#results a[href="#product-design"]').count());
 await page.locator('#results a[href="#product-design"]').click();await page.locator('.prose').filter({hasText:lang==='th'?'ปันส่วน':'allocation'}).waitFor();
 await page.locator('#article').scrollIntoViewIfNeeded();await page.screenshot({path:`test-results/bible-design-${lang}-${width}.png`});
}
// A link straight to a chapter must show that chapter in the index rail as well as in the
// reading column, and moving the rail must not move the page.
for(const lang of ['th','en'])for(const width of [701,1024,1440]){
 await page.setViewportSize({width,height:900});await page.goto('about:blank');
 await gotoRetry(page,`${base}/bible.html?lang=${lang}#sea-vnm`);await page.locator('main[aria-busy="false"]').waitFor();
 const inRail=()=>page.evaluate(()=>{const e=document.querySelector('#results [aria-current="page"]').getBoundingClientRect(),r=document.querySelector('#reader-index').getBoundingClientRect(),a=document.querySelector('#article').getBoundingClientRect();return {seen:e.top>=r.top-1&&e.bottom<=r.bottom+1,article:a.top>=-1&&a.top<innerHeight/2};});
 await page.waitForTimeout(200);assert.deepEqual(await inRail(),{seen:true,article:true},`${lang} ${width}: linked chapter is not visible in the index`);
 await page.evaluate(()=>{location.hash='number-passport';});await page.locator('#results a[href="#number-passport"][aria-current="page"]').waitFor();await page.waitForTimeout(200);
 assert.equal((await inRail()).seen,true,`${lang} ${width}: the index did not follow the next chapter`);
 // Filtering and changing language happen at the top of the rail, so the rail stays there.
 const railTop=()=>page.locator('#reader-index').evaluate(e=>e.scrollTop);
 await page.evaluate(()=>{location.hash='sea-vnm';});await page.locator('#results a[href="#sea-vnm"][aria-current="page"]').waitFor();
 await page.locator('#indexJump').click();await page.waitForTimeout(100);assert.equal(await railTop(),0,`${lang} ${width}: Search / contents must show the search field`);assert.equal(await page.evaluate(()=>document.activeElement.id),'search');
 for(const control of ['[data-group="region"]','[data-group="all"]',`[data-lang="${lang==='th'?'en':'th'}"]`]){await page.locator(control).first().click();await page.waitForTimeout(100);assert.equal(await railTop(),0,`${lang} ${width}: ${control} moved the index`);}
}
assert.deepEqual(errors,[]);await browser.close();console.log('Bible design: TH/EN phone/desktop, search, section navigation, SVG/image downloads, gallery and flat UI passed.');

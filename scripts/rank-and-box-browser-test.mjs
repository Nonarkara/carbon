// Two owner laws of 21 December 2026, measured on rendered pages.
//
// Rank (boarding pass): the answer is the largest text on the first screen, supporting answers
// come next, and nothing unranked is louder than the smallest answer. Pages mark their answers
// with data-rank inside [data-hierarchy].
//
// Box (bento): a box is at most 1.6x the height and 2x the width of what is in it. The boxes named
// below are the ones that failed on 22 December; the Bible index once made a tablet page of
// 8,456px out of 1,111px of reading.
//
//   --inject "<css>" adds a stylesheet before measuring: the falsifier. It must make this fail.
import {chromium} from 'playwright';
import {measurementTarget} from './lib/local-server.mjs';
import {gotoRetry} from './lib/browser-nav.mjs';

const at=process.argv.indexOf('--inject'),inject=at>0?process.argv[at+1]:'';
const home={ready:'#kStock',text:'M',ranks:4},sea={ready:'body[data-ready]',ranks:2};
const cases=[];
for(const lang of ['th','en']){
 for(const [w,h] of [[360,740],[390,844],[768,1024],[1024,768],[1440,900],[1920,1080]])cases.push({path:`/?lang=${lang}`,w,h,...home});
 for(const [w,h] of [[1280,800],[1440,900],[1920,1080]])for(const q of ['','&country=THA&metric=forest_net_t_yr','&metric=mangrove_stock_t_c'])cases.push({path:`/sea?lang=${lang}${q}`,w,h,...sea});
 for(const w of [390,768,1024,1440,1920]){
  cases.push({path:`/bible.html?lang=${lang}`,w,h:900,ready:'#article h1',boxes:['.reading','.initiator']});
  cases.push({path:`/guide-${lang}.html`,w,h:900,ready:'.manual-routes',boxes:['.manual section',...(w>800?['.screen-columns span','.screen-top']:[])]});
  cases.push({path:`/research-${lang}.html`,w,h:900,ready:'.research-layout',boxes:['.research-diagram','.audit-diagram','.sys-lane']});
 }
}
const measure=({boxes})=>{
 const shown=e=>e.checkVisibility({visibilityProperty:true,opacityProperty:true})&&!e.closest('.sr-only,.leaflet-container,[aria-hidden=true]');
 const texts=root=>{const out=[],w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);while(w.nextNode()){const e=w.currentNode.parentElement;if(!w.currentNode.data.trim()||!shown(e)||e.closest('option,script,style'))continue;const g=document.createRange();g.selectNodeContents(w.currentNode);const r=g.getBoundingClientRect();if(r.width>1&&r.height>1)out.push({e,r,text:w.currentNode.data.trim().slice(0,30),size:parseFloat(getComputedStyle(e).fontSize)});}return out;};
 const problems=[];
 for(const scope of document.querySelectorAll('[data-hierarchy]')){
  if(!shown(scope))continue;
  const seen=texts(scope).filter(t=>t.r.top<innerHeight&&t.r.bottom>0),ranks={};
  for(const t of seen){const r=t.e.closest('[data-rank]');if(r)(ranks[r.dataset.rank]??=new Map()).set(r,Math.max(ranks[r.dataset.rank].get(r)||0,t.size));}
  const size=n=>[...(ranks[n]?.values()||[])];
  if(size(1).length!==1){problems.push(`${size(1).length} rank-1 answers on the first screen, not one`);continue;}
  const one=size(1)[0],two=size(2);
  if(two.length&&one<Math.max(...two)*1.2)problems.push(`the answer is ${one}px beside ${Math.max(...two)}px: nothing wins`);
  const floor=Math.min(one,...two);
  for(const t of seen)if(!t.e.closest('[data-rank]')&&t.size>floor+.1)problems.push(`unranked "${t.text}" is ${t.size}px, louder than an answer at ${floor}px`);
 }
 const ranked=[...document.querySelectorAll('[data-hierarchy] [data-rank]')].filter(shown).length;
 for(const sel of boxes||[]){
  const all=[...document.querySelectorAll(sel)].filter(shown);if(!all.length)problems.push(`${sel}: none on the page`);
  for(const e of all){
   const b=e.getBoundingClientRect(),food=[...texts(e).map(t=>t.r),...[...e.querySelectorAll('img,svg,table')].filter(shown).map(x=>x.getBoundingClientRect())];if(!food.length)continue;
   const fw=Math.max(...food.map(r=>r.right))-Math.min(...food.map(r=>r.left)),fh=Math.max(...food.map(r=>r.bottom))-Math.min(...food.map(r=>r.top)),name=`${sel} "${e.textContent.trim().slice(0,24)}"`;
   if(b.width>fw*2&&b.width-fw>120)problems.push(`${name}: ${Math.round(b.width)}px wide for ${Math.round(fw)}px of content`);
   if(b.height>fh*1.6&&b.height-fh>60)problems.push(`${name}: ${Math.round(b.height)}px tall for ${Math.round(fh)}px of content`);
   // A figure may not leave a third of itself empty down its right-hand side.
   if(e.matches('figure,.initiator')&&b.right-Math.max(...food.map(r=>r.right))>b.width/3)problems.push(`${name}: a third of ${Math.round(b.width)}px is empty`);
  }
 }
 return {problems,ranked};
};
const target=await measurementTarget(),browser=await chromium.launch(),failures=[],queue=[...cases];
await Promise.all(Array.from({length:6},async()=>{while(queue.length){
 const c=queue.shift(),page=await browser.newPage({viewport:{width:c.w,height:c.h}}),where=`${c.path} @${c.w}`;
 try{
  await gotoRetry(page,target.base+c.path,{waitUntil:'domcontentloaded'});
  const ready=page.locator(c.ready).first();await ready.waitFor();if(c.text)await ready.filter({hasText:c.text}).waitFor();
  if(inject)await page.addStyleTag({content:inject});
  await page.evaluate(()=>document.fonts.ready);await page.waitForTimeout(250);
  const {problems,ranked}=await page.evaluate(measure,{boxes:c.boxes});
  if(c.ranks&&ranked<c.ranks)problems.push(`${ranked} ranked answers, expected ${c.ranks}`);
  failures.push(...problems.map(p=>`${where} · ${p}`));
 }catch(e){failures.push(`${where} · ${e.message.split('\n')[0]}`);}
 await page.close();
}}));
await browser.close();await target.stop?.();
if(failures.length){console.error(`FAIL rank and box: ${failures.length} problems\n`+[...new Set(failures)].slice(0,80).map(f=>'  '+f).join('\n'));process.exit(1);}
console.log(`PASS rank and box: ${cases.length} page states; one answer wins and boxes fit their content`);
process.exit(0);

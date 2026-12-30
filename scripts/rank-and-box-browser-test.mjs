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
const home={ready:'#kStock',text:'M',ranks:4,answer:'kNet'},sea={ready:'body[data-ready]',ranks:1};
// The regional answer must be the figure the map is showing; the region has no share of its own.
const views=[['','forest'],['&country=THA&metric=forest_net_t_yr','net'],['&country=BRN&metric=peat_stock_t_c','peat'],['&country=SGP','cover']];
const cases=[];
for(const lang of ['th','en']){
 for(const [w,h] of [[360,740],[390,844],[701,1024],[768,1024],[1024,768],[1440,900],[1920,1080]])cases.push({path:`/?lang=${lang}`,w,h,...home});
 for(const [w,h] of [[360,740],[390,844],[701,1024],[900,1024],[1100,800],[1101,800],[1440,900],[1920,1080]])for(const [q,answer] of views){
  // Below the split a reader lands on the map, so the map is judged as it opens and the evidence after.
  cases.push({path:`/sea?lang=${lang}${q}`,w,h,...sea,answer});
  if(w<=1100)cases.push({path:`/sea?lang=${lang}${q}`,w,h,...sea,answer,view:'evidence'});
 }
 for(const [w,h] of [[360,740],[390,844],[768,1024],[1024,768],[1440,900]]){
  cases.push({path:`/?lang=${lang}`,w,h,ready:home.ready,text:'M',...(w<=700?{large:true,wins:'.result-value'}:{ranks:1,answer:'periodValue'}),task:'calculated'});
  cases.push({path:`/?lang=${lang}`,w,h,ready:home.ready,text:'M',large:true,task:'gaps'});
  if(!(w===360))cases.push({path:`/?lang=${lang}`,w,h,ready:home.ready,text:'M',large:true,task:'refused'});
  if(w<=1100)cases.push({path:`/?lang=${lang}`,w,h,ready:home.ready,text:'M',large:true,task:'world',wins:'.world-item[data-feed=noaa] .world-value'});
 }
 // Forest Watch opened from the map tools: the alert area is the answer, on the country and on
 // a province picked from its own list; closing the panel gives the rank back.
 for(const [w,h] of [[360,740],[390,844],[768,1024],[1024,768],[1440,900],[1920,1080]]){
  const base={path:`/?lang=${lang}`,w,h,ready:home.ready,text:'M',ranks:1};
  if(w<=1100)cases.push({...base,answer:'watchArea',task:'watch-return'});
  cases.push({...base,answer:'watchArea',task:'watch'},{...base,answer:'watchArea',task:'watch-province'},{...base,answer:'kNet',task:'watch-closed'});
 }
 // Doubled text moves the home figures into a panel, so only the spill is judged there.
 for(const w of [360,390,1440])cases.push({path:`/?lang=${lang}`,w,h:844,ready:home.ready,text:'M',large:true});
 for(const w of [390,768,1024,1440,1920]){
  cases.push({path:`/bible.html?lang=${lang}`,w,h:900,ready:'#article h1',boxes:['.reading','.initiator']});
  cases.push({path:`/guide-${lang}.html`,w,h:900,ready:'.manual-routes',boxes:['.manual section',...(w>800?['.screen-columns span','.screen-top']:[])]});
  cases.push({path:`/research-${lang}.html`,w,h:900,ready:'.research-layout',boxes:['.research-diagram','.audit-diagram','.sys-lane']});
 }
}
const measure=({boxes,answer,large,wins,task})=>{
 const shown=e=>e.checkVisibility({visibilityProperty:true,opacityProperty:true})&&!e.closest('.sr-only,.leaflet-container,[aria-hidden=true]');
 const texts=root=>{const out=[],w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);while(w.nextNode()){const e=w.currentNode.parentElement;if(!w.currentNode.data.trim()||!shown(e)||e.closest('option,script,style'))continue;const g=document.createRange();g.selectNodeContents(w.currentNode);const r=g.getBoundingClientRect();if(r.width>1&&r.height>1)out.push({e,r,text:w.currentNode.data.trim().slice(0,30),size:parseFloat(getComputedStyle(e).fontSize)});}return out;};
 const problems=[];
 for(const scope of large?[]:document.querySelectorAll('[data-hierarchy]')){
  if(!shown(scope))continue;
  const seen=texts(scope).filter(t=>t.r.top<innerHeight&&t.r.bottom>0),ranks={};
  for(const t of seen){const r=t.e.closest('[data-rank]');if(r)(ranks[r.dataset.rank]??=new Map()).set(r,Math.max(ranks[r.dataset.rank].get(r)||0,t.size));}
  const size=n=>[...(ranks[n]?.values()||[])];
  if(size(1).length!==1){problems.push(`${size(1).length} rank-1 answers on the first screen, not one`);continue;}
  const one=size(1)[0],two=size(2);
  const loudest=Math.max(...seen.filter(t=>!t.e.closest('[data-rank="1"]')).map(t=>t.size));
  if(one<loudest*1.2)problems.push(`the answer is ${one}px beside ${loudest}px: nothing wins`);
  const first=[...ranks[1].keys()][0],named=first.id||first.closest('[data-number]')?.dataset.number;
  if(named!==answer)problems.push(`the answer shown is ${named}, not ${answer}`);
  const floor=Math.min(one,...two);
  for(const t of seen)if(!t.e.closest('[data-rank]')&&t.size>floor+.1)problems.push(`unranked "${t.text}" is ${t.size}px, louder than an answer at ${floor}px`);
 }
 // A view whose answer is one feed or card among several: it must still be the loudest thing there.
 if(wins){const seen=texts(document.body).filter(t=>t.r.top<innerHeight&&t.r.bottom>0),mine=Math.max(0,...seen.filter(t=>t.e.closest(wins)).map(t=>t.size)),other=Math.max(...seen.filter(t=>!t.e.closest(wins)).map(t=>t.size));if(mine<other*1.2)problems.push(`${wins} is ${mine}px beside ${other}px: nothing wins`);}
 const onScreen=e=>{const b=e.getBoundingClientRect(),x=b.left+b.width/2,y=b.top+Math.min(b.height/2,20);return b.width>0&&b.top>=0&&b.top<innerHeight&&e.contains(document.elementFromPoint(x,y));};
 // Calculate must show its answer, or say which fields are empty and go to the first.
 if(task==='calculated'&&!onScreen(document.querySelector('.result-value')))problems.push('the calculated result is off the screen or covered');
 if(task==='gaps'||task==='refused'){
  const bad=[...document.querySelectorAll('#calculationForm [aria-invalid=true]')],note=document.querySelector('#message');
  if(!bad.length)problems.push('no empty field is marked');
  else{if(document.activeElement!==bad[0])problems.push('focus did not go to the first empty field');if(!onScreen(bad[0]))problems.push('the first empty field is off the screen or covered');}
  for(const e of bad){const name=e.closest('.field').querySelector('span').textContent;if(!note.textContent.includes(name))problems.push(`the message does not name "${name}"`);}
  if(!onScreen(note))problems.push('the message is off the screen or covered');
 }
 // Neighbours may touch but never overlap: a figure on its own label, a menu on the search button.
 const overlap=es=>es.forEach((e,i)=>es.slice(i+1).forEach(f=>{const p=e.getBoundingClientRect(),q=f.getBoundingClientRect(),x=Math.min(p.right,q.right)-Math.max(p.left,q.left),y=Math.min(p.bottom,q.bottom)-Math.max(p.top,q.top);if(x>1&&y>1)problems.push(`"${(e.textContent.trim()||e.id||e.className).slice(0,20)}" and "${(f.textContent.trim()||f.id||f.className).slice(0,20)}" overlap by ${Math.round(x)}x${Math.round(y)}px`);}));
 for(const row of document.querySelectorAll('#countryNumbers>div'))overlap([...row.children].filter(shown));
 overlap([...document.querySelectorAll('.workspace-bar :is(#place,.geocode-wrap),.workspace-bar .top-right>*')].filter(shown));
 for(const dt of document.querySelectorAll('#countryNumbers dt')){const lines=dt.getBoundingClientRect().height/parseFloat(getComputedStyle(dt).lineHeight);if(shown(dt)&&dt.textContent.length<14&&lines>1.5)problems.push(`the label "${dt.textContent}" is squeezed onto ${Math.round(lines)} lines`);}
 // Ranked answers count only when all of each one is on the first screen.
 const ranked=[...document.querySelectorAll('[data-hierarchy] [data-rank]')].filter(shown).filter(e=>{const r=e.getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight;}).length;
 // A figure or a map label may not run out of its own box into its neighbour or onto the map.
 for(const e of document.querySelectorAll('.kpis dd,#countryNumbers dd,.map-caption b')){
  if(!shown(e))continue;const g=document.createRange();g.selectNodeContents(e);
  const r=g.getBoundingClientRect(),box=(e.matches('dd')?e:e.parentElement).getBoundingClientRect(),by=Math.max(r.right-box.right,box.left-r.left);
  if(by>1)problems.push(`"${e.textContent.trim().slice(0,24)}" runs ${Math.round(by)}px out of its box`);
 }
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
 const c=queue.shift(),page=await browser.newPage({viewport:{width:c.w,height:c.h}}),where=[c.path,c.view,c.task,`@${c.w}`].filter(Boolean).join(' ');
 try{
  await gotoRetry(page,target.base+c.path,{waitUntil:'domcontentloaded'});
  const ready=page.locator(c.ready).first();await ready.waitFor();if(c.text)await ready.filter({hasText:c.text}).waitFor();
  if(c.task?.startsWith('watch')){
   await page.evaluate(()=>document.querySelector('#openForestWatch').click());
   await page.locator('#watchArea[data-rank="1"]').waitFor();
   // Away to the map and back with the panel still open, then down to the figure again.
   if(c.task==='watch-return'){
    await page.evaluate(()=>document.querySelector('.bottom-nav [data-view=map]').click());await page.locator('#kNet[data-rank="1"]').waitFor({state:'attached'});
    await page.evaluate(()=>{document.querySelector('.bottom-nav [data-tab=carbon]').click();document.querySelector('.forest-watch').scrollIntoView({block:'start'});});
    await page.locator('#watchArea[data-rank="1"]').waitFor();
   }
   if(c.task==='watch-province'){
    const before=await page.locator('#watchArea').textContent();
    await page.evaluate(()=>document.querySelector('[data-watch-province]').click());
    await page.waitForFunction(v=>document.querySelector('#watchArea[data-rank="1"]')?.textContent!==v,before);
    await page.evaluate(()=>document.querySelector('.forest-watch').scrollIntoView({block:'start'}));
   }
   if(c.task==='watch-closed'){await page.evaluate(()=>{document.querySelector('#ledgerDetails').open=false;document.querySelector('#tabBody').scrollTop=0;scrollTo(0,0);});await page.locator('#kNet[data-rank="1"]').waitFor();}
  }
  if(c.view)await page.selectOption('#seaView',c.view);
  if(c.task==='world')await page.evaluate(()=>document.querySelector('#worldMobile').click());
  if(c.task==='world')await page.locator(c.wins).filter({hasText:/\d/}).waitFor();
  if(c.task==='calculated'||c.task==='refused')await page.evaluate(()=>{document.querySelector('[data-tab=project]').click();document.querySelector('#example').click();});
  if(c.task==='calculated'||c.task==='refused')await page.locator('#boundaryInfo').waitFor({state:'visible'});
  if(c.task==='calculated'||c.task==='gaps'||c.task==='refused')await page.evaluate(()=>document.querySelector('[data-tab=calculate]').click()),await page.locator('#calculationForm [type=submit]').click();
  if(c.task==='refused'){await page.locator('#previous').fill('-5');await page.locator('#calculationForm [type=submit]').click();}
  if(c.large&&!c.task)await page.addStyleTag({content:'html{font-size:200%!important}'});
  if(inject)await page.addStyleTag({content:inject});
  await page.evaluate(()=>document.fonts.ready);await page.waitForTimeout(250);
  const {problems,ranked}=await page.evaluate(measure,{boxes:c.boxes,answer:c.answer,large:c.large,wins:c.wins,task:c.task});
  if(c.ranks&&ranked<c.ranks)problems.push(`${ranked} ranked answers, expected ${c.ranks}`);
  failures.push(...problems.map(p=>`${where} · ${p}`));
 }catch(e){failures.push(`${where} · ${e.message.split('\n')[0]}`);}
 await page.close();
}}));
await browser.close();await target.stop?.();
if(failures.length){console.error(`FAIL rank and box: ${failures.length} problems\n`+[...new Set(failures)].slice(0,80).map(f=>'  '+f).join('\n'));process.exit(1);}
console.log(`PASS rank and box: ${cases.length} page states; one answer wins and boxes fit their content`);
process.exit(0);

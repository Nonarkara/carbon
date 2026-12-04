// What a reader feels but a geometry gate cannot see: a field that makes an iPhone zoom, Thai lines
// packed until the vowels collide, Thai spoken by an English voice, and motion nobody can turn off.
import {chromium} from 'playwright';
import {measurementTarget} from './lib/local-server.mjs';
import {gotoRetry} from './lib/browser-nav.mjs';

const base=(await measurementTarget()).base,b=await chromium.launch(),problems=[];
const surfaces=lang=>[['home',`?lang=${lang}`,'#kStock'],['sea',`sea.html?lang=${lang}`,'body[data-ready]'],['bible',`bible.html?lang=${lang}#sea-overview`,'.prose'],['guide',`guide-${lang}.html`,'.manual-routes'],['research',`research-${lang}.html`,'.research-intro']];

for(const width of [390,1440])for(const lang of ['th','en'])for(const [name,path,ready] of surfaces(lang)){
 const c=await b.newContext({viewport:{width,height:844},hasTouch:width===390,isMobile:width===390}),p=await c.newPage();
 await gotoRetry(p,`${base}/${path}`,{waitUntil:'domcontentloaded'});await p.locator(ready).first().waitFor({state:'attached'});
 if(name==='home')await p.locator('#kStock').filter({hasText:'M'}).waitFor({state:'attached'});
 await p.evaluate(()=>document.fonts.ready);
 const found=await p.evaluate(phone=>{
  const out=[],at=e=>{const n=e.closest('[id]');return `${n&&n!==e?`#${n.id} `:''}${e.tagName.toLowerCase()}${e.id?`#${e.id}`:''}${typeof e.className==='string'&&e.className?`.${e.className.trim().split(/\s+/).join('.')}`:''}`;};
  // iOS Safari zooms the page when a focused field is set below 16px.
  if(phone)for(const e of document.querySelectorAll('input:not([type=checkbox],[type=radio],[type=range],[type=file],[type=hidden],[type=button],[type=submit]),select,textarea')){const s=parseFloat(getComputedStyle(e).fontSize);if(s<16)out.push(`field ${s}px ${at(e)}`);}
  const walk=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT),thai=/[ก-ฺเ-๛]/;
  for(let n;(n=walk.nextNode());){
   const e=n.parentElement;if(!thai.test(n.data)||/^(SCRIPT|STYLE|TEMPLATE|NOSCRIPT)$/.test(e.tagName))continue;
   if(!/^th/.test(e.closest('[lang]')?.lang||''))out.push(`Thai without lang=th ${at(e)} “${n.data.trim().slice(0,24)}”`);
   if(e.closest('svg')||!e.getClientRects().length)continue;
   const r=document.createRange();r.selectNodeContents(n);const lines=new Set([...r.getClientRects()].map(x=>Math.round(x.top))).size;
   const s=getComputedStyle(e),size=parseFloat(s.fontSize),ratio=s.lineHeight==='normal'?9:parseFloat(s.lineHeight)/size,floor=size>=20||/^H[1-6]$/.test(e.tagName)?1.3:1.5;
   if(ratio<floor-.005)out.push(`Thai ${lines>1?'wrapped':'single'} line-height ${ratio.toFixed(2)} at ${size}px ${at(e)}`);
  }
  return [...new Set(out)];
 },width===390);
 await p.emulateMedia({reducedMotion:'reduce'});
 // Leaflet only declares its zoom transition while a zoom is running.
 await p.evaluate(()=>document.querySelector('.leaflet-map-pane')?.classList.add('leaflet-zoom-anim'));
 const moving=await p.evaluate(()=>[...document.querySelectorAll('body *')].filter(e=>{const s=getComputedStyle(e);return (s.transitionDuration.split(',').some(x=>parseFloat(x)>0)&&s.transitionProperty!=='none')||(s.animationName!=='none'&&parseFloat(s.animationDuration)>0);}).length);
 if(moving)found.push(`${moving} elements still move with reduced motion on`);
 // Paper: the site menu stays behind, and the figures and country names do not.
 await p.emulateMedia({media:'print',reducedMotion:null});
 const seen=async s=>await p.locator(s).first().isVisible();
 if(await seen('nav,.bottom-nav,.top-right'))found.push('the site menu prints');
 for(const [on,s] of [['home','#tabBody'],['home','.kpis'],['sea','#regionalComparison td, #regionalComparison th'],['research','.research-layout h2'],['bible','.prose']])if(on===name&&!await seen(s))found.push(`${s} is missing on paper`);
 if(name==='sea'&&!await seen('#regionalComparison tbody button, #regionalComparison tbody a'))found.push('country names are missing on paper');
 for(const f of found)problems.push(`${name}-${lang}-${width}: ${f}`);
 await c.close();
}
// Larger fields must not cost the reader the value inside them, or push a form off the screen.
for(const lang of ['th','en'])for(const width of [320,390]){
 const c=await b.newContext({viewport:{width,height:740},hasTouch:true,isMobile:true}),p=await c.newPage();
 await gotoRetry(p,`${base}/?lang=${lang}`,{waitUntil:'domcontentloaded'});await p.locator('#kStock').filter({hasText:'M'}).waitFor();await p.evaluate(()=>document.fonts.ready);
 if(width===390&&lang==='th'){
  const cut=await p.locator('#place').evaluate(e=>{const s=getComputedStyle(e),c=document.createElement('canvas').getContext('2d');c.font=s.font;const room=e.clientWidth-parseFloat(s.paddingLeft)-parseFloat(s.paddingRight)-18;return [...e.options].filter(o=>!o.hidden&&c.measureText(o.text).width>room).map(o=>o.text);});
  if(cut.length)problems.push(`home-${lang}-${width}: place names cut off in the header: ${cut.join(', ')}`);
 }
 await p.locator('.bottom-nav [data-tab=calculate]').first().tap();await p.locator('#end').waitFor();
 const over=await p.evaluate(w=>[...document.querySelectorAll('#calculationForm input,#calculationForm select')].filter(e=>e.getBoundingClientRect().right>w).map(e=>e.id),width);
 if(over.length)problems.push(`home-${lang}-${width}: wider than the phone: ${over.join(', ')}`);
 await c.close();
}
{const p=await b.newPage({viewport:{width:1440,height:900}});
 await gotoRetry(p,`${base}/?lang=th`,{waitUntil:'domcontentloaded'});await p.locator('#kStock').filter({hasText:'M'}).waitFor();await p.locator('#exploreProvinces').click();await p.locator('.province-row').first().waitFor();await p.emulateMedia({media:'print'});
 const rows=await p.locator('.province-row').evaluateAll(es=>es.filter(e=>e.getClientRects().length).length);if(rows!==77)problems.push(`home: ${rows} of 77 provinces print`);
 await gotoRetry(p,`${base}/sea.html?lang=th&country=THA`,{waitUntil:'domcontentloaded'});await p.locator('body[data-ready]').waitFor();
 if(!await p.locator('#countryNumbers').isVisible())problems.push('sea: the chosen country’s figures do not print');}
await b.close();
if(problems.length){console.error(problems.join('\n'));console.error(`FAIL readability: ${problems.length} problems`);process.exit(1);}
console.log('PASS readability: fields at 16px on phones, Thai leading and language marks, reduced motion, print.');

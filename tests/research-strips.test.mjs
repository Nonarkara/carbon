import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

// The research notebooks' strips were rewritten twice by agents and both times shipped the same errors:
// scope labels on the wrong footprints, a percentage the data do not give, an unsourced claim, a deleted
// heading, a credit table replaced by prose. These checks are the reason a third rewrite cannot ship them.
const docs={en:readFileSync('docs/RESEARCH.en.md','utf8'),th:readFileSync('docs/RESEARCH.th.md','utf8')};
const nfi=JSON.parse(readFileSync('public/data/ledger/nfi-check.json','utf8'));
const strips=s=>[...s.matchAll(/<div class="[a-z]+-strip">[\s\S]*?\n<\/div>\n(?=\n|[^<])/g)].map(m=>m[0]);

test('research strips: every tag a strip opens, it closes',()=>{
 for(const [lang,s] of Object.entries(docs))for(const block of strips(s))for(const tag of ['div','b','h4','small','p','span'])
  assert.equal((block.match(new RegExp(`<${tag}[ >]`,'g'))||[]).length,(block.match(new RegExp(`</${tag}>`,'g'))||[]).length,`${lang}: <${tag}> unbalanced in ${block.slice(0,80)}`);
});
test('research strips: Scope 1–3 are never labels on footprints (they are categories inside a corporate inventory)',()=>{
 for(const [lang,s] of Object.entries(docs))for(const block of strips(s))assert.doesNotMatch(block,/Scope [123] ·/,`${lang}: ${block.slice(0,80)}`);
});
test('research strips: the inventory comparison says what nfi-check.json says',()=>{
 const area=Math.round(100*(nfi.map.forest_area_ha/nfi.nfi.national.forest_area_ha-1)),mean=Math.round(100*(nfi.map.agb_mean_t_ha/nfi.nfi.national.agb_mean_t_ha-1));
 assert.match(docs.en,new RegExp(`— ${area}% more`));assert.match(docs.th,new RegExp(`มากกว่า ${area}%`));
 assert.match(docs.en,new RegExp(`— ${mean}% higher`));
 assert.match(docs.en,new RegExp(`${nfi.comparison.total_ratio_map_over_nfi.toFixed(1)}×`));
 for(const s of Object.values(docs))assert.doesNotMatch(s,/no comparable total|ไม่มียอดรวมที่เทียบ/,'an unsourced claim about the map');
});
test('research: the differences heading and the credit verification table survive any restyling',()=>{
 assert.match(docs.en,/^### What คาร์บอนนะ does differently$/m);assert.match(docs.th,/^### คาร์บอนนะทำอะไรต่างออกไป$/m);
 assert.match(docs.en,/\| Station \| What changes \| What must never change \| Where a reader verifies \|/);
 assert.match(docs.th,/\| สถานี \| อะไรเปลี่ยน \| อะไรห้ามเปลี่ยน \| ผู้อ่านตรวจสอบที่ไหน \|/);
});

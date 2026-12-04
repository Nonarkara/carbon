import test from 'node:test';
import assert from 'node:assert/strict';
import {markThai} from '../public/js/thai-lang.js';

test('Thai runs on an English page are marked, and nothing else changes',()=>{
 assert.equal(markThai('<td>include ป่าชุมชน (community)</td>'),'<td>include <span lang="th">ป่าชุมชน</span> (community)</td>');
 assert.equal(markThai('<b>฿431/tCO₂e</b>'),'<b>฿431/tCO₂e</b>','the baht sign is not Thai speech');
 for(const plain of ['<a title="ป่า">forest</a>','<option>ป่า</option>','<svg><text>ป่า</text></svg>','<text><tspan>a</tspan> ป่า</text>'])assert.equal(markThai(plain),plain);
});

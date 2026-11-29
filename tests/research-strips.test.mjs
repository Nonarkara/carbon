import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {marked} from 'marked';

const read = path => readFileSync(path, 'utf8');
const nfi = JSON.parse(read('public/data/ledger/nfi-check.json'));
const fixtures = {
  en: {
    tables: [['Quantity', 'Plain meaning', 3, 3], ['Footprint', 'Governing standard', 5, 5], ['Station', 'What changes', 4, 4]],
    differences: 'What คาร์บอนนะ does differently',
    inventory: 'National forest inventory (FREL)',
  },
  th: {
    tables: [['สิ่งที่ต้องแยก', 'ความหมายแบบอ่านง่าย', 3, 3], ['ฟุตพริ้นท์', 'มาตรฐานกำกับ', 5, 5], ['สถานี', 'อะไรเปลี่ยน', 4, 4]],
    differences: 'คาร์บอนนะทำอะไรต่างออกไป',
    inventory: 'การสำรวจทรัพยากรป่าไม้แห่งชาติ (FREL)',
  },
};

for (const [lang, fixture] of Object.entries(fixtures)) {
  const tokens = marked.lexer(read(`docs/RESEARCH.${lang}.md`));
  const tables = tokens.filter(token => token.type === 'table');
  const texts = tokens.flatMap(token => token.type === 'html' ? [token.raw] : []);
  test(`${lang}: comparison tables retain their rows, columns and reader headings`, () => {
    for (const [first, second, columns, rows] of fixture.tables) {
      const matches = tables.filter(table => table.header[0].text === first && table.header[1].text === second);
      assert.equal(matches.length, 1, first);
      assert.equal(matches[0].header.length, columns, first);
      assert.equal(matches[0].rows.length, rows, first);
      assert.ok(matches[0].rows.every(row => row.length === columns && row.every(cell => cell.text.trim())), first);
    }
    assert.ok(tokens.some(token => token.type === 'heading' && token.depth === 3 && token.text === fixture.differences));
    assert.doesNotMatch(texts.join('\n'), /class\s*=\s*["'][^"']*\b(?:number|comparison|claim|station)-strip\b/i,
      'Keep one canonical comparison rather than a second card version with divergent claims');
  });

  test(`${lang}: the inventory table matches the dated NFI evidence at its published precision`, () => {
    const table = tables.find(item => item.header[1]?.text === fixture.inventory);
    assert.ok(table);
    const national = nfi.nfi.national;
    const expected = [
      [(national.forest_area_ha / 1e6).toFixed(1), (nfi.map.forest_area_ha / 1e6).toFixed(1), (national.forest_area_ci95_ha / 1e6).toFixed(1)],
      [national.agb_mean_t_ha.toFixed(1), nfi.map.agb_mean_t_ha.toFixed(1), national.agb_mean_ci95_t_ha.toFixed(1)],
      [(national.agb_total_t / 1e9).toFixed(2), (nfi.map.agb_total_t / 1e9).toFixed(2), (national.agb_total_ci95_t / 1e9).toFixed(2)],
      [(national.carbon_stock_tco2e / 1e9).toFixed(2), '—', (national.carbon_stock_ci95_tco2e / 1e9).toFixed(2)],
    ];
    assert.equal(table.rows.length, expected.length);
    for (const [index, [inventory, map, interval]] of expected.entries()) {
      assert.deepEqual(table.rows[index][1].text.match(/\d+\.\d+/g), [inventory, interval]);
      assert.equal(table.rows[index][2].text.match(/^(?:\d+\.\d+|—)/)?.[0], map);
      assert.match(table.rows[index][1].text, /±/);
    }
  });
}

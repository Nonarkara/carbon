import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const specs=[
 ['sea-what-is-a-credit','A carbon credit, from the smoke upwards','เครดิตคาร์บอน ตั้งแต่ควันจนถึงตั๋วใบที่ซื้อขาย','Burn, then atmosphere, then the record that can be traded.','เผาไหม้ แล้วบรรยากาศ แล้วบันทึกที่ซื้อขายได้',['sea-market','sea-market-data']],
 ['sea-borders','How a credit crosses a border without being counted twice','เครดิตข้ามพรมแดนโดยไม่ถูกนับซ้ำ','Two NDC accounting balances, one transfer, one tonne.','ดุลบัญชี NDC สองประเทศ การโอนหนึ่งครั้ง คาร์บอนหนึ่งตัน',['sg-art6','sg-th-ia','unfccc-art6-manual','sg-icc-criteria','sg-icc-rollover','accf']],
 ['sea-industry','Where Southeast Asia\'s credits come from, and what that changes','เครดิตของเอเชียตะวันออกเฉียงใต้มาจากไหน และเปลี่ยนอะไร','Issuance by country, then the projects the market has not built.','การออกเครดิตรายประเทศ แล้วหมวดที่ตลาดยังไม่สร้าง',['sea-market','sea-market-data','acmf-vcm']]
];
export const creditChapters=specs.map(([id,en,th,se,st,sources])=>{const [bodyEn,bodyTh]=read(`./sea/${id}.md`).split('\n<!-- TH -->\n');if(!bodyTh)throw Error('Missing Thai '+id);return {id,group:'credits',title:{en,th},summary:{en:se,th:st},body:{en:bodyEn,th:bodyTh},sources,reviewed:id==='sea-borders'?'2026-11-25':'2026-10-20',related:id==='sea-what-is-a-credit'?['sea-borders','sea-industry','credits','scopes','fossil','atmosphere']:id==='sea-borders'?['sea-what-is-a-credit','sea-industry','credits','offsets','sea-governance']:['sea-what-is-a-credit','sea-borders','credits','sea-ecosystems'],diagram:{en:['Start from the physics of burning','Measure the change against a baseline','Pass independent review','Issue once, on a single registry'],th:['เริ่มจากฟิสิกส์ของการเผาไหม้','วัดการเปลี่ยนแปลงเทียบกรณีฐาน','ผ่านการทวนสอบอิสระ','ออกครั้งเดียว ในทะเบียนเดียว']}};});

const market=JSON.parse(read('../../public/data/sea/carbon-market.json'));
const snap=JSON.parse(read('../../public/data/sea/snapshot.json'));
export const creditMarket=market;
export const creditSnapshot=snap;

// Figures are drawn from the deployed JSON so a diagram can never drift from the numbers beside it.
export function creditFigures(lang){
 const th=lang==='th',esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const fig=(title,body,note='')=>{
  // Generate the text alternative from the same labels, including snapshot values.
  const labels=[...body.matchAll(/<text\b[^>]*>([\s\S]*?)<\/text>/g)].map(m=>m[1].replace(/<[^>]*>/g,' '));
  return `<figure class="illustration credit-figure"><p class="diagram-scroll-hint">${th?'เลื่อนภาพแนวนอนเพื่ออ่านรายละเอียด':'Scroll the diagram horizontally to read the detail'}</p><div class="credit-diagram-scroll" role="region" tabindex="0" aria-label="${esc(title)}"><svg viewBox="0 0 600 368" role="img" aria-label="${esc(title)}"><title>${esc(title)}</title>${body}</svg></div><figcaption>${esc(title)}</figcaption><details class="diagram-transcript"><summary>${th?'อ่านข้อความในภาพ':'Read the diagram labels as text'}</summary><ul>${labels.map(label=>`<li>${label}</li>`).join('')}</ul></details>${note?`<p class="illustration-note">${esc(note)}</p>`:''}</figure>`;
 };
 const out={};

 if(th){
  out['credit-physics']=fig('จากการเผาไหม้ถึงสมดุลพลังงานที่เปลี่ยนไป',
  `<defs><marker id="aA" markerWidth="9" markerHeight="9" refX="7" refY="4" orient="auto"><path d="M0 0L8 4L0 8Z" fill="#161616"/></marker><marker id="aB" markerWidth="9" markerHeight="9" refX="7" refY="4" orient="auto"><path d="M0 0L8 4L0 8Z" fill="#bd251b"/></marker></defs>
<rect x="14" y="14" width="120" height="76" fill="#ffdf00" stroke="#161616" stroke-width="2"/><text x="74" y="44" font-size="14" text-anchor="middle" font-weight="600">เผาไหม้</text><text x="74" y="66" font-size="11" text-anchor="middle">ถ่านหิน น้ำมัน ไม้</text>
<path d="M140 52H178" stroke="#161616" stroke-width="2.5" marker-end="url(#aA)"/>
<rect x="184" y="14" width="132" height="76" fill="#fff4d6" stroke="#161616" stroke-width="2"/><text x="250" y="44" font-size="13" text-anchor="middle">C + O₂ → CO₂</text><text x="250" y="66" font-size="11" text-anchor="middle">คาร์บอนหลุดจากของแข็ง</text>
<path d="M322 52H360" stroke="#161616" stroke-width="2.5" marker-end="url(#aA)"/>
<rect x="366" y="10" width="220" height="150" fill="#cfe0f5" stroke="#161616" stroke-width="2"/>
<text x="476" y="30" font-size="13" text-anchor="middle" font-weight="600">บรรยากาศ</text>
<path d="M382 54H570" stroke="#8a99a8" stroke-width="1.5"/>
<text x="384" y="70" font-size="10">แสงอาทิตย์ (คลื่นสั้น) ผ่านลงมา</text>
<path d="M372 88H570" stroke="#bd251b" stroke-width="2.5" marker-end="url(#aB)"/>
<text x="384" y="104" font-size="10">ความร้อนที่พื้นผิวปล่อยกลับ (อินฟราเรด)</text>
<path d="M372 88V118" stroke="#bd251b" stroke-width="2" stroke-dasharray="4 3"/>
<text x="384" y="122" font-size="10" fill="#bd251b">CO₂ ดูดซับและปล่อยกลับลงมา</text>
<text x="384" y="136" font-size="10" font-weight="600">CO₂ มากขึ้น →</text>
<text x="384" y="150" font-size="10" font-weight="600">พลังงานที่หลุดออกอวกาศน้อยลง</text>
<rect x="14" y="180" width="572" height="52" fill="#fff" stroke="#161616" stroke-width="2"/><text x="30" y="202" font-size="12" font-weight="600">ผลสองข้อที่สำคัญ</text><text x="30" y="222" font-size="11">๑ สะสม — CO₂ ที่เพิ่มในปีนี้ยังอยู่ในสมดุลนาน หักล้างทันทีไม่ได้  ๒ ระดับโลก — โมเลกุดไม่เคารพพรมแดน</text>
<rect x="14" y="248" width="572" height="76" fill="#edf1ff" stroke="#1643c5" stroke-width="2"/><text x="30" y="270" font-size="12" font-weight="600">สิ่งที่เครดิตไม่ได้ทำ</text><text x="30" y="290" font-size="11">มันไม่ได้ลบก๊าซที่ปล่อยไปแล้ว มันไม่ได้ทำให้อากาศเย็นลง</text><text x="30" y="310" font-size="11">มันเป็น “บันทึกของความต่าง” ที่วัดได้ ตรวจแล้ว และเขียนลงทะเบียนไว้ครั้งเดียว</text>`, th?'ภาพนี้อธิบายว่าทำไมกฎทุกข้อในสาขานี้จึงเกี่ยวกับการไม่ให้ตันเดียวกันถูกนับซ้ำ ไม่ใช่เรื่องความสะอาดของอากาศ':'This figure explains why every rule in the field is about not counting the same tonne twice, not about cleaning the air.');

  out['credit-layers']=fig('ชั้นของบรรยากาศ และที่ที่ CO₂ ทำงาน',
  `<rect x="14" y="14" width="572" height="58" fill="#ffffff" stroke="#161616" stroke-width="2"/>
<text x="24" y="46" font-size="15" font-weight="600">อวกาศ</text>
<text x="162" y="46" font-size="12">พลังงานออกจากระบบไปยังอวกาศตรงนี้</text>
<rect x="14" y="72" width="572" height="96" fill="#eef2f7" stroke="#161616" stroke-width="2"/>
<text x="24" y="94" font-size="13" font-weight="600">สตราโตสเฟียร์</text>
<text x="24" y="111" font-size="10.5">16–50 กม.</text>
<rect x="14" y="120" width="136" height="24" fill="#ffd9a0" stroke="#161616" stroke-width="2"/>
<text x="24" y="136" font-size="10.5">โอโซน (O₃)</text>
<text x="162" y="94" font-size="12.5" font-weight="600">ชั้นโอโซนอยู่ที่นี่ ในสตราโตสเฟียร์</text>
<text x="162" y="112" font-size="11">ถูกทำลายด้วยคลอรีนและโบรมีนจาก CFC และฮาลอน</text>
<text x="162" y="130" font-size="11">คาร์บอนไดออกไซด์ไม่ได้ทำให้โอโซนหาย</text>
<text x="162" y="152" font-size="11">ชั้นนี้อยู่เหนือสภาพอากาศ และไม่ใช่สิ่งที่เครดิตเคลื่อนย้าย</text>
<rect x="14" y="168" width="572" height="132" fill="#dceaf4" stroke="#161616" stroke-width="2"/>
<text x="24" y="192" font-size="13" font-weight="600">โทรโพสเฟียร์</text>
<text x="24" y="209" font-size="10.5">0–16 กม.</text>
<circle cx="40" cy="240" r="4" fill="#bd251b"/><circle cx="56" cy="252" r="4" fill="#bd251b"/><circle cx="44" cy="264" r="4" fill="#bd251b"/>
<text x="70" y="258" font-size="10.5">CO₂</text>
<text x="162" y="192" font-size="12.5" font-weight="600">ชั้นที่เราอาศัยอยู่ สภาพอากาศเกิดที่นี่</text>
<text x="162" y="210" font-size="11">ปรากฏการณ์เรือนกระจกเกิดเกือบทั้งหมดที่นี่</text>
<text x="162" y="228" font-size="11">CO₂ ดูดกลืนรังสีอินฟราเรดที่ออกจากพื้นผิว แล้วปล่อยกลับลงมาส่วนหนึ่ง</text>
<text x="162" y="244" font-size="11">พลังงานจึงออกไปยังอวกาศน้อยลง</text>
<text x="162" y="270" font-size="11">เครดิตไม่ได้ไปยกเลิกแก๊สที่อยู่ในอากาศแล้ว</text>
<rect x="14" y="300" width="572" height="40" fill="#ecebe4" stroke="#161616" stroke-width="2"/>
<text x="24" y="326" font-size="12" font-weight="600">พื้นผิว</text>
<text x="162" y="326" font-size="11">การเผาไหม้เกิดขึ้นที่นี่ ถ่านหิน น้ำมัน แก๊ส ไม้ และไฟป่า</text>
<rect x="14" y="340" width="572" height="26" fill="#fff9d7" stroke="#161616" stroke-width="2"/>
<text x="24" y="355" font-size="11">การเผาไหม้ไม่ได้ทำลายชั้นโอโซน แต่เปลี่ยนสมดุลพลังงานของชั้นที่เราอาศัยอยู่</text>`);
  out['credit-anatomy']=fig('องค์ประกอบของการอ้างสิทธิ์หนึ่งหน่วย',
  `<rect x="16" y="16" width="568" height="86" fill="#fff" stroke="#161616" stroke-width="2"/>
<text x="32" y="40" font-size="12" font-weight="600">สิ่งที่ทำให้ข้ออ้างนี้เป็นเครดิต ไม่ใช่แค่คำพูด</text>
${[['วัดได้','มีตัวเลขและวันที่'],['ลด/กักเก็บ','เทียบกับกรณีฐาน'],['ทวนสอบ','หน่วยงานอิสระตรวจซ้ำ'],['ทะเบียน','บันทึกที่เดียว'],['ออก','หลังผ่านทุกขั้น']].map((r,i)=>`<rect x="${34+i*110}" y="${52}" width="98" height="38" fill="#1643c5"/><text x="${83+i*110}" y="${68}" font-size="11" fill="#fff" text-anchor="middle" font-weight="600">${r[0]}</text><text x="${83+i*110}" y="${83}" font-size="9" fill="#fff" text-anchor="middle">${r[1]}</text>`).join('')}
<rect x="16" y="118" width="568" height="196" fill="#fff" stroke="#161616" stroke-width="2"/>
<text x="32" y="142" font-size="12" font-weight="600">สิ่งที่แต่ละข้อกันไม่ให้เกิด</text>
${[['ไม่มีวันที่','แผนลอย ๆ ที่ไม่มีตัวเลข'],['ไม่มีกรณีฐาน','ให้เครดิตสิ่งที่จะเกิดอยู่แล้ว'],['ไม่มีผู้ตรวจ','เชื่อสเปรดชีตของผู้พัฒนาเอง'],['ไม่มีทะเบียน','ผู้ซื้อสองรายอ้างหนึ่งตันกัน'],['ออกเร็วเกินไป','เครดิตของสิ่งที่ยังไม่เกิดขึ้น']].map((r,i)=>{const y=160+i*30;return `<rect x="34" y="${y}" width="530" height="24" fill="${i%2?'#f7f7f5':'#fff'}" stroke="#ccccca"/><text x="44" y="${y+16}" font-size="11" font-weight="600">${r[0]}</text><text x="180" y="${y+16}" font-size="11" fill="#383838">${r[1]}</text>`;}).join('')}`);
 }else{
  out['credit-physics']=fig('From burning to a changed energy balance',
  `<defs><marker id="aA" markerWidth="9" markerHeight="9" refX="7" refY="4" orient="auto"><path d="M0 0L8 4L0 8Z" fill="#161616"/></marker><marker id="aB" markerWidth="9" markerHeight="9" refX="7" refY="4" orient="auto"><path d="M0 0L8 4L0 8Z" fill="#bd251b"/></marker></defs>
<rect x="14" y="14" width="120" height="76" fill="#ffdf00" stroke="#161616" stroke-width="2"/><text x="74" y="44" font-size="14" text-anchor="middle" font-weight="600">Burning</text><text x="74" y="66" font-size="11" text-anchor="middle">coal · oil · wood</text>
<path d="M140 52H178" stroke="#161616" stroke-width="2.5" marker-end="url(#aA)"/>
<rect x="184" y="14" width="132" height="76" fill="#fff4d6" stroke="#161616" stroke-width="2"/><text x="250" y="44" font-size="13" text-anchor="middle">C + O₂ → CO₂</text><text x="250" y="66" font-size="10" text-anchor="middle">carbon leaves a solid</text>
<path d="M322 52H360" stroke="#161616" stroke-width="2.5" marker-end="url(#aA)"/>
<rect x="366" y="10" width="220" height="150" fill="#cfe0f5" stroke="#161616" stroke-width="2"/>
<text x="476" y="30" font-size="13" text-anchor="middle" font-weight="600">Atmosphere</text>
<path d="M382 54H570" stroke="#8a99a8" stroke-width="1.5"/>
<text x="384" y="70" font-size="9.5">sunlight (shortwave) passes through</text>
<path d="M372 88H570" stroke="#bd251b" stroke-width="2.5" marker-end="url(#aB)"/>
<text x="384" y="104" font-size="9.5">surface re-radiates (infrared)</text>
<path d="M372 88V118" stroke="#bd251b" stroke-width="2" stroke-dasharray="4 3"/>
<text x="384" y="122" font-size="9.5" fill="#bd251b">CO₂ absorbs and re-emits downward</text>
<text x="384" y="150" font-size="10" font-weight="600">more CO₂ → less energy leaves to space</text>
<rect x="14" y="180" width="572" height="84" fill="#fff" stroke="#161616" stroke-width="2"/><text x="30" y="202" font-size="12" font-weight="600">Two consequences that matter</text><text x="30" y="222" font-size="11"><tspan x="30" dy="0">① Cumulative — CO₂ added this year stays in the balance.</tspan><tspan x="30" dy="16">Removing CO₂ later does not undo the warming during that interval.</tspan><tspan x="30" dy="16">② Global — the molecule respects no border.</tspan></text>
<rect x="14" y="280" width="572" height="76" fill="#edf1ff" stroke="#1643c5" stroke-width="2"/><text x="30" y="302" font-size="12" font-weight="600">What a credit does not do</text><text x="30" y="322" font-size="11">It does not remove the gas already emitted. It does not cool the atmosphere.</text><text x="30" y="342" font-size="11">It is a record of a difference — measured, verified, and written down once.</text>`, th?'ภาพนี้อธิบายว่าทำไมกฎทุกข้อในสาขานี้จึงเกี่ยวกับการไม่ให้ตันเดียวกันถูกนับซ้ำ ไม่ใช่เรื่องความสะอาดของอากาศ':'This figure explains why every rule in the field is about not counting the same tonne twice, not about cleaning the air.');

  out['credit-layers']=fig('The layers of the atmosphere, and where CO₂ acts',
  `<rect x="14" y="14" width="572" height="58" fill="#ffffff" stroke="#161616" stroke-width="2"/>
<text x="24" y="46" font-size="15" font-weight="600">Space</text>
<text x="162" y="46" font-size="12">Energy leaves to space here.</text>
<rect x="14" y="72" width="572" height="96" fill="#eef2f7" stroke="#161616" stroke-width="2"/>
<text x="24" y="94" font-size="13" font-weight="600">Stratosphere</text>
<text x="24" y="111" font-size="10.5">16–50 km</text>
<rect x="14" y="120" width="136" height="24" fill="#ffd9a0" stroke="#161616" stroke-width="2"/>
<text x="24" y="136" font-size="10.5">Ozone (O₃)</text>
<text x="162" y="94" font-size="12.5" font-weight="600">The ozone layer sits here, in the stratosphere</text>
<text x="162" y="112" font-size="11">Thinned by chlorine and bromine from CFCs and halons.</text>
<text x="162" y="130" font-size="11">Carbon dioxide does not deplete it.</text>
<text x="162" y="152" font-size="11">It is above the weather, and it is not what a credit moves.</text>
<rect x="14" y="168" width="572" height="132" fill="#dceaf4" stroke="#161616" stroke-width="2"/>
<text x="24" y="192" font-size="13" font-weight="600">Troposphere</text>
<text x="24" y="209" font-size="10.5">0–16 km</text>
<circle cx="40" cy="240" r="4" fill="#bd251b"/><circle cx="56" cy="252" r="4" fill="#bd251b"/><circle cx="44" cy="264" r="4" fill="#bd251b"/>
<text x="70" y="258" font-size="10.5">CO₂</text>
<text x="162" y="192" font-size="12.5" font-weight="600">The layer we live in — the weather happens here</text>
<text x="162" y="210" font-size="11">Almost all of the greenhouse effect happens here.</text>
<text x="162" y="228" font-size="11">CO₂ absorbs infrared leaving the surface and re-emits part</text>
<text x="162" y="244" font-size="11">of it back down, so less energy reaches space.</text>
<text x="162" y="270" font-size="11">A credit does not act on the gas already in the air.</text>
<rect x="14" y="300" width="572" height="40" fill="#ecebe4" stroke="#161616" stroke-width="2"/>
<text x="24" y="326" font-size="12" font-weight="600">Surface</text>
<text x="162" y="326" font-size="11">Burning happens here — coal, oil, gas, wood, and fire.</text>
<rect x="14" y="340" width="572" height="26" fill="#fff9d7" stroke="#161616" stroke-width="2"/>
<text x="24" y="355" font-size="11">Burning does not damage the ozone layer. It changes the energy balance of the layer we live in.</text>`);
  out['credit-anatomy']=fig('Anatomy of one credit claim',
  `<rect x="16" y="16" width="568" height="86" fill="#fff" stroke="#161616" stroke-width="2"/>
<text x="32" y="40" font-size="12" font-weight="600">What makes this a credit rather than a sentence</text>
${[['Measured','number + date'],['Changed','vs a baseline'],['Verified','independent body'],['Registered','one ledger'],['Issued','after all gates']].map((r,i)=>`<rect x="${34+i*110}" y="${52}" width="98" height="38" fill="#1643c5"/><text x="${83+i*110}" y="${68}" font-size="11" fill="#fff" text-anchor="middle" font-weight="600">${r[0]}</text><text x="${83+i*110}" y="${83}" font-size="9" fill="#fff" text-anchor="middle">${r[1]}</text>`).join('')}
<rect x="16" y="118" width="568" height="196" fill="#fff" stroke="#161616" stroke-width="2"/>
<text x="32" y="142" font-size="12" font-weight="600">The failure each element prevents</text>
${[['No date','an intention with no number'],['No baseline','crediting what was going to happen'],['No reviewer','trusting the developer\'s own sheet'],['No registry','two buyers claiming one tonne'],['Issued early','a credit for something not yet real']].map((r,i)=>{const y=160+i*30;return `<rect x="34" y="${y}" width="530" height="24" fill="${i%2?'#f7f7f5':'#fff'}" stroke="#ccccca"/><text x="44" y="${y+16}" font-size="11" font-weight="600">${r[0]}</text><text x="180" y="${y+16}" font-size="11" fill="#383838">${r[1]}</text>`;}).join('')}`);
 }

 // --- Corresponding adjustment: the same arithmetic diagram in both languages, drawn from the treaty text.
 const host=th?'ประเทศ ย (เจ้าบ้าน / ผู้ขาย)':'Country Y (host / seller)',buyer=th?'ประเทศ ข (ผู้ซื้อ)':'Country X (buyer)';
 const rows=th?
  [['1. เกิดผลลดก๊าซ 5 tCO₂e','ลดหรือดูดกลับจริง 5','—'],
   ['2. ทวนสอบและออกหน่วย','ทะเบียนตามกติกาโครงการ','—'],
   ['3. อนุญาตการโอน','อนุญาตวัตถุประสงค์การใช้','—'],
   ['4. ปรับเมื่อโอนครั้งแรก','ดุลการปล่อย NDC +5','—'],
   ['5. ผู้ซื้อใช้ตาม NDC','—','ดุลการปล่อย NDC −5'],
   ['6. บัญชีก๊าซทางกายภาพ','ไม่เปลี่ยนเพราะการโอน','ไม่เปลี่ยนเพราะการโอน']]:
  [['1. Mitigation of 5 tCO₂e','reduces or removes 5','—'],
   ['2. Verified units issued','programme registry','—'],
   ['3. Host authorises transfer','authorised purpose of use','—'],
   ['4. First-transfer adjustment','NDC emissions balance +5','—'],
   ['5. Buyer uses toward NDC','—','NDC emissions balance −5'],
   ['6. Physical GHG inventory','unchanged by transfer','unchanged by transfer']];
 out['border-article6']=fig(th?'การปรับสมดุลตามข้อ 6: หนึ่งตัน นับได้ครั้งเดียว':'Article 6 corresponding adjustment: one tonne, counted once',
 `<text x="60" y="26" font-size="12" font-weight="600">${esc(host)}</text><text x="380" y="26" font-size="12" font-weight="600">${esc(buyer)}</text>
<rect x="16" y="36" width="568" height="188" fill="#fff" stroke="#161616" stroke-width="2"/>
<line x1="316" y1="36" x2="316" y2="224" stroke="#161616" stroke-width="1.5"/>
${rows.map((r,i)=>{const y=48+i*29;const key=(i===2||i===4);return `<rect x="22" y="${y}" width="566" height="26" fill="${key?(i===2?'#ffdf00':'#1643c5'):'#f7f7f5'}"/><text x="30" y="${y+17}" font-size="10.5" font-weight="600"${key&&i===4?' fill="#fff"':''}>${r[0]}</text><text x="176" y="${y+17}" font-size="10"${key&&i===4?' fill="#fff"':''}>${r[1]}</text><text x="330" y="${y+17}" font-size="10"${key&&i===4?' fill="#fff"':''}>${r[2]}</text>`;}).join('')}
<rect x="16" y="238" width="568" height="92" fill="#edf1ff" stroke="#1643c5" stroke-width="2"/>
<text x="30" y="260" font-size="12" font-weight="600">${th?'สิ่งที่ไม่เปลี่ยน':'What did not change'}</text>
<text x="30" y="280" font-size="11">${th?'การโอนเองไม่ปล่อยหรือดูดก๊าซเพิ่ม ผลกายภาพมาจากโครงการ':'The transfer itself emits or removes nothing; mitigation happens in the project.'}</text>
<text x="30" y="298" font-size="11" font-weight="600">${th?'สิ่งที่เปลี่ยนคือ “สิทธิ์ในการนับ” ไม่ใช่สภาพแวดล้อม':'What moved is permission to count — not the environment.'}</text>
<text x="30" y="313" font-size="9.5">${th?'UNFCCC คู่มือข้อ 6.2 · ตัวอย่างการใช้ตาม NDC ไม่ใช่ลำดับบังคับของทุกโครงการ':'UNFCCC Article 6.2 manual · NDC-use example, not a universal issuance sequence'}</text>`,th?'ปรับดุลการปล่อยตาม NDC ไม่แก้บัญชีก๊าซทางกายภาพ การใช้เพื่อวัตถุประสงค์อื่นมีกติกาเฉพาะ':'Adjust the NDC emissions balance, not the physical inventory. Other authorised uses have their own rules.');

 const iaRows=market.article6.singapore_ias.filter(r=>r.region==='asean');
 out['border-ledger']=fig(th?`คู่เจรจาข้อ 6 ของสิงคโปร์: อาเซียน ${iaRows.length} ระบุมีผล ${iaRows.filter(r=>r.status==='entered_into_force').length}`:`Singapore Article 6 partners: ${iaRows.length} ASEAN, ${iaRows.filter(r=>r.status==='entered_into_force').length} marked in force`,
 `<rect x="16" y="14" width="568" height="120" fill="#fff" stroke="#161616" stroke-width="2"/>
<text x="30" y="32" font-size="12" font-weight="600">${th?'รายชื่อเจรจาสรุปสาระสำคัญหรือลงนาม · 20 พ.ย. 2026':'Negotiations concluded or IA signed · publisher 20 Nov 2026'}</text>
${iaRows.map((r,i)=>{const y=42+i*16;const live=r.status==='entered_into_force';return `<text x="34" y="${y+10}" font-size="11" font-weight="600">${esc(r.country)}</text><rect x="200" y="${y}" width="350" height="14" fill="${live?'#1643c5':'#f0f0ee'}" stroke="#161616"/><text x="210" y="${y+11}" font-size="9.5" fill="${live?'#fff':'#161616'}">${live?(th?'ผู้เผยแพร่ระบุว่ามีผลบังคับใช้':'Publisher marks entered into force'):(th?'มีชื่อ แต่ไม่ได้ระบุว่ามีผลบังคับใช้':'Listed; not marked entered into force')}</text>`;}).join('')}
<text x="30" y="119" font-size="9.5" fill="#383838">${th?'รายชื่อรวม 14 ประเทศ ไม่ใช่หลักฐานว่าลงนามครบ 14 ข้อตกลง':'14 partners in a grouped list does not prove 14 signed agreements'}</text>
<rect x="16" y="140" width="568" height="96" fill="#fff4d6" stroke="#161616" stroke-width="2"/>
<text x="30" y="162" font-size="12" font-weight="600">${th?'ข้อตกลงเป็นเงื่อนไขหนึ่ง ยังต้องตรวจเครดิตแต่ละหน่วย':'An IA is one gate; each credit still needs eligibility checks'}</text>
<text x="30" y="184" font-size="11">${th?'กรอบ ICC สิงคโปร์ต้องมี IA และผ่านเกณฑ์ การอนุญาต และการส่งมอบ':'Singapore ICC use requires an IA, eligibility, authorisation and surrender.'}</text>
<text x="30" y="204" font-size="11">${th?'โควตาฐาน 5% ของการปล่อยที่เสียภาษี ไม่ใช่ 5% ของเงินภาษี':'Base quota: 5% of taxable emissions, not 5% of the monetary tax bill.'}</text>
<text x="30" y="221" font-size="9.5" fill="#383838">${th?'โควตาปี 2025 ที่เหลือยกไปปี 2026 ได้ ตรวจคำแนะนำล่าสุดก่อนใช้':'Unused 2025 quota may carry into 2026; check current guidance before use'}</text>
<rect x="16" y="242" width="568" height="94" fill="#edf1ff" stroke="#1643c5" stroke-width="2"/>
<text x="30" y="264" font-size="12" font-weight="600">${th?'ทำไมเครื่องมือนี้แสดงทะเบียนไทย':'Why this tool shows the Thai registry'}</text>
<text x="30" y="285" font-size="11">${th?'ไทย ลาว และเวียดนามถูกระบุว่ามีผลแล้ว ณ วันที่ตรวจ':'Thailand, Lao PDR and Vietnam are marked in force at this check.'}</text>
<text x="30" y="305" font-size="11">${th?'ระบบเชื่อมชุดข้อมูล T-VER เท่านั้น ไม่ได้สรุปว่าประเทศอื่นไม่มีทะเบียน':'Only T-VER is integrated here; this does not mean other countries lack registries.'}</text>
<text x="30" y="321" font-size="9.5" fill="#383838">${th?'ACCF เป็นกรอบของสมาคมธุรกิจ ไม่ใช่อนุสัญญาอาเซียน และไม่ไล่หาความเป็นเอกฉันท์':'The ACCF is an industry framework, not an ASEAN treaty, and does not seek uniformity.'}</text>`,th?'สถานะข้อตกลงเปลี่ยนได้ตลอดเวลา ตรวจสอบก่อนอ้างอิงเสมอ':'Agreement status is time-sensitive. Re-check before citing.');

 // Regional issuance, drawn from the deployed market JSON.
 const bc=market.issuance.by_country.filter(r=>r.total>0).sort((a,b)=>b.total-a.total);
 const maxT=bc[0].total;
 out['industry-issuance']=fig(th?`เครดิตสะสม 2539-2567 รายประเทศ (ล้านเครดิต)`:`Cumulative issuance 1996–2024 by country (million credits)`,
 `<rect x="16" y="12" width="568" height="256" fill="#fff" stroke="#161616" stroke-width="2"/>
<text x="30" y="32" font-size="11.5" font-weight="600">${th?'ประเทศ · รวมทุกหมวด · ที่มา ISEAS/Berkeley':'Country · all sectors · source ISEAS / Berkeley Carbon Trading Project'}</text>
${bc.map((r,i)=>{const y=44+i*21;const w=Math.max(2,r.total/maxT*300);return `<text x="30" y="${y+13}" font-size="10.5">${esc(r.iso3)}</text><rect x="76" y="${y+2}" width="${w.toFixed(1)}" height="13" fill="#1643c5"/><text x="${(80+w).toFixed(1)}" y="${y+13}" font-size="10" font-weight="600">${r.total.toFixed(2)}</text>`;}).join('')}
<rect x="16" y="276" width="568" height="52" fill="#fff4d6" stroke="#161616" stroke-width="2"/>
<text x="30" y="296" font-size="11" font-weight="600">${th?'บรูไนไม่ปรากฏเพราะไม่มีข้อมูล ไม่ใช่เพราะไม่ได้ออกเครดิต':'Brunei is absent because there is no data, not because it issued nothing'}</text>
<text x="30" y="315" font-size="10.5">${th?'และธนาคารโลกรายงานมากกว่า 350 ล้านในช่วงเดียวกัน — ช่องว่างคือความครอบคลุมของฐานข้อมูล':'The World Bank records over 350 million for the same period; the gap is database coverage'}</text>`,th?'217.46 ล้านเครดิตเป็นตัวเลขล่างที่มีแหล่งกำเนิดชัดเจน ไม่ใช่เพดานของภูมิภาค':'217.46 million is the lower, specifically sourced figure — never a regional ceiling.');

 const sectors=market.issuance.by_sector;
 // One row per published sector, derived from the data rather than picked by index. A hand-picked list
 // silently dropped 'other' (1.9%), so the shares on screen added to 98.1% and nobody could say why.
 const SECTOR_ROW={
  forestry_land_use:['Forestry & land use','ป่าไม้และที่ดิน','สร้างเครดิตได้แล้ว แต่เป็นคอขวดด้านการกลับคืน','Built — but the reversal-risk concentration'],
  renewable_energy:['Renewable energy','พลังงานหมุนเวียน','ลงทุนไปแล้ว','Invested'],
  household_community:['Household & community','ครัวเรือนและชุมชน','บางส่วน','Partial'],
  waste:['Waste','ขยะ','ยังน้อย','Thin'],
  agriculture:['Agriculture','เกษตรกรรม','เกือบไม่มี — ช่องว่างที่ใหญ่ที่สุด','Almost absent — the largest gap'],
  other:['Other','อื่น ๆ','ส่วนที่เหลือจากโครงการผสม','Small residual across mixed project types']};
 // The sector name has to be in the reader's language. A Thai figure that labelled its bars
 // "Forestry & land use" and "Waste" was a bilingual mix inside one panel.
 const gap=sectors.map(s=>{const r=SECTOR_ROW[s.sector];return {k:th?r[1]:r[0],f:th?r[2]:r[3],v:s.share_pct,key:s.sector};});
 const highlight='agriculture';
 out['industry-gap']=fig(th?'สัดส่วนตามหมวด และช่องว่างที่ยังไม่ถูกสร้าง':'Sector share, and the gap the market has not built',
 `<rect x="16" y="12" width="568" height="212" fill="#fff" stroke="#161616" stroke-width="2"/>
<text x="30" y="32" font-size="11.5" font-weight="600">${th?'เครดิตสะสม 2539-2567 แยกตามหมวด':'Cumulative 1996–2024 by sector'}</text>
${gap.map((g,i)=>{const y=44+i*29;return `<text x="30" y="${y+12}" font-size="10.5" font-weight="600">${esc(g.k)}</text><rect x="176" y="${y+1}" width="${(g.v/100*250).toFixed(1)}" height="13" fill="${g.key===highlight?'#ffdf00':'#1643c5'}"/><text x="${(180+g.v/100*250).toFixed(1)}" y="${y+12}" font-size="10" font-weight="600">${g.v}%</text><text x="30" y="${y+24}" font-size="9.5" fill="#383838">${esc(g.f)}</text>`;}).join('')}
<rect x="16" y="232" width="568" height="52" fill="#fff" stroke="#161616" stroke-width="2"/>
<text x="30" y="252" font-size="11" font-weight="600">${th?'ความเสี่ยงกระจุกตัวที่รายงาน ACMF ระบุ':'The concentration risk ACMF flags'}</text>
<text x="30" y="271" font-size="10.5">${th?'โครงการ NBS มี 5.3% ของโครงการ แต่สร้างเครดิต 73% ของปริมาณ':'NBS projects are 5.3% of projects but 73% of issuance'}</text>
<rect x="16" y="292" width="568" height="52" fill="#edf1ff" stroke="#1643c5" stroke-width="2"/>
<text x="30" y="312" font-size="11" font-weight="600">${th?'ช่องว่างของการยกเลิกเครดิต':'The retirement gap'}</text>
<text x="30" y="331" font-size="10.5">${th?'จาก 65.76 ล้านตันที่ยกเลิก มีเพียง 1.73 ล้านตัน (2.6%) ที่ยกเลิกให้หน่วยงานในอาเซียน':'Of 65.76 Mt retired, only 1.73 Mt (2.6%) was for ASEAN entities'}</text>`,th?'อุปทานส่วนใหญ่ของภูมิภาคถูกส่งออกไปเป็นคำกล่าวอ้างของผู้อื่น':'Most of the region\'s supply has historically left as other people\'s claims.');
 return out;
}

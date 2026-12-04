// Thai inside an English page needs its own language mark: without it a screen reader spells Thai out
// in an English voice. Wraps each run of Thai text in finished HTML; attributes are left alone, and so
// are elements that may hold only plain text.
const PLAIN=/^\/?(text|tspan|title|option|script|style|textarea)$/i,RUN=/[ก-ฺเ-๛]+(?:[\s.\-–()]+[ก-ฺเ-๛]+)*/g;
export const markThai=html=>html.replace(/(<(\/?[a-z][a-z0-9]*)\b[^>]*>|^)([^<]+)/gi,(whole,tag,name,text)=>name&&PLAIN.test(name)?whole:tag+text.replace(RUN,'<span lang="th">$&</span>'));

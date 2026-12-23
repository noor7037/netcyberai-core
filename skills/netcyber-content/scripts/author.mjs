// A short way to write a chapter. A chapter source is a .mjs file that calls chapter({...}); this module turns the short
// forms into the full format of reader/CONTRACT.md and labs/CONTRACT.md and writes both files. It adds no words of its
// own except the standard assertion-reason explanations. The checkers still judge the result.
//
//   Text       'English || हिंदी'   both languages;   '= 1.62 cm'   the same in both (numbers, formulas).
//   Items      m(bloom, q, [right, why], [wrong, why], [wrong, why], [wrong, why])   the right option is written first;
//              the builder moves it so the right places are spread evenly. Add 'comp' last for a data-based question.
//              ar(bloom, assertion, reason, answer 0-3, why)   cs(bloom, stem, [q, [right, why], …], …)
//              sh(bloom, q, model, [rubric…])   lg(bloom, q, model, [5 rubric points])
//   Diagram    dia(title, height, svgBody, { key: text }, caption, alt, [notice…])  with L, N, R, P to draw.
//   Labs       lab(topic n, slug, template, level, minutes, title, config, [steps])  with doo, pre, exp, chk, fin.
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../../..');
let turn = 0;
const place = (opts) => { // spread the right answer over the four places
  const at = [2, 0, 3, 1][turn++ % 4], wrong = opts.slice(1), out = [];
  for (let i = 0; i < 4; i++) out.push(i === at ? opts[0] : wrong.shift());
  return { options: out.map((o) => o[0]), answer: at, why: out.map((o) => o[1]) };
};
export const m = (bloom, q, ...o) => { const comp = o[o.length - 1] === 'comp' && o.pop(); return { type: 'mcq', bloom, q, ...place(o), ...(comp ? { comp: true } : {}) }; };
export const cs = (bloom, stem, ...parts) => ({ type: 'case', bloom, stem, parts: parts.map(([q, ...o]) => ({ q, ...place(o) })) });
export const sh = (bloom, q, model, rubric) => ({ type: 'short', bloom, q, marks: rubric.length, model, rubric });
export const lg = (bloom, q, model, rubric) => ({ type: 'long', bloom, q, marks: 5, model, rubric });
const AR = [
  ['Both are true and the reason explains the assertion.', 'दोनों सही हैं और कारण, कथन को समझाता है।'], ['Both are true, but the reason does not explain the assertion.', 'दोनों सही हैं, पर कारण, कथन को नहीं समझाता।'],
  ['The assertion is true and the reason is false.', 'कथन सही है और कारण ग़लत है।'], ['The assertion is false and the reason is true.', 'कथन ग़लत है और कारण सही है।']];
export const ar = (bloom, assertion, reason, answer, why) => {
  const [en, hi] = why.split(' || '), truth = AR[answer];
  return { type: 'ar', bloom, assertion, reason, answer, why: [0, 1, 2, 3].map((i) => (i === answer ? `${truth[0]} ${en} || ${truth[1]} ${hi}` : `This does not fit here. ${truth[0]} ${en} || यह यहाँ ठीक नहीं बैठता। ${truth[1]} ${hi}`)) };
};
const INK = '#1C1B1A';
export const L = (k, x, y, o = {}) => `<text data-t="${k}" x="${x}" y="${y}" font-size="${o.s || 14}" font-weight="${o.w || 600}" text-anchor="${o.a || 'middle'}" fill="${o.f || INK}"${o.c ? ` class="${o.c}"` : ''}/>`;
export const N = (t, x, y, o = {}) => `<text x="${x}" y="${y}" font-size="${o.s || 16}" font-weight="${o.w || 700}" text-anchor="${o.a || 'middle'}" fill="${o.f || INK}"${o.c ? ` class="${o.c}"` : ''}>${t}</text>`;
export const R = (x, y, w, h, f = '#FFFDF9', st = '#E7E1D6', rx = 10, c = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${f}" stroke="${st}" stroke-width="1.5"${c ? ` class="${c}"` : ''}/>`;
export const P = (d, st = INK, w = 2, c = '', f = 'none') => `<path d="${d}" fill="${f}" stroke="${st}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${c ? ` class="${c}"` : ''}/>`;
export const dia = (title, h, body, texts, caption, alt, notice, css = '') => ({ type: 'diagram', title, svg: `<svg viewBox="0 0 360 ${h}" xmlns="http://www.w3.org/2000/svg">${css ? `<style>${css}</style>` : ''}${body}</svg>`, texts, caption, alt, notice });
export const doo = (target, expect, say) => ({ kind: 'do', target, expect, say });
export const pre = (say, right, ...rest) => { const all = [...rest]; all.splice(turn++ % (rest.length + 1), 0, right); return { kind: 'predict', say, options: all.map((x, i) => ({ id: 'abcd'[i], opt: x })), answer: 'abcd'[all.indexOf(right)] }; };
export const exp = (say) => ({ kind: 'explain', say });
export const fin = (say) => ({ kind: 'explore', say });
export const chk = (...items) => ({ kind: 'check', items: items.map(([q, [r, why], ...w]) => { const at = turn++ % (w.length + 1), o = [...w]; o.splice(at, 0, [r, '']); return { q, options: o.map((x) => x[0]), answer: at, why, wrong: o.map((x) => x[1]) }; }) });
export const lab = (topic, slug, template, level, minutes, title, config, steps) => ({ slug, topic, template, title, minutes, level, config, steps });

const say = (s) => { if (s.startsWith('= ')) return { en: s.slice(2), hi: s.slice(2) }; const i = s.indexOf(' || '); return i < 0 ? s : { en: s.slice(0, i).trim(), hi: s.slice(i + 4).trim() }; };
const SKIP = new Set(['svg', 'config']);
const full = (v, k) => (SKIP.has(k) ? v : typeof v === 'string' ? say(v) : Array.isArray(v) ? v.map((x) => full(x)) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([a, b]) => [a, full(b, a)])) : v);

// chapter({ key, title, …, topics: [{ n, title, …, terms: ['Unit | मात्रक | gloss || gloss'], steps, check }], test, labs, keep, images })
export function chapter(c) {
  const [, cls, subject, book, chNo, ...part] = c.key.split('.'), cc = +cls.slice(1), no = +chNo.replace(/\D/g, '');
  const labId = (slug) => `c${cc}-${subject}-${book}-${[chNo, ...part].join('-')}-${slug}`;
  // a book with no starting labs yet (the extended subjects) begins from an empty list; its title and source come from the chapter
  const from = path.join(ROOT, 'labs/defs', cls, subject, `${c.key}.json`);
  if (!fs.existsSync(from) && !c.source) throw new Error(`${c.key}: no labs file yet, so give source: the source_url of its row in chapters.csv`);
  const old = fs.existsSync(from) ? JSON.parse(fs.readFileSync(from, 'utf8')) : { title: say(c.title).en, source: c.source, labs: [], images: [] };
  const kept = old.labs.filter((l) => (c.keep || {})[l.id.replace(labId(''), '')]).map((l) => ({ ...l, topic: c.keep[l.id.replace(labId(''), '')] }));
  const labs = [...c.labs.map(({ slug, ...l }) => ({ id: labId(slug), ...full(l) })), ...kept];
  for (const l of labs) for (const s of l.steps) if (s.kind === 'predict') s.options = s.options.map((o) => (o.opt ? { id: o.id, ...o.opt } : o));
  const topics = c.topics.map((t, i) => {
    const id = `t${String(i + 1).padStart(2, '0')}`; let n = 0;
    const tag = (x) => ({ id: `${id}-s${++n}`, ...x });
    const steps = t.steps.map((s) => (s.type === 'worked' ? { ...s, faded: { ...s.faded, item: tag(s.faded.item) } } : s.type === 'retrieve' || s.type === 'guided' ? { ...s, item: tag(s.item) } : s.type === 'lab' ? { ...s, lab: labId(s.lab) } : s));
    const terms = t.terms.map((x) => { const [en, hi, ...g] = x.split(' | '); return { en, hi, gloss: g.join(' | ') }; });
    return full({ id, title: t.title, short: t.short, minutes: t.minutes || 14, outcomes: t.outcomes, ncert: t.ncert, terms, steps, check: { draw: 5, pass: 4, items: t.check.map((x, j) => ({ id: `${id}-q${j + 1}`, ...x })) }, ...(t.why_no_lab ? { why_no_lab: t.why_no_lab } : {}) });
  });
  const out = { chapter_key: c.key, class: cc, subject_id: subject, book, number: no, ...full({ title: c.title, big_idea: c.big_idea, outcomes: c.outcomes }), minutes: topics.reduce((a, t) => a + t.minutes, 0), hook: full(c.hook), topics, test: { pass: 0.7, items: full(c.test).map((x, i) => ({ id: `test-q${i + 1}`, ...x })) }, sources: { ncert: `${book}${chNo.slice(2)}` } };
  const defs = { chapter_key: c.key, class: cc, subject_id: subject, title: old.title, source: old.source, topics: c.topics.map((t) => { const ids = labs.filter((l) => l.topic === t.n).map((l) => l.id); return { n: t.n, title: say(t.title).en, labs: ids, why_no_lab: ids.length ? null : say(t.why_no_lab).en }; }), labs, images: (old.images || []).map((x) => (c.imageTopics && c.imageTopics[x.topic] ? { ...x, topic: c.imageTopics[x.topic] } : x)) };
  const w = (f, j) => { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, JSON.stringify(j, null, 1) + '\n'); console.log(path.relative(ROOT, f), Math.round(fs.statSync(f).size / 1024) + ' KB'); };
  w(path.join(ROOT, 'reader/content', cls, subject, `${c.key}.json`), out);
  w(path.join(ROOT, 'labs/defs', cls, subject, `${c.key}.json`), defs);
}

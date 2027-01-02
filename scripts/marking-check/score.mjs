// node scripts/marking-check/score.mjs results-v1.json: the live marks beside the fair ones (data/ai-lab/answer-marking.json).
import { readFileSync } from 'node:fs';
const at = (f) => JSON.parse(readFileSync(new URL(f, import.meta.url), 'utf8'));
const got = at(`./${process.argv[2]}`), cases = at('../../data/ai-lab/answer-marking.json').answers.filter((c) => got[c.n]), code = { yes: 'y', partly: 'p', no: 'n' };
const val = { y: 1, p: 0.5, n: 0 };
// The fair stars, lowest and highest where a point allows two marks (starsOf in src/lib/family/answer-check.ts).
const stars = (c, pick) => { if (c.off) return 0; const m = c.want.map(pick), credit = m.reduce((a, x) => a + val[x], 0); return credit === m.length ? 5 : Math.min(4, 1 + Math.round((4 * credit) / m.length)); };
const byVal = (d) => (w) => [...w].sort((a, b) => d * (val[a] - val[b]))[0];
const n = { ok: 0, high: 0, low: 0, failed: 0, points: 0, pointsOk: 0, fixNotWrong: 0, notWrong: 0, fixWhenWrong: 0, wrong: 0 }, ms = [];
for (const c of cases) {
  const r = got[c.n]; if (r.s !== 200) { n.failed++; console.log(c.n, 'FAILED', r?.s, r?.error); continue; }
  ms.push(r.ms); const lo = stars(c, byVal(1)), hi = stars(c, byVal(-1)); const marks = r.points.map((p) => code[p]);
  if (!c.off) marks.forEach((m, i) => { n.points++; if (c.want[i].includes(m)) n.pointsOk++; });
  if (c.wrong === 0) { n.notWrong++; if (r.fix) n.fixNotWrong++; } if (c.wrong === 1) { n.wrong++; if (r.fix) n.fixWhenWrong++; }
  const side = r.stars > hi ? 'high' : r.stars < lo ? 'low' : 'ok'; n[side]++;
  if (side !== 'ok') console.log(`${c.n} ${side.toUpperCase()} got ${r.stars}, fair ${lo === hi ? lo : `${lo}-${hi}`} [${c.kind}] want ${c.want} got ${marks} | ${c.answer.slice(0, 110)} | fix: ${r.fix ?? '-'}`);
}
ms.sort((a, b) => a - b); console.log(JSON.stringify(n), 'ms median', ms[ms.length >> 1], 'max', ms.at(-1));

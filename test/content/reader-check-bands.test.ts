// The chapter checker's class bands (gap G1 of docs/family-app/handover/c4-6/README.md): Classes 4–5 follow the
// Preparatory rules plus the handover pack's additions; Classes 6–8 follow the topic rules with a 20-item test (decision D2) and no
// board-exam parts. Each band passes a chapter built to the pack and refuses the mistakes the pack forbids.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';

const ROOT = path.resolve(__dirname, '..', '..');
const CHECK = path.join(ROOT, 'reader', 'scripts', 'check.mjs');
const LABS = path.join(ROOT, 'labs', 'defs', 'c04', 'mathematics', 'u.c04.mathematics.demm1.ch05.json');
const EXAMPLE = JSON.parse(fs.readFileSync(path.join(ROOT, 'docs', 'family-app', 'handover', 'c4-6', 'examples', 'c04-mathematics-ch05-t01.json'), 'utf8'));
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'reader-bands-'));
afterAll(() => fs.rmSync(tmp, { recursive: true, force: true }));

type Json = Record<string, any>;
const clone = <T>(x: T): T => JSON.parse(JSON.stringify(x));
const T = (en: string, hi: string) => ({ en, hi });
// Items get fresh ids per copy and rotate their answer so the chapter's answer positions stay spread.
let seq = 0;
const freshItem = (it: Json, shift: number): Json => {
  const x = clone(it);
  x.id = `fx-${++seq}`;
  if (Array.isArray(x.options) && x.options.length === 4) {
    const k = shift % 4;
    const rot = <V>(a: V[]) => a.map((_, i) => a[(i - k + 4) % 4]);
    x.options = rot(x.options);
    x.why = rot(x.why);
    x.answer = (x.answer + k) % 4;
  }
  return x;
};
const retrieveStep = (shift: number) => ({ type: 'retrieve', from: T('Last topic', 'पिछला टॉपिक'), item: freshItem(EXAMPLE.check.items[0], shift) });

function topic(n: number, opts: { retrieve: boolean; minutes?: number }): Json {
  const t = clone(EXAMPLE);
  t.id = `t${String(n).padStart(2, '0')}`;
  if (opts.minutes) t.minutes = opts.minutes;
  t.steps = t.steps.map((s: Json) => {
    if (s.type === 'guided') return { ...s, item: freshItem(s.item, n) };
    if (s.type === 'worked') return { ...s, faded: { ...s.faded, item: freshItem(s.faded.item, n + 1) } };
    return s;
  });
  if (opts.retrieve) t.steps.unshift(retrieveStep(n + 2));
  t.check.items = t.check.items.map((it: Json, i: number) => freshItem(it, n + i));
  return t;
}

function chapter(cls: number, topics: Json[], test: Json): Json {
  const last = topics[topics.length - 1];
  const close = last.steps.find((s: Json) => s.type === 'close');
  last.steps.push({ ...close, answers: 'chapter' });
  return {
    chapter_key: 'u.c04.mathematics.demm1.ch05',
    class: cls,
    subject_id: 'mathematics',
    book: 'demm1',
    number: 5,
    title: T('Sharing and Measuring', 'बाँटना और नापना'),
    big_idea: T('Equal parts make fair shares.', 'बराबर हिस्से से सबको सही हिस्सा मिलता है।'),
    outcomes: [T('Find a half.', 'आधा निकालो।'), T('Find a quarter.', 'चौथाई निकालो।'), T('Share fairly.', 'बराबर बाँटो।')],
    hook: { scene: T('Two friends, one roti.', 'दो दोस्त, एक रोटी।'), question: T('How do they share it?', 'वो इसे कैसे बाँटें?'), answered_in: last.id },
    topics,
    test,
  };
}

function run(ch: Json): { ok: boolean; out: string } {
  const file = path.join(tmp, `${ch.chapter_key}.json`);
  fs.writeFileSync(file, JSON.stringify(ch));
  try {
    return { ok: true, out: execFileSync('node', [CHECK, file, '--labs', LABS], { encoding: 'utf8' }) };
  } catch (e: any) {
    return { ok: false, out: String(e.stdout) };
  }
}

const prepTest = () => ({ pass: 0.6, items: EXAMPLE.check.items.map((it: Json, i: number) => freshItem(it, i)) });
const writtenItems = (cls: number): Json[] =>
  ['short', 'short', 'short', 'short', 'long', 'long'].map((type, i) => ({
    id: `written-q0${i + 1}`,
    type,
    topic: `t0${(i % 3) + 1}`,
    bloom: 'apply',
    marks: type === 'long' ? cls : 2,
    q: T(`Share ${8 + i} rotis between 2 children. Show how.`, `${8 + i} रोटियाँ 2 बच्चों में बाँटो। तरीक़ा दिखाओ।`),
    model: T('Each child gets half.', 'हर बच्चे को आधा मिलता है।'),
    rubric: Array.from({ length: type === 'long' ? cls : 2 }, () => T('Writes the share.', 'हिस्सा लिखता है।')),
  }));
const prepChapter = (cls = 4): Json => ({ ...chapter(cls, [1, 2, 3].map((n) => topic(n, { retrieve: n > 1 })), prepTest()), written: { items: writtenItems(cls) } });

const shortItem = (): Json => ({
  type: 'short', id: `fx-${++seq}`, bloom: 'understand', marks: 2,
  q: T('Why is 4 half of 8?', '4, 8 का आधा क्यों है?'),
  model: T('4 + 4 = 8, two equal groups.', '4 + 4 = 8, यानी 2 बराबर ग्रुप।'),
  rubric: [T('Two equal groups', '2 बराबर ग्रुप'), T('4 + 4 = 8', '4 + 4 = 8')],
});
const caseItem = (bloom = 'apply'): Json => {
  const [a, b] = EXAMPLE.check.items;
  const part = (it: Json, k: number) => { const x = freshItem(it, k); delete x.id; delete x.type; delete x.bloom; return x; };
  return { type: 'case', id: `fx-${++seq}`, bloom, stem: T('Meera has 12 laddoos to share.', 'मीरा के पास 12 लड्डू हैं।'), parts: [part(a, 1), part(b, 2)] };
};
const middleTest = (): Json => {
  const mcq = Array.from({ length: 13 }, (_, i) => freshItem(EXAMPLE.check.items[i % 8], i));
  return { pass: 0.7, items: [...mcq, caseItem(), caseItem('analyse'), caseItem(), caseItem(), shortItem(), shortItem(), shortItem()] };
};
const middleChapter = () => {
  const topics = [1, 2, 3, 4].map((n) => topic(n, { retrieve: true, minutes: 12 }));
  for (const t of topics) t.check.pass = 4;
  return chapter(6, topics, middleTest());
};

describe('Classes 4–5: Preparatory band plus the handover pack', () => {
  it('passes a chapter built to the pack', () => {
    for (const cls of [4, 5]) { const r = run(prepChapter(cls)); expect(r.out).toContain(': ok'); expect(r.ok).toBe(true); }
  });
  it('refuses a topic without a misconception step', () => {
    const ch = prepChapter();
    ch.topics[1].steps = ch.topics[1].steps.filter((s: Json) => s.type !== 'misconception');
    expect(run(ch).out).toContain('missing misconception step');
  });
  it('refuses a Mathematics topic without a worked example', () => {
    const ch = prepChapter();
    ch.topics[0].steps = ch.topics[0].steps.filter((s: Json) => s.type !== 'worked');
    expect(run(ch).out).toContain('missing worked step');
  });
  it('refuses a later topic that does not open with retrieval', () => {
    const ch = prepChapter();
    ch.topics[2].steps.shift();
    expect(run(ch).out).toContain('first step must be retrieve');
  });
  it('refuses answers bunched on one option', () => {
    const ch = prepChapter();
    const all: Json[] = [...ch.test.items, ...ch.topics.flatMap((t: Json) => t.check.items)];
    for (const it of all) while (it.answer !== 0) { it.options.push(it.options.shift()); it.why.push(it.why.shift()); it.answer -= 1; }
    expect(run(ch).out).toContain('answer spread');
  });
  it('refuses a Chapter Check under 8 items and an exam tip', () => {
    const ch = prepChapter();
    ch.test.items = ch.test.items.slice(0, 6);
    ch.topics[0].steps.push({ type: 'examtip', tip: T('Tip', 'टिप') });
    const out = run(ch).out;
    expect(out).toContain('needs 8–10 items');
    expect(out).toContain('must not include exam tips');
  });
  it('refuses written questions that are too few, need a picture, or have fewer points than marks', () => {
    const few = prepChapter();
    few.written.items.pop();
    expect(run(few).out).toContain('4 short and 2 long');
    const picture = prepChapter();
    picture.written.items[0].q.en = 'What does the picture show?';
    expect(run(picture).out).toContain('must stand alone on paper');
    const points = prepChapter();
    points.written.items[4].rubric.pop();
    expect(run(points).out).toContain('needs 4 marking points');
  });
  it('refuses more than 30% of topics without a lab', () => {
    const ch = prepChapter();
    for (const t of ch.topics.slice(0, 2)) { t.steps = t.steps.filter((s: Json) => s.type !== 'lab'); t.why_no_lab = T('Paper folding.', 'काग़ज़ मोड़ो।'); }
    expect(run(ch).out).toContain('have no lab');
  });
  it('leaves Class 3 on its own rules', () => {
    const ch = prepChapter(3);
    ch.topics[1].steps = ch.topics[1].steps.filter((s: Json) => s.type !== 'misconception' && s.type !== 'retrieve');
    ch.test.items = ch.test.items.slice(0, 6);
    expect(run(ch).ok).toBe(true);
  });
});

describe('Classes 6–8: middle band', () => {
  it('passes a chapter built to the pack, with a 20-item test', () => {
    const r = run(middleChapter());
    expect(r.out).toContain(': ok');
    expect(r.ok).toBe(true);
  });
  it('refuses a 15-item test (decision D2 set 20)', () => {
    const ch = middleChapter();
    ch.test.items = ch.test.items.slice(ch.test.items.length - 15);
    expect(run(ch).out).toContain('needs 20 items, has 15');
  });
  it('refuses assertion-reason, long answers and exam tips', () => {
    const ch = middleChapter();
    ch.test.items.push({ type: 'ar', id: 'fx-ar', bloom: 'analyse' }, { type: 'long', id: 'fx-long', bloom: 'evaluate' });
    ch.topics[0].steps.push({ type: 'examtip', tip: T('Tip', 'टिप') });
    const out = run(ch).out;
    expect(out).toContain('needs 20 items, has 22');
    expect(out).toContain('no assertion-reason items');
    expect(out).toContain('no long-answer items');
    expect(out).toContain('has no exam tips');
  });
  it('accepts English subject words in Hindi text (decision D1), even "light" and "energy"', () => {
    const ch = middleChapter();
    const explain = ch.topics[0].steps.find((s: Json) => s.type === 'explain');
    explain.body.push(T('Light travels in a straight line and carries energy.', 'light सीधी लाइन में चलती है और energy ले जाती है।'));
    ch.topics[0].terms[0].hi = 'half';
    expect(run(ch).out).toContain(': ok');
  });
  it('still refuses a Hindi string that is a whole English sentence', () => {
    const ch = middleChapter();
    const explain = ch.topics[0].steps.find((s: Json) => s.type === 'explain');
    explain.body.push(T('Cut the roti into two equal parts.', 'Cut the roti into two equal parts.'));
    expect(run(ch).out).toContain('Hindi has no Devanagari');
  });
  it('refuses a test with no thinking question', () => {
    const ch = middleChapter();
    for (const it of ch.test.items) if (it.bloom === 'analyse' || it.bloom === 'evaluate') it.bloom = 'apply';
    expect(run(ch).out).toContain('thinking question');
  });
});

describe('every band: filler text', () => {
  it('refuses answer options and explanations that read only "en" and "hi"', () => {
    for (const ch of [prepChapter(), middleChapter()]) {
      const item = ch.topics[0].check.items[0];
      item.options = item.options.map(() => T('en', 'hi'));
      item.why = item.why.map(() => T('en', 'hi'));
      const r = run(ch);
      expect(r.ok).toBe(false);
      expect(r.out).toContain('filler, not words a child can read');
    }
  });
  it('accepts real one-word answers such as "Undefined" and "None"', () => {
    const ch = middleChapter();
    const item = ch.topics[0].check.items[0];
    item.options[1] = T('Undefined', 'अपरिभाषित');
    item.options[2] = T('None', 'कोई नहीं');
    expect(run(ch).out).toContain(': ok');
  });
});

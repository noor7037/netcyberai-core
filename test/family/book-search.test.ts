import { existsSync, readdirSync, readFileSync } from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { bookPassages, bookSubjects, childBooks, searchBooks, skeleton, sourceTitle, stem, type SearchIndex } from '@/lib/family/book-search';
import { BOOKS } from '@/lib/family/books';

// C505: a typed question is answered from the child's own published book (reader/content/<cNN>/<subject>/search.json).
const ROOT = path.resolve(__dirname, '../..');
const load = (rel: string) => JSON.parse(readFileSync(path.join(ROOT, 'reader/content', rel, 'search.json'), 'utf8')) as SearchIndex;
const ALL = ['c01/english', 'c01/hindi', 'c01/mathematics', 'c10/mathematics', 'c10/science'].map(load);
const science = (question: string, lang: 'en' | 'hi' = 'en') => searchBooks(ALL, { question, classLevel: 10, board: 'CBSE', subject: 'science', lang });
const any10 = (question: string, lang: 'en' | 'hi' = 'en') => searchBooks(ALL, { question, classLevel: 10, board: 'CBSE', subject: null, lang });

describe('the generated search index (C505)', () => {
  it('has every topic of every chapter a child can open, drafts too (C719), the same every time it is built', async () => {
    // @ts-expect-error -- a plain .mjs script, no types
    const lib = await import('../../reader/scripts/books-lib.mjs');
    const content = path.join(ROOT, 'reader/content');
    const a = lib.buildAll(content).files as Record<string, string>;
    expect(lib.buildAll(content).files).toEqual(a);
    expect(a['c10/science/search.json']).toBe(readFileSync(path.join(content, 'c10/science/search.json'), 'utf8'));
    for (const rel of ['c10/mathematics', 'c10/science']) {
      const ix = JSON.parse(a[`${rel}/search.json`]) as SearchIndex;
      const index = JSON.parse(readFileSync(path.join(content, rel, 'index.json'), 'utf8')) as { chapters: { key: string; file: string | null }[] };
      for (const c of index.chapters.filter((x) => x.file)) {
        const ch = JSON.parse(readFileSync(path.join(content, c.file!), 'utf8')) as { topics: { id: string }[] };
        const got = ix.topics.filter((t) => t.chapter_key === c.key).map((t) => t.topic);
        expect(got, c.key).toEqual(ch.topics.map((t) => t.id));
      }
      for (const t of ix.topics) {
        expect(t.text.en.length).toBeLessThanOrEqual(lib.SEARCH_TEXT_MAX);
        expect(t.text.hi.length).toBeLessThanOrEqual(lib.SEARCH_TEXT_MAX);
        expect(`${t.text.en}${t.text.hi}`).not.toMatch(/<[a-z/]|\{\{/);
      }
    }
    // Class 10 Mathematics: all 14 chapters, 13 of them drafts that children read.
    expect(new Set((JSON.parse(a['c10/mathematics/search.json']) as SearchIndex).topics.map((t) => t.chapter_key)).size).toBe(14);
  });
});

describe('a question asked with the subject open (C719)', () => {
  const maths = ALL.find((ix) => ix.class === 10 && ix.subject_id === 'mathematics')!;
  const ask = (question: string, ix = maths) => searchBooks([ix], { question, classLevel: 10, board: 'CBSE', subject: 'mathematics', lang: 'en' }).map((h) => h.topic.chapter);

  it.each([
    ['How do I solve the quadratic equation x^2 - 5x + 6 = 0 by factorisation?', 4],
    ['quadratic equation', 4],
    ['what is the nature of roots', 4],
    ['how to find hcf of 96 and 404', 1],
    ['find the sum of first 20 terms of 3, 7, 11', 5],
  ])('Class 10 Mathematics: %s', (question, chapter) => {
    expect(ask(question)[0]).toBe(chapter);
  });

  it('a book with one chapter here still answers about its own subject', () => {
    const one = { ...maths, topics: maths.topics.filter((t) => t.chapter === 4) };
    expect(ask('quadratic equation', one)).toContain(4);
    expect(ask('Who won the cricket match yesterday?', one)).toEqual([]);
  });

  it('finds something for nearly every lesson of every book, asked by its own title', () => {
    const content = path.join(ROOT, 'reader/content');
    const rels = readdirSync(content).filter((c) => /^c\d+$/.test(c)).flatMap((c) => readdirSync(path.join(content, c)).map((s) => `${c}/${s}`)).filter((rel) => existsSync(path.join(content, rel, 'search.json')));
    const books = rels.map(load).filter((ix) => ix.boards.length > 0);
    const missed = books.flatMap((ix) => ix.topics.filter((t) => searchBooks([ix], { question: t.title.en, classLevel: ix.class, board: ix.boards[0], subject: ix.subject_id, lang: 'en' }).length === 0).map((t) => `${ix.id}: ${t.title.en}`));
    const all = books.reduce((n, ix) => n + ix.topics.length, 0);
    expect(all).toBeGreaterThan(5000);
    expect(missed.length / all, missed.join('\n')).toBeLessThan(0.01);
  });
});

describe('a chapter whose labs are kept in section files', () => {
  type Lab = { id: string; chapter_key: string; file: string };
  const defs = path.join(ROOT, 'labs/defs/c12/english');
  it('reads as one chapter with the labs of every section, and the lab list names the chapter the child reads', async () => {
    // @ts-expect-error -- a plain .mjs script, no types
    const lib = await import('../../reader/scripts/books-lib.mjs');
    const part = (s: string) => JSON.parse(readFileSync(path.join(defs, `u.c12.english.lefl1.ch01.${s}.json`), 'utf8')) as { topics: unknown[]; labs: { id: string }[] };
    const def = lib.readChapterDef(defs, 'u.c12.english.lefl1.ch01.json') as { chapter_key: string; topics: unknown[]; labs: { id: string }[] };
    expect(def.chapter_key).toBe('u.c12.english.lefl1.ch01');
    expect(def.topics).toEqual([...part('s1').topics, ...part('s2').topics]);
    expect(def.labs.map((l) => l.id)).toEqual([...part('s1').labs, ...part('s2').labs].map((l) => l.id));
    expect(() => lib.readChapterDef(defs, 'u.c12.english.lefl1.ch99.json')).toThrow();
    const listed = (JSON.parse(readFileSync(path.join(ROOT, 'labs/index.json'), 'utf8')) as { labs: Lab[] }).labs;
    expect(listed.filter((l) => l.chapter_key === def.chapter_key).map((l) => l.id).sort()).toEqual(def.labs.map((l) => l.id).sort());
    expect(listed.filter((l) => /\.s\d+$/.test(l.chapter_key))).toEqual([]);
  });

  it('a Class 12 English chapter is linked to the CBSE lesson of the same name', () => {
    const index = JSON.parse(readFileSync(path.join(ROOT, 'reader/content/c12/english/index.json'), 'utf8')) as { chapters: { title: { en: string }; catalog_key: string | null }[] };
    const rows = readFileSync(path.join(ROOT, 'data/catalog/cbse-2026-27-classes-11-12-commerce-humanities-languages.csv'), 'utf8').split('\n').map((l) => l.split(','));
    const linked = index.chapters.filter((c) => c.catalog_key);
    expect(linked).toHaveLength(9);
    for (const c of linked) expect(rows.find((r) => r[5] === c.catalog_key)?.[8].toLowerCase(), c.catalog_key!).toBe(c.title.en.toLowerCase());
  });
});

describe('the words (C505)', () => {
  it('stems English plurals and endings the same way', () => {
    expect(stem('reflection')).toBe(stem('reflected'));
    expect(stem('lenses')).toBe(stem('lens'));
    expect(stem('images')).toBe(stem('image'));
    expect(stem('mirrors')).toBe('mirror');
  });
  it('gives Hindi in Roman letters and in Devanagari one skeleton', () => {
    expect(skeleton('prakash')).toBe(skeleton('प्रकाश'));
    expect(skeleton('paravartan')).toBe(skeleton('परावर्तन'));
    expect(skeleton('apvartan')).toBe(skeleton('अपवर्तन'));
    expect(skeleton('pachan')).toBe(skeleton('पाचन'));
    expect(skeleton('oozone')).toBe(skeleton('ओज़ोन'.replace('़', '')));
  });
});

describe('a Class 10 Science question finds its topic in the book (C505)', () => {
  const cases: [string, 'en' | 'hi', string, string][] = [
    ['What is refraction of light?', 'en', 'u.c10.science.jesc1.ch09', 't06'],
    ['Why is the sky blue?', 'en', 'u.c10.science.jesc1.ch10', 't08'],
    ["State Ohm's law", 'en', 'u.c10.science.jesc1.ch11', 't03'],
    ['How do plants make their own food?', 'en', 'u.c10.science.jesc1.ch05', 't02'],
    ['प्रकाश का अपवर्तन क्या है?', 'hi', 'u.c10.science.jesc1.ch09', 't06'],
    ['ओज़ोन परत पतली क्यों हो रही है?', 'hi', 'u.c10.science.jesc1.ch13', 't07'],
    ['prakash ka paravartan kya hai', 'hi', 'u.c10.science.jesc1.ch09', 't01'],
    ['pachan kaise hota hai', 'hi', 'u.c10.science.jesc1.ch05', 't03'],
  ];
  for (const [q, lang, chapter, topic] of cases) {
    it(q, () => {
      const hits = science(q, lang);
      expect(hits.length).toBeGreaterThan(0);
      expect(hits.length).toBeLessThanOrEqual(3);
      expect(`${hits[0].topic.chapter_key} ${hits[0].topic.topic}`).toBe(`${chapter} ${topic}`);
      expect(hits[0].text.length).toBeGreaterThan(40);
      expect(hits[0].text.length).toBeLessThanOrEqual(700);
      if (lang === 'hi') expect(hits[0].text).toMatch(/[ऀ-ॿ]/);
      // The same topic leads when the subject is not known yet (every book of the class).
      expect(`${any10(q, lang)[0]?.topic.chapter_key} ${any10(q, lang)[0]?.topic.topic}`).toBe(`${chapter} ${topic}`);
    });
  }

  it('returns nothing for a question the book does not answer', () => {
    for (const q of ['Who won the cricket world cup in 2011?', 'How do I make pizza at home?', 'Tell me a joke', 'kal ka match kisne jeeta']) {
      expect(any10(q), q).toEqual([]);
    }
  });

  it('never searches another class’s or board’s book', () => {
    expect(searchBooks(ALL, { question: 'What is refraction of light?', classLevel: 10, board: 'CISCE', subject: null, lang: 'en' })).toEqual([]);
    expect(searchBooks(ALL, { question: 'What is refraction of light?', classLevel: 9, board: 'CBSE', subject: null, lang: 'en' })).toEqual([]);
    for (const h of searchBooks(ALL, { question: 'What is refraction of light?', classLevel: 1, board: 'CBSE', subject: null, lang: 'en' })) expect(h.topic.chapter_key).toMatch(/^u\.c01\./);
    expect(searchBooks(ALL, { question: 'What is refraction of light?', classLevel: 10, board: 'CBSE', subject: 'mathematics', lang: 'en' }).every((h) => h.subject === 'mathematics')).toBe(true);
  });

  it('names the source in words, chapter number, chapter and topic', () => {
    const t = science('What is refraction of light?')[0].topic;
    expect(sourceTitle(t, 'en')).toBe('Chapter 9, Light – Reflection and Refraction, topic: Refraction of light');
    expect(sourceTitle(t, 'hi')).toMatch(/^अध्याय 9, /);
  });
});

describe('the books a child may be taught from (C505)', () => {
  it('only the book bookFor offers, and only subjects of the class', () => {
    expect(childBooks({ classLevel: 10, board: 'CBSE', subject: null, subjects: ['science', 'mathematics'] }).map((b) => b.id).sort()).toEqual(['ncert.jemh1', 'ncert.jesc1']);
    expect(childBooks({ classLevel: 10, board: 'CBSE', subject: null, subjects: ['mathematics'] }).map((b) => b.id)).toEqual(['ncert.jemh1']);
    // C718: another board's child is taught from the NCERT book, but never told an answer is "not in your book".
    expect(childBooks({ classLevel: 10, board: 'CISCE', subject: null, subjects: ['science'] }).map((b) => b.id)).toEqual(['ncert.jesc1']);
    expect(bookSubjects({ classLevel: 10, board: 'CISCE', subjects: ['science'] })).toEqual([]);
    expect(bookSubjects({ classLevel: 10, board: 'CBSE', subjects: ['science'] })).toEqual(['science']);
    expect(childBooks({ classLevel: 10, board: 'CBSE', subject: 'science', subjects: ['science'] }, BOOKS).map((b) => b.id)).toEqual(['ncert.jesc1']);
  });

  it('reads the files and gives passages in the prompt’s shape', async () => {
    const files = { read: async (rel: string) => readFileSync(path.join(ROOT, rel), 'utf8') };
    const got = await bookPassages({ question: 'Why is the sky blue?', classLevel: 10, board: 'CBSE', subject: null, lang: 'en', subjects: ['science'] }, files);
    expect(got[0]).toMatchObject({ chapterKey: 'u.c10.science.jesc1.ch10', title: expect.stringMatching(/^Chapter 10, /) });
    // C718: for a child of another board the same lesson is named as the NCERT book's.
    const lent = await bookPassages({ question: 'Why is the sky blue?', classLevel: 10, board: 'CISCE', subject: null, lang: 'en', subjects: ['science'] }, files);
    expect(lent[0]).toMatchObject({ chapterKey: got[0].chapterKey, text: got[0].text, title: expect.stringMatching(/^NCERT, Chapter 10, /) });
    const state = await bookPassages({ question: 'Why is the sky blue?', classLevel: 10, board: 'ST-HR', subject: 'science', lang: 'en', subjects: ['science'] }, files);
    expect(state[0]?.chapterKey).toBe(got[0].chapterKey);
    // The book a school set for its own children is searched too; it names no board.
    const own = BOOKS.find((b) => b.audience === 'school')!;
    const story = { question: 'Aladin and the lamp story', classLevel: own.classLevel, board: 'CBSE', subject: own.subject, lang: 'en' as const, subjects: [own.subject] };
    expect((await bookPassages({ ...story, schoolBooks: [own.id] }, files))[0]?.chapterKey).toBe('u.c03.english.eau3.ch02');
    expect((await bookPassages(story, files)).some((p) => p.chapterKey.includes('eau3'))).toBe(false);
    expect(await bookPassages({ question: 'Why is the sky blue?', classLevel: 10, board: 'CBSE', subject: null, lang: 'en', subjects: [] }, files)).toEqual([]);
    expect(await bookPassages({ question: 'Why is the sky blue?', classLevel: 10, board: 'CBSE', subject: null, lang: 'en', subjects: ['science'] }, { read: async () => null })).toEqual([]);
  });
});

describe('the book chapters a tapped catalog chapter maps to (C644 follow-up)', () => {
  it('answer first and alone when one of them has a good topic, and change nothing otherwise', () => {
    const ask = { question: 'Refraction of light', classLevel: 10, board: 'CBSE', subject: 'science', lang: 'en' as const };
    const plain = searchBooks(ALL, ask);
    expect(new Set(plain.map((h) => h.topic.chapter_key)).size).toBeGreaterThan(1);
    const eye = searchBooks(ALL, { ...ask, preferChapters: ['u.c10.science.jesc1.ch10'] });
    expect(eye.length).toBeGreaterThan(0);
    expect(new Set(eye.map((h) => h.topic.chapter_key))).toEqual(new Set(['u.c10.science.jesc1.ch10']));
    // A mapped chapter with nothing good for the words leaves the search as it was.
    expect(searchBooks(ALL, { ...ask, preferChapters: ['u.c10.science.jesc1.ch13'] })).toEqual(plain);
  });
});

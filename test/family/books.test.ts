import fs, { existsSync, readdirSync, readFileSync } from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { BOOKS, bookChapter, bookFor, bookHref, booksFromRegistry, isBorrowed, readerSrc, type ReaderIndex } from '@/lib/family/books';
import { allowedLearnFile } from '@/lib/family/learn-files';
import { readCatalogCsv } from '@/lib/content/catalog-csv';

const ROOT = path.resolve(__dirname, '../..');

describe('the child’s book in Study (founder, 9 Nov 2026)', () => {
  it('a CBSE Class 10 child reads all 13 chapters of NCERT Science, in the book’s order', () => {
    const book = bookFor({ board: 'CBSE', classLevel: 10, subject: 'science' });
    expect(book?.id).toBe('ncert.jesc1');
    expect(book!.chapters.map((c) => c.number)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13]);
    for (const c of book!.chapters) {
      expect(c.title.en.length, c.key).toBeGreaterThan(3);
      expect(c.title.hi, c.key).toMatch(/[ऀ-ॿ]/);
    }
  });

  it('no other class or subject gets it', () => {
    expect(bookFor({ board: 'CBSE', classLevel: 11, subject: 'science' })).toBeNull();
    expect(bookFor({ board: 'CBSE', classLevel: 10, subject: 'mathematics' })?.id).not.toBe('ncert.jesc1');
  });

  it('a CBSE Class 10 child gets NCERT Mathematics with the chapters that are written, each on its CBSE catalog chapter', () => {
    const book = bookFor({ board: 'CBSE', classLevel: 10, subject: 'mathematics' });
    expect(book?.id).toBe('ncert.jemh1');
    expect(book!.chapters.map((c) => c.number)).toContain(4);
    expect(book!.chapters.find((c) => c.number === 4)?.catalogKey).toBe('cbse.c10.mathematics.u2.ch03');
    const text = readFileSync(path.join(ROOT, 'data/catalog/cbse-2026-27-maths-science.csv'), 'utf8');
    const chapters = new Map(readCatalogCsv(text, '2026-12-22').lines.filter((l) => l.board === 'CBSE' && l.classLevel === 10 && l.subject === 'mathematics' && l.level === 'chapter').map((l) => [l.key, l.titleEn]));
    const word = (s: string) => s.toLowerCase().replace(/[^a-z]/g, '').slice(0, 7);
    // Where NCERT and the CBSE syllabus name the same chapter differently (NCERT's title, CBSE's title).
    const SAME = new Map([['Some Applications of Trigonometry', 'HEIGHTS AND DISTANCES']]);
    for (const c of book!.chapters) {
      expect(chapters.has(c.catalogKey!), c.key).toBe(true);
      expect(word(chapters.get(c.catalogKey!)!), c.key).toBe(word(SAME.get(c.title.en) ?? c.title.en));
    }
  });

  it('every chapter opens a reader file that exists, in the child’s language', () => {
    for (const book of BOOKS) {
      for (const c of book.chapters) {
        const src = readerSrc(book, c, 'hi');
        expect(src.startsWith('/family/learn/reader/index.html?lang=hi#')).toBe(true);
        const file = src.split('#')[1];
        expect(existsSync(path.join(ROOT, 'reader/content', `${file}.json`)), file).toBe(true);
        expect(bookChapter(c.key)?.chapter.key).toBe(c.key);
        expect(bookHref(c.key)).toBe(`/family/study/book/${c.key}`);
      }
    }
    expect(readerSrc(BOOKS[0], BOOKS[0].chapters[0], 'xx')).toContain('?lang=en#');
    expect(bookChapter('u.c10.science.jesc1.ch99')).toBeNull();
  });

  it('each book chapter names a chapter of CBSE’s own Class 10 Science catalog, once, and the title matches', () => {
    const text = readFileSync(path.join(ROOT, 'data/catalog/cbse-2026-27-maths-science.csv'), 'utf8');
    const chapters = new Map(
      readCatalogCsv(text, '2026-12-22')
        .lines.filter((l) => l.board === 'CBSE' && l.classLevel === 10 && l.subject === 'science' && l.level === 'chapter')
        .map((l) => [l.key, l.titleEn])
    );
    const book = bookFor({ board: 'CBSE', classLevel: 10, subject: 'science' })!;
    const named = book.chapters.map((c) => c.catalogKey).filter((k): k is string => k !== null);
    expect(new Set(named).size).toBe(named.length);
    const word = (s: string) => s.toLowerCase().replace(/[^a-z]/g, '').slice(0, 7);
    for (const c of book.chapters) {
      if (!c.catalogKey) continue;
      expect(chapters.has(c.catalogKey), c.catalogKey).toBe(true);
      // The same chapter: its title starts with the same word (Control and co-ordination / Control and Coordination).
      expect(word(chapters.get(c.catalogKey)!), c.key).toBe(word(c.title.en.replace(/^How do Organisms /, '')));
    }
    // Light, the Human Eye and Electricity have their catalog chapters since 2026-12-22 (data/catalog/README.md).
    expect(book.chapters.filter((c) => !c.catalogKey).map((c) => c.number)).toEqual([]);
  });
});

describe('how a book reaches the app: the generated registry (W22-S4)', () => {
  const content = path.join(ROOT, 'reader/content');
  const folders = readdirSync(content, { withFileTypes: true })
    .filter((e) => e.isDirectory() && /^c\d\d$/.test(e.name))
    .flatMap((c) => readdirSync(path.join(content, c.name), { withFileTypes: true }).filter((s) => s.isDirectory() && existsSync(path.join(content, c.name, s.name, 'book.json'))).map((s) => ({ cls: +c.name.slice(1), subject: s.name.split('.')[0], rel: `${c.name}/${s.name}` })));

  it('lists every book folder, each with its boards and its catalog chapter carried over from book.json', () => {
    expect(folders.length).toBeGreaterThan(0);
    expect(BOOKS.map((b) => b.folder).sort()).toEqual(folders.map((f) => f.rel).sort());
    // A board's book names its boards; a school's own book (C561) has none and reaches children only by adoption.
    for (const b of BOOKS) expect(b.audience === 'school' ? b.boards.length === 0 : b.boards.length > 0, b.id).toBe(true);
    const sci = bookFor({ board: 'CBSE', classLevel: 10, subject: 'science' })!;
    expect(sci.chapters.find((c) => c.number === 2)?.catalogKey).toBe('cbse.c10.science.u1.ch03');
    expect(sci.chapters.every((c) => c.topicTitles!.length === c.topics)).toBe(true);
  });

  it('a second book in a registry resolves for its own class and board, and the first still resolves', () => {
    const t = (en: string) => ({ en, hi: 'हिं' });
    const fake: ReaderIndex = {
      id: 'ncert.jemh1', class: 7, subject_id: 'mathematics', boards: ['CBSE', 'CISCE'],
      chapters: [
        { key: 'u.c07.mathematics.jemh1.ch01', number: 1, title: t('Integers'), file: 'c07/mathematics/u.c07.mathematics.jemh1.ch01.json', topics: 2, minutes: 30, topic_titles: [t('A'), t('B')], catalog_key: 'cbse.c7.mathematics.u1.ch01' },
        { key: 'u.c07.mathematics.jemh1.ch02', number: 2, title: t('Fractions'), file: null, topics: 0, minutes: 0 },
      ],
    };
    const books = booksFromRegistry({ books: [...(JSON.parse(readFileSync(path.join(ROOT, 'reader/content/books.json'), 'utf8')).books as ReaderIndex[]), fake] });
    const hit = bookFor({ board: 'CISCE', classLevel: 7, subject: 'mathematics' }, books);
    expect(hit?.id).toBe('ncert.jemh1');
    // A planned chapter (no reader file) is not offered; the catalog key and topic titles come through.
    expect(hit!.chapters.map((c) => c.number)).toEqual([1]);
    expect(hit!.chapters[0].catalogKey).toBe('cbse.c7.mathematics.u1.ch01');
    expect(hit!.chapters[0].topicTitles).toHaveLength(2);
    expect(bookFor({ board: 'CBSE', classLevel: 10, subject: 'science' }, books)?.id).toBe('ncert.jesc1');
    expect(bookFor({ board: 'CISCE', classLevel: 99, subject: 'mathematics' }, books)).toBeNull();
  });

  it('no book for a class without one', () => {
    // Whichever classes the content team has not reached yet (this stays true as books are added), and a class no book can have.
    for (const cls of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].filter((c) => !folders.some((f) => f.cls === c))) expect(bookFor({ board: 'CBSE', classLevel: cls, subject: 'science' }), `class ${cls}`).toBeNull();
    expect(bookFor({ board: 'CBSE', classLevel: 99, subject: 'science' })).toBeNull();
    expect(booksFromRegistry({ books: [] })).toEqual([]);
  });
});

describe('the reader’s files served under /family/learn/', () => {
  it('serves the pages, scripts, chapter and lab data, and the images', () => {
    for (const p of ['reader/index.html', 'reader/reader.js', 'reader/reader.css', 'reader/content/books.json', 'reader/content/c10/science/index.json', 'reader/content/c10/science/u.c10.science.jesc1.ch01.json', 'labs/index.html', 'labs/engine.js', 'labs/lib.js', 'labs/styles.css', 'labs/index.json', 'labs/templates/beaker.js', 'labs/defs/c10/science/u.c10.science.jesc1.ch01.json', 'labs/assets/manifest.json']) {
      expect(allowedLearnFile(p.split('/')), p).toBe(p);
    }
    expect(allowedLearnFile(['labs', 'assets', 'c10', 'science', 'C10-SCI-CH01-01_hook-of-the-chapter.640.webp'])).not.toBeNull();
  });

  it('never the scripts, the contracts, the smoke page, a hidden file or a path out of the folders', () => {
    for (const p of [['reader', 'scripts', 'check.mjs'], ['labs', 'scripts', 'check.mjs'], ['reader', 'CONTRACT.md'], ['labs', 'CONTRACT.md'], ['labs', 'smoke.html'], ['reader', '.gitignore'], ['reader', '..', 'package.json'], ['..', 'package.json'], ['package.json'], ['src', 'middleware.ts'], ['.env'], ['reader', 'content', '..', '..', '.env.json'], []]) {
      expect(allowedLearnFile(p), p.join('/')).toBeNull();
    }
  });
});

describe('the reader\'s files are never served stale (W24, C657)', () => {
  it('pages and unversioned scripts are checked on every load; data keeps five minutes; pictures a week; tagged files a year', async () => {
    const { learnCacheControl, sameTag } = await import('@/lib/family/learn-files');
    for (const p of ['reader/reader.js', 'reader/index.html', 'reader/reader.css', 'labs/engine.js', 'labs/templates/beaker.js']) expect(learnCacheControl(p), p).toBe('private, no-cache');
    for (const p of ['reader/content/c10/science/index.json', 'labs/defs/c10/science/x.json']) expect(learnCacheControl(p), p).toBe('private, max-age=300, stale-while-revalidate=86400');
    expect(learnCacheControl('reader/reader.js', true)).toBe('private, max-age=31536000, immutable');
    expect(learnCacheControl('labs/assets/c10/science/a.640.webp')).toBe('private, max-age=604800');
    expect(sameTag('"abc"', '"abc"')).toBe(true);
    expect(sameTag('W/"abc", "x"', '"abc"')).toBe(true);
    expect(sameTag('"x"', '"abc"')).toBe(false);
    expect(sameTag(null, '"abc"')).toBe(false);
  });
});

describe('a subject the reader has a book for gets its tab (22 Dec 2026)', () => {
  it('Sanskrit shows in Study for CBSE Classes 6 to 9, after the stage’s subjects, because its book is written', async () => {
    const { bookSubjects } = await import('@/lib/contracts/reader-books');
    const { subjectsOfClass } = await import('@/lib/family/subjects');
    for (const classLevel of [6, 7, 8, 9]) {
      expect(bookSubjects('CBSE', classLevel), `class ${classLevel}`).toContain('sanskrit');
      expect(subjectsOfClass(classLevel, bookSubjects('CBSE', classLevel), 'CBSE')).toEqual(['mathematics', 'science', 'social_science', 'english', 'hindi', 'sanskrit']);
    }
  });

  it('Class 10 CBSE gets Sanskrit, Hindi Course B and the three computer subjects from their books (23 Dec 2026)', async () => {
    const { bookSubjects } = await import('@/lib/contracts/reader-books');
    const { subjectsOfClass } = await import('@/lib/family/subjects');
    expect(subjectsOfClass(10, bookSubjects('CBSE', 10), 'CBSE')).toEqual(['mathematics', 'science', 'social_science', 'english', 'hindi', 'sanskrit', 'hindi_b', 'information_technology', 'artificial_intelligence', 'computer_applications']);
    expect(bookFor({ board: 'CBSE', classLevel: 10, subject: 'hindi' })?.id).toBe('ncert.jhks1');
    expect(bookFor({ board: 'CBSE', classLevel: 10, subject: 'hindi_b' })?.id).toBe('ncert.jhsp1');
  });

  it('only a board book counts, and only for its own class', async () => {
    const { bookSubjects } = await import('@/lib/contracts/reader-books');
    expect(bookSubjects('CBSE', 7)).toContain('sanskrit');
    expect(bookSubjects('CBSE', 99)).toEqual([]);
    expect(bookSubjects('CBSE', 11)).toEqual(['physics']);
    const school = booksFromRegistry({ books: [{ id: 'x.school', class: 7, subject_id: 'sanskrit', boards: ['CBSE'], audience: 'school', chapters: [{ key: 'k', number: 1, title: { en: 'A', hi: 'अ' }, file: 'f', topics: 1, minutes: 1 }] }] });
    expect(bookSubjects('CBSE', 7, school)).toEqual([]);
  });
});

describe('a state board’s child reads the NCERT books until the app has their state’s own (founder, 23 Dec 2026)', () => {
  it('a Haryana board Class 8 child gets every NCERT Class 8 book, Sanskrit included', async () => {
    const { bookSubjects } = await import('@/lib/contracts/reader-books');
    expect(bookFor({ board: 'ST-HR', classLevel: 8, subject: 'science' })?.id).toBe('ncert.hecu1');
    expect(bookFor({ board: 'ST-HR', classLevel: 8, subject: 'science' })).toBe(bookFor({ board: 'CBSE', classLevel: 8, subject: 'science' }));
    expect(bookSubjects('ST-HR', 8).sort()).toEqual(['english', 'hindi', 'mathematics', 'sanskrit', 'science', 'social_science']);
  });

  it('a book written for the state’s own board wins over NCERT', () => {
    const books = booksFromRegistry({
      books: [
        { id: 'ncert.x', class: 8, subject_id: 'science', boards: ['CBSE'], chapters: [{ key: 'a', number: 1, title: { en: 'A', hi: 'अ' }, file: 'f', topics: 1, minutes: 1 }] },
        { id: 'hr.x', class: 8, subject_id: 'science', boards: ['ST-HR'], chapters: [{ key: 'b', number: 1, title: { en: 'B', hi: 'ब' }, file: 'g', topics: 1, minutes: 1 }] },
      ],
    });
    expect(bookFor({ board: 'ST-HR', classLevel: 8, subject: 'science' }, books)?.id).toBe('hr.x');
    expect(bookFor({ board: 'ST-MH', classLevel: 8, subject: 'science' }, books)?.id).toBe('ncert.x');
  });

  it('so does a child of every other board (C718), and the book says it is borrowed', async () => {
    const { bookSubjects } = await import('@/lib/contracts/reader-books');
    const ncert = bookFor({ board: 'CBSE', classLevel: 8, subject: 'science' })!;
    for (const board of ['CISCE', 'NIOS', 'IB', 'CAIE', 'ST-HR']) {
      expect(bookFor({ board, classLevel: 8, subject: 'science' }), board).toBe(ncert);
      expect(isBorrowed(ncert, board), board).toBe(true);
      expect(bookSubjects(board, 8).sort(), board).toEqual(['english', 'hindi', 'mathematics', 'sanskrit', 'science', 'social_science']);
    }
    expect(isBorrowed(ncert, 'CBSE')).toBe(false);
  });

  it('CBSE’s own courses are not lent to a board that does not teach them, and a book of the board’s own wins', async () => {
    const { bookSubjects } = await import('@/lib/contracts/reader-books');
    for (const own of ['hindi_b', 'artificial_intelligence', 'information_technology', 'computer_applications']) {
      expect(bookSubjects('CBSE', 10), own).toContain(own);
      expect(bookSubjects('CISCE', 10), own).not.toContain(own);
      expect(bookFor({ board: 'CAIE', classLevel: 10, subject: own }), own).toBeNull();
    }
    const one = (id: string, boards: string[]): ReaderIndex => ({ id, class: 8, subject_id: 'science', boards, chapters: [{ key: id, number: 1, title: { en: 'A', hi: 'अ' }, file: 'f', topics: 1, minutes: 1 }] });
    const books = booksFromRegistry({ books: [one('ncert.x', ['CBSE']), one('icse.x', ['CISCE'])] });
    const icse = bookFor({ board: 'CISCE', classLevel: 8, subject: 'science' }, books)!;
    expect(icse.id).toBe('icse.x');
    expect(isBorrowed(icse, 'CISCE')).toBe(false);
    expect(bookFor({ board: 'IB', classLevel: 8, subject: 'science' }, books)?.id).toBe('ncert.x');
  });

  it('a book the school adopted is never called borrowed', () => {
    const school = BOOKS.find((b) => b.audience === 'school')!;
    expect(isBorrowed(school, 'CISCE')).toBe(false);
  });
});

describe('the reader opens at once (C657)', () => {
  it('names the script and style by their own bytes, in the page the learn route serves', async () => {
    const { fileTag, isCurrentVersion, readerAssets, versionReaderPage } = await import('@/lib/family/reader-assets');
    const assets = readerAssets();
    expect(assets).not.toBeNull();
    const js = fileTag(fs.readFileSync(path.join(ROOT, 'reader/reader.js')));
    const css = fileTag(fs.readFileSync(path.join(ROOT, 'reader/reader.css')));
    expect(assets).toEqual({ js: `/family/learn/reader/reader.js?v=${js}`, css: `/family/learn/reader/reader.css?v=${css}` });
    const page = versionReaderPage(fs.readFileSync(path.join(ROOT, 'reader/index.html'), 'utf8'), assets);
    expect(page).toContain(`<script src="reader.js?v=${js}"></script>`);
    expect(page).toContain(`href="reader.css?v=${css}"`);
    expect(page).not.toMatch(/reader\.(js|css)\?v=11/);
    expect(isCurrentVersion('reader/reader.js', js)).toBe(true);
    expect(isCurrentVersion('reader/reader.js', 'old')).toBe(false);
    expect(isCurrentVersion('reader/reader.js', null)).toBe(false);
    expect(isCurrentVersion('reader/content/books.json', js)).toBe(false);
    expect(versionReaderPage('<script src="reader.js?v=11"></script>', null)).toBe('<script src="reader.js?v=11"></script>');
  });

  it('asks for the chapter and the book list it needs by the reader\'s own addresses', async () => {
    const { chapterData } = await import('@/lib/family/reader-assets');
    const found = bookChapter('u.c10.science.jesc1.ch01');
    expect(found).not.toBeNull();
    const [index, chapter] = chapterData(found!.book, found!.chapter);
    const src = readerSrc(found!.book, found!.chapter, 'en');
    expect(chapter).toBe(`/family/learn/reader/content/${src.split('#')[1]}.json`);
    expect(fs.existsSync(path.join(ROOT, chapter.replace('/family/learn/', '')))).toBe(true);
    expect(fs.existsSync(path.join(ROOT, index.replace('/family/learn/', '')))).toBe(true);
  });

  it('the reader\'s page no longer waits for the web fonts, and the reader asks for the chapter with its list', () => {
    const html = fs.readFileSync(path.join(ROOT, 'reader/index.html'), 'utf8');
    expect(html).not.toMatch(/rel="stylesheet" href="https:\/\/fonts/);
    const js = fs.readFileSync(path.join(ROOT, 'reader/reader.js'), 'utf8');
    expect(js).toContain("Promise.all([loadIndex().catch(() => null), openChapter(file + '.json', null)])");
  });
});

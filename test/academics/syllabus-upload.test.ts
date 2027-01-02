import { describe, expect, it } from 'vitest';
import { syllabusReadPrompt } from '@/lib/ai/prompts/academics.syllabus_read';
import { buildSyllabusTemplate, readSyllabusFile } from '@/lib/academics/syllabus-sheet-file';
import { chaptersOfReply, checkSets, classKey, joinPages, linesOf, LINES_MAX, readSheetTabs, type UploadGroup } from '@/lib/academics/syllabus-upload';

// A school's own syllabus (C722), the part with no database: what was read becomes a list, one spreadsheet becomes a
// list for each class and subject, and nothing is dropped without being said.

const id = (n: number) => `c7220000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const groups: UploadGroup[] = [
  { level: '6', subjectId: id(1), subjectName: 'Science', classes: [{ classId: id(61), name: '6-A', units: 0 }, { classId: id(62), name: '6-B', units: 3 }] },
  { level: '6', subjectId: id(2), subjectName: 'Maths', classes: [{ classId: id(61), name: '6-A', units: 0 }] },
  { level: 'LKG', subjectId: id(3), subjectName: 'Rhymes', classes: [{ classId: id(71), name: 'LKG', units: 0 }] },
];
const sheet = (rows: string[][], name = 'Syllabus') => readSheetTabs([{ name, rows }], groups);
const ok = (r: ReturnType<typeof sheet>) => {
  if (!r.ok) throw new Error(r.reason);
  return r;
};

describe('pages read into one list', () => {
  it('a page that goes on with the last chapter adds to it; a chapter named again later is its own', () => {
    const pages = [[{ title: 'Motion', topics: ['Speed'] }], [{ title: 'MOTION', topics: ['Speed', 'Velocity'] }, { title: 'Sound', topics: [] }]];
    expect(joinPages(pages)).toEqual([{ title: 'Motion', topics: ['Speed', 'Velocity'] }, { title: 'Sound', topics: [] }]);
  });
  it('an answer that is not a list is no list, and a long chapter name is cut to what the map holds', () => {
    expect(chaptersOfReply('I cannot read this')).toBeNull();
    expect(chaptersOfReply('{"chapters": []}')).toEqual([]);
    expect(chaptersOfReply(`{"chapters": [{"title": "${'a'.repeat(150)}", "topics": [{"title": "One"}]}]}`)).toEqual([{ title: 'a'.repeat(120), topics: ['One'] }]);
  });
  it('the reader is told the class, the subject and the chapter it goes on with, and nothing about the school', () => {
    const ask = { level: '9', subject: 'Science', page: 2, pages: 3, carry: 'Gravitation' };
    const p = syllabusReadPrompt(null);
    expect(p.system(ask)).toContain('class 9, subject "Science"');
    expect(p.system(ask)).toContain('"Gravitation"');
    expect(p.system({ ...ask, carry: null })).not.toContain('ended inside');
  });
});

describe('the checked list', () => {
  const set = (chapters: unknown) => [{ subjectId: id(1), classIds: [id(61), id(61)], chapters }];
  it('a chapter with no topics is one line of its own name', () => {
    expect(linesOf([{ title: 'Motion', topics: ['Speed'] }, { title: 'Sound', topics: [] }])).toEqual([{ chapter: 'Motion', topic: 'Speed' }, { chapter: 'Sound', topic: 'Sound' }]);
  });
  it('a title that is empty or too long is refused, never dropped or cut', () => {
    expect(checkSets(set([{ title: ' Motion ', topics: [' Speed '] }]))).toEqual({ ok: true, sets: [{ subjectId: id(1), classIds: [id(61)], chapters: [{ title: 'Motion', topics: ['Speed'] }] }] });
    for (const bad of [{ title: ' ', topics: [] }, { title: 'x'.repeat(121), topics: [] }, { title: 'Motion', topics: [''] }, { title: 'Motion', topics: ['x'.repeat(201)] }]) expect(checkSets(set([bad]))).toEqual({ ok: false, reason: 'title_bad' });
    expect(checkSets(set([]))).toEqual({ ok: false, reason: 'empty' });
    expect(checkSets([])).toEqual({ ok: false, reason: 'empty' });
    expect(checkSets(set([{ title: 'Motion', topics: Array.from({ length: LINES_MAX + 1 }, (_, i) => `T${i}`) }]))).toEqual({ ok: false, reason: 'too_many' });
    for (const bad of [null, [null], [{ subjectId: 'x', classIds: [id(61)], chapters: [] }], [{ subjectId: id(1), classIds: [], chapters: [] }], set([{ title: 'Motion' }])]) expect(checkSets(bad)).toEqual({ ok: false, reason: 'not_sent_properly' });
  });
});

describe('one spreadsheet for every class', () => {
  it('a class is the same class however a school writes it', () => {
    for (const s of ['6', 'Class 6', 'VI', 'Class VI', '6th', 'कक्षा ६', 'Std. 6', 'Grade-6']) expect([s, classKey(s)]).toEqual([s, '6']);
    for (const s of ['6-A', '6 A', 'Class VI-A', 'VI A', '6th A', 'कक्षा ६-A']) expect([s, classKey(s)]).toEqual([s, '6a']);
    expect(classKey('LKG')).toBe('lkg');
    expect(classKey('XII Commerce')).toBe('12commerce');
    expect([classKey('1-1'), classKey('1 / 1'), classKey('11')]).toEqual(['1-1', '1-1', '11']);
  });
  it('Class 11 is never the first section of Class 1', () => {
    const maths = (level: string, n: number, name: string) => ({ level, subjectId: id(2), subjectName: 'Maths', classes: [{ classId: id(n), name, units: 0 }] });
    const r = readSheetTabs([{ name: 's', rows: [['Class', 'Subject', 'Chapter'], ['11', 'Maths', 'Sets'], ['1-1', 'Maths', 'Counting']] }], [maths('1', 11, '1-1'), maths('11', 111, '11-A')]);
    expect(ok(r).lists.map((l) => [l.classes[0].name, l.chapters[0].title])).toEqual([['11-A', 'Sets'], ['1-1', 'Counting']]);
  });
  it('chapter names come before chapter numbers, and "प्रकरण" is a chapter or, beside one, a topic', () => {
    const chapters = (rows: string[][]) => ok(sheet(rows)).lists[0].chapters;
    expect(chapters([['Class', 'Subject', 'Chapter', 'Chapter Name', 'Topic'], ['6', 'Science', '1', 'Motion', 'Speed']])).toEqual([{ title: 'Motion', topics: ['Speed'] }]);
    expect(chapters([['इयत्ता', 'विषय', 'प्रकरण'], ['६', 'विज्ञान', 'गती']])).toEqual([{ title: 'गती', topics: [] }]);
    expect(chapters([['इयत्ता', 'विषय', 'धडा', 'प्रकरण'], ['६', 'विज्ञान', 'गती', 'वेग']])).toEqual([{ title: 'गती', topics: ['वेग'] }]);
  });
  it('a row under the examples with no class is said, never skipped with them', () => {
    expect(ok(sheet([['Class', 'Subject', 'Chapter', 'Topic'], ['e.g. 6', 'Science', 'Motion', 'Speed'], ['', 'Science', 'Light', '']])).problems).toEqual([{ tab: null, row: 3, code: 'no_class', value: 'Light' }]);
  });
  it('a blank class, subject or chapter is the one above; "6" is every section, "6-B" that one; the example rows are skipped', () => {
    const r = ok(sheet([
      ['My school, 2026-27'],
      ['Class', 'Subject', 'Chapter Name', 'Topic'],
      ['e.g. 6', 'Science', 'Example', 'Example'],
      ['e.g. 6', 'Science', 'Example', 'Another example'],
      ['6', 'science', 'Motion', 'Speed'],
      ['', '', '', 'Velocity'],
      ['', '', 'Sound', ''],
      ['', 'Mathematics', 'Fractions', ''],
      ['6-B', 'Science', 'Light', ''],
      ['', '', '', ''],
    ]));
    expect(r.problems).toEqual([]);
    expect(r.lists.map((l) => [l.subjectName, l.classes.map((c) => c.name), l.chapters])).toEqual([
      ['Science', ['6-A', '6-B'], [{ title: 'Motion', topics: ['Speed', 'Velocity'] }, { title: 'Sound', topics: [] }]],
      ['Maths', ['6-A'], [{ title: 'Fractions', topics: [] }]],
      ['Science', ['6-B'], [{ title: 'Light', topics: [] }]],
    ]);
  });
  it('a row not understood is said with its row and cell, once, and the rest is still read', () => {
    const r = ok(sheet([['Class', 'Subject', 'Chapter', 'Topic'], ['13', 'Science', 'Motion', ''], ['13', 'Science', 'Sound', ''], ['6', 'Sanskrit', 'Path 1', ''], ['6', 'Science', '', 'Speed'], ['6', 'Science', 'Light', '']]));
    expect(r.problems).toEqual([
      { tab: null, row: 2, code: 'class_unknown', value: '13' },
      { tab: null, row: 4, code: 'subject_unknown', value: '6 · Sanskrit' },
      { tab: null, row: 5, code: 'no_chapter', value: 'Speed' },
    ]);
    expect(r.lists.map((l) => l.chapters)).toEqual([[{ title: 'Light', topics: [] }]]);
  });
  it('a chapter never runs on into the next class or subject', () => {
    const r = ok(sheet([['Class', 'Subject', 'Chapter', 'Topic'], ['6', 'Science', 'Motion', 'Speed'], ['', 'Maths', '', 'Halves'], ['LKG', '', 'Rain', '']]));
    expect(r.problems.map((p) => [p.row, p.code])).toEqual([[3, 'no_chapter'], [4, 'no_class']]);
  });
  it('Hindi column names are read, and every tab with the columns; a tab without them is notes', () => {
    const r = readSheetTabs([{ name: 'Notes', rows: [['hello']] }, { name: 'Six', rows: [['कक्षा', 'विषय', 'अध्याय'], ['६', 'विज्ञान', 'गति']] }, { name: 'KG', rows: [['Class', 'Subject', 'Chapter'], ['LKG', 'Rhymes', 'Rain'], ['UKG', 'Rhymes', 'Sun']] }], groups);
    expect(ok(r).lists.map((l) => [l.level, l.subjectName, l.chapters[0].title])).toEqual([['6', 'Science', 'गति'], ['LKG', 'Rhymes', 'Rain']]);
    expect(ok(r).problems).toEqual([{ tab: 'KG', row: 3, code: 'class_unknown', value: 'UKG' }]);
  });
  it('a sheet with no columns, or nothing under them, says so', () => {
    expect(sheet([['Name', 'Roll no']])).toEqual({ ok: false, reason: 'no_header' });
    expect(sheet([['Class', 'Subject', 'Chapter']])).toEqual({ ok: false, reason: 'no_rows' });
    expect(sheet([['Class', 'Subject', 'Chapter'], ...Array.from({ length: 8001 }, () => ['6', 'Science', 'x'])])).toEqual({ ok: false, reason: 'too_many_rows' });
  });
  it('the blank sheet reads back as a sheet with nothing in it, and a CSV reads as a sheet', async () => {
    const blank = await readSyllabusFile({ name: 'school-syllabus.xlsx', bytes: await buildSyllabusTemplate(groups) });
    if (!blank.ok) throw new Error(blank.reason);
    expect(blank.tabs.map((t) => t.name)).toEqual(['Syllabus', 'How to fill it']);
    expect(readSheetTabs(blank.tabs, groups)).toEqual({ ok: false, reason: 'no_rows' });
    const csv = await readSyllabusFile({ name: 'a.csv', bytes: Buffer.from('\uFEFFClass,Subject,Chapter\n6-A,Maths,"Parts, wholes"\n') });
    expect(ok(readSheetTabs(csv.ok ? csv.tabs : [], groups)).lists[0].chapters).toEqual([{ title: 'Parts, wholes', topics: [] }]);
    expect(await readSyllabusFile({ name: 'old.xls', bytes: Buffer.from('not a zip') })).toEqual({ ok: false, reason: 'file_type' });
    expect(await readSyllabusFile({ name: 'a.xlsm', bytes: Buffer.from('PK') })).toEqual({ ok: false, reason: 'macros' });
  });
});

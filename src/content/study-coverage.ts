// Which classes have chapters in TopperRoot's Study today. Every public page that names them reads this one place, and
// study-coverage.test.ts checks it against the chapters themselves (reader/content/books.json), so the site can neither
// undersell nor oversell the library.
export const STUDY_CLASSES: readonly number[] = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12];
export const STUDY_CLASSES_TEXT = 'Classes 1 to 10 and Class 12';
// Not every subject has every chapter yet, so the sentence always says so.
export const STUDY_COVERAGE_ANSWER = `${STUDY_CLASSES_TEXT}, based on the CBSE and NCERT syllabus. Some subjects do not have every chapter yet, and more are being added.`;

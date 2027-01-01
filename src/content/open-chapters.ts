import files from './open-chapters.json';

// The one chapter of each class anyone may open without signing in (C711): the words of its page. Which chapter it is,
// and the questions held back from it, stand in open-chapters.json, which scripts/open_chapters.mjs also reads. Class 11
// has no chapters ready, so it has none here either (src/content/study-coverage.ts).
export interface OpenChapter {
  slug: string;
  classLevel: number;
  // The reader's address of the chapter (`c08/science/u.c08...`), and its file under reader/content.
  file: string;
  title: string;
  description: string;
  // What a parent or a child would type: the plain subject of the chapter.
  topic: string;
  subject: string;
  intro: string;
}

const PAGES: Omit<OpenChapter, 'file'>[] = [
  {
    slug: 'class-1',
    classLevel: 1,
    title: 'Class 1 Maths: Money Chapter, Free to Open',
    description: 'Open a full Class 1 maths chapter on coins and notes: short lessons, five activities a child can move, and questions, in English and Hindi. No sign-in.',
    topic: 'coins and notes',
    subject: 'Maths',
    intro: 'Your child learns the coins and notes up to ₹50, pays for a ball, adds up a toy shop bill and makes the same amount in two ways. Sit beside them: the lines are short, and the speaker button reads them aloud.',
  },
  {
    slug: 'class-2',
    classLevel: 2,
    title: 'Class 2 Maths: Money at the Fair, Free Chapter',
    description: 'Open a full Class 2 maths chapter on money: counting notes and coins, paying exactly and giving change, with activities and questions. No sign-in.',
    topic: 'paying and giving change',
    subject: 'Maths',
    intro: 'Rupal goes to a fair with ₹50. Your child works out what she spent, reads price tags, pays the exact amount in tens and ones, and gives change. It is subtraction with a reason to do it.',
  },
  {
    slug: 'class-3',
    classLevel: 3,
    title: 'Class 3 EVS: Getting to Know Plants, Free Chapter',
    description: 'Open a full Class 3 EVS chapter on plants: trees, shrubs, herbs and climbers, the parts of a plant, and what it needs to grow. Free, with no sign-in.',
    topic: 'plants and their parts',
    subject: 'EVS',
    intro: 'Your child sorts trees, shrubs, herbs and climbers, finds the job of each part of a plant, and grows one on the screen by giving it light, water and air. Then look for the same four kinds of plant outside your door.',
  },
  {
    slug: 'class-4',
    classLevel: 4,
    title: 'Class 4 EVS: Our Sky, Shadows and the Moon',
    description: 'Open a full Class 4 EVS chapter on the sky: shadows through the day, sundials, stars and the Moon’s shapes, with things to try. Free, with no sign-in.',
    topic: 'the sky, shadows and the Moon',
    subject: 'EVS',
    intro: 'Why is a shadow long in the morning and short at noon? Your child moves a torch and a stick to find out, reads a sundial, follows the Moon through a month and meets India’s Chandrayaan mission.',
  },
  {
    slug: 'class-5',
    classLevel: 5,
    title: 'Class 5 EVS: Water Cycle and Groundwater Chapter',
    description: 'Open a full Class 5 EVS chapter on water: salty and fresh, ice and steam, the water cycle and groundwater, with seven activities. Free, with no sign-in.',
    topic: 'water and the water cycle',
    subject: 'EVS',
    intro: 'A drop of water leaves the sea, falls as rain, sinks under a field and comes back up a well. Your child follows it in seven small activities, and sees why a soak pit brings a well back.',
  },
  {
    slug: 'class-6',
    classLevel: 6,
    title: 'Class 6 Maths: Fractions Explained, Free Chapter',
    description: 'Open a full Class 6 maths chapter on fractions: equal parts, the number line, equivalent fractions, comparing, adding and taking away. Free, no sign-in.',
    topic: 'fractions',
    subject: 'Maths',
    intro: 'Two rotis for three children: how much does each one get? The chapter starts there and goes up to adding and taking away fractions with different denominators, with a diagram or a lab in every step that usually goes wrong.',
  },
  {
    slug: 'class-7',
    classLevel: 7,
    title: 'Class 7 Science: Light, Shadows and Reflections',
    description: 'Open a full Class 7 science chapter on light: shadows, the pinhole camera, mirrors and the periscope, with nine labs to move. Free, with no sign-in.',
    topic: 'light, shadows and mirrors',
    subject: 'Science',
    intro: 'Light travels in a straight line, and nearly everything in this chapter follows from that. Move the lamp and the shadow changes. Turn the mirror and the ray turns with it. There are nine labs, and every topic ends with a short check.',
  },
  {
    slug: 'class-8',
    classLevel: 8,
    title: 'Class 8 Science: Cells and Microbes, Free Chapter',
    description: 'Open a full Class 8 science chapter on cells and microorganisms: onion and cheek cells under a microscope, microbes and yeast. Free, with no sign-in.',
    topic: 'cells and microorganisms',
    subject: 'Science',
    intro: 'Put an onion peel and a cheek cell under the microscope on the screen and find the one part that differs. Then meet the living things in a drop of pond water, and see what yeast does to dough.',
  },
  {
    slug: 'class-9',
    classLevel: 9,
    title: 'Class 9 Science: Work and Energy, Free Chapter',
    description: 'Open a full Class 9 science chapter on work, energy, power and simple machines: worked examples, labs and a chapter test. Free, with no sign-in.',
    topic: 'work, energy and simple machines',
    subject: 'Science',
    intro: 'Push a wall all day and you have done no work. The chapter says why, then builds up to the work-energy theorem, power and the lever. Every formula comes with a worked sum before you are asked to do one.',
  },
  {
    slug: 'class-10',
    classLevel: 10,
    title: 'Class 10 Science: Chemical Reactions, Free Chapter',
    description: 'Open a full Class 10 chapter on chemical reactions and equations: balancing, types of reaction, redox, labs and exam tips. Free, with no sign-in.',
    topic: 'chemical reactions and equations',
    subject: 'Science',
    intro: 'The first chapter of Class 10 science, and the one where balancing goes wrong. Balance equations by adding molecules and watching the atoms count themselves, then learn to name each type of reaction from what you see.',
  },
  {
    slug: 'class-12',
    classLevel: 12,
    title: 'Class 12 Physics: Electric Charges and Fields',
    description: 'Open a full Class 12 physics chapter on charge, Coulomb’s law, field lines, flux and Gauss’s law, with labs and a chapter test. Free, with no sign-in.',
    topic: 'electric charges and fields',
    subject: 'Physics',
    intro: 'Place charges on the screen and the field draws itself around them. The chapter goes from a crackling plastic bag to Gauss’s law, one topic at a time, with a worked sum in each topic that needs one and a test at the end.',
  },
];

export const openChapters: OpenChapter[] = PAGES.map((p) => {
  const folder = `c${String(p.classLevel).padStart(2, '0')}/`;
  const found = files.find((f) => f.file.startsWith(folder));
  if (!found) throw new Error(`open-chapters: no chapter named for Class ${p.classLevel}`);
  return { ...p, file: found.file };
});

export const openChapter = (slug: string) => openChapters.find((c) => c.slug === slug);
export const openChapterPath = (slug: string) => `/topperroot/chapters/${slug}`;
// The reader itself, served as plain files (scripts/open_chapters.mjs).
export const openReaderSrc = (c: OpenChapter) => `/open-chapters/reader/index.html?lang=en#${c.file}`;

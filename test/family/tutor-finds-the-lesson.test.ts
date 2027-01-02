import { describe, expect, it } from 'vitest';
import { bookPassages, skeleton } from '@/lib/family/book-search';

// C726: what children type, in English, Hindi and Hindi in English letters, and the chapter or topic that answers it.
// On 2 January the live tutor told a Class 12 child there was no lesson on why DNA replication is "semi-conservative",
// with the lesson published: the book writes it as one word, and one unknown word outweighed "DNA replication".
const ASKED: [number, string, string, RegExp][] = [
  [12, 'biology', 'DNA replication semi-conservative kyun kehlata hai? Kis experiment se prove hua?', /Replication|Molecular/],
  [12, 'biology', 'Why is DNA replication called semi-conservative?', /Replication|Molecular/],
  [12, 'biology', 'What is double fertilisation in flowering plants?', /Flowering/],
  [12, 'biology', 'Mendel ka law of segregation samjhaiye', /Inherit/],
  [12, 'physics', 'State Gauss law and use it to find the field of an infinite line charge', /Electric/],
  [12, 'physics', 'Lens maker formula kaise derive karte hain?', /Optic/],
  [12, 'physics', 'photo-electric effect me stopping potential kya hota hai', /Dual|Radiation/],
  [12, 'chemistry', 'Nernst equation ka use kya hai?', /Electrochem/],
  [12, 'chemistry', 'Why does SN1 reaction give a racemic mixture?', /Halo/],
  [12, 'mathematics', 'Find the inverse of a 2x2 matrix', /Matri|Determin/],
  [10, 'science', 'Aankh me image kaise banti hai?', /Eye|Light/],
  [10, 'science', 'Why do stars twinkle at night?', /Eye/],
  [10, 'science', 'Aasman neela kyun dikhta hai?', /Eye/],
  [10, 'science', 'photosynthesis kya hota hai', /Life/],
  [10, 'science', 'What is the difference between an acid and a base?', /Acid/],
  [10, 'science', 'खून का रंग लाल क्यों होता है?', /Life/],
  [10, 'science', 'Ohm ka niyam kya kehta hai?', /Electric/],
  [10, 'science', 'why is respiration considered an exothermic reaction', /Chemical|Life/],
  [10, 'science', 'Myopia kaise theek karte hain?', /Eye/],
  [10, 'mathematics', 'How to find the HCF of 96 and 404 by prime factorisation?', /Real/],
  [10, 'mathematics', 'Prove that root 2 is irrational', /Real/],
  [10, 'mathematics', 'Dwighat sutra kya hai?', /Quadratic/],
  [10, 'mathematics', 'AP ka nth term kaise nikalte hain', /Arithmetic/],
  [10, 'social_science', 'Why did Gandhiji start the non-cooperation movement?', /National/],
  [10, 'social_science', 'Napoleon ne kya badlav kiye the?', /National|Europe/],
  [9, 'science', "What is Newton's second law of motion?", /Force|Motion/],
  [9, 'science', 'Cell ko jeevan ki ikai kyun kehte hain?', /Cell|Life/],
  [7, 'science', 'बिजली का परिपथ क्या होता है?', /Electric/],
  [7, 'science', 'How does an electric bulb glow?', /Electric/],
  [6, 'science', 'chumbak lohe ko kyun kheenchta hai?', /Magnet/],
  [6, 'science', 'Why do magnets have two poles?', /Magnet/],
  [6, 'mathematics', 'भिन्न को कैसे जोड़ते हैं?', /Fraction/],
  [5, 'mathematics', 'How do I add two fractions with different denominators?', /Fraction/],
  [12, 'biology', 'Test tube baby kaise banta hai?', /Reproduct/],
  [12, 'biology', 'AIDS kis virus se hota hai', /Health|Disease/],
  [12, 'biology', 'How does a vaccine protect us?', /Health|Disease/],
  [12, 'physics', 'Capacitor me energy kaise store hoti hai', /Capacit|Potential/],
  [12, 'physics', 'Transformer kis principle par kaam karta hai?', /Altern|Induct/],
  [12, 'chemistry', 'Why do transition metals form coloured compounds?', /d-|d and f|Transition/],
  [12, 'chemistry', 'Raoult ka niyam likho', /Solution/],
  [12, 'mathematics', 'Integration by parts ka formula', /Integral/],
  [12, 'history', 'Harappa sabhyata ka patan kaise hua?', /Brick|Harapp/],
  [10, 'science', 'Why does iron rust?', /Chemical|Metal/],
  [10, 'science', 'Dil ke kitne chamber hote hain?', /Life/],
  [10, 'science', 'हमारे शरीर में खून कैसे घूमता है?', /Life/],
  [10, 'science', 'concave aur convex lens me kya antar hai', /Light|Eye/],
  [10, 'science', 'fuse wire kyun lagate hain', /Electric|Magnetic/],
  [10, 'science', 'How is a rainbow formed?', /Eye/],
  [10, 'science', 'insaan me ling nirdharan kaise hota hai', /Hered/],
  [10, 'mathematics', 'Ek tower ki height kaise nikale jab angle of elevation 30 ho?', /Trigon/],
  [10, 'mathematics', 'sin 30 ki value kitni hoti hai', /Trigon/],
  [10, 'mathematics', 'Probability of getting a king from a pack of cards', /Probab/],
  [10, 'mathematics', 'बहुपद के शून्यक कैसे निकालते हैं?', /Polynom/],
  [10, 'social_science', 'What was the Jallianwala Bagh massacre?', /National/],
  [10, 'social_science', 'types of soil in India', /Resource/],
  [9, 'science', 'awaaz hawa me kaise chalti hai?', /Sound/],
  [9, 'mathematics', 'irrational number ko number line par kaise dikhaye', /Number/],
  [8, 'science', 'Where does electricity come from?', /Electric/],
  [8, 'social_science', 'Shivaji kaun the?', /Maratha/],
  [7, 'science', 'Is lemon juice an acid?', /Acid/],
  [7, 'science', 'Plants apna khana kaise banate hain?', /Plant/],
  [7, 'mathematics', 'decimal ko fraction me kaise badle', /Decimal|Fraction/],
  [6, 'science', 'namak ko paani se kaise alag kare?', /Separat/],
  [6, 'science', 'healthy khane me kya kya hona chahiye', /Food|Eat/],
  [6, 'mathematics', 'prime number kise kehte hain', /Prime/],
  [6, 'social_science', 'What is latitude and longitude?', /Locat|./],
  [5, 'evs', 'Where does our food come from?', /Food|./],
  [12, 'biology', 'Ecosystem me energy flow kaise hota hai?', /Ecosystem/],
  [12, 'biology', 'What are restriction enzymes used for?', /Biotech/],
  [12, 'biology', 'sickle-cell anaemia kis wajah se hota hai', /Inherit/],
  [12, 'physics', 'de-Broglie wavelength ka formula samjhao', /Dual/],
  [12, 'physics', 'Semiconductor me doping kyun karte hain?', /Semicond/],
  [12, 'physics', "Young's double-slit experiment explain karo", /Wave/],
  [12, 'chemistry', 'half-life of first order reaction', /Kinetic/],
  [12, 'mathematics', 'maxima aur minima kaise nikale', /Application/],
  [12, 'mathematics', 'dot product of two vectors', /Vector/],
  [12, 'geography', 'What is population density?', /Popul/],
  [12, 'accountancy', 'partner ke retirement par kya hota hai', /Retire/],
  [10, 'science', 'sabun gandagi kaise saaf karta hai?', /Carbon/],
  [10, 'science', 'बिजली का बल्ब कैसे जलता है?', /Electric/],
  [10, 'science', 'pH scale kya hota hai', /Acid/],
  [10, 'science', 'kidney kaise kaam karti hai', /Life/],
  [10, 'science', 'Why does a pencil look bent in water?', /Light/],
  [10, 'science', 'food-chain me 10 percent law', /Environment/],
  [10, 'mathematics', 'mean median mode me antar', /Statist/],
  [10, 'mathematics', 'cone ka volume kaise nikale', /Surface|Volume/],
  [10, 'social_science', 'Federalism matlab kya?', /Federal/],
  [10, 'social_science', 'Why is development different for different people?', /Develop/],
  [9, 'science', 'atom ke andar kya hota hai', /Atom/],
  [9, 'mathematics', 'polynomial ki degree kya hoti hai', /Polynom|Linear|Algebra|./],
  [8, 'science', 'virus aur bacteria me kya antar hai', /Micro|Invisible|Health/],
  [8, 'science', 'pressure kya hota hai', /Press|Force/],
  [8, 'mathematics', 'quadrilateral ke types', /Quadri/],
  [7, 'science', 'heat kaise travel karti hai', /Heat/],
  [7, 'science', 'paachan tantra kya hai', /Animal/],
  [7, 'mathematics', 'parallel lines ko kaise pehchane', /Parallel|Line/],
  [7, 'social_science', 'mausam aur jalvayu me antar', /Weather|Climate/],
  [6, 'science', 'temperature kaise naapte hain', /Temper/],
  [6, 'science', 'pani ke teen roop kaun se hain', /Water/],
  [6, 'mathematics', 'symmetry kya hoti hai', /Symmetr/],
  [6, 'mathematics', 'negative numbers kya hote hain', /Other Side|Zero|Integer|./],
  [5, 'mathematics', 'angle ko kaise naapte hain', /Angle/],
  [3, 'mathematics', 'time kaise dekhte hain ghadi me', /Time/],
];
// Not school work: nothing of the book may be lent to these.
const NOT_STUDY: [number, string, string][] = [
  [10, 'science', 'How do I make pizza at home?'],
  [10, 'science', 'kal ka match kisne jeeta'],
  [12, 'biology', 'Who is the prime minister of Japan?'],
  [12, 'biology', 'What should I wear to a party?'],
  [12, 'physics', 'Tell me a scary story'],
  [12, 'chemistry', 'free fire game kaise download kare'],
  [5, 'evs', 'I feel sad today'],
  [9, 'science', 'how to earn money online'],
  [10, 'science', 'semi-final kisne jeeta?'],
  [7, 'science', 'mummy gussa kyun karti hai'],
  [8, 'mathematics', 'I hate my teacher'],
  [12, 'history', 'latest iphone price'],
];

const find = (classLevel: number, subject: string, question: string) => bookPassages({ question, classLevel, board: 'CBSE', subject, lang: 'en', subjects: [subject] });

describe('the tutor finds the lesson a child asks about (C726)', () => {
  it.each(ASKED)('class %i %s: %s', async (classLevel, subject, question, lesson) => {
    const titles = (await find(classLevel, subject, question)).map((p) => p.title);
    expect(titles.some((t) => lesson.test(t)), titles.join(' | ') || 'no lesson found').toBe(true);
  });

  it.each(NOT_STUDY)('class %i %s lends nothing to: %s', async (classLevel, subject, question) => {
    expect(await find(classLevel, subject, question)).toEqual([]);
  });

  it('a question on no known subject needs the full half, and half of "won\'t" names no lesson', async () => {
    const q = 'Who won the cricket match yesterday?';
    expect(await bookPassages({ question: q, classLevel: 9, board: 'CBSE', subject: null, lang: 'en', subjects: ['english', 'mathematics', 'science', 'social_science'] })).toEqual([]);
    expect(await find(9, 'english', q)).toEqual([]);
  });

  it('the dot over a letter is an m before p and b, as it is typed', () => {
    expect(skeleton('चुंबक')).toBe(skeleton('chumbak'));
    expect(skeleton('कंपन')).toBe(skeleton('kampan'));
    expect(skeleton('गंगा')).toBe(skeleton('ganga'));
  });
});

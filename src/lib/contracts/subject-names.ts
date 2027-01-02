// What schools call their subjects, matched to the app's fixed subject ids (C720). One table for the whole platform: the
// Family app's school link, a school's syllabus from the library, its books and its marking. A name matches when it is the
// id's own name, in English or in the Indian languages schools write it in, or one of the spellings below; anything else
// is not guessed. Pure.

import { SUBJECT_IDS, type Subject } from './subjects';

const NAMES: Partial<Record<Subject, readonly string[]>> = {
  mathematics: ['maths', 'math', 'general mathematics', 'applied mathematics', 'गणित', 'অঙ্ক', 'গণিত', 'ગણિત', 'ਗਣਿਤ', 'ଗଣିତ', 'கணிதம்', 'గణితం', 'గణిత శాస్త్రం', 'ಗಣಿತ', 'ഗണിതം', 'ریاضی'],
  science: ['general science', 'science and technology', 'विज्ञान', 'सामान्य विज्ञान', 'विज्ञान और प्रौद्योगिकी', 'विज्ञान आणि तंत्रज्ञान', 'বিজ্ঞান', 'વિજ્ઞાન', 'વિજ્ઞાન અને ટેકનોલોજી', 'ਵਿਗਿਆਨ', 'ବିଜ୍ଞାନ', 'அறிவியல்', 'విజ్ఞాన శాస్త్రం', 'సామాన్య శాస్త్రం', 'ವಿಜ್ಞಾನ', 'ശാസ്ത്രം', 'سائنس'],
  evs: ['evs environmental studies', 'environmental studies', 'environmental science', 'environment studies', 'our environment', 'पर्यावरण', 'पर्यावरण अध्ययन', 'परिसर अभ्यास', 'পরিবেশ', 'আমাদের পরিবেশ', 'પર્યાવરણ', 'சூழ்நிலையியல்', 'పరిసరాల విజ్ఞానం', 'ಪರಿಸರ ಅಧ್ಯಯನ', 'പരിസര പഠനം'],
  social_science: ['sst', 'social', 'social studies', 'social sciences', 'social study', 'सामाजिक विज्ञान', 'सामाजिक अध्ययन', 'सामाजिक शास्त्र', 'সমাজ বিজ্ঞান', 'সমাজ', 'સામાજિક વિજ્ઞાન', 'ਸਮਾਜਿਕ ਵਿਗਿਆਨ', 'ਸਮਾਜਿਕ ਸਿੱਖਿਆ', 'ସାମାଜିକ ବିଜ୍ଞାନ', 'சமூக அறிவியல்', 'సాంఘిక శాస్త్రం', 'సాంఘిక శాస్త్రము', 'ಸಮಾಜ ವಿಜ್ಞಾನ', 'സാമൂഹ്യ ശാസ്ത്രം', 'سماجی علوم'],
  english: ['अंग्रेजी', 'इंग्रजी', 'ইংরেজি', 'ইংৰাজী', 'અંગ્રેજી', 'ਅੰਗਰੇਜ਼ੀ', 'ଇଂରାଜୀ', 'ஆங்கிலம்', 'ఆంగ్లం', 'ఇంగ్లీష్', 'ಇಂಗ್ಲಿಷ್', 'ಆಂಗ್ಲ', 'ഇംഗ്ലീഷ്', 'انگریزی'],
  hindi: ['hindi a', 'hindi course a', 'हिंदी', 'হিন্দি', 'હિન્દી', 'ਹਿੰਦੀ', 'ହିନ୍ଦୀ', 'இந்தி', 'హిందీ', 'ಹಿಂದಿ', 'ഹിന്ദി', 'ہندی'],
  sanskrit: ['संस्कृत', 'সংস্কৃত', 'સંસ્કૃત', 'ਸੰਸਕ੍ਰਿਤ', 'ସଂସ୍କୃତ', 'சமஸ்கிருதம்', 'సంస్కృతం', 'ಸಂಸ್ಕೃತ', 'സംസ്കൃതം'],
  hindi_b: ['hindi course b', 'हिंदी पाठ्यक्रम ब'],
  physics: ['भौतिकी', 'भौतिक विज्ञान', 'भौतिक शास्त्र', 'पदार्थ विज्ञान', 'পদার্থবিদ্যা', 'পদার্থ বিজ্ঞান', 'ભૌતિક વિજ્ઞાન', 'இயற்பியல்', 'భౌతిక శాస్త్రం', 'ಭೌತಶಾಸ್ತ್ರ', 'ഊർജതന്ത്രം', 'ഭൗതികശാസ്ത്രം'],
  chemistry: ['रसायन', 'रसायन विज्ञान', 'रसायन शास्त्र', 'রসায়ন', 'রসায়ন বিজ্ঞান', 'રસાયણ વિજ્ઞાન', 'வேதியியல்', 'రసాయన శాస్త్రం', 'ರಸಾಯನಶಾಸ್ತ್ರ', 'രസതന്ത്രം'],
  biology: ['life science', 'life sciences', 'biological science', 'biological sciences', 'जीव विज्ञान', 'जीव शास्त्र', 'জীবন বিজ্ঞান', 'জীববিদ্যা', 'જીવ વિજ્ઞાન', 'உயிரியல்', 'జీవ శాస్త్రం', 'ಜೀವಶಾಸ್ತ್ರ', 'ജീവശാസ്ത്രം'],
  accountancy: ['accounts', 'accounting', 'book keeping and accountancy', 'bookkeeping and accountancy', 'elements of accounts', 'लेखाशास्त्र', 'लेखा शास्त्र', 'बहीखाता'],
  business_studies: ['business study', 'organisation of commerce and management', 'organization of commerce and management', 'व्यवसाय अध्ययन'],
  economics: ['अर्थशास्त्र', 'অর্থনীতি', 'અર્થશાસ્ત્ર', 'பொருளியல்', 'ಅರ್ಥಶಾಸ್ತ್ರ'],
  history: ['इतिहास', 'ইতিহাস', 'ઇતિહાસ', 'வரலாறு', 'చరిత్ర', 'ಇತಿಹಾಸ', 'ചരിത്രം'],
  geography: ['भूगोल', 'ভূগোল', 'ભૂગોળ', 'புவியியல்', 'భూగోళ శాస్త్రం', 'ಭೂಗೋಳ', 'ഭൂമിശാസ്ത്രം'],
  political_science: ['civics', 'political studies', 'राजनीति विज्ञान', 'राजनीति शास्त्र', 'राज्यशास्त्र', 'नागरिक शास्त्र', 'রাষ্ট্রবিজ্ঞান'],
  computer_science: ['computer', 'computers', 'computer education', 'computer studies', 'कंप्यूटर', 'कंप्यूटर विज्ञान', 'संगणक'],
  informatics_practices: ['ip', 'सूचना विज्ञान अभ्यास', 'information practices'],
  information_technology: ['it', 'सूचना प्रौद्योगिकी', 'ict', 'information and communication technology', 'information technology and computer science'],
  artificial_intelligence: ['ai', 'आर्टिफिशियल इंटेलिजेंस', 'कृत्रिम बुद्धिमत्ता'],
  computer_applications: ['computer application', 'कंप्यूटर अनुप्रयोग'],
  psychology: ['मनोविज्ञान', 'मानसशास्त्र'],
  sociology: ['समाजशास्त्र'],
  biotechnology: ['biotech', 'bio technology', 'जैव प्रौद्योगिकी'],
  home_science: ['गृह विज्ञान', 'गृहविज्ञान'],
  fine_arts: ['fine art', 'painting', 'art', 'drawing', 'art education', 'चित्रकला', 'कला', 'ललित कला'],
  physical_education: ['pe', 'pt', 'health and physical education', 'physical and health education', 'शारीरिक शिक्षा', 'शारीरिक शिक्षण'],
  assamese: ['asamiya', 'অসমীয়া', 'असमिया'],
  bengali: ['bangla', 'বাংলা', 'बांग्ला', 'बंगाली', 'बंगला'],
  gujarati: ['ગુજરાતી', 'गुजराती'],
  kannada: ['ಕನ್ನಡ', 'कन्नड़'],
  malayalam: ['മലയാളം', 'मलयालम'],
  marathi: ['मराठी'],
  odia: ['oriya', 'ଓଡ଼ିଆ', 'ओड़िया', 'उड़िया'],
  punjabi: ['panjabi', 'ਪੰਜਾਬੀ', 'पंजाबी'],
  tamil: ['தமிழ்', 'तमिल'],
  telugu: ['తెలుగు', 'तेलुगु', 'तेलुगू'],
  urdu: ['اردو', 'उर्दू'],
  bodo: ['बोडो', 'बड़ो'],
  dogri: ['डोगरी'],
  garo: ['गारो'],
  kashmiri: ['कश्मीरी', 'کٲشُر'],
  khasi: ['खासी'],
  konkani: ['कोंकणी'],
  maithili: ['मैथिली'],
  manipuri: ['meitei', 'meiteilon', 'মৈতৈলোন্', 'मणिपुरी'],
  mizo: ['मिजो'],
  nepali: ['नेपाली'],
  santali: ['santhali', 'ᱥᱟᱱᱛᱟᱲᱤ', 'संताली'],
  sindhi: ['सिंधी', 'سنڌي'],
  arabic: ['अरबी', 'العربية', 'عربی'],
  persian: ['farsi', 'फारसी', 'فارسی'],
  french: ['français', 'फ्रेंच'],
  german: ['deutsch', 'जर्मन'],
  physical_science: ['physical sciences', 'भौतिक और रसायन विज्ञान', 'physics and chemistry', 'ভৌত বিজ্ঞান', 'భౌతిక రసాయన శాస్త్రం'],
  agriculture: ['agricultural science', 'agriculture science', 'कृषि', 'कृषि विज्ञान'],
  commerce: ['वाणिज्य', 'வணிகவியல்', 'বাণিজ্য'],
  statistics: ['सांख्यिकी'],
  philosophy: ['दर्शनशास्त्र', 'तत्त्वज्ञान'],
  music: ['संगीत'],
  general_knowledge: ['gk', 'general awareness', 'सामान्य ज्ञान'],
  moral_science: ['moral education', 'moral values', 'value education', 'नैतिक शिक्षा', 'मूल्यवर्धन'],
};

// A school that divides a subject into its own parts ("Algebra" and "Geometry", "English Grammar"): the child reads every
// part under the one subject. Only the Family app uses these; a part is never filled from the library's whole subject.
const PARTS: Partial<Record<Subject, readonly string[]>> = {
  mathematics: ['algebra', 'geometry', 'arithmetic', 'mathematics and statistics', 'बीजगणित', 'रेखागणित', 'भूमिती', 'अंकगणित'],
  english: ['english grammar', 'english literature', 'english reader', 'english communicative', 'functional english'],
  hindi: ['hindi grammar', 'hindi vyakaran', 'hindi literature', 'हिंदी व्याकरण', 'हिंदी साहित्य'],
  sanskrit: ['sanskrit grammar', 'संस्कृत व्याकरण'],
  history: ['history and civics', 'history and political science', 'इतिहास और नागरिक शास्त्र', 'इतिहास आणि राज्यशास्त्र', 'इतिहास व राज्यशास्त्र'],
};

export const NAMES_FOR_TEST = { names: NAMES, parts: PARTS };

// Words that say which paper or level a subject is, never which subject.
const LEVEL = new Set(['paper', 'part', 'i', 'ii', 'iii', '1', '2', '3', 'core', 'elective', 'standard', 'basic', 'language', 'lang', 'subject', 'theory', 'first', 'second', 'third', '1st', '2nd', '3rd', 'compulsory', 'optional']);

// One spelling of each word: a dot below (ड़), the two nasal signs and a half nasal before a letter are the same sound.
const words = (name: string): string[] =>
  name
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[\u093c\u09bc\u0a3c\u0abc\u0b3c]/gu, '')
    .replace(/\u0901/gu, '\u0902')
    .replace(/[ङञणनम]\u094d(?=[क-ह])/gu, '\u0902')
    .replace(/&/g, ' and ')
    .match(/[\p{L}\p{M}\p{N}]+/gu) ?? [];
const key = (w: readonly string[]) => w.join('');

const BY_NAME = new Map<string, Subject>();
const BY_PART = new Map<string, Subject>();
for (const id of SUBJECT_IDS) {
  BY_NAME.set(key(words(id.replace(/_/g, ' '))), id);
  for (const n of NAMES[id] ?? []) BY_NAME.set(key(words(n)), id);
  for (const n of PARTS[id] ?? []) BY_PART.set(key(words(n)), id);
}

// The subject a school's own name says, whole: what the library and a school book may be matched on. null: not known.
export const subjectNamed = (name: string): Subject | null => BY_NAME.get(key(words(name))) ?? null;

// The subject a child studies it under: as above, or one of its parts, or a paper or level of it ("English II").
export function subjectUnder(name: string): Subject | null {
  const all = words(name);
  for (let n = all.length; n > 0; n--) {
    const k = key(all.slice(0, n));
    const found = BY_NAME.get(k) ?? BY_PART.get(k);
    if (found) return found;
    if (!LEVEL.has(all[n - 1])) return null;
  }
  return null;
}

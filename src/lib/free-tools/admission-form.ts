// What a printed admission form can ask, and why. A school ticks only what it will use. An Aadhaar number is not here,
// and is never offered: the form itself says not to write one.

export type FormGroup = 'child' | 'parents' | 'home' | 'before' | 'care';
export interface FormField {
  id: string;
  group: FormGroup;
  en: string;
  hi: string;
  w: number; // twelfths of the width
  tall?: boolean; // two lines to write on
  kind?: 'date' | 'tick';
  options?: [string, string][];
  always?: boolean; // a school cannot admit a child without it
  on?: boolean; // ticked when the tool opens
  why: string;
}

export const GROUPS: Record<FormGroup, [string, string]> = {
  child: ['The child', 'विद्यार्थी'],
  parents: ['Parents or guardian', 'माता-पिता या अभिभावक'],
  home: ['Home', 'घर का पता'],
  before: ['Last school', 'पिछला विद्यालय'],
  care: ['So that we can look after your child', 'बच्चे की देखभाल के लिए'],
};

export const FORM_FIELDS: FormField[] = [
  { id: 'name', group: 'child', en: 'Full name, as on the birth certificate', hi: 'पूरा नाम, जन्म प्रमाण पत्र के अनुसार', w: 12, always: true, why: 'The register and every later certificate copy it.' },
  { id: 'dob', group: 'child', en: 'Date of birth', hi: 'जन्म तिथि', w: 6, kind: 'date', always: true, why: 'Decides the class, and goes in the admission register.' },
  { id: 'gender', group: 'child', en: 'Gender', hi: 'लिंग', w: 6, kind: 'tick', options: [['Girl', 'बालिका'], ['Boy', 'बालक'], ['Other', 'अन्य']], always: true, why: 'UDISE+ asks for it.' },
  { id: 'class', group: 'child', en: 'Class applied for', hi: 'किस कक्षा में प्रवेश', w: 4, always: true, why: 'You need it to keep a seat.' },
  { id: 'tongue', group: 'child', en: 'Mother tongue', hi: 'मातृभाषा', w: 4, on: true, why: 'UDISE+ asks for it, and the teacher is glad to know.' },
  { id: 'blood', group: 'child', en: 'Blood group', hi: 'रक्त समूह', w: 4, on: true, why: 'For an emergency and the identity card.' },
  { id: 'nationality', group: 'child', en: 'Nationality', hi: 'राष्ट्रीयता', w: 4, why: 'A transfer certificate has a line for it.' },
  { id: 'religion', group: 'child', en: 'Religion, if you wish to say', hi: 'धर्म, यदि बताना चाहें', w: 4, why: 'Only if your state’s return asks for minority students.' },
  { id: 'category', group: 'child', en: 'Category, if you wish to claim a benefit', hi: 'वर्ग, यदि लाभ लेना हो', w: 12, kind: 'tick', options: [['General', 'सामान्य'], ['OBC', 'ओबीसी'], ['SC', 'एससी'], ['ST', 'एसटी'], ['EWS', 'ईडब्ल्यूएस']], on: true, why: 'UDISE+ and scholarships use it. Leave the choice to the family.' },
  { id: 'father', group: 'parents', en: 'Father’s name', hi: 'पिता का नाम', w: 6, always: true, why: 'Goes in the register and on certificates.' },
  { id: 'fatherPhone', group: 'parents', en: 'Father’s mobile', hi: 'पिता का मोबाइल', w: 6, always: true, why: 'One number the school can always reach.' },
  { id: 'mother', group: 'parents', en: 'Mother’s name', hi: 'माता का नाम', w: 6, always: true, why: 'Goes in the register and on certificates.' },
  { id: 'motherPhone', group: 'parents', en: 'Mother’s mobile', hi: 'माता का मोबाइल', w: 6, on: true, why: 'A second number, for when the first does not answer.' },
  { id: 'guardian', group: 'parents', en: 'Guardian, if the child lives with someone else', hi: 'अभिभावक, यदि बच्चा किसी और के साथ रहता है', w: 12, on: true, why: 'Tells you who may sign and collect the child.' },
  { id: 'work', group: 'parents', en: 'Parents’ occupation', hi: 'माता-पिता का व्यवसाय', w: 6, why: 'Most schools never use it. Ask only if you do.' },
  { id: 'email', group: 'parents', en: 'Email', hi: 'ईमेल', w: 6, why: 'Ask only if you send anything by email.' },
  { id: 'address', group: 'home', en: 'House, street and area', hi: 'मकान, गली और मोहल्ला', w: 12, tall: true, always: true, why: 'For the register, letters and the bus route.' },
  { id: 'area', group: 'home', en: 'Village, town or city', hi: 'गाँव, कस्बा या शहर', w: 7, on: true, why: 'Helps plan the bus route.' },
  { id: 'pin', group: 'home', en: 'PIN code', hi: 'पिन कोड', w: 5, on: true, why: 'Completes the address.' },
  { id: 'lastSchool', group: 'before', en: 'Name of the last school', hi: 'पिछले विद्यालय का नाम', w: 8, on: true, why: 'Needed from Class 2 up, for the transfer certificate.' },
  { id: 'lastClass', group: 'before', en: 'Class passed', hi: 'उत्तीर्ण कक्षा', w: 4, on: true, why: 'Decides the class with the transfer certificate.' },
  { id: 'pen', group: 'before', en: 'PEN, the UDISE+ student number on the last report card or TC', hi: 'पेन, यूडाइस+ विद्यार्थी संख्या', w: 12, on: true, why: 'Moves the child’s UDISE+ record to you instead of making a second one.' },
  { id: 'health', group: 'care', en: 'Illness, allergy, medicine or extra help the teacher should know about', hi: 'बीमारी, एलर्जी, दवा या विशेष सहायता, जो शिक्षक को पता होनी चाहिए', w: 12, on: true, why: 'The class teacher needs it on the first day.' },
  { id: 'emergency', group: 'care', en: 'Another person to call in an emergency', hi: 'आपात स्थिति में और किसे फ़ोन करें', w: 7, on: true, why: 'When neither parent can be reached.' },
  { id: 'emergencyPhone', group: 'care', en: 'Mobile', hi: 'मोबाइल', w: 5, on: true, why: 'Goes with the name beside it.' },
  { id: 'sibling', group: 'care', en: 'Brother or sister in this school, with class', hi: 'इसी विद्यालय में भाई या बहन, कक्षा सहित', w: 12, why: 'Needed if you give a sibling discount.' },
  { id: 'bus', group: 'care', en: 'School bus needed', hi: 'स्कूल बस चाहिए', w: 12, kind: 'tick', options: [['Yes', 'हाँ'], ['No', 'नहीं']], why: 'Ask only if you run a bus.' },
];

export const FORM_PAPERS: { id: string; en: string; hi: string; on?: boolean }[] = [
  { id: 'birth', en: 'Birth certificate, or another proof of age', hi: 'जन्म प्रमाण पत्र या आयु का अन्य प्रमाण', on: true },
  { id: 'photos', en: 'Passport size photos of the child', hi: 'बच्चे के पासपोर्ट साइज़ फ़ोटो', on: true },
  { id: 'tc', en: 'Transfer certificate from the last school', hi: 'पिछले विद्यालय का स्थानांतरण प्रमाण पत्र', on: true },
  { id: 'card', en: 'Last report card', hi: 'पिछला प्रगति पत्र', on: true },
  { id: 'home', en: 'Proof of address', hi: 'पते का प्रमाण' },
  { id: 'caste', en: 'Category certificate, only if a benefit is claimed', hi: 'जाति प्रमाण पत्र, केवल लाभ लेने पर' },
];

export const startFields = (): Set<string> => new Set(FORM_FIELDS.filter((f) => f.always || f.on).map((f) => f.id));
export const startPapers = (): Set<string> => new Set(FORM_PAPERS.filter((f) => f.on).map((f) => f.id));
export const chosenFields = (ids: ReadonlySet<string>): FormField[] => FORM_FIELDS.filter((f) => f.always || ids.has(f.id));

// Fields side by side on one line while there is room, in their own order.
export function formLines(fields: FormField[]): FormField[][] {
  const out: FormField[][] = [];
  let left = 0;
  let group = '';
  for (const f of fields) {
    if (f.w > left || f.group !== group) {
      out.push([]);
      left = 12;
      group = f.group;
    }
    out[out.length - 1].push(f);
    left -= f.w;
  }
  return out;
}

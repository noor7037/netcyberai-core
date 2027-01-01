import { MONTH_NAMES, formatDate, parseIsoDate } from '@/lib/certificates/words';
import { toIsoDate } from '@/lib/certificates/bulk';
import { amountOf } from './fee-structure';
import { toCsv } from './report';
import { classOf, spellMonth, type StudentList } from './list/columns';
import { waNumber, whatsappDraftLink } from './whatsapp-draft';

// A fee reminder a parent is glad to get: who, how much, by when, and a way to ask for time. Never a threat, a late fee,
// a warning about the child, or a word about other families. One message for one family; nothing is sent from here.

export type ReminderLang = 'hi' | 'en' | 'both';
export type Moment = 'before' | 'today' | 'after';
export interface Reminder {
  student: string;
  className: string;
  amount: string;
  due: string; // yyyy-mm-dd, or ''
  about: string; // "January", "Term 2"; blank is plainly "school fee"
  phone: string;
}
export interface ReminderSchool {
  name: string;
  upi: string;
  phone: string;
}

export const momentOf = (due: string, today: string): Moment => (!parseIsoDate(due) || due > today ? 'before' : due === today ? 'today' : 'after');

const inr = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 });
export const rupeesOf = (s: string): string => {
  const n = amountOf(s);
  return n > 0 ? `₹${inr.format(n)}` : '';
};

// A month a clerk types in English is a Hindi word in the Hindi message.
const MONTHS_HI = ['जनवरी', 'फ़रवरी', 'मार्च', 'अप्रैल', 'मई', 'जून', 'जुलाई', 'अगस्त', 'सितंबर', 'अक्टूबर', 'नवंबर', 'दिसंबर'];
const monthsHi = (s: string) => MONTH_NAMES.reduce((t, m, i) => t.replace(new RegExp(`\\b${m}\\b`, 'gi'), MONTHS_HI[i]), s);

function english(r: Reminder, s: ReminderSchool, when: Moment): string {
  const cls = r.className.trim();
  const who = `${r.student.trim() || 'your child'}${cls ? ` (${/^\d|^[IVX]+\b/.test(cls) ? `Class ${cls}` : cls})` : ''}`;
  const what = `${r.about.trim().replace(/\s*fees?$/i, '') || 'school'} fee${rupeesOf(r.amount) ? ` of ${rupeesOf(r.amount)}` : ''}`;
  const date = parseIsoDate(r.due) ? formatDate(r.due) : '';
  const line = {
    before: `This is a gentle reminder that the ${what} for ${who} is due${date ? ` on ${date}` : ' soon'}.`,
    today: `This is a gentle reminder that the ${what} for ${who} is due today${date ? `, ${date}` : ''}.`,
    after: `The ${what} for ${who} was due${date ? ` on ${date}` : ''} and has not reached us yet. It may simply have been missed.`,
  }[when];
  return [
    'Namaste,',
    line,
    s.upi.trim() ? `You can pay by UPI to ${s.upi.trim()}.` : '',
    'If you have already paid, thank you, and please ignore this message.',
    `If you need a little more time, please tell us${s.phone.trim() ? ` on ${s.phone.trim()}` : ''}. We will be glad to help.`,
    '',
    `Warm regards,\n${s.name.trim() || 'The school office'}`,
  ].filter((x, i) => x || i === 5).join('\n');
}

function hindi(r: Reminder, s: ReminderSchool, when: Moment): string {
  const cls = r.className.trim();
  const who = `${r.student.trim() || 'आपके बच्चे'}${cls ? ` (${/^\d|^[IVX]+\b/.test(cls) ? `कक्षा ${cls}` : cls})` : ''}`;
  const what = `${monthsHi(r.about.trim().replace(/\s*fees?$/i, '')) || 'स्कूल'} की फीस${rupeesOf(r.amount) ? ` ${rupeesOf(r.amount)}` : ''}`;
  const date = parseIsoDate(r.due) ? formatDate(r.due) : '';
  const line = {
    before: `याद दिलाने के लिए: ${who} की ${what} जमा करने की तारीख ${date ? `${date} है` : 'पास आ रही है'}।`,
    today: `याद दिलाने के लिए: ${who} की ${what} जमा करने की तारीख आज${date ? `, ${date},` : ''} है।`,
    after: `${who} की ${what} हमें अभी नहीं मिली है।${date ? ` जमा करने की तारीख ${date} थी।` : ''} हो सकता है कि काम की व्यस्तता में ध्यान न रहा हो।`,
  }[when];
  return [
    'नमस्ते,',
    line,
    s.upi.trim() ? `आप UPI से ${s.upi.trim()} पर भुगतान कर सकते हैं।` : '',
    'अगर आपने फीस जमा कर दी है, तो धन्यवाद। कृपया इस संदेश पर ध्यान न दें।',
    `अगर आपको थोड़ा और समय चाहिए, तो हमें ${s.phone.trim() ? `${s.phone.trim()} पर ` : ''}बताइए। हमें मदद करके खुशी होगी।`,
    '',
    `सादर,\n${s.name.trim() || 'स्कूल कार्यालय'}`,
  ].filter((x, i) => x || i === 5).join('\n');
}

export function reminderText(r: Reminder, s: ReminderSchool & { nameHi?: string }, lang: ReminderLang, when: Moment): string {
  const hi = () => hindi(r, { ...s, name: s.nameHi?.trim() || s.name }, when);
  const en = () => english(r, s, when);
  return lang === 'hi' ? hi() : lang === 'en' ? en() : `${hi()}\n\n${en()}`;
}

// Opens WhatsApp on the school's own phone with the words ready; a person presses send.
export const reminderHref = (phone: string, text: string) => whatsappDraftLink(phone, text) ?? `https://wa.me/?text=${encodeURIComponent(text)}`;

export interface ReminderRow {
  r: Reminder;
  problem: string;
}
// A pasted list as one reminder for each family that owes something. What the list does not say comes from the boxes.
export function remindersFrom(list: StudentList, form: Pick<Reminder, 'due' | 'about'>): ReminderRow[] {
  return list.rows
    .map(({ v }) => {
      const due = v.dueDate ? toIsoDate(spellMonth(v.dueDate)) : form.due;
      const r: Reminder = { student: v.name ?? '', className: classOf(v), amount: v.amount ?? '', due: due ?? '', about: form.about, phone: v.phone ?? '' };
      const problem = !r.student ? 'No name' : !rupeesOf(r.amount) ? 'No amount' : due === null ? 'Due date not read' : !waNumber(r.phone) ? 'No mobile number' : '';
      return { r, problem };
    })
    .filter(({ r }) => r.student || r.amount)
    .filter(({ r }) => amountOf(r.amount) !== 0);
}

export const remindersCsv = (rows: readonly Reminder[], textOf: (r: Reminder) => string) =>
  toCsv([['Student', 'Class', 'Amount', 'Mobile', 'Message'], ...rows.map((r) => [r.student, r.className, r.amount, r.phone, textOf(r)])]);

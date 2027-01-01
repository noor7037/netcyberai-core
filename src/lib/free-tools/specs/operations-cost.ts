import { Checker, bi, n, rn, rows, type Bi, type ToolSpec } from '../engine';
import { money, num, pct, type ReportSection } from '../report';
import { EMPTY_REPORT, ESTIMATE, picker } from './common';

const COSTS: { id: string; label: Bi }[] = [
  { id: 'payroll', label: bi('Salary bill a month, all staff', 'Mahine ka salary bill, sabhi staff') },
  { id: 'rent', label: bi('Rent or loan instalment', 'Kiraya ya loan kisht') },
  { id: 'utilities', label: bi('Electricity, water and internet', 'Bijli, paani aur internet') },
  { id: 'materials', label: bi('Teaching materials and stationery', 'Padhai ka saamaan aur stationery') },
  { id: 'maintenance', label: bi('Maintenance and cleaning', 'Maintenance aur safai') },
  { id: 'communication', label: bi('Parent communication (SMS, WhatsApp, printing)', 'Parent communication (SMS, WhatsApp, printing)') },
  { id: 'software', label: bi('Software and subscriptions', 'Software aur subscriptions') },
  { id: 'transport', label: bi('Transport', 'Transport') },
  { id: 'other', label: bi('Other', 'Anya') },
];

const F = {
  students: bi('Students enrolled', 'Enrolled students'),
  fee: bi('Average annual fee per student', 'Har student ki ausat saalana fees'),
  collection: bi('Share of billed fee actually collected', 'Billed fees ka kitna hissa sach mein aata hai'),
  margin: bi('Surplus you want to keep', 'Kitna surplus chahiye'),
  staff: bi('Staff, if you want the salary bill worked out', 'Staff, agar salary bill nikalwana ho'),
  months: bi('Salary months in a year', 'Saal mein salary ke mahine'),
  raise: bi('Salary increase to test', 'Test karne ke liye salary badhotri'),
};

// The salary bill from the staff list: pay, and what the school adds on top of it as its own contribution.
export function staffCost(list: { people: number; pay: number; extra: number }[]) {
  const lines = list.map((s) => ({ ...s, each: s.pay * (1 + s.extra / 100), total: s.people * s.pay * (1 + s.extra / 100) }));
  return { lines, total: lines.reduce((a, l) => a + l.total, 0), people: lines.reduce((a, l) => a + l.people, 0) };
}

export const operationsCostSpec: ToolSpec = {
  slug: 'school-operations-cost-calculator',
  rulesUpdated: '1 January 2027',
  groups: [
    {
      title: bi('Monthly costs', 'Mahine ke kharche'),
      fields: COSTS.map((c) => ({ kind: 'number' as const, id: c.id, label: c.label, suffix: 'money' as const, min: 0 })),
    },
    {
      title: bi('Students and fees', 'Students aur fees'),
      fields: [
        { kind: 'number', id: 'students', label: F.students, suffix: 'students', min: 1 },
        { kind: 'number', id: 'fee', label: F.fee, suffix: 'money', min: 0 },
        { kind: 'number', id: 'collection', label: F.collection, suffix: 'percent', min: 1, max: 100 },
        { kind: 'number', id: 'margin', label: F.margin, suffix: 'percent', min: 0, max: 100, help: bi('For building, repairs and emergencies.', 'Building, marammat aur emergency ke liye.') },
      ],
    },
    {
      title: bi('Salaries', 'Salary'),
      fields: [
        {
          kind: 'rows',
          id: 'staff',
          label: F.staff,
          help: bi('One line for each kind of staff. Fill this and the salary bill above is worked out for you.', 'Har tarah ke staff ki ek line. Ye bharne par upar ka salary bill apne aap nikal aata hai.'),
          addLabel: bi('Add staff', 'Staff jodein'),
          maxRows: 25,
          columns: [
            { id: 'role', label: bi('Role', 'Role'), kind: 'text' },
            { id: 'teaching', label: bi('Teaches? (Y or N)', 'Padhate hain? (Y ya N)'), kind: 'text' },
            { id: 'people', label: bi('People', 'Log'), kind: 'number', min: 0 },
            { id: 'pay', label: bi('Pay a month, each', 'Mahine ka vetan, har ek'), kind: 'number', min: 0, suffix: 'money' },
            { id: 'extra', label: bi('School’s own share for PF and ESI', 'PF aur ESI mein school ka hissa'), kind: 'number', min: 0, suffix: 'percent' },
          ],
        },
        { kind: 'number', id: 'months', label: F.months, suffix: 'months', min: 1, max: 14, help: bi('13 if the school pays a bonus month.', '13, agar school ek mahine ka bonus deta hai.') },
        { kind: 'number', id: 'raise', label: F.raise, suffix: 'percent', min: 0, max: 100 },
      ],
    },
  ],
  defaults: { ...Object.fromEntries(COSTS.map((c) => [c.id, '0'])), students: '', fee: '', collection: '100', margin: '0', staff: [], months: '12', raise: '0' },

  compute(v, lang) {
    const p = picker(lang);
    const c = new Checker(lang);
    const staff = rows(v, 'staff')
      .map((r, i) => ({ role: (r.role ?? '').trim() || p(`Staff ${i + 1}`, `Staff ${i + 1}`), teaching: /^(y|yes|haan|h)/i.test((r.teaching ?? '').trim()), people: rn(r, 'people'), pay: rn(r, 'pay'), extra: Number.isFinite(rn(r, 'extra')) ? rn(r, 'extra') : 0 }))
      .filter((s) => Number.isFinite(s.people) || Number.isFinite(s.pay));
    staff.forEach((s, i) => {
      if (!Number.isInteger(s.people) || s.people < 0) c.add(`Staff line ${i + 1}: enter the number of people.`, `Staff line ${i + 1}: logon ki sankhya bhariye.`);
      if (!Number.isFinite(s.pay) || s.pay < 0) c.add(`Staff line ${i + 1}: enter the pay a month.`, `Staff line ${i + 1}: mahine ka vetan bhariye.`);
      if (s.extra < 0 || s.extra > 100) c.add(`Staff line ${i + 1}: the school’s share must be 0 to 100.`, `Staff line ${i + 1}: school ka hissa 0 se 100 ho.`);
    });
    const months = c.opt(n(v, 'months'), 12, F.months, { min: 1, max: 14 });
    const raise = c.opt(n(v, 'raise'), 0, F.raise, { min: 0, max: 100 });
    const pay = staffCost(c.errors.length ? [] : staff);
    const monthly = COSTS.map((k) => ({ ...k, amount: k.id === 'payroll' && pay.total > 0 ? pay.total : c.opt(n(v, k.id), 0, k.label, { min: 0 }), months: k.id === 'payroll' ? months : 12 }));
    const students = c.num(n(v, 'students'), F.students, { min: 1, int: true });
    const fee = c.num(n(v, 'fee'), F.fee, { min: 0 });
    const collection = c.opt(n(v, 'collection'), 100, F.collection, { min: 1, max: 100 });
    const margin = c.opt(n(v, 'margin'), 0, F.margin, { min: 0, max: 100 });
    const totalMonthly = monthly.reduce((a, m) => a + m.amount, 0);
    if (totalMonthly <= 0) c.add('Enter at least one monthly cost.', 'Kam se kam ek mahine ka kharcha bhariye.');
    if (c.errors.length) return { errors: c.errors, report: EMPTY_REPORT };

    const annual = monthly.reduce((a, m) => a + m.amount * m.months, 0);
    const salaries = monthly[0].amount * months;
    const teachers = staff.filter((s) => s.teaching).reduce((a, s) => a + s.people, 0);
    const perStudent = annual / students;
    const breakEven = annual / (students * (collection / 100));
    const withMargin = breakEven * (1 + margin / 100);
    const revenue = students * fee * (collection / 100);
    const surplus = revenue - annual;
    const payrollShare = (salaries / annual) * 100;

    const sections: ReportSection[] = [
      {
        kind: 'stats',
        items: [
          { label: p('Monthly running cost', 'Mahine ka kharcha'), value: money(totalMonthly) },
          { label: p('Annual budget', 'Saal ka budget'), value: money(annual) },
          { label: p('Cost per student per year', 'Har student par saal ka kharcha'), value: money(perStudent), note: p(`${money(perStudent / 12)} a month`, `${money(perStudent / 12)} mahina`) },
          { label: p('Break-even annual fee', 'Break-even saalana fees'), value: money(breakEven), tone: fee >= breakEven ? 'good' : 'bad', note: p(`at ${pct(collection, 0)} collection`, `${pct(collection, 0)} collection par`) },
          { label: p('Fee needed with your surplus', 'Surplus ke saath zaroori fees'), value: money(withMargin), note: p(`${pct(margin, 0)} surplus`, `${pct(margin, 0)} surplus`) },
          { label: surplus >= 0 ? p('Expected surplus this year', 'Is saal ka anumanit surplus') : p('Expected deficit this year', 'Is saal ka anumanit ghaata'), value: money(Math.abs(surplus)), tone: surplus >= 0 ? 'good' : 'bad' },
        ],
      },
      {
        kind: 'table',
        heading: p('Annual budget by category', 'Category ke hisaab se saal ka budget'),
        columns: [p('Category', 'Category'), p('Monthly', 'Mahina'), p('Annual', 'Saal'), p('Per student a year', 'Har student saal'), p('Share', 'Hissa')],
        rows: monthly.filter((m) => m.amount > 0).map((m) => [m.label[lang], money(m.amount), money(m.amount * m.months), money((m.amount * m.months) / students), pct(((m.amount * m.months) / annual) * 100)]),
        numeric: [false, true, true, true, true],
      },
    ];
    if (pay.total > 0)
      sections.push({
        kind: 'table',
        heading: p('Salary bill by role', 'Role ke hisaab se salary bill'),
        columns: [p('Role', 'Role'), p('People', 'Log'), p('Cost each a month', 'Har ek ka mahine ka kharcha'), p('Total a month', 'Kul mahina'), p('Share', 'Hissa')],
        rows: [
          ...pay.lines.map((l, i) => [staff[i].role, num(l.people), money(l.each), money(l.total), pct((l.total / pay.total) * 100)]),
          [p('All staff', 'Sabhi staff'), num(pay.people), '', money(pay.total), pct(100)],
        ],
        numeric: [false, true, true, true, true],
      });
    if (raise > 0 && salaries > 0) {
      const more = (salaries * raise) / 100;
      const fees = (annual + more) / (students * (collection / 100));
      sections.push({
        kind: 'table',
        heading: p(`If salaries go up by ${pct(raise)}`, `Agar salary ${pct(raise)} badhe`),
        columns: ['', p('Now', 'Abhi'), p('After', 'Baad mein'), p('Change', 'Badlaav')],
        rows: [
          [p('Salaries a year', 'Saal ki salary'), money(salaries), money(salaries + more), money(more)],
          [p('Cost per student a year', 'Har student saal'), money(perStudent), money((annual + more) / students), money(more / students)],
          [p('Break-even annual fee', 'Break-even saalana fees'), money(breakEven), money(fees), money(fees - breakEven)],
        ],
        numeric: [false, true, true, true],
      });
    }
    const notes: string[] = [];
    if (surplus < 0) notes.push(p(`At today’s average fee the school runs ${money(-surplus)} short this year. Improving collection is usually faster than raising fees.`, `Aaj ki ausat fees par school is saal ${money(-surplus)} kam padega. Fees badhane se pehle collection sudhaarna aksar tez hota hai.`));
    if (collection < 100) notes.push(p(`Collecting every billed rupee would lower the break-even fee to ${money(annual / students)}.`, `Har billed rupaya aane par break-even fees ${money(annual / students)} ho jayegi.`));
    if (teachers > 0) notes.push(p(`The school has ${num(students / teachers, 1)} students to a teacher.`, `Har teacher par ${num(students / teachers, 1)} students hain.`));
    notes.push(p(`Salaries are ${pct(payrollShare)} of the running cost.`, `Salary kul kharche ka ${pct(payrollShare)} hai.`));
    sections.push({ kind: 'notes', heading: p('What this means', 'Iska matlab'), items: notes, tone: surplus < 0 ? 'warn' : undefined });

    return {
      errors: [],
      report: {
        title: p('School Operations Cost and Break-even', 'School Operations Kharcha aur Break-even'),
        subtitle: p(`${students} students · average fee ${money(fee)}`, `${students} students · ausat fees ${money(fee)}`),
        sections,
        assumptions: [
          p(`Monthly costs repeat for 12 months${months !== 12 ? `, salaries for ${num(months, 1)}` : ''}.`, `Mahine ke kharche 12 mahine dohraye gaye${months !== 12 ? `, salary ${num(months, 1)} mahine` : ''}.`),
          ...(pay.total > 0 ? [p('The school’s own share is the rate you entered. PF, ESI and professional tax depend on limits that change; ask your accountant.', 'School ka hissa aapke bhare rate se hai. PF, ESI aur professional tax ki seema badalti rehti hai; accountant se poochhein.')] : []),
          p('Fee income is the only income; grants and donations are not included.', 'Fees hi aamdani hai; grant aur daan shaamil nahi.'),
          p('One-time capital spending (new buildings, buses) is not included.', 'Ek baar ka capital kharcha (naya building, bus) shaamil nahi.'),
        ],
        disclaimer: ESTIMATE(p),
      },
    };
  },
};

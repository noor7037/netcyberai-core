'use client';

import { useEffect, useMemo, useState } from 'react';
import { CERT_SCHOOL_EXAMPLE } from '@/demo-fixture/certificate-examples';
import { admissionFormSheet, enquirySheet, type FormDoc } from '@/lib/certificates/sheet/forms';
import { academicYear } from '@/lib/certificates/sheet/data';
import type { SheetLang } from '@/lib/certificates/sheet';
import { profileLogo, schoolValues } from '@/lib/certificates/studio-settings';
import { FORM_FIELDS, FORM_PAPERS, GROUPS, startFields, startPapers, type FormGroup } from '@/lib/free-tools/admission-form';
import { hasProfile } from '@/lib/free-tools/school-profile';
import { indiaDate } from '@/lib/time/india';
import { Choices, FieldInput } from './CertificateFields';
import { ColourPicker } from './SchoolProfilePanel';
import { SheetTool } from './SheetTool';
import { MoreDetails, panelCls } from './ToolFrame';
import { useSchoolProfile } from './useSchoolProfile';

const check = 'flex min-h-[44px] items-start gap-3 py-2 text-sm text-slate';
// Admissions open for the session after this one.
const nextSession = (today: string) => academicYear(`${Number(today.slice(0, 4)) + 1}${today.slice(4)}`);

// A blank admission form or enquiry slip on the school's letterhead. Nobody types a child's details here: the form is
// printed and filled in by hand.
export function AdmissionFormTool() {
  const { profile, save } = useSchoolProfile();
  const [kind, setKind] = useState('form');
  const [lang, setLang] = useState<SheetLang>('both');
  const [session, setSession] = useState('2027-28');
  const [fields, setFields] = useState(startFields);
  const [papers, setPapers] = useState(startPapers);
  useEffect(() => setSession(nextSession(indiaDate())), []);
  const example = !hasProfile(profile);

  const pages = useMemo(() => {
    const d: FormDoc = { values: example ? CERT_SCHOOL_EXAMPLE : schoolValues(profile), images: { logo: profileLogo(profile) }, sheet: { layout: '', lang, accent: profile.colour, example }, session: session.trim(), fields, papers };
    return kind === 'form' ? admissionFormSheet(d) : enquirySheet(d);
  }, [example, profile, lang, session, fields, papers, kind]);

  const flip = (set: ReadonlySet<string>, id: string) => {
    const next = new Set(set);
    if (!next.delete(id)) next.add(id);
    return next;
  };

  return (
    <SheetTool pages={pages} title={kind === 'form' ? 'Admission form' : 'Admission enquiry form'} example={example} exampleNote="An example school. Add yours above and the form is ready.">
      <section aria-label="The form" className={panelCls}>
        <Choices legend="Which form" name="kind" options={['form', 'enquiry']} labels={{ form: 'Admission form', enquiry: 'Enquiry slip, two on a page' }} value={kind} onChange={setKind} />
        <Choices legend="Language" name="lang" options={['both', 'en']} labels={{ both: 'Hindi and English', en: 'English' }} value={lang} onChange={(l) => setLang(l as SheetLang)} />
        <FieldInput f={{ id: 'session', label: 'Session', kind: 'text', max: 10 }} idPrefix="af" value={session} onChange={setSession} />
        <ColourPicker value={profile.colour} onChange={(colour) => save({ ...profile, colour })} />
      </section>
      {kind === 'form' && (
        <section aria-label="What the form asks" className={panelCls}>
          <div className="flex flex-col gap-1">
            <h2 className="text-base font-bold text-slate">What the form asks</h2>
            <p className="text-sm text-slate/80">The usual questions are ticked. Ask only what you will use; each one says why a school needs it.</p>
          </div>
          {(Object.keys(GROUPS) as FormGroup[]).map((g) => {
            const list = FORM_FIELDS.filter((f) => f.group === g);
            return (
              <MoreDetails key={g} label={GROUPS[g][0]} count={list.filter((f) => f.always || fields.has(f.id)).length}>
                <ul className="flex flex-col divide-y divide-slate/10">
                  {list.map((f) => (
                    <li key={f.id}>
                      <label className={check}>
                        <input type="checkbox" className="mt-0.5 h-5 w-5 shrink-0 accent-royal" checked={f.always || fields.has(f.id)} disabled={f.always} onChange={() => setFields((s) => flip(s, f.id))} />
                        <span>
                          <b className="font-semibold">{f.en}</b>
                          {f.always && <span className="text-slate/70"> (always there)</span>}
                          <span className="block text-slate/80">{f.why}</span>
                        </span>
                      </label>
                    </li>
                  ))}
                </ul>
              </MoreDetails>
            );
          })}
          <MoreDetails label="Papers to bring" count={papers.size}>
            <ul className="flex flex-col divide-y divide-slate/10">
              {FORM_PAPERS.map((f) => (
                <li key={f.id}>
                  <label className={check}>
                    <input type="checkbox" className="mt-0.5 h-5 w-5 shrink-0 accent-royal" checked={papers.has(f.id)} onChange={() => setPapers((s) => flip(s, f.id))} /> {f.en}
                  </label>
                </li>
              ))}
            </ul>
          </MoreDetails>
          <p className="text-sm text-slate/80">There is no box for an Aadhaar number, and the form asks parents not to write one.</p>
        </section>
      )}
    </SheetTool>
  );
}

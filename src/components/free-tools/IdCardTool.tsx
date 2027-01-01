'use client';

import { useEffect, useMemo, useState } from 'react';
import { Icon } from '@/components/visual/Icons';
import { CERT_SCHOOL_EXAMPLE } from '@/demo-fixture/certificate-examples';
import { ID_CARD_EXAMPLE } from '@/demo-fixture/school-documents-example';
import { photoForCard } from '@/lib/certificates/image';
import { EXAMPLE_ID, SHEET_DESIGNS, idCardSheets, perPage, type SheetDesign } from '@/lib/certificates/sheet/id-cards';
import { academicYear } from '@/lib/certificates/sheet/data';
import { profileLogo, profileSignature } from '@/lib/certificates/studio-settings';
import { toIsoDate } from '@/lib/certificates/bulk';
import { readStudentList } from '@/lib/free-tools/list/columns';
import { MAX_CARDS, cardsFrom, matchedKeys, photoKey } from '@/lib/free-tools/id-list';
import { hasProfile } from '@/lib/free-tools/school-profile';
import { indiaDate } from '@/lib/time/india';
import { Choices, FieldInput } from './CertificateFields';
import { ListInput } from './ListInput';
import { btnQuiet } from './ReportActions';
import { ColourPicker } from './SchoolProfilePanel';
import { SheetTool } from './SheetTool';
import { MoreDetails, panelCls } from './ToolFrame';
import { useSchoolProfile } from './useSchoolProfile';

const NO_PHOTOS: ReadonlyMap<string, string> = new Map();
const EXAMPLE = cardsFrom(readStudentList(ID_CARD_EXAMPLE), NO_PHOTOS, EXAMPLE_ID).students;
// The session's last day, 31 March of the year it ends in.
const lastDay = (session: string) => {
  const m = session.match(/^(\d{4})-\d{2}$/);
  return m ? `${Number(m[1]) + 1}-03-31` : '';
};

// Identity cards for a whole class from one pasted list, with the school's photo files or a space for a photo. The list
// and the photos stay in this tab.
export function IdCardTool() {
  const { profile, save } = useSchoolProfile();
  const [table, setTable] = useState<string[][] | null>(null);
  const [photos, setPhotos] = useState<ReadonlyMap<string, string>>(NO_PHOTOS);
  const [photoNote, setPhotoNote] = useState('');
  const [reading, setReading] = useState(0);
  const [design, setDesign] = useState<SheetDesign>('classic');
  const [backs, setBacks] = useState('front');
  const [session, setSession] = useState('2026-27');
  const [validTill, setValidTill] = useState('2027-03-31');
  const [askSchool, setAskSchool] = useState(0);
  useEffect(() => {
    const s = academicYear(indiaDate());
    setSession(s);
    setValidTill(lastDay(s));
  }, []);

  const list = useMemo(() => (table ? readStudentList(table) : null), [table]);
  const mine = useMemo(() => (list && list.has.has('name') ? cardsFrom(list, photos) : null), [list, photos]);
  const example = !mine || !mine.students.length;
  const students = example ? EXAMPLE : mine.students;
  const own = hasProfile(profile);
  const school = useMemo(
    () => ({
      name: own ? profile.schoolName : example ? CERT_SCHOOL_EXAMPLE.schoolName : '',
      address: own ? profile.address : example ? CERT_SCHOOL_EXAMPLE.address : '',
      phone: own ? profile.phone : example ? CERT_SCHOOL_EXAMPLE.phone : '',
      accent: profile.colour,
      session,
      validTill: toIsoDate(validTill) ?? '',
      signTitle: profile.signTitle,
      logo: profileLogo(profile),
      signature: profileSignature(profile),
    }),
    [own, example, profile, session, validTill],
  );
  const pages = useMemo(() => idCardSheets(design, students, school, { backs: backs === 'both', example }), [design, students, school, backs, example]);
  const used = useMemo(() => (mine ? matchedKeys(mine.students, photos) : new Set<string>()), [mine, photos]);

  async function addPhotos(files: FileList | null) {
    if (!files?.length) return;
    const next = new Map(photos);
    let bad = 0;
    const all = [...files].slice(0, MAX_CARDS);
    for (let i = 0; i < all.length; i++) {
      setReading(all.length - i);
      try {
        next.set(photoKey(all[i].name), await photoForCard(all[i]));
      } catch {
        bad += 1;
      }
    }
    setReading(0);
    setPhotos(next);
    setPhotoNote(bad ? `${bad} ${bad === 1 ? 'file' : 'files'} could not be read. Use JPG, PNG or WebP up to 5 MB each.` : '');
  }
  function ready() {
    if (example || own) return true;
    setAskSchool((x) => x + 1);
    return false;
  }

  return (
    <SheetTool
      pages={pages}
      title={example ? 'Student ID cards' : `Student ID cards ${students[0].classLabel ?? ''}`.trim()}
      example={example}
      exampleNote="Example cards. Paste your class list and they become yours."
      ready={ready}
      askSchool={askSchool}
    >
      <div className={panelCls}>
        <ListInput
          label="Paste your class list from Excel"
          hint="With its headings: name, class, roll number, admission number, date of birth. Blood group and the parent’s phone if you print them."
          example={'Name\tClass\tRoll No\tAdm No\tDOB\nAarav Mehta\t5 A\t1\t1201\t23/04/2016'}
          onTable={setTable}
        />
        {list && !list.has.has('name') && (
          <p role="alert" className="text-sm font-semibold text-red-800">
            No column with the student’s name was found. Name it Student name, or नाम, in the first row.
          </p>
        )}
        {mine && !example && (
          <div role="status" className="flex flex-col gap-1 text-sm text-slate">
            <p>
              <b>{students.length} cards</b>, {perPage(design)} to a page{students.length === MAX_CARDS && `. The first ${MAX_CARDS} are made; do the rest in a second file`}.
            </p>
            {mine.problems.slice(0, 4).map((p) => (
              <p key={p}>{p}</p>
            ))}
            {mine.problems.length > 4 && <p>And {mine.problems.length - 4} more.</p>}
          </div>
        )}
        <div className="flex flex-col gap-2">
          <p className="text-sm font-bold text-slate">Photos</p>
          <p className="text-sm text-slate/70">Name each file with the admission number, like 1201.jpg, and pick them all at once. Without photos each card has a space to paste one.</p>
          <div className="flex flex-wrap items-center gap-2">
            <label className={`${btnQuiet} w-fit cursor-pointer has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-royal`}>
              <input
                type="file"
                multiple
                accept="image/png,image/jpeg,image/webp"
                className="sr-only"
                onChange={(e) => {
                  void addPhotos(e.target.files);
                  e.target.value = '';
                }}
              />
              <Icon name="download" className="h-4 w-4 rotate-180" /> {reading ? `Reading ${reading}…` : 'Choose photos'}
            </label>
            {photos.size > 0 && (
              <button type="button" className={btnQuiet} onClick={() => (setPhotos(NO_PHOTOS), setPhotoNote(''))}>
                Remove photos
              </button>
            )}
          </div>
          <p role="status" className="text-sm text-slate empty:hidden">
            {photos.size > 0 && (mine && !example ? `${used.size} of ${photos.size} photos matched a student.${used.size < photos.size ? ' Check the names of the others.' : ''}` : `${photos.size} photos ready. They appear when the list is in.`)} {photoNote}
          </p>
        </div>
      </div>
      <section aria-label="Design" className={panelCls}>
        <Choices legend="Design" name="design" options={SHEET_DESIGNS.map((d) => d.id)} labels={Object.fromEntries(SHEET_DESIGNS.map((d) => [d.id, d.name]))} value={design} onChange={(d) => setDesign(d as SheetDesign)} />
        <Choices legend="Sides" name="sides" options={['front', 'both']} labels={{ front: 'Front only', both: 'Front and back' }} value={backs} onChange={setBacks} />
        {backs === 'both' && <p className="text-sm text-slate/80">The back has the school’s address, the parent’s phone and a place for the signature. Print on both sides, flipped along the long edge.</p>}
        <ColourPicker value={profile.colour} onChange={(colour) => save({ ...profile, colour })} />
        <MoreDetails count={2}>
          <FieldInput f={{ id: 'session', label: 'Session', kind: 'text', max: 10 }} idPrefix="id" value={session} onChange={(v) => (setSession(v), lastDay(v) && setValidTill(lastDay(v)))} />
          <FieldInput f={{ id: 'valid', label: 'Valid till', kind: 'date' }} idPrefix="id" value={validTill} onChange={setValidTill} />
        </MoreDetails>
      </section>
      <p className="flex items-start gap-2 text-sm text-slate/70">
        <Icon name="lock" className="mt-0.5 h-4 w-4 shrink-0" /> The list and the photos stay in this tab. Nothing is sent to SchoolingRoot, and closing the tab clears them.
      </p>
    </SheetTool>
  );
}

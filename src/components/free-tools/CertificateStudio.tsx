'use client';

import { useDeferredValue, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Icon } from '@/components/visual/Icons';
import { CERT_EXAMPLES, CERT_SCHOOL_EXAMPLE } from '@/demo-fixture/certificate-examples';
import { issuedFrom, nextNumber, numbersInSequence, registerRows, selectDefaults, type Issued } from '@/lib/certificates/bulk';
import { findCertDef, type CertDef, type CertDoc, type CertImage, type CertRows, type CertType, type CertValues } from '@/lib/certificates/definitions';
import { LAYOUTS, defaultLang, drawSheet, type SheetDoc, type SheetLang } from '@/lib/certificates/sheet';
import { sheetsToPdf } from '@/lib/certificates/sheet/browser';
import { academicYear, unrecorded } from '@/lib/certificates/sheet/data';
import { sheetSvg } from '@/lib/certificates/sheet/svg';
import { AREAS, SUBJECTS, firstNumber, problemsOf, readCells, readSentence, splitFields } from '@/lib/certificates/studio-form';
import { EMPTY_SETTINGS, profileLogo, profileSignature, readSettings, schoolValues, writeSettings, type StudioSettings } from '@/lib/certificates/studio-settings';
import { MONTH_NAMES, formatDate } from '@/lib/certificates/words';
import { hasProfile } from '@/lib/free-tools/school-profile';
import { downloadBlob, safeFilename, shareFile } from '@/lib/pdf/browser';
import { indiaDate } from '@/lib/time/india';
import { CertificateBulk, downloadCsv } from './CertificateBulk';
import { Choices, FieldInput, RowsInput } from './CertificateFields';
import { ImagePicker } from './ImagePicker';
import { usePrint } from './PrintPortal';
import { btnQuiet, btnSolid } from './ReportActions';
import { ColourPicker, SchoolProfilePanel } from './SchoolProfilePanel';
import { SheetFonts, SheetThumb, SheetView } from './SheetView';
import { AfterDownload, ExampleNote, MoreDetails, ToolFrame, inputCls, panelCls } from './ToolFrame';
import { useSchoolProfile } from './useSchoolProfile';

// The nine school documents. The page opens on a finished example; the first letter typed turns it into the school's
// own. Student details, photos and stamps live only in this component's memory: no upload, nothing stored. The school's
// details (school-profile.ts) and the next number, layout and language (studio-settings.ts) stay in this browser.

const BEFORE = {
  transfer: 'transfer certificate',
  bonafide: 'bonafide certificate',
  character: 'character certificate',
  study: 'study certificate',
  birth: 'date of birth certificate',
  salary: 'salary slip',
  marksheet: 'report card',
  'fee-receipt': 'fee receipt',
  achievement: 'certificate',
} as const;
const SENTENCE: Partial<Record<CertType, string>> = {
  transfer: 'Aarav Mehta son of Rajesh Mehta, adm 117, DOB 23/4/2012, joined class 1 on 2/4/2018, left class 8, passed',
  bonafide: 'Diya Nair daughter of Suresh Nair, class 7 B, adm 54, to open a bank account',
  study: 'Rohan Das son of Amit Das, class 6 C, adm 140, for a scholarship application',
  character: 'Kabir Singh ward of Harpreet Singh, class 12',
  birth: 'Ananya Iyer daughter of Suresh Iyer and Lakshmi Iyer, adm 131, DOB 14/9/2013',
};

// Bonafide and study certificates are one tool with one choice: the same boxes, two names offices ask for. Each has
// its own page, because people search for both, and each page opens on its own.
const LETTERS: { type: CertType; name: string }[] = [
  { type: 'bonafide', name: 'Bonafide certificate' },
  { type: 'study', name: 'Study certificate' },
];
const SHARED = ['studentName', 'relation', 'parentName', 'className', 'section', 'admissionNo', 'dob', 'purpose'];

function startRows(def: CertDef, subjects: string[]): CertRows {
  if (def.type === 'marksheet')
    return {
      subjects: (subjects.length ? subjects : SUBJECTS).map((subject) => ({ subject, max: '100', theory: '', practical: '' })),
      coscholastic: AREAS.map((area) => ({ area, coGrade: '' })),
    };
  if (def.type === 'fee-receipt') return { heads: [{ head: 'Tuition fee', amount: '' }] };
  if (def.type === 'salary') return { earnings: ['Basic pay', 'House rent allowance'].map((earning) => ({ earning, earningAmount: '' })), deductions: [{ deduction: 'Provident fund', deductionAmount: '' }] };
  return {};
}

export function CertificateStudio({ initialType }: { initialType: CertType }) {
  const [type, setType] = useState(initialType);
  const [carried, setCarried] = useState<CertValues>({});
  const choice = LETTERS.some((l) => l.type === type)
    ? (values: CertValues) => (
        <Choices
          legend="Which certificate"
          name="letter"
          options={LETTERS.map((l) => l.type)}
          labels={Object.fromEntries(LETTERS.map((l) => [l.type, l.name]))}
          value={type}
          onChange={(t) => {
            setCarried(Object.fromEntries(SHARED.filter((id) => values[id]?.trim()).map((id) => [id, values[id]])));
            setType(t as CertType);
          }}
        />
      )
    : undefined;
  return <Studio key={type} type={type} carried={carried} choice={choice} />;
}

function Studio({ type, carried, choice }: { type: CertType; carried: CertValues; choice?: (values: CertValues) => ReactNode }) {
  const def = findCertDef(type) as CertDef;
  const layouts = LAYOUTS[type];
  const [layout, setLayout] = useState(layouts[0].id);
  const [lang, setLang] = useState<SheetLang>(defaultLang(type));
  const [colour, setColour] = useState('');
  const [values, setValues] = useState<CertValues>(() => ({ ...selectDefaults(def), ...carried }));
  const [rows, setRows] = useState<CertRows>(() => startRows(def, []));
  const [typed, setTyped] = useState(Boolean(carried.studentName));
  const [split, setSplit] = useState(false);
  const [photoBox, setPhotoBox] = useState(type === 'marksheet');
  const [pictures, setPictures] = useState<{ photo?: CertImage; stamp?: CertImage }>({});
  const [options, setOptions] = useState({ stampBox: true, qr: false });
  const [problems, setProblems] = useState<Record<string, string>>({});
  const [issued, setIssued] = useState<Issued[]>([]);
  const [message, setMessage] = useState<{ text: string; bad?: boolean }>({ text: '' });
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [large, setLarge] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [bulkOpen, setBulkOpen] = useState(false);
  const [askSchool, setAskSchool] = useState(0);
  const [quick, setQuick] = useState('');
  const [quickNote, setQuickNote] = useState('');
  const [pasted, setPasted] = useState<string[][] | null>(null);
  const [coarse, setCoarse] = useState(false);
  const settings = useRef<StudioSettings>(EMPTY_SETTINGS);
  const { profile, loaded, save: saveProfile } = useSchoolProfile();
  const { print, portal } = usePrint();
  const hasSchool = loaded && hasProfile(profile);

  function remember(patch: Partial<StudioSettings>) {
    settings.current = { ...settings.current, ...patch };
    writeSettings(settings.current);
  }
  function startValues(): CertValues {
    const s = settings.current;
    const today = indiaDate();
    const out = selectDefaults(def);
    const has = (id: string) => def.fields.some((f) => f.id === id);
    if (numbersInSequence(def)) out[def.numberField] = s.next[type] || firstNumber(type, today);
    if (has('year')) out.year = s.year || academicYear(today);
    for (const id of ['issueDate', 'paymentDate']) if (has(id)) out[id] = today;
    if (has('month')) out.month = `${MONTH_NAMES[Number(today.slice(5, 7)) - 1]} ${today.slice(0, 4)}`;
    return out;
  }

  // What this browser remembers, read after mount so the server's page and the first render match.
  useEffect(() => {
    settings.current = readSettings();
    const s = settings.current;
    if (s.layouts[type]) setLayout(s.layouts[type] as string);
    if (s.lang) setLang(s.lang);
    setValues((v) => ({ ...startValues(), ...Object.fromEntries(Object.entries(v).filter(([, x]) => x.trim())) }));
    setRows((r) => (type === 'marksheet' && s.subjects.length ? startRows(def, s.subjects) : r));
    setCoarse(window.matchMedia('(pointer: coarse)').matches);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    if (loaded && profile.colour) setColour(profile.colour);
  }, [loaded, profile.colour]);

  // ---- the document on screen ------------------------------------------------------
  const accounts = type === 'fee-receipt' || type === 'salary';
  const own: SheetDoc = useMemo(() => {
    const school = hasSchool ? schoolValues(profile) : {};
    // A receipt and a salary slip are signed by the accounts office, not by the principal saved for certificates.
    if (accounts) {
      delete school.signName;
      delete school.signTitle;
    }
    return {
      def,
      template: def.templates[0] ?? 'classic',
      values: { ...values, ...school },
      rows,
      images: { logo: profileLogo(profile), signature: accounts ? undefined : profileSignature(profile), ...pictures },
      options,
      sheet: { layout, lang, accent: colour, photoBox },
    };
  }, [def, accounts, values, rows, profile, hasSchool, pictures, options, layout, lang, colour, photoBox]);

  const shown: SheetDoc = useMemo(() => {
    if (typed) return own;
    const ex = CERT_EXAMPLES[type];
    const school = hasSchool ? schoolValues(profile) : CERT_SCHOOL_EXAMPLE;
    return {
      ...own,
      values: { ...ex.values, ...school, ...(accounts ? { signName: '', signTitle: ex.values.signTitle } : {}) },
      rows: ex.rows ?? {},
      sheet: { ...own.sheet, example: true },
    };
  }, [own, typed, type, accounts, hasSchool, profile]);
  const deferred = useDeferredValue(shown);
  const sheet = useMemo(() => drawSheet(deferred), [deferred]);
  const svg = useMemo(() => sheetSvg(sheet), [sheet]);

  const { ask, more } = splitFields(def, layout, values);
  const mainTables = (def.tables ?? []).filter((t) => !t.optional || type === 'salary');
  const extraTable = type === 'marksheet' ? (def.tables ?? []).find((t) => t.optional) : undefined;
  const number = (values[def.numberField] ?? '').trim();
  const dateId = accounts ? 'paymentDate' : 'issueDate';
  const notRecorded = type === 'transfer' && typed ? unrecorded(own.values, layout) : [];

  // ---- typing -----------------------------------------------------------------------
  function changed() {
    setTyped(true);
    setDone(false);
  }
  function setField(id: string, v: string) {
    setValues((s) => ({ ...s, [id]: v }));
    setProblems(({ [id]: _, ...rest }) => rest);
    // The number, the date and the layout are the tool's own: changing them does not end the example.
    if (!['number', 'issueDate', 'paymentDate', 'year', 'month'].includes(id)) changed();
    if (id === def.numberField && numbersInSequence(def)) remember({ next: { ...settings.current.next, [type]: v.trim() } });
    if (id === 'year') remember({ year: v.trim() });
  }
  function setTable(id: string, next: CertRows[string]) {
    setRows((s) => ({ ...s, [id]: next }));
    setProblems(({ rows: _, ...rest }) => rest);
    changed();
  }
  function fillFrom(text: string) {
    const cells = readCells(text);
    if (cells && cells.length > 2) {
      setPasted(cells);
      setBulkOpen(true);
      setQuickNote(`That is ${cells.length - 1} rows. They are in “${type === 'salary' ? 'All staff' : 'Whole class'} from Excel” below.`);
      return;
    }
    let got: CertValues = {};
    if (cells && cells.length === 2) {
      const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
      cells[0].forEach((h, i) => {
        const f = def.fields.find((x) => norm(x.id) === norm(h) || norm(x.label) === norm(h));
        if (f && cells[1][i]) got[f.id] = cells[1][i];
      });
    } else got = readSentence(cells ? cells[0].join(', ') : text, type);
    const names = Object.keys(got)
      .map((id) => def.fields.find((f) => f.id === id)?.label.toLowerCase())
      .filter(Boolean);
    if (!names.length) return setQuickNote('Nothing could be read from that. Type in the boxes below.');
    setValues((s) => ({ ...s, ...got }));
    setProblems({});
    changed();
    setQuickNote(`Filled in: ${names.join(', ')}. Please check each one.`);
  }

  function reset() {
    setValues(startValues());
    setRows(startRows(def, settings.current.subjects));
    setPictures((p) => ({ stamp: p.stamp }));
    setProblems({});
    setTyped(false);
    setDone(false);
    setQuick('');
    setQuickNote('');
    setMessage({ text: '' });
  }
  function nextOne() {
    const keep = [
      'year',
      'issueDate',
      'paymentDate',
      'examName',
      'className',
      'section',
      'workingDays',
      'subjectsStudied',
      'preparedBy',
      'checkedBy',
      'teacherName',
      'cashier',
      'grades',
      'passPercent',
      'event',
      'organizer',
      'eventDate',
      'level',
      'sign2Name',
      'sign2Title',
      'kind',
      'month',
      'proof',
      'mode',
    ].filter((id) => values[id]);
    const kept = Object.fromEntries(keep.map((id) => [id, values[id]]));
    setValues({
      ...startValues(),
      ...(type === 'transfer' || type === 'bonafide' || type === 'study' || type === 'birth' || type === 'character' || type === 'fee-receipt' ? { ...kept, className: '' } : kept),
    });
    setRows((r) => ({ ...r, ...(r.earnings ? { earnings: r.earnings.map((x) => ({ ...x, earningAmount: '' })), deductions: (r.deductions ?? []).map((x) => ({ ...x, deductionAmount: '' })) } : {}), ...(r.subjects ? { subjects: r.subjects.map((x) => ({ ...x, theory: '', practical: '' })), coscholastic: AREAS.map((area) => ({ area, coGrade: '' })) } : {}) }));
    setPictures((p) => ({ stamp: p.stamp }));
    setDone(false);
    setMessage({ text: '' });
    setQuick('');
    setQuickNote('');
    document.getElementById(`cd-${ask[0]?.id}`)?.focus();
  }

  // ---- making the file ----------------------------------------------------------------
  function ready(): boolean {
    if (!typed) return true;
    const list = problemsOf(own as CertDoc);
    const clash = issued.find((i) => i.no && i.no === number && i.name !== (values[def.personField] ?? '').trim());
    if (clash) list.push({ id: def.numberField, text: `This number was already used for ${clash.name}.` });
    setProblems(Object.fromEntries(list.map((p) => [p.id, p.text]).reverse()));
    if (!list.length) return true;
    const first = list[0];
    setMessage({ text: list.length === 1 ? first.text : `${list.length} things to complete. ${first.text}`, bad: true });
    if (first.id === 'school') setAskSchool((n) => n + 1);
    else {
      if (more.some((f) => f.id === first.id)) setMoreOpen(true);
      window.setTimeout(() => {
        const el = document.getElementById(first.id === 'rows' ? 'cert-rows' : `cd-${first.id}`);
        el?.scrollIntoView({ block: 'center', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
        el?.focus({ preventScroll: true });
      }, 30);
    }
    return false;
  }
  function finished() {
    setDone(true);
    if (!typed) return;
    setIssued((l) => [...l.filter((i) => !(i.no === number && i.name === (values[def.personField] ?? '').trim())), issuedFrom(own)]);
    if (number && numbersInSequence(def)) remember({ next: { ...settings.current.next, [type]: nextNumber(number) } });
    if (rows.subjects) remember({ subjects: rows.subjects.map((r) => (r.subject ?? '').trim()).filter(Boolean) });
  }
  const filename = safeFilename(typed ? `${def.docTitle} ${number}` : `${def.docTitle} example`, 'pdf');

  async function make(how: 'save' | 'share') {
    if (!ready() || busy) return;
    setBusy(true);
    setMessage({ text: '' });
    try {
      const blob = await sheetsToPdf([drawSheet(shown)], def.docTitle);
      const shared = (how === 'share' || coarse) && (await shareFile(blob, filename, def.docTitle));
      if (!shared) downloadBlob(blob, filename);
      if (how === 'share' && !shared) setMessage({ text: 'The PDF is saved. Attach it to your message or email.' });
      finished();
    } catch (e) {
      setMessage({ text: (e as Error).message || 'The PDF could not be made in this browser. Press Print and choose “Save as PDF”.', bad: true });
    } finally {
      setBusy(false);
    }
  }
  function onPrint() {
    if (!ready()) return;
    const s = drawSheet(shown);
    print(
      <>
        <SheetFonts />
        <div className="nca-cert-print" style={{ width: `${s.w}mm`, height: `${s.h}mm` }} dangerouslySetInnerHTML={{ __html: sheetSvg(s) }} />
      </>,
      true,
      s.w > s.h && s.h > 200 ? 'landscape' : 'portrait',
    );
    finished();
  }

  const mainButton = (
    <button type="button" className={`${btnSolid} min-h-[48px] px-5 text-base`} disabled={busy} onClick={() => void make('save')}>
      <Icon name="download" className="h-5 w-5" /> {busy ? 'Making the PDF…' : 'Download PDF'}
    </button>
  );
  const moreCount = more.length + (type === 'marksheet' ? 2 : type === 'salary' ? 0 : 1);

  return (
    <>
      <SheetFonts />
      <ToolFrame
        previewLabel="Preview of the page"
        thumb={<SheetThumb svg={svg} />}
        primary={mainButton}
        preview={
          <div className="flex flex-col gap-3">
            <div className="hidden flex-wrap items-center gap-2 lg:flex">
              {mainButton}
              <button type="button" className={btnQuiet} onClick={onPrint}>
                Print
              </button>
              <button type="button" className={btnQuiet} disabled={busy} onClick={() => void make('share')}>
                Share
              </button>
              <button type="button" className={`${btnQuiet} ml-auto`} aria-pressed={large} onClick={() => setLarge((x) => !x)}>
                {large ? 'Fit the page' : 'Look closer'}
              </button>
            </div>
            {!typed && <ExampleNote />}
            <SheetView svg={svg} w={sheet.w} h={sheet.h} large={large} />
          </div>
        }
      >
        <SchoolProfilePanel ask={askSchool} />
        <form className={panelCls} onSubmit={(e) => (e.preventDefault(), void make('save'))} noValidate aria-label={`${def.name} details`}>
          {choice?.(values)}
          {SENTENCE[type] && (
            <div className="flex flex-col gap-1.5">
              <label htmlFor="quick" className="text-sm font-medium text-slate">
                Type one sentence, or paste a row from Excel <span className="text-slate/70">(optional)</span>
              </label>
              <div className="flex gap-2">
                <input
                  id="quick"
                  className={inputCls}
                  autoComplete="off"
                  placeholder={SENTENCE[type]}
                  value={quick}
                  onChange={(e) => setQuick(e.target.value)}
                  onPaste={(e) => {
                    // A box for one line drops the tabs and lines of a table, so a paste is read before it lands.
                    const t = e.clipboardData.getData('text/plain');
                    if (!t.includes('\t')) return;
                    e.preventDefault();
                    setQuick(
                      t
                        .split(/[\t\r\n]+/)
                        .filter(Boolean)
                        .slice(0, 12)
                        .join(', '),
                    );
                    fillFrom(t);
                  }}
                  onKeyDown={(e) => {
                    if (e.key !== 'Enter') return;
                    e.preventDefault();
                    if (quick.trim()) fillFrom(quick);
                  }}
                />
                <button type="button" className={btnQuiet} disabled={!quick.trim()} onClick={() => fillFrom(quick)}>
                  Fill
                </button>
              </div>
              <p role="status" className="text-sm text-slate/80 empty:hidden">
                {quickNote}
              </p>
            </div>
          )}

          {ask.map((f) => (
            <FieldInput
              key={f.id}
              f={f}
              idPrefix="cd"
              value={values[f.id] ?? ''}
              error={problems[f.id]}
              hint={CERT_EXAMPLES[type].values[f.id] && f.kind === 'text' ? `Like ${CERT_EXAMPLES[type].values[f.id]}` : undefined}
              onChange={(v) => setField(f.id, v)}
            />
          ))}
          {mainTables.map((t, i) => (
            <RowsInput key={t.id} type={type} table={t} rows={rows[t.id] ?? []} split={split} error={i ? undefined : problems.rows} onChange={(r) => setTable(t.id, r)} />
          ))}

          <MoreDetails count={moreCount} open={moreOpen} onToggle={setMoreOpen}>
            {type === 'marksheet' && (
              <label className="flex min-h-[44px] items-center gap-3 text-sm font-medium text-slate">
                <input type="checkbox" className="h-5 w-5 accent-royal" checked={split} onChange={(e) => setSplit(e.target.checked)} /> Theory and practical marks separately
              </label>
            )}
            {more.map((f) => (
              <FieldInput key={f.id} f={f} idPrefix="cd" value={values[f.id] ?? ''} error={problems[f.id]} onChange={(v) => setField(f.id, v)} />
            ))}
            {extraTable && (
              <fieldset className="flex flex-col gap-2">
                <legend className="mb-1 text-sm font-bold text-slate">{extraTable.label}, grades</legend>
                {(rows[extraTable.id] ?? []).map((r, i) => (
                  <div key={i} className="grid grid-cols-[minmax(0,1fr)_5rem] gap-2">
                    {(['area', 'coGrade'] as const).map((k) => (
                      <input
                        key={k}
                        aria-label={k === 'area' ? `Area ${i + 1}` : `Grade for ${r.area || `area ${i + 1}`}`}
                        className={inputCls}
                        maxLength={k === 'area' ? 40 : 4}
                        value={r[k] ?? ''}
                        onChange={(e) =>
                          setTable(
                            extraTable.id,
                            (rows[extraTable.id] ?? []).map((x, j) => (j === i ? { ...x, [k]: e.target.value } : x)),
                          )
                        }
                      />
                    ))}
                  </div>
                ))}
              </fieldset>
            )}
            {(type === 'bonafide' || type === 'study' || type === 'birth' || type === 'character' || type === 'marksheet') && (
              <>
                <ImagePicker label="Student photo" help="Stays in this tab only." value={pictures.photo} onChange={(photo) => (setPictures((p) => ({ ...p, photo })), changed())} />
                <label className="flex min-h-[44px] items-center gap-3 text-sm font-medium text-slate">
                  <input type="checkbox" className="h-5 w-5 accent-royal" checked={photoBox} onChange={(e) => setPhotoBox(e.target.checked)} /> Leave a space to paste a photo
                </label>
              </>
            )}
            {type !== 'salary' && (
              <>
            <ImagePicker
              label="School stamp"
              help="Stays in this tab only. Without it the page has a space for the rubber stamp."
              value={pictures.stamp}
              whiteDefault
              onChange={(stamp) => setPictures((p) => ({ ...p, stamp }))}
            />
            <label className="flex min-h-[44px] items-center gap-3 text-sm font-medium text-slate">
              <input type="checkbox" className="h-5 w-5 accent-royal" checked={options.stampBox} onChange={(e) => setOptions((o) => ({ ...o, stampBox: e.target.checked }))} /> Mark a space
              for the rubber stamp
            </label>
            <label className="flex min-h-[44px] items-start gap-3 text-sm text-slate">
              <input type="checkbox" className="mt-0.5 h-5 w-5 shrink-0 accent-royal" checked={options.qr} onChange={(e) => setOptions((o) => ({ ...o, qr: e.target.checked }))} />
              <span>
                <b className="font-medium">Add a QR code with the main details.</b> It holds them as text to compare with the page. It is not an online check, because nothing is stored.
              </span>
            </label>
              </>
            )}
          </MoreDetails>

          {numbersInSequence(def) && number && (
            <p className="text-sm text-slate/80">
              Number {number}, dated {formatDate(values[dateId] ?? '') || 'today'}.{' '}
              <button
                type="button"
                className="inline-flex min-h-[44px] items-center rounded-md px-1 font-semibold text-royal-deep underline underline-offset-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-royal"
                onClick={() => (setMoreOpen(true), window.setTimeout(() => document.getElementById(`cd-${def.numberField}`)?.focus(), 30))}
              >
                Change
              </button>
            </p>
          )}
          {notRecorded.length > 0 && layout === 'cbse' && (
            <p className="rounded-xl bg-off-white p-3 text-sm text-slate">
              {notRecorded.length === 1 ? 'One line will' : `${notRecorded.length} lines will`} print “Not recorded”: {notRecorded.join(', ').toLowerCase()}. Add them, or print as it is.
            </p>
          )}
        </form>

        <section aria-label="Paper and look" className={panelCls}>
          {layouts.length > 1 && (
            <Choices
              legend="On paper"
              name="layout"
              options={layouts.map((l) => l.id)}
              labels={Object.fromEntries(layouts.map((l) => [l.id, l.name]))}
              value={layout}
              onChange={(l) => (setLayout(l), remember({ layouts: { ...settings.current.layouts, [type]: l } }))}
            />
          )}
          <Choices
            legend="Language"
            name="lang"
            options={['en', 'both']}
            labels={{ en: 'English', both: 'Hindi and English' }}
            value={lang}
            onChange={(l) => (setLang(l as SheetLang), remember({ lang: l as SheetLang }))}
          />
          <ColourPicker value={colour} onChange={(c) => (setColour(c), saveProfile({ ...profile, colour: c }))} />
        </section>

        <div className="flex flex-wrap items-center gap-2">
          <span className="contents lg:hidden">
            <button type="button" className={btnQuiet} onClick={onPrint}>
              Print
            </button>
            <button type="button" className={btnQuiet} disabled={busy} onClick={() => void make('share')}>
              Share
            </button>
          </span>
          {typed && (
            <button type="button" className={btnQuiet} onClick={reset}>
              Clear and start again
            </button>
          )}
          {issued.length > 0 && (
            <button type="button" className={btnQuiet} onClick={() => downloadCsv(registerRows(issued), 'issue-register.csv')}>
              Issue register, {issued.length} (CSV)
            </button>
          )}
        </div>
        <p role="status" aria-live="polite" className={`text-sm font-semibold empty:hidden ${message.bad ? 'text-red-800' : 'text-slate'}`}>
          {message.text}
        </p>
        <AfterDownload show={done}>
          <button
            type="button"
            className="inline-flex min-h-[44px] items-center rounded-md font-semibold text-royal-deep underline underline-offset-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-royal"
            onClick={nextOne}
          >
            Next {BEFORE[type]}
          </button>
        </AfterDownload>

        <MoreDetails label={type === 'salary' ? 'All staff from Excel' : 'Whole class from Excel'} open={bulkOpen} onToggle={setBulkOpen}>
          <CertificateBulk
            doc={{ ...own, images: { ...own.images, photo: undefined } }}
            coarse={coarse}
            issued={issued}
            pasted={pasted}
            onSchool={() => setAskSchool((n) => n + 1)}
            onIssued={(list, next) => {
              setIssued((l) => [...l, ...list]);
              setPasted(null);
              setDone(true);
              if (next) setField(def.numberField, next);
            }}
          />
        </MoreDetails>
      </ToolFrame>
      {portal}
    </>
  );
}

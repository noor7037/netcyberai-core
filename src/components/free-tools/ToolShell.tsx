'use client';

import { useEffect, useMemo, useRef, useState, type ClipboardEvent } from 'react';
import { Icon } from '@/components/visual/Icons';
import { LIST_FILES, fileToTable } from '@/lib/free-tools/list/table';
import { UI, decodeShare, encodeShare, type FieldDef, type Lang, type Row, type ToolSpec, type Values } from '@/lib/free-tools/engine';
import { findToolSpec } from '@/lib/free-tools/specs';
import { leaveExample, splitSpec } from '@/lib/free-tools/specs/ask';
import { withSchool } from '@/lib/free-tools/report';
import { ListInput } from './ListInput';
import { btnQuiet, useToday } from './ReportActions';
import { ReportTool } from './ReportTool';
import { ReportView } from './ReportView';
import { MoreDetails, inputCls, panelCls } from './ToolFrame';
import { useSchoolProfile } from './useSchoolProfile';

const SUFFIX: Record<string, { en: string; hi: string }> = {
  money: { en: '₹', hi: '₹' },
  percent: { en: '%', hi: '%' },
  days: { en: 'days', hi: 'din' },
  periods: { en: 'periods', hi: 'periods' },
  sqm: { en: 'sq m', hi: 'sq m' },
  sqft: { en: 'sq ft', hi: 'sq ft' },
  students: { en: 'students', hi: 'students' },
  hours: { en: 'hours', hi: 'ghante' },
  months: { en: 'months', hi: 'mahine' },
  count: { en: '', hi: '' },
};

const storageKey = (slug: string) => `nca-free-tool:${slug}`;

function readStored(slug: string): Values | null {
  try {
    const raw = window.localStorage.getItem(storageKey(slug));
    return raw ? (JSON.parse(raw) as Values) : null;
  } catch {
    return null;
  }
}

export function LangToggle({ lang, setLang }: { lang: Lang; setLang: (l: Lang) => void }) {
  return (
    <fieldset className="flex items-center gap-1 rounded-full border border-slate/20 bg-white p-1">
      <legend className="sr-only">{UI.language[lang]}</legend>
      {(['en', 'hi'] as const).map((l) => (
        <label
          key={l}
          className={`cursor-pointer inline-flex min-h-[36px] items-center rounded-full px-3 text-sm font-bold has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-royal ${lang === l ? 'bg-sapphire text-white' : 'text-slate'}`}
        >
          <input type="radio" name="tool-lang" value={l} checked={lang === l} onChange={() => setLang(l)} className="sr-only" />
          {l === 'en' ? 'English' : 'Hinglish'}
        </label>
      ))}
    </fieldset>
  );
}

function RowsField({ f, value, lang, onChange }: { f: Extract<FieldDef, { kind: 'rows' }>; value: Row[]; lang: Lang; onChange: (r: Row[]) => void }) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [msg, setMsg] = useState('');
  const blank = () => Object.fromEntries(f.columns.map((c) => [c.id, ''])) as Row;

  async function importFile(file: File) {
    let table: string[][];
    try {
      table = await fileToTable(file, 1024 * 1024);
    } catch (e) {
      return setMsg((e as Error).message);
    }
    if (table.length < 2) return setMsg(lang === 'en' ? 'The file has no data rows.' : 'File mein data rows nahi hain.');
    const head = table[0].map((h) => h.trim().toLowerCase());
    const idx = f.columns.map((c) => head.findIndex((h) => h === c.id.toLowerCase() || h === c.label.en.toLowerCase() || h === c.label.hi.toLowerCase()));
    if (idx.every((i) => i < 0)) return setMsg(lang === 'en' ? 'No matching column names. Export CSV first to see the headings.' : 'Column names match nahi hue.');
    const next = table.slice(1, f.maxRows + 1).map((r) => Object.fromEntries(f.columns.map((c, ci) => [c.id, idx[ci] >= 0 ? (r[idx[ci]] ?? '').trim() : ''])) as Row);
    onChange(next);
    setMsg(lang === 'en' ? `Imported ${next.length} rows.` : `${next.length} rows import hui.`);
  }

  // Cells copied from Excel land where they are pasted, across and down.
  function pasteCells(e: ClipboardEvent<HTMLInputElement>, ri: number, ci: number) {
    const text = e.clipboardData.getData('text/plain');
    if (!/[\t\n]/.test(text.trim())) return;
    e.preventDefault();
    const cells = text
      .replace(/\r/g, '')
      .replace(/\n$/, '')
      .split('\n')
      .map((l) => l.split('\t'));
    const next = value.map((r) => ({ ...r }));
    cells.slice(0, f.maxRows - ri).forEach((line, i) => {
      const row = (next[ri + i] ??= blank());
      line.forEach((cell, j) => {
        const c = f.columns[ci + j];
        if (c) row[c.id] = (c.kind === 'number' ? cell.replace(/[₹,\s]/g, '') : cell.trim()).slice(0, 60);
      });
    });
    onChange(next);
    setMsg(lang === 'en' ? `Pasted ${cells.length} rows.` : `${cells.length} rows paste hui.`);
  }

  function exportCsv() {
    const lines = [f.columns.map((c) => c.label.en), ...value.map((r) => f.columns.map((c) => r[c.id] ?? ''))];
    const csv = lines.map((l) => l.map((c) => (/[",\n]/.test(c) ? `"${c.replace(/"/g, '""')}"` : c)).join(',')).join('\r\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `${f.id}.csv`;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  const table = (
    <fieldset className="flex flex-col gap-2">
      <legend className={f.paste ? 'sr-only' : 'mb-1 text-sm font-bold text-slate'}>{f.label[lang]}</legend>
      {f.help && <p className="text-sm text-slate/70">{f.help[lang]}</p>}
      <div className="nca-scroll relative overflow-x-auto" role="region" aria-label={f.label[lang]} tabIndex={0}>
        <table className="w-full border-collapse text-sm" style={{ minWidth: `${f.columns.length * 5 + 3}rem` }}>
          <thead>
            <tr>
              {f.columns.map((c) => (
                <th key={c.id} scope="col" className="px-1 pb-1 text-left text-xs font-bold text-slate">
                  {c.label[lang]}
                  {c.suffix && SUFFIX[c.suffix][lang] ? ` (${SUFFIX[c.suffix][lang]})` : ''}
                </th>
              ))}
              <th scope="col">
                <span className="sr-only">{UI.remove[lang]}</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {value.map((r, ri) => (
              <tr key={ri}>
                {f.columns.map((c, ci) => (
                  <td key={c.id} className="p-1">
                    <input
                      aria-label={`${c.label[lang]}, row ${ri + 1}`}
                      className={`${inputCls} !px-2 ${c.kind === 'text' ? 'min-w-[5.5rem]' : 'min-w-[4rem] text-right tabular-nums'}`}
                      type={c.kind === 'number' ? 'number' : 'text'}
                      inputMode={c.kind === 'number' ? 'decimal' : undefined}
                      min={c.min}
                      step={c.step ?? 'any'}
                      maxLength={60}
                      value={r[c.id] ?? ''}
                      onPaste={(e) => pasteCells(e, ri, ci)}
                      onChange={(e) => onChange(value.map((x, i) => (i === ri ? { ...x, [c.id]: e.target.value } : x)))}
                    />
                  </td>
                ))}
                <td className="p-1">
                  <button
                    type="button"
                    className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-md text-red-800 hover:bg-red-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-royal"
                    onClick={() => onChange(value.filter((_, i) => i !== ri))}
                    aria-label={`${UI.remove[lang]} row ${ri + 1}`}
                  >
                    ✕
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="flex flex-wrap gap-2">
        <button type="button" className={btnQuiet} disabled={value.length >= f.maxRows} onClick={() => onChange([...value, blank()])}>
          + {f.addLabel[lang]}
        </button>
        <button type="button" className={btnQuiet} onClick={() => fileRef.current?.click()}>
          <Icon name="download" className="h-4 w-4 rotate-180" /> {UI.importCsv[lang]}
        </button>
        <button type="button" className={btnQuiet} onClick={exportCsv}>
          <Icon name="download" className="h-4 w-4" /> CSV
        </button>
        <input
          ref={fileRef}
          type="file"
          accept={LIST_FILES}
          className="sr-only"
          tabIndex={-1}
          aria-hidden="true"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) void importFile(file);
            e.target.value = '';
          }}
        />
        <span role="status" className="self-center text-sm text-slate/70">
          {msg}
        </span>
      </div>
    </fieldset>
  );
  if (!f.paste) return table;
  const read = f.paste.read;
  const filled = value.filter((r) => Object.values(r).some((x) => x.trim())).length;
  return (
    <div className="flex flex-col gap-4">
      <ListInput
        label={f.paste.label[lang]}
        hint={f.paste.help[lang]}
        example={f.paste.example}
        onTable={(t) => {
          const got = t ? read(t, lang) : null;
          setMsg(got?.note ?? '');
          onChange(got ? got.rows.slice(0, f.maxRows) : []);
        }}
      />
      {msg && <p className="text-sm font-semibold text-slate">{msg}</p>}
      <MoreDetails label={lang === 'en' ? 'Check or change the rows' : 'Rows dekhein ya badlein'} count={filled}>
        {table}
      </MoreDetails>
    </div>
  );
}

function Field({ f, values, lang, set }: { f: FieldDef; values: Values; lang: Lang; set: (id: string, v: string | Row[]) => void }) {
  const id = `f-${f.id}`;
  if (f.kind === 'rows') return <RowsField f={f} value={(values[f.id] as Row[]) ?? []} lang={lang} onChange={(r) => set(f.id, r)} />;
  const helpId = f.help ? `${id}-help` : undefined;
  const v = typeof values[f.id] === 'string' ? (values[f.id] as string) : '';
  const suffix = f.kind === 'number' && f.suffix ? SUFFIX[f.suffix][lang] : '';
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium text-slate">
        {f.label[lang]}
        {suffix && <span className="text-slate/70"> ({suffix})</span>}
      </label>
      {f.kind === 'select' ? (
        <select id={id} className={inputCls} value={v} aria-describedby={helpId} onChange={(e) => set(f.id, e.target.value)}>
          {f.options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label[lang]}
            </option>
          ))}
        </select>
      ) : (
        <input
          id={id}
          className={inputCls}
          type={f.kind === 'number' ? 'number' : 'text'}
          inputMode={f.kind === 'number' ? 'decimal' : undefined}
          min={f.kind === 'number' ? f.min : undefined}
          max={f.kind === 'number' ? f.max : undefined}
          step={f.kind === 'number' ? (f.step ?? 'any') : undefined}
          maxLength={f.kind === 'text' ? 80 : undefined}
          aria-describedby={helpId}
          value={v}
          onChange={(e) => set(f.id, e.target.value)}
        />
      )}
      {f.help && (
        <p id={helpId} className="text-xs text-slate/70">
          {f.help[lang]}
        </p>
      )}
    </div>
  );
}

// The planner frame: the boxes that matter on the left, the live report beside them. The spec is looked up by slug
// inside this client component, so the compute() function never has to cross the server/client boundary.
export function ToolShell({ slug, example, name, path }: { slug: string; example: Values; name: string; path: string }) {
  const spec = findToolSpec(slug) as ToolSpec;
  const [lang, setLang] = useState<Lang>('en');
  const [values, setValues] = useState<Values>(example);
  const [isExample, setIsExample] = useState(true);
  const [savedNote, setSavedNote] = useState('');
  const [hasSaved, setHasSaved] = useState(false);
  // A link made for families opens the parent card alone; the school can also preview that card beside its own report.
  const [familyLink, setFamilyLink] = useState(false);
  const [view, setView] = useState<'school' | 'parents'>('school');
  const today = useToday();
  const { profile } = useSchoolProfile();

  // A share link (#s=) wins, then values saved on this device, then the
  // example. Read after mount so server and client HTML match.
  useEffect(() => {
    const m = window.location.hash.match(/[#&]s=([A-Za-z0-9_-]+)/);
    const shared = m ? decodeShare(spec, m[1]) : null;
    const stored = readStored(spec.slug);
    setHasSaved(Boolean(stored));
    if (shared) {
      setValues(shared);
      setIsExample(false);
      setFamilyLink(Boolean(spec.parentCard));
    } else if (stored) {
      setValues({ ...spec.defaults, ...stored });
      setIsExample(false);
    }
  }, [spec]);

  const set = (id: string, v: string | Row[]) => {
    setValues((prev) => ({ ...(isExample ? leaveExample(spec, prev) : prev), [id]: v }));
    setIsExample(false);
  };

  const parents = Boolean(spec.parentCard) && (familyLink || view === 'parents');
  const compute = useMemo(() => (parents && spec.parentCard ? spec.parentCard.compute : spec.compute), [spec, parents]);
  const result = useMemo(() => compute(values, lang), [compute, values, lang]);
  const fallback = useMemo(() => compute(example, lang).report, [compute, example, lang]);
  const { ask, more } = useMemo(() => splitSpec(spec), [spec]);
  const table = ask.some((f) => f.kind === 'rows' && !f.paste);

  function save() {
    try {
      window.localStorage.setItem(storageKey(spec.slug), JSON.stringify(values));
      setHasSaved(true);
      setSavedNote(UI.saved[lang]);
    } catch {
      setSavedNote(lang === 'en' ? 'This browser does not allow saving.' : 'Ye browser save karne nahi deta.');
    }
    window.setTimeout(() => setSavedNote(''), 3000);
  }

  function forget() {
    try {
      window.localStorage.removeItem(storageKey(spec.slug));
    } catch {
      /* nothing stored */
    }
    setHasSaved(false);
  }

  const shareUrl = () => `${window.location.origin}${path}#s=${encodeShare(spec, values)}`;

  if (familyLink) {
    return (
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-2 print:hidden">
          <LangToggle lang={lang} setLang={setLang} />
          <button type="button" className={btnQuiet} onClick={() => (window.history.replaceState(null, '', path), setFamilyLink(false), setValues(example), setIsExample(true))}>
            {UI.openPlanner[lang]}
          </button>
        </div>
        {result.errors.length > 0 ? (
          <ul role="alert" className="rounded-xl border border-red-600 bg-white p-4 text-red-800">
            {result.errors.map((e) => (
              <li key={e}>{e}</li>
            ))}
          </ul>
        ) : (
          <ReportView
            report={withSchool(result.report, profile)}
            meta={{ generatedOn: today, rulesUpdated: spec.rulesUpdated, rulesLabel: UI.lastUpdated[lang], assumptionsLabel: UI.assumptions[lang] }}
          />
        )}
      </div>
    );
  }

  return (
    <ReportTool
      // The two readers' pages never stand in for each other while boxes are empty.
      key={parents ? 'parents' : 'school'}
      report={result.report}
      errors={result.errors}
      example={isExample}
      fallback={fallback}
      lang={lang}
      fileBase={name}
      rulesUpdated={spec.rulesUpdated}
      sourcePath={path}
      shareUrl={spec.parentCard && !parents ? undefined : shareUrl}
      shareLabel={parents ? UI.shareParents[lang] : undefined}
      privateReport={Boolean(spec.parentCard) && !parents}
      wide={table}
      above={
        spec.parentCard && (
          <div className="flex flex-col gap-2 print:hidden">
            <div role="group" aria-label={`${UI.forSchool[lang]}, ${UI.forParents[lang]}`} className="flex w-fit gap-1 rounded-full border border-slate/20 bg-white p-1">
              {(['school', 'parents'] as const).map((k) => (
                <button
                  key={k}
                  type="button"
                  aria-pressed={view === k}
                  onClick={() => setView(k)}
                  className={`min-h-[44px] rounded-full px-4 text-sm font-bold focus-visible:outline focus-visible:outline-2 focus-visible:outline-royal ${view === k ? 'bg-sapphire text-white' : 'text-slate'}`}
                >
                  {k === 'school' ? UI.forSchool[lang] : UI.forParents[lang]}
                </button>
              ))}
            </div>
            {parents && <p className="text-sm text-slate/70">{UI.parentsNote[lang]}</p>}
          </div>
        )
      }
    >
      <form className={panelCls} onSubmit={(e) => e.preventDefault()} noValidate>
        {ask.map((f) => (
          <Field key={f.id} f={f} values={values} lang={lang} set={set} />
        ))}
        {more.length > 0 && (
          <MoreDetails label={UI.more[lang]} count={more.reduce((a, g) => a + g.fields.length, 0)}>
            {more.map((g) => (
              <fieldset key={g.title.en} className="flex flex-col gap-4">
                <legend className="mb-2 text-sm font-bold text-sapphire">{g.title[lang]}</legend>
                {g.fields.map((f) => (
                  <Field key={f.id} f={f} values={values} lang={lang} set={set} />
                ))}
              </fieldset>
            ))}
          </MoreDetails>
        )}
      </form>
      <div className="flex flex-wrap items-center gap-2">
        <LangToggle lang={lang} setLang={setLang} />
        <button type="button" className={btnQuiet} onClick={() => (setValues(spec.defaults), setIsExample(false))}>
          {UI.clear[lang]}
        </button>
        {!isExample && (
          <button type="button" className={btnQuiet} onClick={save}>
            {UI.save[lang]}
          </button>
        )}
        {hasSaved && (
          <button type="button" className={btnQuiet} onClick={forget}>
            {UI.clearSaved[lang]}
          </button>
        )}
        <span role="status" className="text-sm font-semibold text-emerald-text">
          {savedNote}
        </span>
      </div>
    </ReportTool>
  );
}

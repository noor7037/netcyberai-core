'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { Icon } from '@/components/visual/Icons';
import type { CertImage } from '@/lib/certificates/definitions';
import { ACCENTS, DEFAULT_ACCENT } from '@/lib/certificates/sheet/ops';
import { profileLogo, profileSignature } from '@/lib/certificates/studio-settings';
import { EMPTY_PROFILE, PROFILE_FIELDS, cleanProfile, hasProfile, type ProfileFieldId, type SchoolProfile } from '@/lib/free-tools/school-profile';
import { downloadBlob, safeFilename } from '@/lib/pdf/browser';
import { ImagePicker } from './ImagePicker';
import { btnQuiet, btnSolid } from './ReportActions';
import { MoreDetails, inputCls } from './ToolFrame';
import { shrinkLogoForProfile } from './profile-logo';
import { useSchoolProfile } from './useSchoolProfile';

// The school's own details, asked once and kept in this browser, then used by every free tool (C198-B). It is one
// line until it is opened; a first visit needs the name, the address and a logo, and the rest waits below.

const FIRST: ProfileFieldId[] = ['schoolName', 'address'];
const FILE_KIND = 'netcyberai-school-profile'; // files saved before the site's new name still open

export function ColourPicker({ value, onChange }: { value: string; onChange: (hex: string) => void }) {
  const current = (value || DEFAULT_ACCENT).toUpperCase();
  const own = !ACCENTS.some((a) => a.hex === current);
  return (
    <fieldset>
      <legend className="mb-1 text-sm font-medium text-slate">School colour</legend>
      <div className="flex flex-wrap items-center gap-1">
        {ACCENTS.map((a) => (
          <label key={a.hex} title={a.name} className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-full has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-royal">
            <input type="radio" name="school-colour" className="sr-only" checked={a.hex === current} onChange={() => onChange(a.hex)} />
            <span className="sr-only">{a.name}</span>
            <span aria-hidden="true" className={`flex h-8 w-8 items-center justify-center rounded-full ${a.hex === current ? 'ring-2 ring-royal ring-offset-2' : ''}`} style={{ backgroundColor: a.hex }}>
              {a.hex === current && <Icon name="check" className="h-4 w-4 stroke-white" />}
            </span>
          </label>
        ))}
        <label className={`flex min-h-[44px] cursor-pointer items-center gap-2 rounded-md px-2 text-sm font-semibold text-slate has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-royal ${own ? 'bg-royal/10' : ''}`}>
          <input type="color" className="h-8 w-8 cursor-pointer rounded border border-slate/20 bg-white" value={own ? value : DEFAULT_ACCENT} onChange={(e) => onChange(e.target.value)} /> Your own
        </label>
      </div>
    </fieldset>
  );
}

export function SchoolProfilePanel({ ask = 0 }: { ask?: number }) {
  const { profile, loaded, save, clear } = useSchoolProfile();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<SchoolProfile>(EMPTY_PROFILE);
  const [logo, setLogo] = useState<CertImage | undefined>();
  const [signature, setSignature] = useState<CertImage | undefined>();
  const [status, setStatus] = useState<{ text: string; bad?: boolean }>({ text: '' });
  const [busy, setBusy] = useState(false);
  const nameRef = useRef<HTMLInputElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const id = useId();
  const saved = loaded && hasProfile(profile);

  // Start the form from what is saved whenever it opens.
  useEffect(() => {
    if (!open) return;
    setDraft(profile);
    setLogo(profileLogo(profile));
    setSignature(profileSignature(profile));
  }, [open, profile]);

  // A tool that cannot go on without the school's name opens the form and puts the cursor in it.
  useEffect(() => {
    if (!ask) return;
    setOpen(true);
    const t = window.setTimeout(() => {
      nameRef.current?.scrollIntoView({ block: 'center' });
      nameRef.current?.focus();
    }, 50);
    return () => window.clearTimeout(t);
  }, [ask]);

  const say = (text: string, bad = false) => {
    setStatus({ text, bad });
    window.setTimeout(() => setStatus({ text: '' }), 5000);
  };

  async function small(img: CertImage | undefined, have: string): Promise<{ src: string; aspect: number } | null> {
    if (!img) return { src: '', aspect: 0 };
    return img.src === have ? { src: img.src, aspect: img.aspect } : shrinkLogoForProfile(img.src);
  }

  async function onSave() {
    if (!draft.schoolName.trim()) {
      nameRef.current?.focus();
      return say('Type the school name first.', true);
    }
    setBusy(true);
    try {
      const l = await small(logo, profile.logo);
      const s = await small(signature, profile.signature);
      const note = l && s ? '' : ' One picture was too large to keep, so it was left out.';
      const next = cleanProfile({ ...draft, logo: l?.src ?? '', logoAspect: l?.aspect ?? 0, signature: s?.src ?? '', signatureAspect: s?.aspect ?? 0 });
      if (save(next)) {
        say(`Saved on this device. Every free tool will use it.${note}`);
        setOpen(false);
      } else say('This browser does not allow saving.', true);
    } catch {
      say('A picture could not be read. Try a PNG or JPG file.', true);
    } finally {
      setBusy(false);
    }
  }

  function onClear() {
    clear();
    setDraft(EMPTY_PROFILE);
    setLogo(undefined);
    setSignature(undefined);
    say('School details removed from this device.');
  }

  // To move the details to another computer.
  function saveFile() {
    downloadBlob(new Blob([JSON.stringify({ kind: FILE_KIND, version: 2, profile })], { type: 'application/json' }), safeFilename(`${profile.schoolName || 'school'} details`, 'json'));
  }
  async function openFile(file: File) {
    try {
      if (file.size > 8 * 1024 * 1024) throw new Error('large');
      const data = JSON.parse(await file.text());
      if (data?.kind !== FILE_KIND) throw new Error('other');
      // The first version kept the fields under "school" and the logo beside them.
      const p = cleanProfile(data.profile ?? { ...data.school, logo: data.logo?.src, logoAspect: data.logo?.aspect, signature: data.signature?.src, signatureAspect: data.signature?.aspect });
      setDraft(p);
      setLogo(profileLogo(p));
      setSignature(profileSignature(p));
      say('Opened. Check the details, then save.');
    } catch {
      say('That is not a school details file made here.', true);
    }
  }

  const field = (fid: ProfileFieldId) => {
    const f = PROFILE_FIELDS.find((x) => x.id === fid) as (typeof PROFILE_FIELDS)[number];
    return (
      <div key={f.id} className={`flex flex-col gap-1.5 ${f.id === 'schoolName' || f.id === 'address' ? 'sm:col-span-2' : ''}`}>
        <label htmlFor={`${id}-${f.id}`} className="text-sm font-medium text-slate">
          {f.label}
          {f.id === 'schoolName' && <span className="text-red-800"> *</span>}
        </label>
        <input
          ref={f.id === 'schoolName' ? nameRef : undefined}
          id={`${id}-${f.id}`}
          className={inputCls}
          maxLength={f.max}
          lang={f.id === 'schoolNameHi' ? 'hi' : undefined}
          autoComplete={f.id === 'email' ? 'email' : f.id === 'phone' ? 'tel' : 'off'}
          inputMode={f.id === 'phone' ? 'tel' : f.id === 'email' ? 'email' : undefined}
          value={draft[f.id]}
          onChange={(e) => setDraft((d) => ({ ...d, [f.id]: e.target.value }))}
        />
      </div>
    );
  };
  const rest = PROFILE_FIELDS.filter((f) => !FIRST.includes(f.id));

  return (
    <section aria-label="Your school" className="rounded-2xl border border-slate/10 bg-white px-4 py-2 print:hidden">
      <div className="flex min-h-[44px] items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          {saved && profile.logo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={profile.logo} alt="" className="h-8 w-8 shrink-0 object-contain" />
          ) : (
            <Icon name="school" className="h-5 w-5 shrink-0 text-royal-deep" />
          )}
          <span className={`min-w-0 flex-1 text-sm text-slate ${saved ? 'truncate' : ''}`}>
            {saved ? <b>{[profile.schoolName, profile.place].filter(Boolean).join(', ')}</b> : 'Add your school once. Every tool uses it.'}
          </span>
        </div>
        <button type="button" className="inline-flex min-h-[44px] shrink-0 items-center rounded-md px-2 text-sm font-bold text-royal-deep underline underline-offset-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-royal" aria-expanded={open} aria-controls={`${id}-form`} onClick={() => setOpen((o) => !o)}>
          {open ? 'Close' : saved ? 'Edit' : 'Add school'}
        </button>
      </div>

      {open && (
        <form id={`${id}-form`} className="flex flex-col gap-4 border-t border-slate/10 py-4" onSubmit={(e) => (e.preventDefault(), void onSave())} noValidate>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">{FIRST.map(field)}</div>
          <ImagePicker label="School logo" help="With no logo, your documents carry the school’s initials in a crest." value={logo} onChange={setLogo} whiteDefault />
          <MoreDetails label="Colour, signature, codes and contact">
            <ColourPicker value={draft.colour} onChange={(colour) => setDraft((d) => ({ ...d, colour }))} />
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">{rest.map((f) => field(f.id))}</div>
            <ImagePicker label="Signature" help="A photo of a signature on white paper works best. It is kept on this device with these details, so leave it out on a computer that others use." value={signature} whiteDefault onChange={setSignature} />
            <div className="flex flex-wrap gap-2">
              {saved && (
                <button type="button" className={btnQuiet} onClick={saveFile}>
                  Save these details as a file
                </button>
              )}
              <button type="button" className={btnQuiet} onClick={() => fileRef.current?.click()}>
                Open a details file
              </button>
              <input
                ref={fileRef}
                type="file"
                accept="application/json,.json"
                className="sr-only"
                tabIndex={-1}
                aria-hidden="true"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) void openFile(f);
                  e.target.value = '';
                }}
              />
            </div>
          </MoreDetails>
          <div className="flex flex-wrap items-center gap-2">
            <button type="submit" className={btnSolid} disabled={busy}>
              <Icon name="check" className="h-4 w-4" /> {busy ? 'Saving…' : 'Save on this device'}
            </button>
            {saved && (
              <button type="button" className={btnQuiet} onClick={onClear}>
                Remove saved details
              </button>
            )}
          </div>
          <p className="text-xs text-slate/70">Kept in this browser only. Nothing is sent to SchoolingRoot, and no student’s, parent’s or teacher’s details are saved here.</p>
        </form>
      )}
      <p role="status" className={`pb-2 text-sm font-semibold empty:hidden ${status.bad ? 'text-red-800' : 'text-emerald-text'}`}>
        {status.text}
      </p>
    </section>
  );
}

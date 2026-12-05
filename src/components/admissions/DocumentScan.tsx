'use client';

import { useState, type ChangeEvent, type ReactNode } from 'react';
import { useT } from '@/components/app-shell/LangContext';
import type { DocumentFields, DocumentKind } from '@/lib/admissions/document-fields';
import { IMAGE_PICK_ACCEPT, shrinkImage } from '@/lib/capture/image-shrink';
import type { MessageKey } from '@/lib/i18n';

// "Scan a document" on the admission form (C566). The office takes a photo of the child's document (or chooses one);
// the phone makes it a small JPEG (photo-shrink, which also drops the camera's EXIF) and sends it to
// POST /api/app/admissions/scan, which reads it and returns the fields. The form fills only its EMPTY fields from them
// and marks each "Filled from the photo: please check"; it never sends itself. The photo is not kept by the reading:
// `onRead` hands the small JPEG back so a form that can keep it (Admit) offers "Keep this document".
//
// Camera: an <input capture>, which the Android app opens through its own file chooser with no CAMERA permission of
// its own; "Choose a photo" opens the gallery.

export type ScanAnswer = { fields: DocumentFields; document: DocumentKind; source: 'ai' | 'ocr'; aadhaarNotCopied: boolean };
const ERRORS = ['no_file', 'too_large', 'too_many', 'not_a_page', 'too_small', 'unreadable', 'read_only', 'daily_limit'];
export const TAP = 'inline-flex min-h-[44px] cursor-pointer items-center justify-center rounded-md border border-slate/20 bg-white px-4 text-sm font-semibold text-slate';

// A field the photo filled: its own field, with the line that asks the office to check it.
export function Filled({ on, children }: { on: boolean; children: ReactNode }) {
  const { t } = useT();
  if (!on) return <>{children}</>;
  return (
    <div data-adm-filled className="flex flex-col gap-1 rounded-md bg-amber/10 p-1">
      {children}
      <p className="px-1 text-sm font-semibold text-amber-text">{t('adm.scan.check')}</p>
    </div>
  );
}

export function DocumentScan({ id, onRead, busy = false }: { id: string; onRead: (answer: ScanAnswer, photo: Blob) => string; busy?: boolean }) {
  const { t } = useT();
  const [reading, setReading] = useState(false);
  const [line, setLine] = useState<{ ok: boolean; text: string } | null>(null);

  async function picked(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setReading(true);
    setLine(null);
    try {
      let photo: Blob;
      try {
        photo = await shrinkImage(file);
      } catch {
        setLine({ ok: false, text: t('adm.scan.err.not_a_page') });
        return;
      }
      const form = new FormData();
      form.append('photo', new File([photo], 'document.jpg', { type: 'image/jpeg' }));
      const res = await fetch('/api/app/admissions/scan', { method: 'POST', body: form }).catch(() => null);
      const got = res ? ((await res.json().catch(() => null)) as (ScanAnswer & { error?: string }) | null) : null;
      if (!res?.ok || !got || !got.fields) {
        const code = String(got?.error ?? '');
        setLine({ ok: false, text: ERRORS.includes(code) ? t(`adm.scan.err.${code}` as MessageKey) : t('adm.scan.err.other') });
        return;
      }
      setLine({ ok: true, text: onRead(got, photo) });
    } finally {
      setReading(false);
    }
  }

  return (
    <section data-adm-scan className="flex flex-col gap-2 rounded-md border border-dashed border-slate/30 bg-off-white p-3">
      <h3 className="text-sm font-bold">{t('adm.scan.title')}</h3>
      <p className="text-sm">{t('adm.scan.how')}</p>
      <div className="flex flex-wrap gap-2">
        <label htmlFor={`${id}-camera`} className={`${TAP} ${reading || busy ? 'pointer-events-none opacity-60' : ''}`}>
          {t('adm.scan.take')}
        </label>
        <input id={`${id}-camera`} data-adm-scan-camera type="file" accept="image/*" capture="environment" className="sr-only" disabled={reading || busy} onChange={(e) => void picked(e)} />
        <label htmlFor={`${id}-gallery`} className={`${TAP} ${reading || busy ? 'pointer-events-none opacity-60' : ''}`}>
          {t('adm.scan.choose')}
        </label>
        <input id={`${id}-gallery`} data-adm-scan-gallery type="file" accept={IMAGE_PICK_ACCEPT} className="sr-only" disabled={reading || busy} onChange={(e) => void picked(e)} />
      </div>
      {reading && <p role="status" className="text-sm font-semibold">{t('adm.scan.reading')}</p>}
      {line && (
        <p role="status" data-adm-scan-line className={`whitespace-pre-line text-sm font-semibold ${line.ok ? 'text-slate' : 'text-red-800'}`}>
          {line.text}
        </p>
      )}
    </section>
  );
}

// What the scan says after filling: how many fields, the Aadhaar line, and nothing new when every field had a value.
export function scanSummary(t: (k: MessageKey, v?: Record<string, string | number>) => string, filled: number, answer: ScanAnswer): string {
  const lines = [filled > 0 ? t('adm.scan.filled', { count: filled }) : t('adm.scan.nothingNew')];
  if (answer.source === 'ocr') lines.push(t('adm.scan.ocrOnly'));
  if (answer.aadhaarNotCopied) lines.push(t('adm.scan.aadhaar'));
  return lines.join('\n');
}

'use client';

import { useEffect, useState, type ChangeEvent } from 'react';
import { useT } from '@/components/app-shell/LangContext';
import { cropPassport } from '@/lib/admissions/passport-photo';
import { IMAGE_PICK_ACCEPT, shrinkImage } from '@/lib/capture/image-shrink';
import { TAP } from './DocumentScan';

// "Student photo" on the Admit form (C566): the passport-size photo the ID card prints. Taken or chosen, cropped here
// to 35 × 45 (src/lib/admissions/passport-photo.ts) and kept in the page until Admit makes the student record; then it
// is saved as the record's student_photograph through the student documents route (its own checks). It is taken at
// Admit, not at the enquiry: a child's photo is not kept for a family that may never join.

export function StudentPhoto({ id, onChange, disabled = false }: { id: string; onChange: (photo: Blob | null) => void; disabled?: boolean }) {
  const { t } = useT();
  const [source, setSource] = useState<Blob | null>(null);
  const [shift, setShift] = useState(0);
  const [preview, setPreview] = useState<string | null>(null);
  const [problem, setProblem] = useState(false);

  // The crop is drawn again whenever the photo or its position changes; the page keeps the cropped JPEG only.
  useEffect(() => {
    let gone = false;
    let url: string | null = null;
    if (!source) {
      setPreview(null);
      onChange(null);
      return;
    }
    void (async () => {
      try {
        const cropped = await cropPassport(source, shift);
        if (gone) return;
        url = URL.createObjectURL(cropped);
        setPreview(url);
        setProblem(false);
        onChange(cropped);
      } catch {
        if (gone) return;
        setProblem(true);
        onChange(null);
      }
    })();
    return () => {
      gone = true;
      if (url) URL.revokeObjectURL(url);
    };
    // onChange is the parent's setter; the crop follows the photo and its position only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [source, shift]);

  async function picked(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setShift(0);
    // An iPhone's HEIC, or a picture the canvas cannot open as it is, goes through the shared shrink first.
    try {
      await createImageBitmap(file).then((b) => b.close());
      setSource(file);
    } catch {
      try {
        setSource(await shrinkImage(file));
      } catch {
        setProblem(true);
      }
    }
  }

  const off = disabled ? 'pointer-events-none opacity-60' : '';
  return (
    <section data-adm-photo className="flex flex-col gap-2 rounded-md border border-slate/10 p-3">
      <h3 className="text-sm font-bold">{t('adm.photo.title')}</h3>
      <p className="text-sm">{t('adm.photo.how')}</p>
      <div className="flex flex-wrap items-start gap-3">
        {preview && (
          // eslint-disable-next-line @next/next/no-img-element -- a local blob: preview, never a remote image
          <img src={preview} alt={t('adm.photo.preview')} data-adm-photo-preview width={105} height={135} className="h-[135px] w-[105px] rounded-md border border-slate/20 object-cover" />
        )}
        <div className="flex flex-wrap gap-2">
          <label htmlFor={`${id}-camera`} className={`${TAP} ${off}`}>{t(preview ? 'adm.photo.retake' : 'adm.photo.take')}</label>
          <input id={`${id}-camera`} data-adm-photo-camera type="file" accept="image/*" capture="user" className="sr-only" disabled={disabled} onChange={(e) => void picked(e)} />
          <label htmlFor={`${id}-gallery`} className={`${TAP} ${off}`}>{t('adm.photo.choose')}</label>
          <input id={`${id}-gallery`} data-adm-photo-gallery type="file" accept={IMAGE_PICK_ACCEPT} className="sr-only" disabled={disabled} onChange={(e) => void picked(e)} />
          {preview && (
            <>
              <button type="button" className={TAP} disabled={disabled || shift <= -1} onClick={() => setShift((s) => Math.max(-1, s - 0.5))}>{t('adm.photo.up')}</button>
              <button type="button" className={TAP} disabled={disabled || shift >= 1} onClick={() => setShift((s) => Math.min(1, s + 0.5))}>{t('adm.photo.down')}</button>
              <button type="button" className={TAP} disabled={disabled} onClick={() => setSource(null)}>{t('adm.photo.remove')}</button>
            </>
          )}
        </div>
      </div>
      {problem && <p role="alert" className="text-sm font-semibold text-red-800">{t('adm.photo.problem')}</p>}
    </section>
  );
}

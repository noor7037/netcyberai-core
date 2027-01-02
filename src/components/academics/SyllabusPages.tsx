'use client';

import { useT } from '@/components/app-shell/LangContext';
import { usePageShots, type Shot, type ShotRead } from '@/components/marking/page-shots';
import { Icon } from '@/components/visual/Icons';
import { joinPages, PAGES_MAX, type UploadChapter } from '@/lib/academics/syllabus-upload';
import { PICKER, PRIMARY, syllabusError, TAP } from './syllabus-parts';

// The pages of one class and subject's syllabus (C722), photographed or taken from a PDF and read one at a time.
// Nothing is kept: the pictures stay in this browser, and what was read goes to the list the person checks.

export function SyllabusPages({ classId, subjectId, onRead }: { classId: string; subjectId: string; onRead: (chapters: UploadChapter[]) => void }) {
  const { t, tCount, lang } = useT();
  const read = async (blob: Blob, at: number, before: readonly Shot<UploadChapter[]>[], total: number): Promise<ShotRead<UploadChapter[]>> => {
    const last = before[at - 1]?.page?.at(-1)?.title;
    const form = new FormData();
    form.append('page', blob, 'page.jpg');
    for (const [k, v] of Object.entries({ pageNo: at + 1, pages: total, classId, subjectId, ...(last ? { carry: last } : {}) })) form.append(k, String(v));
    const res = await fetch('/api/app/syllabus/upload/page', { method: 'POST', body: form }).catch(() => null);
    const body = await res?.json().catch(() => null);
    return res?.ok && Array.isArray(body?.chapters) ? { page: body.chapters } : { why: syllabusError({ t, lang }, res, body, 'c722.err.unread') };
  };
  const { shots, note, busy, unread, full, add, remove, again } = usePageShots<UploadChapter[]>({ max: PAGES_MAX, tooMany: t('chk.photo.most', { n: PAGES_MAX }), read });

  const found = shots.reduce((n, s) => n + (s.page?.length ?? 0), 0);
  const words = (s: Shot<UploadChapter[]>) =>
    s.state === 'waiting' ? t('chk.photo.waiting') : s.state === 'reading' ? t('chk.photo.reading') : s.state === 'failed' ? s.why : s.page?.length ? tCount('c722.photo.found', s.page.length) : t('c722.photo.none');
  const pick = (camera: boolean) => (
    <input
      type="file"
      accept={camera ? 'image/*' : 'image/*,application/pdf'}
      {...(camera ? { capture: 'environment' as const } : { multiple: true })}
      className="sr-only"
      onChange={(e) => {
        void add(e.target.files);
        e.target.value = '';
      }}
    />
  );

  return (
    <div data-syllabus-pages className="flex flex-col gap-3 text-sm text-slate">
      <p className="max-w-prose">{t('c722.photo.how')}</p>
      {shots.length > 0 && (
        <ol className="flex flex-col gap-2" aria-live="polite">
          {shots.map((s, i) => (
            <li key={s.key} data-shot={s.state} className={`flex items-center gap-3 rounded-lg border p-2 ${s.state === 'failed' ? 'border-red-800/30' : 'border-slate/10'}`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={s.url} alt="" className="h-16 w-12 shrink-0 rounded border border-slate/10 object-cover" />
              <div className="min-w-0 flex-1">
                <p className="font-semibold">{t('chk.photo.page', { n: i + 1 })}</p>
                <p className={`flex items-center gap-2 ${s.state === 'failed' ? 'text-red-800' : s.page?.length ? 'text-emerald-text' : 'text-slate/70'}`}>
                  {s.state === 'reading' && <span aria-hidden="true" className="h-2.5 w-2.5 shrink-0 rounded-full bg-royal motion-safe:animate-pulse" />}
                  {!!s.page?.length && <Icon name="check" className="h-4 w-4 shrink-0" aria-hidden="true" />}
                  {words(s)}
                </p>
              </div>
              {s.state === 'failed' && (
                <button type="button" className={TAP} onClick={() => again(s.key)}>
                  {t('chk.photo.again')}
                </button>
              )}
              {s.state !== 'reading' && (
                <button type="button" className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-md text-slate/70" aria-label={t('chk.photo.remove', { n: i + 1 })} onClick={() => remove(s.key)}>
                  <span aria-hidden="true" className="text-lg">×</span>
                </button>
              )}
            </li>
          ))}
        </ol>
      )}
      <div className="flex flex-wrap items-center gap-2">
        {!full && (
          <label data-syllabus-camera className={`${shots.length ? TAP : PRIMARY} ${PICKER}`}>
            {t(shots.length ? 'chk.photo.next' : 'c722.photo.take')}
            {pick(true)}
          </label>
        )}
        {!full && (
          <label data-syllabus-files className={`${TAP} ${PICKER}`}>
            {t('chk.photo.files')}
            {pick(false)}
          </label>
        )}
        {shots.length > 0 && (
          <button type="button" data-syllabus-read className={PRIMARY} disabled={busy || unread || found === 0} onClick={() => onRead(joinPages(shots.flatMap((s) => (s.page ? [s.page] : []))))}>
            {t(busy ? 'chk.photo.busy' : 'c722.photo.done')}
          </button>
        )}
      </div>
      {unread && <p role="status" className="font-semibold text-amber-text">{t('chk.photo.unread')}</p>}
      {note && <p role="status" className="rounded-md border border-amber/40 bg-amber/10 px-3 py-2 font-semibold text-amber-text">{note}</p>}
    </div>
  );
}

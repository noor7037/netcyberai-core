'use client';

import { useT } from '@/components/app-shell/LangContext';
import { PRIMARY, TAP } from '@/components/exams/SchemeParts';
import { Icon } from '@/components/visual/Icons';
import { PAPER_PAGES_MAX } from '@/lib/contracts/check-copies';
import { tCount } from '@/lib/i18n';
import type { PaperCarry } from '@/lib/ai/prompts/exams.read_question_paper/v1';
import { carryAfter, joinPages, type PaperPage, type PaperRead } from '@/lib/marking/question-paper';
import { errorWords } from './parts';
import { usePageShots, type Shot, type ShotRead } from './page-shots';

// The question paper's photos (C684), read a page at a time (page-shots.ts): what was read goes to the teacher's list to
// correct.

export function PaperPhotos({ onRead, onType, hidden = false }: { onRead: (read: PaperRead) => void; onType: () => void; hidden?: boolean }) {
  const { t, lang } = useT();
  const read = async (blob: Blob, at: number, before: readonly Shot<PaperPage>[], total: number): Promise<ShotRead<PaperPage>> => {
    let carry: PaperCarry | null = null;
    for (const b of before) if (b.page) carry = carryAfter(b.page, carry);
    const form = new FormData();
    form.append('page', blob, 'page.jpg');
    form.append('pageNo', String(at + 1));
    form.append('pages', String(total));
    if (carry) form.append('carry', JSON.stringify(carry));
    const res = await fetch('/api/app/marking/question-paper', { method: 'POST', body: form }).catch(() => null);
    const body = res ? ((await res.json().catch(() => null)) as (Record<string, unknown> & { page?: PaperPage }) | null) : null;
    return res?.ok && body?.page ? { page: body.page } : { why: errorWords(t, { status: res?.status ?? 0, body }, 'mk.err.paper_unread') };
  };
  const { shots, note, busy, unread, full, add, remove, again } = usePageShots<PaperPage>({ max: PAPER_PAGES_MAX, tooMany: t('chk.photo.most', { n: PAPER_PAGES_MAX }), read });

  const found = shots.reduce((n, s) => n + (s.page?.page === 'questions' ? s.page.questions.length : 0), 0);
  const words = (s: Shot<PaperPage>): string => {
    if (s.state === 'waiting') return t('chk.photo.waiting');
    if (s.state === 'reading') return t('chk.photo.reading');
    if (s.state === 'failed') return s.why;
    if (!s.page?.questions.length) return t('chk.photo.other');
    return tCount(lang, s.page.page === 'answers' ? 'chk.photo.answers' : 'chk.photo.found', s.page.questions.length);
  };
  const picker = 'cursor-pointer focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-royal';
  const pick = (id: string, camera: boolean) => (
    <input
      id={id}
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
    <div data-paper-photos className={hidden ? 'hidden' : 'flex flex-col gap-3'}>
      <p className="max-w-prose">{t('chk.photo.how')}</p>
      {shots.length > 0 && (
        <ol data-paper-shots className="flex flex-col gap-2" aria-live="polite">
          {shots.map((s, i) => (
            <li key={s.key} data-shot={s.state} className={`flex items-center gap-3 rounded-lg border p-2 ${s.state === 'failed' ? 'border-red-800/30' : 'border-slate/10'}`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={s.url} alt="" className="h-16 w-12 shrink-0 rounded border border-slate/10 object-cover" />
              <div className="min-w-0 flex-1">
                <p className="font-semibold">{t('chk.photo.page', { n: i + 1 })}</p>
                <p className={`flex items-center gap-2 ${s.state === 'failed' ? 'text-red-800' : s.state === 'read' && s.page?.questions.length ? 'text-emerald-text' : 'text-slate/70'}`}>
                  {s.state === 'reading' && <span aria-hidden="true" className="h-2.5 w-2.5 shrink-0 rounded-full bg-royal motion-safe:animate-pulse" />}
                  {s.state === 'read' && !!s.page?.questions.length && <Icon name="check" className="h-4 w-4 shrink-0" aria-hidden="true" />}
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
          <label data-paper-camera className={`${shots.length ? TAP : PRIMARY} ${picker}`}>
            {shots.length ? t('chk.photo.next') : t('chk.photo.take')}
            {pick('chk-camera', true)}
          </label>
        )}
        {!full && (
          <label data-paper-files className={`${TAP} ${picker}`}>
            {t('chk.photo.files')}
            {pick('chk-files', false)}
          </label>
        )}
        {shots.length > 0 && (
          <button type="button" data-paper-done className={PRIMARY} disabled={busy || unread || found === 0} onClick={() => onRead(joinPages(shots.flatMap((s) => (s.page ? [s.page] : []))))}>
            {busy ? t('chk.photo.busy') : t('chk.photo.done')}
          </button>
        )}
      </div>
      {unread && <p role="status" data-paper-unread className="font-semibold text-amber-text">{t('chk.photo.unread')}</p>}
      {note && <p role="status" data-paper-note className="rounded-md border border-amber/40 bg-amber/10 px-3 py-2 font-semibold text-amber-text">{note}</p>}
      <p className="text-slate/70">{t('chk.photo.key')}</p>
      <button type="button" data-paper-type className="inline-flex min-h-[44px] items-center self-start font-semibold text-sapphire underline" onClick={onType}>{t('chk.photo.type')}</button>
    </div>
  );
}

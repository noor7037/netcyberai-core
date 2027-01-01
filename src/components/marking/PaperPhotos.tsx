'use client';

import { useEffect, useRef, useState } from 'react';
import { useT } from '@/components/app-shell/LangContext';
import { PRIMARY, TAP } from '@/components/exams/SchemeParts';
import { Icon } from '@/components/visual/Icons';
import { PAPER_PAGES_MAX } from '@/lib/contracts/check-copies';
import { isMessageKey, tCount } from '@/lib/i18n';
import type { PaperCarry } from '@/lib/ai/prompts/exams.read_question_paper/v1';
import { carryAfter, joinPages, type PaperPage, type PaperRead } from '@/lib/marking/question-paper';
import { FileFailure } from '@/lib/marking/upload-run';
import { errorWords } from './parts';
import { openFile } from './render-pages';

// The question paper's photos (C684). A page is read as soon as it is taken, so the first is done while the teacher
// takes the next; pages are read in order, because each is told what the one before ended with. Nothing is kept: the
// pictures stay in this browser, and what was read goes to the teacher's list to correct.

type Shot = { key: number; url: string; blob: Blob; state: 'waiting' | 'reading' | 'read' | 'failed'; page: PaperPage | null; why: string };

export function PaperPhotos({ onRead, onType, hidden = false }: { onRead: (read: PaperRead) => void; onType: () => void; hidden?: boolean }) {
  const { t, lang } = useT();
  const [shots, setShots] = useState<Shot[]>([]);
  const [note, setNote] = useState('');
  const [opening, setOpening] = useState(false);
  const list = useRef<Shot[]>([]);
  const running = useRef(false);
  const gone = useRef(false);
  const counter = useRef(0);

  useEffect(() => {
    gone.current = false;
    return () => {
      gone.current = true;
      for (const s of list.current) URL.revokeObjectURL(s.url);
    };
  }, []);

  const show = () => {
    if (!gone.current) setShots([...list.current]);
  };
  const change = (key: number, patch: Partial<Shot>) => {
    list.current = list.current.map((s) => (s.key === key ? { ...s, ...patch } : s));
    show();
  };

  const read = async (shot: Shot, at: number): Promise<void> => {
    change(shot.key, { state: 'reading', why: '' });
    let carry: PaperCarry | null = null;
    for (const before of list.current.slice(0, at)) if (before.page) carry = carryAfter(before.page, carry);
    const form = new FormData();
    form.append('page', shot.blob, 'page.jpg');
    form.append('pageNo', String(at + 1));
    form.append('pages', String(list.current.length));
    if (carry) form.append('carry', JSON.stringify(carry));
    const res = await fetch('/api/app/marking/question-paper', { method: 'POST', body: form }).catch(() => null);
    const body = res ? ((await res.json().catch(() => null)) as (Record<string, unknown> & { page?: PaperPage }) | null) : null;
    if (res?.ok && body?.page) change(shot.key, { state: 'read', page: body.page });
    else change(shot.key, { state: 'failed', page: null, why: errorWords(t, { status: res?.status ?? 0, body }, 'mk.err.paper_unread') });
  };
  const run = async () => {
    if (running.current) return;
    running.current = true;
    try {
      for (;;) {
        const at = list.current.findIndex((s) => s.state === 'waiting');
        if (at < 0 || gone.current) break;
        await read(list.current[at], at);
      }
    } finally {
      running.current = false;
    }
  };

  const add = async (files: FileList | null) => {
    const chosen = Array.from(files ?? []);
    if (!chosen.length) return;
    setNote('');
    setOpening(true);
    try {
      for (const file of chosen) {
        const opened = await openFile(file);
        try {
          for await (const { blob } of opened.pages) {
            if (gone.current) return;
            if (list.current.length >= PAPER_PAGES_MAX) {
              setNote(t('chk.photo.most', { n: PAPER_PAGES_MAX }));
              return;
            }
            list.current = [...list.current, { key: (counter.current += 1), url: URL.createObjectURL(blob), blob, state: 'waiting', page: null, why: '' }];
            show();
            void run();
          }
        } finally {
          opened.close();
        }
      }
    } catch (err) {
      const key = `mk.up.err.${err instanceof FileFailure ? err.problem : 'unreadable'}`;
      setNote(t(isMessageKey(key) ? key : 'mk.up.err.unreadable'));
    } finally {
      if (!gone.current) setOpening(false);
    }
  };
  const remove = (key: number) => {
    const shot = list.current.find((s) => s.key === key);
    if (shot) URL.revokeObjectURL(shot.url);
    list.current = list.current.filter((s) => s.key !== key);
    show();
  };

  const busy = opening || shots.some((s) => s.state === 'waiting' || s.state === 'reading');
  const found = shots.reduce((n, s) => n + (s.page?.page === 'questions' ? s.page.questions.length : 0), 0);
  const unread = !busy && shots.some((s) => s.state === 'failed');
  const full = shots.length >= PAPER_PAGES_MAX;
  const words = (s: Shot): string => {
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
                <button
                  type="button"
                  className={TAP}
                  onClick={() => {
                    change(s.key, { state: 'waiting', why: '' });
                    void run();
                  }}
                >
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
          <button type="button" data-paper-done className={PRIMARY} disabled={busy || unread || found === 0} onClick={() => onRead(joinPages(list.current.flatMap((s) => (s.page ? [s.page] : []))))}>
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

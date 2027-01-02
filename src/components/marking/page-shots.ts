import { useEffect, useRef, useState } from 'react';
import { useT } from '@/components/app-shell/LangContext';
import { isMessageKey } from '@/lib/i18n';
import { FileFailure } from '@/lib/marking/upload-run';
import { openFile } from './render-pages';

// Pages photographed (or taken from a PDF) and read one at a time (C684's question papers; C722's school syllabus). A
// page is read as soon as it is taken, so the first is done while the person takes the next; pages are read in order,
// because each is told what the one before ended with. Nothing is kept: the pictures stay in this browser.

export type Shot<P> = { key: number; url: string; blob: Blob; state: 'waiting' | 'reading' | 'read' | 'failed'; page: P | null; why: string };
export type ShotRead<P> = { page: P } | { why: string };

// `read` sends one page: its picture, its place (from 0), the pages before it and how many there are.
export function usePageShots<P>({ max, tooMany, read }: { max: number; tooMany: string; read: (blob: Blob, at: number, before: readonly Shot<P>[], total: number) => Promise<ShotRead<P>> }) {
  const { t } = useT();
  const [shots, setShots] = useState<Shot<P>[]>([]);
  const [note, setNote] = useState('');
  const [opening, setOpening] = useState(false);
  const list = useRef<Shot<P>[]>([]);
  const running = useRef(false);
  const gone = useRef(false);
  const counter = useRef(0);
  const send = useRef(read);
  send.current = read;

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
  const change = (key: number, patch: Partial<Shot<P>>) => {
    list.current = list.current.map((s) => (s.key === key ? { ...s, ...patch } : s));
    show();
  };

  const run = async () => {
    if (running.current) return;
    running.current = true;
    try {
      for (;;) {
        const at = list.current.findIndex((s) => s.state === 'waiting');
        if (at < 0 || gone.current) break;
        const shot = list.current[at];
        change(shot.key, { state: 'reading', why: '' });
        const got = await send.current(shot.blob, at, list.current.slice(0, at), list.current.length);
        change(shot.key, 'page' in got ? { state: 'read', page: got.page } : { state: 'failed', page: null, why: got.why });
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
            if (list.current.length >= max) {
              setNote(tooMany);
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
  const again = (key: number) => {
    change(key, { state: 'waiting', why: '' });
    void run();
  };

  const busy = opening || shots.some((s) => s.state === 'waiting' || s.state === 'reading');
  return { shots, note, busy, unread: !busy && shots.some((s) => s.state === 'failed'), full: shots.length >= max, add, remove, again };
}

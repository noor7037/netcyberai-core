import { explainError, isErrorRule } from '@/lib/errors/catalogue';
import { isMessageKey, type Lang, type MessageKey } from '@/lib/i18n';

// The buttons of a syllabus upload, and the ring a picker's hidden file field shows on its label.
export const TAP = 'inline-flex min-h-[44px] items-center justify-center gap-2 rounded-md border border-slate/20 bg-white px-4 text-sm font-semibold text-slate disabled:opacity-60';
export const PRIMARY = 'inline-flex min-h-[44px] items-center justify-center gap-2 rounded-md bg-sapphire px-5 text-sm font-semibold text-white disabled:opacity-60';
export const PICKER = 'cursor-pointer focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-royal';

// What went wrong with a syllabus upload (C722), in the person's words: the server's code when the app has a line for
// it (its own, or the page picture's), a lost network, a rule every screen shares (signed out, the account read-only,
// the part switched off), or the fallback.
export function syllabusError({ t, lang }: { t: (key: MessageKey) => string; lang: Lang }, res: Response | null, body: { code?: unknown } | null, fallback: MessageKey = 'c722.err.other'): string {
  if (!res) return t('c722.err.network');
  for (const key of [`c722.err.${body?.code}`, `mk.err.${body?.code}`]) if (isMessageKey(key)) return t(key);
  return isErrorRule(body?.code) || res.status === 401 ? explainError(body, t(fallback), lang, res.status) : t(fallback);
}

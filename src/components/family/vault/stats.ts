import { subjectColor } from '@/lib/design-tokens';

// The Learning Vault's numbers, all computed from the conversations the page already loads. Nothing here is invented:
// a question is a child turn, a day is a calendar day (India time) on which a kept question was asked.

export type VaultConversationData = { conversationId: string; subject: string; subjectName: string; turns: number; files: number; lastAt: string; removed: boolean; summary: string | null; questions: { text: string; at: string }[] };
export type VaultChildData = { childId: string; firstName: string; conversations: VaultConversationData[] };

// Colours follow this order, so a subject keeps its colour from one visit to the next. Others come after, by name.
const SUBJECT_ORDER = ['mathematics', 'science', 'evs', 'social_science', 'english', 'hindi', 'sanskrit', 'physics', 'chemistry', 'biology', 'accountancy', 'business_studies'];

export const subjectIndex = (subject: string): number => {
  const known = SUBJECT_ORDER.indexOf(subject);
  if (known >= 0) return known;
  let h = 0;
  for (const ch of subject) h = (h * 31 + ch.charCodeAt(0)) % 997;
  return SUBJECT_ORDER.length + h;
};
export const colorOfSubject = (subject: string): string => subjectColor(subjectIndex(subject));

export const dayKey = (at: string | Date): string => new Date(at).toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });

// The seven day keys ending on `today` (a day key), oldest first.
export function lastDays(today: string, count = 7): string[] {
  const end = new Date(`${today}T12:00:00Z`).getTime();
  return Array.from({ length: count }, (_, i) => new Date(end - (count - 1 - i) * 86400000).toISOString().slice(0, 10));
}

export type SubjectTotal = { subject: string; name: string; turns: number; files: number };
export type Overview = { questions: number; files: number; daysActive: number; subjects: SubjectTotal[]; days: { key: string; count: number }[] };

export function overview(children: VaultChildData[], today: string): Overview {
  const subjects = new Map<string, SubjectTotal>();
  const active = new Set<string>();
  const perDay = new Map<string, number>();
  let questions = 0;
  let files = 0;
  for (const c of children) {
    for (const v of c.conversations) {
      questions += v.turns;
      files += v.files;
      const s = subjects.get(v.subject) ?? { subject: v.subject, name: v.subjectName, turns: 0, files: 0 };
      s.turns += v.turns;
      s.files += v.files;
      subjects.set(v.subject, s);
      for (const q of v.questions) {
        const k = dayKey(q.at);
        active.add(k);
        perDay.set(k, (perDay.get(k) ?? 0) + 1);
      }
    }
  }
  return {
    questions,
    files,
    daysActive: active.size,
    subjects: [...subjects.values()].sort((a, b) => subjectIndex(a.subject) - subjectIndex(b.subject)),
    days: lastDays(today).map((key) => ({ key, count: perDay.get(key) ?? 0 })),
  };
}

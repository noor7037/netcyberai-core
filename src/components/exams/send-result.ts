import { t as tIn } from '@/lib/i18n';
import { makeFittedCheckedPdf, pageFrom, type CheckedPdfInput } from '@/lib/marking/checked-pdf';
import type { TellParents } from '@/lib/marking/result-send';

// Telling the parents of a published class, from this browser (C351, C366; one place since C688, for the class result
// and for "Publish and tell parents"): first the PDF of each child the preview marks 'make', one child at a time,
// drawn here and handed in; then one request that queues the messages through the send-gate's outbox. A child whose
// PDF could not be made is sent the link only. Nothing is sent twice: the server keeps one message per child, guardian
// and publication.

// The pictures of the checked pages, through the office's own route, which checks who asks every time.
const officePage = pageFrom((pageId) => `/api/app/marking/pages/${pageId}`);

export const classUrl = (examId: string, classId: string) => `/api/app/exams/${examId}/classes/${classId}`;

// One child's PDF: read, drawn here, handed in. False when any step did not work (the child gets the link only).
async function keepPdf(url: string, studentId: string): Promise<boolean> {
  const at = `${url}/tell-parents/pdf?studentId=${encodeURIComponent(studentId)}`;
  const res = await fetch(at, { cache: 'no-store' }).catch(() => null);
  const input = res?.ok ? ((await res.json().catch(() => null)) as CheckedPdfInput | null) : null;
  if (!input) return false;
  const made = await makeFittedCheckedPdf(input, (key, params) => tIn(input.lang, key, params), officePage).catch(() => null);
  if (!made) return false;
  const kept = await fetch(at, { method: 'POST', headers: { 'content-type': 'application/pdf' }, body: made.blob }).catch(() => null);
  return Boolean(kept?.ok);
}

export type SentResult = { queued: number; first?: boolean };

// `data`: the preview already on the screen; without it, it is read here. `to`: 'outputs' also records that the class's
// reports were made and told. `sent` is null when the server did not take the request, and when who to tell could not be
// read: nothing is sent then, because a child told without their checked sheets cannot be sent them afterwards.
export async function sendResult({ examId, classId, data, to, onPdf }: { examId: string; classId: string; data?: TellParents | null; to: 'outputs' | 'tell-parents'; onPdf: (at: { done: number; total: number } | null) => void }): Promise<{ sent: SentResult | null; pdfFailed: number }> {
  const url = classUrl(examId, classId);
  let preview = data ?? null;
  if (!preview) {
    const res = await fetch(`${url}/tell-parents`, { cache: 'no-store' }).catch(() => null);
    preview = res?.ok ? ((await res.json().catch(() => null)) as TellParents | null) : null;
    if (!preview) return { sent: null, pdfFailed: 0 };
  }
  const toMake = preview.pdf.on ? preview.children.filter((c) => !c.sent && c.pdf === 'make' && c.guardians.some((g) => g.will)) : [];
  let pdfFailed = 0;
  for (let i = 0; i < toMake.length; i++) {
    onPdf({ done: i, total: toMake.length });
    if (!(await keepPdf(url, toMake[i].studentId))) pdfFailed += 1;
  }
  onPdf(null);
  const res = await fetch(`${url}/${to}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' }).catch(() => null);
  return { sent: res?.ok ? ((await res.json().catch(() => null)) as SentResult | null) : null, pdfFailed };
}

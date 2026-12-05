import type { PoolClient } from 'pg';
import { activePromptVersion, prepareText, type AiRefusal, type ChatImage } from '@/lib/ai/platform';
import { documentReadPrompt } from '@/lib/ai/prompts/admissions.document_read';
import { writeAuditLog } from '@/lib/audit/log';
import type { StaffRole } from '@/lib/auth/types';
import type { OcrResult } from '@/lib/capture/ocr';
import { loadEntitlements } from '@/lib/frameworks/entitlements';
import { hasAadhaarNumber } from '@/lib/privacy/aadhaar';
import { readsAsAadhaarCard } from '@/lib/privacy/upload-check';
import { indiaDate } from '@/lib/time/india';
import { EMPTY_FIELDS, fieldCount, fieldsFromOcrText, parseDocumentAnswer, type DocumentFields, type DocumentKind, type ReadFields } from './document-fields';
import { ADMISSIONS_OFFICE } from './admissions';

// The server side of "Scan a document" on the admission form (C566). One photo, already checked by the route (a JPEG
// or PNG by its own first bytes, its camera metadata stripped):
//   1. the school may read now (its account is not read-only; its daily number of reads is not used up);
//   2. the capture OCR (tesseract, on this server) reads the photo first. When its words read as an Aadhaar card or
//      show an Aadhaar number, the photo is NOT sent to any AI service: the fields come from the OCR only;
//   3. otherwise the AI gateway reads it through the admissions.document_read profile (its chain, the minors check, the
//      kill switch, the metering and the ledger: the platform's normal path); when no AI is set up, the call fails or
//      the answer is not JSON, the OCR's text is used instead;
//   4. every field is cleaned and stripped of any Aadhaar-like number (document-fields.ts), and one audit row of codes
//      and counts is written: never a word of the document.
// Nothing of the document is stored here and none of its words reach a log. The photo is kept only when the office
// chooses "Keep this document" after Admit, through the student documents route (its own Aadhaar check).

// The host refuses a body over 4.5 MB; the form sends a JPEG it made, a few hundred KB.
export const SCAN_MAX_BYTES = 4_000_000;
// Reads a school may ask for in an India day: a cost guard (an admission season brings a few documents per child).
export const SCAN_DAILY_READS = 200;
export const SCAN_EVENT = 'admissions.document_read';
// The OCR's first look must not hold the office for long; a read past this is treated as "not read".
export const SCAN_OCR_MS = 25_000;

export type ScanActor = { schoolId: string; userId: string; role: StaffRole };
export type ScanSource = 'ai' | 'ocr';
export type ScanResult =
  | { ok: true; fields: DocumentFields; document: DocumentKind; source: ScanSource; aadhaarNotCopied: boolean }
  | { ok: false; reason: 'not_allowed' | 'read_only' | 'daily_limit' | 'unreadable' };
type Tenant = <T>(fn: (db: PoolClient) => Promise<T>) => Promise<T>;
export type ScanOcr = (image: Buffer, signal?: AbortSignal) => Promise<OcrResult>;

// The capture OCR, loaded only when a photo is read (tesseract is large).
const captureOcr: ScanOcr = async (image, signal) => (await import('@/lib/capture/ocr')).runOcr(image, signal);

async function ocrWithin(ocr: ScanOcr, image: Buffer, ms: number): Promise<string | null> {
  const stop = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      ocr(image, stop.signal).then((r) => r.rawText ?? ''),
      new Promise<null>((resolve) => {
        timer = setTimeout(() => {
          stop.abort();
          resolve(null);
        }, ms);
      }),
    ]);
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

// Reads the school asked for since the start of today in India (the audit rows, which carry counts only).
async function readsToday(db: PoolClient, schoolId: string): Promise<number> {
  const { rows } = await db.query(
    `select count(*)::int as n from audit_log
      where school_id = $1 and event_action = $2 and occurred_at >= (date_trunc('day', now() at time zone 'Asia/Kolkata') at time zone 'Asia/Kolkata')`,
    [schoolId, SCAN_EVENT]
  );
  return Number(rows[0]?.n ?? 0);
}

export async function readAdmissionDocument(
  tenant: Tenant,
  actor: ScanActor,
  image: ChatImage,
  opts: { ocr?: ScanOcr; today?: string; ocrMs?: number } = {}
): Promise<ScanResult> {
  if (!ADMISSIONS_OFFICE.includes(actor.role)) return { ok: false, reason: 'not_allowed' };
  const today = opts.today ?? indiaDate();
  const may = await tenant(async (db) => {
    const entitlements = await loadEntitlements(db, actor.schoolId);
    if (entitlements.accessMode !== 'full' && entitlements.accessMode !== 'grace') return 'read_only' as const;
    if ((await readsToday(db, actor.schoolId)) >= SCAN_DAILY_READS) return 'daily_limit' as const;
    return null;
  });
  if (may) return { ok: false, reason: may };

  // 2. The server's own first look. Its text stays in this function: it is never logged or returned.
  const bytes = Buffer.from(image.base64, 'base64');
  const ocrText = await ocrWithin(opts.ocr ?? captureOcr, bytes, opts.ocrMs ?? SCAN_OCR_MS);
  const aadhaarCard = ocrText !== null && (readsAsAadhaarCard(ocrText) || hasAadhaarNumber(ocrText));

  // 3. The AI gateway, only for a photo the server's own look read and found not to be an Aadhaar card. When that look
  //    failed or ran out of time, the photo is not sent at all (fail closed, C566 review): an unchecked Aadhaar card
  //    must never reach a vendor.
  const unchecked = ocrText === null;
  let read: ReadFields | null = null;
  let source: ScanSource = 'ocr';
  let ai: { code: 'read' | 'not_json' | 'failed' | AiRefusal | 'skipped_aadhaar'; provider: string | null; model: string | null } = { code: 'skipped_aadhaar', provider: null, model: null };
  let record: ((db: PoolClient) => Promise<void>) | null = null;
  if (!aadhaarCard && !unchecked) {
    const day = today;
    const prepared = await tenant(async (db) => {
      const prompt = documentReadPrompt(await activePromptVersion(db, 'admissions.document_read'));
      return prepareText(db, { accountId: actor.schoolId, childFirstNames: [], day }, 'admissions.document_read', {
        system: prompt.system(),
        messages: [{ role: 'user', content: prompt.user(), images: [image] }],
        responseFormat: 'json',
        maxTokens: 1200,
        temperature: 0,
      });
    });
    if (!prepared.ok) ai = { code: prepared.reason, provider: null, model: null };
    else {
      const sent = await prepared.text.send();
      record = sent.record;
      if (!sent.result.ok) ai = { code: 'failed', provider: null, model: null };
      else {
        read = parseDocumentAnswer(sent.result.text, today);
        ai = { code: read ? 'read' : 'not_json', provider: sent.result.provider, model: sent.result.model };
        if (read) source = 'ai';
      }
    }
  }
  // The fallback: the OCR's labelled lines (English only).
  if (!read && ocrText) read = fieldsFromOcrText(ocrText, today);
  const found = read ? fieldCount(read.fields) : 0;
  const aadhaarNotCopied = aadhaarCard || Boolean(read?.aadhaarStripped) || read?.document === 'aadhaar_card';
  const document: DocumentKind = aadhaarCard ? 'aadhaar_card' : (read?.document ?? 'other');

  // 4. The metering (when the AI was asked) and one audit row of codes and counts.
  await tenant(async (db) => {
    if (record) await record(db);
    await writeAuditLog(db, {
      schoolId: actor.schoolId,
      actorUserId: actor.userId,
      actorRole: actor.role,
      eventAction: SCAN_EVENT,
      targetType: 'admission_document',
      afterState: { source: found > 0 ? source : 'none', ai: ai.code, fields: found, document, numberLeftOut: Boolean(aadhaarNotCopied), provider: ai.provider, model: ai.model },
    });
  });
  if (!read || found === 0) return aadhaarNotCopied ? { ok: true, fields: read?.fields ?? { ...EMPTY_FIELDS, phones: [] }, document, source, aadhaarNotCopied } : { ok: false, reason: 'unreadable' };
  return { ok: true, fields: read.fields, document, source, aadhaarNotCopied };
}

import type { DirectUploadStorage } from '@/lib/storage/file-storage';
import { tutorPendingKey } from './tutor';

type TutorFileType = Parameters<typeof tutorPendingKey>[2];

// The daily removal of a child's raw tutor chat (C652, Decision Log C645): turns older than CHAT_KEEP_DAYS go, with their
// files. Progress, checked answers and each chat's short summary stay (src/lib/family/tutor.ts, the Learning Vault).
//
// The order keeps a retry safe and leaves nothing behind:
//   1. ask for a bounded batch of turns that have files (family.chat_retention_files),
//   2. remove those files from the private bucket, turn by turn,
//   3. only then remove the turns of the batch (the rows of their files go with them).
// A turn whose files could not be removed stays for the next run, and the files phase stops there; turns with no file
// still go. Then the chat's title (the child's own words) is cleared once its last turn is gone, in the same functions
// (supabase/migrations/20261220100000_c652_chat_retention.sql). Files kept for a chapter test belong to no turn and are
// never listed. Nothing a child wrote, no name and no storage key is logged: counts only.

export const CHAT_RETENTION_JOB = 'family.chat_retention';
export const CHAT_KEEP_DAYS = 90;
export const FILE_BATCH = 100;
export const FILE_ROUNDS = 50;
export const PLAIN_BATCH = 1000;
export const PLAIN_ROUNDS = 50;

type Db = { query: (sql: string, params?: unknown[]) => Promise<{ rows: Record<string, unknown>[] }> };
type Platform = <T>(fn: (db: Db) => Promise<T>) => Promise<T>;

export type RetentionCounts = { turns: number; filesTurns: number; deferred: boolean };

export async function removeOldChats(deps: { platform: Platform; storage: DirectUploadStorage; storageWorks?: () => Promise<boolean>; now?: () => Date }): Promise<RetentionCounts> {
  const now = (deps.now ?? (() => new Date()))();
  let turns = 0;
  let filesTurns = 0;
  let deferred = false;
  if (!deps.storageWorks || (await deps.storageWorks())) {
    for (let round = 0; round < FILE_ROUNDS && !deferred; round++) {
      const batch = await deps.platform(async (db) => (await db.query(`select message_id, account_id, attachment_id, mime, storage_key from family.chat_retention_files($1::timestamptz, $2::int, $3::int)`, [now, CHAT_KEEP_DAYS, FILE_BATCH])).rows);
      if (batch.length === 0) break;
      const order: string[] = [];
      const keys = new Map<string, string[]>();
      for (const r of batch) {
        const id = String(r.message_id);
        if (!keys.has(id)) {
          keys.set(id, []);
          order.push(id);
        }
        keys.get(id)!.push(String(r.storage_key), tutorPendingKey(String(r.account_id), String(r.attachment_id), r.mime as TutorFileType));
      }
      const done: string[] = [];
      for (const id of order) {
        try {
          for (const key of keys.get(id)!) await deps.storage.remove(key);
          done.push(id);
        } catch {
          deferred = true;
          break;
        }
      }
      if (done.length > 0) {
        const n = await deps.platform(async (db) => Number((await db.query(`select family.chat_retention_remove_turns($1::timestamptz, $2::int, $3::uuid[]) as n`, [now, CHAT_KEEP_DAYS, done])).rows[0]?.n ?? 0));
        turns += n;
        filesTurns += n;
      }
      if (done.length === 0) break;
    }
  } else {
    deferred = true;
  }
  for (let round = 0; round < PLAIN_ROUNDS; round++) {
    const n = await deps.platform(async (db) => Number((await db.query(`select family.chat_retention_remove_plain($1::timestamptz, $2::int, $3::int) as n`, [now, CHAT_KEEP_DAYS, PLAIN_BATCH])).rows[0]?.n ?? 0));
    turns += n;
    if (n < PLAIN_BATCH) break;
  }
  return { turns, filesTurns, deferred };
}

// The job: the runner passes nothing it needs (the payload's day only keys the queue). `note` takes the counts for the log.
export function chatRetentionHandler(deps: { platform: Platform; storage: DirectUploadStorage; storageWorks?: () => Promise<boolean>; now?: () => Date; note?: (counts: RetentionCounts) => void }) {
  return async (): Promise<void> => {
    deps.note?.(await removeOldChats(deps));
  };
}

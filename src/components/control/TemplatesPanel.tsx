'use client';

import { codeWords } from './code-words';
import { useCallback, useEffect, useState } from 'react';
import { useWords } from '@/components/app-shell/Words';
import { InfoTip } from '@/components/app-ui/InfoTip';
import { ConsoleTabs, Panel, StatStrip, StatusChip, type Stat, type Tone } from '@/components/control/console/Console';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import type { MessageKey } from '@/lib/i18n';

// Control → WhatsApp templates (docs/25 slice 7c, C184): every version's exact words, our approval, and Meta's.
// The words come from the code; this screen never edits them. New words are a new version, written in code.

type Row = { id: string; name: string; version: number; language: 'en' | 'hi'; body: string | null; variables: string[]; category: string; staleAfterMinutes: number | null; status: 'approved' | 'pending' | 'rejected'; approvedByName: string | null; approvedAt: string | null; metaStatus: string; metaTemplateId: string | null; inCode: boolean; sendsNow: boolean; wordingReviewed?: boolean; wordingReviewedNote?: string | null; header?: 'document' | null };
const META = ['not_submitted', 'pending', 'approved', 'rejected', 'paused'] as const;
const TAP = 'min-h-[44px] rounded-md border border-slate/20 px-4 text-sm font-semibold text-slate disabled:opacity-60';
const PRIMARY = 'min-h-[44px] rounded-md bg-sapphire px-5 text-sm font-semibold text-white disabled:opacity-60';
const OURS: Record<Row['status'], Tone> = { approved: 'ok', pending: 'watch', rejected: 'fault' };
const META_TONE = (m: string): Tone => (m === 'approved' ? 'ok' : m === 'rejected' || m === 'paused' ? 'fault' : m === 'pending' ? 'watch' : 'off');

// The two views of this page (?tab=): the WhatsApp templates and the emails. Each draws the strip and the tabs, so
// they read the same on both.
export function TemplateTabs({ active, label }: { active: 'whatsapp' | 'email'; label: (k: MessageKey) => string }) {
  return <ConsoleTabs tabs={[{ id: 'whatsapp', label: label('tpl.c576.tab.whatsapp') }, { id: 'email', label: label('tpl.c576.tab.email') }]} active={active} base="/control/templates" label={label('tpl.c576.tabs.aria')} />;
}

export function TemplatesPanel() {
  const { t, lang } = useWords();
  const [rows, setRows] = useState<Row[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [meta, setMeta] = useState<{ id: string; status: string; metaId: string } | null>(null);
  const [review, setReview] = useState<{ id: string; note: string } | null>(null);

  const load = useCallback(async () => {
    const res = await fetch('/api/control/templates').catch(() => null);
    const body = res?.ok ? await res.json().catch(() => null) : null;
    setRows(body?.templates ?? []);
  }, []);
  useEffect(() => {
    void load();
  }, [load]);

  async function post(body: Record<string, unknown>, done: (answer: Record<string, unknown>) => string) {
    setBusy(true);
    const res = await fetch('/api/control/templates', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).catch(() => null);
    const answer = (await res?.json().catch(() => null)) ?? {};
    setBusy(false);
    setNote(res?.ok ? done(answer) : failed(answer));
    setMeta(null);
    setReview(null);
    void load();
  }

  // What went wrong, in words: Meta's own answer when Meta refused.
  function failed(answer: Record<string, unknown>): string {
    const code = answer.code;
    if (code === 'meta' && typeof answer.message === 'string') return t('tpl.bad.meta', { message: answer.message });
    if (code === 'no_account' || code === 'no_encryption_key') return t('tpl.bad.noAccount');
    if (code === 'other_version') return t('tpl.bad.otherVersion');
    if (code === 'not_approved' || code === 'not_reviewed' || code === 'category' || code === 'already' || code === 'no_words' || code === 'no_example') return t('tpl.bad.notReady');
    return t(code === 'not_in_code' ? 'tpl.bad.notInCode' : code === 'meta_id' ? 'tpl.bad.metaId' : 'tpl.bad');
  }
  const refreshed = (a: Record<string, unknown>) => {
    const other = Array.isArray(a.otherWords) ? (a.otherWords as string[]) : [];
    const said = t('tpl.refreshed', { found: Number(a.found ?? 0), changed: Number(a.changed ?? 0) });
    return other.length ? `${said} ${t('tpl.refreshed.other', { names: other.join(', ') })}` : said;
  };

  if (rows === null) return null;
  const names = [...new Set(rows.map((r) => r.name))];
  const count = (f: (r: Row) => boolean) => rows.filter(f).length;
  const ours = count((r) => r.status === 'pending');
  const atMeta = count((r) => r.metaStatus === 'pending');
  const refused = count((r) => r.metaStatus === 'rejected' || r.metaStatus === 'paused');
  const hindi = count((r) => r.language !== 'en' && !r.wordingReviewed && r.body !== null);
  const sending = count((r) => r.sendsNow);
  const stats: Stat[] = [
    { id: 'templates', label: t('tpl.c576.stat.templates'), value: String(names.length), note: t('tpl.c576.stat.versions', { n: rows.length }), tone: 'info' },
    { id: 'ours', label: t('tpl.c576.stat.ours'), value: String(ours), note: t('tpl.c576.stat.ours.note'), tone: ours > 0 ? 'watch' : 'ok', href: '/control/monitoring?tab=messages' },
    { id: 'meta', label: t('tpl.c576.stat.meta'), value: String(atMeta), note: t('tpl.c576.stat.meta.note'), tone: atMeta > 0 ? 'watch' : 'ok', href: '/control/whatsapp?tab=account' },
    { id: 'refused', label: t('tpl.c576.stat.refused'), value: String(refused), note: t('tpl.c576.stat.refused.note'), tone: refused > 0 ? 'fault' : 'ok', href: '/control/monitoring?tab=messages' },
    { id: 'hindi', label: t('tpl.c576.stat.hindi'), value: String(hindi), note: t('tpl.c576.stat.hindi.note'), tone: hindi > 0 ? 'watch' : 'ok' },
    { id: 'sending', label: t('tpl.c576.stat.sending'), value: String(sending), note: t('tpl.c576.stat.sending.note'), tone: 'ok', href: '/control/monitoring?tab=messages' },
  ];
  return (
    <section lang={lang} data-templates className="flex flex-col gap-4">
      <StatStrip stats={stats} label={t('tpl.c576.stat.aria')} />
      <TemplateTabs active="whatsapp" label={(k) => t(k)} />
      <Panel
        id="tpl-list"
        title={t('tpl.title')}
        meta={t('tpl.c576.stat.versions', { n: rows.length })}
        flush
        actions={
          <span className="flex flex-wrap items-center gap-2">
            <button type="button" data-templates-sync disabled={busy} className={PRIMARY} onClick={() => void post({ action: 'sync' }, (a) => t('tpl.synced', { added: Number(a.added ?? 0), filled: Number(a.filled ?? 0) }))}>
              {t('tpl.sync')}
            </button>
            <button type="button" data-templates-refresh disabled={busy} className={TAP} onClick={() => void post({ action: 'refresh' }, refreshed)}>
              {t('tpl.refresh')}
            </button>
            <InfoTip>{t('tpl.how')}</InfoTip>
          </span>
        }
      >
        {note && (
          <p role="status" data-templates-note className="m-4 rounded-md bg-off-white px-3 py-2 text-sm font-semibold text-slate">
            {note}
          </p>
        )}
        {rows.length === 0 && <p className="m-4 rounded-md bg-off-white px-3 py-2 text-sm text-slate">{t('tpl.none')}</p>}
        {names.map((name) => (
          <div key={name} data-template={name} className="flex flex-col gap-3 border-b border-slate/10 p-4 last:border-b-0">
            {/* ui-strings: not words -- the template's own name, as Meta will know it */}
            <div className="flex flex-col gap-0.5">
              <h3 className="text-base font-bold text-slate">{codeWords(name)}</h3>
              <code className="text-xs text-slate/70">{name}</code>
            </div>
            {rows.filter((r) => r.name === name).map((r) => (
              <div key={r.id} data-template-version={`${r.language}-${r.version}`} className="flex flex-col gap-2 border-t border-slate/10 pt-3 text-sm text-slate">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-bold">{t('tpl.version', { version: r.version, language: t(r.language === 'hi' ? 'tpl.lang.hi' : 'tpl.lang.en') })}</span>
                  <StatusChip tone={OURS[r.status]}>{t(`tpl.ours.${r.status}` as MessageKey)}</StatusChip>
                  <StatusChip tone={META_TONE(r.metaStatus)}>{t(`tpl.meta.${r.metaStatus}` as MessageKey)}</StatusChip>
                  {r.language !== 'en' && <StatusChip tone={r.wordingReviewed ? 'ok' : 'watch'}>{t(r.wordingReviewed ? 'tpl.reviewed' : 'tpl.notReviewed')}</StatusChip>}
                  {r.sendsNow && <StatusChip tone="ok">{t('tpl.sendsNow')}</StatusChip>}
                  {!r.inCode && r.body !== null && <StatusChip tone="fault">{t('tpl.notInCode')}</StatusChip>}
                </div>
              {r.header === 'document' && <p data-template-header="document" className="font-semibold">{t('tpl.header.document')}</p>}
              <p lang={r.language} data-template-no-words={r.body === null ? '' : undefined} className="whitespace-pre-wrap rounded-md bg-off-white px-3 py-2">{r.body ?? t('tpl.noWords')}</p>
              <p className="text-xs text-slate/70">{t('tpl.detail', { category: r.category, minutes: r.staleAfterMinutes ?? 0, by: r.approvedByName ?? '—', metaId: r.metaTemplateId ?? '—' })}</p>
              <div className="flex flex-wrap gap-2">
                {r.status !== 'approved' && r.inCode && (
                  <button type="button" data-template-approve disabled={busy} className={PRIMARY} onClick={() => void post({ action: 'approve', id: r.id }, () => t('tpl.approved'))}>
                    {t('tpl.approve')}
                  </button>
                )}
                {r.status === 'approved' && r.inCode && r.metaStatus === 'not_submitted' && !r.metaTemplateId && r.category === 'utility' && (r.language === 'en' || r.wordingReviewed) && (
                  <button type="button" data-template-submit disabled={busy} className={PRIMARY} onClick={() => void post({ action: 'submit', id: r.id }, () => t('tpl.submitted'))}>
                    {t('tpl.submit')}
                  </button>
                )}
                {r.status !== 'rejected' && (
                  <button type="button" disabled={busy} className={TAP} onClick={() => void post({ action: 'reject', id: r.id }, () => t('tpl.rejected'))}>
                    {t('tpl.reject')}
                  </button>
                )}
                <button type="button" data-template-meta disabled={busy} className={TAP} onClick={() => setMeta({ id: r.id, status: r.metaStatus, metaId: r.metaTemplateId ?? '' })}>
                  {t('tpl.meta.record')}
                </button>
              </div>
              {r.language !== 'en' && r.wordingReviewed && r.wordingReviewedNote && <p className="text-xs text-slate/70">{t('tpl.reviewed.by', { note: r.wordingReviewedNote })}</p>}
              {r.language !== 'en' && !r.wordingReviewed && r.body !== null && (
                <div className="grid gap-2 sm:grid-cols-[1fr_auto] sm:items-end">
                  <Input id={`tpl-review-${r.id}`} label={t('tpl.review.note')} maxLength={200} value={review?.id === r.id ? review.note : ''} onChange={(e) => setReview({ id: r.id, note: e.target.value })} />
                  <button type="button" data-template-reviewed disabled={busy || review?.id !== r.id || !review.note.trim()} className={TAP} onClick={() => void post({ action: 'reviewed', id: r.id, note: review?.note ?? '' }, () => t('tpl.review.done'))}>
                    {t('tpl.review.save')}
                  </button>
                </div>
              )}
              {meta?.id === r.id && (
                <div className="grid gap-2 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
                  <Select id={`tpl-meta-status-${r.id}`} label={t('tpl.meta.status')} value={meta.status} onChange={(e) => setMeta({ ...meta, status: e.target.value })}>
                    {META.map((m) => (
                      <option key={m} value={m}>{t(`tpl.meta.${m}` as MessageKey)}</option>
                    ))}
                  </Select>
                  <Input id={`tpl-meta-id-${r.id}`} label={t('tpl.meta.id')} maxLength={100} value={meta.metaId} onChange={(e) => setMeta({ ...meta, metaId: e.target.value })} />
                  <button type="button" data-template-meta-save disabled={busy} className={PRIMARY} onClick={() => void post({ action: 'meta', id: r.id, metaStatus: meta.status, metaTemplateId: meta.metaId }, () => t('tpl.meta.saved'))}>
                    {t('tpl.meta.save')}
                  </button>
                </div>
              )}
            </div>
          ))}
          </div>
        ))}
      </Panel>
    </section>
  );
}

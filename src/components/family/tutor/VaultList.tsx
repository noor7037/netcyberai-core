'use client';

import { useState } from 'react';
import { fill, type Words } from '@/lib/family/fill';
import { errorWords, familyApi } from '../client';
import { sameInkOnBothSides } from '@/lib/family/day-text';
import { ActivityStrip } from '../vault/ActivityStrip';
import { SubjectBars } from '../vault/SubjectBars';
import { SummaryBand } from '../vault/SummaryBand';
import { colorOfSubject, overview, type VaultChildData } from '../vault/stats';

// The Learning Vault (S2, C375), in parent mode: one band of numbers per child, the questions by subject and the last
// seven days as pictures, then the full list by subject, shut until opened (or opened by tapping a subject's bar). The
// "clear" removes the questions, answers and files for good, after the parent confirms; the server checks parent mode
// again on every clear.

export type VaultChild = VaultChildData;

const layer = 'w-full border-t border-slate/10 first:border-t-0';
const inner = 'mx-auto w-full max-w-5xl px-4';

export function VaultList({ w, list, lang, today }: { w: Words; list: VaultChild[]; lang: string; today: string }) {
  const [gone, setGone] = useState<Set<string>>(new Set());
  const [asking, setAsking] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [said, setSaid] = useState<string | null>(null);
  const [subject, setSubject] = useState<string | null>(null);
  const [who, setWho] = useState<string | null>(null);
  const date = (at: string) => sameInkOnBothSides(new Date(at).toLocaleDateString(lang === 'hi' ? 'hi-IN' : 'en-IN', { day: 'numeric', month: 'short', timeZone: 'Asia/Kolkata' }));

  const clear = async (conversationId: string) => {
    setBusy(true);
    setError(null);
    const res = await familyApi('/api/family/tutor/vault', 'DELETE', { conversationId });
    setBusy(false);
    if (!res.ok) {
      setError(res.error === 'storage_unavailable' ? w['fam.tutor.err.storage_unavailable'] : errorWords(w, res.error));
      return;
    }
    setAsking(null);
    setGone((s) => new Set(s).add(conversationId));
    setSaid(w['fam.vault.cleared']);
  };

  const shown = list.map((c) => ({ ...c, conversations: c.conversations.filter((v) => !gone.has(v.conversationId)) })).filter((c) => c.conversations.length > 0);
  if (shown.length === 0) {
    return (
      <div data-vault className="flex flex-col">
        <p role="status" className="sr-only">
          {said ?? ''}
        </p>
        <p data-vault-empty className="mx-auto w-full max-w-5xl px-4 py-8 text-base text-slate">
          {w['fam.vault.none']}
        </p>
      </div>
    );
  }
  const scoped = who ? shown.filter((c) => c.childId === who) : shown;
  const all = overview(scoped, today);
  const activeSubject = subject && all.subjects.some((s) => s.subject === subject) ? subject : null;
  const groups = all.subjects.filter((s) => !activeSubject || s.subject === activeSubject);
  const activeName = all.subjects.find((s) => s.subject === activeSubject)?.name ?? '';

  return (
    <div data-vault className="flex flex-col">
      <p role="status" className="sr-only">
        {said ?? ''}
      </p>
      {error && (
        <p role="alert" className="w-full bg-white px-4 py-3 text-sm font-semibold text-slate">
          {error}
        </p>
      )}
      <div className={layer}>
        <SummaryBand w={w} kids={shown} today={today} />
      </div>
      <section className={`${layer} bg-off-white py-4`} data-vault-overview>
        <div className={`${inner} flex flex-col gap-4`}>
          {shown.length > 1 && (
            <div role="group" aria-label={w['fam.vault.childFilter']} className="flex flex-wrap gap-2" data-vault-children>
              {[{ childId: null as string | null, firstName: w['fam.vault.allChildren'] }, ...shown].map((c) => (
                <button key={c.childId ?? 'all'} type="button" aria-pressed={who === c.childId} onClick={() => setWho(c.childId)} className={`min-h-[44px] rounded-full px-4 text-sm font-bold ${who === c.childId ? 'bg-ink text-white' : 'bg-white text-slate ring-1 ring-slate/20'}`}>
                  {c.firstName}
                </button>
              ))}
            </div>
          )}
          <div className="grid gap-5 lg:grid-cols-2 lg:gap-10">
            <SubjectBars w={w} subjects={all.subjects} selected={activeSubject} onSelect={setSubject} />
            <ActivityStrip w={w} lang={lang} days={all.days} />
          </div>
        </div>
      </section>
      <section className={`${layer} bg-white py-2`} data-vault-list aria-labelledby="vault-list-title">
        <div className={inner}>
          <div className="flex min-h-[44px] flex-wrap items-center justify-between gap-2">
            <h2 id="vault-list-title" className="text-sm font-extrabold text-slate">
              {activeSubject ? fill(w['fam.vault.filteredBy'], { subject: activeName }) : w['fam.vault.listTitle']}
            </h2>
            {activeSubject && (
              <button type="button" onClick={() => setSubject(null)} className="fam-press min-h-[44px] rounded-full bg-white px-4 text-sm font-bold text-slate ring-1 ring-slate/20">
                {w['fam.vault.showAll']}
              </button>
            )}
          </div>
        </div>
        <div className="flex flex-col">
          {groups.map((g) => (
            <details key={`${g.subject}-${activeSubject ?? ''}`} open={activeSubject === g.subject} data-vault-subject={g.subject} className="group w-full border-t border-slate/10">
              <summary className="mx-auto flex min-h-[56px] w-full max-w-5xl cursor-pointer list-none items-center gap-3 px-4 [&::-webkit-details-marker]:hidden">
                <span aria-hidden="true" className="h-3 w-3 shrink-0 rounded-full" style={{ backgroundColor: colorOfSubject(g.subject) }} />
                <span className="flex-1 text-base font-bold text-slate">{g.name}</span>
                <span className="text-sm text-slate">{fill(w['fam.vault.counts'], { turns: g.turns, files: g.files })}</span>
                <svg aria-hidden="true" viewBox="0 0 20 20" className="h-5 w-5 shrink-0 text-slate motion-safe:transition-transform group-open:rotate-180" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M5 8l5 5 5-5" />
                </svg>
              </summary>
              <div className="bg-off-white">
                {scoped.flatMap((c) =>
                  c.conversations
                    .filter((v) => v.subject === g.subject)
                    .map((v) => (
                      <article key={v.conversationId} className="w-full border-t border-slate/10 py-3" data-vault-conversation>
                        <div className={`${inner} flex flex-col gap-3`}>
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-col">
                              <h3 className="text-base font-bold text-slate">{c.firstName}</h3>
                              <p className="text-sm text-slate">{v.removed ? date(v.lastAt) : fill(w['fam.vault.counts'], { turns: v.turns, files: v.files })}</p>
                            </div>
                            {asking !== v.conversationId && (
                              <button type="button" data-vault-clear onClick={() => setAsking(v.conversationId)} className="fam-press min-h-[44px] rounded-2xl bg-white px-4 text-sm font-bold text-slate ring-1 ring-slate/20 hover:bg-off-white">
                                {w['fam.vault.clear']}
                              </button>
                            )}
                          </div>
                          {asking === v.conversationId && (
                            <div role="group" aria-label={w['fam.vault.clear']} className="flex flex-col gap-2 rounded-2xl bg-white p-3">
                              <p className="text-sm font-semibold text-slate">{fill(w['fam.vault.clearConfirm'], { subject: v.subjectName, name: c.firstName })}</p>
                              <div className="flex flex-wrap gap-2">
                                <button type="button" disabled={busy} data-vault-clear-yes onClick={() => void clear(v.conversationId)} className="fam-press min-h-[44px] rounded-2xl bg-ink px-4 text-sm font-bold text-white disabled:opacity-60">
                                  {w['fam.vault.clearYes']}
                                </button>
                                <button type="button" disabled={busy} onClick={() => setAsking(null)} className="fam-press min-h-[44px] rounded-2xl bg-white px-4 text-sm font-bold text-slate ring-1 ring-slate/20">
                                  {w['fam.common.cancel']}
                                </button>
                              </div>
                            </div>
                          )}
                          {v.removed && (
                            <div className="flex flex-col gap-2" data-vault-removed>
                              {v.summary && <p className="whitespace-pre-wrap break-words text-sm text-slate">{v.summary}</p>}
                              <p className="text-sm font-semibold text-slate">{w['fam.vault.removed']}</p>
                            </div>
                          )}
                          {v.removed ? null : v.questions.length > 0 ? (
                            <ul className="flex flex-col divide-y divide-slate/10">
                              {v.questions.map((q, i) => (
                                <li key={i} className="flex flex-col gap-0.5 py-2">
                                  <span className="whitespace-pre-wrap break-words text-sm text-slate">{q.text}</span>
                                  <span className="text-xs text-slate/80">{date(q.at)}</span>
                                </li>
                              ))}
                            </ul>
                          ) : (
                            <p className="text-sm text-slate">{w['fam.vault.noQuestions']}</p>
                          )}
                        </div>
                      </article>
                    ))
                )}
              </div>
            </details>
          ))}
        </div>
      </section>
    </div>
  );
}

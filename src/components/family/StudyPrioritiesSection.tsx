'use client';

import { useState } from 'react';
import { fill, type Words } from '@/lib/family/fill';
import { PRIORITIES_MAX, STUDY_SKILLS, type StudyPriority, type StudySkill } from '@/lib/family/study-priorities';
import type { Subject } from '@/lib/contracts/subjects';
import { errorWords, familyApi } from './client';

// Slice 3 (docs/48): the parent's study priorities for each child, and the school's part of the Student Daily Brain as
// the parent sees it (topics taught while the child was away, subjects under half marks). The parent adds a subject and
// a skill from fixed lists (no free text) and removes one at once (POST /api/family/priorities); the tutor uses them
// from the next typed question. A child's phone never shows this page.

export type PriorityChild = {
  childId: string;
  firstName: string;
  subjects: Subject[];
  priorities: StudyPriority[];
  // null: no school linked (or no consent yet); otherwise counts and names of subjects only.
  school: { missed: number; weak: string[] } | null;
};

export function StudyPrioritiesSection({ w, children }: { w: Words; children: PriorityChild[] }) {
  const [lists, setLists] = useState<Record<string, StudyPriority[]>>(() => Object.fromEntries(children.map((c) => [c.childId, c.priorities])));
  const [pick, setPick] = useState<Record<string, { subject: Subject | ''; skill: StudySkill }>>(() => Object.fromEntries(children.map((c) => [c.childId, { subject: c.subjects[0] ?? '', skill: 'practice' as StudySkill }])));
  const [status, setStatus] = useState<{ childId: string; ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  if (children.length === 0) return null;
  const say = (childId: string, error: string) =>
    setStatus({ childId, ok: false, text: error === 'already' || error === 'too_many' ? w[`fam.prio.err.${error}`] : errorWords(w, error) });
  const add = async (childId: string) => {
    const p = pick[childId];
    if (!p?.subject) return;
    setBusy(childId);
    const r = await familyApi<{ priorities: StudyPriority[] }>('/api/family/priorities', 'POST', { action: 'add', childId, subject: p.subject, skill: p.skill });
    setBusy(null);
    if (!r.ok) return say(childId, r.error);
    setLists((l) => ({ ...l, [childId]: r.data.priorities }));
    setStatus({ childId, ok: true, text: w['fam.prio.added'] });
  };
  const remove = async (childId: string, priorityId: string) => {
    setBusy(childId);
    const r = await familyApi<{ priorities: StudyPriority[] }>('/api/family/priorities', 'POST', { action: 'remove', childId, priorityId });
    setBusy(null);
    if (!r.ok) return say(childId, r.error);
    setLists((l) => ({ ...l, [childId]: r.data.priorities }));
    setStatus({ childId, ok: true, text: w['fam.prio.removed'] });
  };
  return (
    <section data-study-priorities aria-labelledby="fam-prio" className="fam-card flex flex-col gap-4 bg-white p-4">
      <h2 id="fam-prio" className="text-base font-extrabold text-ink">
        {w['fam.prio.title']}
      </h2>
      <p className="text-sm text-slate">{w['fam.prio.lead']}</p>
      {children.map((c) => {
        const list = lists[c.childId] ?? [];
        const full = list.length >= PRIORITIES_MAX;
        const p = pick[c.childId];
        return (
          <div key={c.childId} data-prio-child={c.childId} className="flex flex-col gap-3 rounded-xl bg-off-white p-3">
            <h3 className="break-words text-base font-bold text-ink">{fill(w['fam.prio.list'], { name: c.firstName })}</h3>
            <div data-prio-school className="flex flex-col gap-1 text-sm text-slate">
              <span className="font-semibold text-ink">{w['fam.prio.school']}</span>
              {c.school ? (
                <>
                  <span>{fill(w['fam.prio.missed'], { n: String(c.school.missed) })}</span>
                  {c.school.weak.length > 0 && <span>{fill(w['fam.prio.weak'], { subjects: c.school.weak.join(', ') })}</span>}
                </>
              ) : (
                <span>{w['fam.prio.noSchool']}</span>
              )}
            </div>
            {list.length === 0 ? (
              <p className="text-sm text-slate">{w['fam.prio.none']}</p>
            ) : (
              <ul className="flex flex-col gap-2">
                {list.map((item) => (
                  <li key={item.priorityId} data-prio-item className="flex items-center justify-between gap-3 rounded-lg bg-white px-3 py-2">
                    <span className="min-w-0 break-words text-sm font-semibold text-ink">
                      {w[`fam.subject.${item.subject}`] ?? item.subject} · {w[`fam.prio.skill.${item.skill}`]}
                    </span>
                    <button
                      type="button"
                      data-prio-remove
                      disabled={busy === c.childId}
                      onClick={() => void remove(c.childId, item.priorityId)}
                      className="fam-press min-h-[44px] shrink-0 rounded-full px-4 text-sm font-bold text-ink underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink disabled:opacity-60"
                    >
                      {w['fam.prio.remove']}
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {c.subjects.length > 0 && p && (
              <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
                <label className="flex min-w-0 flex-1 flex-col gap-1 text-sm font-semibold text-ink">
                  {w['fam.prio.subject']}
                  <select
                    data-prio-subject
                    value={p.subject}
                    onChange={(e) => setPick((s) => ({ ...s, [c.childId]: { ...p, subject: e.target.value as Subject } }))}
                    className="min-h-[44px] rounded-lg border border-slate/40 bg-white px-3 text-base text-ink"
                  >
                    {c.subjects.map((s) => (
                      <option key={s} value={s}>
                        {w[`fam.subject.${s}`] ?? s}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="flex min-w-0 flex-1 flex-col gap-1 text-sm font-semibold text-ink">
                  {w['fam.prio.skill']}
                  <select
                    data-prio-skill
                    value={p.skill}
                    onChange={(e) => setPick((s) => ({ ...s, [c.childId]: { ...p, skill: e.target.value as StudySkill } }))}
                    className="min-h-[44px] rounded-lg border border-slate/40 bg-white px-3 text-base text-ink"
                  >
                    {STUDY_SKILLS.map((k) => (
                      <option key={k} value={k}>
                        {w[`fam.prio.skill.${k}`]}
                      </option>
                    ))}
                  </select>
                </label>
                <button
                  type="button"
                  data-prio-add
                  disabled={full || busy === c.childId}
                  onClick={() => void add(c.childId)}
                  className="fam-press min-h-[44px] shrink-0 rounded-full bg-ink px-5 text-base font-bold text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink disabled:opacity-60"
                >
                  {w['fam.prio.add']}
                </button>
              </div>
            )}
            {full && <p className="text-sm text-slate">{w['fam.prio.limit']}</p>}
            {status && status.childId === c.childId && (
              <p role="status" className={`text-sm font-semibold ${status.ok ? 'text-slate' : 'text-ink'}`}>
                {status.text}
              </p>
            )}
          </div>
        );
      })}
    </section>
  );
}

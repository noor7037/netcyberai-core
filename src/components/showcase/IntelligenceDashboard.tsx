import type { ReactNode } from 'react';
import { Icon } from '@/components/visual/Icons';
import { NAV_GROUPS } from '@/demo-fixture/principal-dashboard';
import {
  ATTENDANCE, DECISIONS, EARLY_WARNING, EXAM, FEES, HEAT, HEAT_LOW, HEAT_MID, HEAT_SUBJECTS, HOME, INTEL_SCHOOL, LESSONS,
  MISSED_TOPICS, NEEDS_YOU, PAYROLL, PULSE, RECENT_SIGNINS, STAFF, SYLLABUS, SYLLABUS_BEHIND_BY, pct, rupees,
} from '@/demo-fixture/intelligence-dashboard';

// Static showcase picture (C607): fixed 1280 px design width, the caller scales it. Server-safe, no state.
// Every number is read from the example fixture.

function Panel({ title, children, className = '' }: { title: string; children: ReactNode; className?: string }) {
  return (
    <section className={`flex min-w-0 flex-col rounded-xl border border-slate/10 bg-white p-2.5 ${className}`}>
      <h3 className="mb-1.5 text-[12px] font-extrabold text-slate">{title}</h3>
      {children}
    </section>
  );
}

function Bar({ value, tone = 'bg-royal' }: { value: number; tone?: string }) {
  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-slate/10">
      <div className={`h-full rounded-full ${tone}`} style={{ width: `${value}%` }} />
    </div>
  );
}

function Kpi({ label, value, sub, tone }: { label: string; value: string; sub: string; tone: string }) {
  return (
    <div className="min-w-0 flex-1 rounded-xl border border-slate/10 bg-white p-2.5">
      <div className="flex items-center gap-1.5">
        <span className={`h-2 w-2 rounded-full ${tone}`} />
        <p className="truncate text-[11px] font-bold text-slate/80">{label}</p>
      </div>
      <p className="mt-1 text-[22px] font-extrabold leading-none text-slate">{value}</p>
      <p className="mt-1 truncate text-[11px] text-slate/80">{sub}</p>
    </div>
  );
}

function heatTone(v: number) {
  if (v < HEAT_LOW) return 'bg-coral text-slate font-extrabold ring-2 ring-coral/40';
  if (v < HEAT_MID) return 'bg-sunshine/60 text-slate font-bold';
  return 'bg-emerald/15 text-slate font-semibold';
}

export function IntelligenceDashboard() {
  const groups = NAV_GROUPS.slice(0, 3);
  const examSteps = [
    { label: 'Copies checked by AI', n: EXAM.checkedByAi, of: EXAM.copies, tone: 'bg-grape' },
    { label: 'Approved by teachers', n: EXAM.approvedByTeachers, of: EXAM.copies, tone: 'bg-royal' },
    { label: 'Published to parents with the checked copy', n: EXAM.publishedToParents, of: EXAM.copies, tone: 'bg-emerald' },
    { label: 'Report cards ready', n: EXAM.reportCardsReady, of: EXAM.reportCardsTotal, tone: 'bg-tangerine' },
  ];
  const weekMax = Math.max(...FEES.week.map((d) => d.amount));
  const staffRows = [
    { label: 'Signed in', n: STAFF.signedIn, tone: 'bg-emerald' },
    { label: 'Late', n: STAFF.late, tone: 'bg-tangerine' },
    { label: 'On leave', n: STAFF.onLeave, tone: 'bg-royal' },
    { label: 'Not yet in', n: STAFF.notYetIn, tone: 'bg-coral' },
  ];

  return (
    <div className="relative flex h-[820px] w-[1280px] overflow-hidden rounded-2xl border border-slate/15 bg-white text-slate">
      <aside className="flex w-[200px] shrink-0 flex-col bg-slate text-white" aria-label="Dashboard sidebar">
        <div className="flex items-center gap-2 border-b border-white/10 p-3">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gold text-[13px] font-extrabold text-slate">{INTEL_SCHOOL.short}</span>
          <span className="min-w-0 leading-tight">
            <span className="block truncate text-[13px] font-extrabold">{INTEL_SCHOOL.name}</span>
            <span className="block truncate text-[10px] opacity-80">School Admin</span>
          </span>
        </div>
        <nav aria-label="Dashboard modules" className="flex-1 overflow-hidden px-2 py-1">
          {groups.map((g) => (
            <div key={g.title}>
              <p className="truncate px-2 pb-0.5 pt-2 text-[9px] font-bold uppercase tracking-wider opacity-70">{g.title}</p>
              <ul>
                {g.items.map((it) => {
                  const on = it.id === 'dashboard';
                  return (
                    <li key={it.id} className={`flex h-[22px] items-center gap-2 rounded-md px-2 text-[11px] font-semibold ${on ? 'bg-white text-slate' : 'text-white'}`}>
                      <Icon name={it.icon} className="h-3 w-3 shrink-0" />
                      <span className="min-w-0 flex-1 truncate">{it.label}</span>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>
        <p className="border-t border-white/10 px-3 py-2 text-[10px] leading-snug opacity-90">
          Powered by <b>SchoolingRoot</b>
        </p>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-center gap-3 border-b border-slate/10 bg-white px-4 py-2">
          <div className="flex min-w-0 flex-1 items-center gap-2 rounded-lg border border-slate/15 bg-off-white px-3 py-1.5 text-[12px] text-slate/80">
            <svg aria-hidden="true" viewBox="0 0 24 24" className="h-3.5 w-3.5 shrink-0" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="11" cy="11" r="7" />
              <path d="M20 20l-3.5-3.5" />
            </svg>
            Search students, staff, fees, anything...
          </div>
          <span className="rounded-full bg-sunshine/70 px-2.5 py-1 text-[10px] font-bold text-slate">{INTEL_SCHOOL.label}</span>
          <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate/15 text-slate"><Icon name="bell" className="h-3.5 w-3.5" /></span>
          <span className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gold text-[11px] font-extrabold text-slate">{INTEL_SCHOOL.initials}</span>
            <span className="leading-tight">
              <b className="block text-[11px]">{INTEL_SCHOOL.principal}</b>
              <span className="block text-[10px] text-slate/80">{INTEL_SCHOOL.name}</span>
            </span>
          </span>
        </div>

        <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-hidden bg-off-white p-2.5">
          <div className="flex items-center justify-between rounded-xl bg-slate px-4 py-1.5 text-white">
            <div>
              <h2 className="text-[17px] font-extrabold leading-tight">Good morning</h2>
              <p className="text-[11px] opacity-85">{INTEL_SCHOOL.dateLine} · {INTEL_SCHOOL.name}</p>
            </div>
            <p className="rounded-full bg-gold px-3 py-1 text-[12px] font-extrabold text-slate">{NEEDS_YOU} things need you today</p>
          </div>

          <div className="flex gap-2.5">
            <Kpi label="Students present" value={String(ATTENDANCE.present)} sub={`of ${ATTENDANCE.enrolled} · ${ATTENDANCE.absent} absent · ${ATTENDANCE.leave} on leave`} tone="bg-emerald" />
            <Kpi label="Staff signed in" value={String(STAFF.signedIn + STAFF.late)} sub={`of ${STAFF.total} · ${STAFF.late} late`} tone="bg-royal" />
            <Kpi label="Fees collected today" value={rupees(FEES.collectedToday)} sub={`${FEES.monthToDatePct}% of the month so far`} tone="bg-gold" />
            <Kpi label="Lessons recorded" value={`${LESSONS.recorded} of ${LESSONS.of}`} sub={`${pct(LESSONS.recorded, LESSONS.of)}% of today's classes`} tone="bg-grape" />
            <Kpi label="Parents say understood" value={`${pct(PULSE.understood, PULSE.replies)}%`} sub={`${PULSE.replies} replies to today's Daily Pulse`} tone="bg-cyan" />
          </div>

          <div className="grid min-h-0 flex-1 grid-cols-12 gap-2 overflow-hidden">
            <Panel title="Who understood today's lessons" className="col-span-5 row-span-2">
              <div className="grid grid-cols-[44px_repeat(5,1fr)] gap-1 text-center text-[10px] font-bold text-slate/80">
                <span />
                {HEAT_SUBJECTS.map((s) => <span key={s}>{s}</span>)}
              </div>
              <div className="mt-1 flex flex-1 flex-col gap-1">
                {HEAT.map((r) => (
                  <div key={r.cls} className="grid flex-1 grid-cols-[44px_repeat(5,1fr)] gap-1 text-[11px]">
                    <span className="flex items-center font-bold">{r.cls}</span>
                    {r.vals.map((v, i) => (
                      <span key={i} className={`flex items-center justify-center rounded-md ${heatTone(v)}`}>{v}%</span>
                    ))}
                  </div>
                ))}
              </div>
              <p className="mt-1.5 text-[10px] text-slate/80">Share of parent and student replies that said understood</p>
            </Panel>

            <Panel title="Topics most children missed" className="col-span-4">
              <ul className="flex flex-col gap-1">
                {MISSED_TOPICS.map((t) => (
                  <li key={t.topic} className="rounded-lg bg-off-white px-2 py-1">
                    <div className="flex items-center justify-between text-[12px]">
                      <b>{t.topic}</b>
                      <span className="rounded-full bg-coral px-1.5 py-0.5 text-[10px] font-extrabold text-slate">{t.missedPct}% missed</span>
                    </div>
                    <div className="mt-0.5 flex items-center justify-between text-[10px] text-slate/80">
                      <span>{t.cls} · {t.subject}</span>
                      <span className="font-bold text-emerald-text">Re-teach planned</span>
                    </div>
                  </li>
                ))}
              </ul>
            </Panel>

            <Panel title="Early warning" className="col-span-3">
              <ul className="flex flex-col gap-1.5">
                {EARLY_WARNING.map((c) => (
                  <li key={c.name} className="border-l-2 border-coral pl-2 text-[10px] leading-tight">
                    <span className="block truncate"><b className="text-[11px]">{c.name} · {c.cls}</b> <span className="text-slate/80">{c.reason}</span></span>
                    <span className="block font-semibold text-royal-deep">{c.action}</span>
                  </li>
                ))}
              </ul>
            </Panel>

            <Panel title="Exams: Half-yearly" className="col-span-4">
              <ul className="flex flex-col gap-1.5">
                {examSteps.map((s) => (
                  <li key={s.label}>
                    <div className="flex justify-between gap-2 text-[10px]">
                      <span className="truncate">{s.label}</span>
                      <b className="shrink-0">{s.n} / {s.of}</b>
                    </div>
                    <Bar value={pct(s.n, s.of)} tone={s.tone} />
                  </li>
                ))}
              </ul>
            </Panel>

            <Panel title="Fees" className="col-span-3">
              <p className="text-[18px] font-extrabold leading-none">{rupees(FEES.collectedToday)}</p>
              <p className="text-[10px] text-slate/80">collected today</p>
              <div className="mt-1.5 flex h-[34px] items-end gap-1">
                {FEES.week.map((d, i) => (
                  <div key={d.day} className="flex h-full flex-1 flex-col justify-end">
                    <div className={`w-full rounded-t ${i === FEES.week.length - 1 ? 'bg-gold' : 'bg-royal/70'}`} style={{ height: `${pct(d.amount, weekMax)}%` }} />
                  </div>
                ))}
              </div>
              <div className="flex gap-1 text-[9px] text-slate/80">
                {FEES.week.map((d) => <span key={d.day} className="flex-1 text-center">{d.day}</span>)}
              </div>
              <p className="mt-1 text-[10px]"><b>{FEES.overduePromises}</b> overdue promises to pay · <b>{FEES.upiPct}%</b> paid by UPI</p>
            </Panel>

            <Panel title="Staff today" className="col-span-5">
              <div className="flex gap-3">
                <ul className="flex flex-1 flex-col gap-1">
                  {staffRows.map((r) => (
                    <li key={r.label} className="flex items-center gap-2 text-[10px]">
                      <span className="w-[58px] shrink-0">{r.label}</span>
                      <Bar value={pct(r.n, STAFF.total)} tone={r.tone} />
                      <b className="w-5 text-right">{r.n}</b>
                    </li>
                  ))}
                </ul>
                <ul className="flex flex-1 flex-col gap-1 border-l border-slate/10 pl-3">
                  {RECENT_SIGNINS.map((s) => (
                    <li key={s.name} className="flex justify-between text-[10px]">
                      <span className="truncate">{s.name}</span>
                      <b className={s.late ? 'text-tangerine-deep' : ''}>{s.time}</b>
                    </li>
                  ))}
                </ul>
              </div>
              <p className="mt-1.5 rounded-md bg-emerald/15 px-2 py-1 text-[10px] font-bold">Payroll: {PAYROLL.month} ready to run · {PAYROLL.staff} staff</p>
            </Panel>

            <Panel title="TopperRoot at home" className="col-span-4">
              <ul className="flex flex-col gap-1.5 text-[10px]">
                <li className="flex items-baseline justify-between"><span>Practice minutes yesterday</span><b className="text-[15px]">{HOME.practiceMinutes.toLocaleString('en-IN')}</b></li>
                <li>
                  <div className="flex items-baseline justify-between gap-2"><span>Finished homework before Focus Lock opened their apps</span><b className="text-[15px]">{HOME.homeworkBeforeLockPct}%</b></div>
                  <Bar value={HOME.homeworkBeforeLockPct} tone="bg-emerald" />
                </li>
                <li className="flex items-baseline justify-between"><span>Tutor questions asked</span><b className="text-[15px]">{HOME.tutorQuestions}</b></li>
              </ul>
            </Panel>

            <Panel title="Syllabus on track" className="col-span-3">
              <ul className="flex flex-col gap-1">
                {SYLLABUS.map((s) => {
                  const behind = s.plan - s.actual >= SYLLABUS_BEHIND_BY;
                  return (
                    <li key={s.cls} className="text-[10px]">
                      <div className="flex justify-between"><span className={behind ? 'font-extrabold' : ''}>{s.cls}</span><b>{s.actual}% of {s.plan}%{behind ? ' · behind' : ''}</b></div>
                      <div className="relative">
                        <Bar value={s.actual} tone={behind ? 'bg-coral' : 'bg-emerald'} />
                        <span className="absolute -top-0.5 h-3 w-0.5 bg-slate" style={{ left: `${s.plan}%` }} />
                      </div>
                    </li>
                  );
                })}
              </ul>
            </Panel>
          </div>

          <section className="flex shrink-0 items-center gap-3 rounded-xl border border-slate/10 bg-white px-3 py-1.5">
            <h3 className="w-[84px] shrink-0 text-[12px] font-extrabold text-slate">Decide today</h3>
            <ul className="grid flex-1 grid-cols-3 gap-2.5">
              {DECISIONS.map((d) => (
                <li key={d.text} className="flex items-center justify-between gap-2 rounded-lg bg-off-white px-2 py-1.5 text-[11px] font-semibold leading-tight">
                  <span className="min-w-0">{d.text}</span>
                  <span className="shrink-0 rounded-md bg-emerald px-2.5 py-1 text-[11px] font-extrabold text-white">{d.button}</span>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}

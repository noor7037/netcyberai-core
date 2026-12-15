'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useStepUp } from '@/components/auth/StepUp';
import { AssistantLogo } from '@/components/mcp/AssistantLogo';
import { fill, type AssistWords, type ConnectWords } from '@/components/mcp/mcp-words';
import { ASSISTANTS, type Assistant } from '@/lib/mcp/assistant-names';
import { toolWord, type AreaId } from '@/lib/mcp/activity-words';

// SchoolingRoot Connect (C620): one panel, one row per assistant with its own mark. A row is Connected (Open, Disconnect),
// Connect (the three steps open in the row: copy the address, open the assistant's connector page, approve here with a
// code), or Coming soon. While a person connects in the other tab the row looks for the new connection every few
// seconds, for ten minutes at most, and turns Connected by itself. Then "Try asking" opens the assistant with a question
// typed (only the question's words travel in the link). School settings (the school's switch, teachers, other people's
// connections) sit below for the office; each connection has its own controls (C625): pause and resume, an earlier end
// date and the parts of the school it may see; the three safety facts close the panel. Disconnect and the switches ask for
// a fresh step-up (docs/45 §2).

type Grant = {
  grantId: string;
  clientName: string;
  createdAt: string;
  lastUsedAt: string | null;
  calls30d: number;
  mine: boolean;
  byName: string;
  paused: boolean;
  endsOn: string;
  endMin: string;
  endMax: string | null;
  areas: AreaId[] | null;
  allowedAreas: AreaId[];
};
type Activity = { at: string; clientName: string; tool: string; areas: AreaId[]; rows: number; outcome: 'ok' | 'refused' | 'failed'; mine: boolean; byName: string };
type State = { grants: Grant[]; activity?: Activity[]; office: boolean; principal?: boolean; open: { platform: boolean; school: boolean; teachers?: boolean } };

const QUESTIONS = [
  ['mcp.connect.l.brief', 'mcp.connect.q.brief'],
  ['mcp.connect.l.fees', 'mcp.connect.q.fees'],
  ['mcp.connect.l.risk', 'mcp.connect.q.risk'],
  ['mcp.connect.l.week', 'mcp.connect.q.week'],
] as const;
const POLL_MS = 4000;
const POLL_FOR_MS = 10 * 60 * 1000;
const assistantOf = (clientName: string) => ASSISTANTS.find((a) => clientName.toLowerCase().includes(a.name.toLowerCase()));

const focus = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-royal';
const primary = `inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-sapphire px-4 text-sm font-semibold text-white hover:bg-royal-deep ${focus}`;
const quiet = `inline-flex min-h-[44px] items-center justify-center rounded-lg border border-slate/15 bg-white px-4 text-sm font-semibold text-slate hover:border-slate/30 disabled:opacity-60 ${focus}`;

function Pill({ tone, children }: { tone: 'on' | 'soon'; children: React.ReactNode }) {
  return tone === 'on' ? (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald/10 px-2.5 py-1 text-xs font-semibold text-emerald">
      <span className="h-1.5 w-1.5 rounded-full bg-emerald" aria-hidden="true" />
      {children}
    </span>
  ) : (
    <span className="inline-flex items-center rounded-full bg-slate/5 px-2.5 py-1 text-xs font-semibold text-slate/75">{children}</span>
  );
}

// One connection's controls (C625): pause or resume, an earlier end date, and the parts of the school it may see.
function Controls({ g, w, name, busy, send, day }: { g: Grant; w: ConnectWords; name: string; busy: boolean; send: (body: unknown, done: string | null) => Promise<void>; day: (iso: string) => string }) {
  const [open, setOpen] = useState(false);
  const [end, setEnd] = useState(g.endMax && g.endsOn > g.endMax ? g.endMax : g.endsOn);
  const [picked, setPicked] = useState<Set<AreaId>>(() => new Set(g.areas ?? g.allowedAreas));
  const every = picked.size === g.allowedAreas.length;
  const flip = (id: AreaId) =>
    setPicked((p) => {
      const n = new Set(p);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  const label = g.areas ? fill(w['mcp.control.areasSome'], { n: g.areas.length, total: g.allowedAreas.length }) : w['mcp.control.areasEvery'];
  return (
    <div data-connection-controls={g.grantId} className="flex w-full flex-col gap-3">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <button type="button" data-connection-pause={g.paused ? 'resume' : 'pause'} className={quiet} disabled={busy} onClick={() => send({ action: g.paused ? 'resume' : 'pause', grantId: g.grantId }, g.paused ? w['mcp.control.didResume'] : w['mcp.control.didPause'])}>
          {g.paused ? w['mcp.control.resume'] : w['mcp.control.pause']}
        </button>
        <button type="button" aria-expanded={open} className={quiet} onClick={() => setOpen(!open)}>
          {w['mcp.control.manage']}
        </button>
        <span className="text-xs text-slate/70">{[fill(w['mcp.control.endsOn'], { date: day(g.endsOn) }), label].join(' · ')}</span>
      </div>
      {g.paused && (
        <p data-connection-paused role="status" className="rounded-lg bg-tangerine/10 px-3 py-2 text-sm font-medium text-slate">
          {fill(w['mcp.control.pausedNote'], { name })}
        </p>
      )}
      {open && (
        <div className="flex flex-col gap-4 rounded-xl border border-slate/10 bg-off-white p-4">
          <div className="flex flex-col gap-1.5">
            <label htmlFor={`end-${g.grantId}`} className="text-xs font-semibold text-slate/80">
              {w['mcp.control.endTitle']}
            </label>
            {g.endMax ? (
              <>
                <div className="flex flex-wrap items-center gap-2">
                  <input id={`end-${g.grantId}`} data-connection-end type="date" min={g.endMin} max={g.endMax} value={end} onChange={(e) => setEnd(e.target.value)} className={`min-h-[44px] rounded-lg border border-slate/20 bg-white px-3 text-sm text-slate ${focus}`} />
                  <button type="button" data-connection-end-save className={quiet} disabled={busy || end < g.endMin || end > g.endMax} onClick={() => send({ action: 'end', grantId: g.grantId, date: end }, w['mcp.control.saved'])}>
                    {w['mcp.control.endSave']}
                  </button>
                </div>
                <span className="text-xs text-slate/70">{fill(w['mcp.control.endHint'], { max: day(g.endMax) })}</span>
              </>
            ) : (
              <span className="text-sm text-slate/80">{w['mcp.control.endNone']}</span>
            )}
          </div>
          <fieldset className="flex flex-col gap-2">
            <legend className="text-xs font-semibold text-slate/80">{w['mcp.control.areasTitle']}</legend>
            <p className="text-xs text-slate/70">{fill(w['mcp.control.areasLead'], { name })}</p>
            <label className="flex min-h-[44px] items-center gap-3 text-sm font-semibold">
              <input type="checkbox" data-connection-all className="h-5 w-5 accent-sapphire" checked={every} onChange={() => setPicked(new Set(every ? [] : g.allowedAreas))} />
              {w['mcp.control.areasAll']}
            </label>
            <ul className="grid grid-cols-2 gap-x-4">
              {g.allowedAreas.map((id) => (
                <li key={id}>
                  <label className="flex min-h-[44px] items-center gap-3 text-sm">
                    <input type="checkbox" data-connection-area={id} className="h-5 w-5 accent-sapphire" checked={picked.has(id)} onChange={() => flip(id)} />
                    {w[`module.${id}`]}
                  </label>
                </li>
              ))}
            </ul>
            {picked.size === 0 && <p role="alert" className="text-xs font-semibold text-slate">{w['mcp.control.areasNeed']}</p>}
            <button type="button" data-connection-areas-save className={`${quiet} self-start`} disabled={busy || picked.size === 0} onClick={() => send({ action: 'areas', grantId: g.grantId, areas: every ? null : g.allowedAreas.filter((a) => picked.has(a)) }, w['mcp.control.saved'])}>
              {w['mcp.control.areasSave']}
            </button>
          </fieldset>
        </div>
      )}
    </div>
  );
}

export function ConnectWizard({ w, a: aw }: { w: ConnectWords; a: AssistWords }) {
  const { stepUpFetch } = useStepUp();
  const [state, setState] = useState<State | null>(null);
  const [openRow, setOpenRow] = useState<Assistant['id'] | null>(null);
  const [waiting, setWaiting] = useState(false);
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [allActivity, setAllActivity] = useState(false);
  const known = useRef<Set<string> | null>(null);
  const address = typeof window === 'undefined' ? '' : `${window.location.origin}/api/mcp`;
  const when = (iso: string) => new Date(iso).toLocaleString(w.lang === 'hi' ? 'hi-IN' : 'en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
  const day = (iso: string) => new Date(iso).toLocaleDateString(w.lang === 'hi' ? 'hi-IN' : 'en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

  const load = useCallback(async () => {
    const res = await fetch('/api/auth/assistants', { cache: 'no-store' }).catch(() => null);
    if (!res?.ok) return;
    const body = (await res.json()) as State;
    setState(body);
    const mine = body.grants.filter((g) => g.mine);
    if (known.current === null) known.current = new Set(mine.map((g) => g.grantId));
    const added = mine.find((g) => !known.current!.has(g.grantId));
    if (added) {
      known.current.add(added.grantId);
      setWaiting(false);
      setOpenRow(null);
      setMessage(fill(w['mcp.connect.justConnected'], { name: added.clientName }));
    }
  }, [w]);
  useEffect(() => void load(), [load]);
  useEffect(() => {
    if (!waiting) return;
    const started = Date.now();
    const id = window.setInterval(() => {
      if (Date.now() - started > POLL_FOR_MS) return setWaiting(false);
      if (document.visibilityState === 'visible') void load();
    }, POLL_MS);
    const onFocus = () => void load();
    window.addEventListener('focus', onFocus);
    return () => {
      window.clearInterval(id);
      window.removeEventListener('focus', onFocus);
    };
  }, [waiting, load]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(address);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };
  const send = async (body: unknown, done: string | null) => {
    setBusy(true);
    setMessage(null);
    const res = await stepUpFetch('/api/auth/assistants', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).catch(() => null);
    setBusy(false);
    setMessage(res?.ok ? done : aw['mcp.assist.failed']);
    known.current = null;
    void load();
  };

  if (!state) return null;
  const mayConnect = state.open.platform && state.open.school && (state.office || state.principal === true || state.open.teachers === true);
  const mine = state.grants.filter((g) => g.mine);
  const others = state.grants.filter((g) => !g.mine);
  const grantFor = (a: Assistant) => mine.find((g) => assistantOf(g.clientName)?.id === a.id);
  const live = ASSISTANTS.find((a) => grantFor(a) && a.ask);

  const row = (a: Assistant) => {
    const g = grantFor(a);
    const expanded = openRow === a.id && !g;
    return (
      <li key={a.id} data-connect-row={a.id} className="border-t border-slate/10 first:border-t-0">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-3 px-4 py-4 sm:px-5">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-slate/10 bg-white">
            <AssistantLogo id={a.id} />
          </span>
          <div className="flex min-w-0 flex-1 flex-col">
            <span className="flex flex-wrap items-center gap-2">
              <span className="text-base font-semibold text-slate">{a.name}</span>
              {g && <Pill tone="on">{w['mcp.connect.connectedPill']}</Pill>}
              {g?.paused && <Pill tone="soon">{w['mcp.control.paused']}</Pill>}
              {a.status === 'soon' && <Pill tone="soon">{w['mcp.connect.soon']}</Pill>}
            </span>
            <span className="text-sm text-slate/70">
              {g ? fill(w['mcp.connect.usage'], { date: day(g.createdAt), n: g.calls30d }) : a.status === 'soon' ? w['mcp.connect.soonLead'] : fill(w['mcp.connect.by'], { maker: a.maker })}
            </span>
          </div>
          {g ? (
            <div className="flex w-full gap-2 sm:w-auto" data-assistant={g.grantId}>
              {a.ask && (
                <a data-connect-continue href={`${a.ask}${encodeURIComponent(w['mcp.connect.q.brief'])}`} target="_blank" rel="noopener noreferrer" className={`${primary} flex-1 sm:flex-none`}>
                  {fill(w['mcp.connect.open'], { name: a.name })}
                </a>
              )}
              <button type="button" className={`${quiet} flex-1 sm:flex-none`} disabled={busy} onClick={() => send({ action: 'disconnect', grantId: g.grantId }, aw['mcp.assist.disconnected'])}>
                {aw['mcp.assist.disconnect']}
              </button>
            </div>
          ) : (
            a.status === 'open' &&
            mayConnect && (
              <button
                type="button"
                data-connect-start={a.id}
                aria-expanded={expanded}
                className={`${expanded ? quiet : primary} w-full sm:w-auto`}
                onClick={() => {
                  setOpenRow(expanded ? null : a.id);
                  setWaiting(false);
                  setCopied(false);
                }}
              >
                {expanded ? w['mcp.connect.cancel'] : w['mcp.connect.connect']}
              </button>
            )
          )}
        </div>
        {g && (
          <div className="border-t border-slate/10 px-4 py-3 sm:px-5 sm:pl-[84px]">
            <Controls key={`${g.grantId}-${g.paused}-${g.endsOn}-${(g.areas ?? []).join()}`} g={g} w={w} name={a.name} busy={busy} send={send} day={day} />
          </div>
        )}
        {expanded && (
          <div data-connect-steps={a.id} className="flex flex-col gap-4 border-t border-slate/10 bg-off-white px-4 py-4 sm:px-5 sm:pl-[84px]">
            <div className="flex flex-col gap-1.5">
              <span className="text-xs font-semibold text-slate/70">{w['mcp.connect.address']}</span>
              <div className="flex min-w-0 items-stretch overflow-hidden rounded-lg border border-slate/15 bg-white">
                <code data-connect-address className="flex min-w-0 flex-1 items-center truncate px-3 text-sm text-slate">
                  {address}
                </code>
                <button type="button" onClick={() => void copy()} className="min-h-[44px] shrink-0 border-l border-slate/15 px-4 text-sm font-semibold text-sapphire hover:bg-slate/5 focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-royal">
                  {copied ? w['mcp.connect.copied'] : w['mcp.connect.copy']}
                </button>
              </div>
            </div>
            <ol className="flex flex-col gap-2 text-sm text-slate">
              {[fill(w['mcp.connect.step1'], { name: a.name }), w['mcp.connect.step2'], w['mcp.connect.step3']].map((s, i) => (
                <li key={s} className="flex gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-slate/20 text-xs font-semibold" aria-hidden="true">
                    {i + 1}
                  </span>
                  <span className="pt-0.5">{s}</span>
                </li>
              ))}
            </ol>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
              <a
                data-connect-open={a.id}
                href={a.href}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => {
                  void copy();
                  setWaiting(true);
                }}
                className={primary}
              >
                {fill(w['mcp.connect.open'], { name: a.name })}
              </a>
              {waiting ? (
                <span data-connect-waiting role="status" className="inline-flex items-center gap-2 text-sm font-semibold text-sapphire">
                  <span className="h-3.5 w-3.5 rounded-full border-2 border-sapphire/25 border-t-sapphire motion-safe:animate-spin" aria-hidden="true" />
                  {w['mcp.connect.waiting']}
                </span>
              ) : (
                <span className="text-xs text-slate/70">{fill(w['mcp.connect.plan'], { name: a.name })}</span>
              )}
            </div>
          </div>
        )}
      </li>
    );
  };

  return (
    <section data-connect-wizard data-connected-assistants className="flex w-full max-w-3xl flex-col gap-6 text-slate">
      <header className="flex flex-col gap-1.5">
        <h2 className="text-xl font-bold tracking-tight">{w['mcp.connect.title']}</h2>
        <p className="max-w-[62ch] text-sm leading-relaxed text-slate/75">{w['mcp.connect.lead']}</p>
        {!state.open.platform && <p className="text-sm font-semibold">{aw['mcp.assist.platformOff']}</p>}
        {state.open.platform && !state.open.school && <p className="text-sm font-semibold">{aw['mcp.assist.switchOff']}</p>}
      </header>

      <ul className="overflow-hidden rounded-2xl border border-slate/10 bg-white">{ASSISTANTS.map(row)}</ul>

      {message && (
        <p role="status" className="-mt-2 text-sm font-semibold text-emerald">
          {message}
        </p>
      )}

      {live && (
        <div data-connect-live className="flex flex-col gap-3">
          <div className="flex flex-col">
            <h3 className="text-sm font-bold">{w['mcp.connect.tryTitle']}</h3>
            <p className="text-xs text-slate/70">{fill(w['mcp.connect.tryLead'], { name: live.name })}</p>
          </div>
          <ul className="flex flex-wrap gap-2">
            {QUESTIONS.map(([label, q]) => (
              <li key={label}>
                <a data-connect-question={label} href={`${live.ask}${encodeURIComponent(w[q])}`} target="_blank" rel="noopener noreferrer" className={`inline-flex min-h-[44px] items-center gap-2 rounded-full border border-slate/15 bg-white px-4 text-sm font-semibold text-slate hover:border-sapphire ${focus}`}>
                  <AssistantLogo id={live.id} className="h-4 w-4" />
                  {w[label]}
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}

      {state.office && state.open.platform && (
        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-bold">{w['mcp.connect.manage']}</h3>
          <ul className="overflow-hidden rounded-2xl border border-slate/10 bg-white text-sm">
            <li className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-5">
              <span className="flex items-center gap-2 font-semibold">
                {w['mcp.connect.schoolSwitch']}
                <span className="font-normal text-slate/70">{state.open.school ? w['mcp.connect.on'] : w['mcp.connect.off']}</span>
              </span>
              <button type="button" className={quiet} disabled={busy} onClick={() => send({ action: 'school', enabled: !state.open.school }, null)}>
                {state.open.school ? aw['mcp.assist.turnOff'] : aw['mcp.assist.turnOn']}
              </button>
            </li>
            {state.principal && state.open.school && (
              <li data-teachers-switch className="flex flex-wrap items-center justify-between gap-3 border-t border-slate/10 px-4 py-3 sm:px-5">
                <span className="flex min-w-0 flex-col">
                  <span className="flex items-center gap-2 font-semibold">
                    {w['mcp.connect.teacherSwitch']}
                    <span className="font-normal text-slate/70">{state.open.teachers ? w['mcp.connect.on'] : w['mcp.connect.off']}</span>
                  </span>
                  <span className="max-w-[56ch] text-xs text-slate/70">{aw['mcp.assist.teachersHint']}</span>
                </span>
                <button type="button" className={quiet} disabled={busy} onClick={() => send({ action: 'teachers', enabled: !state.open.teachers }, null)}>
                  {state.open.teachers ? aw['mcp.assist.teachersTurnOff'] : aw['mcp.assist.teachersTurnOn']}
                </button>
              </li>
            )}
            {others.length > 0 && (
              <li className="flex flex-col gap-2 border-t border-slate/10 px-4 py-3 sm:px-5">
                <span className="font-semibold">{w['mcp.connect.others']}</span>
                <ul className="flex flex-col">
                  {others.map((g) => {
                    const a = assistantOf(g.clientName);
                    return (
                      <li key={g.grantId} data-assistant={g.grantId} className="flex flex-wrap items-center justify-between gap-3 py-1.5">
                        <span className="flex min-w-0 items-center gap-3">
                          {a ? <AssistantLogo id={a.id} className="h-5 w-5 shrink-0" /> : null}
                          <span className="min-w-0">
                            <span className="font-semibold">{g.clientName}</span> <span className="text-slate/70">{fill(w['mcp.connect.byPerson'], { name: g.byName, date: day(g.createdAt) })}</span>
                          </span>
                        </span>
                        <button type="button" className={quiet} disabled={busy} onClick={() => send({ action: 'disconnect', grantId: g.grantId }, aw['mcp.assist.disconnected'])}>
                          {aw['mcp.assist.disconnect']}
                        </button>
                        <div className="w-full">
                          <Controls key={`${g.grantId}-${g.paused}-${g.endsOn}-${(g.areas ?? []).join()}`} g={g} w={w} name={a?.name ?? g.clientName} busy={busy} send={send} day={day} />
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </li>
            )}
          </ul>
        </div>
      )}

      {state.activity && (state.activity.length > 0 || mine.length > 0) && (
        <div data-connect-activity className="flex flex-col gap-3">
          <div className="flex flex-col">
            <h3 className="text-sm font-bold">{w['mcp.activity.title']}</h3>
            <p className="max-w-[62ch] text-xs text-slate/70">{w['mcp.activity.lead']}</p>
          </div>
          {state.activity.length === 0 ? (
            <p className="text-sm text-slate/70">{w['mcp.activity.empty']}</p>
          ) : (
            <ul className="overflow-hidden rounded-2xl border border-slate/10 bg-white text-sm">
              {(allActivity ? state.activity : state.activity.slice(0, 8)).map((c, i) => {
                const a = assistantOf(c.clientName);
                return (
                  <li key={`${c.at}-${i}`} data-activity-row={c.outcome} className="flex items-start gap-3 border-t border-slate/10 px-4 py-3 first:border-t-0 sm:px-5">
                    <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-slate/10">{a ? <AssistantLogo id={a.id} className="h-4 w-4" /> : null}</span>
                    <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                      <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                        <span className="font-semibold">{w[toolWord(c.tool)]}</span>
                        {c.outcome !== 'ok' && (
                          <span className="rounded-full bg-tangerine/10 px-2 py-0.5 text-xs font-semibold text-slate">{c.outcome === 'refused' ? w['mcp.activity.refused'] : w['mcp.activity.failed']}</span>
                        )}
                      </span>
                      <span className="flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-slate/70">
                        {[c.areas.map((id) => w[`module.${id}`]).join(', '), c.rows > 0 ? fill(w['mcp.activity.rows'], { n: c.rows }) : '', state.office ? (c.mine ? w['mcp.activity.you'] : c.byName) : '', when(c.at)]
                          .filter(Boolean)
                          .map((part) => (
                            <span key={part}>{part}</span>
                          ))}
                      </span>
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
          {!allActivity && state.activity.length > 8 && (
            <button type="button" className={`${quiet} self-start`} onClick={() => setAllActivity(true)}>
              {fill(w['mcp.activity.more'], { n: state.activity.length })}
            </button>
          )}
        </div>
      )}

      <ul data-connect-trust className="flex flex-wrap gap-x-6 gap-y-2 text-xs text-slate/75">
        {(['mcp.connect.safe1', 'mcp.connect.safe2', 'mcp.connect.safe3'] as const).map((k) => (
          <li key={k} className="flex items-center gap-2">
            <svg viewBox="0 0 16 16" className="h-3.5 w-3.5 text-emerald" aria-hidden="true">
              <path fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" d="m3.5 8.5 3 3 6-7" />
            </svg>
            {w[k]}
          </li>
        ))}
      </ul>
    </section>
  );
}

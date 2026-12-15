'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { ASSISTANTS } from '@/lib/mcp/assistant-names';
import { fill, type ConnectWords } from '@/components/mcp/mcp-words';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';

// SchoolingRoot Connect (C620): the person picks the assistant they already use, and its plan; one tap copies our
// address and opens that assistant's own connector page; they paste it and approve on our page with one code. This
// card notices the new connection by itself ("Claude is connected"), then offers Continue in Claude and one-tap
// questions that open the assistant with the question typed (no school data in the link: the question only).
// A free plan may not offer connectors: the card says so and points to Ask, the app's own assistant.

type Pick = { id: (typeof ASSISTANTS)[number]['id'] | 'other'; plan: 'paid' | 'free' };
type Grant = { grantId: string; clientName: string; mine: boolean };
type State = { grants: Grant[]; open: { platform: boolean; school: boolean; teachers?: boolean }; office: boolean; principal?: boolean };

const CHOICES: readonly Pick[] = [
  { id: 'claude', plan: 'paid' },
  { id: 'claude', plan: 'free' },
  { id: 'openai', plan: 'paid' },
  { id: 'openai', plan: 'free' },
];
const QUESTIONS = ['mcp.connect.q.brief', 'mcp.connect.q.fees', 'mcp.connect.q.risk', 'mcp.connect.q.week'] as const;
const POLL_MS = 4000;
const POLL_FOR_MS = 10 * 60 * 1000;

const assistantOf = (clientName: string) => ASSISTANTS.find((a) => clientName.toLowerCase().includes(a.name.toLowerCase()));

export function ConnectWizard({ w }: { w: ConnectWords }) {
  const [state, setState] = useState<State | null>(null);
  const [pick, setPick] = useState<Pick | null>(null);
  const [adding, setAdding] = useState(false);
  const [waiting, setWaiting] = useState(false);
  const [copied, setCopied] = useState(false);
  const known = useRef<Set<string> | null>(null);
  const [fresh, setFresh] = useState<Grant | null>(null);
  const address = typeof window === 'undefined' ? '' : `${window.location.origin}/api/mcp`;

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
      setFresh(added);
      setWaiting(false);
      setAdding(false);
      setPick(null);
    }
  }, []);
  useEffect(() => void load(), [load]);
  // While the person is connecting in the other tab, look for the new connection every few seconds (ten minutes at most).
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

  if (!state) return null;
  const mayConnect = state.open.platform && state.open.school && (state.office || state.principal === true || state.open.teachers === true);
  if (!mayConnect) return null;
  const mine = state.grants.filter((g) => g.mine);
  const connected = fresh ?? mine[0] ?? null;
  const live = connected ? assistantOf(connected.clientName) : undefined;
  const chosen = pick && pick.id !== 'other' ? ASSISTANTS.find((a) => a.id === pick.id) : undefined;
  const showPicker = !connected || adding;

  return (
    <Card data-connect-wizard className="flex w-full flex-col gap-4 text-slate">
      {connected && !adding && (
        <section data-connect-live className="flex flex-col gap-3 rounded-xl bg-emerald/10 p-4">
          <p className="text-base font-bold">{fill(w['mcp.connect.connected'], { name: connected.clientName })}</p>
          <p className="text-sm">{w['mcp.connect.connectedLead']}</p>
          <div className="flex flex-wrap gap-2">
            {live && (
              <a data-connect-continue href={`${live.ask}${encodeURIComponent(w['mcp.connect.q.brief'])}`} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-[44px] items-center rounded-md bg-sapphire px-4 text-sm font-semibold text-white">
                {fill(w['mcp.connect.continue'], { name: live.name })}
              </a>
            )}
            <Button variant="outline" onClick={() => setAdding(true)}>
              {w['mcp.connect.addAnother']}
            </Button>
          </div>
          {live && (
            <div className="flex flex-col gap-2">
              <p className="text-sm font-bold">{w['mcp.connect.tryTitle']}</p>
              <ul className="flex flex-wrap gap-2">
                {QUESTIONS.map((k) => (
                  <li key={k}>
                    <a data-connect-question={k} href={`${live.ask}${encodeURIComponent(w[k])}`} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-[44px] items-center rounded-full border border-slate/20 bg-white px-4 text-sm font-semibold text-slate">
                      {w[k]}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      )}

      {showPicker && !pick && (
        <section data-connect-pick className="flex flex-col gap-3">
          <h2 className="text-lg font-bold">{w['mcp.connect.which']}</h2>
          <p className="text-sm text-slate/80">{w['mcp.connect.whichLead']}</p>
          <div className="grid gap-2 sm:grid-cols-2">
            {CHOICES.map((c) => {
              const a = ASSISTANTS.find((x) => x.id === c.id)!;
              return (
                <button key={`${c.id}-${c.plan}`} type="button" data-connect-choice={`${c.id}-${c.plan}`} onClick={() => setPick(c)} className="flex min-h-[64px] items-center justify-between gap-2 rounded-xl border border-slate/15 bg-white px-4 text-left text-base font-bold hover:border-sapphire">
                  <span>{a.name}</span>
                  <span className={`rounded-full px-2 py-0.5 text-xs font-bold ${c.plan === 'paid' ? 'bg-emerald-text text-white' : 'bg-slate/10 text-slate'}`}>{c.plan === 'paid' ? w['mcp.connect.paid'] : w['mcp.connect.free']}</span>
                </button>
              );
            })}
            <button type="button" data-connect-choice="other" onClick={() => setPick({ id: 'other', plan: 'paid' })} className="flex min-h-[64px] items-center rounded-xl border border-slate/15 bg-white px-4 text-left text-base font-bold hover:border-sapphire sm:col-span-2">
              {w['mcp.connect.other']}
            </button>
          </div>
        </section>
      )}

      {pick && (
        <section data-connect-steps={pick.id} className="flex flex-col gap-3">
          <h2 className="text-lg font-bold">{chosen ? fill(w['mcp.connect.stepsTitle'], { name: chosen.name }) : w['mcp.connect.other']}</h2>
          {pick.plan === 'free' && <p data-connect-free className="rounded-lg bg-tangerine/15 p-3 text-sm font-semibold">{w['mcp.connect.freeNote']}</p>}
          <ol className="flex list-decimal flex-col gap-2 pl-5 text-sm">
            <li>{chosen ? fill(w['mcp.connect.step1'], { name: chosen.name }) : w['mcp.connect.step1Other']}</li>
            <li>{w['mcp.connect.step2']}</li>
            <li>{w['mcp.connect.step3']}</li>
          </ol>
          <div className="flex flex-wrap items-center gap-2">
            {chosen && (
              <a
                data-connect-open={chosen.id}
                href={chosen.href}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => {
                  void copy();
                  setWaiting(true);
                }}
                className="inline-flex min-h-[44px] items-center rounded-md bg-sapphire px-4 text-sm font-semibold text-white"
              >
                {fill(w['mcp.connect.open'], { name: chosen.name })}
              </a>
            )}
            <Button
              variant="outline"
              onClick={() => {
                void copy();
                setWaiting(true);
              }}
            >
              {copied ? w['mcp.connect.copied'] : w['mcp.connect.copy']}
            </Button>
            <Button variant="outline" onClick={() => setPick(null)}>
              {w['mcp.connect.back']}
            </Button>
          </div>
          <code data-connect-address className="break-all rounded bg-slate/5 px-2 py-1 text-sm">{address}</code>
          {waiting && (
            <p data-connect-waiting role="status" className="text-sm font-semibold text-sapphire">
              {w['mcp.connect.waiting']}
            </p>
          )}
          {pick.plan === 'free' && (
            <a href="/app/ask" className="inline-flex min-h-[44px] items-center text-sm font-semibold text-sapphire underline">
              {w['mcp.connect.useAsk']}
            </a>
          )}
        </section>
      )}

      <section data-connect-trust className="flex flex-col gap-2 border-t border-slate/10 pt-3">
        <h3 className="text-sm font-bold">{w['mcp.connect.trustTitle']}</h3>
        <ul className="flex list-disc flex-col gap-1 pl-5 text-sm text-slate/80">
          <li>{w['mcp.connect.trust1']}</li>
          <li>{w['mcp.connect.trust2']}</li>
          <li>{w['mcp.connect.trust3']}</li>
          <li>{w['mcp.connect.trust4']}</li>
        </ul>
      </section>
    </Card>
  );
}

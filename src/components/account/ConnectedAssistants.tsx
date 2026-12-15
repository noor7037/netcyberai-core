'use client';

import { useCallback, useEffect, useState } from 'react';
import { useStepUp } from '@/components/auth/StepUp';
import { fill, type AssistWords } from '@/components/mcp/mcp-words';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';

// "Connected assistants" (docs/45 §2): the assistants that can look things up in the school, read only, each with
// Disconnect, which stops it at its next call. The principal and the office admin see everyone's at the school and
// can switch assistants off for the whole school (on again asks for the authenticator).
type Grant = { grantId: string; clientName: string; createdAt: string; lastUsedAt: string | null; calls30d: number; mine: boolean; byName: string };
type State = { grants: Grant[]; office: boolean; principal?: boolean; open: { platform: boolean; school: boolean; teachers?: boolean } };

export function ConnectedAssistants({ w }: { w: AssistWords }) {
  const { stepUpFetch } = useStepUp();
  const [state, setState] = useState<State | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const day = (iso: string) => new Date(iso).toLocaleDateString(w.lang === 'hi' ? 'hi-IN' : 'en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

  const load = useCallback(() => {
    fetch('/api/auth/assistants')
      .then((r) => (r.ok ? r.json() : null))
      .then((s: State | null) => setState(s))
      .catch(() => setState(null));
  }, []);
  useEffect(load, [load]);

  const send = async (body: unknown, done: string | null) => {
    setBusy(true);
    setMessage(null);
    const res = await stepUpFetch('/api/auth/assistants', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).catch(() => null);
    setBusy(false);
    setMessage(res?.ok ? done : w['mcp.assist.failed']);
    load();
  };

  if (!state) return null;
  const mine = state.grants.filter((g) => g.mine);
  const others = state.grants.filter((g) => !g.mine);
  const row = (g: Grant) => (
    <li key={g.grantId} data-assistant={g.grantId} className="flex flex-wrap items-center justify-between gap-2 border-t border-slate/10 py-2 first:border-t-0">
      <div className="flex min-w-0 flex-col text-sm">
        <span className="font-semibold">{g.clientName}</span>
        {!g.mine && g.byName && <span className="text-slate/80">{fill(w['mcp.assist.by'], { name: g.byName })}</span>}
        <span className="text-slate/80">
          {fill(w['mcp.assist.connected'], { date: day(g.createdAt) })} · {g.lastUsedAt ? fill(w['mcp.assist.lastUsed'], { date: day(g.lastUsedAt) }) : w['mcp.assist.never']}
        </span>
        <span className="text-slate/80">{fill(w['mcp.assist.calls'], { n: g.calls30d })}</span>
      </div>
      <Button type="button" variant="outline" className="min-h-[44px]" disabled={busy} onClick={() => send({ action: 'disconnect', grantId: g.grantId }, w['mcp.assist.disconnected'])}>
        {w['mcp.assist.disconnect']}
      </Button>
    </li>
  );

  const canConnect = state.open.platform && state.open.school && (state.office || state.principal === true || state.open.teachers === true);
  return (
    <Card data-connected-assistants className="flex w-full max-w-md flex-col gap-3 text-slate">
      <h2 className="text-base font-bold">{w['mcp.assist.title']}</h2>
      <p className="text-sm text-slate/80">{w['mcp.assist.lead']}</p>
      {!state.open.platform && <p className="text-sm">{w['mcp.assist.platformOff']}</p>}
      {canConnect && <ConnectButtons w={w} />}
      {state.grants.length === 0 && <p className="text-sm">{w['mcp.assist.none']}</p>}
      {mine.length > 0 && (
        <section className="flex flex-col gap-1">
          <h3 className="text-sm font-bold">{w['mcp.assist.mine']}</h3>
          <ul>{mine.map(row)}</ul>
        </section>
      )}
      {state.office && others.length > 0 && (
        <section className="flex flex-col gap-1">
          <h3 className="text-sm font-bold">{w['mcp.assist.school']}</h3>
          <ul>{others.map(row)}</ul>
        </section>
      )}
      {state.office && state.open.platform && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate/10 pt-3 text-sm">
          <span>{state.open.school ? w['mcp.assist.switchOn'] : w['mcp.assist.switchOff']}</span>
          <Button type="button" variant="outline" className="min-h-[44px]" disabled={busy} onClick={() => send({ action: 'school', enabled: !state.open.school }, null)}>
            {state.open.school ? w['mcp.assist.turnOff'] : w['mcp.assist.turnOn']}
          </Button>
        </div>
      )}
      {state.principal && state.open.platform && state.open.school && (
        <div data-teachers-switch className="flex flex-col gap-2 border-t border-slate/10 pt-3 text-sm">
          <span>{state.open.teachers ? w['mcp.assist.teachersOn'] : w['mcp.assist.teachersOff']}</span>
          <span className="text-slate/80">{w['mcp.assist.teachersHint']}</span>
          <Button type="button" variant="outline" className="min-h-[44px] self-start" disabled={busy} onClick={() => send({ action: 'teachers', enabled: !state.open.teachers }, null)}>
            {state.open.teachers ? w['mcp.assist.teachersTurnOff'] : w['mcp.assist.teachersTurnOn']}
          </Button>
        </div>
      )}
      {message && (
        <p role="status" className="text-sm">
          {message}
        </p>
      )}
    </Card>
  );
}

// C619: one tap per assistant: our address is copied and the assistant's own connector page opens; the person pastes
// it there and approves on our page. Only an assistant's directory listing could skip the paste.
const ASSISTANTS = [
  { id: 'claude', key: 'mcp.assist.connectClaude', href: 'https://claude.ai/settings/connectors' },
  { id: 'chatgpt', key: 'mcp.assist.connectChatgpt', href: 'https://chatgpt.com/#settings/Connectors' },
] as const;
function ConnectButtons({ w }: { w: AssistWords }) {
  const [copied, setCopied] = useState(false);
  const address = typeof window === 'undefined' ? '' : `${window.location.origin}/api/mcp`;
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(address);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };
  return (
    <section data-assist-connect className="flex flex-col gap-2 rounded-lg bg-slate/5 p-3">
      <h3 className="text-sm font-bold">{w['mcp.assist.connectTitle']}</h3>
      <p className="text-sm text-slate/80">{w['mcp.assist.connectLead']}</p>
      <div className="flex flex-wrap gap-2">
        {ASSISTANTS.map((a) => (
          <a key={a.id} data-assist-connect-to={a.id} href={a.href} target="_blank" rel="noopener noreferrer" onClick={() => void copy()} className="inline-flex min-h-[44px] items-center rounded-md bg-sapphire px-4 text-sm font-semibold text-white">
            {w[a.key]}
          </a>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span className="font-semibold">{w['mcp.assist.address']}</span>
        <code data-assist-address className="break-all rounded bg-white px-2 py-1">{address}</code>
        <Button variant="outline" onClick={() => void copy()}>
          {copied ? w['mcp.assist.copied'] : w['mcp.assist.copy']}
        </Button>
      </div>
    </section>
  );
}

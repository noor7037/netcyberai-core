'use client';

import { useState } from 'react';
import { Input } from '@/components/ui/Input';
import type { Words } from '@/lib/family/fill';
import { Named } from './Named';
import { errorWords, familyApi } from '../client';

// The parent's answer to an assistant asking to connect (docs/51 §8; C615, C633, C635): which one child it may read,
// the parent PIN typed here (a fresh check, not the parent-mode cookie), what it can and cannot do, and the notice that
// the assistant's own account may keep the conversation. Allow and Deny each send the assistant back with its answer.
export type ConnectChild = { childId: string; firstName: string };

export function ConnectAssistantCard({ w, client, children, query, parentHere = false }: { w: Words; client: string; children: ConnectChild[]; query: string; parentHere?: boolean }) {
  const [childId, setChildId] = useState(children[0]?.childId ?? '');
  const [pin, setPin] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const answer = async (decision: 'allow' | 'deny') => {
    setBusy(true);
    setError('');
    const r = await familyApi<{ redirect?: string; minutes?: number }>('/api/family/oauth/consent', 'POST', { decision, query, childId, pin });
    if (r.ok && r.data.redirect) {
      window.location.assign(r.data.redirect);
      return;
    }
    setBusy(false);
    setError(r.ok ? w['fam.err.network'] : errorWords(w, r.error, { minutes: Number((r.data as { minutes?: number } | undefined)?.minutes ?? 1) }));
  };
  return (
    <section data-family-connect aria-labelledby="fam-connect" className="flex flex-col gap-4">
      <h2 id="fam-connect" className="text-xl font-extrabold text-ink">
        <Named text={w['fam.mcp.connect.title']} name={client} />
      </h2>
      <p className="text-base text-slate">{w['fam.mcp.connect.lead']}</p>
      {parentHere && <p data-connect-parent-here className="rounded-xl bg-gold/15 px-3 py-2 text-sm font-semibold text-ink">{w['fam.mcp.connect.parentHere']}</p>}
      <p className="text-sm text-slate">{w['fam.mcp.connect.notChecked']}</p>
      <div className="flex flex-col gap-2 rounded-xl bg-off-white p-3">
        <p className="text-sm font-bold text-ink">{w['fam.mcp.can']}</p>
        <p className="text-sm font-bold text-ink">
          <Named text={w['fam.mcp.cannot']} slot="[CHILD]" name="[CHILD]" />
        </p>
        <p className="text-sm text-slate">{w['fam.mcp.connect.days']}</p>
      </div>
      <p data-connect-keeps className="text-sm text-ink">
        {w['fam.mcp.keeps']}
      </p>
      <form
        className="flex flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          void answer('allow');
        }}
      >
        <label className="flex flex-col gap-1 text-sm font-semibold text-ink">
          {w['fam.mcp.connect.child']}
          <select data-connect-child value={childId} onChange={(e) => setChildId(e.target.value)} className="min-h-[44px] rounded-lg border border-slate/40 bg-white px-3 text-base text-ink">
            {children.map((c) => (
              <option key={c.childId} value={c.childId}>
                {c.firstName}
              </option>
            ))}
          </select>
        </label>
        <Input
          id="fam-connect-pin"
          label={w['fam.mcp.connect.pin']}
          type="password"
          inputMode="numeric"
          pattern="[0-9]*"
          autoComplete="current-password"
          maxLength={6}
          required
          requiredText={w['fam.child.required']}
          value={pin}
          onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
          error={error || undefined}
        />
        <div className="flex flex-col gap-2 sm:flex-row">
          <button
            type="submit"
            data-connect-allow
            disabled={busy || pin.length !== 6 || !childId}
            className="fam-press min-h-[44px] rounded-full bg-ink px-5 text-base font-bold text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink disabled:opacity-60"
          >
            {w['fam.mcp.connect.allow']}
          </button>
          <button
            type="button"
            data-connect-deny
            disabled={busy}
            onClick={() => void answer('deny')}
            className="fam-press min-h-[44px] rounded-full px-5 text-base font-bold text-ink underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink disabled:opacity-60"
          >
            {w['fam.mcp.connect.deny']}
          </button>
        </div>
      </form>
    </section>
  );
}

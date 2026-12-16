'use client';

import { useState } from 'react';
import { ASSISTANTS } from '@/lib/mcp/assistant-names';
import { sameInkOnBothSides } from '@/lib/family/day-text';
import { fill, type Words } from '@/lib/family/fill';
import { errorWords, familyApi } from '../client';
import { Named } from './Named';

// The parent's assistants (docs/51 §8; C615, C633, C635): the address to paste, how to connect in plain steps, what the
// assistant can and cannot do, questions to try, the notice that the assistant's account may keep the conversation, and
// every connection with its child, last use, calls in 30 days and a one-tap disconnect. Behind the parent PIN.
export type FamilyGrantView = { grantId: string; childId: string; clientName: string; lastUsedAt: string | null; expiresAt: string; calls30d: number };

export function FamilyAssistantsSection({ w, address, open, grants: first, names, lang }: { w: Words; address: string; open: boolean; grants: FamilyGrantView[]; names: Record<string, string>; lang: 'en' | 'hi' }) {
  const [grants, setGrants] = useState(first);
  const [copied, setCopied] = useState(false);
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState<string | null>(null);
  const day = (iso: string) => sameInkOnBothSides(new Date(iso).toLocaleDateString(lang === 'hi' ? 'hi-IN' : 'en-IN', { day: 'numeric', month: 'short', timeZone: 'Asia/Kolkata' }));
  const disconnect = async (grantId: string) => {
    setBusy(grantId);
    const r = await familyApi<{ grants: FamilyGrantView[] }>('/api/family/assistants', 'POST', { action: 'disconnect', grantId });
    setBusy(null);
    if (!r.ok) return setStatus(errorWords(w, r.error));
    setGrants(r.data.grants);
    setStatus(w['fam.mcp.disconnected']);
  };
  return (
    <section data-family-assistants aria-labelledby="fam-mcp" className="fam-card flex flex-col gap-4 bg-white p-4">
      <h2 id="fam-mcp" className="text-base font-extrabold text-ink">
        {w['fam.mcp.title']}
      </h2>
      <p className="text-sm text-slate">{w['fam.mcp.lead']}</p>
      {!open ? (
        <p className="text-sm font-semibold text-ink">{w['fam.mcp.off']}</p>
      ) : (
        <>
          <div className="flex flex-col gap-2 rounded-xl bg-off-white p-3">
            <p className="text-sm font-bold text-ink">{w['fam.mcp.address']}</p>
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <code data-mcp-address data-host className="min-w-0 flex-1 break-all rounded-lg bg-white px-3 py-2 text-sm text-ink">
                {address}
              </code>
              <button
                type="button"
                data-mcp-copy
                onClick={() => void navigator.clipboard?.writeText(address).then(() => setCopied(true), () => {})}
                className="fam-press min-h-[44px] shrink-0 rounded-full bg-ink px-5 text-base font-bold text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
              >
                {copied ? w['fam.mcp.copied'] : w['fam.mcp.copy']}
              </button>
            </div>
          </div>
          <div className="flex flex-col gap-2">
            <p className="text-sm font-bold text-ink">{w['fam.mcp.how']}</p>
            <ol className="flex list-decimal flex-col gap-1 pl-5 text-sm text-ink">
              <li>{w['fam.mcp.step1']}</li>
              <li>{w['fam.mcp.step2']}</li>
              <li>{w['fam.mcp.step3']}</li>
            </ol>
            <ul className="flex flex-wrap gap-2">
              {ASSISTANTS.filter((a) => a.id !== 'mistral').map((a) =>
                a.status === 'open' && a.href ? (
                  <li key={a.id}>
                    <a href={a.href} target="_blank" rel="noopener noreferrer" data-mcp-assistant={a.id} data-host className="fam-press inline-flex min-h-[44px] items-center rounded-full border border-slate/40 px-4 text-sm font-bold text-ink">
                      {a.name}
                    </a>
                  </li>
                ) : (
                  <li key={a.id} data-mcp-assistant-soon={a.id} data-host className="inline-flex min-h-[44px] items-center rounded-full bg-off-white px-4 text-sm text-slate">
                    {fill(w['fam.mcp.soon'], { name: a.name })}
                  </li>
                )
              )}
            </ul>
          </div>
          <div className="flex flex-col gap-1 rounded-xl bg-off-white p-3">
            <p className="text-sm font-bold text-ink">{w['fam.mcp.can']}</p>
            <p className="text-sm font-bold text-ink">
              <Named text={w['fam.mcp.cannot']} slot="[CHILD]" name="[CHILD]" />
            </p>
          </div>
          <div className="flex flex-col gap-1">
            <p className="text-sm font-bold text-ink">{w['fam.mcp.try']}</p>
            <ul className="flex flex-col gap-1 text-sm text-ink">
              <li>“{w['fam.mcp.try.1']}”</li>
              <li>“{w['fam.mcp.try.2']}”</li>
              <li>“{w['fam.mcp.try.3']}”</li>
            </ul>
          </div>
          <p className="text-sm text-slate">{w['fam.mcp.keeps']}</p>
        </>
      )}
      <div className="flex flex-col gap-2">
        <p className="text-sm font-bold text-ink">{w['fam.mcp.connected']}</p>
        {grants.length === 0 ? (
          <p className="text-sm text-slate">{w['fam.mcp.none']}</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {grants.map((g) => (
              <li key={g.grantId} data-mcp-grant className="flex flex-col gap-2 rounded-xl bg-off-white p-3 sm:flex-row sm:items-center">
                <div className="min-w-0 flex-1 text-sm text-ink">
                  <p className="font-bold">
                    <Named text={fill(w['fam.mcp.forChild'], { child: names[g.childId] ?? '' })} name={g.clientName} />
                  </p>
                  <p className="text-slate">
                    {g.lastUsedAt ? fill(w['fam.mcp.lastUsed'], { day: day(g.lastUsedAt) }) : w['fam.mcp.never']} · {fill(w['fam.mcp.calls'], { n: g.calls30d })} · {fill(w['fam.mcp.until'], { day: day(g.expiresAt) })}
                  </p>
                </div>
                <button
                  type="button"
                  data-mcp-disconnect
                  disabled={busy === g.grantId}
                  onClick={() => void disconnect(g.grantId)}
                  className="fam-press min-h-[44px] shrink-0 rounded-full px-4 text-sm font-bold text-ink underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink disabled:opacity-60"
                >
                  {w['fam.mcp.disconnect']}
                </button>
              </li>
            ))}
          </ul>
        )}
        {status && (
          <p role="status" className="text-sm font-semibold text-ink">
            {status}
          </p>
        )}
      </div>
    </section>
  );
}

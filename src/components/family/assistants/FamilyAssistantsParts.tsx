'use client';

import { useState } from 'react';
import { fill, type Words } from '@/lib/family/fill';
import { errorWords, familyApi } from '../client';
import { Named } from './Named';

// The two parts of the parent's assistants section that need the phone: copying the address, and the connections with
// their one-tap disconnect. The rest is drawn on the server (FamilyAssistantsSection), days included, so the parent page
// stays inside its first-load budget (scripts/check_family_budget.py).
export type FamilyGrantView = { grantId: string; childId: string; clientName: string; lastUsedAt: string | null; expiresAt: string; calls30d: number };
type GrantRow = FamilyGrantView & { lastUsedDay: string | null; untilDay: string };

export function CopyAddress({ address, copy, copied: done }: { address: string; copy: string; copied: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      data-mcp-copy
      onClick={() => void navigator.clipboard?.writeText(address).then(() => setCopied(true), () => {})}
      className="fam-press min-h-[44px] shrink-0 rounded-full bg-ink px-5 text-base font-bold text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
    >
      {copied ? done : copy}
    </button>
  );
}

// A disconnect ends the grant on the server at once; the row leaves the list here.
export function ConnectedGrants({ w, grants: first, names }: { w: Words; grants: GrantRow[]; names: Record<string, string> }) {
  const [grants, setGrants] = useState(first);
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState<string | null>(null);
  const disconnect = async (grantId: string) => {
    setBusy(grantId);
    const r = await familyApi('/api/family/assistants', 'POST', { action: 'disconnect', grantId });
    setBusy(null);
    if (!r.ok) return setStatus(errorWords(w, r.error));
    setGrants((now) => now.filter((g) => g.grantId !== grantId));
    setStatus(w['fam.mcp.disconnected']);
  };
  return (
    <>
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
                  {g.lastUsedDay ? fill(w['fam.mcp.lastUsed'], { day: g.lastUsedDay }) : w['fam.mcp.never']} · {fill(w['fam.mcp.calls'], { n: g.calls30d })} · {fill(w['fam.mcp.until'], { day: g.untilDay })}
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
    </>
  );
}

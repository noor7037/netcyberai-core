'use client';

import { useState } from 'react';
import { useStepUp } from '@/components/auth/StepUp';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { fill, type ConsentWords } from './mcp-words';

// The staff MCP's consent (docs/45 §2): who asks, for which school, and what it can and cannot do. Allowing asks for
// the authenticator again (step-up); the server checks everything once more before it makes the grant.
export function ConsentCard({ w, client, school, role, query, drafts, local }: { w: ConsentWords; client: string; school: string; role: string; query: string; drafts: boolean; local: boolean }) {
  const { stepUpFetch } = useStepUp();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  const decide = async (decision: 'allow' | 'deny') => {
    setBusy(true);
    setFailed(false);
    const res = await stepUpFetch('/api/oauth/consent', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ decision, query }) }).catch(() => null);
    const data = res ? ((await res.json().catch(() => null)) as { redirect?: string } | null) : null;
    if (res?.ok && data?.redirect) {
      window.location.href = data.redirect;
      return;
    }
    setBusy(false);
    setFailed(true);
  };

  return (
    <Card data-mcp-consent className="flex w-full max-w-lg flex-col gap-4 p-6 text-slate">
      <h1 className="text-xl font-bold">{w['mcp.consent.title']}</h1>
      <p>{fill(w['mcp.consent.lead'], { client, school, role })}</p>
      <ul className="flex list-disc flex-col gap-2 pl-5 text-sm">
        <li>{w['mcp.consent.can']}</li>
        {drafts && <li>{w['mcp.consent.drafts']}</li>}
        <li className="font-semibold">{drafts ? w['mcp.consent.cannotDraft'] : w['mcp.consent.cannot']}</li>
        <li>{w['mcp.consent.names']}</li>
        <li>{w['mcp.consent.stop']}</li>
      </ul>
      {local && (
        <p role="note" className="rounded-md border border-amber-text/30 bg-amber/10 p-3 text-sm font-medium text-amber-text">
          {w['mcp.consent.local']}
        </p>
      )}
      <p className="text-sm text-slate/80">{w['mcp.consent.check']}</p>
      {failed && (
        <p role="alert" className="text-sm font-medium text-red-800">
          {w['mcp.consent.failed']}
        </p>
      )}
      <div className="flex flex-wrap gap-3">
        <Button type="button" onClick={() => decide('allow')} disabled={busy} className="min-h-[44px]">
          {busy ? w['mcp.consent.working'] : drafts ? w['mcp.consent.allowDrafts'] : w['mcp.consent.allow']}
        </Button>
        <Button type="button" variant="outline" onClick={() => decide('deny')} disabled={busy} className="min-h-[44px]">
          {w['mcp.consent.deny']}
        </Button>
      </div>
    </Card>
  );
}

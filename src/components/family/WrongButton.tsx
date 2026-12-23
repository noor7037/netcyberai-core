'use client';

import { useState } from 'react';
import type { Words } from '@/lib/family/fill';
import { familyApi } from './client';

// "This is wrong" under a tutor's answer (C649): one tap, nothing to type. The label says who will read the answer, so
// the child knows before tapping; the answer's chat shows it was sent until the screen is opened again.
export function WrongButton({ w, messageId }: { w: Words; messageId: string }) {
  const [state, setState] = useState<'idle' | 'sending' | 'sent' | 'failed'>('idle');
  const send = async () => {
    setState('sending');
    const r = await familyApi('/api/family/report', 'POST', { messageId });
    setState(r.ok ? 'sent' : 'failed');
  };
  return (
    <div data-wrong={state} className="flex flex-wrap items-center gap-x-3 gap-y-1">
      {state !== 'sent' && (
        <button type="button" data-wrong-button disabled={state === 'sending'} onClick={() => void send()} className="fam-press inline-flex min-h-[44px] items-center rounded-full bg-white px-4 text-sm font-bold text-ink ring-1 ring-ink/15">
          {w['fam.report.answer']}
        </button>
      )}
      <p aria-live="polite" className="text-sm font-semibold text-slate">
        {state === 'sent' ? w['fam.report.sent'] : state === 'failed' ? w['fam.report.failed'] : ''}
      </p>
    </div>
  );
}

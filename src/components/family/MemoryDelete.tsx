'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { familyApi } from './client';

// C655: the parent's Delete on one subject's note, asked twice (POST /api/family/learning-memory).

const LINK = 'fam-press min-h-[44px] shrink-0 rounded-full px-4 text-sm font-bold text-ink underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink disabled:opacity-60';

export function MemoryDelete({ childId, subject, words }: { childId: string; subject: string; words: { remove: string; label: string; confirm: string; keep: string; failed: string } }) {
  const router = useRouter();
  const [step, setStep] = useState<'idle' | 'ask' | 'failed'>('idle');
  const remove = async () => {
    setStep('idle');
    const r = await familyApi('/api/family/learning-memory', 'POST', { childId, subject });
    if (r.ok) router.refresh();
    else setStep('failed');
  };
  return (
    <span className="flex flex-wrap items-center gap-2">
      {step === 'ask' ? (
        <>
          <button type="button" onClick={() => void remove()} className={LINK}>
            {words.confirm}
          </button>
          <button type="button" onClick={() => setStep('idle')} className={LINK}>
            {words.keep}
          </button>
        </>
      ) : (
        <>
          {step === 'failed' && <span role="status" className="text-sm text-slate">{words.failed}</span>}
          <button type="button" aria-label={words.label} onClick={() => setStep('ask')} className={LINK}>
            {words.remove}
          </button>
        </>
      )}
    </span>
  );
}

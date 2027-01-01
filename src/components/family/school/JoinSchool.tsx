'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Button } from '@/components/family/ui/Button';
import type { Words } from '@/lib/family/fill';
import { familyApi } from '../client';
import { forgetJoinCode, takeJoinCode } from './join-code';
import { JoinLater } from './JoinLater';

// The school's link (C689): the code is already in it, so nothing is typed. `next` is where a parent who is not ready
// goes first (sign in, or the first steps); the app's home brings them back here. Ready: one tap connects.
export function JoinSchool({ w, next }: { w: Words; next: string | null }) {
  const router = useRouter();
  const [code, setCode] = useState<string | null | undefined>(undefined);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [dead, setDead] = useState(false); // the code is used or too old: trying again cannot help
  useEffect(() => setCode(takeJoinCode()), []);
  if (code === undefined) return null;
  const connect = async () => {
    setBusy(true);
    setError('');
    const r = await familyApi('/api/family/school/connect', 'POST', { code });
    setBusy(false);
    // A used or old code stays wrong: forget it, so the app does not bring the parent back here again.
    if (r.ok || r.error === 'bad_code' || r.error === 'bad_request') forgetJoinCode();
    if (!r.ok) {
      // The parent area closed itself meanwhile: the PIN is asked again on this page, and the link still waits.
      if (r.error === 'parent_pin_required') return router.refresh();
      setDead(r.error === 'bad_code' || r.error === 'bad_request' || r.error === 'too_many_tries');
      return setError(r.error === 'too_many_tries' ? w['fam.school.tooMany'] : r.error === 'bad_code' || r.error === 'bad_request' ? w['c689.join.old'] : w['fam.school.saveError']);
    }
    router.replace('/family/parent#school');
    router.refresh();
  };
  return (
    <div data-join-school={code ? 'ready' : 'none'} className="flex flex-col gap-4">
      <h1 className="text-2xl font-extrabold text-ink">{w['c689.join.title']}</h1>
      <p className="text-base text-slate">{w[!code ? 'c689.join.none' : next ? 'c689.join.first' : 'c689.join.lead']}</p>
      {error && <p role="alert" className="text-base font-semibold text-red-800">{error}</p>}
      {code && !dead && (
        <Button disabled={busy} className="w-full" data-join-go onClick={() => (next ? router.push(next) : void connect())}>
          {w[next ? 'c689.join.continue' : 'c689.join.connect']}
        </Button>
      )}
      {/* Going on without connecting forgets the link, so the app does not bring the parent back here. */}
      {(!code || !next) && <JoinLater label={w['c689.join.open']} main={!code || dead} />}
    </div>
  );
}

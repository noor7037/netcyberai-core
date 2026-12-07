'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Button } from '@/components/ui/Button';

const BOARDS = ['CBSE', 'ICSE', 'STATE', 'IB', 'OTHER'] as const;
const TENANT_TYPES = ['school', 'coaching', 'college'] as const;
// ISO-style country-subdivision codes. Not a hardcoded assumption that
// every school is Haryana (that was the bug) -- an explicit, required
// choice at onboarding. Extend this list as real schools in new
// jurisdictions actually sign up; a plugin registry for one entry each
// would be architecture for its own sake (Pre-F Architecture Hardening,
// REJECTED list).
const JURISDICTIONS = ['IN-HR', 'IN-DL', 'IN-UP', 'IN-MH', 'IN-KA'] as const;

// "Tenant Created" -- the first step this prompt can act on (Lead and
// Approved are pre-tenant, PRD §7.2). Every new row lands at
// onboarding_stage='tenant_created' and pilot_allow_outbound=false by
// column default; this form has no field for either, on purpose.
export function CreateSchoolForm() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [board, setBoard] = useState<(typeof BOARDS)[number]>('STATE');
  const [tenantType, setTenantType] = useState<(typeof TENANT_TYPES)[number]>('school');
  const [jurisdiction, setJurisdiction] = useState<(typeof JURISDICTIONS)[number]>('IN-HR');
  const [status, setStatus] = useState<{ kind: 'idle' | 'saving' | 'error' | 'ok'; message?: string }>({
    kind: 'idle',
  });

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setStatus({ kind: 'saving' });
    const res = await fetch('/api/control/schools', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, board, tenantType, jurisdiction }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setStatus({ kind: 'error', message: data.error ?? `request failed (${res.status})` });
      return;
    }
    setStatus({ kind: 'ok', message: `Created ${data.school.school_code}. Onboarding stage: ${data.school.onboarding_stage}` });
    setName('');
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="grid max-w-3xl gap-4 rounded-xl border border-slate/15 bg-white p-4 sm:grid-cols-2">
      <h2 className="text-base font-bold text-slate sm:col-span-2">New school</h2>
      <Input id="school-name" label="School name" required value={name} onChange={(e) => setName(e.target.value)} />
      <Select id="school-board" label="Board" required value={board} onChange={(e) => setBoard(e.target.value as typeof board)}>
        {BOARDS.map((b) => (
          <option key={b} value={b}>
            {b}
          </option>
        ))}
      </Select>
      <Select
        id="school-tenant-type"
        label="Tenant type"
        required
        value={tenantType}
        onChange={(e) => setTenantType(e.target.value as typeof tenantType)}
      >
        {TENANT_TYPES.map((t) => (
          <option key={t} value={t}>
            {t}
          </option>
        ))}
      </Select>
      <Select
        id="school-jurisdiction"
        label="Jurisdiction"
        required
        value={jurisdiction}
        onChange={(e) => setJurisdiction(e.target.value as typeof jurisdiction)}
      >
        {JURISDICTIONS.map((j) => (
          <option key={j} value={j}>
            {j}
          </option>
        ))}
      </Select>
      <Button type="submit" className="sm:col-span-2 sm:justify-self-start" disabled={status.kind === 'saving'}>
        {status.kind === 'saving' ? 'Creating...' : 'Create school'}
      </Button>
      {status.kind === 'error' && <p className="text-sm text-red-800 sm:col-span-2">{status.message}</p>}
      {status.kind === 'ok' && <p className="text-sm text-emerald-text sm:col-span-2">{status.message}</p>}
    </form>
  );
}

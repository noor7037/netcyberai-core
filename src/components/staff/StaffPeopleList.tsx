'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { useT } from '@/components/app-shell/LangContext';
import { Badge } from '@/components/ui/Badge';
import type { MessageKey } from '@/lib/i18n';
import type { StaffPerson } from '@/lib/staff/people';
import { staffInitials } from '@/lib/staff/profile-rules';

// People (C578): the staff list is the first thing on the Staff hub. Search by name, filter by role; each person is
// one card that opens their page. When staff presence is on, a person's state today is on their card.
export type TodayChip = { label: MessageKey; tone: 'success' | 'warning' | 'danger' | 'neutral' };

export function StaffPeopleList({ people, today }: { people: StaffPerson[]; today: Record<string, TodayChip> }) {
  const { t } = useT();
  const [query, setQuery] = useState('');
  const [role, setRole] = useState('');
  const roles = useMemo(() => [...new Set(people.map((p) => p.role))].sort(), [people]);
  const q = query.trim().toLowerCase();
  const shown = people.filter((p) => (!role || p.role === role) && (!q || p.name.toLowerCase().includes(q) || (p.designation ?? '').toLowerCase().includes(q) || (p.staffCode ?? '').toLowerCase().includes(q)));
  return (
    <section data-staff-people className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <label className="flex min-w-0 flex-1 flex-col gap-1 text-sm font-semibold text-slate">
          {t('c578d.people.search')}
          <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} className="min-h-[44px] rounded-md border border-slate/20 bg-white px-3 text-sm font-normal text-slate" />
        </label>
        <label className="flex flex-col gap-1 text-sm font-semibold text-slate sm:w-56">
          {t('c578d.people.role')}
          <select value={role} onChange={(e) => setRole(e.target.value)} className="min-h-[44px] rounded-md border border-slate/20 bg-white px-3 text-sm font-normal text-slate">
            <option value="">{t('c578d.people.allRoles')}</option>
            {roles.map((r) => <option key={r} value={r}>{t(`role.${r}` as MessageKey)}</option>)}
          </select>
        </label>
      </div>
      <p className="text-sm text-slate/70" role="status">{t('c578d.people.count', { shown: shown.length, total: people.length })}</p>
      {people.length === 0 ? (
        <div className="flex flex-col items-start gap-2 rounded-xl border border-slate/10 bg-white p-4 text-sm text-slate shadow-sm">
          <p>{t('c578d.people.empty')}</p>
          <Link href="/app/staff?tab=logins" className="inline-flex min-h-[44px] items-center rounded-md bg-sapphire px-5 font-semibold text-white">{t('c578d.people.emptyGo')}</Link>
        </div>
      ) : shown.length === 0 ? (
        <p className="rounded-xl border border-slate/10 bg-white p-4 text-sm text-slate shadow-sm">{t('pres.reg.none')}</p>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {shown.map((p) => {
            const chip = today[p.userId];
            return (
              <li key={p.userId}>
                <Link href={`/app/staff/${p.userId}`} data-staff-person={p.userId} className="flex min-h-[72px] items-center gap-3 rounded-xl border border-slate/10 bg-white p-3 shadow-sm hover:bg-slate/5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-royal">
                  <span aria-hidden="true" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-sapphire text-sm font-bold text-white">{staffInitials(p.name)}</span>
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate text-sm font-bold text-slate">{p.name}</span>
                    <span className="truncate text-sm text-slate/70">{p.designation ?? t(`role.${p.role}` as MessageKey)}{p.staffCode ? ` · ${p.staffCode}` : ''}</span>
                  </span>
                  <span className="flex shrink-0 flex-col items-end gap-1">
                    {chip && p.active && <Badge variant={chip.tone}>{t(chip.label)}</Badge>}
                    {!p.active && <Badge variant="neutral">{t('c578d.people.loginOff')}</Badge>}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

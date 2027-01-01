'use client';

import { useT } from '@/components/app-shell/LangContext';
import { deskList, DESK_PARTS, itemView, type DeskInput, type DeskItem, type DeskView } from '@/lib/compliance/desk-list';
import type { MessageKey } from '@/lib/i18n';
import { CARD, dayFormat, LINK, PRIMARY, TAP } from './desk-client';

// The desk's one list (C691): each thing in plain words with one button that opens just its own form; what the data
// shows as entered sits behind one closed "Done"; the four parts stay as links underneath.

export function ComplianceDeskList({ input, open }: { input: DeskInput; open: (view: DeskView) => void }) {
  const { t, tCount, lang } = useT();
  const date = dayFormat(lang);
  const { todo, done } = deskList(input);

  const words = (item: DeskItem): { title: string; detail: string } => {
    switch (item.kind) {
      case 'teacher': {
        const s = item.staff;
        const ends = s.endings.map((e) => {
          const what = e.kind === 'tet' ? t('cdk.q.tetCertificate', { type: e.label === 'CTET' ? e.label : t('cdk.tet.state') }) : e.label || t('cdk.q.otherApproval');
          return `${what}: ${e.days < 0 ? tCount('cdk.q.passed', -e.days) : e.days === 0 ? t('cdk.q.endsToday') : tCount('cdk.q.daysLeft', e.days)}`;
        });
        const gaps = s.qualification ? s.gaps.map((g) => t(`cdk.gap.${g}` as MessageKey)) : [t('c691.desk.notEntered')];
        return { title: s.name, detail: [...ends, ...gaps].join(' · ') || t('c691.desk.entered') };
      }
      case 'noStaff': return { title: t('cdk.q.title'), detail: t('cdk.q.noStaff') };
      case 'deadlinePassed': return { title: t('c691.desk.deadline'), detail: t('cdk.f6.deadlinePassed', { date: date(item.date) }) };
      case 'deadlineSoon':
      case 'deadlineEntered': return { title: t('c691.desk.deadline'), detail: t('cdk.f6.deadline', { date: date(item.date) }) };
      case 'deadlineMissing': return { title: t('c691.desk.deadline'), detail: t('c691.desk.notEntered') };
      case 'cpiMissing': return { title: t('c691.desk.cpi'), detail: t('c691.desk.notEntered') };
      case 'cpiEntered': return { title: t('c691.desk.cpi'), detail: t('c691.desk.entered') };
      case 'feeAbove': return { title: t('cdk.f6.title'), detail: t('cdk.f6.above') };
      case 'form6Failed': return { title: t('cdk.f6.title'), detail: t('cdk.f6.failed') };
      case 'disclosureMissing': return { title: t('cdk.dis.title'), detail: t('cdk.dis.none') };
      case 'disclosureEntered': return { title: t('cdk.dis.title'), detail: tCount('c691.desk.items', item.count) };
      case 'sqaafMissing': return { title: t('cdk.sq.title'), detail: t('c691.desk.sqaafLeft', { left: item.left, standards: item.standards }) };
      default: return { title: t('cdk.sq.title'), detail: t('cdk.sq.total', { with: item.standards, standards: item.standards }) };
    }
  };
  const action = (item: DeskItem): MessageKey => {
    if (item.kind === 'teacher') return item.staff.qualification ? 'c691.desk.update' : 'c691.desk.enter';
    if (item.kind === 'disclosureMissing' || item.kind === 'sqaafMissing') return 'c691.desk.add';
    if (item.kind === 'deadlineMissing' || item.kind === 'cpiMissing') return 'c691.desk.enter';
    return item.kind === 'form6Failed' || item.kind === 'feeAbove' || item.kind === 'noStaff' ? 'c691.desk.look' : 'c691.desk.change';
  };
  const row = (item: DeskItem, first: boolean) => {
    const w = words(item);
    return (
      <li key={`${item.kind}-${item.id}`} data-cdk-row={item.kind} data-cdk-row-id={item.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
        <div className="min-w-0 flex-1 basis-48">
          <p className="break-words font-bold">{w.title}</p>
          <p className="break-words text-slate/70">{w.detail}</p>
        </div>
        {item.kind === 'noStaff' ? (
          <a href="/app/staff?tab=logins" data-cdk-row-open className={TAP}>{t('c691.staff.title')}</a>
        ) : (
          <button type="button" data-cdk-row-open className={first ? PRIMARY : TAP} onClick={() => open(itemView(item))}>{t(action(item))}</button>
        )}
      </li>
    );
  };

  return (
    <>
      <section data-cdk-todo className={CARD}>
        <h2 data-cdk-left={todo.length} className="text-base font-bold">{todo.length ? tCount('c691.desk.left', todo.length) : t('c691.desk.nothing')}</h2>
        {todo.length > 0 && <ul className="flex flex-col divide-y divide-slate/10">{todo.map((item, i) => row(item, i === 0))}</ul>}
        {done.length > 0 && (
          <details data-cdk-done className="rounded-md border border-slate/10 px-3">
            <summary className="flex min-h-[44px] cursor-pointer items-center font-semibold">{t('c691.desk.done', { n: done.length })}</summary>
            <ul className="flex flex-col divide-y divide-slate/10">{done.map((item) => row(item, false))}</ul>
          </details>
        )}
      </section>
      <nav data-cdk-parts aria-label={t('c691.desk.parts')} className="flex flex-col items-start sm:flex-row sm:flex-wrap sm:gap-x-6">
        {DESK_PARTS.map((part) => (
          <button key={part} type="button" data-cdk-open={part} className={`${LINK} text-left font-semibold`} onClick={() => open(part)}>
            {t(({ qualifications: 'cdk.q.title', disclosure: 'cdk.dis.title', form6: 'cdk.f6.title', sqaaf: 'cdk.sq.title' } as const)[part])}
          </button>
        ))}
      </nav>
    </>
  );
}

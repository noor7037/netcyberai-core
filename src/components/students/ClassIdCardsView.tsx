'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useT } from '@/components/app-shell/LangContext';
import { ModulePage, PRIMARY_ACTION, QUIET_ACTION } from '@/components/app-ui/ModulePage';
import { CardFrame, IdCard } from '@/components/students/IdCard';
import { useToast } from '@/components/ui/Toast';
import type { ClassCard } from '@/lib/students/id-card-load';
import { cardSizeMm, cardsPerA4, type IdCardSchool, type IdCardTemplate } from '@/lib/students/id-card';

type Props = {
  classes: { classId: string; name: string }[];
  classId: string | null;
  school: IdCardSchool;
  template: IdCardTemplate;
  cards: ClassCard[];
  withoutCard: number;
  mayIssue: boolean;
};

function chunk<T>(list: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < list.length; i += size) out.push(list.slice(i, i + size));
  return out;
}

// A class's ID cards (C565): on screen, the fronts as a preview; on paper, A4 sheets of fronts at the true card size,
// then the backs on their own sheets with each row mirrored, so a two-sided print (flipped on the long edge) puts each
// back behind its own front.
export function ClassIdCardsView({ classes, classId, school, template, cards, withoutCard, mayIssue }: Props) {
  const { t } = useT();
  const toast = useToast();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const { columns, rows } = cardsPerA4(template);
  const { width, height } = cardSizeMm(template);
  const perSheet = columns * rows;
  const sheets = chunk(cards, perSheet);

  async function issueMissing() {
    if (!classId) return;
    setBusy(true);
    try {
      const res = await fetch('/api/app/students/id-cards', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ classId }) });
      const body = await res.json().catch(() => null);
      if (!res.ok) throw new Error('issue');
      toast.show(t('idc.class.issuedMissing', { n: Number(body?.issued ?? 0) }), 'success');
      router.refresh();
    } catch {
      toast.show(t('idc.class.issueFailed'), 'danger');
    } finally {
      setBusy(false);
    }
  }

  const sheetStyle = { gridTemplateColumns: `repeat(${columns}, ${width}mm)`, gridAutoRows: `${height}mm`, gap: '4mm', breakAfter: 'page' as const };

  return (
    <ModulePage
      moduleId="students"
      help="student-id-cards" tour="id-card"
      title={t('idc.class.title')}
      purpose={t('idc.class.purpose', { n: perSheet })}
      hideHeaderInPrint
      crumbs={[{ label: t('idc.class.title') }]}
      primary={
        cards.length > 0 ? (
          <button type="button" onClick={() => window.print()} className={`${PRIMARY_ACTION} print:hidden`} data-class-cards-print>
            {t('idc.class.print')}
          </button>
        ) : undefined
      }
    >
      <style>{'@media print { @page { size: A4 portrait; margin: 10mm; } }'}</style>
      <div className="flex flex-col gap-4 print:hidden">
        <form method="get" className="flex flex-wrap items-end gap-2">
          <label className="flex flex-col gap-1 text-sm font-semibold text-slate">
            {t('idc.class.choose')}
            <select name="class" defaultValue={classId ?? ''} className="min-h-[44px] min-w-[12rem] rounded-md border border-slate/20 bg-white px-3 text-sm text-slate" onChange={(e) => e.currentTarget.form?.requestSubmit()}>
              <option value="" disabled>
                {t('idc.class.pick')}
              </option>
              {classes.map((c) => (
                <option key={c.classId} value={c.classId}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
          <noscript>
            <button type="submit" className={QUIET_ACTION}>
              {t('idc.class.choose')}
            </button>
          </noscript>
        </form>

        {classId && (
          <div className="flex flex-col gap-2" data-class-cards-summary>
            <p className="text-sm text-slate">{cards.length > 0 ? t('idc.class.count', { n: cards.length }) : t('idc.class.empty')}</p>
            {withoutCard > 0 && (
              <div className="flex flex-wrap items-center gap-3">
                <p className="text-sm font-semibold text-tangerine-deep">{t('idc.class.missing', { n: withoutCard })}</p>
                {mayIssue && (
                  <button type="button" disabled={busy} onClick={() => void issueMissing()} className={QUIET_ACTION} data-class-cards-issue>
                    {t('idc.class.issueMissing')}
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        {cards.length > 0 && (
          <div className="flex flex-wrap justify-center gap-4 rounded-xl bg-slate/5 p-4" data-class-cards-preview>
            {cards.map((c) => (
              <CardFrame key={c.student.studentId} template={template}>
                <IdCard template={template} side="front" student={c.student} school={school} qrSvg={c.qrSvg} />
              </CardFrame>
            ))}
          </div>
        )}
      </div>

      {/* Paper only: the fronts, then the mirrored backs, sheet by sheet. */}
      <div className="hidden print:block" data-class-cards-sheets>
        {sheets.map((sheet, i) => (
          <section key={`f${i}`} className="grid justify-center" style={sheetStyle}>
            {sheet.map((c) => (
              <IdCard key={c.student.studentId} template={template} side="front" student={c.student} school={school} qrSvg={c.qrSvg} />
            ))}
          </section>
        ))}
        {sheets.map((sheet, i) => (
          <section key={`b${i}`} className="grid justify-center" style={sheetStyle}>
            {chunk(sheet, columns).flatMap((row, r) => {
              const cells: (ClassCard | null)[] = [...row, ...Array<null>(columns - row.length).fill(null)].reverse();
              return cells.map((c, j) => (c ? <IdCard key={c.student.studentId} template={template} side="back" student={c.student} school={school} qrSvg={null} /> : <span key={`gap${r}-${j}`} />));
            })}
          </section>
        ))}
      </div>
    </ModulePage>
  );
}

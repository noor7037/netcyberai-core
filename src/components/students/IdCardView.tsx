'use client';

import { useEffect, useState } from 'react';
import { useT } from '@/components/app-shell/LangContext';
import { useToast } from '@/components/ui/Toast';
import { ModulePage, PRIMARY_ACTION, QUIET_ACTION } from '@/components/app-ui/ModulePage';
import { CardFrame, IdCard, TEMPLATE_SWATCH } from '@/components/students/IdCard';
import { ID_CARD_TEMPLATES, ORIENTATION, type IdCardSchool, type IdCardStudent, type IdCardTemplate } from '@/lib/students/id-card';

type TokenState = { tokenId: string; issuedAt: string; qrSvg: string } | null;

export type IdCardViewProps = {
  student: IdCardStudent;
  school: IdCardSchool;
  template: IdCardTemplate;
  settingsRevision: number;
  mayChooseForSchool: boolean; // the principal and the school admin save the design for the whole school
  mayIssue: boolean;
  classId: string | null;
};

// One student's ID card (C565): the design picker with a live preview of the front and the back at the true card
// size, issue / reissue / revoke, and print. The chosen design is the school's (Students settings,
// 'id_card_template'): the principal and the school admin save it for every card; anyone else sees their choice on
// this page only.
export function IdCardView({ student, school, template: initialTemplate, settingsRevision, mayChooseForSchool, mayIssue, classId }: IdCardViewProps) {
  const { t } = useT();
  const toast = useToast();
  const [token, setToken] = useState<TokenState>(null);
  const [loading, setLoading] = useState(true);
  const [template, setTemplate] = useState<IdCardTemplate>(initialTemplate);
  const [revision, setRevision] = useState(settingsRevision);
  const [saving, setSaving] = useState(false);

  async function load() {
    setLoading(true);
    try {
      const res = await fetch(`/api/app/students/${student.studentId}/qr-token`);
      const body = await res.json();
      setToken(res.ok && body.token !== null ? body : null);
    } catch {
      setToken(null);
    }
    setLoading(false);
  }

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleIssue() {
    const res = await fetch(`/api/app/students/${student.studentId}/qr-token`, { method: 'POST' });
    if (!res.ok) {
      toast.show(t('idc.issueFailed'), 'danger');
      return;
    }
    setToken(await res.json());
    toast.show(t('idc.issued'), 'success');
  }

  async function handleRevoke() {
    if (!token) return;
    const res = await fetch(`/api/app/qr-tokens/${token.tokenId}/revoke`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reason: 'lost' }),
    });
    if (!res.ok) {
      toast.show(t('idc.revokeFailed'), 'danger');
      return;
    }
    setToken(null);
    toast.show(t('idc.revoked'), 'success');
  }

  async function choose(next: IdCardTemplate) {
    if (next === template) return;
    setTemplate(next);
    if (!mayChooseForSchool) return;
    setSaving(true);
    try {
      const res = await fetch('/api/app/settings/students', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ baseRevision: revision, set: { id_card_template: next } }),
      });
      const body = await res.json().catch(() => null);
      if (res.ok && body?.ok) {
        setRevision(Number(body.settings?.revision ?? revision + 1));
        toast.show(t('idc.design.saved'), 'success');
      } else toast.show(t('idc.design.saveFailed'), 'danger');
    } catch {
      toast.show(t('idc.design.saveFailed'), 'danger');
    } finally {
      setSaving(false);
    }
  }

  const qrSvg = token?.qrSvg ?? null;

  return (
    <ModulePage
      moduleId="students"
      help="student-id-cards"
      tour="id-card"
      title={t('idc.page.title', { name: student.name })}
      purpose={t('idc.page.purpose')}
      hideHeaderInPrint
      primary={
        mayIssue ? (
          <button type="button" onClick={handleIssue} disabled={loading} className={`${PRIMARY_ACTION} print:hidden`} data-id-card-issue>
            {token ? t('idc.reissue') : t('idc.issue')}
          </button>
        ) : undefined
      }
      more={
        <span className="flex flex-wrap gap-2 print:hidden">
          {token && (
            <button type="button" onClick={() => window.print()} className={QUIET_ACTION}>
              {t('idc.print')}
            </button>
          )}
          {classId && mayIssue && (
            <a href={`/app/students/id-cards?class=${classId}`} className={QUIET_ACTION} data-id-card-print-class>
              {t('idc.printClass')}
            </a>
          )}
          {token && mayIssue && (
            <button type="button" onClick={handleRevoke} className="inline-flex min-h-[44px] items-center rounded-md border border-coral-deep/40 bg-white px-4 text-sm font-semibold text-coral-deep">
              {t('idc.revoke')}
            </button>
          )}
        </span>
      }
    >
      <style>{'@media print { @page { size: A4 portrait; margin: 12mm; } }'}</style>
      <div className="flex flex-col gap-6">
        <fieldset className="flex flex-col gap-2 print:hidden" data-id-card-picker>
          <legend className="mb-2 text-sm font-semibold text-slate">{t('idc.design.title')}</legend>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
            {ID_CARD_TEMPLATES.map((id) => {
              const on = id === template;
              return (
                <button
                  key={id}
                  type="button"
                  aria-pressed={on}
                  disabled={saving}
                  data-id-card-template={id}
                  onClick={() => void choose(id)}
                  className={`flex min-h-[44px] items-center gap-3 rounded-lg border bg-white p-2 text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-royal ${on ? 'border-royal ring-2 ring-royal' : 'border-slate/15'}`}
                >
                  <span aria-hidden="true" className={`shrink-0 rounded-[3px] shadow-sm ${ORIENTATION[id] === 'landscape' ? 'h-6 w-10' : 'h-10 w-6'} ${TEMPLATE_SWATCH[id]}`} />
                  <span className="flex min-w-0 flex-col">
                    <span className="text-sm font-semibold text-slate">{t(`idc.design.${id}`)}</span>
                    <span className="text-xs text-slate/70">{t(ORIENTATION[id] === 'landscape' ? 'idc.design.landscape' : 'idc.design.portrait')}</span>
                  </span>
                </button>
              );
            })}
          </div>
          {!mayChooseForSchool && <p className="text-xs text-slate/70">{t('idc.design.onlyHere')}</p>}
        </fieldset>

        {loading ? (
          <p role="status" className="text-sm text-slate/70 print:hidden">
            {t('idc.loading')}
          </p>
        ) : (
          !token && <p className="rounded-md border border-slate/10 bg-white p-3 text-sm text-slate print:hidden">{t('idc.none')}</p>
        )}

        <div className="flex flex-wrap items-start justify-center gap-6 rounded-xl bg-slate/5 p-4 sm:p-6 print:block print:bg-transparent print:p-0" data-id-card-preview>
          {(['front', 'back'] as const).map((side) => (
            <figure key={side} className="flex flex-col items-center gap-2 print:mb-[6mm] print:inline-block print:mr-[6mm] print:align-top">
              <CardFrame template={template}>
                <IdCard template={template} side={side} student={student} school={school} qrSvg={qrSvg} />
              </CardFrame>
              <figcaption className="text-xs font-semibold uppercase tracking-wide text-slate/70 print:hidden">{t(side === 'front' ? 'idc.side.front' : 'idc.side.back')}</figcaption>
            </figure>
          ))}
        </div>
        <p className="text-xs text-slate/70 print:hidden">{t('idc.inert')}</p>
      </div>
    </ModulePage>
  );
}

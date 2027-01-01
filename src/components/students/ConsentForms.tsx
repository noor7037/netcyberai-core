import type { ConsentChild } from '@/lib/consent/class-consent';
import { t, type Lang, type MessageKey } from '@/lib/i18n';

// The paper form of "Consent for a class" (C687), one for each child whose parent has not answered yet (a family that
// said no is not sent another), two to an A4 sheet, in English and Hindi, with the child's, class's and parent's names filled in. What it asks is what the screen
// records (src/lib/consent/class-consent.ts): the signature is the yes for the school's two purposes, the one box is the
// parent's own choice of the daily update. A change of its meaning is a new FORM_VERSION there. Paper only.
const LANGS: readonly Lang[] = ['en', 'hi'];

function Both({ k, values }: { k: MessageKey; values?: Record<string, string> }) {
  return (
    <span>
      {LANGS.map((lang) => (
        <span key={lang} lang={lang} className="block">
          {t(lang, k, values)}
        </span>
      ))}
    </span>
  );
}

const Line = ({ k, value }: { k: MessageKey; value?: string }) => (
  <p className="flex items-end gap-1">
    <span className="shrink-0">
      {t('en', k)} / <span lang="hi">{t('hi', k)}</span>:
    </span>
    <span className="min-h-[5mm] min-w-0 grow break-words border-b border-slate/60 font-bold">{value}</span>
  </p>
);

export function ConsentForms({ school, className, daily, list }: { school: string; className: string; daily: boolean; list: readonly ConsentChild[] }) {
  return (
    <div className="hidden print:block" data-consent-forms={list.length}>
      <style>{'@media print { @page { size: A4 portrait; margin: 8mm; } }'}</style>
      {list.map((c, i) => (
        <section key={c.studentId} className="flex h-[139mm] flex-col gap-[2.5mm] overflow-hidden border border-slate/60 p-[5mm] text-[10pt] leading-snug text-slate" style={{ breakInside: 'avoid', breakBefore: i > 0 && i % 2 === 0 ? 'page' : 'auto' }}>
          <div className="text-center">
            <p className="text-[13pt] font-bold">{school}</p>
            <p className="font-bold">
              {t('en', 'cc.form.title')} / <span lang="hi">{t('hi', 'cc.form.title')}</span>
            </p>
          </div>
          <div className="grid grid-cols-[3fr_2fr] gap-x-[6mm] gap-y-[1.5mm]">
            <Line k="cc.form.child" value={c.name} />
            <Line k="cc.form.class" value={c.rollNo ? `${className}, ${t('en', 'cc.roll', { no: c.rollNo })}` : className} />
            <Line k="cc.form.parent" value={c.parents[0]?.name} />
            <Line k="cc.form.mobile" />
          </div>
          <div className="flex flex-col gap-[1mm]">
            <span className="font-bold">
              <Both k="cc.form.school" />
            </span>
            <Both k="cc.form.records" />
            <Both k="cc.form.messages" />
          </div>
          {daily && (
            <div className="flex gap-[3mm]">
              <span className="mt-[0.6mm] inline-block h-[4mm] w-[4mm] shrink-0 border border-slate" />
              <Both k="cc.form.daily" />
            </div>
          )}
          <Both k="cc.form.change" />
          <div className="mt-auto grid grid-cols-2 gap-x-[6mm] pt-[6mm]">
            <Line k="cc.form.sign" />
            <Line k="cc.form.date" />
          </div>
        </section>
      ))}
    </div>
  );
}

'use client';

import { useMemo, useState } from 'react';
import { useT } from '@/components/app-shell/LangContext';
import { PRIMARY_ACTION } from '@/components/app-ui/ModulePage';
import type { DatasetInfo } from '@/lib/export/datasets';
import { presetRange, type RangePreset, type SessionDays } from '@/lib/export/presets';

// Download data (C567). The person picks what (one of the datasets the server lists), the days (a choice or two
// dates) and the filters that dataset has; "Download CSV" is a plain link to the download route, which checks the role
// again, reads under row level security and writes the audit row. This screen knows no table and no column: the list
// of datasets and their filters is the server's registry (src/lib/export/datasets.ts).

type Option = { id: string; name: string };
const FIELD = 'mt-1 min-h-[44px] w-full rounded-md border border-slate/20 bg-white px-3 text-sm text-slate focus-visible:outline focus-visible:outline-2 focus-visible:outline-royal';
const LABEL = 'flex flex-col text-sm font-semibold text-slate';
const humanize = (v: string) => v.replace(/_/g, ' ').replace(/^./, (c) => c.toUpperCase());

export function DataDownloadView({ datasets, classes, subjects, session, today }: { datasets: DatasetInfo[]; classes: Option[]; subjects: Option[]; session: (SessionDays & { label: string }) | null; today: string }) {
  const { t } = useT();
  const [datasetId, setDatasetId] = useState<string>(datasets[0]?.id ?? '');
  const [preset, setPreset] = useState<RangePreset>('month');
  const [from, setFrom] = useState(today);
  const [to, setTo] = useState(today);
  const [chosen, setChosen] = useState<Record<string, string>>({});
  const dataset = datasets.find((d) => d.id === datasetId) ?? datasets[0];

  const presets: RangePreset[] = session ? ['all', 'today', 'week', 'month', 'session', 'custom'] : ['all', 'today', 'week', 'month', 'custom'];
  const range = useMemo(() => (preset === 'custom' ? (from !== '' && to !== '' && from <= to ? { from, to } : 'bad') : presetRange(preset, today, session)), [preset, from, to, today, session]);
  const optionsFor = (source: 'classes' | 'subjects' | null) => (source === 'classes' ? classes : subjects);

  const href = useMemo(() => {
    if (!dataset || range === 'bad') return null;
    const q = new URLSearchParams({ dataset: dataset.id });
    if (dataset.dated && range) {
      q.set('from', range.from);
      q.set('to', range.to);
    }
    for (const f of dataset.filters) if (chosen[`${dataset.id}.${f.key}`]) q.set(`f.${f.key}`, chosen[`${dataset.id}.${f.key}`]);
    return `/api/app/reports/download?${q.toString()}`;
  }, [dataset, range, chosen]);

  if (!dataset) return null;
  return (
    <form className="flex max-w-3xl flex-col gap-6" data-data-download onSubmit={(e) => e.preventDefault()}>
      <section aria-labelledby="dx-what" className="flex flex-col gap-2">
        <h2 id="dx-what" className="text-base font-bold text-slate">{t('dx.step.what')}</h2>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3" role="radiogroup" aria-labelledby="dx-what">
          {datasets.map((d) => (
            <button
              key={d.id}
              type="button"
              role="radio"
              aria-checked={d.id === dataset.id}
              data-dataset={d.id}
              onClick={() => setDatasetId(d.id)}
              className={`min-h-[44px] rounded-md border px-3 text-left text-sm font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-royal ${d.id === dataset.id ? 'border-sapphire bg-sapphire text-white' : 'border-slate/20 bg-white text-slate'}`}
            >
              {t(d.label)}
            </button>
          ))}
        </div>
      </section>

      <section aria-labelledby="dx-days" className="flex flex-col gap-2">
        <h2 id="dx-days" className="text-base font-bold text-slate">{t('dx.step.days')}</h2>
        {dataset.dated ? (
          <>
            <div className="flex flex-wrap gap-2" role="radiogroup" aria-labelledby="dx-days">
              {presets.map((p) => (
                <button
                  key={p}
                  type="button"
                  role="radio"
                  aria-checked={p === preset}
                  data-preset={p}
                  onClick={() => setPreset(p)}
                  className={`min-h-[44px] rounded-md border px-4 text-sm font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-royal ${p === preset ? 'border-sapphire bg-sapphire text-white' : 'border-slate/20 bg-white text-slate'}`}
                >
                  {t(`dx.preset.${p}`)}
                </button>
              ))}
            </div>
            {preset === 'custom' && (
              <div className="flex flex-wrap gap-3">
                <label className={LABEL}>
                  {t('xport.from')}
                  <input type="date" value={from} max={to || undefined} onChange={(e) => setFrom(e.target.value)} className={FIELD} data-range-from />
                </label>
                <label className={LABEL}>
                  {t('xport.to')}
                  <input type="date" value={to} min={from || undefined} onChange={(e) => setTo(e.target.value)} className={FIELD} data-range-to />
                </label>
              </div>
            )}
            <p className="text-sm text-slate/80" data-range-summary>
              {range === 'bad' ? t('dx.range.bad') : range ? t('dx.range.is', { from: range.from, to: range.to }) : t('dx.range.all')}
            </p>
          </>
        ) : (
          <p className="text-sm text-slate/80">{t('dx.range.none')}</p>
        )}
      </section>

      {dataset.filters.length > 0 && (
        <section aria-labelledby="dx-filters" className="flex flex-col gap-2">
          <h2 id="dx-filters" className="text-base font-bold text-slate">{t('dx.step.filters')}</h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {dataset.filters.map((f) => {
              const id = `${dataset.id}.${f.key}`;
              const options = f.kind === 'uuid' ? optionsFor(f.source).map((o) => ({ value: o.id, label: o.name })) : f.values.map((v) => ({ value: v, label: humanize(v) }));
              // A filter with no listed values (the school's own exam types) is not offered as a menu.
              if (options.length === 0) return null;
              return (
                <label key={id} className={LABEL}>
                  {t(f.label)}
                  <select value={chosen[id] ?? ''} onChange={(e) => setChosen((c) => ({ ...c, [id]: e.target.value }))} className={FIELD} data-filter={f.key}>
                    <option value="">{t('dx.filter.any')}</option>
                    {options.map((o) => (
                      <option key={o.value} value={o.value}>{o.label}</option>
                    ))}
                  </select>
                </label>
              );
            })}
          </div>
        </section>
      )}

      <section className="flex flex-col gap-2">
        {href ? (
          <a href={href} download data-download-csv className={`${PRIMARY_ACTION} self-start`}>
            {t('dx.download')}
          </a>
        ) : (
          <span className={`${PRIMARY_ACTION} self-start opacity-60`} aria-disabled="true">{t('dx.download')}</span>
        )}
        <p className="text-xs text-slate/70">{t('dx.how')}</p>
      </section>
    </form>
  );
}

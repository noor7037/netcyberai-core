'use client';

import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Icon } from '@/components/visual/Icons';
import { UI, type Lang } from '@/lib/free-tools/engine';
import { markExample, withSchool, type ToolReport } from '@/lib/free-tools/report';
import { ReportActions, useReportPdf, useToday, type ReportFile } from './ReportActions';
import { ReportView } from './ReportView';
import { SchoolProfilePanel } from './SchoolProfilePanel';
import { AfterDownload, ExampleNote, ToolFrame } from './ToolFrame';
import { useSchoolProfile } from './useSchoolProfile';

// A tool whose page is a report: the boxes on the left, the report beside them from the first second. While boxes are
// empty or wrong the last good report stays, with what is missing said once, quietly.
export function ReportTool({
  children,
  report,
  errors = [],
  example,
  fallback,
  lang = 'en',
  fileBase,
  rulesUpdated,
  sourcePath,
  shareUrl,
  shareLabel,
  privateReport,
  wide,
  above,
  below,
  headingLevel,
  privacy,
}: {
  children: ReactNode;
  report: ToolReport | null; // null when nothing can be worked out yet
  errors?: string[];
  example: boolean; // the boxes still hold the example
  fallback?: ToolReport; // the example's report, shown while the boxes are empty
  lang?: Lang;
  fileBase: string;
  rulesUpdated: string;
  sourcePath: string;
  shareUrl?: () => string;
  shareLabel?: string;
  privateReport?: boolean;
  wide?: boolean;
  above?: ReactNode;
  below?: ReactNode;
  headingLevel?: 2 | 3;
  privacy?: string; // when the tool keeps something on the device
}) {
  const { profile } = useSchoolProfile();
  const today = useToday();
  const [done, setDone] = useState(false);
  const last = useRef<ToolReport | null>(null);
  const good = report && !errors.length ? report : null;
  useEffect(() => {
    if (good && !example) last.current = good;
  }, [good, example]);
  useEffect(() => setDone(false), [good]);

  const source = good ?? last.current ?? fallback ?? null;
  const isExample = example || (!good && !last.current);
  const shown = useMemo(() => {
    if (!source) return null;
    const r = isExample ? markExample(source, UI.exampleMark[lang]) : source;
    return withSchool(r, profile);
  }, [source, isExample, lang, profile]);
  const file: ReportFile = { report: shown as ToolReport, lang, fileBase, rulesUpdated, sourcePath };
  const bar = useReportPdf(file, () => setDone(true));

  return (
    <ToolFrame
      wide={wide}
      previewLabel={UI.results[lang]}
      primary={shown ? bar.button : undefined}
      preview={
        <div className="flex flex-col gap-3" aria-live="polite">
          {above}
          {errors.length > 0 && (
            <div className="rounded-xl border border-slate/15 bg-white p-4 text-sm text-slate">
              <p className="font-bold">{UI.toSee[lang]}</p>
              <ul className="mt-1 list-disc pl-5">
                {errors.slice(0, 6).map((e) => (
                  <li key={e}>{e}</li>
                ))}
              </ul>
            </div>
          )}
          {shown ? (
            <>
              <ReportActions file={file} onDone={() => setDone(true)} shareUrl={isExample ? undefined : shareUrl} shareLabel={shareLabel} privateReport={privateReport} />
              {isExample ? <ExampleNote>{UI.exampleNote[lang]}</ExampleNote> : !good && <p className="text-sm font-semibold text-amber-text">{UI.older[lang]}</p>}
              <ReportView report={shown} headingLevel={headingLevel} meta={{ generatedOn: today, rulesUpdated, rulesLabel: UI.lastUpdated[lang], assumptionsLabel: UI.assumptions[lang] }} />
            </>
          ) : null}
          {below}
        </div>
      }
    >
      <SchoolProfilePanel />
      {children}
      <p className="flex items-start gap-2 text-sm text-slate/70">
        <Icon name="lock" className="mt-0.5 h-4 w-4 shrink-0" /> {privacy ?? UI.privacy[lang]}
      </p>
      <p role="alert" className="text-sm font-semibold text-red-800 empty:hidden">
        {bar.problem}
      </p>
      <AfterDownload show={done} />
    </ToolFrame>
  );
}

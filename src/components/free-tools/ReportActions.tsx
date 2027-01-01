'use client';

import { useEffect, useState } from 'react';
import { Icon } from '@/components/visual/Icons';
import { UI, type Lang } from '@/lib/free-tools/engine';
import { reportToCsv, type ToolReport } from '@/lib/free-tools/report';
import { siteUrl } from '@/lib/site-config';
import { downloadBlob, safeFilename, shareFile } from '@/lib/pdf/browser';
import { ReportView } from './ReportView';
import { usePrint } from './PrintPortal';

const siteHost = new URL(siteUrl).host.replace(/^www\./, '');

export const btn =
  'inline-flex min-h-[44px] items-center justify-center gap-2 rounded-md px-4 text-sm font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-royal disabled:opacity-60';
export const btnSolid = `${btn} bg-sapphire text-white hover:bg-sapphire/90`;
export const btnLine = `${btn} border-2 border-sapphire text-sapphire hover:bg-sapphire/5`;
export const btnQuiet = `${btn} border border-slate/20 bg-white text-slate hover:bg-off-white`;

export function todayLabel(): string {
  return new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });
}

// Today's date, read after mount so the server-rendered HTML (no date)
// and the first client render always match.
export function useToday(): string {
  const [d, setD] = useState('');
  useEffect(() => setD(todayLabel()), []);
  return d;
}

export interface ReportFile {
  report: ToolReport;
  lang: Lang;
  fileBase: string;
  rulesUpdated: string;
  sourcePath: string;
}

// The PDF of one report, made on this device.
export function useReportPdf({ report, lang, fileBase, rulesUpdated, sourcePath }: ReportFile, onDone?: () => void) {
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');
  const today = useToday();
  async function pdf() {
    if (busy) return;
    setBusy(true);
    setProblem('');
    try {
      const meta = { generatedOn: today, rulesUpdated, sourceLine: `${siteHost}${sourcePath}`, accent: report.school?.accent };
      const { canDraw, reportSheets } = await import('@/lib/pdf/report-sheet');
      const blob = canDraw(report)
        ? await (await import('@/lib/certificates/sheet/browser')).sheetsToPdf(reportSheets(report, meta), report.title)
        : await (await import('@/lib/pdf/report-canvas')).reportPdf(report, meta);
      const name = safeFilename(fileBase, 'pdf');
      const shared = window.matchMedia('(pointer: coarse)').matches && (await shareFile(blob, name, report.title));
      if (!shared) downloadBlob(blob, name);
      onDone?.();
    } catch (e) {
      setProblem((e as Error).message || 'The PDF could not be made in this browser.');
    } finally {
      setBusy(false);
    }
  }
  const button = (
    <button type="button" className={`${btnSolid} min-h-[48px] px-5 text-base`} onClick={() => void pdf()} disabled={busy}>
      <Icon name="download" className="h-5 w-5" /> {busy ? UI.pdfBusy[lang] : UI.pdf[lang]}
    </button>
  );
  return { button, problem };
}

// One main button, Print and Share beside it, and the quieter ways behind one more press. The share text carries the
// headline numbers and a link with numbers only; never a table of names.
export function ReportActions({
  file,
  onDone,
  shareUrl,
  shareLabel,
  privateReport = false,
}: {
  file: ReportFile;
  onDone?: () => void;
  shareUrl?: () => string;
  shareLabel?: string;
  // The school's own figures: download and print only, with no one-tap way to send them on.
  privateReport?: boolean;
}) {
  const { report, lang, fileBase, rulesUpdated, sourcePath } = file;
  const { print, portal } = usePrint();
  const { button, problem } = useReportPdf(file, onDone);
  const [status, setStatus] = useState('');
  const today = useToday();
  const meta = { generatedOn: today, rulesUpdated, rulesLabel: UI.lastUpdated[lang], assumptionsLabel: UI.assumptions[lang] };

  const say = (m: string) => {
    setStatus(m);
    window.setTimeout(() => setStatus(''), 4000);
  };

  const summary = () => {
    const first = report.sections.find((s) => s.kind === 'stats');
    const lines = first && first.kind === 'stats' ? first.items.slice(0, 4).map((i) => `${i.label}: ${i.value}`) : [];
    const link = shareUrl ? shareUrl() : `${window.location.origin}${sourcePath}`;
    // A parent needs to know which school the message is from.
    const from = shareLabel && report.school ? [report.school.name] : [];
    return [...from, report.title, ...lines, '', link].join('\n');
  };

  async function copyLink() {
    if (!shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareUrl());
      say(UI.shareDone[lang]);
    } catch {
      say(shareUrl());
    }
  }

  return (
    <div className="flex flex-col gap-2 print:hidden">
      <div className="flex flex-wrap items-center gap-2">
        {button}
        <button type="button" className={btnQuiet} onClick={() => print(<ReportView report={report} meta={meta} />)}>
          {UI.printShort[lang]}
        </button>
        <details className="group relative">
          <summary className={`${btnQuiet} cursor-pointer list-none [&::-webkit-details-marker]:hidden`}>
            {privateReport ? UI.saveAs[lang] : UI.shareShort[lang]} <Icon name="chevronDown" className="h-4 w-4 transition-transform group-open:rotate-180 motion-reduce:transition-none" />
          </summary>
          <div className="absolute right-0 z-20 mt-1 flex w-56 flex-col gap-1 rounded-xl border border-slate/15 bg-white p-2 shadow-lg sm:left-0 sm:right-auto [&>*]:justify-start">
            <button type="button" className={`${btn} text-slate hover:bg-off-white`} onClick={() => downloadBlob(new Blob(['﻿' + reportToCsv(report)], { type: 'text/csv;charset=utf-8' }), safeFilename(fileBase, 'csv'))}>
              <Icon name="download" className="h-4 w-4" /> {UI.csv[lang]}
            </button>
            {shareUrl && (
              <button type="button" className={`${btn} text-slate hover:bg-off-white`} onClick={copyLink}>
                <Icon name="link" className="h-4 w-4" /> {shareLabel ?? UI.share[lang]}
              </button>
            )}
            {!privateReport && (
              <>
                <a className={`${btn} text-slate hover:bg-off-white`} href="https://wa.me/" target="_blank" rel="noopener noreferrer" onClick={(e) => (e.currentTarget.href = `https://wa.me/?text=${encodeURIComponent(summary())}`)}>
                  <Icon name="chat" className="h-4 w-4" /> {UI.whatsapp[lang]}
                </a>
                <a className={`${btn} text-slate hover:bg-off-white`} href="mailto:" onClick={(e) => (e.currentTarget.href = `mailto:?subject=${encodeURIComponent(report.title)}&body=${encodeURIComponent(summary())}`)}>
                  <Icon name="mail" className="h-4 w-4" /> {UI.email[lang]}
                </a>
              </>
            )}
          </div>
        </details>
      </div>
      <p role="status" className="text-sm font-semibold text-emerald-text empty:hidden">
        {status}
      </p>
      <p role="alert" className="text-sm font-semibold text-red-800 empty:hidden">
        {problem}
      </p>
      {portal}
    </div>
  );
}

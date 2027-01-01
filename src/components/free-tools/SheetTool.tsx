'use client';

import { useDeferredValue, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Icon } from '@/components/visual/Icons';
import type { Sheet } from '@/lib/certificates/sheet';
import { sheetsToPdf } from '@/lib/certificates/sheet/browser';
import { sheetSvg } from '@/lib/certificates/sheet/svg';
import { downloadBlob, safeFilename, shareFile } from '@/lib/pdf/browser';
import { usePrint } from './PrintPortal';
import { btnQuiet, btnSolid } from './ReportActions';
import { SchoolProfilePanel } from './SchoolProfilePanel';
import { SheetFonts, SheetThumb, SheetView } from './SheetView';
import { AfterDownload, ExampleNote, ToolFrame } from './ToolFrame';

// A tool whose result is one drawn document of any number of pages: the boxes on the left, the finished page beside
// them, and one button. Nothing leaves the device.
export function SheetTool({
  pages,
  title,
  example,
  exampleNote,
  ready = () => true,
  picture,
  askSchool = 0,
  children,
  below,
  wide,
}: {
  pages: Sheet[];
  title: string; // also the file's name
  example: boolean;
  exampleNote?: string;
  ready?: () => boolean; // false stops the file, once the tool has said what is missing
  picture?: () => Promise<Blob>; // when the page is also wanted as a picture
  askSchool?: number;
  children: ReactNode;
  below?: ReactNode;
  wide?: boolean;
}) {
  const [at, setAt] = useState(0);
  const [large, setLarge] = useState(false);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [message, setMessage] = useState<{ text: string; bad?: boolean }>({ text: '' });
  const { print, portal } = usePrint();
  const shown = useDeferredValue(pages);
  const page = shown[Math.min(at, shown.length - 1)];
  const svg = useMemo(() => sheetSvg(page), [page]);
  useEffect(() => setDone(false), [pages]);

  async function save(kind: 'pdf' | 'share' | 'png') {
    if (busy || !ready()) return;
    setBusy(true);
    setMessage({ text: '' });
    try {
      const blob = kind === 'png' && picture ? await picture() : await sheetsToPdf(pages, title);
      const name = safeFilename(example ? `${title} example` : title, kind === 'png' ? 'png' : 'pdf');
      const touch = window.matchMedia('(pointer: coarse)').matches;
      const shared = (kind === 'share' || touch) && (await shareFile(blob, name, title));
      if (!shared) downloadBlob(blob, name);
      if (kind === 'share' && !shared) setMessage({ text: 'The file is saved. Attach it to your message or email.' });
      setDone(true);
    } catch (e) {
      setMessage({ text: (e as Error).message || 'The file could not be made in this browser. Press Print and choose “Save as PDF”.', bad: true });
    } finally {
      setBusy(false);
    }
  }
  function onPrint() {
    if (!ready()) return;
    print(
      <>
        <SheetFonts />
        {pages.map((s) => (
          <div key={s.label} className="nca-cert-print" style={{ width: `${s.w}mm`, height: `${s.h}mm` }} dangerouslySetInnerHTML={{ __html: sheetSvg(s) }} />
        ))}
      </>,
      true,
    );
    setDone(true);
  }

  const mainButton = (
    <button type="button" className={`${btnSolid} min-h-[48px] px-5 text-base`} disabled={busy} onClick={() => void save('pdf')}>
      <Icon name="download" className="h-5 w-5" /> {busy ? 'Making the file…' : 'Download PDF'}
    </button>
  );
  const others = (
    <>
      {picture && (
        <button type="button" className={btnQuiet} disabled={busy} onClick={() => void save('png')}>
          Save as a picture
        </button>
      )}
      <button type="button" className={btnQuiet} onClick={onPrint}>
        Print
      </button>
      <button type="button" className={btnQuiet} disabled={busy} onClick={() => void save('share')}>
        Share
      </button>
    </>
  );

  return (
    <>
      <SheetFonts />
      <ToolFrame
        wide={wide}
        previewLabel="Preview of the page"
        thumb={<SheetThumb svg={svg} />}
        primary={mainButton}
        preview={
          <div className="flex flex-col gap-3">
            <div className="hidden flex-wrap items-center gap-2 lg:flex">
              {mainButton}
              {others}
              <button type="button" className={`${btnQuiet} ml-auto`} aria-pressed={large} onClick={() => setLarge((x) => !x)}>
                {large ? 'Fit the page' : 'Look closer'}
              </button>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              {example && <ExampleNote>{exampleNote}</ExampleNote>}
              {shown.length > 1 && (
                <div className="flex items-center gap-1" role="group" aria-label="Pages">
                  <button type="button" className={`${btnQuiet} !px-3`} disabled={at === 0} aria-label="Page before" onClick={() => setAt((i) => Math.max(0, i - 1))}>
                    <Icon name="chevronDown" className="h-4 w-4 rotate-90" />
                  </button>
                  <span className="px-1 text-sm text-slate" aria-live="polite">
                    Page {Math.min(at, shown.length - 1) + 1} of {shown.length}
                  </span>
                  <button type="button" className={`${btnQuiet} !px-3`} disabled={at >= shown.length - 1} aria-label="Next page" onClick={() => setAt((i) => Math.min(shown.length - 1, i + 1))}>
                    <Icon name="chevronDown" className="h-4 w-4 -rotate-90" />
                  </button>
                </div>
              )}
            </div>
            <SheetView svg={svg} w={page.w} h={page.h} large={large} />
          </div>
        }
      >
        <SchoolProfilePanel ask={askSchool} />
        {children}
        <div className="flex flex-wrap items-center gap-2 lg:hidden">{others}</div>
        <p role="status" aria-live="polite" className={`text-sm font-semibold empty:hidden ${message.bad ? 'text-red-800' : 'text-slate'}`}>
          {message.text}
        </p>
        <AfterDownload show={done} />
        {below}
      </ToolFrame>
      {portal}
    </>
  );
}

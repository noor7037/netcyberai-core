'use client';

import { useEffect, useRef, useState } from 'react';
import { useT } from '@/components/app-shell/LangContext';
import { Modal } from '@/components/ui/Modal';
import { Badge } from '@/components/ui/Badge';
import { decodeQrFromImage, decodeQrFromVideo, loadQrDecoder } from '@/lib/capture/qr-decode';
import type { MessageKey } from '@/lib/i18n';

type ScanOutcome = {
  result: 'resolved' | 'revoked_token' | 'unknown_token' | 'unauthorized' | 'cross_tenant_denied';
  student?: { studentId: string; name: string; admissionNo: string | null; rollNo: string | null; className: string | null; status: string; photoUrl: string | null };
};
type Source = 'camera' | 'photo' | 'manual';

const RESULT_KEY: Record<ScanOutcome['result'], MessageKey> = {
  resolved: 'scan.result.resolved',
  revoked_token: 'scan.result.revoked',
  unknown_token: 'scan.result.unknown',
  unauthorized: 'scan.result.unauthorized',
  cross_tenant_denied: 'scan.result.crossTenant',
};

const TAP = 'inline-flex min-h-[44px] items-center justify-center gap-2 rounded-md px-4 text-sm font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-royal';

// The Scan button (Prompt D; C565). Three ways to read a student's card, so it works on every phone:
//   1. The live camera, read by the browser's own BarcodeDetector where there is one (Chrome on Android), else by
//      jsQR on the video's frames (lazy-loaded).
//   2. "Take a photo of the card": the phone's own camera app takes a picture, read here by jsQR. This works where the
//      live camera cannot be opened, as in the Android app, which asks for no camera permission.
//   3. Typing the code or the card's address.
// Whatever is read goes to the server as it is; the server reads both the card address (C565) and the older
// `nca:s:` form. `onDark`: in the app shell's dark top bar and sidebar (C121).
export function ScanButton({ onDark = false }: { onDark?: boolean }) {
  const { t } = useT();
  const [open, setOpen] = useState(false);
  const [camera, setCamera] = useState<'starting' | 'live' | 'unavailable'>('starting');
  const [manualValue, setManualValue] = useState('');
  const [outcome, setOutcome] = useState<ScanOutcome | null>(null);
  const [photoState, setPhotoState] = useState<'idle' | 'reading' | 'failed'>('idle');
  const [busy, setBusy] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const doneRef = useRef(false);

  function stopCamera() {
    streamRef.current?.getTracks().forEach((tr) => tr.stop());
    streamRef.current = null;
  }

  useEffect(() => {
    if (!open || outcome) return;
    let cancelled = false;
    doneRef.current = false;
    setCamera('starting');

    async function startCamera() {
      if (!navigator.mediaDevices?.getUserMedia) {
        setCamera('unavailable');
        return;
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
        if (cancelled) {
          stream.getTracks().forEach((tr) => tr.stop());
          return;
        }
        streamRef.current = stream;
        const video = videoRef.current;
        if (!video) return;
        video.srcObject = stream;
        await video.play();
        setCamera('live');
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const Detector = (window as any).BarcodeDetector;
        const detector = Detector ? new Detector({ formats: ['qr_code'] }) : null;
        const decode = detector ? null : await loadQrDecoder();
        const canvas = document.createElement('canvas');
        let last = 0;
        const tick = async (now: number) => {
          if (cancelled || doneRef.current || !videoRef.current) return;
          // jsQR is slower than the native reader: a frame about every 200 ms is plenty.
          if (detector || now - last > 200) {
            last = now;
            try {
              const value = detector ? ((await detector.detect(videoRef.current)) as { rawValue?: string }[])[0]?.rawValue : decode && decodeQrFromVideo(videoRef.current, decode, canvas);
              if (value) {
                void handleScan(value, 'camera');
                return;
              }
            } catch {
              // a frame that could not be read: keep trying, a single miss is not an error
            }
          }
          requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      } catch {
        if (!cancelled) setCamera('unavailable'); // refused or no camera: the photo and the typed code remain
      }
    }
    void startCamera();

    return () => {
      cancelled = true;
      stopCamera();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, outcome]);

  async function handleScan(payload: string, source: Source) {
    if (doneRef.current) return;
    doneRef.current = true;
    stopCamera();
    setBusy(true);
    try {
      const res = await fetch('/api/app/scan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ payload, purpose: 'lookup', source, deviceHint: navigator.userAgent.slice(0, 100) }),
      });
      const body = (await res.json().catch(() => null)) as ScanOutcome | null;
      setOutcome(body?.result ? body : { result: 'unknown_token' });
    } catch {
      setOutcome({ result: 'unknown_token' });
    } finally {
      setBusy(false);
    }
  }

  async function onPhoto(file: File | undefined) {
    if (!file) return;
    setPhotoState('reading');
    try {
      const value = await decodeQrFromImage(file);
      if (value) {
        setPhotoState('idle');
        await handleScan(value, 'photo');
      } else setPhotoState('failed');
    } catch {
      setPhotoState('failed');
    }
  }

  function close() {
    stopCamera();
    setOpen(false);
    setOutcome(null);
    setManualValue('');
    setPhotoState('idle');
  }

  function again() {
    setOutcome(null);
    setManualValue('');
    setPhotoState('idle');
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={`flex min-h-[44px] min-w-[44px] items-center gap-1.5 rounded-md px-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 ${onDark ? 'bg-midnight text-white focus-visible:outline-white' : 'text-slate focus-visible:outline-sapphire'}`}
      >
        <span aria-hidden="true">📷</span>
        <span className="text-sm font-medium">{t('scan.button')}</span>
      </button>

      <Modal open={open} onClose={close} title={t('scan.title')}>
        {!outcome && (
          <div className="flex flex-col gap-4" data-scan-camera={camera}>
            {camera !== 'unavailable' ? (
              <>
                <video ref={videoRef} className="w-full rounded-md bg-slate/10" muted playsInline />
                <p className="text-sm text-slate/70" role="status">
                  {busy ? t('scan.checking') : camera === 'live' ? t('scan.point') : t('scan.starting')}
                </p>
              </>
            ) : (
              <p className="text-sm text-slate/70" role="status">
                {t('scan.noCamera')}
              </p>
            )}

            <label className={`${TAP} cursor-pointer bg-sapphire text-white focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-royal`}>
              <span aria-hidden="true">📸</span>
              {photoState === 'reading' ? t('scan.photoReading') : t('scan.photo')}
              <input
                type="file"
                accept="image/*"
                capture="environment"
                className="sr-only"
                data-scan-photo
                onChange={(e) => {
                  void onPhoto(e.target.files?.[0]);
                  e.target.value = '';
                }}
              />
            </label>
            {photoState === 'failed' && (
              <p className="text-sm font-semibold text-coral-deep" role="alert">
                {t('scan.photoFailed')}
              </p>
            )}

            <form
              className="flex flex-col gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                if (manualValue.trim()) void handleScan(manualValue, 'manual');
              }}
            >
              <label htmlFor="scan-manual" className="text-sm font-semibold text-slate">
                {t('scan.manualLabel')}
              </label>
              <div className="flex gap-2">
                <input
                  id="scan-manual"
                  type="text"
                  autoComplete="off"
                  autoCapitalize="off"
                  spellCheck={false}
                  value={manualValue}
                  onChange={(e) => setManualValue(e.target.value)}
                  placeholder={t('scan.manualPlaceholder')}
                  className="min-h-[44px] min-w-0 flex-1 rounded-md border border-slate/20 bg-white px-3 text-sm text-slate"
                />
                <button type="submit" disabled={busy || !manualValue.trim()} className={`${TAP} border border-slate/20 bg-white text-slate disabled:opacity-60`}>
                  {t('scan.resolve')}
                </button>
              </div>
            </form>
          </div>
        )}

        {outcome && (
          <div className="flex flex-col gap-3" data-scan-result={outcome.result}>
            <Badge variant={outcome.result === 'resolved' ? 'success' : 'danger'}>{t(RESULT_KEY[outcome.result])}</Badge>
            {outcome.student && (
              <a href={`/app/students/${outcome.student.studentId}`} className="rounded-md border border-slate/10 bg-white p-3 text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-royal">
                <p className="text-base font-semibold text-slate">{outcome.student.name}</p>
                <p className="text-slate/70">
                  {t('scan.studentLine', { cls: outcome.student.className ?? '—', roll: outcome.student.rollNo ?? '—', adm: outcome.student.admissionNo ?? '—' })}
                </p>
                <p className="mt-1 font-semibold text-royal">{t('scan.open')}</p>
              </a>
            )}
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={again} className={`${TAP} bg-sapphire text-white`}>
                {t('scan.again')}
              </button>
              <button type="button" onClick={close} className={`${TAP} border border-slate/20 bg-white text-slate`}>
                {t('scan.close')}
              </button>
            </div>
          </div>
        )}
      </Modal>
    </>
  );
}

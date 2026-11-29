'use client';

import { useEffect, useRef, useState } from 'react';
import { pick, type TechLang } from '@/lib/family/tech/text';
import type { TechObject } from '@/lib/family/tech/objects';
import { tw } from '@/lib/family/tech/words';
import { useDataSaver } from '../useDataSaver';
import type { Object3DHandle } from './object3d-view';

// A real object in 3D (C559): the child turns it with a finger and taps a part to see its name; the part the voice is
// explaining (`lit`) glows. The view (three.js, ./object3d-view.ts, its own chunk) starts by itself when it scrolls into
// view, only where the phone has WebGL and the data-saver is off; with the data-saver on, a "Turn it in 3D" button starts
// it. No WebGL, no model for this object, or a failure: it renders nothing and says so through `onMode`, so the
// drawing stays the main picture.

export type Object3DMode = '3d' | 'button' | 'none';

function webglSupported(): boolean {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') ?? c.getContext('webgl'));
  } catch {
    return false;
  }
}

export function Object3D({ object, lang, lit, motion, onPick, onMode }: { object: TechObject; lang: TechLang; lit: string | null; motion: boolean; onPick: (part: string | null) => void; onMode: (mode: Object3DMode) => void }) {
  const saver = useDataSaver();
  const [glOk, setGlOk] = useState<boolean | null>(null);
  const [asked, setAsked] = useState(false);
  const [seen, setSeen] = useState(false);
  const [failed, setFailed] = useState(false);
  const [ready, setReady] = useState(false);
  const [tapped, setTapped] = useState<string | null>(null);
  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const handle = useRef<Object3DHandle | null>(null);
  const visible = useRef(false);
  const litNow = useRef(lit);
  litNow.current = lit;
  const pickNow = useRef(onPick);
  pickNow.current = onPick;

  useEffect(() => setGlOk(webglSupported()), []);

  const mode: Object3DMode = glOk === false || failed ? 'none' : saver.ready && saver.state.on && !asked ? 'button' : '3d';
  useEffect(() => onMode(mode), [mode, onMode]);

  // Start once it is (nearly) on screen; pause drawing while it is off screen.
  useEffect(() => {
    if (mode !== '3d' || !wrap.current) return;
    if (typeof IntersectionObserver === 'undefined') {
      visible.current = true;
      setSeen(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        const on = entries.some((e) => e.isIntersecting);
        visible.current = on;
        if (on) setSeen(true);
        handle.current?.setVisible(on);
      },
      { rootMargin: '120px 0px' },
    );
    io.observe(wrap.current);
    return () => io.disconnect();
  }, [mode]);

  const start = mode === '3d' && glOk === true && saver.ready && seen;
  useEffect(() => {
    if (!start || !canvas.current) return;
    let gone = false;
    const el = canvas.current;
    void import('./object3d-view')
      .then((m) =>
        m.startObject3D(el, object.id, {
          reducedMotion: !motion,
          onPick: (part) => {
            setTapped(part);
            pickNow.current(part);
          },
          onFail: () => setFailed(true),
        }),
      )
      .then((h) => {
        if (gone) return h?.destroy();
        if (!h) return setFailed(true);
        handle.current = h;
        h.focus(litNow.current);
        h.setVisible(visible.current);
        setReady(true);
      })
      .catch(() => !gone && setFailed(true));
    return () => {
      gone = true;
      handle.current?.destroy();
      handle.current = null;
      setReady(false);
    };
  }, [start, object.id, motion]);

  useEffect(() => {
    handle.current?.focus(lit);
  }, [lit, ready]);

  if (mode === 'none') return null;
  if (mode === 'button') {
    return (
      <div className="tl-o3d-ask">
        <button type="button" className="tl-btn tl-btn-soft tl-o3d-btn" onClick={() => setAsked(true)}>
          <span aria-hidden="true">🧊</span> {tw(lang, 'turn3d')}
        </button>
      </div>
    );
  }
  const part = object.parts.find((p) => p.id === tapped);
  return (
    <div ref={wrap} className={`tl-o3d${ready ? ' ready' : ''}`}>
      <canvas ref={canvas} className="tl-o3d-canvas" role="img" aria-label={tw(lang, 'model3d', { name: pick(lang, object.name) })} />
      <p className="tl-o3d-note" aria-live="polite">
        {part ? (
          <>
            {tw(lang, 'tapped')} <b>{pick(lang, part.label)}</b>
          </>
        ) : (
          tw(lang, 'tapPart')
        )}
      </p>
    </div>
  );
}

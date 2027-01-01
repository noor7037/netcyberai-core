'use client';

import { useState } from 'react';
import { Icon } from '@/components/visual/Icons';

// Copies one message or notice. The words also stay on the page as plain text, so a phone that refuses the clipboard
// loses nothing.
export function CopyText({ text, name, labels }: { text: string; name: string; labels: { copy: string; copied: string; failed: string } }) {
  const [state, setState] = useState<'idle' | 'copied' | 'failed'>('idle');
  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setState('copied');
    } catch {
      setState('failed');
    }
    setTimeout(() => setState('idle'), 2500);
  }
  return (
    <button
      type="button"
      onClick={copy}
      className="inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-lg border border-sapphire/25 bg-white px-4 text-base font-semibold text-sapphire hover:bg-sapphire/5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-royal"
    >
      {state === 'copied' ? <Icon name="check" className="h-4 w-4" /> : <CopyMark />}
      <span aria-live="polite">{state === 'copied' ? labels.copied : state === 'failed' ? labels.failed : labels.copy}</span>
      <span className="sr-only">{name}</span>
    </button>
  );
}

function CopyMark() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="h-4 w-4">
      <path d="M9 9h11v11H9zM15 9V4H4v11h5" />
    </svg>
  );
}

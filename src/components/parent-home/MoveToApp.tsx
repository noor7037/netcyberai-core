'use client';

import { useState } from 'react';

// One tap from the old parent page to TopperRoot (C689): the code is made for this parent and goes straight into the
// join page's address after the #, which no server ever receives.
export function MoveToApp({ words }: { words: { title: string; lead: string; go: string; failed: string } }) {
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  return (
    <section data-move-to-app className="flex flex-col gap-2 rounded-2xl border border-slate/10 bg-white p-4 shadow-sm">
      <h2 className="text-lg font-extrabold text-slate">{words.title}</h2>
      <p className="text-base text-slate">{words.lead}</p>
      {failed && <p role="alert" className="text-sm font-semibold text-red-800">{words.failed}</p>}
      <button
        type="button"
        disabled={busy}
        className="inline-flex min-h-[44px] items-center justify-center self-start rounded-md bg-sapphire px-6 py-3 text-base font-semibold text-off-white disabled:opacity-60"
        onClick={async () => {
          setBusy(true);
          setFailed(false);
          const res = await fetch('/api/parent/move', { method: 'POST' }).catch(() => null);
          const body = res?.ok ? ((await res.json().catch(() => null)) as { code?: string } | null) : null;
          if (body?.code) return window.location.assign(`/family/join#${body.code}`);
          setBusy(false);
          setFailed(true);
        }}
      >
        {words.go}
      </button>
    </section>
  );
}

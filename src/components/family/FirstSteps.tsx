'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/family/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { CHILD_BOARDS, CHILD_CLASSES } from '@/lib/family/children';
import { classText, type Words } from '@/lib/family/fill';
import { STREAMS, STREAM_FROM_CLASS } from '@/lib/family/subjects';
import { errorWords, familyApi } from './client';
import type { BoardOption } from '@/lib/family/children';
import { ChildForm } from './ChildForm';
import { GateFrame } from './GateFrame';
import { Mascot } from './mascot/Mascot';

// The parent's first steps after the first sign-in (M1-2, C248; C650): one screen (WelcomeStep) with the child's
// first name and class, the board, the parent PIN and the agree tap. ConsentStep and FirstChildStep stay for an
// account that is half-way through the older steps. Nothing about a child is kept before the tap.
const CONSENT_ITEMS = ['fam.consent.item.child', 'fam.consent.item.answers', 'fam.consent.item.ai', 'fam.consent.item.school', 'fam.consent.item.never', 'fam.consent.item.control'];

async function signOutAndLeave(router: ReturnType<typeof useRouter>) {
  await familyApi('/api/family/auth/sign-out', 'POST', {});
  router.replace('/family/sign-in');
  router.refresh();
}

export function WelcomeStep({ w, states, boards }: { w: Words; states: { code: string; name: string }[]; boards?: BoardOption[] }) {
  const router = useRouter();
  const [firstName, setFirstName] = useState('');
  const [classLevel, setClassLevel] = useState<number | null>(null);
  const [stream, setStream] = useState('');
  const [board, setBoard] = useState('CBSE');
  const [changeBoard, setChangeBoard] = useState(false);
  const [stateCode, setStateCode] = useState('');
  const [pin, setPin] = useState('');
  const [problems, setProblems] = useState<string[]>([]);
  const [pinWord, setPinWord] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const has = (p: string) => problems.includes(p);
  const boardName = (id: string) => w[`fam.board.${id}`] || boards?.find((b) => b.boardId === id)?.name || id;
  const boardLang = (id: string) => (id === 'STATE' || id === 'CAIE' ? undefined : 'en');
  return (
    <GateFrame app={w['fam.app.name']} title={w['fam.welcome.title']} lead={w['fam.welcome.lead']} art={<Mascot id="welcome" className="h-28 w-32 shrink-0 sm:h-36 sm:w-44" />}>
      <form
        className="flex flex-col gap-5"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          setError('');
          const r = await familyApi('/api/family/welcome', 'POST', { tap: true, pin, firstName, classLevel, board, stream: stream || undefined, stateCode: board === 'STATE' ? stateCode : undefined });
          if (r.ok) {
            router.replace('/family');
            router.refresh();
            return;
          }
          setBusy(false);
          // An account that already has a PIN goes on to the step that remains.
          if (r.error === 'pin_exists') {
            router.replace('/family');
            router.refresh();
            return;
          }
          setProblems(Array.isArray(r.data.problems) ? (r.data.problems as string[]) : []);
          setPinWord(typeof r.data.pin === 'string' ? w[`fam.err.${r.data.pin}`] ?? '' : '');
          if (r.error !== 'invalid') setError(errorWords(w, r.error));
        }}
      >
        <Input
          id="fam-welcome-name"
          label={w['fam.child.firstName']}
          helperText={w['fam.child.firstNameHelp']}
          autoComplete="off"
          maxLength={30}
          required
          requiredText={w['fam.child.required']}
          value={firstName}
          onChange={(e) => setFirstName(e.target.value)}
          error={has('first_name') ? w['fam.err.first_name'] : undefined}
        />
        <Select
          id="fam-welcome-class"
          label={w['fam.child.class']}
          required
          requiredText={w['fam.child.required']}
          value={classLevel === null ? '' : String(classLevel)}
          onChange={(e) => setClassLevel(e.target.value === '' ? null : Number(e.target.value))}
          error={has('class') ? w['fam.err.class'] : undefined}
        >
          <option value="" disabled>
            {w['fam.err.class']}
          </option>
          {CHILD_CLASSES.map((n) => (
            <option key={n} value={String(n)}>
              {classText((k) => w[k], n)}
            </option>
          ))}
        </Select>
        {classLevel !== null && classLevel >= STREAM_FROM_CLASS && (
          <Select id="fam-welcome-stream" label={w['fam.child.stream']} helperText={w['fam.child.streamHelp']} value={stream} onChange={(e) => setStream(e.target.value)} error={has('stream') ? w['fam.err.stream'] : undefined}>
            <option value="">{w['fam.child.streamPick']}</option>
            {STREAMS.map((x) => (
              <option key={x} value={x}>
                {w[`fam.stream.${x}`]}
              </option>
            ))}
          </Select>
        )}
        {changeBoard ? (
          <>
            <Select id="fam-welcome-board" label={w['fam.child.board']} required requiredText={w['fam.child.required']} value={board} onChange={(e) => setBoard(e.target.value)} error={has('board') ? w['fam.err.board'] : undefined}>
              {(boards && boards.length ? boards : CHILD_BOARDS.map((b) => ({ boardId: b, name: '' }))).map((b) => (
                <option key={b.boardId} value={b.boardId} lang={boardLang(b.boardId)}>
                  {w[`fam.board.${b.boardId}`] || b.name || b.boardId}
                </option>
              ))}
            </Select>
            {board === 'STATE' && (
              <Select id="fam-welcome-state" label={w['fam.child.state']} required requiredText={w['fam.child.required']} value={stateCode} onChange={(e) => setStateCode(e.target.value)} error={has('state') ? w['fam.err.state'] : undefined}>
                <option value="" disabled>
                  {w['fam.child.statePick']}
                </option>
                {states.map((s) => (
                  <option key={s.code} value={s.code}>
                    {s.name}
                  </option>
                ))}
              </Select>
            )}
          </>
        ) : (
          <p className="flex min-h-[44px] items-center justify-between gap-3 text-base text-slate">
            <span>
              {w['fam.child.board']}: <span lang={boardLang(board)} className="font-bold text-ink">{boardName(board)}</span>
            </span>
            <button type="button" onClick={() => setChangeBoard(true)} className="fam-press min-h-[44px] rounded-xl px-3 text-base font-bold text-ink underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink">
              {w['fam.welcome.change']}
            </button>
          </p>
        )}
        <Input
          id="fam-welcome-pin"
          label={w['fam.welcome.pin']}
          helperText={w['fam.welcome.pinHelp']}
          type="text"
          inputMode="numeric"
          pattern="[0-9]*"
          autoComplete="off"
          maxLength={6}
          required
          requiredText={w['fam.child.required']}
          value={pin}
          onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
          error={has('pin') ? pinWord || w['fam.err.format'] : undefined}
        />
        <p className="text-base text-slate">{w['fam.welcome.keep']}</p>
        <details className="group rounded-2xl bg-off-white px-4">
          <summary className="flex min-h-[44px] cursor-pointer list-none items-center justify-between gap-3 text-base font-bold text-ink">
            {w['fam.welcome.keepMore']}
            <span aria-hidden="true" className="text-lg transition-transform group-open:rotate-180 motion-reduce:transition-none">
              ▾
            </span>
          </summary>
          <ul className="flex flex-col gap-2 pb-4">
            {CONSENT_ITEMS.map((k) => (
              <li key={k} className="flex items-start gap-3 text-base text-slate">
                <span aria-hidden="true" className="mt-2 h-2.5 w-2.5 shrink-0 rounded-full bg-ink" />
                <span>{w[k]}</span>
              </li>
            ))}
          </ul>
        </details>
        {error && (
          <p role="alert" className="text-sm font-semibold text-red-800">
            {error}
          </p>
        )}
        <Button type="submit" disabled={busy} className="w-full">
          {w['fam.welcome.agreeStart']}
        </Button>
        <Button type="button" variant="outline" className="w-full" onClick={() => signOutAndLeave(router)}>
          {w['fam.consent.notNow']}
        </Button>
      </form>
    </GateFrame>
  );
}

export function ConsentStep({ w }: { w: Words }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const items = CONSENT_ITEMS;
  return (
    <GateFrame app={w['fam.app.name']} title={w['fam.consent.title']} lead={w['fam.consent.lead']} art={<Mascot id="welcome" className="h-28 w-32 shrink-0 sm:h-36 sm:w-44" />}>
      <ul className="flex flex-col gap-2">
        {items.map((k) => (
          <li key={k} className="fam-row items-start bg-off-white text-base text-slate">
            <span aria-hidden="true" className="mt-2 h-2.5 w-2.5 shrink-0 rounded-full bg-ink" />
            <span>{w[k]}</span>
          </li>
        ))}
      </ul>
      {error && (
        <p role="alert" className="text-sm font-semibold text-red-800">
          {error}
        </p>
      )}
      <Button
        disabled={busy}
        className="w-full"
        onClick={async () => {
          setBusy(true);
          const r = await familyApi('/api/family/consent', 'POST', { purpose: 'study_core', granted: true, tap: true });
          if (!r.ok) {
            setBusy(false);
            return setError(errorWords(w, r.error));
          }
          router.replace('/family');
          router.refresh();
        }}
      >
        {w['fam.consent.agree']}
      </Button>
      <Button
        variant="outline"
        className="w-full"
        onClick={() => signOutAndLeave(router)}
      >
        {w['fam.consent.notNow']}
      </Button>
    </GateFrame>
  );
}

export function FirstChildStep({ w, states, boards, lang }: { w: Words; states: { code: string; name: string }[]; boards?: BoardOption[]; lang: 'en' | 'hi' }) {
  const router = useRouter();
  return (
    <GateFrame app={w['fam.app.name']} title={w['fam.child.addTitle']} lead={w['fam.child.addLead']}>
      <ChildForm
        w={w}
        states={states}
        boards={boards}
        initial={{ firstName: '', classLevel: null, board: '', language: lang, style: lang === 'hi' ? 'hinglish' : 'en', stateCode: '' }}
        submitLabel={w['fam.child.add']}
        onDone={() => {
          router.replace('/family');
          router.refresh();
        }}
      />
    </GateFrame>
  );
}

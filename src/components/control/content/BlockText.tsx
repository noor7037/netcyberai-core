'use client';

import { useWords } from '@/components/app-shell/Words';
import type { MessageKey } from '@/lib/i18n';

// One block of a tutor's answer as plain text, for staff: the review queue (C286) and what children marked wrong (C649).
// Control may not draw the family's own components (scripts/check_family_boundary.py).

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
const str = (v: unknown) => (typeof v === 'string' ? v : '');
const arr = (v: unknown): Any[] => (Array.isArray(v) ? v : []);

export function BlockText({ b }: { b: Any }) {
  const { t } = useWords();
  const type = str(b?.type);
  const heading = (
    <p className="font-bold" data-queue-block={type}>
      {t(`control.queue.block.${type}` as MessageKey)}
    </p>
  );
  const items = (list: Any[]) => (
    <ol className="flex list-decimal flex-col gap-2 pl-5">
      {list.map((it, i) => (
        <li key={i}>
          <p>{str(it?.question)}</p>
          <ul className="list-disc pl-5">
            {arr(it?.options).map((o, j) => (
              <li key={j} className={j === it?.answer ? 'font-semibold text-emerald-text' : ''}>
                {str(o)}
                {j === it?.answer ? ` (${t('control.queue.block.rightOption')})` : ''}
                {j !== it?.answer && str(arr(it?.wrong)[j]) && <span className="block text-slate/70">{t('control.queue.block.wrongWhy', { text: str(arr(it?.wrong)[j]) })}</span>}
              </li>
            ))}
          </ul>
          {str(it?.hint) && <p className="text-slate/70">{t('control.queue.block.hint', { text: str(it.hint) })}</p>}
          {str(it?.why) && <p className="text-slate/70">{t('control.queue.block.why', { text: str(it.why) })}</p>}
        </li>
      ))}
    </ol>
  );
  switch (type) {
    case 'explanation':
      return (
        <div className="flex flex-col gap-1">
          {heading}
          <p className="font-semibold">{str(b.title)}</p>
          <p>{str(b.idea)}</p>
          {arr(b.paragraphs).map((para, i) => (
            <p key={i}>{str(para)}</p>
          ))}
          {str(b.example) && <p>{t('control.queue.block.example', { text: str(b.example) })}</p>}
          <ol className="list-decimal pl-5">
            {arr(b.steps).map((s, i) => (
              <li key={i}>{str(s)}</li>
            ))}
          </ol>
          {arr(b.terms).length > 0 && (
            <ul className="list-disc pl-5">
              {arr(b.terms).map((x, i) => (
                <li key={i}>{t('control.queue.block.term', { en: str(x?.en), local: str(x?.local) })}</li>
              ))}
            </ul>
          )}
        </div>
      );
    case 'worked_example':
      return (
        <div className="flex flex-col gap-1">
          {heading}
          <p>{str(b.problem)}</p>
          <ol className="list-decimal pl-5">
            {arr(b.steps).map((s, i) => (
              <li key={i}>{[str(s?.text), str(s?.expression), str(s?.result) && `= ${str(s.result)}`].filter(Boolean).join(' ')}</li>
            ))}
          </ol>
          <p className="font-semibold">{t('control.queue.block.answer', { text: str(b.answer) })}</p>
        </div>
      );
    case 'key_points':
      return (
        <div className="flex flex-col gap-1">
          {heading}
          <ul className="list-disc pl-5">
            {arr(b.points).map((p, i) => (
              <li key={i}>{str(p)}</li>
            ))}
          </ul>
        </div>
      );
    case 'diagram':
      return (
        <div className="flex flex-col gap-1">
          {heading}
          <p className="font-semibold">{str(b.title)}</p>
          <ol className="list-decimal pl-5">
            {arr(b.edges).map((e, i) => {
              const label = (id: unknown) => str(arr(b.nodes).find((n) => n?.id === id)?.label);
              return <li key={i}>{[label(e?.from), '→', label(e?.to), str(e?.label) && `(${str(e.label)})`].filter(Boolean).join(' ')}</li>;
            })}
          </ol>
        </div>
      );
    case 'mind_map':
      return (
        <div className="flex flex-col gap-1">
          {heading}
          <p className="font-semibold">{str(b.title)}</p>
          <p>{str(b.root)}</p>
          <ul className="list-disc pl-5">
            {arr(b.branches).map((br, i) => (
              <li key={i}>{[str(br?.label), ...arr(br?.leaves).map(str)].filter(Boolean).join(' → ')}</li>
            ))}
          </ul>
        </div>
      );
    case 'check':
    case 'practice':
      return (
        <div className="flex flex-col gap-1">
          {heading}
          {items(arr(b.items))}
        </div>
      );
    case 'english_moment':
      return (
        <div className="flex flex-col gap-1">
          {heading}
          <ul className="list-disc pl-5">
            {arr(b.words).map((x, i) => (
              <li key={i}>{t('control.queue.block.term', { en: str(x?.en), local: str(x?.meaning) })}</li>
            ))}
          </ul>
          <p>{t('control.queue.block.sentence', { text: str(b.sentence) })}</p>
        </div>
      );
    case 'sources':
      return (
        <div className="flex flex-col gap-1">
          {heading}
          <ul className="list-disc pl-5">
            {arr(b.links).map((l, i) => (
              <li key={i}>
                {str(l?.label)} ({str(l?.url)})
              </li>
            ))}
          </ul>
        </div>
      );
    default:
      return null;
  }
}

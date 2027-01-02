import Link from 'next/link';
import type { ReactNode } from 'react';
import { Button } from '@/components/ui/Button';
import { Icon, type IconName } from '@/components/visual/Icons';
import { findFreeTool } from '@/content/free-tools';
import type { BlogBodyBlock, BlogLanguage, GuideBlock } from '@/content/contract';
import type { BlogLabels } from '@/lib/blog/labels';
import { colors } from '@/lib/design-tokens';
import { headingId } from '@/lib/blog/text';
import { CopyText } from './CopyText';
import { Inline } from './Inline';

type Of<T extends GuideBlock['type']> = Extract<GuideBlock, { type: T }>;

// Hindi needs taller lines: its matras sit above and below the letters.
const prose = (language: BlogLanguage) => (language === 'hi' ? 'text-lg leading-[1.95]' : 'text-[1.0625rem] leading-[1.75]');

const BAR_HEIGHT = 16;
const share = (part: number) => `${Math.round(Math.max(part, 0.01) * 1000) / 10}%`;

const FIGURE = 'rounded-2xl border border-slate/15 bg-white p-5 sm:p-6';

function Title({ children }: { children: ReactNode }) {
  return <p className="text-lg font-bold leading-snug text-sapphire">{children}</p>;
}

function Table({ b, L }: { b: Of<'table'>; L: BlogLabels }) {
  if (b.wide) {
    return (
      <figure className="flex flex-col gap-3">
        <div tabIndex={0} role="region" aria-label={b.caption} className="overflow-x-auto rounded-2xl border border-slate/15 bg-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-royal">
          <table className="w-full min-w-[40rem] border-collapse text-left text-base">
            <caption className="px-5 pb-1 pt-4 text-left text-lg font-bold text-sapphire">{b.caption}</caption>
            <TableRows b={b} L={L} />
          </table>
        </div>
        {b.note && <Note><Inline text={b.note} sourceWord={L.source} /></Note>}
      </figure>
    );
  }
  return (
    <figure className="flex flex-col gap-3">
      {/* On a phone every row is a small card: the first cell is its heading and each other cell carries its column's
          name. The roles keep it a table for a screen reader when its boxes stop being laid out as one. */}
      <div className="rounded-2xl border border-slate/15 bg-white">
        <table role="table" className="block w-full border-collapse text-left text-base sm:table">
          <caption className="block px-5 pb-1 pt-4 text-left text-lg font-bold text-sapphire sm:table-caption">{b.caption}</caption>
          <TableRows b={b} L={L} stacked />
        </table>
      </div>
      {b.note && <Note><Inline text={b.note} sourceWord={L.source} /></Note>}
    </figure>
  );
}

function TableRows({ b, L, stacked = false }: { b: Of<'table'>; L: BlogLabels; stacked?: boolean }) {
  const [first, ...rest] = b.columns;
  const head = 'px-5 py-3 text-sm font-semibold text-slate/80';
  const cell = 'px-5 align-top leading-relaxed text-slate';
  return (
    <>
      <thead role="rowgroup" className={stacked ? 'hidden sm:table-header-group' : ''}>
        <tr role="row" className="border-b border-slate/15">
          {[first, ...rest].map((c) => (
            <th key={c} role="columnheader" scope="col" className={head}>
              {c}
            </th>
          ))}
        </tr>
      </thead>
      <tbody role="rowgroup" className={stacked ? 'block sm:table-row-group' : ''}>
        {b.rows.map((row, i) => (
          <tr key={i} role="row" className={`border-b border-slate/10 last:border-0 ${stacked ? 'block py-3 sm:table-row sm:py-0' : ''}`}>
            {row.map((value, j) =>
              j === 0 ? (
                <th key={j} role="rowheader" scope="row" className={`${cell} font-semibold ${stacked ? 'block py-1 sm:table-cell sm:py-3' : 'py-3'}`}>
                  <Inline text={value} sourceWord={L.source} />
                </th>
              ) : (
                <td
                  key={j}
                  role="cell"
                  data-label={b.columns[j]}
                  className={`${cell} ${stacked ? 'block py-1 before:block before:text-sm before:text-slate/70 before:content-[attr(data-label)] sm:table-cell sm:py-3 sm:before:hidden' : 'py-3'}`}
                >
                  <Inline text={value} sourceWord={L.source} />
                </td>
              ),
            )}
          </tr>
        ))}
      </tbody>
    </>
  );
}

function Note({ children }: { children: ReactNode }) {
  return <p className="text-base leading-relaxed text-slate/80">{children}</p>;
}

function Steps({ b, L, language }: { b: Of<'steps'>; L: BlogLabels; language: BlogLanguage }) {
  return (
    <div className="flex flex-col gap-4">
      {b.title && <Title>{b.title}</Title>}
      <ol className="flex flex-col">
        {b.items.map((s, i) => (
          <li key={s.title} className="relative flex gap-4 pb-6 last:pb-0">
            {i < b.items.length - 1 && <span aria-hidden="true" className="absolute bottom-0 left-[1.0625rem] top-9 w-0.5 bg-sapphire/15" />}
            <span aria-hidden="true" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-sapphire text-base font-bold text-white">
              {i + 1}
            </span>
            <div className="flex flex-col gap-1 pt-1">
              <p className="text-lg font-semibold leading-snug text-slate">{s.title}</p>
              <p className={`${prose(language)} text-slate`}>
                <Inline text={s.text} sourceWord={L.source} />
              </p>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}

function Example({ b, L }: { b: Of<'example'>; L: BlogLabels }) {
  return (
    <figure className={`${FIGURE} flex flex-col gap-4`}>
      <figcaption>
        <Title>{b.title}</Title>
      </figcaption>
      <div>
        <p className="text-sm font-semibold text-slate/70">{L.start}</p>
        <dl className="mt-2 grid gap-x-6 gap-y-2 sm:grid-cols-2">
          {b.given.map((g) => (
            <div key={g.label} className="flex items-baseline justify-between gap-4 border-b border-dashed border-slate/20 pb-1">
              <dt className="text-base text-slate">{g.label}</dt>
              <dd className="text-base font-semibold tabular-nums text-slate">{g.value}</dd>
            </div>
          ))}
        </dl>
      </div>
      <ol className="flex flex-col gap-3">
        {b.lines.map((l) => (
          <li key={l.text} className="flex flex-col gap-0.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6">
            <span className="text-base leading-relaxed text-slate"><Inline text={l.text} sourceWord={L.source} /></span>
            <span className="text-base font-semibold tabular-nums text-slate sm:text-right">{l.sum}</span>
          </li>
        ))}
      </ol>
      <p className="rounded-xl bg-royal/5 p-4 text-lg font-semibold leading-snug text-sapphire">
        <span className="sr-only">{L.result}: </span>
        {b.result}
      </p>
      {b.note && <Note><Inline text={b.note} sourceWord={L.source} /></Note>}
    </figure>
  );
}

function Message({ b, L }: { b: Of<'message'>; L: BlogLabels }) {
  const versions = ([['en', L.english, b.en], ['hi', L.hindiName, b.hi]] as const).flatMap(([lang, name, text]) => (text ? [{ lang, name, text }] : []));
  const copy = { copy: L.copy, copied: L.copied, failed: L.copyFailed };
  return (
    <figure className={`${FIGURE} flex flex-col gap-4`}>
      <figcaption className="flex flex-col gap-1">
        <Title>{b.title}</Title>
        {b.when && <span className="text-base text-slate/80">{b.when}</span>}
      </figcaption>
      {versions.map((v) => (
        <div key={v.lang} className="flex flex-col gap-3 rounded-2xl rounded-tl-sm bg-emerald/10 p-4">
          <div className="flex items-center justify-between gap-3">
            <span className="text-sm font-semibold text-emerald-text">{v.name}</span>
            <CopyText text={v.text} name={`${b.title}, ${v.name}`} labels={copy} />
          </div>
          <p lang={v.lang} className={`whitespace-pre-line text-slate ${prose(v.lang)}`}>
            {v.text}
          </p>
        </div>
      ))}
      {versions.some((v) => v.text.includes('[')) && <Note>{L.blanks}</Note>}
    </figure>
  );
}

function Notice({ b, L, language }: { b: Of<'notice'>; L: BlogLabels; language: BlogLanguage }) {
  const own = b.language ?? language;
  const text = [b.to, b.subject, ...b.body, b.signoff.join('\n')].filter(Boolean).join('\n\n');
  return (
    <figure className="flex flex-col gap-3">
      <figcaption className="flex flex-wrap items-center justify-between gap-3">
        <Title>{b.title}</Title>
        <CopyText text={text} name={b.title} labels={{ copy: L.copy, copied: L.copied, failed: L.copyFailed }} />
      </figcaption>
      <div lang={own} className={`flex flex-col gap-4 border border-slate/20 bg-white px-5 py-7 text-slate shadow-sm sm:px-10 sm:py-10 ${prose(own)}`}>
        {b.to && <p className="whitespace-pre-line">{b.to}</p>}
        <p className="font-bold">{b.subject}</p>
        {b.body.map((p) => (
          <p key={p} className="whitespace-pre-line">
            {p}
          </p>
        ))}
        <p className="whitespace-pre-line pt-4">{b.signoff.join('\n')}</p>
      </div>
      {text.includes('[') && <Note>{L.blanks}</Note>}
    </figure>
  );
}

// Real tick boxes, for a reader working down the list. Nothing is kept: a reload clears them.
function Checklist({ b, L }: { b: Of<'checklist'>; L: BlogLabels }) {
  return (
    <fieldset className={`${FIGURE} min-w-0`}>
      <legend className="float-left mb-2 w-full text-lg font-bold leading-snug text-sapphire">{b.title}</legend>
      <ul className="clear-both flex flex-col">
        {b.items.map((item, i) => (
          <li key={i} className="border-b border-slate/10 last:border-0">
            <label className="flex min-h-[44px] cursor-pointer items-start gap-3 py-2.5 text-base leading-relaxed text-slate">
              <input type="checkbox" className="mt-0.5 h-6 w-6 shrink-0 rounded border border-slate/60 accent-sapphire" />
              <span>
                <Inline text={item} sourceWord={L.source} />
              </span>
            </label>
          </li>
        ))}
      </ul>
    </fieldset>
  );
}

function Comparison({ b, L }: { b: Of<'comparison'>; L: BlogLabels }) {
  return (
    <div className="flex flex-col gap-3">
      <Title>{b.title}</Title>
      <ul className="grid gap-4 sm:grid-cols-2">
        {b.options.map((o) => (
          <li key={o.name} className={`${FIGURE} flex flex-col gap-3`}>
            <p className="text-lg font-bold text-slate">{o.name}</p>
            <p className="text-base leading-relaxed text-slate">
              <span className="font-semibold">{L.bestFor}:</span> <Inline text={o.bestFor} sourceWord={L.source} />
            </p>
            <Points title={L.good} icon="check" tone="text-emerald-text" items={o.good} sourceWord={L.source} />
            <Points title={L.watch} icon="alert" tone="text-amber-text" items={o.watch} sourceWord={L.source} />
          </li>
        ))}
      </ul>
    </div>
  );
}

function Points({ title, icon, tone, items, sourceWord }: { title: string; icon: IconName; tone: string; items: string[]; sourceWord: string }) {
  return (
    <div>
      <p className="text-sm font-semibold text-slate/80">{title}</p>
      <ul className="mt-1 flex flex-col gap-1.5">
        {items.map((t) => (
          <li key={t} className="flex gap-2 text-base leading-relaxed text-slate">
            <Icon name={icon} className={`mt-1 h-4 w-4 shrink-0 ${tone}`} />
            <span>
              <Inline text={t} sourceWord={sourceWord} />
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

const CALLOUT: Record<Of<'callout'>['kind'], { icon: IconName; box: string; mark: string }> = {
  legal: { icon: 'shield', box: 'border-amber/50 bg-amber/10', mark: 'text-amber-text' },
  limits: { icon: 'alert', box: 'border-amber/50 bg-amber/10', mark: 'text-amber-text' },
  date: { icon: 'bell', box: 'border-royal/20 bg-royal/5', mark: 'text-royal' },
  tip: { icon: 'info', box: 'border-royal/20 bg-royal/5', mark: 'text-royal' },
};

function Callout({ b, L, language }: { b: Of<'callout'>; L: BlogLabels; language: BlogLanguage }) {
  const s = CALLOUT[b.kind];
  return (
    <div role="note" className={`flex gap-4 rounded-2xl border p-5 ${s.box}`}>
      <Icon name={s.icon} className={`mt-0.5 h-6 w-6 shrink-0 ${s.mark}`} />
      <div className="flex flex-col gap-1">
        <p className="text-lg font-semibold leading-snug text-slate">{b.title}</p>
        <p className={`${prose(language)} text-slate`}>
          <Inline text={b.text} sourceWord={L.source} />
        </p>
      </div>
    </div>
  );
}

// The three drawings keep their words as page text, beside the SVG marks: they stay readable at any width, and a screen
// reader hears the same list a reader sees.
function Bars({ b, L }: { b: Of<'bars'>; L: BlogLabels }) {
  const max = Math.max(...b.points.map((p) => p.value), 1);
  return (
    <figure className={`${FIGURE} flex flex-col gap-4`}>
      <figcaption>
        <Title>{b.title}</Title>
      </figcaption>
      <ul className="flex flex-col gap-4">
        {b.points.map((p) => (
          <li key={p.label} className="flex flex-col gap-1.5">
            <span className="flex items-baseline justify-between gap-4 text-base text-slate">
              <span>{p.label}</span>
              <span className="font-bold tabular-nums">{p.display}</span>
            </span>
            <svg aria-hidden="true" focusable="false" height={BAR_HEIGHT} className="w-full">
              <rect width={share(1)} height={BAR_HEIGHT} rx="4" fill={colors.slate} opacity="0.06" />
              <rect width={share(p.value / max)} height={BAR_HEIGHT} rx="4" fill={p.highlight ? colors.tangerine : colors.royal} />
            </svg>
          </li>
        ))}
      </ul>
      {b.note && <Note><Inline text={b.note} sourceWord={L.source} /></Note>}
    </figure>
  );
}

function Timeline({ b, L }: { b: Of<'timeline'>; L: BlogLabels }) {
  return (
    <figure className={`${FIGURE} flex flex-col gap-5`}>
      <figcaption>
        <Title>{b.title}</Title>
      </figcaption>
      <ol className="flex flex-col">
        {b.points.map((p, i) => (
          <li key={p.date} className="relative flex gap-4 pb-5 last:pb-0">
            {i < b.points.length - 1 && <span aria-hidden="true" className="absolute bottom-0 left-[0.5625rem] top-6 w-0.5 bg-sapphire/15" />}
            <svg viewBox="0 0 20 20" aria-hidden="true" focusable="false" className="mt-1 h-5 w-5 shrink-0">
              <circle cx="10" cy="10" r="7" strokeWidth="3" fill={p.highlight ? colors.tangerine : 'none'} stroke={p.highlight ? colors.tangerine : colors.sapphire} />
            </svg>
            <div className="flex min-w-0 flex-1 flex-col gap-0.5 sm:flex-row sm:gap-6">
              <p className="shrink-0 text-base font-bold text-sapphire sm:w-44">{p.date}</p>
              <div className="min-w-0 flex-1">
                <p className={`text-base leading-relaxed text-slate ${p.highlight ? 'font-semibold' : ''}`}>
                  <Inline text={p.label} sourceWord={L.source} />
                </p>
                {p.detail && (
                  <p className="text-base leading-relaxed text-slate/80">
                    <Inline text={p.detail} sourceWord={L.source} />
                  </p>
                )}
              </div>
            </div>
          </li>
        ))}
      </ol>
      {b.note && <Note><Inline text={b.note} sourceWord={L.source} /></Note>}
    </figure>
  );
}

function Flow({ b, L }: { b: Of<'flow'>; L: BlogLabels }) {
  // Up to four steps stand side by side on a wider screen; more would be too narrow to read.
  const row = b.steps.length <= 4;
  return (
    <figure className={`${FIGURE} flex flex-col gap-5`}>
      <figcaption>
        <Title>{b.title}</Title>
      </figcaption>
      <ol className={`flex flex-col ${row ? 'sm:flex-row sm:items-stretch' : ''}`}>
        {b.steps.map((s, i) => (
          <li key={s.title} className={`flex flex-col ${row ? 'sm:min-w-0 sm:flex-1 sm:flex-row' : ''}`}>
            <div className="flex-1 rounded-xl bg-royal/5 p-4">
              <p className="text-base font-bold leading-snug text-sapphire">{s.title}</p>
              {s.text && <p className="mt-1 text-base leading-snug text-slate">{s.text}</p>}
            </div>
            {i < b.steps.length - 1 && (
              <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className={`my-1 h-6 w-6 shrink-0 rotate-90 self-center stroke-sapphire ${row ? 'sm:my-0 sm:rotate-0' : ''}`}>
                <path d="M5 12h14M13 6l6 6-6 6" />
              </svg>
            )}
          </li>
        ))}
      </ol>
      {b.note && <Note><Inline text={b.note} sourceWord={L.source} /></Note>}
    </figure>
  );
}

function ToolCard({ b, L }: { b: Of<'tool'>; L: BlogLabels }) {
  const tool = findFreeTool(b.slug);
  if (!tool) throw new Error(`No free tool has the slug ${b.slug}`);
  return (
    <div className="flex flex-col gap-5 rounded-2xl bg-sapphire p-6 text-white sm:flex-row sm:items-center sm:justify-between">
      <div className="flex flex-col gap-1.5">
        <p className="text-sm font-semibold opacity-80">{L.tool}</p>
        <p className="text-xl font-bold leading-snug">{tool.name}</p>
        <p className="text-base leading-relaxed opacity-90">{b.text}</p>
        <p className="text-sm opacity-80">{L.toolNote}</p>
      </div>
      <Button href={`/free-tools/${tool.slug}`} variant="secondary" className="shrink-0 shadow-none">
        {L.openTool}
      </Button>
    </div>
  );
}

function Product({ b, L }: { b: Of<'product'>; L: BlogLabels }) {
  return (
    <p className="text-base leading-relaxed text-slate">
      <span className={`mr-2 inline-block rounded-full px-2.5 py-0.5 text-sm font-semibold ${b.status === 'works today' ? 'bg-emerald/10 text-emerald-text' : 'bg-slate/10 text-slate'}`}>
        {b.status === 'works today' ? L.worksToday : L.planned}
      </span>
      {b.text}{' '}
      <Link href={b.href} className="font-medium text-royal underline decoration-royal/40 underline-offset-4 hover:decoration-royal">
        {b.label}
      </Link>
    </p>
  );
}

export function GuideBlocks({ blocks, language, labels: L }: { blocks: readonly (GuideBlock | BlogBodyBlock)[]; language: BlogLanguage; labels: BlogLabels }) {
  let section = -1;
  const text = `${prose(language)} text-slate`;
  return (
    <div className="flex flex-col gap-6">
      {blocks.map((b, i) => {
        switch (b.type) {
          case 'heading':
            section += 1;
            return (
              <h2 key={i} id={headingId(b.text, section)} className={`scroll-mt-24 pt-6 text-2xl font-bold text-sapphire first:pt-0 ${language === 'hi' ? 'leading-relaxed' : 'leading-snug tracking-tight'}`}>
                <Inline text={b.text} sourceWord={L.source} />
              </h2>
            );
          case 'subheading':
            return (
              <h3 key={i} className="pt-2 text-xl font-semibold leading-snug text-slate">
                {b.text}
              </h3>
            );
          case 'paragraph':
            return (
              <p key={i} className={text}>
                <Inline text={b.text} sourceWord={L.source} />
              </p>
            );
          case 'list':
            return (
              <ul key={i} className={`flex list-disc flex-col gap-2 pl-6 marker:text-sapphire/60 ${text}`}>
                {b.items.map((item, j) => (
                  <li key={j} className="pl-1">
                    <Inline text={item} sourceWord={L.source} />
                  </li>
                ))}
              </ul>
            );
          case 'table':
            return <Table key={i} b={b} L={L} />;
          case 'steps':
            return <Steps key={i} b={b} L={L} language={language} />;
          case 'example':
            return <Example key={i} b={b} L={L} />;
          case 'message':
            return <Message key={i} b={b} L={L} />;
          case 'notice':
            return <Notice key={i} b={b} L={L} language={language} />;
          case 'checklist':
            return <Checklist key={i} b={b} L={L} />;
          case 'comparison':
            return <Comparison key={i} b={b} L={L} />;
          case 'callout':
            return <Callout key={i} b={b} L={L} language={language} />;
          case 'bars':
            return <Bars key={i} b={b} L={L} />;
          case 'timeline':
            return <Timeline key={i} b={b} L={L} />;
          case 'flow':
            return <Flow key={i} b={b} L={L} />;
          case 'tool':
            return <ToolCard key={i} b={b} L={L} />;
          case 'product':
            return <Product key={i} b={b} L={L} />;
        }
      })}
    </div>
  );
}

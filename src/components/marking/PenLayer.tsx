import type { PenMark } from '@/lib/contracts/marking';

// The red pen on one script page (C562): the marks the AI drew as a teacher does, over the page picture: a tick after a
// right answer, a cross beside a wrong one, a circle round a misspelt word, an underline under a wrong word or fact, a
// caret where a word is missing, a strike through an extra word, with the correction written small beside it. Drawn in
// the page's own pixels, so it scales with the picture at every zoom. A picture of marks only (aria-hidden): the question
// list beside the pages says each mark in words. The active question's marks are drawn bolder.

export type PlacedPen = PenMark & { questionId: string };

const label = (m: PenMark) => (m.fix ? (m.mark === 'caret' ? `^ ${m.fix}` : m.fix) : '');

export function PenLayer({ width, height, marks, active }: { width: number; height: number; marks: readonly PlacedPen[]; active: string | null }) {
  if (marks.length === 0) return null;
  const unit = Math.max(width, height) / 1000;
  return (
    <svg data-pen-layer aria-hidden="true" viewBox={`0 0 ${width} ${height}`} className="pointer-events-none absolute inset-0 h-full w-full text-red-800" preserveAspectRatio="none">
      {marks.map((m, i) => {
        const x = m.x * width;
        const y = m.y * height;
        // A tick or cross is at least a small box, so it shows on a wide page.
        const w = Math.max(m.w * width, m.mark === 'tick' || m.mark === 'cross' ? 28 * unit : 4 * unit);
        const h = Math.max(m.h * height, m.mark === 'tick' || m.mark === 'cross' ? 28 * unit : 4 * unit);
        const stroke = (active === m.questionId ? 4.2 : 3) * unit;
        const common = { fill: 'none', stroke: 'currentColor', strokeWidth: stroke, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
        const fontSize = Math.min(Math.max(h * 0.75, 18 * unit), 40 * unit);
        const text = label(m);
        let shape: JSX.Element;
        if (m.mark === 'tick') shape = <path d={`M${x + 0.08 * w} ${y + 0.55 * h} L${x + 0.38 * w} ${y + 0.92 * h} L${x + 0.95 * w} ${y + 0.05 * h}`} {...common} />;
        else if (m.mark === 'cross')
          shape = (
            <g {...common}>
              <path d={`M${x} ${y} L${x + w} ${y + h}`} />
              <path d={`M${x + w} ${y} L${x} ${y + h}`} />
            </g>
          );
        else if (m.mark === 'circle') shape = <ellipse cx={x + w / 2} cy={y + h / 2} rx={w / 2 + 6 * unit} ry={h / 2 + 5 * unit} {...common} />;
        else if (m.mark === 'underline') shape = <path d={`M${x} ${y + h + 3 * unit} L${x + w} ${y + h + 3 * unit}`} {...common} />;
        else if (m.mark === 'strike') shape = <path d={`M${x} ${y + h / 2} L${x + w} ${y + h / 2}`} {...common} />;
        else shape = <path d={`M${x - 9 * unit} ${y + h + 10 * unit} L${x} ${y + h - 4 * unit} L${x + 9 * unit} ${y + h + 10 * unit}`} {...common} />;
        // The correction above the word, or after a tick's box; kept inside the page.
        const tx = Math.min(x, width - fontSize * Math.max(text.length, 1) * 0.55);
        const ty = Math.max(y - 6 * unit, fontSize);
        return (
          <g key={`${m.questionId}-${i}`} data-pen-mark={m.mark} data-pen-question={m.questionId}>
            {shape}
            {text && (
              <text x={Math.max(0, tx)} y={ty} fill="currentColor" fontSize={fontSize} fontStyle="italic" fontWeight={600} style={{ fontFamily: 'cursive, ui-sans-serif, sans-serif' }}>
                {text}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}

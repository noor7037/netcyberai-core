import type { BlogBodyBlock, GuideBlock } from '@/content/contract';

// The four marks a post's text may carry: [words](/address), **bold**, *italic* and [^1] (a source, by its number).
export type InlinePart =
  | { kind: 'text'; text: string }
  | { kind: 'strong'; text: string }
  | { kind: 'em'; text: string }
  | { kind: 'link'; text: string; href: string }
  | { kind: 'ref'; n: number };

const MARK = /\[\^(\d+)\]|\[([^\]]+)\]\(([^)]+)\)|\*\*([^*]+)\*\*|\*([^*\s][^*]*)\*/g;

export function parseInline(text: string): InlinePart[] {
  const parts: InlinePart[] = [];
  let last = 0;
  for (const m of text.matchAll(MARK)) {
    if (m.index > last) parts.push({ kind: 'text', text: text.slice(last, m.index) });
    if (m[1]) parts.push({ kind: 'ref', n: Number(m[1]) });
    else if (m[2]) parts.push({ kind: 'link', text: m[2], href: m[3] });
    else if (m[4]) parts.push({ kind: 'strong', text: m[4] });
    else parts.push({ kind: 'em', text: m[5] });
    last = m.index + m[0].length;
  }
  if (last < text.length) parts.push({ kind: 'text', text: text.slice(last) });
  return parts;
}

// The words alone, as a reader (or an answer engine) gets them.
export const plain = (text: string): string =>
  parseInline(text)
    .map((p) => (p.kind === 'ref' ? '' : p.text))
    .join('');

// Every text a block shows, in reading order.
export function blockTexts(b: GuideBlock | BlogBodyBlock): string[] {
  const all = (...xs: (string | undefined)[]) => xs.filter((x): x is string => Boolean(x));
  switch (b.type) {
    case 'heading':
    case 'subheading':
    case 'paragraph':
      return [b.text];
    case 'list':
      return b.items;
    case 'table':
      return all(b.caption, ...b.columns, ...b.rows.flat(), b.note);
    case 'steps':
      return all(b.title, ...b.items.flatMap((i) => [i.title, i.text]));
    case 'example':
      return all(b.title, ...b.given.flatMap((g) => [g.label, g.value]), ...b.lines.flatMap((l) => [l.text, l.sum]), b.result, b.note);
    case 'message':
      return all(b.title, b.when, b.en, b.hi);
    case 'notice':
      return all(b.title, b.to, b.subject, ...b.body, ...b.signoff);
    case 'checklist':
      return [b.title, ...b.items];
    case 'comparison':
      return [b.title, ...b.options.flatMap((o) => [o.name, o.bestFor, ...o.good, ...o.watch])];
    case 'callout':
      return [b.title, b.text];
    case 'bars':
      return all(b.title, ...b.points.flatMap((p) => [p.label, p.display]), b.note);
    case 'timeline':
      return all(b.title, ...b.points.flatMap((p) => all(p.date, p.label, p.detail)), b.note);
    case 'flow':
      return all(b.title, ...b.steps.flatMap((s) => all(s.title, s.text)), b.note);
    case 'tool':
      return [b.text];
    case 'product':
      return [b.text, b.label];
  }
}

export const countWords = (text: string): number => text.trim().split(/\s+/).filter(Boolean).length;

// A heading's address on the page (#what-to-check). A Hindi heading has no Latin letters, so it is numbered.
export function headingId(text: string, index: number): string {
  const slug = plain(text).toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  return slug.length >= 4 ? slug : `section-${index + 1}`;
}

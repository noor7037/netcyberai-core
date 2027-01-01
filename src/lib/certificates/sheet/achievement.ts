import { formatDate } from '../words';
import { classLabel } from './data';
import { INK, SOFT, tint, type Run, type Sheet } from './ops';
import { border, contactLine, crest, ctxOf, exampleTag, seal, signature, signer, watermark, type SheetDoc } from './parts';

// A certificate to frame: A4 on its side, one colour, the child's name largest.
const HINDI: Record<string, string> = { Achievement: 'उपलब्धि', Participation: 'सहभागिता', Merit: 'योग्यता', Excellence: 'उत्कृष्टता', Improvement: 'प्रगति', Appreciation: 'प्रशंसा' };

export function achievementSheet(doc: SheetDoc): Sheet {
  const c = ctxOf(doc);
  const { p, v } = c;
  const [W, H, mid] = [297, 210, 148.5];
  const kind = v('kind') || 'Achievement';

  border(p, W, H, c.accent, 9);
  p.rect(16, 16, W - 32, H - 32, { stroke: tint(c.accent, 0.5), w: 0.16 });
  watermark(c, mid, 112, 62);
  exampleTag(c, mid, 5.4);
  crest(c, mid - 11, 21, 22);
  const name = (v('schoolName') || 'Your school’s name').toUpperCase();
  p.text(mid, 51, name, { font: 'serifB', size: p.fit(name, 'serifB', 19, 220, 9, 0.5), fill: v('schoolName') ? c.accent : tint(c.accent, 0.45), anchor: 'middle', track: 0.5 });
  let y = 51;
  if (c.both && v('schoolNameHi')) p.text(mid, (y += 6), v('schoolNameHi'), { font: 'devaB', size: 12, fill: c.accent, anchor: 'middle' });
  const addr = v('address') || contactLine(c);
  if (addr) p.text(mid, (y += 5), addr, { size: p.fit(addr, 'sans', 8.5, 220, 6), fill: SOFT, anchor: 'middle' });

  p.text(mid, 76, `Certificate of ${kind}`, { font: 'serifB', size: 33, fill: c.accent, anchor: 'middle' });
  if (c.both) p.text(mid, 84, `${HINDI[kind] ?? ''} प्रमाण पत्र`.trim(), { font: 'deva', size: 14, fill: c.accent, anchor: 'middle' });
  p.line(mid - 34, 89, mid - 4, 89, c.accent, 0.3);
  p.line(mid + 4, 89, mid + 34, 89, c.accent, 0.3);
  p.path(`M${mid} 87.4L${mid + 1.6} 89L${mid} 90.6L${mid - 1.6} 89Z`, { fill: c.accent });

  p.text(mid, 100, 'This certificate is presented to', { font: 'serifI', size: 14, anchor: 'middle' });
  const who = v('recipientName');
  p.text(mid, 116, who, { font: 'serifB', size: p.fit(who, 'serifB', 36, 210, 16), fill: INK, anchor: 'middle' });
  p.line(mid - 75, 120.5, mid + 75, 120.5, tint(c.accent, 0.6), 0.22);

  const T = (t: string): Run => ({ t, font: 'serif' });
  const B = (t: string): Run => ({ t, font: 'serifB' });
  const role = v('recipientRole') !== 'Teacher' && v('className') ? `of ${classLabel(v('className'))}, ` : '';
  const award = v('award');
  const event = v('event');
  const why: Record<string, string> = { Participation: 'for taking part in ', Merit: 'for merit in ', Excellence: 'for excellence in ', Improvement: 'for real improvement in ', Appreciation: 'with thanks for ', Achievement: 'for achievement in ' };
  const level = v('level');
  const line: Run[] = [
    ...(role ? [T(role)] : []),
    ...(award ? [T('for '), B(award), T(kind === 'Participation' ? ' while taking part in ' : ' in ')] : [T(why[kind] ?? why.Achievement)]),
    B(event),
    ...(level ? [T(` at ${level.toLowerCase()} level`)] : []),
    ...(v('organizer') ? [T(`, organised by ${v('organizer')}`)] : []),
    ...(v('eventDate') ? [T(`, on ${formatDate(v('eventDate'))}`)] : []),
    T('.'),
  ];
  p.para(mid - 92, 131, 184, line, { size: 15, lead: 8, anchor: 'middle', maxLines: 3 });

  const base = 181;
  if (v('sign2Name') || v('sign2Title')) signature(c, 38, 96, base, { en: v('sign2Title') || 'Coordinator', hi: '', name: v('sign2Name') }, 9);
  seal(c, mid, 174, 14);
  signature(c, W - 96, W - 38, base, signer(c), 9);
  if (v('number')) p.text(22, 24, `No. ${v('number')}`, { size: 8, fill: SOFT });
  p.text(W - 22, 24, formatDate(v('issueDate')), { size: 8, fill: SOFT, anchor: 'end' });
  return { w: W, h: H, label: `Certificate of ${kind}${v('schoolName') ? `, ${v('schoolName')}` : ''}`, ops: p.ops };
}

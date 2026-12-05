'use client';

import type { CSSProperties, ReactNode } from 'react';
import { useT } from '@/components/app-shell/LangContext';
import { cardDate, cardSizeMm, ORIENTATION, type IdCardSchool, type IdCardStudent, type IdCardTemplate } from '@/lib/students/id-card';
import { lightPaperVars } from '@/lib/theme/school-theme';

// The student ID card (C565): five designs at the true CR80 size (85.6 x 54 mm), front and back. Every size is in
// millimetres so the printed card is exact; the screen preview scales the whole card (CardFrame). Colours are the
// design tokens only, and the card keeps its light colours inside a dark school theme (lightPaperVars). The QR code
// is small (about 19 mm) and always black on its own white square with a quiet zone.

export type CardSide = 'front' | 'back';
export type IdCardProps = { template: IdCardTemplate; side: CardSide; student: IdCardStudent; school: IdCardSchool; qrSvg: string | null };

const PAPER_VARS = lightPaperVars() as CSSProperties;
const EXACT = '[-webkit-print-color-adjust:exact] [print-color-adjust:exact]';

function Paper({ template, side, className, children }: { template: IdCardTemplate; side: CardSide; className: string; children: ReactNode }) {
  const { width, height } = cardSizeMm(template);
  return (
    <div
      data-id-card={template}
      data-id-card-side={side}
      style={{ ...PAPER_VARS, width: `${width}mm`, height: `${height}mm` }}
      className={`relative shrink-0 overflow-hidden rounded-[3mm] font-sans leading-tight shadow-xl ring-1 ring-slate/10 print:shadow-none ${EXACT} ${className}`}
    >
      {children}
    </div>
  );
}

// The screen preview: the card at true size, scaled as a whole for the screen (1 on paper).
export function CardFrame({ template, children }: { template: IdCardTemplate; children: ReactNode }) {
  const { width, height } = cardSizeMm(template);
  return (
    <div className="shrink-0 [--z:0.95] sm:[--z:1.2] lg:[--z:1.35] print:[--z:1]" style={{ width: `calc(${width}mm * var(--z))`, height: `calc(${height}mm * var(--z))` }}>
      <div style={{ width: `${width}mm`, height: `${height}mm`, transform: 'scale(var(--z))', transformOrigin: 'top left' }}>{children}</div>
    </div>
  );
}

function Logo({ school, mm, className = '' }: { school: IdCardSchool; mm: number; className?: string }) {
  const { t } = useT();
  const style = { width: `${mm}mm`, height: `${mm}mm` };
  if (school.logoUrl) {
    return (
      <span style={style} className={`flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-white p-[0.6mm] ${className}`}>
        {/* eslint-disable-next-line @next/next/no-img-element -- the school's own logo address, private to the session */}
        <img src={school.logoUrl} alt={t('idc.card.logoAlt')} className="h-full w-full object-contain" />
      </span>
    );
  }
  const letters = school.name
    .split(/\s+/)
    .filter((w) => /^[A-Za-zऀ-ॿ]/.test(w))
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();
  return (
    <span aria-hidden="true" style={{ ...style, fontSize: `${mm * 0.38}mm` }} className={`flex shrink-0 items-center justify-center rounded-full bg-white font-serif font-bold text-sapphire ${className}`}>
      {letters || '★'}
    </span>
  );
}

function Photo({ student, w, h, className = '' }: { student: IdCardStudent; w: number; h: number; className?: string }) {
  const { t } = useT();
  const style = { width: `${w}mm`, height: `${h}mm` };
  if (student.photoUrl) {
    return (
      <span style={style} className={`block shrink-0 overflow-hidden bg-off-white ${className}`}>
        {/* eslint-disable-next-line @next/next/no-img-element -- a short-lived signed address of the student's own photo */}
        <img src={student.photoUrl} alt={t('idc.card.photoAlt', { name: student.name })} className="h-full w-full object-cover" data-id-card-photo />
      </span>
    );
  }
  return (
    <span aria-hidden="true" data-id-card-initials style={{ ...style, fontSize: `${w * 0.36}mm` }} className={`flex shrink-0 items-center justify-center bg-gradient-to-br from-sapphire to-royal font-semibold tracking-wide text-white ${className}`}>
      {student.initials}
    </span>
  );
}

function Qr({ svg, mm, className = '' }: { svg: string | null; mm: number; className?: string }) {
  const { t } = useT();
  const style = { width: `${mm}mm`, height: `${mm}mm` };
  if (!svg) {
    return (
      <span style={style} className={`flex shrink-0 items-center justify-center rounded-[1mm] border-[0.3mm] border-dashed border-slate/40 bg-white p-[1mm] text-center text-[1.6mm] text-slate ${className}`}>
        {t('idc.card.noCode')}
      </span>
    );
  }
  return (
    <span
      role="img"
      aria-label={t('idc.card.qrLabel')}
      data-id-card-qr
      style={style}
      className={`block shrink-0 overflow-hidden rounded-[0.8mm] bg-white [&>svg]:block [&>svg]:h-full [&>svg]:w-full ${className}`}
      // eslint-disable-next-line react/no-danger -- server-generated SVG (qrcode lib), never user input
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  );
}

type Fact = { key: string; label: string; value: string };
function useFacts(student: IdCardStudent, withClass: boolean): Fact[] {
  const { t, lang } = useT();
  const out: Fact[] = [];
  if (withClass && student.classLabel) out.push({ key: 'class', label: t('idc.card.class'), value: student.classLabel });
  if (student.rollNo) out.push({ key: 'roll', label: t('idc.card.roll'), value: student.rollNo });
  if (student.admissionNo) out.push({ key: 'admission', label: t('idc.card.admission'), value: student.admissionNo });
  const dob = cardDate(student.dob, lang === 'hi' ? 'hi' : 'en');
  if (dob) out.push({ key: 'dob', label: t('idc.card.dob'), value: dob });
  if (student.bloodGroup) out.push({ key: 'blood', label: t('idc.card.blood'), value: student.bloodGroup });
  return out;
}

function Facts({ facts, className = '', labelClass = 'text-slate/70', valueClass = 'text-slate' }: { facts: Fact[]; className?: string; labelClass?: string; valueClass?: string }) {
  return (
    <dl className={`grid grid-cols-[auto_1fr] items-baseline gap-x-[1.6mm] gap-y-[0.7mm] ${className}`}>
      {facts.map((f) => (
        <div key={f.key} className="contents" data-id-card-fact={f.key}>
          <dt className={`whitespace-nowrap text-[1.8mm] font-medium uppercase tracking-wide ${labelClass}`}>{f.label}</dt>
          <dd className={`truncate text-[2.4mm] font-semibold ${valueClass}`}>{f.value}</dd>
        </div>
      ))}
    </dl>
  );
}

// Upright cards: two columns, each label above its value, so four facts take two short rows.
function StackedFacts({ facts, className = '' }: { facts: Fact[]; className?: string }) {
  return (
    <dl className={`grid w-full grid-cols-2 gap-x-[2mm] gap-y-[0.9mm] text-left ${className}`}>
      {facts.map((f) => (
        <div key={f.key} className="min-w-0" data-id-card-fact={f.key}>
          <dt className="truncate text-[1.6mm] font-medium uppercase tracking-wide text-slate/70">{f.label}</dt>
          <dd className="truncate text-[2.3mm] font-semibold text-slate">{f.value}</dd>
        </div>
      ))}
    </dl>
  );
}

function useValidity(school: IdCardSchool): { session: string | null; valid: string | null } {
  const { t, lang } = useT();
  const till = cardDate(school.validTill, lang === 'hi' ? 'hi' : 'en');
  return { session: school.sessionLabel ? t('idc.card.session', { label: school.sessionLabel }) : null, valid: till ? t('idc.card.validTill', { date: till }) : null };
}

// ---- Fronts ----------------------------------------------------------------------------------------------------

function ClassicFront({ student, school, qrSvg }: Omit<IdCardProps, 'template' | 'side'>) {
  const { t } = useT();
  const facts = useFacts(student, true);
  const v = useValidity(school);
  return (
    <Paper template="classic" side="front" className="bg-white text-slate">
      <div className="absolute inset-x-0 top-0 flex h-[13mm] items-center gap-[2mm] bg-midnight px-[3mm] text-white">
        <Logo school={school} mm={9} className="ring-[0.5mm] ring-gold" />
        <div className="min-w-0">
          <p className="line-clamp-2 text-[2.9mm] font-bold uppercase tracking-wide text-white">{school.name}</p>
          <p className="mt-[0.4mm] text-[1.7mm] font-semibold uppercase tracking-[0.25em] text-gold">{t('idc.card.title')}</p>
        </div>
      </div>
      <div className="absolute inset-x-0 top-[13mm] h-[0.7mm] bg-gold" />
      <div className="absolute inset-x-[3mm] bottom-[6.5mm] top-[16mm] flex items-start gap-[2.6mm]">
        <Photo student={student} w={19} h={24} className="rounded-[1.4mm] border-[0.6mm] border-gold" />
        <div className="flex min-w-0 flex-1 flex-col gap-[1.2mm]">
          <p className="line-clamp-2 text-[3.3mm] font-bold text-sapphire" data-id-card-name>
            {student.name}
          </p>
          <Facts facts={facts} />
        </div>
        <Qr svg={qrSvg} mm={19} className="self-end" />
      </div>
      <div className="absolute inset-x-0 bottom-0 flex h-[5mm] items-center justify-between gap-[2mm] bg-sapphire px-[3mm] text-[1.8mm] font-semibold text-white">
        {v.session || v.valid ? (
          <>
            <span>{v.session}</span>
            <span>{v.valid}</span>
          </>
        ) : (
          <span className="truncate font-medium">{t('idc.card.scanNote')}</span>
        )}
      </div>
    </Paper>
  );
}

function BandFront({ student, school, qrSvg }: Omit<IdCardProps, 'template' | 'side'>) {
  const { t } = useT();
  const facts = useFacts(student, false);
  const v = useValidity(school);
  return (
    <Paper template="band" side="front" className="bg-white text-slate">
      <div className="absolute inset-y-0 left-0 flex w-[25mm] flex-col items-center justify-center gap-[1.6mm] bg-gradient-to-b from-royal via-violet to-grape text-white">
        <Photo student={student} w={18} h={22.5} className="rounded-[1.6mm] border-[0.7mm] border-white shadow-md" />
        {student.classLabel && (
          <span className="rounded-full bg-white px-[2mm] py-[0.5mm] text-[2.1mm] font-bold text-violet">
            {t('idc.card.class')} {student.classLabel}
          </span>
        )}
      </div>
      <div className="absolute bottom-[3mm] left-[28mm] right-[3mm] top-[3mm] flex flex-col">
        <div className="flex items-center gap-[1.6mm]">
          <Logo school={school} mm={7} className="ring-[0.3mm] ring-slate/15" />
          <p className="line-clamp-2 min-w-0 text-[2.5mm] font-bold uppercase tracking-wide text-sapphire">{school.name}</p>
        </div>
        <div className="mt-[1.4mm] h-[0.6mm] w-[14mm] rounded-full bg-gradient-to-r from-royal to-grape" />
        <p className="mt-[1.2mm] text-[1.7mm] font-semibold uppercase tracking-[0.22em] text-grape-deep">{t('idc.card.title')}</p>
        <p className="mt-[0.6mm] line-clamp-2 text-[3.4mm] font-extrabold text-slate" data-id-card-name>
          {student.name}
        </p>
        <div className="mt-auto flex items-end justify-between gap-[2mm]">
          <div className="flex min-w-0 flex-col gap-[1mm]">
            <Facts facts={facts} />
            {(v.session || v.valid) && <p className="text-[1.7mm] font-semibold text-royal-deep">{[v.session, v.valid].filter(Boolean).join(' · ')}</p>}
          </div>
          <Qr svg={qrSvg} mm={18.5} />
        </div>
      </div>
    </Paper>
  );
}

function MinimalFront({ student, school, qrSvg }: Omit<IdCardProps, 'template' | 'side'>) {
  const { t } = useT();
  const facts = useFacts(student, true);
  const v = useValidity(school);
  return (
    <Paper template="minimal" side="front" className="bg-white text-slate">
      <div className="absolute inset-x-0 top-0 h-[1.2mm] bg-royal" />
      <div className="absolute inset-x-[3.5mm] top-[3.5mm] flex items-center justify-between gap-[2mm] border-b-[0.25mm] border-slate/15 pb-[1.8mm]">
        <div className="flex min-w-0 items-center gap-[1.6mm]">
          <Logo school={school} mm={6.5} className="ring-[0.25mm] ring-slate/15" />
          <p className="line-clamp-2 min-w-0 text-[2.4mm] font-semibold text-slate">{school.name}</p>
        </div>
        <p className="shrink-0 text-[1.7mm] font-semibold uppercase tracking-[0.3em] text-royal">{t('idc.card.title')}</p>
      </div>
      <div className="absolute inset-x-[3.5mm] bottom-[3.5mm] top-[14mm] flex items-stretch gap-[3mm]">
        <Photo student={student} w={17.5} h={22} className="rounded-[1mm]" />
        <div className="flex min-w-0 flex-1 flex-col">
          <p className="line-clamp-2 text-[3.3mm] font-semibold text-slate" data-id-card-name>
            {student.name}
          </p>
          <Facts facts={facts} className="mt-[1.4mm]" />
          {v.valid && <p className="mt-auto text-[1.7mm] font-medium text-slate/70">{v.valid}</p>}
        </div>
        <Qr svg={qrSvg} mm={18} className="self-end" />
      </div>
    </Paper>
  );
}

function LanyardFront({ student, school, qrSvg }: Omit<IdCardProps, 'template' | 'side'>) {
  const { t } = useT();
  const facts = useFacts(student, false);
  const v = useValidity(school);
  return (
    <Paper template="lanyard" side="front" className="bg-white text-slate">
      <div className="absolute inset-x-0 top-0 flex h-[25mm] flex-col items-center bg-gradient-to-br from-sapphire via-royal to-electric px-[3mm] pt-[2.2mm] text-center text-white">
        <span aria-hidden="true" className="h-[2.2mm] w-[11mm] rounded-full bg-white/90 ring-[0.3mm] ring-white" />
        <div className="mt-[1.8mm] flex items-center gap-[1.4mm]">
          <Logo school={school} mm={6.5} />
          <p className="line-clamp-2 text-left text-[2.3mm] font-bold uppercase tracking-wide text-white">{school.name}</p>
        </div>
        <p className="mt-[0.8mm] text-[1.6mm] font-semibold uppercase tracking-[0.25em] text-white">{t('idc.card.title')}</p>
      </div>
      <div className="absolute inset-x-0 top-[17mm] flex flex-col items-center px-[3mm] text-center">
        <Photo student={student} w={18} h={22.5} className="rounded-[1.6mm] border-[0.8mm] border-white shadow-lg" />
        <p className="mt-[1.6mm] line-clamp-2 text-[3.2mm] font-extrabold text-sapphire" data-id-card-name>
          {student.name}
        </p>
        {student.classLabel && (
          <span className="mt-[1mm] rounded-full bg-gold px-[2.4mm] py-[0.4mm] text-[2.1mm] font-bold text-slate">
            {t('idc.card.class')} {student.classLabel}
          </span>
        )}
        <StackedFacts facts={facts} className="mt-[1.6mm]" />
      </div>
      <div className="absolute inset-x-[3mm] bottom-[3.2mm] flex items-end justify-between gap-[2mm]">
        <Qr svg={qrSvg} mm={18} className="ring-[0.25mm] ring-slate/15" />
        <div className="flex min-w-0 flex-col items-end gap-[0.6mm] text-right">
          {v.session && <p className="text-[1.9mm] font-bold text-royal-deep">{v.session}</p>}
          {v.valid && <p className="text-[1.7mm] font-medium text-slate/70">{v.valid}</p>}
        </div>
      </div>
      <div className="absolute inset-x-0 bottom-0 h-[1.4mm] bg-gradient-to-r from-sapphire via-royal to-electric" />
    </Paper>
  );
}

function HeritageFront({ student, school, qrSvg }: Omit<IdCardProps, 'template' | 'side'>) {
  const { t } = useT();
  const facts = useFacts(student, true);
  const v = useValidity(school);
  return (
    <Paper template="heritage" side="front" className="bg-off-white text-slate">
      <div className="pointer-events-none absolute inset-[1.6mm] rounded-[2mm] border-[0.5mm] border-gold-deep" />
      <div className="pointer-events-none absolute inset-[2.6mm] rounded-[1.4mm] border-[0.2mm] border-gold" />
      <div className="absolute inset-x-[4mm] top-[4.4mm] flex flex-col items-center text-center">
        <Logo school={school} mm={8.5} className="ring-[0.6mm] ring-gold shadow-sm" />
        <p className="mt-[1.2mm] line-clamp-2 font-serif text-[2.7mm] font-bold uppercase tracking-wide text-sapphire">{school.name}</p>
        <div aria-hidden="true" className="mt-[0.8mm] flex items-center gap-[1mm]">
          <span className="h-[0.25mm] w-[8mm] bg-gold-deep" />
          <span className="h-[1.2mm] w-[1.2mm] rotate-45 bg-gold" />
          <span className="h-[0.25mm] w-[8mm] bg-gold-deep" />
        </div>
        <p className="mt-[0.6mm] font-serif text-[1.9mm] italic text-gold-deep">{t('idc.card.title')}</p>
        <Photo student={student} w={16} h={20} className="mt-[1.6mm] rounded-[1mm] border-[0.6mm] border-gold-deep" />
        <p className="mt-[1.4mm] line-clamp-2 font-serif text-[3.1mm] font-bold text-sapphire" data-id-card-name>
          {student.name}
        </p>
        <StackedFacts facts={facts} className="mt-[1.2mm]" />
      </div>
      <div className="absolute inset-x-[4.5mm] bottom-[4.4mm] flex items-end justify-between gap-[1.5mm]">
        <div className="flex min-w-0 flex-col gap-[0.4mm]">
          {v.session && <p className="font-serif text-[1.9mm] font-bold text-sapphire">{v.session}</p>}
          {v.valid && <p className="text-[1.6mm] text-slate/70">{v.valid}</p>}
        </div>
        <Qr svg={qrSvg} mm={17} />
      </div>
    </Paper>
  );
}

// ---- Backs -----------------------------------------------------------------------------------------------------

const BACK_BAND: Record<IdCardTemplate, string> = {
  classic: 'bg-midnight text-white',
  band: 'bg-gradient-to-r from-royal via-violet to-grape text-white',
  minimal: 'bg-royal text-white',
  lanyard: 'bg-gradient-to-r from-sapphire via-royal to-electric text-white',
  heritage: 'bg-sapphire text-white',
};

function Back({ template, student, school }: Omit<IdCardProps, 'side' | 'qrSvg'>) {
  const { t } = useT();
  const v = useValidity(school);
  const portrait = ORIENTATION[template] === 'portrait';
  const heritage = template === 'heritage';
  return (
    <Paper template={template} side="back" className={heritage ? 'bg-off-white text-slate' : 'bg-white text-slate'}>
      {heritage && <div className="pointer-events-none absolute inset-[1.6mm] rounded-[2mm] border-[0.5mm] border-gold-deep" />}
      <div className={`absolute inset-x-0 top-0 flex items-center gap-[1.6mm] px-[3mm] ${portrait ? 'h-[12mm]' : 'h-[8mm]'} ${BACK_BAND[template]}`}>
        <Logo school={school} mm={portrait ? 7 : 5.5} />
        <p className="line-clamp-2 min-w-0 text-[2.3mm] font-bold uppercase tracking-wide">{school.name}</p>
      </div>
      <div className={`absolute inset-x-[3.5mm] flex flex-col gap-[1.6mm] ${portrait ? 'bottom-[4.5mm] top-[15mm]' : 'bottom-[4mm] top-[10.5mm]'}`}>
        <p className="line-clamp-2 text-[2.6mm] font-bold text-sapphire" data-id-card-back-name>
          {student.name}
          {student.classLabel ? <span className="font-semibold text-slate/70"> · {student.classLabel}</span> : null}
        </p>
        <p className="text-[2.1mm] text-slate">{t('idc.card.returnNote')}</p>
        {student.guardianPhone && (
          <div data-id-card-guardian>
            <p className="text-[1.7mm] font-medium uppercase tracking-wide text-slate/70">{t('idc.card.guardian')}</p>
            <p className="text-[2.6mm] font-bold text-slate">{student.guardianPhone}</p>
          </div>
        )}
        {(v.session || v.valid) && <p className="text-[2mm] font-semibold text-royal-deep">{[v.session, v.valid].filter(Boolean).join(' · ')}</p>}
        <p className="text-[1.7mm] text-slate/70">{t('idc.card.scanNote')}</p>
        <div className="mt-auto flex flex-col items-end self-end text-right">
          {school.signatureSrc ? (
            // eslint-disable-next-line @next/next/no-img-element -- the principal's signature as a data address
            <img src={school.signatureSrc} alt={t('idc.card.signatureAlt')} className="h-[7mm] max-w-[26mm] object-contain" data-id-card-signature />
          ) : (
            <span className="block h-[7mm]" />
          )}
          <span className="block h-[0.25mm] w-[24mm] bg-slate/40" />
          <p className="mt-[0.5mm] text-[1.8mm] font-semibold text-slate">{t('idc.card.principal')}</p>
        </div>
      </div>
      {!heritage && <div className={`absolute inset-x-0 bottom-0 h-[1.4mm] ${BACK_BAND[template]}`} />}
    </Paper>
  );
}

export function IdCard(props: IdCardProps) {
  if (props.side === 'back') return <Back template={props.template} student={props.student} school={props.school} />;
  switch (props.template) {
    case 'band':
      return <BandFront {...props} />;
    case 'minimal':
      return <MinimalFront {...props} />;
    case 'lanyard':
      return <LanyardFront {...props} />;
    case 'heritage':
      return <HeritageFront {...props} />;
    default:
      return <ClassicFront {...props} />;
  }
}

// A small swatch of each design for the picker.
export const TEMPLATE_SWATCH: Record<IdCardTemplate, string> = {
  classic: 'bg-gradient-to-b from-midnight via-midnight to-gold',
  band: 'bg-gradient-to-r from-royal via-violet to-grape',
  minimal: 'border border-slate/20 bg-white',
  lanyard: 'bg-gradient-to-b from-sapphire via-royal to-white',
  heritage: 'border-2 border-gold-deep bg-off-white',
};

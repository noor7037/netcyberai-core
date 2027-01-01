'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Textarea } from '@/components/ui/Textarea';
import { Icon } from '@/components/visual/Icons';
import { Honeypot } from '@/components/marketing/Honeypot';
import { EMPTY_PHONE, PhoneWithCountry } from '@/components/marketing/PhoneWithCountry';
import { SubmitError } from '@/components/marketing/SubmitError';
import { submitLead } from '@/components/marketing/submitLead';
import { CALL_WHEN, ENQUIRERS, HEADACHES, START_WITH, STUDENT_BANDS, checkEnquiry, enquiryBody, type EnquiryErrors, type EnquiryKind, type EnquiryValues } from '@/lib/leads/enquiry';
import { whatsappLink } from '@/lib/site-config';

// Every enquiry form on the public site (src/lib/leads/enquiry.ts says what each door asks). Success shows only after
// the server stored the request; a failure always gives WhatsApp and email instead.

const EMPTY: EnquiryValues = {
  enquirer: 'school',
  contactName: '',
  phone: EMPTY_PHONE,
  schoolName: '',
  message: '',
  contactEmail: '',
  callWhen: '',
  studentCountBand: '',
  headache: '',
  startWith: '',
};

const SEND: Record<EnquiryKind, string> = { demo: 'Book my free demo', callback: 'Ask for a call', quote: 'Ask for my price', contact: 'Send message' };
const DONE: Record<EnquiryKind, string> = {
  demo: 'A person from our team will call or WhatsApp you to fix a time for your demo.',
  callback: 'A person from our team will call you on the number you gave.',
  quote: 'A person from our team will prepare your price and send it on WhatsApp.',
  contact: 'A person from our team will read your message and reply to you.',
};

const CHIP =
  'inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-full border px-3.5 text-sm font-semibold transition-colors motion-reduce:transition-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sapphire';
const CHIP_ON = 'border-royal bg-royal/10 text-royal-deep';
const CHIP_OFF = 'border-slate/50 bg-white text-slate hover:border-royal';

// One optional answer by tap. A second tap on the same chip takes the answer away.
function TapRow({ legend, options, value, onChange }: { legend: string; options: readonly { value: string; label: string }[]; value: string; onChange: (v: string) => void }) {
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-2 px-1 text-sm font-medium text-slate">{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => {
          const on = value === o.value;
          return (
            <button key={o.value} type="button" aria-pressed={on} onClick={() => onChange(on ? '' : o.value)} className={`${CHIP} ${on ? CHIP_ON : CHIP_OFF}`}>
              {on && <Icon name="check" className="h-3.5 w-3.5" />}
              {o.label}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

export function EnquiryForm({ kind }: { kind: EnquiryKind }) {
  const [v, setV] = useState<EnquiryValues>(EMPTY);
  const [errors, setErrors] = useState<EnquiryErrors>({});
  const [website, setWebsite] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const fold = useRef<HTMLDetailsElement>(null);
  const thanks = useRef<HTMLDivElement>(null);
  const id = (field: keyof EnquiryValues) => `${kind}-${field}`;
  const isSchool = kind !== 'contact' || v.enquirer === 'school';

  const set = <K extends keyof EnquiryValues>(key: K, value: EnquiryValues[K]) => {
    setV((s) => ({ ...s, [key]: value }));
    if (errors[key]) setErrors((e) => ({ ...e, [key]: undefined }));
  };

  // The form has gone, so the keyboard and the screen reader move to the thank-you that took its place.
  useEffect(() => {
    if (done) thanks.current?.focus();
  }, [done]);

  async function onSubmit(ev: FormEvent) {
    ev.preventDefault();
    const found = checkEnquiry(kind, v);
    setErrors(found);
    const first = Object.keys(found)[0] as keyof EnquiryValues | undefined;
    if (first) {
      if (first === 'contactEmail' && fold.current) fold.current.open = true;
      document.getElementById(id(first))?.focus();
      return;
    }
    setSubmitting(true);
    setSubmitError(null);
    try {
      await submitLead(enquiryBody(kind, v, website));
      setDone(true);
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Something went wrong. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  if (done) {
    return (
      <div ref={thanks} tabIndex={-1} role="status" className="flex flex-col items-start gap-3 rounded-3xl border border-emerald/30 bg-white p-6 text-slate focus:outline-none">
        <span className="flex h-11 w-11 items-center justify-center rounded-full bg-emerald/10 text-emerald-text">
          <Icon name="check" className="h-5 w-5" />
        </span>
        <p className="text-xl font-extrabold">Thank you. We have your request.</p>
        <p className="text-slate/80">{DONE[kind]}</p>
        <p className="text-sm text-slate/80">
          In a hurry?{' '}
          <a href={whatsappLink('Hi, I have just sent an enquiry on the SchoolingRoot website.')} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-[44px] items-center font-semibold text-royal underline">
            Message us on WhatsApp
          </a>
        </p>
      </div>
    );
  }

  const email = (
    <Input id={id('contactEmail')} label="Email (optional)" type="email" autoComplete="email" maxLength={200} value={v.contactEmail} error={errors.contactEmail} onChange={(e) => set('contactEmail', e.target.value)} />
  );

  return (
    <form noValidate onSubmit={onSubmit} className="relative flex flex-col gap-4 rounded-3xl border border-slate/10 bg-white p-4 text-slate sm:p-6">
      <Honeypot value={website} onChange={setWebsite} />

      {kind === 'contact' && (
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-2 px-1 text-sm font-medium text-slate">I am a</legend>
          <div className="flex flex-wrap gap-2">
            {ENQUIRERS.map((o) => (
              <label key={o.value} className={`${CHIP} ${v.enquirer === o.value ? CHIP_ON : CHIP_OFF} focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-sapphire`}>
                <input type="radio" name="contact-enquirer" value={o.value} checked={v.enquirer === o.value} onChange={() => set('enquirer', o.value)} className="h-4 w-4 accent-royal" />
                {o.label}
              </label>
            ))}
          </div>
          {v.enquirer === 'parent' && <p className="px-1 text-sm text-slate/80">For your child’s fees, marks or attendance, the school office can help you fastest. For TopperRoot, write to us here.</p>}
        </fieldset>
      )}

      <Input id={id('contactName')} label="Your name" required autoComplete="name" maxLength={200} value={v.contactName} error={errors.contactName} onChange={(e) => set('contactName', e.target.value)} />
      <PhoneWithCountry idPrefix={kind} phoneId={id('phone')} value={v.phone} error={errors.phone} onChange={(p) => set('phone', p)} />
      {isSchool && (
        <Input
          id={id('schoolName')}
          label="School and city"
          required
          autoComplete="organization"
          maxLength={200}
          value={v.schoolName}
          error={errors.schoolName}
          onChange={(e) => set('schoolName', e.target.value)}
        />
      )}

      {kind === 'quote' && (
        <Select id={id('studentCountBand')} label="Number of students" required value={v.studentCountBand} error={errors.studentCountBand} onChange={(e) => set('studentCountBand', e.target.value)}>
          <option value="">Choose a range</option>
          {STUDENT_BANDS.map((b) => (
            <option key={b.value} value={b.value}>
              {b.label}
            </option>
          ))}
        </Select>
      )}

      {kind === 'contact' && (
        <>
          <Textarea id={id('message')} label="Your message" required rows={4} maxLength={2000} value={v.message} error={errors.message} onChange={(e) => set('message', e.target.value)} />
          {email}
        </>
      )}

      {(kind === 'demo' || kind === 'callback') && <TapRow legend="Call me (optional)" options={CALL_WHEN} value={v.callWhen} onChange={(x) => set('callWhen', x)} />}

      {kind === 'demo' && (
        <details ref={fold} className="group rounded-2xl border border-slate/20 px-4">
          <summary className="flex min-h-[48px] cursor-pointer list-none items-center justify-between gap-2 text-sm font-semibold text-royal [&::-webkit-details-marker]:hidden">
            Help us prepare (optional)
            <Icon name="chevronDown" className="h-4 w-4 transition-transform group-open:rotate-180 motion-reduce:transition-none" />
          </summary>
          <div className="flex flex-col gap-5 pb-4 pt-2">
            <TapRow legend="How many students?" options={STUDENT_BANDS} value={v.studentCountBand} onChange={(x) => set('studentCountBand', x)} />
            <TapRow legend="What is your biggest headache?" options={HEADACHES} value={v.headache} onChange={(x) => set('headache', x)} />
            <TapRow legend="Where would you like to start?" options={START_WITH} value={v.startWith} onChange={(x) => set('startWith', x)} />
            {email}
          </div>
        </details>
      )}

      {submitError && <SubmitError message={submitError} />}
      <Button type="submit" variant="secondary" disabled={submitting} className="min-h-[48px] w-full">
        {submitting ? 'Sending…' : SEND[kind]}
      </Button>
      <p className="text-xs text-slate/80">
        We use these details to reply to you. Read our{' '}
        <Link href="/privacy" className="font-semibold text-royal underline">
          privacy policy
        </Link>
        .
      </p>
    </form>
  );
}

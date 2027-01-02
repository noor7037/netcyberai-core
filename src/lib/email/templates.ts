import { t, type Lang, type MessageKey } from '@/lib/i18n';
import { ptmDay, ptmTime } from '@/lib/time/ptm-words';
import { PermanentJobError } from '@/lib/jobs/types';
import { isNoSchoolName } from '@/lib/leads/enquiry';
import {
  companyAddress,
  contactEmail,
  displayPhone,
  productName,
  siteUrl,
  whatsappLink,
} from '@/lib/site-config';

// Emails the app sends itself (C97). Every value that came from a form is
// HTML-escaped: a school name is data, never markup.

export type EmailTemplate = 'application_code' | 'lead_received' | 'new_enquiry' | 'application_verified' | 'added_to_school' | 'ticket_raised' | 'upi_waiting' | 'fee_reminder' | 'focus_notice' | 'ai_spend_alert' | 'ai_paid_limit' | 'lead_first_reply' | 'lead_manual_reply' | 'school_notice' | 'family_weekly_report' | 'ptm_family' | 'ptm_teacher_cancelled' | 'certificate_ready' | 'evening_summary' | 'assistant_connected';
export const EMAIL_TEMPLATES: readonly EmailTemplate[] = ['application_code', 'lead_received', 'new_enquiry', 'application_verified', 'added_to_school', 'ticket_raised', 'upi_waiting', 'fee_reminder', 'focus_notice', 'ai_spend_alert', 'ai_paid_limit', 'lead_first_reply', 'lead_manual_reply', 'school_notice', 'family_weekly_report', 'ptm_family', 'ptm_teacher_cancelled', 'certificate_ready', 'evening_summary', 'assistant_connected'];

// The founder signs the first reply to every lead (W12-F).
export const FOUNDER_NAME = 'Noor';
// What NetCyberAI does for a school, in one sentence, word for word from the catalogue's School records page
// (src/content/catalog.ts; test/control/lead-reply.test.ts checks it is still there). No numbers, no claims.
export const WHAT_WE_DO = 'In SchoolingRoot, attendance, fees, report cards, ID cards and the transfer certificate all read the same student record, so your office never copies a name from one register to another.';
// Devanagari anywhere in the text: the lead wrote in Hindi (or Marathi, Nepali), so the reply offers Hindi.
export const hasDevanagari = (text: string) => /[\u0900-\u097F]/.test(text);

export function escapeHtml(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

type Rendered = { subject: string; html: string; text: string };

export const wrap = (inner: string, options?: { automated?: boolean }) => {
  const host = siteUrl.replace(/^https?:\/\//, '');
  const links = `<a href="${escapeHtml(siteUrl)}" style="color:#0b1f4d;text-decoration:none">${escapeHtml(host)}</a> &middot; <a href="mailto:${escapeHtml(contactEmail)}" style="color:#0b1f4d;text-decoration:none">${escapeHtml(contactEmail)}</a>`;
  const footerMeta = options?.automated
    ? `<p style="margin:6px 0 0;color:#64748b">Automated notification &middot; ${links}</p>`
    : `<p style="margin:6px 0 0;color:#64748b">${links}</p>`;
  return (
    `<div style="font-family:Arial,Helvetica,sans-serif;max-width:560px;margin:0 auto;padding:16px;color:#1e293b">` +
    `<div style="border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;background:#ffffff">` +
    `<div style="background:#0b1f4d;padding:18px 24px">` +
    `<p style="font-size:20px;font-weight:800;color:#ffffff;margin:0;letter-spacing:-0.2px">${escapeHtml(productName)}</p>` +
    `</div>` +
    `<div style="padding:24px;font-size:15px;line-height:1.6;color:#1e293b">${inner}</div>` +
    `<div style="background:#f8fafc;border-top:1px solid #e2e8f0;padding:14px 24px;font-size:12px;color:#64748b">` +
    `<p style="margin:0">${escapeHtml(productName)} &middot; ${escapeHtml(companyAddress)}</p>` +
    footerMeta +
    `<p style="margin:6px 0 0;color:#64748b">Search ${escapeHtml(productName)} on Google</p>` +
    `</div></div></div>`
  );
};

export type OtpEmailInput = {
  code: string;
  subject: string;
  introHtml: string;
  expiryMinutes?: number;
  ignoreHtml: string;
  text: string;
  lang?: Lang;
};

export function renderOtpEmail(input: OtpEmailInput): Rendered {
  const lang: Lang = input.lang ?? 'en';
  const expiry = input.expiryMinutes ?? 15;
  const label = escapeHtml(t(lang, 'fam.email.otp.label'));
  const securityNote = escapeHtml(
    t(lang, 'fam.email.otp.security', { minutes: String(expiry), product: productName })
  );
  const textNote = t(lang, 'fam.email.otp.automated', { contact: contactEmail });
  return {
    subject: input.subject,
    html: wrap(
      `<p style="margin:0 0 16px">${input.introHtml}</p>` +
        `<div style="margin:20px 0;padding:18px 20px;background:#f8fafc;border:1px solid #cbd5e1;border-radius:10px;text-align:center">` +
        `<span style="display:block;font-size:11px;font-weight:700;letter-spacing:1.5px;text-transform:uppercase;color:#475569;margin-bottom:6px">${label}</span>` +
        `<span style="font-family:'SFMono-Regular',Consolas,'Liberation Mono',Menlo,monospace;font-size:32px;font-weight:800;letter-spacing:8px;color:#0b1f4d">${escapeHtml(input.code)}</span>` +
        `</div>` +
        `<p style="margin:0 0 8px;font-size:13px;color:#334155">${securityNote}</p>` +
        `<p style="margin:0 0 12px;font-size:13px;color:#475569">${input.ignoreHtml}</p>`,
      { automated: true }
    ),
    text: `${input.text}\n\n${textNote}`,
  };
}

function str(data: Record<string, unknown>, key: string): string {
  const v = data[key];
  if (typeof v !== 'string' || !v) throw new PermanentJobError(`email data is missing ${key}`);
  return v;
}

export function renderEmail(template: string, data: Record<string, unknown>, secret: Record<string, unknown> = {}): Rendered {
  switch (template) {
    case 'application_code': {
      const code = str(secret, 'code');
      const school = str(data, 'schoolName');
      return renderOtpEmail({
        code,
        subject: `${code} is your ${productName} verification code`,
        introHtml: `Use this 6-digit code to confirm your email for <strong>${escapeHtml(school)}</strong>'s registration:`,
        expiryMinutes: 15,
        ignoreHtml: `If you did not register a school on ${escapeHtml(productName)}, you can safely ignore this email.`,
        text: `Your ${productName} verification code for ${school}'s registration: ${code}\nIt works for 15 minutes. If you did not register a school, ignore this email.`,
      });
    }
    // A website lead's confirmation (W7-L): the request arrived, a person replies. No claims, no numbers.
    case 'lead_received': {
      const school = str(data, 'schoolName');
      const name = str(data, 'contactName');
      // A parent or anyone else gave no school (src/lib/leads/enquiry.ts), so none is named.
      const none = isNoSchoolName(school);
      return {
        subject: 'We received your request',
        html: wrap(
          `<p>Hello ${escapeHtml(name)},</p>` +
            (none ? `<p>We received your message.</p>` : `<p>We received your request for <strong>${escapeHtml(school)}</strong>.</p>`) +
            `<p>A person from our team will reply by phone or email within one working day.</p>` +
            `<p>To add anything, reply to this email.</p>`
        ),
        text: `Hello ${name},\n${none ? 'We received your message.' : `We received your request for ${school}.`}\nA person from our team will reply by phone or email within one working day.\nTo add anything, reply to this email.`,
      };
    }
    // To the founder when an enquiry arrives (C693). No phone number and no name of the person: those stay in Control.
    case 'new_enquiry': {
      const school = str(data, 'schoolName');
      const link = str(data, 'leadUrl');
      const call = data.phoneOnly === true;
      const next = call ? 'They left a phone number and no email, so they have had no reply yet. Please call them.' : 'They have been sent a short email that we received it.';
      return {
        subject: `New enquiry: ${school}`,
        html: wrap(
          `<p>An enquiry arrived from the website:</p>` +
            `<p><strong>${escapeHtml(school)}</strong></p>` +
            `<p>${next}</p>` +
            `<p><a href="${escapeHtml(link)}" style="color:#1d4ed8">Open it in the Control Plane</a></p>`
        ),
        text: `New enquiry from the website: ${school}\n${next}\nOpen: ${link}`,
      };
    }
    // The first reply to a new lead (W12-F), two minutes after lead_received, signed by the founder: thanks, what we
    // do, the two next steps and the founder's WhatsApp. A Hindi line when the lead wrote in Devanagari.
    case 'lead_first_reply': {
      const school = str(data, 'schoolName');
      const name = str(data, 'contactName');
      const wa = whatsappLink();
      const hindi = data.hindi === true;
      const lines = {
        thanks: `Thank you for asking about SchoolingRoot for ${school}.`,
        steps: 'There are two easy next steps. Choose whichever suits you:',
        call: 'A 20-minute call, at a time that works for you.',
        pilot: 'A pilot on one class, so your teachers can try it first.',
        choose: `To choose one, reply to this email or message me on WhatsApp at ${displayPhone()}.`,
        hi: 'आप चाहें तो हिंदी में जवाब दें, हम हिंदी में बात कर सकते हैं।',
      };
      return {
        subject: `Next steps for ${school}`,
        html: wrap(
          `<p>Hello ${escapeHtml(name)},</p>` +
            `<p>${escapeHtml(lines.thanks)}</p>` +
            `<p>${escapeHtml(WHAT_WE_DO)}</p>` +
            `<p>${escapeHtml(lines.steps)}</p>` +
            `<ol><li>${escapeHtml(lines.call)}</li><li>${escapeHtml(lines.pilot)}</li></ol>` +
            `<p>${escapeHtml(lines.choose)}</p>` +
            `<p><a href="${escapeHtml(wa)}" style="color:#1d4ed8">Message ${escapeHtml(FOUNDER_NAME)} on WhatsApp</a></p>` +
            (hindi ? `<p lang="hi">${escapeHtml(lines.hi)}</p>` : '') +
            `<p>${escapeHtml(FOUNDER_NAME)}<br>Founder, NetCyberAI</p>`
        ),
        text:
          `Hello ${name},\n\n${lines.thanks}\n\n${WHAT_WE_DO}\n\n${lines.steps}\n1. ${lines.call}\n2. ${lines.pilot}\n\n` +
          `${lines.choose}\nWhatsApp: ${wa}\n\n${hindi ? `${lines.hi}\n\n` : ''}${FOUNDER_NAME}\nFounder, NetCyberAI`,
      };
    }
    // A reply a NetCyberAI staff member typed in Control -> Leads (W12-F): their words as typed, nothing added.
    case 'lead_manual_reply': {
      const school = str(data, 'schoolName');
      const body = str(data, 'body');
      return {
        subject: isNoSchoolName(school) ? `Re: your message to ${productName}` : `Re: your request for ${school}`,
        html: wrap(body.split(/\n{2,}/).map((p) => `<p>${escapeHtml(p).replace(/\n/g, '<br>')}</p>`).join('')),
        text: body,
      };
    }
    // A notice the principal approved, to a guardian whose address the school holds (W14-J): the notice's words as written,
    // signed by the school. The class is named when the notice was for one class.
    // W21-M7: a certificate the school made ready: no name, only the kind and the number; the PDF is in the Family app.
    case 'certificate_ready': {
      const lang: Lang = data.lang === 'hi' ? 'hi' : 'en';
      const kind = ['transfer', 'bonafide', 'character', 'study'].includes(str(data, 'kind')) ? str(data, 'kind') : 'bonafide';
      const body = t(lang, 'fam.w21m7.cert.email.body', { kind: t(lang, `fam.w21m7.cert.kind.${kind}` as MessageKey), number: str(data, 'number') });
      const subject = t(lang, 'fam.w21m7.cert.email.subject');
      return { subject, html: wrap(`<p><strong>${escapeHtml(subject)}</strong></p><p>${escapeHtml(body)}</p>`), text: `${subject}\n\n${body}` };
    }
    // W20-E: a parent-teacher meeting booked in the Family app: the confirmation, and the reminder the day before.
    case 'ptm_family': {
      const lang: Lang = data.lang === 'hi' ? 'hi' : 'en';
      const params = { teacher: str(data, 'teacher'), date: ptmDay(str(data, 'date'), lang), time: ptmTime(str(data, 'time'), lang) };
      const reminder = data.kind === 'reminder';
      const head = t(lang, reminder ? 'fam.w20.ptm.feedReminder' : 'fam.w20.ptm.feedBooked', params);
      const after = t(lang, 'fam.w20.ptm.email.after');
      return {
        subject: head,
        html: wrap(`<p><strong>${escapeHtml(head)}</strong></p><p style="color:#64748b">${escapeHtml(after)}</p>`),
        text: `${head}\n\n${after}`,
      };
    }
    // W20-E: a parent cancelled their meeting time in the Family app; the teacher is told.
    case 'ptm_teacher_cancelled': {
      const guardian = str(data, 'guardian');
      const when = `${ptmDay(str(data, 'date'), 'en')}, ${ptmTime(str(data, 'time'), 'en')}`;
      const line = `${guardian} cancelled the parent-teacher meeting time ${when} in the Family app. The time is free again.`;
      return { subject: `Meeting time cancelled: ${when}`, html: wrap(`<p>${escapeHtml(line)}</p>`), text: line };
    }
    case 'school_notice': {
      const school = str(data, 'schoolName');
      const body = str(data, 'body');
      const cls = typeof data.className === 'string' && data.className ? data.className : '';
      const head = cls ? `Notice for ${cls} from ${school}` : `Notice from ${school}`;
      const after = 'This notice was sent through SchoolingRoot for the school. For any question, please contact the school office.';
      return {
        subject: head,
        html: wrap(`<p><strong>${escapeHtml(head)}</strong></p>${body.split(/\n{2,}/).map((p) => `<p>${escapeHtml(p).replace(/\n/g, '<br>')}</p>`).join('')}<p>${escapeHtml(school)}</p><p style="color:#64748b">${escapeHtml(after)}</p>`),
        text: `${head}\n\n${body}\n\n${school}\n${after}`,
      };
    }
    // w16-b3 start
    // A child's weekly report to the family's own address (W16-B3): the four sentences the Family app shows, written from
    // counts and chapter names only, in the family's language, signed by the app.
    case 'family_weekly_report': {
      const lang: Lang = data.lang === 'hi' ? 'hi' : 'en';
      const child = str(data, 'childName');
      const week = str(data, 'weekStart');
      const sentences = str(data, 'sentences').split('\n').map((x) => x.trim()).filter(Boolean);
      const head = t(lang, 'fam.report.title', { child });
      const when = t(lang, 'fam.report.weekOf', { date: new Date(`${week}T00:00:00Z`).toLocaleDateString(lang === 'hi' ? 'hi-IN' : 'en-IN', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }) });
      const open = t(lang, 'fam.report.email.open');
      const after = t(lang, 'fam.report.email.after');
      return {
        subject: `${head} · ${when}`,
        html: wrap(`<p><strong>${escapeHtml(head)}</strong><br><span style="color:#64748b">${escapeHtml(when)}</span></p><p>${escapeHtml(sentences.join(' '))}</p><p>${escapeHtml(open)}</p><p>SchoolingRoot</p><p style="color:#64748b">${escapeHtml(after)}</p>`),
        text: `${head}\n${when}\n\n${sentences.join(' ')}\n\n${open}\n\nSchoolingRoot\n${after}`,
      };
    }
    // w16-b3 end
    case 'application_verified': {
      const school = str(data, 'schoolName');
      const city = str(data, 'city');
      const link = str(data, 'reviewUrl');
      return {
        subject: `New school application: ${school}, ${city}`,
        html: wrap(
          `<p>A school application was submitted and its email confirmed:</p>` +
            `<p><strong>${escapeHtml(school)}</strong>, ${escapeHtml(city)}</p>` +
            `<p><a href="${escapeHtml(link)}" style="color:#1d4ed8">Review it in the Control Plane</a></p>`
        ),
        text: `New school application (email confirmed): ${school}, ${city}\nReview: ${link}`,
      };
    }
    case 'added_to_school': {
      const school = str(data, 'schoolName');
      const link = str(data, 'loginUrl');
      return {
        subject: `You have been added to ${school} on SchoolingRoot`,
        html: wrap(
          `<p>You now have access to <strong>${escapeHtml(school)}</strong> with your existing SchoolingRoot account.</p>` +
            `<p><a href="${escapeHtml(link)}" style="color:#1d4ed8">Sign in</a> and choose the school.</p>`
        ),
        text: `You now have access to ${school} on SchoolingRoot with your existing account. Sign in: ${link}`,
      };
    }
    // To the founder (C127): which school, what kind, and the link. Never
    // the ticket's own words: those stay in the app.
    // UPI payments waiting for the school to verify (C175). It says how many and how much: no child, no parent, no UTR.
    case 'upi_waiting': {
      const school = str(data, 'schoolName');
      const count = str(data, 'count');
      const amount = str(data, 'amount');
      const link = str(data, 'url');
      const one = count === '1';
      const lead =
        data.kind === 'alert'
          ? `${count} UPI payment${one ? ' has' : 's have'} waited two working days to be verified at ${school}.`
          : data.kind === 'reminder'
            ? `${count} UPI payment${one ? ' is' : 's are'} still waiting to be verified at ${school}.`
            : `${count} UPI payment${one ? ' is' : 's are'} waiting to be verified at ${school}.`;
      const why = 'A parent has paid by UPI and entered the UTR. They get their receipt only when someone at the school finds the payment in the school’s bank account and presses “Found in bank”. Nothing is confirmed by itself.';
      return {
        subject: `${data.kind === 'alert' ? 'Waiting two days: ' : data.kind === 'reminder' ? 'Reminder: ' : ''}${count} UPI payment${one ? '' : 's'} to verify (₹${amount})`,
        html: wrap(`<p><strong>${escapeHtml(lead)}</strong></p><p>Total reported: ₹${escapeHtml(amount)}</p><p>${escapeHtml(why)}</p><p><a href="${escapeHtml(link)}" style="color:#1d4ed8">Open Fees</a></p>`),
        text: `${lead}\nTotal reported: ₹${amount}\n${why}\nOpen Fees: ${link}`,
      };
    }
    // To a guardian (C179): the school, the amount, the date and the payment link. No child's name.
    case 'fee_reminder': {
      const school = str(data, 'schoolName');
      const amount = str(data, 'amount');
      const due = str(data, 'dueDate').split('-').reverse().join('-');
      const payUrl = typeof data.payUrl === 'string' ? data.payUrl : '';
      const lead = data.kind === 'after_7' ? `School fees of ₹${amount} were due on ${due} at ${school} and are still unpaid.` : data.kind === 'due_day' ? `School fees of ₹${amount} are due today (${due}) at ${school}.` : `School fees of ₹${amount} are due on ${due} at ${school}.`;
      const total = typeof data.total === 'string' && data.total ? ` With the family's other fees, ₹${data.total} in all.` : '';
      const how = payUrl ? 'You can pay with any UPI app from the link below. Your receipt is issued once the school has seen the payment in its bank account.' : 'Please pay at the school office.';
      const after = 'If you have already paid, or need more time, please tell the school office. This is an automatic reminder sent by SchoolingRoot for the school.';
      return {
        subject: `${data.kind === 'after_7' ? 'Fees overdue' : 'Fee reminder'}: ₹${amount}, ${school}`,
        html: wrap(`<p><strong>${escapeHtml(lead)}</strong>${escapeHtml(total)}</p><p>${escapeHtml(how)}</p>${payUrl ? `<p><a href="${escapeHtml(payUrl)}" style="color:#1d4ed8">See what is due and pay</a></p>` : ''}<p>${escapeHtml(after)}</p>`),
        text: `${lead}${total}\n${how}${payUrl ? `\nSee what is due and pay: ${payUrl}` : ''}\n${after}`,
      };
    }
    // To the founders (W5-7, C394), from the AI upkeep job: the day's known AI cost reached the amount set in Control →
    // AI. Once a day. Answers with no price set have no cost, and are counted apart.
    case 'ai_spend_alert': {
      const day = str(data, 'day');
      const spent = str(data, 'spentUsd');
      const limit = str(data, 'limitUsd');
      const unpriced = str(data, 'unpriced');
      const link = str(data, 'url');
      const lead = `The AI services have cost US$${spent} so far today (${day}, India), at or over the alert of US$${limit} set in Control → AI.`;
      const more = unpriced !== '0' ? ` ${unpriced} answers today had no price set, so their cost is not in that figure.` : '';
      return {
        subject: `AI spend alert: US$${spent} today`,
        html: wrap(`<p><strong>${escapeHtml(lead)}</strong>${escapeHtml(more)}</p><p>Nothing has been switched off. To change the alert or the daily cap, open Control → AI.</p><p><a href="${escapeHtml(link)}" style="color:#1d4ed8">Open Control → AI</a></p>`),
        text: `${lead}${more}\nNothing has been switched off. To change the alert or the daily cap, open Control → AI.\nOpen: ${link}`,
      };
    }
    // To the founders, from the AI upkeep job: this India month's paid-route spend reached the limit set in Control → AI.
    // Once a month. The paid spend is pooled (the ledger does not say which customer an attempt was for), so the mail
    // names the paying customers as a group.
    case 'ai_paid_limit': {
      const month = str(data, 'month');
      const spent = str(data, 'spentUsd');
      const limit = str(data, 'limitUsd');
      const customers = typeof data.customers === 'string' ? data.customers : '';
      const link = str(data, 'url');
      const lead = `The paid AI route has used US$${spent} of its US$${limit} limit for ${month} (India month).`;
      const who = customers ? ` Paying customers: ${customers}.` : '';
      const rest = 'Families and schools on it now use the free route until the month turns over, or until you raise the limit in Control → AI.';
      return {
        subject: `Paid AI limit reached for ${month}`,
        html: wrap(`<p><strong>${escapeHtml(lead)}</strong>${escapeHtml(who)}</p><p>${escapeHtml(rest)}</p><p><a href="${escapeHtml(link)}" style="color:#1d4ed8">Open Control → AI</a></p>`),
        text: `${lead}${who}\n${rest}\nOpen: ${link}`,
      };
    }
    case 'ticket_raised': {
      const school = str(data, 'schoolName');
      const category = str(data, 'category');
      const link = str(data, 'ticketUrl');
      return {
        subject: `New support ticket: ${school}`,
        html: wrap(
          `<p>A support ticket was raised:</p>` +
            `<p><strong>${escapeHtml(school)}</strong><br>${escapeHtml(category)}</p>` +
            `<p><a href="${escapeHtml(link)}" style="color:#1d4ed8">Open it in the Control Plane</a></p>`
        ),
        text: `New support ticket from ${school}: ${category}\nOpen: ${link}`,
      };
    }
    // To the principal each evening (C626): the school's day in the principal's language. The sections are already words (counts,
    // class labels, the school's own terms); no student is named.
    // To a person who just connected an AI assistant (C628): which one, which school, and where to disconnect it. The words
    // come already in the person's language.
    case 'assistant_connected': {
      const url = str(data, 'url');
      return {
        subject: str(data, 'subject'),
        html: wrap(`<p>${escapeHtml(str(data, 'lead'))}</p><p>${escapeHtml(str(data, 'notYou'))}</p><p><a href="${escapeHtml(url)}" style="color:#1d4ed8">${escapeHtml(str(data, 'open'))}</a></p>`, { automated: true }),
        text: `${str(data, 'lead')}\n${str(data, 'notYou')}\n${str(data, 'open')}: ${url}`,
      };
    }
    case 'evening_summary': {
      const sections = Array.isArray(data.sections) ? (data.sections as { title?: unknown; lines?: unknown }[]) : [];
      if (!sections.every((s) => typeof s.title === 'string' && Array.isArray(s.lines) && s.lines.every((l) => typeof l === 'string'))) throw new PermanentJobError('email data has bad sections');
      const parts = sections.map((s) => ({ title: s.title as string, lines: s.lines as string[] }));
      const link = (url: string, label: string) => `<a href="${escapeHtml(url)}" style="color:#1d4ed8">${escapeHtml(label)}</a>`;
      const body = parts.map((s) => `<h3 style="margin:18px 0 6px;font-size:15px;color:#0b1f4d">${escapeHtml(s.title)}</h3><ul style="margin:0;padding-left:20px">${s.lines.map((l) => `<li>${escapeHtml(l)}</li>`).join('')}</ul>`).join('');
      return {
        subject: str(data, 'subject'),
        html: wrap(
          `<p><strong>${escapeHtml(str(data, 'heading'))}</strong></p><p>${escapeHtml(str(data, 'intro'))}</p>${body}` +
            `<p style="margin-top:20px">${link(str(data, 'myDayUrl'), str(data, 'openMyDay'))} &middot; ${link(str(data, 'summaryUrl'), str(data, 'openSummary'))}</p>` +
            `<p style="color:#64748b;font-size:13px">${escapeHtml(str(data, 'footer'))}</p>`,
          { automated: true }
        ),
        text: [str(data, 'heading'), str(data, 'intro'), ...parts.map((s) => `\n${s.title}\n${s.lines.map((l) => `- ${l}`).join('\n')}`), `\n${str(data, 'openMyDay')}: ${str(data, 'myDayUrl')}`, `${str(data, 'openSummary')}: ${str(data, 'summaryUrl')}`, `\n${str(data, 'footer')}`].join('\n'),
      };
    }
    // To a Family app parent (M2b-1, C305), queued by family.focus_sweep(): what happened to the Focus Lock on one of the
    // family's phones, and when, in the parent's language. No child's name, no app, no phone: the parent area says which.
    case 'focus_notice': {
      const kind = str(data, 'kind');
      if (kind !== 'stopped' && kind !== 'permissions' && kind !== 'clock') throw new PermanentJobError(`email data has an unknown kind ${kind}`);
      const at = new Date(str(data, 'at'));
      if (Number.isNaN(at.getTime())) throw new PermanentJobError('email data has no time');
      const lang: Lang = data.lang === 'hi' ? 'hi' : 'en';
      const time = new Intl.DateTimeFormat(lang === 'hi' ? 'hi-IN' : 'en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit' }).format(at);
      const lead = t(lang, `fam.email.focus.${kind}`, { time });
      const more = t(lang, 'fam.email.focus.more');
      return { subject: t(lang, 'fam.email.focus.subject'), html: wrap(`<p><strong>${escapeHtml(lead)}</strong></p><p>${escapeHtml(more)}</p>`), text: `${lead}\n${more}` };
    }
    default:
      throw new PermanentJobError(`unknown email template ${template}`);
  }
}

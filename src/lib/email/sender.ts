import { escapeHtml, renderOtpEmail } from '@/lib/email/templates';
import { t, type Lang } from '@/lib/i18n';
import { PermanentJobError } from '@/lib/jobs/types';
import { contactEmail, productName } from '@/lib/site-config';

// Transactional email from the app itself (C97): verification codes for
// school applications, and notices to the founder. Supabase Auth keeps
// sending its own emails (invites, sign-in codes, password resets) through
// its SMTP settings. Behind an interface so the provider can change; today
// it is Resend's HTTP API, the same provider Supabase's SMTP already uses
// (build plan B7), called with fetch, so no new package.

export type EmailMessage = {
  to: string[];
  subject: string;
  html: string;
  text: string;
  // The job's idempotency key: Resend returns the first result for a
  // repeated key (24 hours), so a retried job never sends twice.
  idempotencyKey: string;
  // C421: a message sent as a person (the founder's replies to leads) names its own sender; every other message
  // goes out as the app (EMAIL_FROM / NOREPLY_FROM_EMAIL).
  from?: string;
  replyTo?: string | string[];
};

export interface EmailSender {
  send(message: EmailMessage): Promise<{ providerId: string }>;
}

export class EmailNotConfiguredError extends Error {
  constructor() {
    super('email is not configured: RESEND_API_KEY and EMAIL_FROM are required');
    this.name = 'EmailNotConfiguredError';
  }
}

export class ResendEmailSender implements EmailSender {
  constructor(
    private readonly apiKey: string,
    private readonly from: string,
    private readonly fetchImpl: typeof fetch = fetch
  ) {}

  async send(message: EmailMessage): Promise<{ providerId: string }> {
    const res = await this.fetchImpl('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        'Content-Type': 'application/json',
        'Idempotency-Key': message.idempotencyKey.slice(0, 256),
      },
      body: JSON.stringify({
        from: message.from ?? this.from,
        to: message.to,
        ...(message.replyTo ? { reply_to: message.replyTo } : {}),
        subject: message.subject,
        html: message.html,
        text: message.text,
      }),
    });
    const body = (await res.json().catch(() => ({}))) as { id?: string; message?: string; name?: string };
    if (res.ok && body.id) return { providerId: body.id };
    const reason = `email service answered ${res.status}${body.name ? ` ${body.name}` : ''}`;
    // 4xx other than 408/409/429 means the request itself is wrong (bad
    // address, unverified sender): retrying cannot help.
    if (res.status >= 400 && res.status < 500 && ![408, 409, 429].includes(res.status)) throw new PermanentJobError(reason, /suppress|unsubscrib/i.test(`${body.name ?? ''} ${body.message ?? ''}`) ? 'unsubscribed' : 'bad_address');
    throw new Error(reason);
  }
}

// null when not configured; a job that needs email then fails and retries,
// and sends once the settings exist.
// C421: the address the founder's replies to leads are sent from ("Noor <noor@netcyberai.com>"), one setting
// (LEADS_FROM_EMAIL); unset, they go out as the app, like every other message.
export function leadsFromAddress(env: NodeJS.ProcessEnv = process.env): string | undefined {
  const from = env.LEADS_FROM_EMAIL?.trim();
  return from ? from : undefined;
}

export function noReplyFromAddress(env: NodeJS.ProcessEnv = process.env): string | undefined {
  const noReply = env.NOREPLY_FROM_EMAIL?.trim();
  if (noReply) return noReply;
  const emailFrom = env.EMAIL_FROM?.trim();
  return emailFrom || undefined;
}

export function contactFromAddress(env: NodeJS.ProcessEnv = process.env): string | undefined {
  const emailFrom = env.EMAIL_FROM?.trim();
  return emailFrom || undefined;
}

export type FamilyOtpKind = 'signIn' | 'pinReset';

export async function sendFamilyOtp(
  sender: EmailSender,
  input: { to: string; code: string; kind: FamilyOtpKind; lang: Lang; idempotencyKey: string }
): Promise<{ providerId: string }> {
  const rendered = renderOtpEmail({
    code: input.code,
    subject: t(input.lang, `fam.email.${input.kind}.subject`),
    introHtml: escapeHtml(t(input.lang, `fam.email.${input.kind}.intro`, { product: productName })),
    expiryMinutes: 10,
    ignoreHtml: escapeHtml(t(input.lang, `fam.email.${input.kind}.ignore`)),
    text: t(input.lang, `fam.email.${input.kind}.text`, { code: input.code }),
    lang: input.lang,
  });
  return sender.send({
    to: [input.to],
    from: noReplyFromAddress(),
    replyTo: contactEmail,
    ...rendered,
    idempotencyKey: input.idempotencyKey,
  });
}

export function emailSenderFromEnv(): EmailSender | null {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  return apiKey && from ? new ResendEmailSender(apiKey, from) : null;
}

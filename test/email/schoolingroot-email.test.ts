import { describe, expect, it } from 'vitest';
import {
  contactFromAddress,
  noReplyFromAddress,
  ResendEmailSender,
  type EmailMessage,
} from '@/lib/email/sender';
import { renderEmail, renderOtpEmail } from '@/lib/email/templates';
import { emailSendHandler } from '@/lib/jobs/email-handler';
import { requestCode } from '@/lib/family/sign-in';
import {
  adminEmail,
  companyAddress,
  companyContactEmail,
  contactEmail,
  noReplyEmail,
  productName,
  siteUrl,
} from '@/lib/site-config';

describe('SchoolingRoot email addresses and routing', () => {
  it('separates SchoolingRoot public/system emails from NetCyberAI corporate contact', () => {
    expect(contactEmail).toBe('contact@schoolingroot.com');
    expect(adminEmail).toBe('admin@schoolingroot.com');
    expect(noReplyEmail).toBe('noreply@schoolingroot.com');
    expect(companyContactEmail).toBe('admin@netcyberai.com');
  });

  it('builds no-reply and contact sender headers from env with SchoolingRoot defaults', () => {
    expect(noReplyFromAddress({} as NodeJS.ProcessEnv)).toBe('SchoolingRoot <noreply@schoolingroot.com>');
    expect(noReplyFromAddress({ NOREPLY_FROM_EMAIL: 'SchoolingRoot Security <noreply@schoolingroot.com>' } as unknown as NodeJS.ProcessEnv)).toBe(
      'SchoolingRoot Security <noreply@schoolingroot.com>'
    );
    expect(contactFromAddress({} as NodeJS.ProcessEnv)).toBe('SchoolingRoot <contact@schoolingroot.com>');
    expect(contactFromAddress({ EMAIL_FROM: 'SchoolingRoot <hello@schoolingroot.com>' } as unknown as NodeJS.ProcessEnv)).toBe(
      'SchoolingRoot <hello@schoolingroot.com>'
    );
  });

  it('forwards from override and reply_to to Resend HTTP API', async () => {
    const calls: { url: string; init: RequestInit }[] = [];
    const fetchStub = (async (url: string | URL | Request, init?: RequestInit) => {
      calls.push({ url: String(url), init: init ?? {} });
      return new Response(JSON.stringify({ id: 're_test_123' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }) as typeof fetch;

    const sender = new ResendEmailSender('re_key', 'SchoolingRoot <contact@schoolingroot.com>', fetchStub);
    const out = await sender.send({
      to: ['parent@example.org'],
      from: 'SchoolingRoot <noreply@schoolingroot.com>',
      replyTo: 'contact@schoolingroot.com',
      subject: 'Your verification code',
      html: '<p>Code</p>',
      text: 'Code',
      idempotencyKey: 'otp-1',
    });

    expect(out).toEqual({ providerId: 're_test_123' });
    expect(calls[0].url).toBe('https://api.resend.com/emails');
    const body = JSON.parse(String(calls[0].init.body));
    expect(body.from).toBe('SchoolingRoot <noreply@schoolingroot.com>');
    expect(body.reply_to).toBe('contact@schoolingroot.com');
  });

  it('renders OTP emails with branded layout, verification card, expiry, security warning, and automated footer', () => {
    const rendered = renderOtpEmail({
      code: '482913',
      subject: '482913 is your verification code',
      introHtml: 'Use this code for <strong>Sunrise &lt;Public&gt;</strong>:',
      expiryMinutes: 15,
      ignoreHtml: 'If you did not ask for this, ignore it.',
      text: 'Code: 482913',
      lang: 'en',
    });

    expect(rendered.html).toContain(productName);
    expect(rendered.html).toContain(companyAddress);
    expect(rendered.html).toContain(siteUrl);
    expect(rendered.html).toContain('Verification Code');
    expect(rendered.html).toContain('482913');
    expect(rendered.html).toContain('Valid for 15 minutes');
    expect(rendered.html).toContain(noReplyEmail);
    expect(rendered.html).toContain(contactEmail);
    expect(rendered.text).toContain('482913');
    expect(rendered.text).toContain(noReplyEmail);
    expect(rendered.text).toContain(contactEmail);

    const hiRendered = renderOtpEmail({
      code: '112233',
      subject: 'सत्यापन कोड',
      introHtml: 'साइन इन कोड:',
      expiryMinutes: 10,
      ignoreHtml: 'अनदेखा करें।',
      text: 'कोड: 112233',
      lang: 'hi',
    });
    expect(hiRendered.html).toContain('सत्यापन कोड');
    expect(hiRendered.html).toContain('10 मिनट');
    expect(hiRendered.text).toContain(noReplyEmail);

    const appCode = renderEmail('application_code', { schoolName: 'Sunrise <School>' }, { code: '778899' });
    expect(appCode.subject).toContain('778899');
    expect(appCode.html).toContain('Sunrise &lt;School&gt;');
    expect(appCode.html).toContain('778899');
    expect(appCode.html).toContain(noReplyEmail);
  });

  it('routes OTP and automated notification jobs via noreply@ while keeping lead inquiries on contact@', async () => {
    const sent: EmailMessage[] = [];
    const sender = {
      send: async (msg: EmailMessage) => {
        sent.push(msg);
        return { providerId: 'ok' };
      },
    };
    const platform = (async (fn: (db: { query: () => Promise<{ rows: never[] }> }) => Promise<unknown>) =>
      fn({ query: async () => ({ rows: [] }) })) as never;
    const handler = emailSendHandler({ sender: () => sender, platform });

    const jobBase = {
      type: 'email.send',
      attempts: 0,
      maxAttempts: 3,
      schoolId: null,
    };

    await handler({
      ...jobBase,
      jobId: 'j1',
      idempotencyKey: 'otp-job',
      payload: {
        to: ['principal@school.example'],
        template: 'application_code',
        data: { schoolName: 'Demo School' },
        secret: { code: '654321' },
      },
    });

    await handler({
      ...jobBase,
      jobId: 'j2',
      idempotencyKey: 'lead-job',
      payload: {
        to: ['founder@schoolingroot.com'],
        template: 'lead_received',
        data: { schoolName: 'Demo School', contactName: 'Asha' },
      },
    });

    expect(sent[0].from).toBe(noReplyFromAddress());
    expect(sent[0].replyTo).toBe(contactEmail);
    expect(sent[1].from).toBe(contactFromAddress());
    expect(sent[1].replyTo).toBe(contactEmail);
  });

  it('sends Family sign-in and PIN reset OTPs from noreply@ with Reply-To contact@', async () => {
    const savedSecret = process.env.APP_SESSION_SECRET;
    process.env.APP_SESSION_SECRET ??= 'test-only-secret-for-email-otp-0123456789';
    try {
      const sent: EmailMessage[] = [];
      const sender = {
        send: async (msg: EmailMessage) => {
          sent.push(msg);
          return { providerId: 'ok' };
        },
      };
      const run = (async (fn: (db: { query: () => Promise<{ rows: { r: string }[] }> }) => Promise<unknown>) =>
        fn({ query: async () => ({ rows: [{ r: 'ok' }] }) })) as never;

      const res = await requestCode(
        { email: 'parent@example.org', purpose: 'sign_in', ip: null, lang: 'en' },
        { sender, run, code: () => '908070' }
      );
      expect(res).toEqual({ status: 'sent' });
      expect(sent).toHaveLength(1);
      expect(sent[0].from).toBe(noReplyFromAddress());
      expect(sent[0].replyTo).toBe(contactEmail);
      expect(sent[0].html).toContain('908070');
      expect(sent[0].html).toContain('Valid for 10 minutes');
      expect(sent[0].html).toContain(noReplyEmail);
      expect(sent[0].text).toContain('908070');
    } finally {
      process.env.APP_SESSION_SECRET = savedSecret;
    }
  });
});

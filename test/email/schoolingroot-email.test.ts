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
    expect(companyContactEmail).toBe('contact@netcyberai.com');
  });

  it('keeps sender headers inert unless NOREPLY_FROM_EMAIL or EMAIL_FROM is set (R1)', () => {
    expect(noReplyFromAddress({} as NodeJS.ProcessEnv)).toBeUndefined();
    expect(contactFromAddress({} as NodeJS.ProcessEnv)).toBeUndefined();

    const withEmailFrom = {
      EMAIL_FROM: 'NetCyberAI <no-reply@netcyberai.com>',
    } as unknown as NodeJS.ProcessEnv;
    expect(noReplyFromAddress(withEmailFrom)).toBe('NetCyberAI <no-reply@netcyberai.com>');
    expect(contactFromAddress(withEmailFrom)).toBe('NetCyberAI <no-reply@netcyberai.com>');

    const withNoReply = {
      EMAIL_FROM: 'NetCyberAI <no-reply@netcyberai.com>',
      NOREPLY_FROM_EMAIL: 'SchoolingRoot <noreply@schoolingroot.com>',
    } as unknown as NodeJS.ProcessEnv;
    expect(noReplyFromAddress(withNoReply)).toBe('SchoolingRoot <noreply@schoolingroot.com>');
    expect(contactFromAddress(withNoReply)).toBe('NetCyberAI <no-reply@netcyberai.com>');
  });

  it('uses the env sender when neither variable is set and forwards reply_to (R1)', async () => {
    const calls: { url: string; init: RequestInit }[] = [];
    const fetchStub = (async (url: string | URL | Request, init?: RequestInit) => {
      calls.push({ url: String(url), init: init ?? {} });
      return new Response(JSON.stringify({ id: 're_test_123' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }) as typeof fetch;

    const sender = new ResendEmailSender('re_key', 'NetCyberAI <no-reply@netcyberai.com>', fetchStub);
    const out = await sender.send({
      to: ['parent@example.org'],
      from: noReplyFromAddress({} as NodeJS.ProcessEnv),
      replyTo: contactEmail,
      subject: 'Your verification code',
      html: '<p>Code</p>',
      text: 'Code',
      idempotencyKey: 'otp-1',
    });

    expect(out).toEqual({ providerId: 're_test_123' });
    expect(calls[0].url).toBe('https://api.resend.com/emails');
    const body = JSON.parse(String(calls[0].init.body));
    expect(body.from).toBe('NetCyberAI <no-reply@netcyberai.com>');
    expect(body.reply_to).toBe(contactEmail);

    await sender.send({
      to: ['parent@example.org'],
      from: noReplyFromAddress({
        NOREPLY_FROM_EMAIL: 'SchoolingRoot <noreply@schoolingroot.com>',
      } as unknown as NodeJS.ProcessEnv),
      replyTo: contactEmail,
      subject: 'Your verification code',
      html: '<p>Code</p>',
      text: 'Code',
      idempotencyKey: 'otp-2',
    });
    const body2 = JSON.parse(String(calls[1].init.body));
    expect(body2.from).toBe('SchoolingRoot <noreply@schoolingroot.com>');
    expect(body2.reply_to).toBe(contactEmail);
  });

  it('renders OTP emails via i18n with branded layout, verification card, expiry, security warning, and Reply-To support (R2)', () => {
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
    expect(rendered.html).toContain(contactEmail);
    expect(rendered.text).toContain('482913');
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
    expect(hiRendered.text).toContain(contactEmail);

    const appCode = renderEmail('application_code', { schoolName: 'Sunrise <School>' }, { code: '778899' });
    expect(appCode.subject).toContain('778899');
    expect(appCode.html).toContain('Sunrise &lt;School&gt;');
    expect(appCode.html).toContain('778899');
    expect(appCode.html).toContain(contactEmail);
  });

  it('routes OTP and lead jobs inertly without NOREPLY_FROM_EMAIL and uses NOREPLY_FROM_EMAIL when set (R1)', async () => {
    const savedEmailFrom = process.env.EMAIL_FROM;
    const savedNoReply = process.env.NOREPLY_FROM_EMAIL;
    delete process.env.EMAIL_FROM;
    delete process.env.NOREPLY_FROM_EMAIL;

    try {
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
      expect(sent[0].from).toBeUndefined();
      expect(sent[0].replyTo).toBe(contactEmail);

      process.env.NOREPLY_FROM_EMAIL = 'SchoolingRoot <noreply@schoolingroot.com>';
      await handler({
        ...jobBase,
        jobId: 'j2',
        idempotencyKey: 'otp-job-2',
        payload: {
          to: ['principal@school.example'],
          template: 'application_code',
          data: { schoolName: 'Demo School' },
          secret: { code: '654322' },
        },
      });
      expect(sent[1].from).toBe('SchoolingRoot <noreply@schoolingroot.com>');
      expect(sent[1].replyTo).toBe(contactEmail);

      await handler({
        ...jobBase,
        jobId: 'j3',
        idempotencyKey: 'lead-job',
        payload: {
          to: ['founder@schoolingroot.com'],
          template: 'lead_received',
          data: { schoolName: 'Demo School', contactName: 'Asha' },
        },
      });
      expect(sent[2].from).toBeUndefined();
      expect(sent[2].replyTo).toBe(contactEmail);
    } finally {
      if (savedEmailFrom === undefined) delete process.env.EMAIL_FROM;
      else process.env.EMAIL_FROM = savedEmailFrom;
      if (savedNoReply === undefined) delete process.env.NOREPLY_FROM_EMAIL;
      else process.env.NOREPLY_FROM_EMAIL = savedNoReply;
    }
  });

  it('sends Family sign-in and PIN reset OTPs with i18n strings, Reply-To contact@, and inert default from (R1/R2)', async () => {
    const savedSecret = process.env.APP_SESSION_SECRET;
    const savedEmailFrom = process.env.EMAIL_FROM;
    const savedNoReply = process.env.NOREPLY_FROM_EMAIL;
    process.env.APP_SESSION_SECRET ??= 'test-only-secret-for-email-otp-0123456789';
    delete process.env.EMAIL_FROM;
    delete process.env.NOREPLY_FROM_EMAIL;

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

      const enRes = await requestCode(
        { email: 'parent@example.org', purpose: 'sign_in', ip: null, lang: 'en' },
        { sender, run, code: () => '908070' }
      );
      expect(enRes).toEqual({ status: 'sent' });
      expect(sent[0].from).toBeUndefined();
      expect(sent[0].replyTo).toBe(contactEmail);
      expect(sent[0].html).toContain('908070');
      expect(sent[0].html).toContain('Valid for 10 minutes');
      expect(sent[0].html).toContain('Verification Code');

      process.env.NOREPLY_FROM_EMAIL = 'SchoolingRoot <noreply@schoolingroot.com>';
      const hiRes = await requestCode(
        { email: 'parent@example.org', purpose: 'pin_reset', ip: null, lang: 'hi' },
        { sender, run, code: () => '123456' }
      );
      expect(hiRes).toEqual({ status: 'sent' });
      expect(sent[1].from).toBe('SchoolingRoot <noreply@schoolingroot.com>');
      expect(sent[1].replyTo).toBe(contactEmail);
      expect(sent[1].html).toContain('123456');
      expect(sent[1].html).toContain('सत्यापन कोड');
      expect(sent[1].html).toContain('10 मिनट');
      expect(sent[1].html).toContain('नया पैरेंट PIN बनाने के लिए');
    } finally {
      if (savedSecret === undefined) delete process.env.APP_SESSION_SECRET;
      else process.env.APP_SESSION_SECRET = savedSecret;
      if (savedEmailFrom === undefined) delete process.env.EMAIL_FROM;
      else process.env.EMAIL_FROM = savedEmailFrom;
      if (savedNoReply === undefined) delete process.env.NOREPLY_FROM_EMAIL;
      else process.env.NOREPLY_FROM_EMAIL = savedNoReply;
    }
  });
});

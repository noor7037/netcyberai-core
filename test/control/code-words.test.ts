import { describe, expect, it } from 'vitest';
import { codeWords, shortId } from '@/components/control/code-words';

describe('codeWords', () => {
  it('reads a dotted action code as words', () => {
    expect(codeWords('billing.plan_changed')).toBe('Billing plan changed');
  });
  it('reads a template name as words', () => {
    expect(codeWords('attendance_absence_notification')).toBe('Attendance absence notification');
  });
  it('splits a camel-case code', () => {
    expect(codeWords('ImpersonationStarted')).toBe('Impersonation started');
  });
});

describe('shortId', () => {
  it('shortens a uuid and leaves other ids alone', () => {
    expect(shortId('00000000-0000-4000-8000-00000000a001')).toBe('00000000…');
    expect(shortId('growth')).toBe('growth');
  });
});

describe('serviceName', () => {
  it('names a known service and leaves an unknown id as it is', async () => {
    const { serviceName } = await import('@/components/control/code-words');
    expect(serviceName('openai')).toBe('OpenAI');
    expect(serviceName('stand-in')).toBe('stand-in');
  });
});

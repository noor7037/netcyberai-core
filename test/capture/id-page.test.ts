import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { SessionClaims } from '@/lib/auth/types';

// C565: the address printed on a student ID card (/id/<token>) must never tell a stranger anything, for a real token,
// an unknown one, or another school's; and staff reach the student only through the scan rules.

const state: { claims: SessionClaims | null; redirected: string | null; dbTouched: boolean; outcome: unknown; calls: unknown[][] } = {
  claims: null,
  redirected: null,
  dbTouched: false,
  outcome: null,
  calls: [],
};

class Redirect extends Error {}
vi.mock('next/navigation', () => ({
  redirect: (to: string) => {
    state.redirected = to;
    throw new Redirect(to);
  },
  notFound: () => {
    throw new Error('not found');
  },
}));
vi.mock('next/headers', () => ({ headers: () => new Map([['user-agent', 'test-agent']]), cookies: () => ({ get: () => undefined }) }));
vi.mock('@/lib/auth/server-session', () => ({ getServerSession: async () => state.claims }));
vi.mock('@/lib/auth/db', () => {
  const touch = () => {
    state.dbTouched = true;
    throw new Error('the public card page must not read the database');
  };
  return { withTenantContext: touch, withSuperAdminBypass: touch, withPlatformService: touch };
});
vi.mock('@/lib/capture/scan', () => ({
  resolveQrScan: async (...args: unknown[]) => {
    state.calls.push(args);
    return state.outcome;
  },
}));
vi.mock('@/lib/frameworks/page-access', () => ({ moduleOffReason: async () => null }));
vi.mock('@/lib/i18n/server', () => ({ getLang: () => ({ lang: 'en', known: true }) }));
vi.mock('@/components/app-ui/ModulePage', () => ({
  ModulePage: ({ children }: { children: unknown }) => children,
}));

const REAL = 'Ab3_-xYz0123456789AbCd';
const OTHER = 'Zz9_-qWe0123456789XyZw';
const staff = (role: string, schoolId = 'school-a'): SessionClaims => ({ sub: 'user-1', role, schoolId }) as unknown as SessionClaims;

async function publicPage(token: string): Promise<string> {
  const { default: Page } = await import('@/app/id/[token]/page');
  return renderToStaticMarkup(await Page({ params: { token } }));
}

beforeEach(() => {
  state.claims = null;
  state.redirected = null;
  state.dbTouched = false;
  state.outcome = null;
  state.calls = [];
});

describe('/id/<token>, opened by anyone (C565)', () => {
  it('says the same fixed sentence for a real token, an unknown one and another school’s, without reading the database', async () => {
    const a = await publicPage(REAL);
    const b = await publicPage(OTHER);
    expect(a).toContain('This is a valid SchoolingRoot student card. Staff of the school can sign in to see the student.');
    expect(a.replaceAll(REAL, 'T')).toBe(b.replaceAll(OTHER, 'T'));
    expect(state.dbTouched).toBe(false);
    expect(state.calls).toHaveLength(0);
    expect(state.redirected).toBeNull();
  });

  it('a value that is not a token gets the sentence and no link', async () => {
    const html = await publicPage('not-a-token');
    expect(html).toContain('This is a valid SchoolingRoot student card.');
    expect(html).not.toContain('/app/students/card/');
  });

  it('a parent signed in to the family app is not sent on', async () => {
    state.claims = staff('parent');
    const html = await publicPage(REAL);
    expect(state.redirected).toBeNull();
    expect(html).toContain('This is a valid SchoolingRoot student card.');
  });

  it('signed-in school staff are sent to the app’s card check, which applies the scan rules', async () => {
    state.claims = staff('teacher');
    await expect(publicPage(` ${REAL}`)).rejects.toBeInstanceOf(Redirect);
    expect(state.redirected).toBe(`/app/students/card/${REAL}`);
  });
});

describe('/app/students/card/<token>, staff only (C565)', () => {
  async function lookup(token: string): Promise<string> {
    const { default: Page } = await import('@/app/(school)/app/students/card/[token]/page');
    return renderToStaticMarkup(await Page({ params: { token } }));
  }

  it('opens the student when the scan rules resolve the card, and logs it as a scan', async () => {
    state.claims = staff('principal');
    state.outcome = { result: 'resolved', student: { studentId: 'stu-1', name: 'Asha Verma' } };
    await expect(lookup(REAL)).rejects.toBeInstanceOf(Redirect);
    expect(state.redirected).toBe('/app/students/stu-1');
    const [claims, payload, purpose, hint] = state.calls[0] as [SessionClaims, string, string, string];
    expect(claims.schoolId).toBe('school-a');
    expect(payload).toBe(REAL);
    expect(purpose).toBe('lookup');
    expect(hint).toBe('link: test-agent');
  });

  it('another school’s card or an unknown one shows only why, never the student', async () => {
    state.claims = staff('principal', 'school-b');
    for (const [result, words] of [
      ['cross_tenant_denied', 'This card is from another school.'],
      ['unknown_token', 'This card is not recognised.'],
      ['unauthorized', 'You don&#x27;t have access to this student.'],
      ['revoked_token', 'This card has been cancelled.'],
    ] as const) {
      state.outcome = { result };
      const html = await lookup(OTHER);
      expect(html).toContain(words);
      expect(html).not.toContain('stu-1');
      expect(state.redirected).toBeNull();
    }
  });
});

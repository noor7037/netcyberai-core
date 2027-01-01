import { readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';
import { NextRequest } from 'next/server';
import { NO_REASON, optionalReason } from '@/lib/audit/optional-reason';
import { FAMILY_PARENT_TTL_SECONDS, signFamilySession, signParentMode } from '@/lib/family/session';
import { requireParent, requireParentPhone } from '@/lib/family/request';

// C685, fewer locks: what a parent reads and does from the school every day opens without the parent PIN, on the
// parent's own phone only; what cannot be taken back, or is private from the child, still asks for it.

const ROOT = path.resolve(__dirname, '../../src/app/api/family/school');
const OPEN = ['complaint', 'event', 'fees', 'fees/claim', 'leave', 'ptm', 'ptm/book', 'pulse', 'seen', 'tell'];
const PIN = ['certificates', 'certificates/file', 'certificates/link', 'certificates/request', 'children', 'connect', 'ptm/cancel', 'unlink'];
// The child's own pages: the child's own results, when the school lets children see them (marking.ts decides).
const CHILD = ['hpc', 'marking/pages/[pageId]', 'report-card'];

const routes = (dir = ROOT, at = ''): string[] =>
  readdirSync(dir).flatMap((name) => {
    const full = path.join(dir, name);
    if (statSync(full).isDirectory()) return routes(full, at ? `${at}/${name}` : name);
    return name === 'route.ts' ? [at] : [];
  });
const session = { accountId: '11111111-1111-4111-8111-111111111111', tokenVersion: 0, sessionId: 's1' };
const device = { deviceId: '22222222-2222-4222-8222-222222222222', childId: '33333333-3333-4333-8333-333333333333' };
const ask = (cookie: string) => new NextRequest('http://localhost/api/family/school/fees', { headers: { cookie } });

beforeAll(() => {
  process.env.APP_SESSION_SECRET = 'test-only-secret-for-fewer-locks-tests-0123456789abcd';
});

describe('the school’s part of the family app', () => {
  it('every route is on one of the three lists, and calls the guard of its list in every handler', () => {
    expect(routes().sort()).toEqual([...OPEN, ...PIN, ...CHILD].sort());
    for (const r of [...OPEN, ...PIN]) {
      const code = readFileSync(path.join(ROOT, r, 'route.ts'), 'utf8');
      const handlers = code.match(/export async function (GET|POST|PUT|PATCH|DELETE)/g) ?? [];
      const guards = code.match(OPEN.includes(r) ? /await requireParentPhone\(req\)/g : /await requireParent\(req\)/g) ?? [];
      expect([r, guards.length]).toEqual([r, handlers.length]);
      expect(handlers.length, r).toBeGreaterThan(0);
    }
  });

  it('the parent’s phone is enough for the open ones; a child’s own phone never is, whatever else it carries', async () => {
    const own = `ncf_session=${await signFamilySession(session)}`;
    expect((await requireParentPhone(ask(own))).error).toBeUndefined();
    expect((await requireParent(ask(own))).error?.status).toBe(403);
    expect((await requireParent(ask(`${own}; ncf_parent=${await signParentMode(session)}`))).error).toBeUndefined();
    const childs = `ncf_session=${await signFamilySession({ ...session, device })}; ncf_parent=${await signParentMode(session)}`;
    for (const guard of [requireParentPhone, requireParent]) {
      const refused = (await guard(ask(childs))).error;
      expect(refused?.status).toBe(403);
      expect(await refused?.json()).toEqual({ error: 'child_phone' });
    }
    expect((await requireParentPhone(ask(''))).error?.status).toBe(401);
  });

  it('the PIN is asked again after half an hour', () => {
    expect(FAMILY_PARENT_TTL_SECONDS).toBe(30 * 60);
  });
});

describe('staff sign-in', () => {
  it('the emailed code is remembered unless unticked; the authenticator only when ticked', () => {
    const page = readFileSync(path.resolve(__dirname, '../../src/app/login/page.tsx'), 'utf8');
    expect(page).toContain('const [rememberCode, setRememberCode] = useState(true);');
    expect(page).toContain('const [rememberAuth, setRememberAuth] = useState(false);');
    expect(page).toContain("post('/api/auth/mfa/verify', { code, rememberDevice: rememberAuth })");
    expect(page).toContain("post('/api/auth/email-step', { code: emailCode, rememberDevice: rememberCode })");
  });
});

describe('a reason in Control', () => {
  it('is kept when typed, says so when not, and is refused only when too long', () => {
    expect(optionalReason('  the school   asked ', 200)).toBe('the school asked');
    for (const none of [undefined, null, '', '   ', 7, 'ok']) expect(optionalReason(none, 200)).toBe(NO_REASON);
    expect(optionalReason('x'.repeat(200), 200)).toHaveLength(200);
    expect(optionalReason('x'.repeat(201), 200)).toBeNull();
  });
});

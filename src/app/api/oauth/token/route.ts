import { NextRequest, NextResponse } from 'next/server';
import { exchangeCode, publicOrigin, refreshTokens } from '@/lib/mcp/oauth';
import { exchangeFamilyCode, isFamilyCode, isFamilyRefresh, refreshFamilyTokens } from '@/lib/mcp/family-oauth';
import { ipBucket, LIMITS, overLimit } from '@/lib/mcp/rate';

// The staff MCP's token endpoint (docs/45 §2): a one-use code with its PKCE verifier, or a refresh token that is
// rotated at every use. Both check the grant live before anything is issued. A parent's code or token (the family MCP,
// docs/51) is answered from its own grants.
export const dynamic = 'force-dynamic';
const NO_STORE = { 'Cache-Control': 'no-store', Pragma: 'no-cache' };
const fail = (error: string, status = 400) => NextResponse.json({ error }, { status, headers: NO_STORE });

async function formOf(req: NextRequest): Promise<URLSearchParams> {
  const type = req.headers.get('content-type') ?? '';
  if (type.includes('application/json')) {
    const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
    return new URLSearchParams(Object.entries(body).filter(([, v]) => typeof v === 'string') as [string, string][]);
  }
  return new URLSearchParams(await req.text().catch(() => ''));
}

export async function POST(req: NextRequest) {
  if (await overLimit(ipBucket(req.headers, 'token'), 60, LIMITS.tokenPerIpMinute)) return fail('slow_down', 429);
  const f = await formOf(req);
  const origin = publicOrigin(req.headers, req.nextUrl.origin);
  const grantType = f.get('grant_type');
  const code = { code: f.get('code') ?? '', clientId: f.get('client_id') ?? '', redirectUri: f.get('redirect_uri') ?? '', verifier: f.get('code_verifier') ?? '', origin };
  const refresh = { refreshToken: f.get('refresh_token') ?? '', clientId: f.get('client_id') ?? '', origin };
  const out =
    grantType === 'authorization_code'
      ? (await isFamilyCode(code.code)) ? await exchangeFamilyCode(code) : await exchangeCode(code)
      : grantType === 'refresh_token'
        ? (await isFamilyRefresh(refresh.refreshToken)) ? await refreshFamilyTokens(refresh) : await refreshTokens(refresh)
        : null;
  if (!out) return fail('unsupported_grant_type');
  if (!out.ok) return fail(out.error, out.error === 'temporarily_unavailable' ? 503 : 400);
  return NextResponse.json(out.body, { headers: NO_STORE });
}

import { NextRequest, NextResponse } from 'next/server';
import { revokeByRefreshToken } from '@/lib/mcp/oauth';
import { revokeFamilyByRefreshToken } from '@/lib/mcp/family-oauth';
import { ipBucket, LIMITS, overLimit } from '@/lib/mcp/rate';

// Token revocation (RFC 7009) for the staff MCP: a refresh token ends its whole grant. The answer is the same whether
// or not the token was known, so it tells nobody anything.
export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  if (await overLimit(ipBucket(req.headers, 'token'), 60, LIMITS.tokenPerIpMinute)) return NextResponse.json({ error: 'slow_down' }, { status: 429 });
  const f = new URLSearchParams(await req.text().catch(() => ''));
  const token = f.get('token') ?? '';
  if (!(await revokeFamilyByRefreshToken(token))) await revokeByRefreshToken(token);
  return new NextResponse(null, { status: 200, headers: { 'Cache-Control': 'no-store' } });
}

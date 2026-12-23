import { NextRequest, NextResponse } from 'next/server';
import { registerClient } from '@/lib/mcp/oauth';
import { ipBucket, LIMITS, overLimit } from '@/lib/mcp/rate';

// Dynamic client registration (RFC 7591) for the staff MCP (docs/45 §2): public clients with PKCE S256, and in Slice 1
// only the listed assistant return addresses. Counted per address, with room for one assistant serving many schools.
export const dynamic = 'force-dynamic';
const NO_STORE = { 'Cache-Control': 'no-store' };

export async function POST(req: NextRequest) {
  if (await overLimit(ipBucket(req.headers, 'register'), 3600, LIMITS.registerPerIpHour)) {
    return NextResponse.json({ error: 'slow_down' }, { status: 429, headers: { ...NO_STORE, 'Retry-After': '3600' } });
  }
  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body || typeof body !== 'object' || Array.isArray(body)) return NextResponse.json({ error: 'invalid_client_metadata' }, { status: 400, headers: NO_STORE });
  const out = await registerClient(body);
  if (!out.ok) return NextResponse.json({ error: out.error, error_description: out.description }, { status: 400, headers: NO_STORE });
  return NextResponse.json(
    {
      client_id: out.client.clientId,
      client_name: out.client.clientName,
      redirect_uris: out.client.redirectUris,
      grant_types: ['authorization_code', 'refresh_token'],
      response_types: ['code'],
      token_endpoint_auth_method: 'none',
      client_id_issued_at: Math.floor(Date.now() / 1000),
    },
    { status: 201, headers: NO_STORE }
  );
}

import { NextResponse, type NextRequest } from 'next/server';
import { handleFamilyMcp } from '@/lib/mcp/family-server';
import { publicOrigin } from '@/lib/mcp/family-oauth';

// The parent MCP (docs/51, C635): read only, one child per grant, signed in through the app's own OAuth server with the
// Family app's sign-in and the parent PIN. POST only (stateless Streamable HTTP, plain JSON answers).
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 30;

export const POST = (req: NextRequest) => handleFamilyMcp(req);

// A parent who pastes the address into a web browser is sent to the parent area, where the connection is explained.
export function GET(req: NextRequest) {
  const accept = req.headers.get('accept') ?? '';
  if (accept.includes('text/html') && !accept.includes('text/event-stream')) {
    return NextResponse.redirect(new URL('/family/parent', publicOrigin(req.headers, req.nextUrl.origin)), 303);
  }
  return new NextResponse(null, { status: 405, headers: { allow: 'POST' } });
}

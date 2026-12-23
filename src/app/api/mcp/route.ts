import { NextResponse, type NextRequest } from 'next/server';
import { handleMcp } from '@/lib/mcp/server';
import { publicOrigin } from '@/lib/mcp/oauth';

// The staff MCP (docs/45, Slice 1): read only, signed in through the app's own OAuth server. POST only (stateless
// Streamable HTTP, plain JSON answers): there is no stream to open with GET and no session to end with DELETE.
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 30;

export const POST = (req: NextRequest) => handleMcp(req);

// A person who pastes the address into a web browser is sent to the guide on connecting an assistant, not an error.
// An assistant's GET (asking for an event stream) still gets 405: this server opens no stream.
export function GET(req: NextRequest) {
  const accept = req.headers.get('accept') ?? '';
  if (accept.includes('text/html') && !accept.includes('text/event-stream')) {
    return NextResponse.redirect(new URL('/app/help/connect-an-assistant', publicOrigin(req.headers, req.nextUrl.origin)), 303);
  }
  return new NextResponse(null, { status: 405, headers: { allow: 'POST' } });
}

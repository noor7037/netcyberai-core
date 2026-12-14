import type { NextRequest } from 'next/server';
import { handleMcp } from '@/lib/mcp/server';

// The staff MCP (docs/45, Slice 1): read only, signed in through the app's own OAuth server. POST only (stateless
// Streamable HTTP, plain JSON answers): there is no stream to open with GET and no session to end with DELETE.
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 30;

export const POST = (req: NextRequest) => handleMcp(req);

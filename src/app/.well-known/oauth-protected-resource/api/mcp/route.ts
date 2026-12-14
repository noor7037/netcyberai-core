import type { NextRequest } from 'next/server';
import { publicOrigin } from '@/lib/mcp/oauth';
import { protectedResource } from '@/lib/mcp/metadata';

// The same document at the address RFC 9728 derives from the MCP's own path (/api/mcp).
export const dynamic = 'force-dynamic';
export const GET = (req: NextRequest) => protectedResource(publicOrigin(req.headers, req.nextUrl.origin));

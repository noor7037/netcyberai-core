import type { NextRequest } from 'next/server';
import { publicOrigin } from '@/lib/mcp/oauth';
import { protectedResource } from '@/lib/mcp/metadata';

// Where the staff MCP's sign-in is (RFC 9728, docs/45 §2).
export const dynamic = 'force-dynamic';
export const GET = (req: NextRequest) => protectedResource(publicOrigin(req.headers, req.nextUrl.origin));

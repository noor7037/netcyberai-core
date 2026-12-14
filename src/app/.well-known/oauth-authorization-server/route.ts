import type { NextRequest } from 'next/server';
import { publicOrigin } from '@/lib/mcp/oauth';
import { authorizationServer } from '@/lib/mcp/metadata';

// What the staff MCP's sign-in server accepts (RFC 8414, docs/45 §2).
export const dynamic = 'force-dynamic';
export const GET = (req: NextRequest) => authorizationServer(publicOrigin(req.headers, req.nextUrl.origin));

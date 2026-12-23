import type { NextRequest } from 'next/server';
import { publicOrigin } from '@/lib/mcp/oauth';
import { familyProtectedResource } from '@/lib/mcp/metadata';

// The parent MCP's resource document (RFC 9728), at the address derived from its own path (/api/family/mcp).
export const dynamic = 'force-dynamic';
export const GET = (req: NextRequest) => familyProtectedResource(publicOrigin(req.headers, req.nextUrl.origin));

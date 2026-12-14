import { NextResponse } from 'next/server';
import { CODE_TTL_SECONDS, resourceUrl, SCOPES } from './oauth';

// The discovery documents an assistant reads before it signs in (RFC 9728, RFC 8414): where the MCP is, which server
// signs people in, and what that server accepts. Public, no school data.
const json = (body: unknown) => NextResponse.json(body, { headers: { 'Cache-Control': 'public, max-age=300', 'Access-Control-Allow-Origin': '*' } });

export function protectedResource(origin: string) {
  return json({
    resource: resourceUrl(origin),
    authorization_servers: [origin],
    scopes_supported: [...SCOPES],
    bearer_methods_supported: ['header'],
    resource_name: 'School app (read, and drafts a person approves)',
  });
}

export function authorizationServer(origin: string) {
  return json({
    issuer: origin,
    authorization_endpoint: `${origin}/oauth/authorize`,
    token_endpoint: `${origin}/api/oauth/token`,
    registration_endpoint: `${origin}/api/oauth/register`,
    revocation_endpoint: `${origin}/api/oauth/revoke`,
    response_types_supported: ['code'],
    grant_types_supported: ['authorization_code', 'refresh_token'],
    code_challenge_methods_supported: ['S256'],
    token_endpoint_auth_methods_supported: ['none'],
    revocation_endpoint_auth_methods_supported: ['none'],
    scopes_supported: [...SCOPES],
    authorization_response_iss_parameter_supported: true,
    authorization_code_ttl_seconds: CODE_TTL_SECONDS,
  });
}

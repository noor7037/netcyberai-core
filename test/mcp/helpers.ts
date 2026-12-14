// Shared set-up for the staff MCP tests (docs/45). A made-up pair of schools on the harness database, real routes,
// the real pool. Every name is made up.
export const u = (n: number) => `5c100000-0000-4000-8000-${String(n).padStart(12, '0')}`;
export const [A, B] = [u(1), u(2)];
export const [PRINCIPAL, OFFICE, TEACHER, B_PRINCIPAL] = [u(11), u(12), u(13), u(14)];
export const [M_PRINCIPAL, M_OFFICE, M_TEACHER, M_B_PRINCIPAL] = [u(21), u(22), u(23), u(24)];
export const CLASS_A = u(31);
export const CLASS_B = u(32);
export const ORIGIN = 'https://www.netcyberai.test';
export const RESOURCE = `${ORIGIN}/api/mcp`;
export const CALLBACK = 'https://claude.ai/api/mcp/auth_callback';
export const CLIENT = 'mcp_' + 'C'.repeat(32);

export function setEnv(url: string) {
  process.env.DATABASE_URL = url;
  process.env.DB_POOL_MAX = '1'; // the harness serves every connection from one database session
  process.env.APP_SESSION_SECRET = 'test-only-secret-for-slice1-staff-mcp-sessions-0123456789';
  process.env.MCP_JWT_SECRET = 'test-only-secret-for-slice1-staff-mcp-assistants-9876543210';
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function seed(db: any) {
  await db.pg.exec(`
    insert into schools (school_id, name, jurisdiction, board, is_test_fixture) values ('${A}', 'ZZ School A', 'IN-HR', 'CBSE', true), ('${B}', 'ZZ School B', 'IN-DL', 'CBSE', true);
    insert into users (user_id, school_id, email, role, display_name, is_active) values
      ('${PRINCIPAL}', '${A}', 'p@s1.invalid', 'principal', 'Priya Principal', true),
      ('${OFFICE}', '${A}', 'o@s1.invalid', 'school_admin', 'Omar Office', true),
      ('${TEACHER}', '${A}', 't@s1.invalid', 'teacher', 'Tara Teacher', true),
      ('${B_PRINCIPAL}', '${B}', 'pb@s1.invalid', 'principal', 'Bela Principal', true);
    insert into memberships (membership_id, user_id, school_id, role, is_active) values
      ('${M_PRINCIPAL}', '${PRINCIPAL}', '${A}', 'principal', true),
      ('${M_OFFICE}', '${OFFICE}', '${A}', 'school_admin', true),
      ('${M_TEACHER}', '${TEACHER}', '${A}', 'teacher', true),
      ('${M_B_PRINCIPAL}', '${B_PRINCIPAL}', '${B}', 'principal', true);
    insert into school_module_entitlements (school_id, module_id, enabled, source)
      select s, m, true, 'plan' from unnest(array['${A}', '${B}']::uuid[]) s, unnest(array['setup', 'students']) m
      on conflict (school_id, module_id) do update set enabled = true;
    insert into classes (class_id, school_id, name, grade, section) values ('${CLASS_A}', '${A}', '6-A', '6', 'A'), ('${CLASS_B}', '${B}', '6-A', '6', 'A');
    insert into students (school_id, admission_no, name, class_id, status) values ('${B}', 'B-001', 'Zara Elsewhere', '${CLASS_B}', 'active');
    update control.settings set value = '"on"'::jsonb where key = 'mcp.enabled';
    insert into mcp_clients (client_id, client_name, redirect_uris, first_used_at) values ('${CLIENT}', 'Claude', array['${CALLBACK}'], now());
  `);
  // Sixty made-up students in 6-A, so a list is longer than an assistant is sent.
  await db.pg.exec(`insert into students (school_id, admission_no, name, class_id, status)
    select '${A}', 'A-' || lpad(g::text, 3, '0'), 'Child ' || lpad(g::text, 3, '0') || ' Kumar', '${CLASS_A}', 'active' from generate_series(1, 60) g;`);
}

// A grant straight into the table (the consent flow has its own tests), and an access token for it.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function grant(db: any, user = PRINCIPAL, membership = M_PRINCIPAL, school = A, role = 'principal', scope: 'read' | 'read draft' = 'read'): Promise<string> {
  const { rows } = await db.pg.query(
    `insert into mcp_grants (user_id, membership_id, school_id, role, client_id, client_name, scope, expires_at)
     values ($1, $2, $3, $4, '${CLIENT}', 'Claude', $5, now() + interval '90 days') returning grant_id`,
    [user, membership, school, role, scope]
  );
  return rows[0].grant_id as string;
}

export async function accessFor(grantId: string, user = PRINCIPAL, tokenVersion = 0, audience = RESOURCE): Promise<string> {
  const { signMcpAccessToken } = await import('@/lib/auth/jwt');
  return signMcpAccessToken({ grantId, userId: user, tokenVersion, audience });
}

export async function staffToken(user = PRINCIPAL, role = 'principal', school = A, membership = M_PRINCIPAL, aal: 'aal1' | 'aal2' = 'aal2', mcpGrant?: string, scope: 'read' | 'read draft' = 'read'): Promise<string> {
  const { signAccessToken } = await import('@/lib/auth/jwt');
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return signAccessToken({ sub: user, role: role as any, schoolId: school, membershipId: membership, tokenVersion: 0, aal, sessionId: u(99), mcp: mcpGrant ? { grantId: mcpGrant, scope } : null });
}

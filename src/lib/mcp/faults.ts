import { catalogEntry } from '@/lib/agent/call';
import { withTenantContext } from '@/lib/auth/db';
import type { SessionClaims } from '@/lib/auth/types';
import { isModuleId } from '@/lib/contracts/modules';
import { kickJobs } from '@/lib/jobs/handlers';
import { jobQueue } from '@/lib/jobs/pg-queue';
import { createTicket } from '@/lib/support/tickets';
import { overLimit } from './rate';

// C623: a fault in the School app itself, met by a connected assistant, raises a support ticket at once, as the in-app
// assistant already does (loop.ts). A fault is a route answering 500 or more, or a tool that throws; a refusal (403),
// a bad request (400) or a missing record (404) is the assistant's to fix and raises nothing.
//
// What the ticket holds: the tool, and the route ids with their status codes. Never the person's
// question (an assistant never sends it) or a route's error text (it may carry a record's words).
// At most 3 a connection a day, and createTicket's own limit per person an hour, so a broken route cannot flood the team.

export type Fault = { route: string; status: number };
export type RaisedTicket = { ticket: string; follow_up_url: string; say: string };
export const FAULT_TICKETS_PER_GRANT_DAY = 3;
export const isFault = (status: number): boolean => status >= 500;

export async function raiseFaultTicket(
  ctx: { claims: SessionClaims; grantId: string; origin: string },
  tool: string,
  faults: Fault[]
): Promise<RaisedTicket | null> {
  try {
    if (await overLimit(`grant:${ctx.grantId}:fault-tickets`, 86_400, FAULT_TICKETS_PER_GRANT_DAY)) return null;
    const first = faults[0];
    const entry = first ? catalogEntry(first.route) : undefined;
    const body = [
      'A connected assistant met a fault in the School app and raised this ticket by itself.',
      `Tool: ${tool}`,
      ...(faults.length ? faults.slice(0, 5).map((f) => `Action: ${f.route}; answer ${f.status}`) : ['The tool stopped before it could answer.']),
    ].join('\n');
    // As the person, outside the assistant's read-only transaction: the grant was checked live for this call already,
    // and the ticket's words are written here, not by the assistant.
    const person: SessionClaims = { ...ctx.claims, mcp: undefined };
    const r = await withTenantContext(person, (db) =>
      createTicket(
        db,
        { userId: person.sub, role: person.role as never, side: 'school', schoolId: person.schoolId as string },
        { category: 'not_working', moduleId: entry && isModuleId(entry.module) ? entry.module : null, subject: `Connected assistant could not complete: ${first?.route ?? tool}`.slice(0, 120), body },
        jobQueue
      )
    );
    if (!r.ok) return null;
    if (r.value.jobKey) await kickJobs([r.value.jobKey]);
    return {
      ticket: r.value.ref,
      follow_up_url: `${ctx.origin}/app/help/ticket/${r.value.ticketId}`,
      say: `Something in the School app itself did not work. Ticket ${r.value.ref} was raised with the SchoolingRoot team, who will look into it. Tell the person the ticket number and that they can follow it, and add a reply, from follow_up_url.`,
    };
  } catch {
    return null;
  }
}

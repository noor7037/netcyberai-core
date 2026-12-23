import { AssistantLogo } from '@/components/mcp/AssistantLogo';
import { ASSISTANTS } from '@/lib/mcp/assistant-names';
import { sameInkOnBothSides } from '@/lib/family/day-text';
import type { Words } from '@/lib/family/fill';
import { ConnectedGrants, CopyAddress, type FamilyGrantView } from './FamilyAssistantsParts';
import { Named } from './Named';

// The parent's assistants (docs/51 §8; C615, C633, C635): the address to paste, how to connect in plain steps, what the
// assistant can and cannot do, questions to try, the notice that the assistant's account may keep the conversation, and
// every connection with its child, last use, calls in 30 days and a one-tap disconnect. Behind the parent PIN. Drawn on
// the server; only copying the address and the connections run on the phone (FamilyAssistantsParts).
export type { FamilyGrantView };

// `student`: the child's own page (C641): the same address and steps, without the connections list, which the parent keeps.
export function FamilyAssistantsSection({ w, address, open, grants, names, lang, student = false }: { w: Words; address: string; open: boolean; grants: FamilyGrantView[]; names: Record<string, string>; lang: 'en' | 'hi'; student?: boolean }) {
  const day = (iso: string) => sameInkOnBothSides(new Date(iso).toLocaleDateString(lang === 'hi' ? 'hi-IN' : 'en-IN', { day: 'numeric', month: 'short', timeZone: 'Asia/Kolkata' }));
  const rows = grants.map((g) => ({ ...g, lastUsedDay: g.lastUsedAt ? day(g.lastUsedAt) : null, untilDay: day(g.expiresAt) }));
  return (
    <section data-family-assistants aria-label={w['fam.mcp.title']} className="fam-card flex flex-col gap-4 bg-white p-4">
      {/* The page's own header carries the title (parent/assistants). */}
      <p className="text-sm text-slate">{w['fam.mcp.lead']}</p>
      {!open ? (
        <p className="text-sm font-semibold text-ink">{w['fam.mcp.off']}</p>
      ) : (
        <>
          <div className="flex flex-col gap-2 rounded-xl bg-off-white p-3">
            <p className="text-sm font-bold text-ink">{w['fam.mcp.address']}</p>
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <code data-mcp-address data-host className="min-w-0 flex-1 break-all rounded-lg bg-white px-3 py-2 text-sm text-ink">
                {address}
              </code>
              <CopyAddress address={address} copy={w['fam.mcp.copy']} copied={w['fam.mcp.copied']} />
            </div>
          </div>
          <div className="flex flex-col gap-2">
            <p className="text-sm font-bold text-ink">{w['fam.mcp.how']}</p>
            <ol className="flex list-decimal flex-col gap-1 pl-5 text-sm text-ink">
              <li>{w['fam.mcp.step1']}</li>
              <li>{w['fam.mcp.step2']}</li>
              <li>{w['fam.mcp.step3']}</li>
            </ol>
            <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {ASSISTANTS.map((a) =>
                a.status === 'open' && a.href ? (
                  <li key={a.id}>
                    <a href={a.href} target="_blank" rel="noopener noreferrer" data-mcp-assistant={a.id} className="fam-press flex min-h-[56px] items-center gap-3 rounded-xl bg-white px-3 ring-1 ring-slate/15">
                      <AssistantLogo id={a.id} className="h-6 w-6 shrink-0" />
                      <span className="flex min-w-0 flex-1 flex-col" data-host>
                        <span className="text-base font-bold text-slate">{a.name}</span>
                        <span className="text-xs text-slate">{a.maker}</span>
                      </span>
                    </a>
                  </li>
                ) : (
                  <li key={a.id} data-mcp-assistant-soon={a.id} className="flex min-h-[56px] items-center gap-3 rounded-xl bg-off-white px-3">
                    <AssistantLogo id={a.id} className="h-6 w-6 shrink-0 opacity-60" />
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className="text-base font-bold text-slate" data-host>{a.name}</span>
                      <span className="text-xs text-slate">
                        <Named text={w['fam.mcp.soon']} slot="{name}" name={a.maker} />
                      </span>
                    </span>
                  </li>
                )
              )}
            </ul>
          </div>
          <div className="flex flex-col gap-1 rounded-xl bg-off-white p-3">
            <p className="text-sm font-bold text-ink">{w['fam.mcp.can']}</p>
            <p className="text-sm font-bold text-ink">
              <Named text={w['fam.mcp.cannot']} slot="[CHILD]" name="[CHILD]" />
            </p>
          </div>
          <div className="flex flex-col gap-1">
            <p className="text-sm font-bold text-ink">{w['fam.mcp.try']}</p>
            <ul className="flex flex-col gap-1 text-sm text-ink">
              <li>“{w['fam.mcp.try.1']}”</li>
              <li>“{w['fam.mcp.try.2']}”</li>
              <li>“{w['fam.mcp.try.3']}”</li>
            </ul>
          </div>
          <p className="text-sm text-slate">{w['fam.mcp.keeps']}</p>
        </>
      )}
      {student ? (
        <p data-mcp-student-note className="text-sm text-slate">{w['fam.mcp.student.parent']}</p>
      ) : (
        <div className="flex flex-col gap-2">
          <p className="text-sm font-bold text-ink">{w['fam.mcp.connected']}</p>
          <ConnectedGrants w={w} grants={rows} names={names} />
        </div>
      )}
    </section>
  );
}

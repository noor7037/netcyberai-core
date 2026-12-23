import { redirect } from 'next/navigation';
import { headers } from 'next/headers';
import { ConnectAssistantCard } from '@/components/family/assistants/ConnectAssistantCard';
import { FAMILY_CONNECT_KEYS } from '@/components/family/assistants/keys';
import { GateFrame } from '@/components/family/GateFrame';
import { isPrePrimary } from '@/lib/family/children';
import { requireFamilyPage } from '@/lib/family/server';
import { familyWords } from '@/lib/family/words';
import { t } from '@/lib/i18n';
import { checkAuthorize, parentsOpen, publicOrigin } from '@/lib/mcp/family-oauth';

// A parent connecting an assistant to TopperRoot (docs/51 §8; C615, C633, C635). The assistant's request is checked
// here from its own words (registered assistant, exact return address, PKCE, this site's family MCP address); a bad
// request is shown, never sent back. On a child's own phone only that child can be connected, with the parent's PIN (C641).
export const dynamic = 'force-dynamic';

export default async function ConnectAssistantPage({ searchParams }: { searchParams: Record<string, string | string[] | undefined> }) {
  const page = await requireFamilyPage();
  if (!page) redirect('/family/sign-in');
  const lang = page.parentLang;
  const w = familyWords(lang, FAMILY_CONNECT_KEYS);
  const frame = (body: React.ReactNode) => (
    <div lang={lang} data-family-connect-page className="mx-auto w-full max-w-md pb-28">
      <GateFrame app={t(lang, 'fam.app.name')} title={t(lang, 'fam.mcp.title')}>
        {body}
      </GateFrame>
    </div>
  );
  const note = (text: string) => frame(<p className="text-base text-slate">{text}</p>);
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(searchParams)) if (typeof v === 'string') q.set(k, v);
  const check = await checkAuthorize(q, publicOrigin(headers()));
  if (!check.ok || check.request.audience !== 'family') return note(w['fam.mcp.connect.bad']);
  if (!(await parentsOpen())) return note(w['fam.mcp.off']);
  // A child's own phone (C641) connects only that child, and still needs the parent's PIN typed on this screen.
  const device = page.session.device;
  const children = page.children.filter((c) => !isPrePrimary(c.classLevel) && (!device || c.childId === device.childId)).map((c) => ({ childId: c.childId, firstName: c.firstName }));
  if (children.length === 0) return note(w['fam.mcp.connect.noChildren']);
  return frame(<ConnectAssistantCard w={w} client={check.request.client.clientName} children={children} query={q.toString()} parentHere={Boolean(device)} />);
}

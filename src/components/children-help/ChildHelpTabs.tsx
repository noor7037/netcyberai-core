import { schoolNameKey } from '@/components/children-help/school-name';
import Link from 'next/link';
import { withTenantContext } from '@/lib/auth/db';
import { getServerSession } from '@/lib/auth/server-session';
import { moduleById, type ModuleId, type SchoolRole } from '@/lib/contracts/modules';
import { childHelpTabs } from '@/lib/contracts/navigation';
import { loadEntitlements } from '@/lib/frameworks/entitlements';
import { t, type Lang, type MessageKey } from '@/lib/i18n';
import { getLang } from '@/lib/i18n/server';

// The four pages behind "Children who need help" (C690), as tabs on top of each. A tab is drawn only where this role
// and school may open the page; with only one, or when the school's modules cannot be read, there is no strip.
export function ChildHelpStrip({ tabs, current, lang }: { tabs: readonly ModuleId[]; current: ModuleId; lang: Lang }) {
  if (tabs.length < 2) return null;
  return (
    <nav lang={lang} aria-label={t(lang, 'c690.menu.children')} data-child-help-tabs>
      <ul className="grid grid-cols-2 border-b border-slate/10 sm:flex sm:gap-2">
        {tabs.map((id) => (
          <li key={id}>
            <Link
              href={moduleById(id).href}
              aria-current={id === current ? 'page' : undefined}
              className={`flex min-h-[44px] items-center justify-center border-b-2 px-3 text-sm font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-royal ${id === current ? 'border-royal text-royal-deep' : 'border-transparent text-slate hover:bg-slate/5'}`}
            >
              {t(lang, schoolNameKey(id) as MessageKey)}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export async function childHelpStrip(current: ModuleId) {
  const session = await getServerSession();
  const schoolId = session?.schoolId;
  if (!schoolId) return null;
  const entitlements = await withTenantContext(session, (db) => loadEntitlements(db, schoolId)).catch(() => null);
  if (!entitlements) return null;
  return <ChildHelpStrip tabs={childHelpTabs(session.role as SchoolRole, entitlements)} current={current} lang={getLang(session.sub).lang} />;
}

import { StaffAccounts } from '@/components/account/StaffAccounts';
import { SignInSetupPanel } from '@/components/account/SignInSetupPanel';
import { getServerSession } from '@/lib/auth/server-session';
import { withTenantContext } from '@/lib/auth/db';
import { ModulePage } from '@/components/app-ui/ModulePage';
import { ConsoleTabs, pickTab, StatStrip, type Stat } from '@/components/control/console/Console';
import { accountCounts, type AccountCounts } from '@/lib/control/people';
import { getLang } from '@/lib/i18n/server';
import { WordsProvider } from '@/components/app-shell/Words';
import { pageWords } from '@/components/app-shell/page-words';
import { controlHeader } from '@/lib/nav/control-sections';
import { t } from '@/lib/i18n';

// Every account on the platform: email reset codes, and the founder's own
// account tools that work without email (C89, C91).
// The console (C576): the account counts on top, then two tabs: the accounts, and the sign-in setup checklist.
const TABS = ['accounts', 'setup'] as const;

export default async function UsersPage({ searchParams }: { searchParams?: Record<string, string | string[] | undefined> }) {
  const session = await getServerSession();
  const { lang } = getLang(session?.sub ?? '');
  const tab = pickTab(searchParams?.tab, TABS);
  const counts: AccountCounts | null = session ? await withTenantContext(session, (db) => accountCounts(db)).catch(() => null) : null;
  const stats: Stat[] = counts
    ? [
        { id: 'total', label: t(lang, 'control.cc.users.stat.total'), value: String(counts.total), tone: 'info', href: '/control/users' },
        { id: 'active', label: t(lang, 'control.cc.users.stat.active'), value: String(counts.active), tone: 'ok', href: '/control/users' },
        { id: 'off', label: t(lang, 'control.cc.users.stat.off'), value: String(counts.off), tone: 'off', note: t(lang, 'control.cc.users.stat.off.note'), href: '/control/users' },
        { id: 'admins', label: t(lang, 'control.cc.users.stat.admins'), value: String(counts.admins), tone: 'ai', href: '/control/users' },
        { id: 'noEmail', label: t(lang, 'control.cc.users.stat.noEmail'), value: String(counts.noEmail), tone: counts.noEmail > 0 ? 'watch' : 'off', note: t(lang, 'control.cc.users.stat.noEmail.note'), href: '/control/users' },
      ]
    : [];
  const tabs = [
    { id: 'accounts', label: t(lang, 'control.cc.users.tab.accounts') },
    { id: 'setup', label: t(lang, 'control.cc.users.tab.setup') },
  ];
  return (
    <ModulePage title={t(lang, 'control.users.title')} purpose={t(lang, 'control.users.purpose')} {...controlHeader('/control/users', lang)}>
      <WordsProvider words={pageWords(lang, '/control/users')}>
        {stats.length > 0 && <StatStrip stats={stats} label={t(lang, 'control.cc.users.stat.aria')} />}
        <ConsoleTabs tabs={tabs} active={tab} base="/control/users" label={t(lang, 'control.cc.users.tabs.aria')} />
        {tab === 'accounts' ? <StaffAccounts endpoint="/api/control/users" showSchools founderTools currentUserId={session?.sub} /> : <SignInSetupPanel />}
      </WordsProvider>
    </ModulePage>
  );
}

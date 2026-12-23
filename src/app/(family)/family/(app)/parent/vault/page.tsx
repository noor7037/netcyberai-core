import { redirect } from 'next/navigation';
import { SubPageHeader } from '@/components/family/SubPageHeader';
import { LinkRow } from '@/components/family/ui/LinkRow';
import { VaultList, type VaultChild } from '@/components/family/tutor/VaultList';
import { familyPageRead, firstStepsNext, requireFamilyPage } from '@/lib/family/server';
import { vaultConversations } from '@/lib/family/tutor';
import { VAULT_KEYS } from '@/lib/family/tutor-words';
import { VAULT_VIEW_KEYS } from '@/components/family/vault/keys';
import { dayKey } from '@/components/family/vault/stats';
import { familyWords } from '@/lib/family/words';
import { isMessageKey, t } from '@/lib/i18n';

// The Learning Vault (S2, C375): in the parent area, behind the parent PIN, never on a child's own phone. Each child's
// conversations with the tutor, by subject, with the child's questions, and a "clear" for each (the questions, the
// answers and the files, removed from the private store too).
export const dynamic = 'force-dynamic';

export default async function FamilyVaultPage() {
  const page = await requireFamilyPage();
  if (!page) redirect('/family/sign-in');
  const next = firstStepsNext(page);
  if (next) redirect(next);
  if (!page.parentMode) redirect('/family/parent');
  const lang = page.parentLang;
  const w = familyWords(lang, [...VAULT_KEYS, ...VAULT_VIEW_KEYS]);
  const conversations = await familyPageRead(page, (db) => vaultConversations(db, page.session.accountId));
  const subjectName = (s: string) => {
    const key = `fam.subject.${s}`;
    return isMessageKey(key) ? t(lang, key) : s;
  };
  const list: VaultChild[] = page.children.map((c) => ({
    childId: c.childId,
    firstName: c.firstName,
    conversations: conversations.filter((v) => v.childId === c.childId).map((v) => ({ conversationId: v.conversationId, subject: v.subject, subjectName: subjectName(v.subject), turns: v.turns, files: v.files, lastAt: v.lastAt, removed: v.removed, summary: v.summary, questions: v.questions })),
  }));
  return (
    <div lang={lang} className="flex min-h-screen flex-col">
      <SubPageHeader back="/family/parent" backLabel={w['fam.marks.backParent']} title={w['fam.vault.title']} tone="ink" />
      <main className="fam-page !m-0 !max-w-none !gap-0 !px-0 !pb-24 bg-white" data-parent-vault>
        <div className="mx-auto w-full max-w-5xl px-4 py-3">
          <LinkRow href="/family/parent/tests" icon="sheet" data-parent-tests-link="" card>
            {w['fam.tests.link']}
          </LinkRow>
        </div>
        <VaultList w={w} lang={lang} list={list} today={dayKey(new Date())} />
      </main>
    </div>
  );
}

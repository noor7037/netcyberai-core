// The Family app's module registry lives in the contracts (src/lib/contracts/family-modules.ts, C230-V), so Control →
// Apps lists the same modules; the family code reads it from here as before.
import { FAMILY_MODULES, type FamilyTab } from '@/lib/contracts/family-modules';
export { FAMILY_MODULES, type Entitlement, type FamilyModule, type FamilyTab } from '@/lib/contracts/family-modules';

// The bottom dock (C651): Home, Study and Ask, and nothing else to choose from. English, Tech Lab, Draw and Future are
// areas inside Study, each one tap from its top. The parent area is one door behind the PIN, never a tab (C391). FamilyTab
// stays what Control groups the modules by.
export type DockTab = 'home' | 'study' | 'ask';
export const TABS: readonly DockTab[] = ['home', 'study', 'ask'];
export type StudySection = Exclude<FamilyTab, 'home' | 'study' | 'family'>;
export const SECTIONS: readonly StudySection[] = ['english', 'tech', 'draw', 'future'];

const live = (tab: FamilyTab, isOn: (flag: string) => boolean) => FAMILY_MODULES.some((m) => m.tab === tab && m.built && !m.addOn && isOn(m.flag));

// The areas of Study with a built module switched on.
export function visibleSections(isOn: (flag: string) => boolean): StudySection[] {
  return SECTIONS.filter((s) => live(s, isOn));
}

// Home is always there. Study shows while a module of it, or an area inside it, is on; Ask while the tutor is on, and not
// for Nursery, LKG and UKG, who have no tutor yet.
export function visibleTabs(isOn: (flag: string) => boolean, o: { prePrimary?: boolean } = {}): DockTab[] {
  return TABS.filter((tab) => (tab === 'home' ? true : tab === 'study' ? live('study', isOn) || visibleSections(isOn).length > 0 : !o.prePrimary && isOn('understand')));
}

// Every subject the app knows (C264): src/lib/family/subjects.ts. A child studies the subjects of their class.
export { SUBJECT_IDS as SUBJECTS, type Subject } from './subjects';
import type { Subject } from './subjects';

// One free subject per child (C252). The first subject a child opens becomes their free one; the parent may change it
// once the change window (family.free_subject_change_days) has passed. M1 has no Plus yet, so the other subjects say
// they open with Family Plus later; no price is shown (05 §4). Subjects Control opens to every child
// (`family.open_subjects`, C298: the pilot's EVS) are open whatever the free subject is, and never become it.
export type SubjectAccess = { subject: Subject; open: boolean; isFree: boolean };

export function subjectAccess(child: { freeSubject: Subject | null }, subject: Subject, openToAll: readonly string[] = []): SubjectAccess {
  if (openToAll.includes(subject)) return { subject, open: true, isFree: false };
  if (!child.freeSubject) return { subject, open: true, isFree: false };
  return { subject, open: child.freeSubject === subject, isFree: child.freeSubject === subject };
}

export function canChangeFreeSubject(setAt: Date | null, changeDays: number, now = new Date()): boolean {
  return !setAt || now.getTime() - setAt.getTime() >= changeDays * 24 * 60 * 60 * 1000;
}

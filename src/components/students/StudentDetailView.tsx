'use client';

import { useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { Badge } from '@/components/ui/Badge';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { Select } from '@/components/ui/Select';
import { useT } from '@/components/app-shell/LangContext';
import type { MessageKey } from '@/lib/i18n';
import { TeachEmpty } from '@/components/app-ui/TeachEmpty';
import { useToast } from '@/components/ui/Toast';
import { DocumentCapture } from './DocumentCapture';
import { RecordDocuments } from '@/components/documents/RecordDocuments';
import { ConsentPanel } from './ConsentPanel';
import { DsrPanel } from './DsrPanel';
import { FamilyPanel } from './FamilyPanel';
import { SiblingSuggestions } from './SiblingSuggestions';
import type { SiblingSuggestion } from '@/lib/contracts/families';
import { ModulePage, PRIMARY_ACTION } from '@/components/app-ui/ModulePage';
import { formatValue } from '@/components/app-ui/format';
import { SummaryStrip, type StripItem } from './SummaryStrip';
import { TabRow } from './TabRow';
import { AttendanceTab, FeesTab, MarksTab } from './StudentOverviewTabs';
import type { StudentOverview } from '@/lib/students/overview';
import { ChangeTimeline } from '@/components/agent/ChangeTimeline';
import { STUDENT_TABS, type StudentTab } from '@/lib/students/tabs';
import { explainError } from '@/lib/errors/catalogue';
import { LeftPanel, MarkLeftButton } from './LeaveSchool';

type Student = {
  student_id: string;
  admission_no: string | null;
  name: string;
  class_id: string | null;
  class_name: string | null;
  roll_no: string | null;
  dob: string | null;
  // The school record's gender (C222): Aadhaar's set or not_given. Recorded by the office only (C224).
  gender?: string;
  // The day the child joined (C696); empty means they were here before the school started using this.
  joined_on?: string | null;
  // The last day and the reason of a child who left (C700); the reason is the office's, and empty after a promotion.
  left_on?: string | null;
  left_reason?: string | null;
  status: 'pending_consent' | 'active' | 'inactive' | 'transferred';
};
const GENDERS = ['not_given', 'female', 'male', 'transgender'] as const;

type ExistingGuardian = { parent_id: string; name: string; relation: string | null; phone_last4: string };
type Guardian = { parent_id: string; name: string; phone: string; email: string | null; relation: string | null };

const STATUS_VARIANT: Record<Student['status'], 'neutral' | 'success' | 'warning' | 'danger'> = {
  pending_consent: 'warning',
  active: 'success',
  inactive: 'neutral',
  transferred: 'danger',
};

export function StudentDetailView({ student: initial, canEdit, overview, tab: openTab = 'profile' }: { student: Student; canEdit: boolean; overview: StudentOverview; tab?: StudentTab }) {
  const [student, setStudent] = useState(initial);
  // The tab is kept here and in the address (?tab=): changing it asks for nothing from the server.
  const showFees = overview.fees !== 'hidden';
  const tabs = STUDENT_TABS.filter((id) => id !== 'fees' || showFees);
  const [tab, setTab] = useState<StudentTab>(tabs.includes(openTab) ? openTab : 'profile');
  const tabHref = (id: StudentTab) => `/app/students/${initial.student_id}${id === 'profile' ? '' : `?tab=${id}`}`;
  const pick = (id: string) => {
    setTab(id as StudentTab);
    window.history.replaceState(null, '', tabHref(id as StudentTab));
  };
  const [editing, setEditing] = useState(false);
  const [guardians, setGuardians] = useState<Guardian[] | null>(null);
  const [guardiansFailed, setGuardiansFailed] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [familyKey, setFamilyKey] = useState(0);
  const [suggestions, setSuggestions] = useState<SiblingSuggestion[]>([]);
  const [confirming, setConfirming] = useState<string | null>(null);
  // C569: find a guardian already on record and link them, instead of making a second record for the same person.
  const [linkQuery, setLinkQuery] = useState('');
  const [linkResults, setLinkResults] = useState<ExistingGuardian[] | null>(null);
  const [linkBusy, setLinkBusy] = useState<string | null>(null);
  const [linkedIds, setLinkedIds] = useState<string[]>([]);
  const toast = useToast();
  const { t, lang } = useT();
  const genderWord = (g: string | undefined) => t(`sdc.gender.${GENDERS.find((x) => x === g) ?? 'not_given'}` as MessageKey);

  // Sibling suggestions (C116): when the phone or email typed for a new
  // guardian matches a guardian already on record, offer to link to them
  // instead of creating a duplicate. Nothing is linked until confirmed.
  async function checkSiblings(form: HTMLFormElement | null) {
    if (!form) return;
    const data = new FormData(form);
    const phone = String(data.get('phone') ?? '');
    const email = String(data.get('email') ?? '');
    if (phone.replace(/\D/g, '').length < 10 && !email.includes('@')) return setSuggestions([]);
    const res = await fetch('/api/app/families/suggestions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone, email, excludeStudentId: student.student_id }),
    }).catch(() => null);
    const body = res && res.ok ? await res.json() : { suggestions: [] };
    setSuggestions(body.suggestions ?? []);
  }

  async function confirmSibling(s: SiblingSuggestion) {
    setConfirming(s.parentId);
    const res = await fetch('/api/app/families/confirm', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ studentId: student.student_id, parentId: s.parentId }),
    });
    setConfirming(null);
    if (!res.ok) {
      const { error } = await res.json().catch(() => ({ error: 'could not link' }));
      return toast.show(error, 'danger');
    }
    const g = await fetch(`/api/app/students/${student.student_id}/guardians`).then((r) => r.json()).catch(() => ({ guardians: [] }));
    setGuardians(g.guardians ?? []);
    setSuggestions([]);
    setAddOpen(false);
    setFamilyKey((k) => k + 1);
    toast.show(`Linked to ${s.guardianName} and their family`, 'success');
  }

  useEffect(() => {
    fetch(`/api/app/students/${student.student_id}/guardians`)
      .then(async (r) => {
        const body = await r.json();
        if (!r.ok) throw new Error('not loaded');
        setGuardians(body.guardians ?? []);
      })
      .catch(() => {
        setGuardiansFailed(true);
        setGuardians([]);
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleSave(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const body = {
      name: String(form.get('name') ?? ''),
      admissionNo: String(form.get('admissionNo') ?? ''),
      rollNo: String(form.get('rollNo') ?? ''),
      dob: String(form.get('dob') ?? '') || null,
      // Only the office edits a record at all; gender is sent only from its form (C224).
      ...(canEdit ? { gender: String(form.get('gender') ?? '') || null, joinedOn: String(form.get('joinedOn') ?? '') || null } : {}),
    };
    const res = await fetch(`/api/app/students/${student.student_id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      toast.show(explainError(await res.json().catch(() => null), 'The changes were not saved. Check the details and try again.', 'en', res.status), 'danger');
      return;
    }
    const { student: updated } = await res.json();
    setStudent((prev) => ({ ...prev, ...updated }));
    setEditing(false);
    toast.show('Saved', 'success');
  }

  async function handleAddGuardian(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const body = {
      name: String(form.get('name') ?? ''),
      phone: String(form.get('phone') ?? ''),
      email: String(form.get('email') ?? ''),
      relation: String(form.get('relation') ?? ''),
    };
    const res = await fetch(`/api/app/students/${student.student_id}/guardians`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      // The form stays open with everything typed still in it.
      toast.show(explainError(await res.json().catch(() => null), 'The guardian was not added. Check the details and try again.', 'en', res.status), 'danger');
      return;
    }
    const { guardian } = await res.json();
    setGuardians((prev) => [...(prev ?? []), guardian]);
    setFamilyKey((k) => k + 1);
    setSuggestions([]);
    setAddOpen(false);
    toast.show('Guardian added', 'success');
  }

  useEffect(() => {
    const term = linkQuery.trim();
    if (!addOpen || term.length < 2) {
      setLinkResults(null);
      return;
    }
    const timer = setTimeout(() => {
      fetch(`/api/app/guardians?q=${encodeURIComponent(term)}`)
        .then((r) => r.json())
        .then((b) => setLinkResults(Array.isArray(b?.guardians) ? b.guardians : []))
        .catch(() => setLinkResults([]));
    }, 250);
    return () => clearTimeout(timer);
  }, [linkQuery, addOpen]);

  async function linkExisting(g: ExistingGuardian) {
    setLinkBusy(g.parent_id);
    const res = await fetch(`/api/app/students/${student.student_id}/guardians`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ parentId: g.parent_id }),
    });
    setLinkBusy(null);
    if (res.status === 409) {
      setLinkedIds((ids) => [...ids, g.parent_id]);
      toast.show(t('guardian.link.already'), 'info');
      return;
    }
    if (!res.ok) {
      toast.show(t('guardian.link.failed'), 'danger');
      return;
    }
    const { guardian } = await res.json();
    setGuardians((prev) => [...(prev ?? []), guardian]);
    setFamilyKey((k) => k + 1);
    setLinkQuery('');
    setLinkResults(null);
    setAddOpen(false);
    toast.show(t('guardian.link.done'), 'success');
  }

  async function handleUnlink(parentId: string) {
    const res = await fetch(`/api/app/students/${student.student_id}/guardians?parentId=${parentId}`, {
      method: 'DELETE',
    });
    if (!res.ok) {
      toast.show('Could not unlink guardian', 'danger');
      return;
    }
    setGuardians((prev) => (prev ?? []).filter((g) => g.parent_id !== parentId));
    toast.show('Guardian unlinked', 'success');
  }

  const hasLeft = student.status === 'inactive' || student.status === 'transferred';
  const attended = overview.attendance && overview.attendance.days > 0 ? Math.round(((overview.attendance.present + overview.attendance.late) / overview.attendance.days) * 100) : null;
  const stripItems: StripItem[] = [
    { id: 'status', label: t('c578g.sd.strip.status'), value: null, display: t(`c578g.sd.status.${student.status}` as MessageKey), attention: student.status === 'pending_consent', onClick: student.status === 'pending_consent' ? () => pick('family') : undefined },
    { id: 'class', label: t('c578g.sd.strip.class'), value: null, display: student.class_name ?? t('c578g.sd.strip.noClass') },
    { id: 'guardians', label: t('c578g.sd.strip.guardians'), value: guardians === null ? null : guardians.length, attention: guardians !== null && guardians.length === 0, onClick: () => pick('family') },
    { id: 'attendance', label: t('c578g.sd.strip.attendance', { days: 30 }), value: attended, display: attended === null ? undefined : `${attended}%`, note: attended === null ? t('c578g.sd.strip.noData') : undefined, onClick: () => pick('attendance') },
    ...(overview.fees !== 'hidden' && overview.fees ? [{ id: 'fees', label: t('c578g.sd.strip.overdue'), value: overview.fees.overdueMinor, display: formatValue(overview.fees.overdueMinor, 'inr_paise'), attention: overview.fees.overdueMinor > 0, onClick: () => pick('fees') }] : []),
  ];
  const nextOk = t('c578g.sd.next.ok');
  const nextLine = student.status === 'pending_consent' ? t('c578g.sd.next.consent') : guardians !== null && guardians.length === 0 ? t('c578g.sd.next.guardian') : nextOk;

  return (
    <ModulePage
      moduleId="students"
      help="student-page"
      tour="student-profile"
      title={student.name}
      purpose="Details, guardians, family, consent and documents."
      primary={
        <Link href={`/app/students/${student.student_id}/id-card`} className={PRIMARY_ACTION}>
          ID card
        </Link>
      }
      more={
        <>
          <Badge variant={STATUS_VARIANT[student.status]}>{student.status.replace('_', ' ')}</Badge>
          {canEdit && !hasLeft && <MarkLeftButton studentId={student.student_id} onDone={(gone) => setStudent((s) => ({ ...s, ...gone }))} />}
        </>
      }
    >
      {hasLeft && <LeftPanel student={student} canEdit={canEdit} onBack={(back) => setStudent((s) => ({ ...s, ...back, left_on: null, left_reason: null }))} />}
      <SummaryStrip label={t('c578g.sd.strip')} items={stripItems} />
      <TabRow label={t('c578g.sd.tabs')} items={tabs.map((id) => ({ id, label: t(`c578g.sd.tab.${id}` as MessageKey), href: tabHref(id) }))} current={tab} onSelect={pick} />

      {tab === 'profile' && (
        <div className="grid gap-4 lg:grid-cols-2 lg:items-start">
      <section className="rounded-lg border border-slate/10 p-4">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-base font-semibold text-slate">Details</h2>
          {canEdit && !editing && (
            <button type="button" onClick={() => setEditing(true)} className="min-h-[44px] px-2 text-sm font-semibold text-sapphire">
              Edit
            </button>
          )}
        </div>
        {editing ? (
          <form onSubmit={handleSave} className="flex flex-col gap-4">
            <Input id="name" name="name" label="Full name" defaultValue={student.name} required />
            <Input id="admissionNo" name="admissionNo" label="Admission number" defaultValue={student.admission_no ?? ''} />
            <Input id="rollNo" name="rollNo" label="Roll number" defaultValue={student.roll_no ?? ''} />
            <Input id="dob" name="dob" label="Date of birth" type="date" defaultValue={student.dob ?? ''} />
            {canEdit && <Input id="joinedOn" name="joinedOn" label={t('students.joinedOn')} type="date" defaultValue={student.joined_on ?? ''} helperText={t('students.joinedOn.help')} data-student-joined />}
            {canEdit && (
              <Select id="gender" name="gender" label={t('students.gender.label')} defaultValue={student.gender ?? 'not_given'} data-student-gender>
                {GENDERS.map((g) => (
                  <option key={g} value={g}>
                    {t(`sdc.gender.${g}` as MessageKey)}
                  </option>
                ))}
              </Select>
            )}
            <div className="flex gap-2">
              <button type="submit" className="min-h-[44px] rounded-md bg-sapphire px-4 text-sm font-semibold text-white">
                Save
              </button>
              <button type="button" onClick={() => setEditing(false)} className="min-h-[44px] px-4 text-sm text-slate/70">
                Cancel
              </button>
            </div>
          </form>
        ) : (
          <dl className="grid grid-cols-2 gap-3 text-sm">
            <dt className="text-slate/70">Admission No</dt>
            <dd className="text-slate">{student.admission_no ?? '—'}</dd>
            <dt className="text-slate/70">Class</dt>
            <dd className="text-slate">{student.class_name ?? '—'}</dd>
            <dt className="text-slate/70">Roll No</dt>
            <dd className="text-slate">{student.roll_no ?? '—'}</dd>
            <dt className="text-slate/70">Date of birth</dt>
            <dd className="text-slate">{student.dob ?? '—'}</dd>
            <dt className="text-slate/70">{t('students.gender.label')}</dt>
            <dd data-student-gender-shown className="text-slate">{genderWord(student.gender)}</dd>
            {canEdit && (
              <>
                <dt className="text-slate/70">{t('students.joinedOn')}</dt>
                <dd data-student-joined-shown className="text-slate">{student.joined_on ?? t('students.joinedOn.before')}</dd>
              </>
            )}
          </dl>
        )}
      </section>

          <section data-student-next className="flex flex-col gap-2 rounded-lg border border-slate/10 p-4 text-sm text-slate">
            <h2 className="text-base font-semibold text-slate">{t('c578g.sd.next.title')}</h2>
            <p>{nextLine}</p>
            {nextLine !== nextOk && (
              <button type="button" onClick={() => pick('family')} className="inline-flex min-h-[44px] items-center self-start font-semibold text-sapphire underline">{t('c578g.sd.next.open')}</button>
            )}
          </section>
        </div>
      )}

      {tab === 'family' && (
        <div className="grid gap-4 lg:grid-cols-2 lg:items-start">
          <div className="flex min-w-0 flex-col gap-4">
      <section className="rounded-lg border border-slate/10 p-4">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-base font-semibold text-slate">Guardians</h2>
          {canEdit && (
            <button type="button" onClick={() => setAddOpen(true)} className="min-h-[44px] px-2 text-sm font-semibold text-sapphire">
              + Add guardian
            </button>
          )}
        </div>
        {guardians === null ? (
          <p className="text-sm text-slate/70">Loading…</p>
        ) : guardians.length === 0 ? (
          guardiansFailed ? <TeachEmpty id="not-loaded" compact /> : canEdit ? <TeachEmpty id="guardians" compact onAction={() => setAddOpen(true)} /> : <TeachEmpty id="guardians-view" compact />
        ) : (
          <ul className="flex flex-col gap-2">
            {guardians.map((g) => (
              <li key={g.parent_id} className="flex items-center justify-between rounded-md border border-slate/10 p-3 text-sm">
                <div>
                  <p className="font-semibold text-slate">
                    {g.name} {g.relation && <span className="font-normal text-slate/70">({g.relation})</span>}
                  </p>
                  <p className="text-slate/70">
                    {g.phone}
                    {g.email ? ` · ${g.email}` : ''}
                  </p>
                </div>
                {canEdit && (
                  <button type="button" onClick={() => handleUnlink(g.parent_id)} className="min-h-[44px] px-2 text-red-800">
                    Unlink
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

            <FamilyPanel studentId={student.student_id} refreshKey={familyKey} />
          </div>
          <ConsentPanel
            studentId={student.student_id}
            guardians={guardians ?? []}
            canManage={canEdit}
            studentStatus={student.status}
            onStudentStatusChange={(status) => setStudent((s) => ({ ...s, status }))}
          />
        </div>
      )}

      {tab === 'attendance' && <AttendanceTab data={overview.attendance} />}
      {tab === 'marks' && <MarksTab data={overview.marks} />}
      {tab === 'fees' && showFees && <FeesTab data={overview.fees === 'hidden' ? null : overview.fees} />}

      {tab === 'changes' && <ChangeTimeline lang={lang} targetType="students" targetId={student.student_id} />}

      {tab === 'documents' && (
        <div className="grid gap-4 lg:grid-cols-2 lg:items-start">
          <div className="flex min-w-0 flex-col gap-4">
            <RecordDocuments record="student" recordId={student.student_id} />
            <DocumentCapture studentId={student.student_id} guardians={guardians ?? []} />
          </div>
          <DsrPanel studentId={student.student_id} canManage={canEdit} />
        </div>
      )}

      <Modal
        open={addOpen}
        onClose={() => {
          setAddOpen(false);
          setSuggestions([]);
          setLinkQuery('');
          setLinkResults(null);
        }}
        title="Add guardian"
      >
        <section data-link-existing className="mb-4 flex flex-col gap-3 border-b border-slate/20 pb-4">
          <h3 className="text-base font-semibold text-slate">{t('guardian.link.title')}</h3>
          <Input id="g-link-search" label={t('guardian.link.search')} value={linkQuery} onChange={(e) => setLinkQuery(e.target.value)} helperText={t('guardian.link.help')} autoComplete="off" />
          {linkResults !== null && linkResults.length === 0 && <p className="text-sm text-slate">{t('guardian.link.none')}</p>}
          {linkResults !== null && linkResults.length > 0 && (
            <ul className="flex flex-col gap-2">
              {linkResults.map((g) => {
                const already = linkedIds.includes(g.parent_id) || (guardians ?? []).some((x) => x.parent_id === g.parent_id);
                return (
                  <li key={g.parent_id} className="flex items-center justify-between gap-3 rounded-md bg-off-white p-2">
                    <span className="text-sm text-slate">
                      <span className="font-semibold">{g.name}</span>
                      {g.relation ? `, ${g.relation}` : ''}
                      <br />
                      {t('guardian.link.phone').replace('{last4}', g.phone_last4)}
                    </span>
                    {already ? (
                      <span className="text-sm font-semibold text-slate">{t('guardian.link.already')}</span>
                    ) : (
                      <button type="button" disabled={linkBusy === g.parent_id} onClick={() => void linkExisting(g)} className="min-h-[44px] rounded-md bg-sapphire px-4 text-sm font-semibold text-white disabled:opacity-60">
                        {t('guardian.link.button')}
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
          <p className="text-sm font-semibold text-slate">{t('guardian.link.orNew')}</p>
        </section>
        <form onSubmit={handleAddGuardian} className="flex flex-col gap-4">
          <Input id="g-name" name="name" label="Full name" required />
          <Input id="g-phone" name="phone" label="Phone (WhatsApp)" required onBlur={(e) => checkSiblings(e.currentTarget.form)} />
          <Input id="g-email" name="email" label="Email" type="email" onBlur={(e) => checkSiblings(e.currentTarget.form)} />
          <SiblingSuggestions suggestions={suggestions} onConfirm={confirmSibling} busyParentId={confirming} />
          <Input id="g-relation" name="relation" label="Relation" placeholder="Father, Mother, Guardian…" />
          <button type="submit" className="min-h-[44px] rounded-md bg-sapphire px-4 text-sm font-semibold text-white">
            Save
          </button>
        </form>
      </Modal>
    </ModulePage>
  );
}

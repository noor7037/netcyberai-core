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
import { explainError } from '@/lib/errors/catalogue';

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

export function StudentDetailView({ student: initial, canEdit }: { student: Student; canEdit: boolean }) {
  const [student, setStudent] = useState(initial);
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
  const { t } = useT();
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
      ...(canEdit ? { gender: String(form.get('gender') ?? '') || null } : {}),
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
      more={<Badge variant={STATUS_VARIANT[student.status]}>{student.status.replace('_', ' ')}</Badge>}
    >
      <section className="mb-6 rounded-lg border border-slate/10 p-4">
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
          </dl>
        )}
      </section>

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

      <div className="mt-6 flex flex-col gap-6">
        <FamilyPanel studentId={student.student_id} refreshKey={familyKey} />
        <ConsentPanel
          studentId={student.student_id}
          guardians={guardians ?? []}
          canManage={canEdit}
          studentStatus={student.status}
          onStudentStatusChange={(status) => setStudent((s) => ({ ...s, status }))}
        />
        <RecordDocuments record="student" recordId={student.student_id} />
        <DocumentCapture studentId={student.student_id} guardians={guardians ?? []} />
        <DsrPanel studentId={student.student_id} canManage={canEdit} />
      </div>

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

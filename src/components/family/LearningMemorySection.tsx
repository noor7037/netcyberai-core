import { fill, type Words } from '@/lib/family/fill';
import type { Subject } from '@/lib/contracts/subjects';
import { MemoryDelete } from './MemoryDelete';

// C655: what the tutor remembers of each child, one note a subject, as the parent sees it. Drawn on the server (only the
// Delete button runs on the phone, to keep the parent area small). A child's phone never shows this page.

export type MemoryChild = { childId: string; firstName: string; notes: { subject: Subject; summary: string }[] };

export function LearningMemorySection({ w, children }: { w: Words; children: MemoryChild[] }) {
  if (children.length === 0) return null;
  return (
    <section data-learning-memory aria-labelledby="fam-memory" className="fam-card flex flex-col gap-4 bg-white p-4">
      <h2 id="fam-memory" className="text-base font-extrabold text-ink">
        {w['fam.memory.title']}
      </h2>
      <p className="text-sm text-slate">{w['fam.memory.lead']}</p>
      {children.map((c) => (
        // data-prio-child: the parent area's own rule shows only the chosen child's blocks (ParentArea), for this card too.
        <div key={c.childId} data-prio-child={c.childId} data-memory-child className="flex flex-col gap-3 rounded-xl bg-off-white p-3">
          <h3 className="break-words text-base font-bold text-ink">{fill(w['fam.memory.list'], { name: c.firstName })}</h3>
          {c.notes.length === 0 ? (
            <p className="text-sm text-slate">{w['fam.memory.none']}</p>
          ) : (
            <ul className="flex flex-col gap-2">
              {c.notes.map((note) => {
                const subject = w[`fam.subject.${note.subject}`] ?? note.subject;
                return (
                  <li key={note.subject} data-memory-item className="flex flex-col gap-2 rounded-lg bg-white px-3 py-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h4 className="min-w-0 break-words text-sm font-bold text-ink">{subject}</h4>
                      <MemoryDelete
                        childId={c.childId}
                        subject={note.subject}
                        words={{ remove: w['fam.memory.delete'], label: fill(w['fam.memory.deleteLabel'], { subject }), confirm: w['fam.memory.confirm'], keep: w['fam.memory.keep'], failed: w['fam.err.network'] }}
                      />
                    </div>
                    {/* The note is in the child's language, not always the page's. */}
                    <p lang={/[\u0900-\u097f]/.test(note.summary) ? 'hi' : 'en'} className="whitespace-pre-line break-words text-sm text-slate">
                      {note.summary}
                    </p>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      ))}
    </section>
  );
}

import { Icon, type IconName } from '@/components/visual/Icons';
import { growthCommitment as gc, saveHours } from '@/content/home';

// Below the hero, per the founder's reference: the growth commitment band
// and six benefit cards. Wording and figures are the founder's own
// commitment (src/content/home.ts, Decision Log C76).

const BENEFITS: { title: string; body: string; icon: IconName; card: string; chip: string; head: string }[] = [
  { title: saveHours.title, body: 'Automate routine admin work and give that time back to students.', icon: 'operations', card: 'from-royal/10 to-white', chip: 'bg-royal text-white', head: 'text-royal-deep' },
  { title: 'Improve Student Results', body: 'Track learning, spot gaps early and give every child the right support.', icon: 'chart', card: 'from-turquoise/15 to-white', chip: 'bg-emerald text-white', head: 'text-emerald' },
  { title: 'Happier & More Engaged Parents', body: 'Real-time updates on WhatsApp, and parents can reply in one tap.', icon: 'parent', card: 'from-tangerine/15 to-white', chip: 'bg-tangerine text-slate', head: 'text-tangerine-deep' },
  { title: 'More Admissions and Growth', body: 'A modern school that parents can see working, from the first enquiry.', icon: 'school', card: 'from-grape/10 to-white', chip: 'bg-grape text-white', head: 'text-grape-deep' },
  { title: 'Data-Driven Decision Making', body: 'Clear reports and insights for smarter planning.', icon: 'reports', card: 'from-coral/15 to-white', chip: 'bg-coral text-slate', head: 'text-coral-deep' },
  { title: 'Stronger Teacher Collaboration', body: 'Plan, share and track progress together, in one place.', icon: 'teacher', card: 'from-cyan/15 to-white', chip: 'bg-cyan text-slate', head: 'text-azure' },
];

export function WhyChoose() {
  return (
    <section aria-labelledby="why-title" className="bg-white">
      <div className="nca-shell flex flex-col gap-6 py-10">
        <div className="nca-card-bleed nca-lift grid grid-cols-1 items-center gap-5 rounded-3xl border border-emerald/20 bg-gradient-to-r from-turquoise/15 via-white to-grape/5 p-5 sm:p-6 lg:grid-cols-[auto_1fr_auto]">
          <span className="flex h-20 w-20 items-center justify-center rounded-3xl bg-emerald text-white shadow-lg">
            <Icon name="shield" className="h-11 w-11" />
          </span>
          <div className="flex flex-col gap-2">
            <h2 className="text-2xl font-extrabold text-emerald">{gc.title}</h2>
            <p className="text-slate">
              {gc.lead} <b>{gc.figure}</b> {gc.body}
            </p>
          </div>
          <div className="flex items-center gap-3 rounded-2xl bg-emerald px-5 py-3 text-white shadow-lg">
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-white text-emerald">
              <Icon name="check" className="h-6 w-6" />
            </span>
            <span className="leading-tight">
              <b className="block text-2xl">{gc.badge.figure}</b>
              <span className="block text-sm">{gc.badge.text}</span>
            </span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-full bg-gold text-slate shadow-md">
            <Icon name="trophy" className="h-6 w-6" />
          </span>
          <h2 id="why-title" className="text-2xl font-extrabold text-slate sm:text-3xl">
            Why Schools Should Choose SchoolingRoot
          </h2>
        </div>
        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
          {BENEFITS.map((b) => (
            <li key={b.title} className={`nca-card-bleed nca-lift flex flex-col gap-3 rounded-2xl border border-slate/10 bg-gradient-to-b p-4 ${b.card}`}>
              <span className="flex items-center gap-3">
                <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${b.chip}`}>
                  <Icon name={b.icon} className="h-5 w-5" />
                </span>
                <b className={`text-base leading-tight ${b.head}`}>{b.title}</b>
              </span>
              <span className="text-sm text-slate">{b.body}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

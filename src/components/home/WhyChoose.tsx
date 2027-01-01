import { Icon, type IconName } from '@/components/visual/Icons';

// Below the hero: five benefit cards. The growth commitment band and the hours-saved card are gone: neither figure had
// ever been measured (Noor, 1 Jan 2027, website audit).

const BENEFITS: { title: string; body: string; icon: IconName; card: string; chip: string; head: string }[] = [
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
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-full bg-gold text-slate shadow-md">
            <Icon name="trophy" className="h-6 w-6" />
          </span>
          <h2 id="why-title" className="text-2xl font-extrabold text-slate sm:text-3xl">
            Why Schools Should Choose SchoolingRoot
          </h2>
        </div>
        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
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

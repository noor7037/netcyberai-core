import Link from 'next/link';
import { Container } from '@/components/ui/Container';
import { Icon } from '@/components/visual/Icons';
import { productName, studentAppName } from '@/lib/site-config';

// How the school app and TopperRoot join. Every line follows School Link as built (src/lib/school-link,
// src/lib/family/school.ts; docs/website/ECOSYSTEM_FACTS.md §1).
const STEPS = [
  { title: 'The school gives a code', text: 'The office makes a one-time code for one parent. It works once.' },
  { title: 'The parent types it in', text: `In the parent area of ${studentAppName}, and picks which child it is for.` },
  { title: 'Home and school are joined', text: 'The day’s attendance, homework, notices, marks and timetable show in the app, and tonight’s practice follows what the class covered.' },
];

export function SchoolLink() {
  return (
    <section aria-labelledby="link-title" className="bg-midnight text-white">
      <Container className="flex flex-col gap-8 py-10 sm:gap-12 sm:py-16 lg:py-24">
        <div className="flex max-w-3xl flex-col gap-5">
          <p className="flex items-center gap-3" aria-hidden="true">
            {/* eslint-disable-next-line @next/next/no-img-element -- fixed vector marks */}
            <img src="/brand/schoolingroot-icon.svg" alt="" width={48} height={48} className="h-12 w-12 rounded-xl" />
            <span className="h-px w-10 bg-white/40" />
            <Icon name="link" className="h-5 w-5" />
            <span className="h-px w-10 bg-white/40" />
            {/* eslint-disable-next-line @next/next/no-img-element -- fixed vector marks */}
            <img src="/brand/topperroot-icon.svg" alt="" width={48} height={48} className="h-12 w-12 rounded-xl" />
          </p>
          <h2 id="link-title" className="text-3xl font-extrabold tracking-tight sm:text-4xl">
            One code joins school and home
          </h2>
          <p className="text-lg opacity-90">
            {productName} and {studentAppName} each work on their own. School Link connects them, so what happens in class reaches the child’s study table the same day.
          </p>
        </div>
        <ol className="grid grid-cols-1 gap-5 md:grid-cols-3 md:gap-10">
          {STEPS.map((s, i) => (
            <li key={s.title} className="grid grid-cols-[2rem_minmax(0,1fr)] gap-x-3 gap-y-1 border-t border-white/25 pt-4 md:flex md:flex-col md:gap-3 md:pt-5">
              <span className="row-span-2 text-3xl font-extrabold text-cyan md:text-4xl">{i + 1}</span>
              <h3 className="text-xl font-extrabold">{s.title}</h3>
              <p className="opacity-90">{s.text}</p>
            </li>
          ))}
        </ol>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="max-w-2xl opacity-90">The school decides what a parent may see. It never sees what a child asks the tutor.</p>
          <Link
            href="/features/school-link"
            className="inline-flex min-h-[44px] w-fit shrink-0 items-center gap-2 font-bold underline-offset-4 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan"
          >
            How School Link works <Icon name="arrow" className="h-4 w-4" />
          </Link>
        </div>
      </Container>
    </section>
  );
}

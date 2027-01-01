import Link from 'next/link';
import { Container } from '@/components/ui/Container';
import { Icon } from '@/components/visual/Icons';
import { SectionHeading } from '@/components/visual/Primitives';
import { DIFFERENTIATOR_STATUS_LABEL, differentiators } from '@/content/differentiators';
import { findFreeTool } from '@/content/free-tools';

// Three jobs the school app does for the office and the teachers, each with where it stands today and a free tool to
// start with (src/content/differentiators.ts, checked against the product by its test).
const link =
  'inline-flex min-h-[44px] w-fit items-center gap-2 font-semibold underline-offset-4 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-royal';

export function ThreeJobs() {
  return (
    <section aria-labelledby="jobs-title" className="bg-white">
      <Container className="flex flex-col gap-6 py-10 sm:gap-10 sm:py-16 lg:py-24">
        <SectionHeading
          id="jobs-title"
          eyebrow="In the school app"
          tone="product"
          title="Three jobs it takes off your desk"
          lead="Keeping the record is the start. This is the follow-up work that most offices still do by hand."
        />
        <ul className="grid grid-cols-1 gap-4 sm:gap-6 lg:grid-cols-3">
          {differentiators.map((d) => {
            const tool = findFreeTool(d.freeTool);
            return (
              <li key={d.id} className="flex flex-col gap-3 rounded-3xl border border-slate/10 bg-off-white p-5 sm:gap-5 sm:p-8">
                <div className="flex items-center justify-between gap-3">
                  <Icon name={d.icon} className="h-8 w-8 text-royal" />
                  <span className="inline-flex items-center gap-2 text-sm font-semibold text-emerald">
                    <span aria-hidden="true" className="h-2 w-2 rounded-full bg-emerald" />
                    {DIFFERENTIATOR_STATUS_LABEL[d.status]}
                  </span>
                </div>
                <div className="flex flex-col gap-2">
                  <h3 className="text-2xl font-extrabold leading-tight tracking-tight text-slate">{d.title}</h3>
                  <p className="text-slate/80">{d.body}</p>
                </div>
                <ul className="hidden flex-col gap-2 sm:flex">
                  {d.points.map((p) => (
                    <li key={p} className="flex items-start gap-2.5 text-slate">
                      <Icon name="check" className="mt-1 h-4 w-4 shrink-0 text-emerald" />
                      {p}
                    </li>
                  ))}
                </ul>
                <div className="mt-auto flex flex-col border-t border-slate/10 pt-3">
                  <Link href={d.more.href} className={`${link} text-royal`}>
                    {d.more.label} <Icon name="arrow" className="h-4 w-4" />
                  </Link>
                  {tool ? (
                    <Link href={`/free-tools/${tool.slug}`} className={`${link} text-slate`}>
                      Free tool: {tool.name}
                    </Link>
                  ) : null}
                </div>
              </li>
            );
          })}
        </ul>
      </Container>
    </section>
  );
}

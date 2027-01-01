import Link from 'next/link';
import { CTASection } from '@/components/home/CTASection';
import { Container } from '@/components/ui/Container';
import { Icon } from '@/components/visual/Icons';
import { openChapterPath, openChapters } from '@/content/open-chapters';
import { breadcrumbListJsonLd, buildMetadata, pageMeta, serializeJsonLd } from '@/lib/seo';
import { chapterOutline } from '@/lib/open-chapters/outline';
import { studentAppName } from '@/lib/site-config';

// One full chapter of each class, open to anyone (Noor, 1 Jan 2027: one sample chapter a class without sign-in; C711).
export const metadata = buildMetadata(pageMeta.openChapters);

export default function OpenChaptersPage() {
  return (
    <>
      <section aria-labelledby="open-title" className="bg-paper">
        <Container className="flex flex-col gap-6 py-10 sm:py-14 lg:py-20">
          <h1 id="open-title" className="max-w-3xl text-[2.6rem] font-extrabold leading-[1.06] tracking-tight text-ink sm:text-6xl">
            Open one full chapter for your child’s class
          </h1>
          <p className="max-w-2xl text-lg leading-relaxed text-ink sm:text-xl">
            These are the same chapters children study in {studentAppName}, with the labs, diagrams and questions, in English and Hindi. Pick a class and the chapter opens. There is nothing to sign in to
            and nothing to pay.
          </p>
        </Container>
      </section>

      <section aria-label="One open chapter for each class" className="bg-white">
        <Container className="py-12 lg:py-20">
          <ul className="grid grid-cols-1 gap-x-10 md:grid-cols-2">
            {openChapters.map((c) => {
              const o = chapterOutline(c.file);
              return (
                <li key={c.slug} className="border-t border-slate/15">
                  <Link
                    href={openChapterPath(c.slug)}
                    className="group flex min-h-[44px] items-start gap-5 py-6 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-royal"
                  >
                    <span aria-hidden="true" className="w-12 shrink-0 text-4xl font-extrabold leading-none text-emerald">
                      {c.classLevel}
                    </span>
                    <span className="flex flex-1 flex-col gap-1">
                      <span className="text-sm font-semibold text-slate/80">
                        Class {c.classLevel} {c.subject}
                      </span>
                      <span className="text-xl font-extrabold text-slate group-hover:text-royal">{o.title}</span>
                      <span className="text-slate/80">
                        {o.topics.length} topics, {o.labs} labs and activities
                      </span>
                    </span>
                    <Icon name="arrow" className="mt-7 h-5 w-5 shrink-0 text-royal" />
                  </Link>
                </li>
              );
            })}
          </ul>
          <p className="mt-8 max-w-3xl text-slate/80">
            Class 11 chapters are not ready, so there is none to open yet. The lessons are our own, written to follow the NCERT book chapter of the same name. They do not replace the book.
          </p>
        </Container>
      </section>

      <CTASection audience="family" />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(breadcrumbListJsonLd(pageMeta.openChapters)) }} />
    </>
  );
}

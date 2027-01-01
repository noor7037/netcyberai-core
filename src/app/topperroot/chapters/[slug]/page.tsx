import Link from 'next/link';
import { notFound } from 'next/navigation';
import { CTASection } from '@/components/home/CTASection';
import { Container } from '@/components/ui/Container';
import { Icon } from '@/components/visual/Icons';
import { openChapter, openChapterPath, openChapters, openReaderSrc } from '@/content/open-chapters';
import { STUDY_CLASSES_TEXT } from '@/content/study-coverage';
import { chapterOutline } from '@/lib/open-chapters/outline';
import { absoluteUrl, breadcrumbListJsonLd, buildMetadata, serializeJsonLd } from '@/lib/seo';
import { studentAppName } from '@/lib/site-config';

// One open chapter (C711). The words come from the chapter's own file, and the chapter itself is the app's reader, served
// as plain files (scripts/open_chapters.mjs). On a phone it opens on a screen of its own: a page that scrolls inside a
// page that scrolls is hard to read on a small one. From a tablet up it also stands on this page.
export const dynamicParams = false;

export function generateStaticParams() {
  return openChapters.map((c) => ({ slug: c.slug }));
}

export function generateMetadata({ params }: { params: { slug: string } }) {
  const c = openChapter(params.slug);
  return c ? buildMetadata({ path: openChapterPath(c.slug), title: c.title, description: c.description }) : {};
}

const h2 = 'text-3xl font-extrabold tracking-tight text-slate sm:text-4xl';

export default function OpenChapterPage({ params }: { params: { slug: string } }) {
  const c = openChapter(params.slug);
  if (!c) notFound();
  const o = chapterOutline(c.file);
  const src = openReaderSrc(c);
  const others = openChapters.filter((x) => x.slug !== c.slug);
  const path = openChapterPath(c.slug);
  return (
    <>
      <section aria-labelledby="chapter-title" className="bg-paper">
        <Container className="flex flex-col gap-6 py-10 sm:py-14">
          <p className="text-lg font-extrabold text-emerald">
            Class {c.classLevel} {c.subject}, chapter {o.number}
          </p>
          <h1 id="chapter-title" className="max-w-4xl text-[2.4rem] font-extrabold leading-[1.08] tracking-tight text-ink sm:text-5xl">
            {o.title}
          </h1>
          <p className="max-w-2xl text-lg leading-relaxed text-ink sm:text-xl">{c.intro}</p>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-6">
            {/* A plain link: the reader is a file of its own, not a page of this site's router. */}
            <a
              href={src}
              className="inline-flex min-h-[44px] items-center justify-center rounded-md bg-sapphire px-8 py-3 text-base font-semibold text-off-white transition-colors hover:bg-sapphire/90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
            >
              Open the chapter
            </a>
            <p className="text-ink">
              {o.topics.length} topics, {o.labs} labs and activities. English and Hindi. No sign-in.
            </p>
          </div>
        </Container>
      </section>

      <section aria-label={`The chapter: ${o.title}`} className="hidden bg-paper pb-16 md:block">
        <Container>
          <iframe src={src} title={`${o.title}, the chapter`} loading="lazy" className="h-[46rem] w-full rounded-2xl border border-slate/15 bg-white" />
        </Container>
      </section>

      <section aria-labelledby="learn-title" className="bg-white">
        <Container className="grid grid-cols-1 gap-10 py-16 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] lg:gap-16 lg:py-24">
          <div className="flex flex-col gap-5">
            <h2 id="learn-title" className={h2}>
              What your child will know
            </h2>
            <p className="text-lg text-slate/80">{o.bigIdea}</p>
            <ul className="flex flex-col gap-3">
              {o.outcomes.map((x) => (
                <li key={x} className="flex items-start gap-3 text-slate">
                  <Icon name="check" className="mt-1 h-5 w-5 shrink-0 text-emerald" />
                  {x}
                </li>
              ))}
            </ul>
          </div>
          <div className="flex flex-col gap-6">
            <h2 className={h2}>The chapter in short</h2>
            <ol className="flex flex-col">
              {o.topics.map((t, i) => (
                <li key={t.title} className="flex gap-5 border-t border-slate/15 py-6">
                  <span aria-hidden="true" className="w-8 shrink-0 text-2xl font-extrabold text-emerald">
                    {i + 1}
                  </span>
                  <div className="flex flex-col gap-2">
                    <h3 className="text-xl font-extrabold text-slate">{t.title}</h3>
                    <ul className="flex list-disc flex-col gap-1 pl-5 text-slate/80">
                      {t.points.map((x) => (
                        <li key={x}>{x}</li>
                      ))}
                    </ul>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </Container>
      </section>

      <section aria-labelledby="more-title" className="bg-off-white">
        <Container className="grid grid-cols-1 gap-10 py-16 lg:grid-cols-2 lg:gap-16 lg:py-20">
          <div className="flex flex-col gap-4">
            <h2 id="more-title" className={h2}>
              The rest of the book
            </h2>
            <p className="text-lg text-slate/80">
              {studentAppName} has chapters for {STUDY_CLASSES_TEXT}. With an account your child also gets the tutor to ask, a plan for the day, and topics that come back when they were wrong. One subject
              is free for each child today.
            </p>
            <p className="text-slate/80">This lesson is our own, written to follow the NCERT book chapter of the same name. It does not replace the book.</p>
            <Link href="/topperroot" className="inline-flex min-h-[44px] w-fit items-center gap-2 font-bold text-royal underline-offset-4 hover:underline">
              See {studentAppName} <Icon name="arrow" className="h-4 w-4" />
            </Link>
          </div>
          <nav aria-labelledby="classes-title" className="flex flex-col gap-4">
            <h2 id="classes-title" className="text-2xl font-extrabold tracking-tight text-slate">
              A chapter for another class
            </h2>
            <ul className="flex flex-wrap gap-3">
              {others.map((x) => (
                <li key={x.slug}>
                  <Link
                    href={openChapterPath(x.slug)}
                    aria-label={`Class ${x.classLevel}: ${x.topic}`}
                    className="inline-flex min-h-[44px] items-center rounded-lg border border-slate/20 bg-white px-4 font-bold text-slate hover:border-royal hover:text-royal"
                  >
                    Class {x.classLevel}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </Container>
      </section>

      <CTASection audience="family" />

      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(breadcrumbListJsonLd({ path, title: c.title })) }} />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: serializeJsonLd({
            '@context': 'https://schema.org',
            '@type': 'LearningResource',
            name: `Class ${c.classLevel} ${c.subject}: ${o.title}`,
            description: c.description,
            url: absoluteUrl(path),
            learningResourceType: 'Interactive lesson',
            educationalLevel: `Class ${c.classLevel}`,
            about: c.topic,
            teaches: o.outcomes,
            inLanguage: ['en-IN', 'hi-IN'],
            isAccessibleForFree: true,
          }),
        }}
      />
    </>
  );
}

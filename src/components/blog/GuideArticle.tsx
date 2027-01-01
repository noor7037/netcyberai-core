import Link from 'next/link';
import { FaqBlock } from '@/components/content/FaqBlock';
import { SourceLink } from '@/components/content/SourceLink';
import { Button } from '@/components/ui/Button';
import { Container } from '@/components/ui/Container';
import { findProduct } from '@/content/catalog';
import { cardOf } from '@/lib/blog/card';
import { blogLabels } from '@/lib/blog/labels';
import { formatDay, relatedTo, type PostView } from '@/lib/blog/view';
import { whatsappLink } from '@/lib/site-config';
import { GuideBlocks } from './GuideBlocks';
import { Inline } from './Inline';
import { PostCard } from './PostCard';
import { PostCover } from './PostCover';

const H2 = 'text-2xl font-bold tracking-tight text-sapphire';

// Every post on the blog is drawn here, a guide or a post of the first format (src/lib/blog/view.ts). The order on the
// page is the template's: topic, title, who and when, the short answer, at a glance, the guide, Hindi, questions,
// sources, who wrote it, what to do next, what to read next.
export function GuideArticle({ view }: { view: PostView }) {
  const { post, guide, topic, language, counterpart } = view;
  const L = blogLabels(language);
  const hi = language === 'hi';
  const pillar = findProduct(topic.pillar.split('/').pop() ?? '');
  const related = relatedTo(view);
  const facts = [
    `${L.by} ${view.author.name}`,
    `${L.published} ${formatDay(post.publishedOn, language)}`,
    ...(view.updatedOn ? [`${L.updated} ${formatDay(view.updatedOn, language)}`] : []),
    ...(view.factsCheckedOn ? [`${L.checked} ${formatDay(view.factsCheckedOn, language)}`] : []),
    L.minutes(view.minutes),
  ];

  return (
    <article lang={hi ? 'hi' : undefined}>
      <div className="border-b border-slate/10 bg-white">
        <Container className="grid grid-cols-1 gap-x-12 gap-y-7 pb-10 pt-8 lg:grid-cols-[minmax(0,1fr)_18rem] lg:pb-14 lg:pt-12 xl:grid-cols-[minmax(0,1fr)_24rem] xl:px-24">
          <div className="flex max-w-3xl flex-col gap-5">
            <div className="flex flex-wrap items-center gap-x-5">
              <Link href={`/blog#topic-${topic.id}`} className="inline-flex min-h-[44px] items-center text-base font-semibold text-royal underline-offset-4 hover:underline">
                {hi ? topic.titleHi : topic.title}
              </Link>
              {counterpart && (
                <Link href={`/blog/${counterpart.slug}`} lang={hi ? 'en' : 'hi'} hrefLang={hi ? 'en-IN' : 'hi-IN'} className="inline-flex min-h-[44px] items-center text-base font-semibold text-royal underline underline-offset-4">
                  {hi ? 'Read in English' : 'हिंदी में पढ़ें'}
                </Link>
              )}
            </div>
            <h1 className={`text-3xl font-extrabold text-sapphire sm:text-[2.5rem] ${hi ? 'leading-[1.5] sm:leading-[1.45]' : 'leading-tight tracking-tight sm:leading-[1.15]'}`}>{post.title}</h1>
            <ul className="flex flex-wrap gap-x-5 gap-y-1 text-base text-slate/80">
              {facts.map((f) => (
                <li key={f}>{f}</li>
              ))}
            </ul>
            <div data-short-answer className="rounded-2xl border border-royal/20 bg-royal/5 p-5 sm:p-6">
              <span className="block text-base font-bold text-royal">{L.answer}</span>
              <p className={`mt-2 text-lg text-slate sm:text-xl ${hi ? 'leading-[1.9] sm:leading-[1.85]' : 'leading-relaxed sm:leading-relaxed'}`}>{post.answerFirst}</p>
            </div>
          </div>
          <div className="self-center">
            <PostCover topic={topic.id} figure={view.cover.figure} label={view.cover.label} size="page" />
          </div>
        </Container>
      </div>

      <Container className="grid grid-cols-1 gap-x-12 gap-y-10 py-10 lg:grid-cols-[minmax(0,1fr)_18rem] lg:py-14 xl:grid-cols-[minmax(0,1fr)_24rem] xl:px-24">
        <div className="flex min-w-0 max-w-3xl flex-col gap-10">
          {view.glance.length > 0 && (
            <section aria-labelledby="at-a-glance">
              <h2 id="at-a-glance" className={H2}>
                {L.glance}
              </h2>
              <dl className="mt-4 divide-y divide-slate/10 border-y border-slate/15">
                {view.glance.map((f) => (
                  <div key={f.label} className="flex flex-col gap-0.5 py-3 sm:flex-row sm:gap-6">
                    <dt className="shrink-0 text-base text-slate/80 sm:w-56">{f.label}</dt>
                    <dd className="text-base font-semibold leading-relaxed text-slate">
                      <Inline text={f.value} sourceWord={L.source} />
                    </dd>
                  </div>
                ))}
              </dl>
            </section>
          )}

          <GuideBlocks blocks={view.blocks} language={language} labels={L} />

          {view.hindiSummary.length > 0 && (
            <section lang="hi" aria-labelledby="hindi-summary" className="rounded-2xl border border-slate/15 bg-white p-5 sm:p-7">
              <h2 id="hindi-summary" className="text-2xl font-bold leading-relaxed text-sapphire">
                {L.hindi}
              </h2>
              <ul className="mt-3 flex list-disc flex-col gap-2 pl-6 text-lg leading-[1.95] text-slate marker:text-sapphire/60">
                {view.hindiSummary.map((p) => (
                  <li key={p} className="pl-1">
                    {p}
                  </li>
                ))}
              </ul>
            </section>
          )}

          {view.faqs.length > 0 && (
            <section aria-labelledby="questions">
              <h2 id="questions" className={H2}>
                {L.faqs}
              </h2>
              <div className="mt-5">
                <FaqBlock items={view.faqs} language={hi ? 'hi' : undefined} />
              </div>
            </section>
          )}

          {view.sources.length > 0 && (
            <section aria-labelledby="sources">
              <h2 id="sources" className={H2}>
                {L.sources}
              </h2>
              <ol className="mt-3 flex list-decimal flex-col gap-1 pl-6 text-base text-slate marker:font-semibold">
                {view.sources.map((s, i) => (
                  <li key={s.url} id={`source-${i + 1}`} className="scroll-mt-24 rounded pl-1 target:bg-royal/10">
                    <SourceLink href={s.url} className="font-medium text-royal underline-offset-4">
                      {s.label}
                    </SourceLink>
                    <span className="block pb-2 text-base text-slate/80">
                      {s.publisher ? `${s.publisher}, ` : ''}
                      {L.readOn} {formatDay(s.checkedOn, language)}
                    </span>
                  </li>
                ))}
              </ol>
            </section>
          )}

          <section aria-label={view.author.name} className="flex flex-col gap-1 border-t border-slate/15 pt-6">
            <p className="text-lg font-bold text-slate">
              {view.author.url ? (
                <a href={view.author.url} rel="author noopener noreferrer" target="_blank" className="underline underline-offset-4">
                  {view.author.name}
                </a>
              ) : (
                view.author.name
              )}
            </p>
            <p className="text-base text-slate/80">{hi ? view.author.roleHi : view.author.role}</p>
            <p className="mt-1 text-base leading-relaxed text-slate">{hi ? view.author.aboutHi : view.author.about}</p>
          </section>

          <section aria-labelledby="next-step" className="flex flex-col items-start gap-3 rounded-2xl border border-slate/15 bg-white p-6 sm:p-7">
            <h2 id="next-step" className="text-xl font-bold leading-snug text-sapphire">
              {guide ? guide.nextStep.title : 'Have a question about your school?'}
            </h2>
            <p className="text-base leading-relaxed text-slate">{guide ? guide.nextStep.text : 'Message us on WhatsApp and we’ll walk you through it.'}</p>
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-1">
              {guide && <Button href={guide.nextStep.href}>{guide.nextStep.label}</Button>}
              {guide ? (
                <a href={whatsappLink(`Hi, I read your guide "${post.title}" and have a question.`)} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-[44px] items-center font-semibold text-royal underline underline-offset-4">
                  {L.ask}
                </a>
              ) : (
                <Button href={whatsappLink(`Hi, I read your post "${post.title}" and had a question.`)}>Ask on WhatsApp</Button>
              )}
            </div>
          </section>
        </div>

        {view.contents.length > 2 && (
          <aside className="hidden lg:block">
            <nav aria-labelledby="contents" className="sticky top-28 flex flex-col gap-2 border-l border-slate/15 pl-5">
              <p id="contents" className="text-base font-bold text-slate">
                {L.contents}
              </p>
              <ul className="flex flex-col">
                {view.contents.map((c) => (
                  <li key={c.id}>
                    <a href={`#${c.id}`} className="block py-1.5 text-base leading-snug text-slate/80 underline-offset-4 hover:text-royal hover:underline">
                      {c.text}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          </aside>
        )}
      </Container>

      <div className="border-t border-slate/10 bg-white">
        <Container className="py-12 lg:py-16 xl:px-24">
          <nav aria-labelledby="read-next" data-blog-cluster={topic.id} className="flex flex-col gap-6">
            <h2 id="read-next" className={H2}>
              {L.related}
            </h2>
            <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {related.map((r) => (
                <li key={r.post.slug}>
                  <PostCard card={cardOf(r)} />
                </li>
              ))}
            </ul>
            <p className="flex flex-wrap gap-x-6 text-base">
              <Link href={`/blog#topic-${topic.id}`} className="inline-flex min-h-[44px] items-center font-semibold text-royal underline underline-offset-4">
                {L.more} {hi ? topic.titleHi : topic.title}
              </Link>
              {pillar && (
                <Link href={topic.pillar} className="inline-flex min-h-[44px] items-center font-semibold text-royal underline underline-offset-4">
                  {pillar.title}
                </Link>
              )}
            </p>
          </nav>
        </Container>
      </div>
    </article>
  );
}

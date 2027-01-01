import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Container } from '@/components/ui/Container';
import { AUDIENCE_LABEL, HINDI_REVIEWED, type HelpArticle, type HelpLang } from '@/content/help/articles';
import { helpDescription, helpLead, publicHelp, publicHelpArticle } from '@/content/help/public';
import { breadcrumbListJsonLd, buildMetadata, howToJsonLd, serializeJsonLd } from '@/lib/seo';

export const dynamicParams = false;

export function generateStaticParams() {
  return publicHelp.map((a) => ({ slug: a.slug }));
}

// The page title carries " | SchoolingRoot" and stays within 60 characters.
const metaTitle = (t: string) => (t.length <= 43 ? t : `${t.slice(0, 42).replace(/\s+\S*$/, '').replace(/[,:;]+$/, '')}…`);

export function generateMetadata({ params }: { params: { slug: string } }) {
  const a = publicHelpArticle(params.slug);
  if (!a) return {};
  return buildMetadata({ path: `/help/${a.slug}`, title: metaTitle(a.title.en), description: helpDescription(a) });
}

const WORDS = { en: { steps: 'Steps', tips: 'Good to know' }, hi: { steps: 'चरण', tips: 'ध्यान रखें' } } as const;

function Guide({ a, lang }: { a: HelpArticle; lang: HelpLang }) {
  return (
    <>
      <h2 className="mt-10 text-2xl font-extrabold tracking-tight text-slate">{WORDS[lang].steps}</h2>
      <ol className="mt-5 space-y-5">
        {a.steps.map((s, i) => (
          <li key={s.en} className="flex gap-4 text-slate">
            <span aria-hidden="true" className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-sapphire text-sm font-bold text-white">
              {i + 1}
            </span>
            <span className="min-w-0 pt-1 leading-relaxed">{s[lang]}</span>
          </li>
        ))}
      </ol>
      {a.tips?.length ? (
        <>
          <h2 className="mt-10 text-2xl font-extrabold tracking-tight text-slate">{WORDS[lang].tips}</h2>
          <ul className="mt-4 list-disc space-y-3 pl-5 leading-relaxed text-slate">
            {a.tips.map((t) => (
              <li key={t.en}>{t[lang]}</li>
            ))}
          </ul>
        </>
      ) : null}
    </>
  );
}

export default function HelpGuidePage({ params }: { params: { slug: string } }) {
  const a = publicHelpArticle(params.slug);
  if (!a) notFound();
  const related = a.related.map(publicHelpArticle).filter((r): r is HelpArticle => Boolean(r));
  return (
    <div className="bg-white">
      <Container reading className="py-12 lg:py-16">
        <span className="text-sm font-bold text-royal">{AUDIENCE_LABEL[a.audience].en}</span>
        <h1 className="mt-2 text-3xl font-extrabold leading-tight tracking-tight text-slate sm:text-4xl">{a.title.en}</h1>
        <p className="mt-4 text-lg leading-relaxed text-slate">{helpLead(a)}</p>
        {a.start && !helpLead(a).includes('start at') ? (
          <div className="mt-3 text-sm text-slate/70">
            In the school app, start at <span className="font-semibold text-slate">{a.start.label.en}</span>.
          </div>
        ) : null}
        <Guide a={a} lang="en" />

        <details lang="hi" className="mt-12 rounded-2xl border border-slate/15 px-5">
          <summary className="flex min-h-[56px] cursor-pointer items-center font-bold text-royal">यही गाइड हिन्दी में पढ़ें</summary>
          <div className="pb-6">
            {HINDI_REVIEWED ? null : <p className="text-sm text-slate/70">यह पहला अनुवाद है, इसकी जाँच अभी बाकी है। बटनों के नाम वही हैं जो स्क्रीन पर दिखते हैं।</p>}
            <p className="mt-4 text-xl font-extrabold text-slate">{a.title.hi}</p>
            <p className="mt-2 leading-relaxed text-slate">{a.summary.hi}</p>
            <Guide a={a} lang="hi" />
          </div>
        </details>

        {related.length ? (
          <nav aria-labelledby="help-related" className="mt-12">
            <h2 id="help-related" className="text-lg font-bold text-slate">
              Related guides
            </h2>
            <ul className="mt-2">
              {related.map((r) => (
                <li key={r.slug}>
                  <Link href={`/help/${r.slug}`} className="inline-flex min-h-[44px] items-center font-semibold text-royal underline-offset-4 hover:underline">
                    {r.title.en}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ) : null}
        <p className="mt-10 border-t border-slate/10 pt-6 text-slate">
          Still stuck?{' '}
          <Link href="/support" className="font-semibold text-royal underline">
            Ask a person on our team
          </Link>
          , or go back to{' '}
          <Link href="/help" className="font-semibold text-royal underline">
            all guides
          </Link>
          .
        </p>
      </Container>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(breadcrumbListJsonLd({ path: `/help/${a.slug}`, title: a.title.en })) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(howToJsonLd({ name: a.title.en, description: a.summary.en, steps: a.steps.map((s, i) => ({ name: `Step ${i + 1}`, text: s.en })) })) }} />
    </div>
  );
}

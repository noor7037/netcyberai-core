import { FaqSection } from '@/components/content/FaqSection';
import { Container } from '@/components/ui/Container';
import { Icon } from '@/components/visual/Icons';
import { ToolCard } from '@/components/free-tools/ToolCard';
import { ToolFinder } from '@/components/free-tools/ToolFinder';
import { TrialCta } from '@/components/free-tools/TrialCta';
import { FREE_TOOLS_FAQS } from '@/content/faqs';
import { FREE_TOOLS_UPDATED, POPULAR_TOOLS, TOOL_GROUPS, findFreeTool, freeTools, listedTools, toolsOfGroup, type FreeTool } from '@/content/free-tools';
import { absoluteUrl, breadcrumbListJsonLd, buildMetadata, pageMeta, serializeJsonLd } from '@/lib/seo';

export const metadata = buildMetadata(pageMeta.freeTools);

const grid = 'grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3';
const popular = POPULAR_TOOLS.map(findFreeTool).filter((t): t is FreeTool => Boolean(t));

// Everything a tool can be found by, its page inside another tool included: a search for "study" finds the bonafide tool.
const findable = listedTools.map((t) => ({
  slug: t.slug,
  text: [t, ...freeTools.filter((o) => o.partOf === t.slug)].flatMap((o) => [o.name, o.menuBlurb, o.title, ...o.keywords]).join(' ').toLowerCase(),
  card: <ToolCard t={t} />,
}));

export default function FreeToolsPage() {
  return (
    <>
      <section aria-labelledby="free-tools-title" className="bg-white">
        <Container className="flex flex-col gap-4 pb-6 pt-10 sm:pt-14">
          <h1 id="free-tools-title" className="max-w-3xl text-3xl font-extrabold tracking-tight text-slate sm:text-5xl">
            Free tools for the school office
          </h1>
          <p className="max-w-2xl text-slate/80 sm:text-lg">
            Make a certificate, a fee receipt, a report card or a form in a few minutes. Each tool opens on a finished example, asks only what it needs, and gives you a clean page to print or send.
          </p>
          <ul className="flex flex-col gap-2 text-sm font-medium text-slate sm:flex-row sm:flex-wrap sm:gap-x-6">
            {['What you type stays in your browser', 'No login and no watermark', 'Your school’s name is typed once, for every tool'].map((x) => (
              <li key={x} className="inline-flex items-center gap-2">
                <Icon name="check" className="h-4 w-4 shrink-0 text-emerald-text" /> {x}
              </li>
            ))}
          </ul>
        </Container>
      </section>

      <section aria-label="The tools" className="bg-white">
        <Container className="pb-16 pt-4">
          <ToolFinder tools={findable}>
            <div className="flex flex-col gap-12">
              <section aria-labelledby="popular-title" className="flex flex-col gap-4">
                <h2 id="popular-title" className="text-2xl font-extrabold text-slate">
                  Used through the year
                </h2>
                <ul className={grid}>
                  {popular.map((t, i) => (
                    <li key={t.slug}>
                      <ToolCard t={t} eager={i < 3} />
                    </li>
                  ))}
                </ul>
              </section>
              {TOOL_GROUPS.map((g) => (
                <section key={g.id} aria-labelledby={`group-${g.id}`} className="flex flex-col gap-4 border-t border-slate/10 pt-10">
                  <div className="flex flex-col gap-1">
                    <h2 id={`group-${g.id}`} className="text-2xl font-extrabold text-slate">
                      {g.title}
                    </h2>
                    <p className="text-slate/80">{g.blurb}</p>
                  </div>
                  <ul className={grid}>
                    {toolsOfGroup(g.id).map((t) => (
                      <li key={t.slug}>
                        <ToolCard t={t} />
                      </li>
                    ))}
                  </ul>
                </section>
              ))}
            </div>
          </ToolFinder>
        </Container>
      </section>

      <section aria-labelledby="privacy-title" className="bg-off-white">
        <Container className="flex flex-col gap-3 py-12">
          <h2 id="privacy-title" className="text-2xl font-extrabold text-slate">
            Where your students’ details go
          </h2>
          <p className="max-w-prose text-slate/80">
            Nowhere. Every tool works inside your browser: the list you paste, the marks and the photos are read on your own computer or phone and are never sent to us. Close the tab and they are gone. Your school’s name, logo and colour are kept in this browser so that you type them once, and you can clear them from any tool.
          </p>
          <p className="text-sm text-slate/80">Last updated {FREE_TOOLS_UPDATED}.</p>
        </Container>
      </section>
      <section className="bg-white">
        <Container className="py-10 sm:py-14">
          <TrialCta />
        </Container>
      </section>
      <FaqSection id="free-tools-faq" items={FREE_TOOLS_FAQS} />

      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(breadcrumbListJsonLd(pageMeta.freeTools)) }} />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: serializeJsonLd({
            '@context': 'https://schema.org',
            '@type': 'ItemList',
            itemListElement: listedTools.map((t, i) => ({ '@type': 'ListItem', position: i + 1, name: t.name, url: absoluteUrl(`/free-tools/${t.slug}`) })),
          }),
        }}
      />
    </>
  );
}

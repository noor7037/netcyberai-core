import { readFileSync } from 'node:fs';
import path from 'node:path';
import { ImageResponse } from 'next/og';
import { products, solutions } from '@/content/catalog';
import { featureDetails } from '@/content/features';
import { freeTools } from '@/content/free-tools';
import { publicHelp } from '@/content/help/public';
import { openChapterPath, openChapters } from '@/content/open-chapters';
import { colors } from '@/lib/design-tokens';
import { renderOgCard } from '@/lib/og-card';
import { ogCards, ogImageSize, pageMeta } from '@/lib/seo';
import { companyName, companyTagline, companyUrl, productName, studentAppName } from '@/lib/site-config';

// Each public page's own share card (C471), 1200×630: its section and its title, drawn at build. /og/pricing is the
// pricing page's card, /og the home page's. Only the pages the site has are drawn (dynamicParams is off), so nobody can
// make this domain show words of their choosing. A blog post keeps its own card (blog/[slug]/opengraph-image.tsx).
export const dynamic = 'force-static';
export const dynamicParams = false;

type Card = { eyebrow: string; title: string };

const SECTION: Readonly<Record<string, string>> = {
  features: 'Feature',
  products: 'Product',
  solutions: 'Solution',
  'free-tools': 'Free tool',
  help: 'Help',
  compare: 'Compare',
  hi: 'हिन्दी',
  security: 'Trust',
};

function cards(): Map<string, Card> {
  const out = new Map<string, Card>();
  const eyebrow = (path: string) => SECTION[path.split('/')[1]] ?? productName;
  for (const m of Object.values(pageMeta)) out.set(m.path, m.path === '/' ? ogCards.site : { eyebrow: eyebrow(m.path), title: m.title });
  for (const p of products) out.set(`/products/${p.slug}`, { eyebrow: 'Product', title: p.title });
  for (const s of solutions) out.set(`/solutions/${s.slug}`, { eyebrow: 'Solution', title: s.title });
  // C533: the feature pages drawn from data (src/content/features).
  for (const f of featureDetails) out.set(`/features/${f.slug}`, { eyebrow: f.audience === 'family' ? 'For families' : 'For schools', title: f.title });
  for (const t of freeTools) out.set(`/free-tools/${t.slug}`, { eyebrow: 'Free tool', title: t.title });
  for (const a of publicHelp) out.set(`/help/${a.slug}`, { eyebrow: 'Help', title: a.title.en });
  for (const c of openChapters) out.set(openChapterPath(c.slug), { eyebrow: studentAppName, title: c.title });
  out.set('/company', { eyebrow: companyName, title: companyTagline });
  return out;
}

const toPath = (segments: string[] | undefined) => (segments?.length ? `/${segments.join('/')}` : '/');

export function generateStaticParams() {
  return [...cards().keys()].map((p) => ({ path: p === '/' ? [] : p.slice(1).split('/') }));
}

function renderCompanyOgCard() {
  const font = (file: string) => readFileSync(path.join(process.cwd(), 'public/fonts', file));
  const markSvg = readFileSync(path.join(process.cwd(), 'public/brand/netcyberai-mark.svg'), 'utf8');
  const markUri = `data:image/svg+xml;base64,${Buffer.from(markSvg).toString('base64')}`;

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '56px 72px',
          backgroundColor: colors.midnight,
          fontFamily: 'Brand',
          color: colors.offWhite,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center' }}>
          {/* eslint-disable-next-line @next/next/no-img-element -- rendered into static PNG */}
          <img alt="" width={88} height={88} src={markUri} />
          <div style={{ display: 'flex', fontSize: 44, fontWeight: 700, marginLeft: 20, letterSpacing: -1 }}>
            {companyName}
          </div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <div style={{ fontSize: 24, letterSpacing: 2, textTransform: 'uppercase', marginBottom: 18, color: colors.cyan }}>
            {companyTagline}
          </div>
          <div style={{ fontSize: 56, fontWeight: 700, lineHeight: 1.15 }}>
            AI products for schools, and IT solutions for businesses.
          </div>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', fontSize: 22 }}>
          <div style={{ display: 'flex', opacity: 0.85 }}>{`Maker of ${productName}`}</div>
          <div style={{ display: 'flex', opacity: 0.85 }}>{companyUrl.replace(/^https?:\/\/(www\.)?/, '')}</div>
        </div>
      </div>
    ),
    {
      ...ogImageSize,
      fonts: [
        { name: 'Brand', data: font('NotoSansDevanagari-Regular.ttf'), weight: 400, style: 'normal' },
        { name: 'Brand', data: font('NotoSansDevanagari-Bold.ttf'), weight: 700, style: 'normal' },
      ],
    }
  );
}

export function GET(_req: Request, { params }: { params: { path?: string[] } }) {
  const key = toPath(params.path);
  if (key === '/company') return renderCompanyOgCard();
  const card = cards().get(key);
  if (!card) return new Response('Not found', { status: 404 });
  return renderOgCard(card);
}

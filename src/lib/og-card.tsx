import { readFileSync } from 'node:fs';
import path from 'node:path';
import { ImageResponse } from 'next/og';
import { colors } from './design-tokens';
import { ogImageSize } from './seo';
import { brandSlogan, brandTagline, siteUrl } from './site-config';

// The SR mark for the share card (C601). The soft inner shading is left out: the card renderer draws a blurred,
// clipped layer as hard dark blocks (the same reason the app icon tile has none).
function markUri(): string {
  const svg = readFileSync(path.join(process.cwd(), 'public/brand/schoolingroot-mark.svg'), 'utf8').replace(
    /\s*<g clip-path="url\(#clip[SR]\)"[\s\S]*?<\/g>/g,
    '',
  );
  return `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`;
}

// The repo's own face in two weights (OFL, public/fonts), so the name and the title are bold; the renderer's built-in
// face has one weight only.
const font = (file: string) => readFileSync(path.join(process.cwd(), 'public/fonts', file));

export function renderOgCard({ eyebrow, title }: { eyebrow: string; title: string }) {
  const titleSize = title.length > 70 ? 50 : title.length > 45 ? 58 : 66;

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
          {/* eslint-disable-next-line @next/next/no-img-element -- drawn into a PNG, not served as a page image */}
          <img alt="" width={96} height={88} src={markUri()} />
          <div style={{ display: 'flex', flexDirection: 'column', marginLeft: 20 }}>
            <div style={{ display: 'flex', fontSize: 44, fontWeight: 700, letterSpacing: -1 }}>
              Schooling<span style={{ color: colors.leaf }}>Root</span>
            </div>
            <div style={{ fontSize: 18, letterSpacing: 6, opacity: 0.75 }}>BY NETCYBERAI</div>
          </div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <div style={{ fontSize: 24, letterSpacing: 2, textTransform: 'uppercase', marginBottom: 18, color: colors.cyan }}>{eyebrow}</div>
          <div style={{ fontSize: titleSize, fontWeight: 700, lineHeight: 1.15 }}>{title}</div>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', fontSize: 22 }}>
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <div style={{ fontWeight: 700 }}>{brandTagline}</div>
            <div style={{ opacity: 0.8 }}>{brandSlogan}</div>
          </div>
          <div style={{ opacity: 0.85 }}>{siteUrl.replace(/^https?:\/\/(www\.)?/, '')}</div>
        </div>
      </div>
    ),
    { ...ogImageSize, fonts: [
        { name: 'Brand', data: font('NotoSansDevanagari-Regular.ttf'), weight: 400, style: 'normal' },
        { name: 'Brand', data: font('NotoSansDevanagari-Bold.ttf'), weight: 700, style: 'normal' },
      ] },
  );
}

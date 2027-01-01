import { readFileSync } from 'node:fs';
import path from 'node:path';
import { ImageResponse } from 'next/og';
import type { BlogTopicId } from '@/content/contract';
import { colors } from '@/lib/design-tokens';
import { ogImageSize } from '@/lib/seo';
import { siteUrl } from '@/lib/site-config';
import { MOTIFS, MOTIF_STYLE } from './motifs';
import { hasDevanagari, shapedTextImage } from './shaped-text';
import type { PostView } from './view';

const font = (file: string) => readFileSync(path.join(process.cwd(), 'public/fonts', file));

// The topic's motif as a picture: the card renderer takes an image, not drawn lines.
function motifUri(topic: BlogTopicId): string {
  const paths = MOTIFS[topic]
    .map(({ d, role }) => {
      const s = MOTIF_STYLE[role];
      return `<path d="${d}" fill="${s.fill}" stroke="${s.stroke}" opacity="${s.opacity}"/>`;
    })
    .join('');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" stroke-width="5" stroke-linecap="round" stroke-linejoin="round">${paths}</svg>`;
  return `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`;
}

// The picture a shared link shows: the post's own cover (src/components/blog/PostCover.tsx) at 1200 by 630, with its
// title, because a shared card stands without the page.
export function renderBlogCover(view: PostView) {
  const title = view.post.title;
  const textWidth = 700;
  const size = title.length > 50 ? 54 : 62;
  const words = (text: string, fontSize: number, color: string) => {
    if (!hasDevanagari(text)) return <div style={{ display: 'flex', fontSize, fontWeight: 700, lineHeight: 1.16, color }}>{text}</div>;
    const img = shapedTextImage(text, { size: fontSize, width: textWidth, color });
    // eslint-disable-next-line @next/next/no-img-element -- drawn into a PNG, not served as a page image
    return <img alt="" width={img.width} height={img.height} src={img.uri} />;
  };

  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', backgroundColor: colors.offWhite, fontFamily: 'Brand', color: colors.sapphire }}>
        <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', width: textWidth + 72, padding: '60px 0 56px 72px' }}>
          <div style={{ display: 'flex' }}>{words(view.language === 'hi' ? view.topic.titleHi : view.topic.title, 28, colors.royal)}</div>
          <div style={{ display: 'flex' }}>{words(title, size, colors.sapphire)}</div>
          <div style={{ display: 'flex', fontSize: 30, fontWeight: 700 }}>
            Schooling<span style={{ color: colors.emerald }}>Root</span>
            <span style={{ marginLeft: 20, fontSize: 26, fontWeight: 400, color: colors.slate }}>{siteUrl.replace(/^https?:\/\/(www\.)?/, '')}</span>
          </div>
        </div>
        <div style={{ display: 'flex', flex: 1, flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '0 40px' }}>
          {/* eslint-disable-next-line @next/next/no-img-element -- drawn into a PNG, not served as a page image */}
          <img alt="" width={270} height={270} src={motifUri(view.topic.id)} />
          {!hasDevanagari(view.cover.figure) && <div style={{ display: 'flex', marginTop: 20, fontSize: 60, fontWeight: 700 }}>{view.cover.figure}</div>}
          {!hasDevanagari(view.cover.label) && <div style={{ display: 'flex', fontSize: 26, color: colors.slate, textAlign: 'center' }}>{view.cover.label}</div>}
        </div>
      </div>
    ),
    {
      ...ogImageSize,
      fonts: [
        { name: 'Brand', data: font('NotoSansDevanagari-Regular.ttf'), weight: 400, style: 'normal' },
        { name: 'Brand', data: font('NotoSansDevanagari-Bold.ttf'), weight: 700, style: 'normal' },
      ],
    },
  );
}

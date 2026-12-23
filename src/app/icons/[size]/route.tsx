import { readFileSync } from 'node:fs';
import path from 'node:path';
import { ImageResponse } from 'next/og';
import { APPS, ICON_SIZES, iconParams, parseIcon, withoutTile } from '@/lib/brand/app-icons';

// Each app's home-screen icon (C143, C600), drawn from its own artwork in public/brand:
//   /icons/192, /icons/512, /icons/maskable                SchoolingRoot (school app, Control)
//   /icons/teacher-192, -512, -maskable                    TeacherRoot
//   /icons/topper-192, -512, -maskable                     TopperRoot (students and parents)
// "any" icons are the founder's rounded tile as drawn. "maskable" drops the tile's own rounded square and rim and
// fills the whole square with the tile colour, with the art inside the safe zone that Android's icon shapes keep.
export const dynamic = 'force-static';

export function generateStaticParams() {
  return iconParams();
}

export function GET(_req: Request, { params }: { params: { size: string } }) {
  const icon = parseIcon(params.size);
  if (!icon) return new Response('Not found', { status: 404 });
  const { file, fill } = APPS[icon.app];
  const { px, mask } = ICON_SIZES[icon.size];
  const raw = readFileSync(path.join(process.cwd(), 'public/brand', file), 'utf8');
  const svg = mask ? withoutTile(raw) : raw;
  const inner = mask ? Math.round(px * 0.8) : px;
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: mask ? fill : 'transparent' }}>
        {/* eslint-disable-next-line @next/next/no-img-element -- drawn into a PNG, not served as a page image */}
        <img alt="" width={inner} height={inner} src={`data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`} />
      </div>
    ),
    { width: px, height: px }
  );
}

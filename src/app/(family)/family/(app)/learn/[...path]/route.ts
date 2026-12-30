import { createHash } from 'node:crypto';
import { readFile, realpath } from 'node:fs/promises';
import path from 'node:path';
import { gunzipSync } from 'node:zlib';
import { NextRequest, NextResponse } from 'next/server';
import { LEARN_TYPES, allowedLearnFile, learnCacheControl, sameTag } from '@/lib/family/learn-files';
import { isCurrentVersion, readerAssets, versionReaderPage } from '@/lib/family/reader-assets';
import { familyClaims } from '@/lib/family/db';
import { chapterOfFile, heldBack, leaveOutKept } from '@/lib/family/held-back';
import { packedSource } from '@/lib/family/packed-files';
import { requireFamily } from '@/lib/family/request';

// The chapter reader and its labs (reader/, labs/), served to a signed-in family only (founder, 9 Nov 2026). The two
// folders are plain files that load each other by relative paths (the reader frames ../labs/index.html), so they are
// served side by side under /family/learn/. Only the files a child's page needs: the pages, their scripts and styles,
// the chapter and lab data, and the images; never the checker scripts, the contracts or the smoke page.
// The middleware already sends a request without a family session to sign-in; this route checks again itself.

const ROOT = process.cwd();
export async function GET(req: NextRequest, { params }: { params: { path: string[] } }) {
  const guard = await requireFamily(req);
  if (guard.error) return guard.error;
  const rel = allowedLearnFile(params.path ?? []);
  if (!rel) return new NextResponse('Not found', { status: 404 });
  const type = LEARN_TYPES[path.extname(rel).toLowerCase()];
  if (!type) return new NextResponse('Not found', { status: 404 });
  try {
    // The real file must still be inside reader/ or labs/ (no link out of them). C660: on a deployment a data file is
    // there only as its packed copy, which is unpacked here, so the phone gets the same bytes as before.
    const { real, packed } = await packedSource(path.join(ROOT, rel), realpath, ROOT);
    const top = rel.startsWith('reader/') ? 'reader' : 'labs';
    const base = await realpath(packed ? path.join(ROOT, 'packed', top) : path.join(ROOT, top));
    if (!real.startsWith(path.join(base, path.sep))) return new NextResponse('Not found', { status: 404 });
    // C657: the reader's page names its script and style by their own tags, so the phone keeps them until they change.
    const raw = packed ? gunzipSync(await readFile(real)) : await readFile(real);
    // C679: a chapter a school is testing on is sent without its second test's questions.
    const chapter = chapterOfFile(rel);
    const held = chapter !== null && (await heldBack(familyClaims(guard.session), chapter));
    const body = rel === 'reader/index.html' ? Buffer.from(versionReaderPage(raw.toString('utf8'), readerAssets())) : held ? leaveOutKept(raw) : raw;
    const versioned = isCurrentVersion(rel, req.nextUrl.searchParams.get('v'));
    // A tag of the file's own bytes (W24): a browser asks again on every load and gets "not changed" (no body) while the
    // file is the same, so a new reader or lab reaches every phone at once, with no version number to remember.
    const etag = `"${createHash('sha1').update(body).digest('base64url')}"`;
    const headers = {
      'Content-Type': type,
      ETag: etag,
      // Pictures keep a week (their names change with their content); see learnCacheControl for the rest.
      'Cache-Control': learnCacheControl(rel, versioned),
      'X-Robots-Tag': 'noindex',
    };
    if (sameTag(req.headers.get('if-none-match'), etag)) return new NextResponse(null, { status: 304, headers });
    return new NextResponse(body, { headers });
  } catch {
    return new NextResponse('Not found', { status: 404 });
  }
}

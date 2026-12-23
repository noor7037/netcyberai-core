import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import type { Book, BookChapter } from './books';

// C657: the chapter reader opens at once. Its script and style are named by their own bytes (`reader.js?v=<tag>`), so a
// phone keeps them for a year and never asks again until they change; the learn route writes the same names into the
// reader's page. The book page asks for the script, the style and the chapter's data while the reader's page is still
// on its way, and the Study page fetches the script and style ahead (which also wakes the learn route), so a tap on a
// chapter waits for none of them in turn. Read once per server; a file that cannot be read leaves the old names (the
// reader still opens, only without the head start).

const LEARN = '/family/learn/reader/';
const tags = new Map<string, string | null>();

// The tag of a reader file's bytes: the first twelve characters of its hash, as in an address.
export function fileTag(body: Buffer | string): string {
  return createHash('sha1').update(body).digest('base64url').slice(0, 12);
}

function tagOf(name: 'reader.js' | 'reader.css'): string | null {
  if (!tags.has(name)) {
    try {
      tags.set(name, fileTag(readFileSync(path.join(process.cwd(), 'reader', name))));
    } catch {
      tags.set(name, null);
    }
  }
  return tags.get(name) ?? null;
}

export type ReaderAssets = { js: string; css: string };

// The reader's script and style by their versioned addresses, or null when either file cannot be read here.
export function readerAssets(): ReaderAssets | null {
  const js = tagOf('reader.js');
  const css = tagOf('reader.css');
  return js && css ? { js: `${LEARN}reader.js?v=${js}`, css: `${LEARN}reader.css?v=${css}` } : null;
}

// The reader's page with its script and style named by their tags (the page's own names are replaced; nothing else).
export function versionReaderPage(html: string, assets: ReaderAssets | null): string {
  if (!assets) return html;
  return html.replace(/(["'])reader\.(js|css)\?v=[A-Za-z0-9_-]+\1/g, (_m, q: string, kind: string) => `${q}${(kind === 'js' ? assets.js : assets.css).slice(LEARN.length)}${q}`);
}

// Whether a request for the reader's script or style names its current tag (only then may the phone keep it for good).
export function isCurrentVersion(rel: string, v: string | null): boolean {
  if (!v) return false;
  if (rel === 'reader/reader.js') return v === tagOf('reader.js');
  if (rel === 'reader/reader.css') return v === tagOf('reader.css');
  return false;
}

// The files a chapter needs before it shows: the book's list of chapters and the chapter itself.
export function chapterData(book: Book, chapter: BookChapter): string[] {
  return [`${LEARN}content/${book.folder}/index.json`, `${LEARN}content/${book.folder}/${chapter.key}.json`];
}

import { readFileSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { gunzipSync } from 'node:zlib';

// C660: a deployment carries the reader's and the labs' data only as packed copies (packed/<file>.gz, written by
// scripts/pack_content.mjs before the build), so the server functions stay inside the hosting plan's limits. The
// plain file is read when it is there (development, tests, a fresh edit); the packed copy only when it is not.

const missing = (err: unknown) => (err as { code?: string }).code === 'ENOENT';

// Where the packed copy of a file under `root` lives.
export function packedCopy(file: string, root = process.cwd()): string {
  return path.join(root, 'packed', `${path.relative(root, file)}.gz`);
}

export async function readPacked(file: string, root = process.cwd()): Promise<Buffer> {
  try {
    return await readFile(file);
  } catch (err) {
    if (!missing(err)) throw err;
  }
  return gunzipSync(await readFile(packedCopy(file, root)));
}

export function readPackedSync(file: string, root = process.cwd()): Buffer {
  try {
    return readFileSync(file);
  } catch (err) {
    if (!missing(err)) throw err;
  }
  return gunzipSync(readFileSync(packedCopy(file, root)));
}

// The file on disk that holds `file`: itself, else its packed copy. For a check that the real path stays in a folder.
export async function packedSource(file: string, resolve: (p: string) => Promise<string>, root = process.cwd()): Promise<{ real: string; packed: boolean }> {
  try {
    return { real: await resolve(file), packed: false };
  } catch (err) {
    if (!missing(err)) throw err;
  }
  return { real: await resolve(packedCopy(file, root)), packed: true };
}

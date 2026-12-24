import { mkdtempSync, mkdirSync, realpathSync, rmSync, writeFileSync } from 'fs';
import { realpath } from 'fs/promises';
import { tmpdir } from 'os';
import path from 'path';
import { gzipSync } from 'zlib';
import { afterAll, describe, expect, it } from 'vitest';
import { packedCopy, packedSource, readPacked, readPackedSync } from '@/lib/family/packed-files';

// C660: a deployment holds the reader's and the labs' data only as packed/<file>.gz; development and tests the plain file.
describe('packed lesson data', () => {
  const dir = realpathSync(mkdtempSync(path.join(tmpdir(), 'packed-')));
  afterAll(() => rmSync(dir, { recursive: true, force: true }));
  const body = JSON.stringify({ title: { en: 'Light', hi: 'प्रकाश' } });
  mkdirSync(path.join(dir, 'reader', 'content', 'c10'), { recursive: true });
  mkdirSync(path.join(dir, 'packed', 'reader', 'content', 'c10'), { recursive: true });
  const at = (name: string) => path.join(dir, 'reader', 'content', 'c10', name);
  const both = at('both.json');
  writeFileSync(both, body);
  writeFileSync(packedCopy(both, dir), gzipSync(JSON.stringify({ stale: true })));
  const only = at('only.json');
  writeFileSync(packedCopy(only, dir), gzipSync(body));
  const none = at('none.json');

  it('keeps the packed copy in its own folder, mirroring the plain path', () => {
    expect(packedCopy(only, dir)).toBe(path.join(dir, 'packed', 'reader', 'content', 'c10', 'only.json.gz'));
  });

  it('reads the plain file when it is there, so a fresh edit wins over an old packed copy', async () => {
    expect((await readPacked(both, dir)).toString('utf8')).toBe(body);
    expect(readPackedSync(both, dir).toString('utf8')).toBe(body);
    expect(await packedSource(both, realpath, dir)).toEqual({ real: both, packed: false });
  });

  it('unpacks the packed copy when only it is there, to the same bytes, Hindi included', async () => {
    expect((await readPacked(only, dir)).toString('utf8')).toBe(body);
    expect(readPackedSync(only, dir).toString('utf8')).toBe(body);
    expect(await packedSource(only, realpath, dir)).toEqual({ real: packedCopy(only, dir), packed: true });
  });

  it('fails as a missing file when neither is there', async () => {
    await expect(readPacked(none, dir)).rejects.toMatchObject({ code: 'ENOENT' });
    expect(() => readPackedSync(none, dir)).toThrow();
    await expect(packedSource(none, realpath, dir)).rejects.toMatchObject({ code: 'ENOENT' });
  });
});

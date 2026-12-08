import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { APPS, iconParams, parseIcon, schoolManifestFor, withoutTile } from '@/lib/brand/app-icons';

const root = process.cwd();
const manifest = (f: string) => JSON.parse(readFileSync(path.join(root, 'public', f), 'utf8')) as { name: string; id: string; icons: { src: string }[] };

describe('app icons (C600)', () => {
  it('draws three sizes for each of the three apps, the school app at the old addresses', () => {
    const sizes = iconParams().map((p) => p.size);
    expect(sizes).toHaveLength(9);
    expect(sizes).toEqual(expect.arrayContaining(['192', '512', 'maskable', 'teacher-192', 'teacher-maskable', 'topper-512']));
  });

  it('reads an icon address and refuses anything else', () => {
    expect(parseIcon('192')).toEqual({ app: 'school', size: '192' });
    expect(parseIcon('topper-maskable')).toEqual({ app: 'topper', size: 'maskable' });
    for (const bad of ['school-192', 'parent-192', 'teacher-64', '', '-192']) expect(parseIcon(bad)).toBeNull();
  });

  it('every app has its artwork on disk, and a maskable icon drops the tile and its rim', () => {
    for (const { file } of Object.values(APPS)) {
      const svg = readFileSync(path.join(root, 'public/brand', file), 'utf8');
      expect(svg).toContain('rx="124"');
      expect(withoutTile(svg)).not.toContain('rx="124"');
    }
  });

  it('names each installable app and points it at icons that exist', () => {
    const names: Record<string, string> = {
      'school.webmanifest': 'SchoolingRoot',
      'teacher.webmanifest': 'TeacherRoot',
      'family.webmanifest': 'TopperRoot',
      'parent.webmanifest': 'TopperRoot Parent',
      'control.webmanifest': 'SchoolingRoot Control',
    };
    for (const [file, name] of Object.entries(names)) {
      const m = manifest(file);
      expect(m.name).toBe(name);
      for (const icon of m.icons) expect(parseIcon(icon.src.replace('/icons/', ''))).not.toBeNull();
    }
  });

  it('a teacher installs the school app as TeacherRoot; it stays one app with the school app', () => {
    expect(schoolManifestFor('teacher')).toBe('/teacher.webmanifest');
    for (const role of ['principal', 'school_admin', 'accountant', null, undefined]) expect(schoolManifestFor(role)).toBe('/school.webmanifest');
    expect(manifest('teacher.webmanifest').id).toBe(manifest('school.webmanifest').id);
  });

  it('the Android app is TopperRoot', () => {
    expect(JSON.parse(readFileSync(path.join(root, 'capacitor.config.json'), 'utf8')).appName).toBe('TopperRoot');
    expect(readFileSync(path.join(root, 'android/app/src/main/res/values/strings.xml'), 'utf8')).toContain('>TopperRoot<');
    expect(existsSync(path.join(root, 'public/brand/schoolingroot-mark.svg'))).toBe(true);
  });
});

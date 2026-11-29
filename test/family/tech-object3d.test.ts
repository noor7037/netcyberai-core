import { describe, expect, it } from 'vitest';
import type * as THREE from 'three';
import { TECH_OBJECTS } from '@/lib/family/tech/objects';
import { TECH_BUILDERS, buildObject3D, hasObject3D } from '@/lib/family/tech/object3d';
import { BUILD_A } from '@/lib/family/tech/object3d/build-a';

// The Tech Lab 3D objects (C559): every builder that exists covers every part of its object, names no other part, and
// stays small enough for a phone.
function partsOf(g: THREE.Group): { parts: Set<string>; meshes: number } {
  const parts = new Set<string>();
  let meshes = 0;
  g.traverse((o) => {
    if (!(o as THREE.Mesh).isMesh) return;
    meshes += 1;
    if (typeof o.userData.part === 'string') parts.add(o.userData.part);
  });
  return { parts, meshes };
}

describe('Tech Lab 3D objects', () => {
  const ids = Object.keys(TECH_BUILDERS);

  it('has builders only for real objects, and part a builds all eight of its objects', () => {
    for (const id of ids) expect(TECH_OBJECTS[id], id).toBeDefined();
    expect(Object.keys(BUILD_A).sort()).toEqual(['desktop-tower', 'keyboard', 'laptop', 'monitor', 'mouse', 'router', 'server-rack', 'smartphone']);
  });

  it.each(ids)('%s: meshes cover every part id and name no other', (id) => {
    const g = buildObject3D(id);
    expect(g).not.toBeNull();
    const { parts, meshes } = partsOf(g!);
    const want = TECH_OBJECTS[id].parts.map((p) => p.id);
    for (const p of want) expect(parts.has(p), `${id} lacks ${p}`).toBe(true);
    for (const p of parts) expect(want.includes(p), `${id} names unknown part ${p}`).toBe(true);
    expect(meshes).toBeLessThanOrEqual(1500);
  });

  it.each(ids)('%s: largest side is about 2 units, centred', async (id) => {
    const THREE = await import('three');
    const g = buildObject3D(id)!;
    g.updateMatrixWorld(true);
    const b = new THREE.Box3().setFromObject(g);
    const s = b.getSize(new THREE.Vector3());
    expect(Math.max(s.x, s.y, s.z)).toBeGreaterThanOrEqual(1.2);
    expect(Math.max(s.x, s.y, s.z)).toBeLessThanOrEqual(3);
    expect(b.getCenter(new THREE.Vector3()).length()).toBeLessThan(0.5);
  });

  it('index exports agree', () => {
    expect(hasObject3D('keyboard')).toBe(true);
    expect(hasObject3D('no-such-object')).toBe(false);
    expect(buildObject3D('no-such-object')).toBeNull();
    expect(buildObject3D('mouse')!.children.length).toBeGreaterThan(0);
  });
});

describe('the real photos (C559)', () => {
  it('each is a local file under a free licence that allows any use, with its author and source credited', async () => {
    const { existsSync, statSync } = await import('node:fs');
    const { TECH_PHOTOS } = await import('@/lib/family/tech/photos');
    const { TECH_OBJECTS } = await import('@/lib/family/tech/objects');
    expect(Object.keys(TECH_PHOTOS).length).toBeGreaterThanOrEqual(25);
    for (const [id, photo] of Object.entries(TECH_PHOTOS)) {
      expect(TECH_OBJECTS[id], id).toBeDefined();
      const path = `public/family/tech/photos/${photo.file}`;
      expect(existsSync(path), id).toBe(true);
      expect(statSync(path).size, id).toBeLessThan(160_000);
      expect(photo.licence, id).toMatch(/^(CC0|Public domain|CC BY(-SA)? \d\.\d)/i);
      expect(photo.licence, id).not.toMatch(/NC|ND/);
      expect(photo.author.trim().length, id).toBeGreaterThan(0);
      expect(photo.sourceUrl, id).toMatch(/^https:\/\/commons\.wikimedia\.org\//);
      expect(photo.licenceUrl, id).toMatch(/^https:\/\//);
    }
  });
});

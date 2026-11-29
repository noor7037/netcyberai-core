import * as THREE from 'three';
import { BUILD_A } from './build-a';
import { BUILD_B } from './build-b';
import { BUILD_C } from './build-c';

// The Tech Lab 3D objects (C559): one builder per object id in ../objects.ts. This module pulls in three.js, so only
// the lazy 3D view chunk (src/components/family/tech/object3d-view.ts) and the tests import it.
export const TECH_BUILDERS: Record<string, (g: THREE.Group) => void> = { ...BUILD_A, ...BUILD_B, ...BUILD_C };

export function hasObject3D(id: string): boolean {
  return Object.prototype.hasOwnProperty.call(TECH_BUILDERS, id);
}

// The object as a group of meshes (every part mesh carries userData.part), or null when it has no 3D model yet.
export function buildObject3D(id: string): THREE.Group | null {
  if (!hasObject3D(id)) return null;
  const g = new THREE.Group();
  g.name = id;
  TECH_BUILDERS[id](g);
  return g;
}

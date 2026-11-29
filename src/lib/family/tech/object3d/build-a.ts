import type * as THREE from 'three';
// 3D builders, part a (C559). See ./contract in docs: each builder fills the group with meshes; every mesh that is a part
// carries userData.part = the part id from ../objects.ts.
export const BUILD_A: Record<string, (g: THREE.Group) => void> = {};

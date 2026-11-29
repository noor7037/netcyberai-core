import type * as THREE from 'three';
// 3D builders, part c (C559). See ./contract in docs: each builder fills the group with meshes; every mesh that is a part
// carries userData.part = the part id from ../objects.ts.
export const BUILD_C: Record<string, (g: THREE.Group) => void> = {};

import type * as THREE from 'three';
// 3D builders, part b (C559). See ./contract in docs: each builder fills the group with meshes; every mesh that is a part
// carries userData.part = the part id from ../objects.ts.
export const BUILD_B: Record<string, (g: THREE.Group) => void> = {};

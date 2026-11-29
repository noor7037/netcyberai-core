// Shared helpers for the Tech Lab 3D objects (C559). Plain three.js primitives with real-world colours; every part mesh
// carries userData.part (the part id in ../objects.ts) so the viewer can light it and the child can tap it.
import * as THREE from 'three';

export type Pose = { at?: [number, number, number]; rot?: [number, number, number]; scale?: [number, number, number] };
export type Finish = { color: string; metal?: number; rough?: number; emissive?: string };

const cache = new Map<string, THREE.MeshStandardMaterial>();
// One material per finish; the viewer clones a part's material before lighting it, so sharing is safe.
export function mat(f: Finish | string): THREE.MeshStandardMaterial {
  const finish = typeof f === 'string' ? { color: f } : f;
  const key = JSON.stringify(finish);
  let m = cache.get(key);
  if (!m) {
    m = new THREE.MeshStandardMaterial({ color: finish.color, metalness: finish.metal ?? 0.1, roughness: finish.rough ?? 0.6 });
    if (finish.emissive) m.emissive = new THREE.Color(finish.emissive);
    cache.set(key, m);
  }
  return m;
}

// Adds a mesh to `g`. `part` null = decoration (cannot be tapped or lit).
export function put(g: THREE.Object3D, part: string | null, geo: THREE.BufferGeometry, finish: Finish | string, pose: Pose = {}): THREE.Mesh {
  const m = new THREE.Mesh(geo, mat(finish));
  if (pose.at) m.position.set(...pose.at);
  if (pose.rot) m.rotation.set(...pose.rot);
  if (pose.scale) m.scale.set(...pose.scale);
  if (part) {
    m.userData.part = part;
    m.name = part;
  }
  g.add(m);
  return m;
}

export const box = (x: number, y: number, z: number) => new THREE.BoxGeometry(x, y, z);
export const cyl = (r: number, h: number, seg = 32) => new THREE.CylinderGeometry(r, r, h, seg);
export const cone = (r1: number, r2: number, h: number, seg = 32) => new THREE.CylinderGeometry(r1, r2, h, seg);
export const sphere = (r: number, w = 32, h = 20) => new THREE.SphereGeometry(r, w, h);
export const torus = (r: number, t: number) => new THREE.TorusGeometry(r, t, 16, 64);
export const capsule = (r: number, l: number) => new THREE.CapsuleGeometry(r, l, 8, 16);
// A box with rounded vertical edges (phones, speakers, monitors), extruded along Z, centred.
export function rounded(w: number, h: number, d: number, r: number): THREE.BufferGeometry {
  const s = new THREE.Shape();
  const x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h);
  s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  const geo = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 8 });
  geo.translate(0, 0, -d / 2);
  return geo;
}
export const tube = (pts: [number, number, number][], r: number) =>
  new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), Math.max(24, pts.length * 12), r, 8, false);

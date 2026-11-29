import * as THREE from 'three';
import { box, capsule, cyl, put, rounded, tube, type Finish } from './kit';

// 3D builders, part a (C559): keyboard, mouse, monitor, laptop, desktop tower, smartphone, Wi-Fi router, server rack.
// Each fills the group with meshes; every mesh that is a part carries userData.part = the part id from ../objects-*.ts.
// Plain primitives in real-world colours, no text or logos. Largest side about 2 units, centred, up +Y, the face a child
// should see first toward +Z. A mesh with userData.blink is a status light the viewer may blink.

type V3 = [number, number, number];

const BLACK: Finish = { color: '#16181c', rough: 0.8 };
const KEYCAP: Finish = { color: '#2a2d33', rough: 0.65 };
const GLASS: Finish = { color: '#0b1220', rough: 0.15, metal: 0.1 };
const ALU: Finish = { color: '#b3b8bf', metal: 0.7, rough: 0.35 };
const GOLD: Finish = { color: '#d4a937', metal: 0.9, rough: 0.3 };
const HOLE: Finish = { color: '#050505', rough: 0.9 };
const PCB: Finish = { color: '#1e6b3a', rough: 0.7 };
const GREEN_LED: Finish = { color: '#3ddc84', emissive: '#22c55e', rough: 0.3 };
const BLUE_LED: Finish = { color: '#4cc3ff', emissive: '#1d8fe0', rough: 0.3 };
const AMBER_LED: Finish = { color: '#ffb347', emissive: '#f5820b', rough: 0.3 };

// A lit screen: its own material, so the room's reflection does not wash out the picture.
function screen(m: THREE.Mesh): void {
  const own = (m.material as THREE.MeshStandardMaterial).clone();
  own.roughness = 0.55;
  own.metalness = 0;
  m.material = own;
}

// Scales and centres the model so its largest side is 2 units.
function fit(g: THREE.Group, inner: THREE.Object3D): void {
  g.add(inner);
  inner.updateMatrixWorld(true);
  const b = new THREE.Box3().setFromObject(inner);
  const size = b.getSize(new THREE.Vector3());
  const k = 2 / Math.max(size.x, size.y, size.z, 1e-6);
  const c = b.getCenter(new THREE.Vector3());
  inner.scale.multiplyScalar(k);
  inner.position.sub(c.multiplyScalar(k));
}

// A keycap: a square frustum (flat shaded), w × d on the top plate.
function keycap(w: number, d: number, h: number): THREE.BufferGeometry {
  const geo = new THREE.CylinderGeometry(0.39, 0.5, 1, 4, 1).toNonIndexed();
  geo.rotateY(Math.PI / 4);
  geo.scale(w / 0.7071, h, d / 0.7071);
  geo.computeVertexNormals();
  return geo;
}

// A small round light facing +Z (or the given rotation).
function led(g: THREE.Object3D, part: string | null, at: V3, finish: Finish, r = 0.012, blink?: number, rot: V3 = [Math.PI / 2, 0, 0]): THREE.Mesh {
  const m = put(g, part, cyl(r, 0.008, 12), finish, { at, rot });
  if (blink !== undefined) m.userData.blink = blink;
  return m;
}

// A row of keys described as [part, width in key units, gap before in key units].
type Key = [string | null, number, number?];

function keyboard(g: THREE.Group): void {
  const k = new THREE.Group();
  const u = 0.083;
  const cols = 23;
  const x0 = (-cols * u) / 2;
  const rowZ = (r: number) => -((5 + 0.35) * u) / 2 + r * u + (r > 0 ? 0.35 * u : 0);
  const cap = (part: string | null, c: number, w: number, r: number, depthRows = 1) => {
    const z = depthRows === 1 ? rowZ(r) : (rowZ(r) + rowZ(r + depthRows - 1)) / 2;
    const d = depthRows * u - 0.014;
    put(k, part, keycap(w * u - 0.014, d, 0.042), KEYCAP, { at: [x0 + (c + w / 2) * u, 0.045, z] });
  };
  const row = (r: number, start: number, keys: Key[]) => {
    let c = start;
    for (const [part, w, gap] of keys) {
      c += gap ?? 0;
      cap(part, c, w, r);
      c += w;
    }
  };
  const n = (part: string | null, count: number, w = 1): Key[] => Array.from({ length: count }, () => [part, w] as Key);
  // Main block (15 units wide).
  row(0, 0, [['esc', 1], ...n('function-row', 4).map((key, i) => (i === 0 ? ([key[0], 1, 1] as Key) : key)), ...n('function-row', 4).map((key, i) => (i === 0 ? ([key[0], 1, 0.5] as Key) : key)), ...n('function-row', 4).map((key, i) => (i === 0 ? ([key[0], 1, 0.5] as Key) : key))]);
  row(1, 0, [...n('number-row', 13), ['backspace', 2]]);
  row(2, 0, [['qwerty-row', 1.5], ...n('qwerty-row', 12), ['qwerty-row', 1.5]]);
  row(3, 0, [['home-row', 1.75], ...n('home-row', 11), ['enter', 2.25]]);
  row(4, 0, [['shift', 2.25], ...n(null, 10), ['shift', 2.75]]);
  row(5, 0, [...n('bottom-row', 3, 1.25), ['space', 6.25], ...n('bottom-row', 4, 1.25)]);
  // The navigation cluster and the arrows.
  row(0, 15.5, n(null, 3));
  row(1, 15.5, n(null, 3));
  row(2, 15.5, n(null, 3));
  row(4, 16.5, [['arrows', 1]]);
  row(5, 15.5, n('arrows', 3));
  // The number pad (4 wide; + and Enter are two rows tall).
  row(1, 19, n('numpad', 4));
  row(2, 19, n('numpad', 3));
  row(3, 19, n('numpad', 3));
  row(4, 19, n('numpad', 3));
  row(5, 19, [['numpad', 2], ['numpad', 1]]);
  cap('numpad', 22, 1, 2, 2);
  cap('numpad', 22, 1, 4, 2);
  // Case, top plate and the three status lights.
  const w = cols * u + 0.1;
  const d = 6.35 * u + 0.1;
  put(k, null, rounded(w, d, 0.05, 0.03), BLACK, { at: [0, 0, 0], rot: [-Math.PI / 2, 0, 0] });
  put(k, null, box(w - 0.04, 0.004, d - 0.04), { color: '#202328', rough: 0.85 }, { at: [0, 0.026, 0] });
  for (let i = 0; i < 3; i++) led(k, null, [x0 + (19.6 + i * 1.2) * u, 0.03, rowZ(0)], GREEN_LED, 0.008, undefined, [0, 0, 0]);
  // Shown tilted toward the child, so the keys face +Z.
  k.rotation.x = 0.95;
  fit(g, k);
}

function mouse(g: THREE.Group): void {
  const m = new THREE.Group();
  const S: V3 = [0.6, 0.36, 1];
  const dome = (phi0: number, phiLen: number, thetaLen: number, grow: number) => {
    const geo = new THREE.SphereGeometry(1, 40, 20, phi0, phiLen, 0, thetaLen);
    geo.scale(S[0] * grow, S[1] * grow, S[2] * grow);
    return geo;
  };
  put(m, 'body', dome(0, Math.PI * 2, Math.PI / 2, 1), { color: '#1b1c1f', rough: 0.8 });
  // The two buttons: the front-left and front-right quarters of the shell (front = -Z, away from the hand).
  put(m, 'left-button', dome(Math.PI * 1.5 + 0.04, Math.PI / 2 - 0.08, 1.2, 1.012), { color: '#2c2f34', rough: 0.45 });
  put(m, 'right-button', dome(Math.PI + 0.04, Math.PI / 2 - 0.08, 1.2, 1.012), { color: '#2c2f34', rough: 0.45 });
  put(m, null, box(0.07, 0.04, 0.24), HOLE, { at: [0, 0.32, -0.42] });
  put(m, 'wheel', cyl(0.085, 0.055, 28), { color: '#4a4d53', rough: 0.9 }, { at: [0, 0.31, -0.42], rot: [0, 0, Math.PI / 2] });
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    put(m, 'wheel', box(0.058, 0.006, 0.012), { color: '#3a3d42', rough: 0.9 }, { at: [0, 0.31 + Math.cos(a) * 0.086, -0.42 + Math.sin(a) * 0.086], rot: [a, 0, 0] });
  }
  const base = cyl(1, 0.03, 48);
  base.scale(S[0], 1, S[2]);
  put(m, null, base, { color: '#0e0f11', rough: 0.85 }, { at: [0, -0.012, 0] });
  put(m, 'cable', tube([[0, 0.05, -0.97], [0, 0.05, -1.15], [0.08, 0.03, -1.35], [0.24, 0.02, -1.5], [0.42, 0.02, -1.56]], 0.022), { color: '#111214', rough: 0.7 });
  put(m, 'cable', cyl(0.035, 0.08, 16), { color: '#111214', rough: 0.7 }, { at: [0, 0.05, -0.98], rot: [Math.PI / 2, 0, 0] });
  m.rotation.x = 0.9;
  fit(g, m);
}

function monitor(g: THREE.Group): void {
  const m = new THREE.Group();
  const frame: Finish = { color: '#1c1e22', rough: 0.6 };
  put(m, 'bezel', rounded(2, 1.24, 0.06, 0.03), frame, { at: [0, 0.2, 0] });
  screen(put(m, 'screen', box(1.92, 1.08, 0.004), { ...GLASS, emissive: '#0a2a55' }, { at: [0, 0.245, 0.031] }));
  put(m, null, rounded(1.4, 0.8, 0.12, 0.12), frame, { at: [0, 0.2, -0.08] });
  put(m, 'power-button', cyl(0.022, 0.02, 20), { color: '#33363c', rough: 0.4 }, { at: [0.86, -0.36, 0.032], rot: [Math.PI / 2, 0, 0] });
  led(m, null, [0.78, -0.36, 0.031], GREEN_LED, 0.006);
  const stand: Finish = { color: '#33363c', metal: 0.5, rough: 0.4 };
  put(m, 'stand', box(0.16, 0.78, 0.05), stand, { at: [0, -0.42, -0.17], rot: [-0.14, 0, 0] });
  const foot = cyl(0.45, 0.035, 48);
  foot.scale(1, 1, 0.6);
  put(m, 'stand', foot, stand, { at: [0, -0.84, -0.12] });
  fit(g, m);
}

function laptop(g: THREE.Group): void {
  const m = new THREE.Group();
  const deck: Finish = { color: '#9aa0a8', metal: 0.6, rough: 0.4 };
  // The base: a flat aluminium slab, 2 × 1.35, 0.06 thick.
  put(m, null, rounded(2, 1.35, 0.06, 0.06), ALU, { at: [0, 0.03, 0], rot: [-Math.PI / 2, 0, 0] });
  put(m, null, box(1.68, 0.003, 0.58), deck, { at: [0, 0.061, -0.33] });
  const kw = 0.112;
  const key: Finish = { color: '#1b1d21', rough: 0.7 };
  for (let r = 0; r < 6; r++) {
    const z = -0.58 + r * 0.092;
    const keys: number[] = r === 5 ? [1, 1, 1, 1, 6, 1, 1, 1, 1] : r === 0 ? Array(14).fill(1) : r === 1 ? [...Array(13).fill(1), 1] : Array(14).fill(1);
    const total = keys.reduce((a, b) => a + b, 0);
    let x = (-total * kw) / 2;
    for (const w of keys) {
      put(m, 'keyboard', box(w * kw - 0.016, 0.01, r === 0 ? 0.05 : 0.074), key, { at: [x + (w * kw) / 2, 0.066, z] });
      x += w * kw;
    }
  }
  put(m, 'touchpad', box(0.62, 0.004, 0.38), { color: '#a7adb5', metal: 0.5, rough: 0.28 }, { at: [0, 0.061, 0.36] });
  // Ports on the right side: two USB, one USB-C, the headphone jack.
  const ports: [number, THREE.BufferGeometry][] = [[-0.25, box(0.006, 0.022, 0.08)], [-0.1, box(0.006, 0.022, 0.08)], [0.03, box(0.006, 0.014, 0.05)]];
  for (const [z, geo] of ports) put(m, 'ports', geo, HOLE, { at: [1.0, 0.03, z] });
  put(m, 'ports', cyl(0.011, 0.006, 14), HOLE, { at: [1.0, 0.03, 0.14], rot: [0, 0, Math.PI / 2] });
  put(m, 'hinge', cyl(0.035, 1.3, 24), { color: '#555a61', metal: 0.6, rough: 0.4 }, { at: [0, 0.06, -0.66], rot: [0, 0, Math.PI / 2] });
  // The lid, open a little past upright.
  const lid = new THREE.Group();
  lid.position.set(0, 0.06, -0.66);
  lid.rotation.x = -0.26;
  put(lid, null, rounded(2, 1.3, 0.035, 0.06), ALU, { at: [0, 0.67, -0.02] });
  put(lid, null, box(1.97, 1.27, 0.003), { color: '#111214', rough: 0.4 }, { at: [0, 0.67, 0.0] });
  screen(put(lid, 'screen', box(1.84, 1.08, 0.003), { ...GLASS, emissive: '#14305e' }, { at: [0, 0.7, 0.002] }));
  put(lid, 'webcam', cyl(0.014, 0.004, 20), { color: '#0a0a0c', rough: 0.1, metal: 0.3 }, { at: [0, 1.27, 0.002], rot: [Math.PI / 2, 0, 0] });
  put(lid, 'webcam', cyl(0.006, 0.006, 16), { color: '#1d2b4a', rough: 0.05, metal: 0.5 }, { at: [0, 1.27, 0.004], rot: [Math.PI / 2, 0, 0] });
  m.add(lid);
  fit(g, m);
}

// A fan seen face on along X: square frame, hub and seven blades.
function fanX(g: THREE.Object3D, part: string, at: V3, size: number, frame: Finish, blades: Finish): void {
  const [x, y, z] = at;
  const t = size * 0.08;
  for (const [dy, dz, h, d] of [[size / 2 - t / 2, 0, t, size], [-size / 2 + t / 2, 0, t, size], [0, size / 2 - t / 2, size, t], [0, -size / 2 + t / 2, size, t]] as const) {
    put(g, part, box(size * 0.18, h, d), frame, { at: [x, y + dy, z + dz] });
  }
  put(g, part, cyl(size * 0.14, size * 0.16, 24), frame, { at: [x, y, z], rot: [0, 0, Math.PI / 2] });
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    const r = size * 0.27;
    put(g, part, box(size * 0.04, size * 0.3, size * 0.14), blades, { at: [x, y + Math.cos(a) * r, z + Math.sin(a) * r], rot: [a, 0.5, 0] });
  }
}

function desktopTower(g: THREE.Group): void {
  const m = new THREE.Group();
  const panel: Finish = { color: '#26282c', metal: 0.4, rough: 0.5 };
  const dark: Finish = { color: '#121316', rough: 0.7 };
  // The case: 1.8 long (back at -X, front at +X), 2 tall, 0.85 wide; the glass side faces +Z.
  put(m, null, box(1.8, 2, 0.02), panel, { at: [0, 0, -0.415] });
  put(m, null, box(1.8, 0.03, 0.85), panel, { at: [0, 0.985, 0] });
  put(m, null, box(1.8, 0.03, 0.85), panel, { at: [0, -0.985, 0] });
  put(m, null, box(0.03, 2, 0.85), panel, { at: [-0.885, 0, 0] });
  put(m, null, box(0.06, 2, 0.87), dark, { at: [0.9, 0, 0] });
  for (let i = 0; i < 9; i++) put(m, null, box(0.004, 1.5, 0.012), HOLE, { at: [0.931, -0.1, -0.32 + i * 0.08] });
  const glass = put(m, null, box(1.76, 1.94, 0.008), GLASS, { at: [0, 0, 0.425] });
  glass.material = new THREE.MeshStandardMaterial({ color: '#8fa3b8', metalness: 0.1, roughness: 0.05, transparent: true, opacity: 0.16, depthWrite: false });
  for (const [x, z] of [[-0.75, -0.33], [0.75, -0.33], [-0.75, 0.33], [0.75, 0.33]] as const) put(m, null, cyl(0.05, 0.04, 16), HOLE, { at: [x, -1.02, z] });
  // Motherboard on the back wall, with the CPU cooler, the RAM and the graphics card.
  put(m, 'motherboard', box(0.945, 1.156, 0.02), PCB, { at: [-0.16, 0.258, -0.395] });
  put(m, 'motherboard', box(0.12, 0.2, 0.05), { color: '#3b3f46', metal: 0.5, rough: 0.5 }, { at: [-0.58, 0.68, -0.37] });
  put(m, 'motherboard', box(0.14, 0.12, 0.03), { color: '#3b3f46', metal: 0.5, rough: 0.5 }, { at: [0.15, -0.2, -0.375] });
  const fins: Finish = { color: '#c8ccd2', metal: 0.8, rough: 0.3 };
  for (let i = 0; i < 16; i++) put(m, 'cpu-cooler', box(0.28, 0.01, 0.3), fins, { at: [-0.25, 0.33 + i * 0.024, -0.22] });
  for (const dx of [-0.08, -0.03, 0.02, 0.07]) put(m, 'cpu-cooler', cyl(0.011, 0.42, 12), { color: '#b87333', metal: 0.9, rough: 0.3 }, { at: [-0.25 + dx, 0.5, -0.22] });
  put(m, 'cpu-cooler', box(0.12, 0.05, 0.12), { color: '#9aa0a8', metal: 0.8, rough: 0.3 }, { at: [-0.25, 0.3, -0.33] });
  fanX(m, 'cpu-cooler', [-0.07, 0.5, -0.22], 0.36, { color: '#1b1c20', rough: 0.7 }, { color: '#4a4d53', rough: 0.6 });
  for (let i = 0; i < 4; i++) {
    put(m, 'ram', box(0.022, 0.44, 0.075), { color: '#2a2c31', metal: 0.5, rough: 0.4 }, { at: [0.05 + i * 0.042, 0.51, -0.35] });
    put(m, 'ram', box(0.024, 0.44, 0.006), { color: '#c0392b', rough: 0.5 }, { at: [0.05 + i * 0.042, 0.51, -0.31] });
  }
  put(m, 'graphics-card', box(1.09, 0.26, 0.13), { color: '#1b1c20', metal: 0.3, rough: 0.5 }, { at: [-0.175, 0.08, -0.32] });
  put(m, 'graphics-card', box(1.0, 0.03, 0.004), { color: '#c0392b', rough: 0.5 }, { at: [-0.15, 0.12, -0.253] });
  put(m, 'graphics-card', box(1.09, 0.25, 0.01), { color: '#3b3f46', metal: 0.6, rough: 0.4 }, { at: [-0.175, 0.08, -0.25] });
  for (const dx of [-0.45, 0.05]) {
    put(m, 'graphics-card', cyl(0.105, 0.012, 32), { color: '#2b2d31', rough: 0.6 }, { at: [-0.175 + dx + 0.2, -0.055, -0.32] });
    put(m, 'graphics-card', cyl(0.035, 0.016, 20), { color: '#4a4d53', rough: 0.5 }, { at: [-0.175 + dx + 0.2, -0.058, -0.32] });
  }
  put(m, 'graphics-card', box(0.02, 0.3, 0.14), { color: '#9aa0a8', metal: 0.8, rough: 0.3 }, { at: [-0.86, 0.08, -0.32] });
  // Power supply at the bottom back, storage cage at the bottom front.
  put(m, 'power-supply', box(0.675, 0.3, 0.6), { color: '#1b1c20', rough: 0.6 }, { at: [-0.5, -0.71, -0.1] });
  put(m, 'power-supply', box(0.5, 0.004, 0.42), { color: '#3b3f46', metal: 0.6, rough: 0.4 }, { at: [-0.5, -0.555, -0.1] });
  put(m, 'power-supply', box(0.01, 0.08, 0.12), HOLE, { at: [-0.865, -0.66, 0.1] });
  put(m, 'storage', box(0.58, 0.3, 0.5), { color: '#3b3f46', metal: 0.5, rough: 0.5 }, { at: [0.33, -0.71, -0.12] });
  for (const dy of [-0.075, 0.065]) put(m, 'storage', box(0.5, 0.1, 0.44), { color: '#8a9099', metal: 0.75, rough: 0.35 }, { at: [0.33, -0.71 + dy, -0.08] });
  // Exhaust fan on the back wall, front ports and the power button on the front panel.
  fanX(m, 'case-fan', [-0.84, 0.6, -0.05], 0.34, { color: '#1b1c20', rough: 0.7 }, { color: '#4a4d53', rough: 0.6 });
  put(m, 'front-ports', cyl(0.045, 0.02, 24), { color: '#2a2c31', metal: 0.6, rough: 0.3 }, { at: [0.935, 0.84, 0], rot: [0, 0, Math.PI / 2] });
  const ring = put(m, 'front-ports', new THREE.TorusGeometry(0.047, 0.006, 8, 32), BLUE_LED, { at: [0.936, 0.84, 0], rot: [0, Math.PI / 2, 0] });
  ring.userData.blink = 0;
  for (const z of [-0.2, -0.1]) put(m, 'front-ports', box(0.01, 0.025, 0.07), HOLE, { at: [0.935, 0.72, z] });
  put(m, 'front-ports', box(0.01, 0.02, 0.045), HOLE, { at: [0.935, 0.72, 0.05] });
  put(m, 'front-ports', cyl(0.012, 0.012, 14), HOLE, { at: [0.935, 0.72, 0.15], rot: [0, 0, Math.PI / 2] });
  fit(g, m);
}

function smartphone(g: THREE.Group): void {
  const m = new THREE.Group();
  const frameF: Finish = { color: '#2a2c31', metal: 0.6, rough: 0.35 };
  put(m, null, rounded(0.98, 2, 0.08, 0.13), frameF);
  put(m, null, rounded(0.96, 1.98, 0.004, 0.12), { color: '#0a0a0a', rough: 0.2 }, { at: [0, 0, 0.041] });
  screen(put(m, 'screen', rounded(0.9, 1.9, 0.004, 0.1), { ...GLASS, emissive: '#1d2340' }, { at: [0, -0.01, 0.043] }));
  put(m, 'front-camera', cyl(0.022, 0.004, 24), { color: '#050505', rough: 0.05, metal: 0.4 }, { at: [0, 0.82, 0.046], rot: [Math.PI / 2, 0, 0] });
  put(m, 'earpiece', box(0.2, 0.014, 0.004), { color: '#2a2c30', rough: 0.8 }, { at: [0, 0.955, 0.045] });
  put(m, 'power-button', box(0.016, 0.2, 0.03), frameF, { at: [0.496, 0.27, 0] });
  put(m, 'volume-buttons', box(0.016, 0.13, 0.03), frameF, { at: [-0.496, 0.49, 0] });
  put(m, 'volume-buttons', box(0.016, 0.13, 0.03), frameF, { at: [-0.496, 0.33, 0] });
  put(m, 'charging-port', capsule(0.012, 0.13), HOLE, { at: [0, -0.998, 0], rot: [0, 0, Math.PI / 2], scale: [1, 1, 0.8] });
  put(m, 'microphone', cyl(0.011, 0.01, 12), HOLE, { at: [-0.2, -0.997, 0] });
  for (let i = 0; i < 5; i++) put(m, null, cyl(0.008, 0.01, 10), HOLE, { at: [0.16 + i * 0.03, -0.997, 0] });
  // The cameras on the back.
  put(m, null, rounded(0.36, 0.36, 0.02, 0.08), { color: '#1d1f24', rough: 0.3 }, { at: [-0.22, 0.72, -0.05] });
  for (const [x, y] of [[-0.29, 0.79], [-0.29, 0.65], [-0.15, 0.79]] as const) {
    put(m, null, cyl(0.055, 0.02, 28), { color: '#3a3c41', metal: 0.7, rough: 0.3 }, { at: [x, y, -0.062], rot: [Math.PI / 2, 0, 0] });
    put(m, null, cyl(0.035, 0.022, 24), { color: '#050505', rough: 0.05, metal: 0.5 }, { at: [x, y, -0.064], rot: [Math.PI / 2, 0, 0] });
  }
  fit(g, m);
}

function router(g: THREE.Group): void {
  const m = new THREE.Group();
  const shell: Finish = { color: '#161616', rough: 0.45 };
  put(m, null, rounded(1.6, 0.9, 0.2, 0.12), shell, { at: [0, 0.1, 0], rot: [-Math.PI / 2, 0, 0] });
  for (let i = 0; i < 7; i++) put(m, null, box(0.9, 0.004, 0.018), HOLE, { at: [0, 0.2, -0.24 + i * 0.07] });
  for (const [x, z] of [[-0.6, -0.3], [0.6, -0.3], [-0.6, 0.3], [0.6, 0.3]] as const) put(m, null, cyl(0.05, 0.02, 16), { color: '#0a0a0a', rough: 0.9 }, { at: [x, -0.01, z] });
  // Front: the status lights (power, internet, Wi-Fi 2.4, Wi-Fi 5, LAN, WPS).
  put(m, null, box(0.72, 0.05, 0.004), { color: '#050505', rough: 0.1 }, { at: [0, 0.12, 0.451] });
  for (let i = 0; i < 6; i++) led(m, 'status-lights', [-0.3 + i * 0.12, 0.12, 0.454], i === 1 ? BLUE_LED : GREEN_LED, 0.014, i === 0 ? undefined : i * 0.37);
  // Back: power socket, reset hole, the internet (WAN) port, four LAN ports.
  put(m, 'power-port', cyl(0.035, 0.02, 20), HOLE, { at: [0.6, 0.09, -0.452], rot: [Math.PI / 2, 0, 0] });
  put(m, 'power-port', cyl(0.009, 0.024, 10), GOLD, { at: [0.6, 0.09, -0.452], rot: [Math.PI / 2, 0, 0] });
  put(m, 'reset-button', cyl(0.012, 0.012, 12), HOLE, { at: [0.47, 0.09, -0.452], rot: [Math.PI / 2, 0, 0] });
  const socket = (part: string, x: number, frame?: Finish) => {
    if (frame) put(m, part, box(0.15, 0.12, 0.012), frame, { at: [x, 0.09, -0.452] });
    put(m, part, box(0.12, 0.09, 0.016), HOLE, { at: [x, 0.09, -0.455] });
    put(m, part, box(0.08, 0.008, 0.004), GOLD, { at: [x, 0.12, -0.464] });
  };
  socket('wan-port', 0.3, { color: '#e8b71a', rough: 0.5 });
  for (let i = 0; i < 4; i++) socket('lan-ports', 0.1 - i * 0.16);
  // Four antennas on hinges along the back edge.
  for (const [x, lean] of [[-0.6, 0.14], [-0.2, 0.03], [0.2, -0.03], [0.6, -0.14]] as const) {
    put(m, 'antennas', cyl(0.045, 0.07, 20), shell, { at: [x, 0.17, -0.47], rot: [0, 0, Math.PI / 2] });
    put(m, 'antennas', capsule(0.035, 0.85), shell, { at: [x - Math.sin(lean) * 0.47, 0.66, -0.52], rot: [-0.1, 0, lean], scale: [1.5, 1, 0.6] });
  }
  fit(g, m);
}

function serverRack(g: THREE.Group): void {
  const m = new THREE.Group();
  const frame: Finish = { color: '#0b0c0e', rough: 0.7 };
  const side: Finish = { color: '#151618', metal: 0.3, rough: 0.6 };
  const face: Finish = { color: '#3a3c41', metal: 0.5, rough: 0.45 };
  const W = 1.09;
  const D = 1.0;
  // Cabinet: sides, back, top, plinth, the four front posts and the mounting rails.
  for (const s of [-1, 1]) {
    put(m, null, box(0.03, 2, D), side, { at: [s * (W / 2 - 0.015), 0, 0] });
    put(m, null, box(0.07, 2, 0.04), frame, { at: [s * 0.505, 0, D / 2 - 0.02] });
    put(m, null, box(0.1, 1.86, 0.02), frame, { at: [s * 0.43, 0, D / 2 - 0.06] });
    for (let i = 0; i < 12; i++) put(m, null, cyl(0.008, 0.004, 8), { color: '#c9a640', metal: 0.8, rough: 0.4 }, { at: [s * 0.415, 0.9 - i * 0.16, D / 2 - 0.048], rot: [Math.PI / 2, 0, 0] });
  }
  put(m, null, box(W, 2, 0.02), side, { at: [0, 0, -D / 2 + 0.01] });
  put(m, null, box(W, 0.06, D), frame, { at: [0, 0.97, 0] });
  put(m, null, box(W, 0.06, D), frame, { at: [0, -0.97, 0] });
  for (const [x, z] of [[-0.45, -0.4], [0.45, -0.4], [-0.45, 0.4], [0.45, 0.4]] as const) put(m, null, cyl(0.04, 0.05, 16), { color: '#2a2c30', rough: 0.8 }, { at: [x, -1.02, z], rot: [0, 0, Math.PI / 2] });
  const fz = D / 2 - 0.06;
  const unitW = 0.76;
  const y = (p: number) => 1 - (p / 100) * 2;
  // Patch panel (1U): 24 sockets in two groups.
  const ppY = y(6.15);
  put(m, 'patch-panel', box(unitW, 0.062, 0.03), { color: '#1f2023', metal: 0.4, rough: 0.5 }, { at: [0, ppY, fz] });
  const portX = (i: number) => -0.33 + i * 0.0287 + (i >= 12 ? 0.03 : 0);
  for (let i = 0; i < 22; i++) put(m, 'patch-panel', box(0.02, 0.018, 0.006), HOLE, { at: [portX(i), ppY - 0.008, fz + 0.016] });
  // Network switch (1U): 24 ports with a light each.
  const swY = y(13.75);
  put(m, 'network-switch', box(unitW, 0.066, 0.03), { color: '#2a2c30', metal: 0.4, rough: 0.5 }, { at: [0, swY, fz] });
  for (let i = 0; i < 22; i++) {
    put(m, 'network-switch', box(0.02, 0.018, 0.006), HOLE, { at: [portX(i), swY - 0.008, fz + 0.016] });
    led(m, 'network-switch', [portX(i), swY + 0.016, fz + 0.016], i % 5 === 3 ? AMBER_LED : GREEN_LED, 0.004, (i * 0.61) % 3);
  }
  // Patch cables from the panel down to the switch, bowing out in front.
  const cableColours = ['#2563eb', '#f5b90a', '#22c55e', '#d64541', '#2563eb', '#9aa0a8', '#22c55e', '#2563eb', '#f5b90a', '#d64541'];
  cableColours.forEach((c, i) => {
    const a = portX(i * 2 + (i > 5 ? 1 : 0));
    const b = portX(i * 2 + 1);
    put(m, 'cables', tube([[a, ppY - 0.008, fz + 0.02], [a, ppY - 0.04, fz + 0.07], [(a + b) / 2, (ppY + swY) / 2 - 0.02, fz + 0.1], [b, swY + 0.03, fz + 0.06], [b, swY - 0.008, fz + 0.02]], 0.0055), { color: c, rough: 0.6 });
  });
  // Servers: 1U and 2U units with drive bays and lights, 18U in all.
  const U = (y(17.1) - y(60.7)) / 18;
  let top = y(17.1);
  [2, 2, 1, 1, 1, 1, 2, 2, 2, 2, 2].forEach((size, si) => {
    const h = size * U;
    const cy = top - h / 2;
    top -= h;
    put(m, 'servers', box(unitW, h - 0.004, 0.03), face, { at: [0, cy, fz] });
    for (const s of [-1, 1]) put(m, 'servers', box(0.03, h - 0.01, 0.04), { color: '#5a5d63', metal: 0.6, rough: 0.4 }, { at: [s * (unitW / 2 - 0.02), cy, fz + 0.01] });
    const rows = size === 2 ? 2 : 1;
    const per = size === 2 ? 6 : 8;
    const bh = (h - 0.014) / rows - 0.006;
    for (let r = 0; r < rows; r++) {
      const by = cy + (rows === 2 ? (r === 0 ? 1 : -1) * (bh / 2 + 0.003) : 0);
      for (let i = 0; i < per; i++) {
        const bx = -0.3 + i * (0.5 / per) + 0.5 / per / 2 - 0.02;
        put(m, 'servers', box(0.5 / per - 0.008, bh, 0.012), { color: '#232528', rough: 0.6 }, { at: [bx, by, fz + 0.019] });
        led(m, 'servers', [bx + 0.5 / per / 2 - 0.014, by, fz + 0.026], (si + i) % 7 === 0 ? AMBER_LED : GREEN_LED, 0.0035, ((si * 7 + i * 3 + r) * 0.37) % 2.5);
      }
    }
    led(m, 'servers', [0.27, cy, fz + 0.018], BLUE_LED, 0.007);
    put(m, 'servers', box(0.05, Math.min(0.03, h * 0.4), 0.006), HOLE, { at: [0.32, cy, fz + 0.016] });
  });
  // A blank panel full of cooling holes, then a 1U blank, the UPS (6U) and a bottom blank.
  const vY0 = y(61.3);
  const vY1 = y(72);
  put(m, 'cooling-vents', box(unitW, vY0 - vY1 - 0.004, 0.026), { color: '#2a2c30', metal: 0.4, rough: 0.5 }, { at: [0, (vY0 + vY1) / 2, fz] });
  const vents = new THREE.InstancedMesh(cyl(0.011, 0.006, 6), new THREE.MeshStandardMaterial({ color: '#050505', roughness: 0.9 }), 6 * 22);
  const mx = new THREE.Matrix4();
  const rot = new THREE.Matrix4().makeRotationX(Math.PI / 2);
  let k = 0;
  for (let r = 0; r < 6; r++)
    for (let c = 0; c < 22; c++) {
      mx.makeTranslation(-0.33 + c * 0.0314 + (r % 2) * 0.0157, vY0 - 0.025 - r * 0.033, fz + 0.014).multiply(rot);
      vents.setMatrixAt(k++, mx);
    }
  vents.userData.part = 'cooling-vents';
  vents.name = 'cooling-vents';
  m.add(vents);
  put(m, null, box(unitW, y(72) - y(76.4) - 0.006, 0.026), face, { at: [0, (y(72) + y(76.4)) / 2, fz] });
  const upsY = (y(76.4) + y(90.7)) / 2;
  const upsH = y(76.4) - y(90.7);
  put(m, 'ups', box(unitW, upsH - 0.006, 0.04), { color: '#1f2023', rough: 0.55 }, { at: [0, upsY, fz] });
  put(m, 'ups', box(0.16, 0.07, 0.006), { color: '#0b3b33', emissive: '#0f766e', rough: 0.2 }, { at: [-0.2, upsY + 0.05, fz + 0.022] });
  for (let i = 0; i < 3; i++) put(m, 'ups', cyl(0.014, 0.01, 16), { color: '#3a3c41', rough: 0.5 }, { at: [-0.06 + i * 0.05, upsY + 0.05, fz + 0.024], rot: [Math.PI / 2, 0, 0] });
  led(m, 'ups', [0.1, upsY + 0.05, fz + 0.022], GREEN_LED, 0.007);
  for (let i = 0; i < 6; i++) put(m, 'ups', box(0.5, 0.008, 0.004), HOLE, { at: [0.05, upsY - 0.035 - i * 0.017, fz + 0.021] });
  put(m, null, box(unitW, y(90.7) - y(97) - 0.006, 0.026), face, { at: [0, (y(90.7) + y(97)) / 2, fz] });
  fit(g, m);
}

export const BUILD_A: Record<string, (g: THREE.Group) => void> = {
  'keyboard': keyboard,
  'mouse': mouse,
  'monitor': monitor,
  'laptop': laptop,
  'desktop-tower': desktopTower,
  'smartphone': smartphone,
  'router': router,
  'server-rack': serverRack,
};

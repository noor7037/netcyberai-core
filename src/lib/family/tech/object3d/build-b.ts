import * as THREE from 'three';
import { box, cone, cyl, put, rounded, sphere, torus, tube, mat, type Finish } from './kit';

// 3D builders, part b (C559). Every mesh that is a part carries userData.part = the part id from ../objects.ts.

const PCB: Finish = { color: '#1e6b3a', rough: 0.55 };
const PCB_DARK: Finish = { color: '#0f3d22', rough: 0.6 };
const GOLD: Finish = { color: '#d4a937', metal: 0.9, rough: 0.3 };
const BLACK: Finish = { color: '#16171a', rough: 0.8 };
const CHIP: Finish = { color: '#222428', rough: 0.45 };
const SILVER: Finish = { color: '#c3c8ce', metal: 0.7, rough: 0.35 };
const DARKMETAL: Finish = { color: '#6f757d', metal: 0.8, rough: 0.4 };
const WHITE: Finish = { color: '#f1f1f1', rough: 0.6 };
const GREY: Finish = { color: '#2b2e34', rough: 0.7 };

// Many identical small pieces as one InstancedMesh (marked with the part on the mesh itself).
function inst(g: THREE.Object3D, part: string | null, geo: THREE.BufferGeometry, finish: Finish, pts: [number, number, number][]) {
  const m = new THREE.InstancedMesh(geo, mat(finish), pts.length);
  const d = new THREE.Object3D();
  pts.forEach((p, i) => {
    d.position.set(...p);
    d.updateMatrix();
    m.setMatrixAt(i, d.matrix);
  });
  m.instanceMatrix.needsUpdate = true;
  if (part) {
    m.userData.part = part;
    m.name = part;
  }
  g.add(m);
  return m;
}
const rotX = (a: number): [number, number, number] => [a, 0, 0];

// ---------------------------------------------------------------- motherboard
// Drawing is 900x1000 with the board portrait: back ports left, RAM right, power connector right edge.
function motherboard(g: THREE.Group) {
  const k = 0.002;
  const T = 0.05; // board thickness
  // Place a box that covers an SVG rect, standing on the board face.
  const r = (part: string | null, sx: number, sy: number, sw: number, sh: number, d: number, f: Finish, dz = 0) =>
    put(g, part, box(sw * k, sh * k, d), f, { at: [(sx + sw / 2 - 450) * k, (500 - sy - sh / 2) * k, T / 2 + dz + d / 2] });
  put(g, null, box(768 * k, 960 * k, T), PCB, { at: [(450 - 450) * k, (500 - 500) * k, 0] });
  // faint copper trace lines
  for (let i = 0; i < 6; i++) put(g, null, box(0.003, 0.9, 0.002), { color: '#2f8a52', rough: 0.5 }, { at: [-0.5 + i * 0.07, -0.2, T / 2 + 0.001] });
  // rear I/O block (metal shield with coloured sockets)
  r('io-ports', 60, 45, 100, 504, 0.3, SILVER);
  const jacks: [number, number, number, number, string][] = [
    [64, 44, 26, 0, '#1d4fb8'], [103, 44, 26, 0, '#1d4fb8'], [142, 50, 40, 0, '#2b2e34'], [194, 44, 26, 0, '#d02f2f'],
    [233, 44, 26, 0, '#1d4fb8'], [272, 50, 31, 0, '#f2f2f2'], [316, 50, 48, 0, '#2b2e34'],
  ];
  jacks.forEach(([y, w, h, , c]) => r('io-ports', 85, y, w, h, 0.34, { color: c, rough: 0.5 }));
  // VRM heatsinks and 4-pin CPU power
  r(null, 173, 114, 69, 268, 0.12, DARKMETAL);
  for (let i = 0; i < 8; i++) r(null, 179, 127 + i * 31.5, 57, 6, 0.14, BLACK, 0);
  r(null, 249, 64, 252, 63, 0.12, DARKMETAL);
  r(null, 192, 29, 63, 28, 0.1, BLACK);
  // CPU socket: dark frame, silver load plate, pin field, lever
  r('cpu-socket', 280, 165, 170, 183, 0.08, GREY);
  r('cpu-socket', 293, 184, 145, 145, 0.1, SILVER);
  r('cpu-socket', 305, 196, 120, 120, 0.11, { color: '#8d7a3a', metal: 0.6, rough: 0.4 });
  put(g, 'cpu-socket', cyl(0.007, 0.32, 10), SILVER, { at: [(443.7 + 4 - 450) * k, (500 - 270) * k, T / 2 + 0.12], rot: [Math.PI / 2, 0, 0] });
  r('cpu-socket', 444, 196, 8, 145, 0.04, SILVER, 0.1);
  r('cpu-socket', 286, 338, 164, 8, 0.04, SILVER, 0.1);
  // RAM slots: four long sockets, alternating black and grey, with end clips
  [525.5, 553.9, 582.2, 610.5].forEach((x, i) => {
    const f = i % 2 ? { color: '#7d8189', rough: 0.6 } : BLACK;
    r('ram-slots', x, 77, 19, 419, 0.14, f);
    r('ram-slots', x + 5.4, 83, 8, 406, 0.05, { color: '#050506' }, 0.14);
    r('ram-slots', x - 1.5, 64, 22, 16, 0.2, SILVER);
    r('ram-slots', x - 1.5, 492, 22, 16, 0.2, SILVER);
  });
  // 24-pin power connector (white shell, black cavities)
  r('power-connector', 784, 215, 41, 170, 0.22, WHITE);
  r('power-connector', 790, 221, 28, 157, 0.23, { color: '#1a1a1a' }, 0);
  const pins: [number, number, number][] = [];
  for (let row = 0; row < 12; row++) for (const cx of [797.8, 811]) pins.push([(cx - 450) * k, (500 - (231 + row * 12.9)) * k, T / 2 + 0.235]);
  inst(g, 'power-connector', box(0.019, 0.019, 0.01), { color: '#555a60', metal: 0.5 }, pins);
  // PCIe slots: two short (x1), two long (x16) with latch
  r('pcie-slot', 192, 524, 79, 22, 0.13, BLACK);
  r('pcie-slot', 192, 587, 280, 22, 0.13, BLACK);
  r('pcie-slot', 192, 687, 79, 22, 0.13, BLACK);
  r('pcie-slot', 192, 845, 280, 22, 0.13, BLACK);
  r('pcie-slot', 197, 594, 271, 6, 0.04, { color: '#000' }, 0.13);
  r('pcie-slot', 197, 852, 271, 6, 0.04, { color: '#000' }, 0.13);
  r('pcie-slot', 475, 587, 19, 22, 0.16, SILVER);
  r(null, 184, 583, 290, 3, 0.16, SILVER);
  r(null, 184, 608, 290, 3, 0.16, SILVER);
  // M.2 slot with a heatsink plate
  r('m2-slot', 204, 738, 258, 69, 0.07, PCB_DARK);
  r('m2-slot', 204, 744, 19, 57, 0.12, BLACK);
  r('m2-slot', 208, 747, 13, 50, 0.13, GOLD);
  // chipset heatsink
  r('chipset', 595, 700, 132, 120, 0.14, DARKMETAL);
  for (let i = 0; i < 6; i++) r('chipset', 613 + i * 15.5, 719, 8, 82, 0.1, { color: '#3f444b', metal: 0.7, rough: 0.4 }, 0.14);
  // SATA ports (right-angle, L shaped) along the right edge
  [643, 692, 741, 790].forEach((y) => {
    r('sata-ports', 777, y, 50, 38, 0.16, GREY);
    r('sata-ports', 787, y + 10, 35, 16, 0.04, { color: '#0a0a0a' }, 0.16);
  });
  // CMOS coin cell in its holder
  put(g, 'cmos-battery', cyl(34.5 * k, 0.04, 36), BLACK, { at: [(538 - 450) * k, (500 - 791) * k, T / 2 + 0.02], rot: rotX(Math.PI / 2) });
  put(g, 'cmos-battery', cyl(31.5 * k, 0.09, 36), SILVER, { at: [(538 - 450) * k, (500 - 791) * k, T / 2 + 0.085], rot: rotX(Math.PI / 2) });
  // chipset-side headers, audio chip, fan header
  r(null, 116, 901, 50, 50, 0.07, CHIP);
  r(null, 255, 939, 94, 19, 0.1, BLACK);
  r(null, 381, 939, 57, 19, 0.1, BLACK);
  r(null, 664, 939, 57, 19, 0.1, BLACK);
  r(null, 695, 435, 57, 25, 0.1, BLACK);
  // small capacitors and mounting holes
  const caps: [number, number, number][] = [];
  for (let i = 0; i < 6; i++) caps.push([(150 + i * 12 - 450) * k + 0.0, (500 - 96) * k, T / 2 + 0.03]);
  inst(g, null, cyl(0.014, 0.06, 12), { color: '#8a8f96', metal: 0.7 }, caps.map((p) => [p[0] + 0.0, p[1] - 0.05, p[2]] as [number, number, number]));
  [[200, 60], [700, 60], [200, 940], [700, 940], [400, 500]].forEach(([x, y]) => {
    put(g, null, cyl(0.014, 0.01, 14), { color: '#c9ccd1', metal: 0.9 }, { at: [(x - 450) * k, (500 - y) * k, T / 2 + 0.005], rot: rotX(Math.PI / 2) });
  });
}

// ---------------------------------------------------------------- cpu-chip
function cpuChip(g: THREE.Group) {
  const tilt = new THREE.Group();
  tilt.rotation.x = -0.9; // top face turned up toward the child
  g.add(tilt);
  // Lies flat on XZ; +Y is the top face.
  const S = 1.5;
  put(tilt, null, box(S, 0.06, S), PCB, { at: [0, 0, 0] });
  // gold edge pads on the substrate rim and little capacitors
  const pads: [number, number, number][] = [];
  for (let i = 0; i < 20; i++) {
    const t = -0.68 + i * 0.0716;
    pads.push([t, 0.032, -0.71], [t, 0.032, 0.71], [-0.71, 0.032, t], [0.71, 0.032, t]);
  }
  inst(tilt, 'contacts', box(0.045, 0.006, 0.02), GOLD, pads.map((p, i) => p));
  // Rotated pads for left/right rims are close enough as thin tiles; also the pin/land grid under the chip.
  const lands: [number, number, number][] = [];
  for (let x = 0; x < 15; x++) for (let z = 0; z < 15; z++) lands.push([-0.63 + x * 0.09, -0.045, -0.63 + z * 0.09]);
  inst(tilt, 'contacts', cyl(0.022, 0.05, 8), GOLD, lands);
  // heat spreader: nickel plated lid with a raised rim and a face plate
  put(tilt, 'heat-spreader', rounded(1.05, 1.05, 0.1, 0.07), SILVER, { at: [0, 0.08, 0], rot: rotX(Math.PI / 2) });
  put(tilt, 'heat-spreader', rounded(0.9, 0.9, 0.02, 0.05), { color: '#dde1e6', metal: 0.8, rough: 0.2 }, { at: [0, 0.135, 0], rot: rotX(Math.PI / 2) });
  // alignment mark: the golden triangle in one corner
  const tri = new THREE.Shape();
  tri.moveTo(0, 0); tri.lineTo(0.16, 0); tri.lineTo(0, 0.16); tri.lineTo(0, 0);
  const tg = new THREE.ExtrudeGeometry(tri, { depth: 0.012, bevelEnabled: false });
  put(tilt, 'alignment-mark', tg, { color: '#e2bb4d', metal: 0.9, rough: 0.25 }, { at: [-0.74, 0.04, 0.74 - 0.0], rot: [-Math.PI / 2, 0, 0] });
  put(tilt, 'alignment-mark', sphere(0.025, 12, 8), GOLD, { at: [-0.64, 0.05, -0.64] });
  // small capacitors on the substrate
  const caps: [number, number, number][] = [];
  for (let i = 0; i < 6; i++) caps.push([-0.5 + i * 0.2, 0.05, 0.6], [-0.5 + i * 0.2, 0.05, -0.6]);
  inst(tilt, null, box(0.07, 0.04, 0.035), { color: '#9a7b3a', rough: 0.5 }, caps);
}

// ---------------------------------------------------------------- ram-stick
function ramStick(g: THREE.Group) {
  const W = 2, H = 0.5, T = 0.045;
  // module PCB: full upper strip, and two lower halves with the notch gap between them
  put(g, null, box(W, H - 0.12, T), PCB, { at: [0, 0.06, 0] });
  put(g, null, box(1 - 0.04, 0.12, T), PCB, { at: [-0.52, -H / 2 + 0.06, 0] });
  put(g, null, box(1 - 0.04, 0.12, T), PCB, { at: [0.52, -H / 2 + 0.06, 0] });
  // notch: darker lining around the cut-out
  put(g, 'notch', box(0.08, 0.012, T + 0.004), { color: '#0c2d1a', rough: 0.7 }, { at: [0, -H / 2 + 0.12, 0] });
  put(g, 'notch', box(0.012, 0.12, T + 0.004), { color: '#0c2d1a', rough: 0.7 }, { at: [-0.046, -H / 2 + 0.06, 0] });
  put(g, 'notch', box(0.012, 0.12, T + 0.004), { color: '#0c2d1a', rough: 0.7 }, { at: [0.046, -H / 2 + 0.06, 0] });
  // eight memory chips (4 + 4 either side of the notch)
  const cx = [-0.82, -0.58, -0.34, -0.1].concat([0.1, 0.34, 0.58, 0.82]);
  cx.forEach((x) => {
    put(g, 'memory-chips', box(0.19, 0.22, 0.03), CHIP, { at: [x, 0.04, T / 2 + 0.015] });
    put(g, 'memory-chips', box(0.19, 0.22, 0.03), CHIP, { at: [x, 0.04, -T / 2 - 0.015] });
  });
  // gold contacts: a row of thin fingers each side of the notch, front and back
  const fingers: [number, number, number][] = [];
  for (let i = 0; i < 19; i++) {
    fingers.push([-0.95 + i * 0.049, -H / 2 + 0.06, T / 2 + 0.003], [-0.95 + i * 0.049, -H / 2 + 0.06, -T / 2 - 0.003]);
    fingers.push([0.09 + i * 0.049, -H / 2 + 0.06, T / 2 + 0.003], [0.09 + i * 0.049, -H / 2 + 0.06, -T / 2 - 0.003]);
  }
  inst(g, 'gold-contacts', box(0.03, 0.12, 0.006), GOLD, fingers);
  // tiny resistors and the small SPD chip
  const smd: [number, number, number][] = [];
  for (let i = 0; i < 12; i++) smd.push([-0.9 + i * 0.16, -0.12, T / 2 + 0.008]);
  inst(g, null, box(0.03, 0.015, 0.012), { color: '#2a2c30', rough: 0.5 }, smd);
  put(g, null, box(0.07, 0.04, 0.02), CHIP, { at: [0.0, 0.2, T / 2 + 0.01] });
  // side ejector notches (small dark half circles on the short edges)
  put(g, null, cyl(0.04, T + 0.004, 16), { color: '#0c2d1a', rough: 0.7 }, { at: [-W / 2 + 0.0, -0.1, 0], rot: rotX(Math.PI / 2) });
  put(g, null, cyl(0.04, T + 0.004, 16), { color: '#0c2d1a', rough: 0.7 }, { at: [W / 2 - 0.0, -0.1, 0], rot: rotX(Math.PI / 2) });
}

// ---------------------------------------------------------------- ssd
// M.2 2280 NVMe stick: long thin green board, controller by the connector end, flash chips along it, gold M-key
// fingers (key notch off centre) at the left short end, half-moon screw notch at the right end.
function ssd(g: THREE.Group) {
  const W = 2, H = 0.55, T = 0.04, z = T / 2;
  const board = new THREE.Shape();
  board.moveTo(-W / 2, -H / 2); board.lineTo(W / 2, -H / 2);
  board.lineTo(W / 2, -0.12); board.absarc(W / 2, 0, 0.12, -Math.PI / 2, Math.PI / 2, true); // half-moon notch
  board.lineTo(W / 2, H / 2); board.lineTo(-W / 2, H / 2);
  // key notch in the connector edge, offset from centre
  board.lineTo(-W / 2, 0.2); board.lineTo(-W / 2 + 0.07, 0.2); board.lineTo(-W / 2 + 0.07, 0.12); board.lineTo(-W / 2, 0.12);
  board.lineTo(-W / 2, -H / 2);
  const geo = new THREE.ExtrudeGeometry(board, { depth: T, bevelEnabled: false });
  geo.translate(0, 0, -z);
  put(g, null, geo, PCB);
  // M-key gold fingers on both faces: two groups either side of the key notch
  const fingers: [number, number, number][] = [];
  const ys = [...Array(5).keys()].map((i) => 0.24 + i * 0.05).concat([...Array(6).keys()].map((i) => -0.25 + i * 0.065));
  for (const y of ys) fingers.push([-W / 2 + 0.06, y, z + 0.002], [-W / 2 + 0.06, y, -z - 0.002]);
  inst(g, 'connector', box(0.12, 0.028, 0.004), GOLD, fingers);
  // controller: larger square chip next to the connector end
  put(g, 'controller', box(0.3, 0.3, 0.035), { color: '#3a3d43', metal: 0.4, rough: 0.35 }, { at: [-0.62, -0.02, z + 0.0175] });
  put(g, 'controller', box(0.22, 0.22, 0.006), { color: '#7a7f87', metal: 0.7, rough: 0.3 }, { at: [-0.62, -0.02, z + 0.038] });
  // DRAM-less: small PMIC beside it
  put(g, null, box(0.1, 0.12, 0.03), CHIP, { at: [-0.3, 0.1, z + 0.015] });
  // three flash chips along the board
  [-0.1, 0.4, 0.88].forEach((x) => {
    put(g, 'flash-chips', box(0.4, 0.36, 0.032), CHIP, { at: [x, -0.02, z + 0.016] });
    put(g, 'flash-chips', box(0.34, 0.3, 0.004), { color: '#0d0e10', rough: 0.3 }, { at: [x, -0.02, z + 0.034] });
  });
  const smd: [number, number, number][] = [];
  for (let i = 0; i < 8; i++) smd.push([-0.45 + i * 0.1, -0.23, z + 0.008]);
  inst(g, null, box(0.03, 0.015, 0.012), { color: '#2a2c30' }, smd);
  // screw standoff ring at the half-moon notch
  put(g, null, torus(0.12, 0.008), { color: '#c9ccd1', metal: 0.9, rough: 0.3 }, { at: [W / 2, 0, z + 0.002] });
}

// ---------------------------------------------------------------- hdd
// Opened drive seen from the front: base casting, platter, spindle, arm from the actuator corner, connector at the edge.
function hdd(g: THREE.Group) {
  const k = 0.0021;
  const X = (sx: number) => (sx - 400) * k;
  const Y = (sy: number) => (480 - sy) * k;
  const Dz = 0.14;
  // base casting and inner floor
  put(g, null, rounded(650 * k, 920 * k, 0.1, 0.03), { color: '#9aa0a8', metal: 0.7, rough: 0.4 }, { at: [X(400), Y(485), 0] });
  put(g, null, rounded(600 * k, 870 * k, 0.04, 0.02), { color: '#7f858d', metal: 0.6, rough: 0.45 }, { at: [X(400), Y(485), 0.07] });
  // rim screws
  [[92, 42], [708, 42], [92, 928], [708, 928], [400, 40]].forEach(([x, y]) =>
    put(g, null, cyl(0.016, 0.03, 12), { color: '#3a3d42', metal: 0.8 }, { at: [X(x), Y(y), 0.1], rot: rotX(Math.PI / 2) }),
  );
  // mirror platter with a darker ring and the clamp
  put(g, 'platter', cyl(300 * k, 0.02, 64), { color: '#d5dae1', metal: 0.95, rough: 0.12 }, { at: [X(400), Y(370), Dz], rot: rotX(Math.PI / 2) });
  put(g, 'platter', torus(285 * k, 0.004), { color: '#8a9099', metal: 0.9, rough: 0.25 }, { at: [X(400), Y(370), Dz + 0.011] });
  put(g, 'platter', torus(150 * k, 0.003), { color: '#aeb4bc', metal: 0.9, rough: 0.2 }, { at: [X(400), Y(370), Dz + 0.011] });
  // spindle motor hub with a ring of six screws
  put(g, 'spindle', cyl(64 * k, 0.07, 40), { color: '#b9bec5', metal: 0.85, rough: 0.3 }, { at: [X(400), Y(370), Dz + 0.04], rot: rotX(Math.PI / 2) });
  put(g, 'spindle', cyl(40 * k, 0.03, 36), { color: '#d6dade', metal: 0.9, rough: 0.25 }, { at: [X(400), Y(370), Dz + 0.085], rot: rotX(Math.PI / 2) });
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    put(g, 'spindle', cyl(0.011, 0.01, 8), { color: '#5a6068', metal: 0.8 }, { at: [X(400) + Math.cos(a) * 26 * k * 1.0, Y(370) + Math.sin(a) * 26 * k, Dz + 0.103], rot: rotX(Math.PI / 2) });
  }
  // actuator: voice-coil magnet block at the bottom right and the pivot
  const mag = new THREE.Shape();
  mag.moveTo(520, 700); mag.lineTo(700, 700); mag.lineTo(700, 900); mag.lineTo(560, 900); mag.quadraticCurveTo(500, 820, 520, 700);
  const mg = new THREE.Shape(mag.getPoints().map((p) => new THREE.Vector2(X(p.x), Y(p.y))));
  put(g, 'actuator', new THREE.ExtrudeGeometry(mg, { depth: 0.05, bevelEnabled: false }), { color: '#2a2c30', metal: 0.4, rough: 0.5 }, { at: [0, 0, 0.09] });
  put(g, 'actuator', cyl(34 * k, 0.07, 32), { color: '#c5c9ce', metal: 0.85, rough: 0.3 }, { at: [X(610), Y(790), 0.19], rot: rotX(Math.PI / 2) });
  put(g, 'actuator', cyl(12 * k, 0.03, 20), DARKMETAL, { at: [X(610), Y(790), 0.24], rot: rotX(Math.PI / 2) });
  // copper voice coil
  put(g, 'actuator', box(0.12, 0.1, 0.03), { color: '#b87333', metal: 0.7, rough: 0.35 }, { at: [X(625), Y(810), 0.17], rot: [0, 0, 0.8] });
  // read-write arm: long tapered arm from the pivot over the platter to the head slider
  const ax = X(610), ay = Y(790), bx = X(196), by = Y(470);
  const len = Math.hypot(bx - ax, by - ay);
  const ang = Math.atan2(by - ay, bx - ax);
  const arm = put(g, 'read-write-arm', box(len, 0.05, 0.02), { color: '#c5c9ce', metal: 0.85, rough: 0.3 }, { at: [(ax + bx) / 2, (ay + by) / 2, 0.2], rot: [0, 0, ang] });
  arm.scale.y = 1;
  put(g, 'read-write-arm', box(len * 0.55, 0.02, 0.03), DARKMETAL, { at: [(ax * 0.8 + bx * 0.2 + ax * 0.2 + bx * 0.8) / 2 * 0.0 + (ax + bx) / 2 + (ax - bx) * 0.2, (ay + by) / 2 + (ay - by) * 0.2, 0.2], rot: [0, 0, ang] });
  put(g, 'read-write-arm', box(0.09, 0.05, 0.03), BLACK, { at: [bx, by, 0.19], rot: [0, 0, ang] });
  // ribbon flex cable from the pivot down to the connector area
  put(g, null, tube([[X(570), Y(760), 0.2], [X(520), Y(800), 0.16], [X(470), Y(850), 0.14], [X(460), Y(905), 0.12]], 0.012), { color: '#d48a1f', rough: 0.5 });
  // connector block at the lower edge: power and data
  put(g, 'connector', box(250 * k, 34 * k, 0.12), BLACK, { at: [X(275), Y(962), 0.02] });
  put(g, 'connector', box(60 * k, 34 * k, 0.12), BLACK, { at: [X(470), Y(962), 0.02] });
  const gp: [number, number, number][] = [];
  for (let i = 0; i < 12; i++) gp.push([X(172) + i * 11.5 * k, Y(960), 0.085]);
  inst(g, 'connector', box(0.016, 0.014, 0.01), GOLD, gp);
  for (let i = 0; i < 5; i++) put(g, 'connector', box(0.016, 0.014, 0.01), GOLD, { at: [X(315) + i * 15 * k, Y(960), 0.085] });
}

// ---------------------------------------------------------------- phone-inside
function phoneInside(g: THREE.Group) {
  const k = 2 / 900;
  const X = (sx: number) => (sx - 225) * k;
  const Y = (sy: number) => (450 - sy) * k;
  const r = (part: string | null, sx: number, sy: number, sw: number, sh: number, d: number, f: Finish, dz = 0, rad = 0.012) =>
    put(g, part, rounded(sw * k, sh * k, d, Math.min(rad, sw * k * 0.3, sh * k * 0.3)), f, { at: [X(sx + sw / 2), Y(sy + sh / 2), 0.04 + dz + d / 2] });
  // frame (aluminium) and mid-plate
  put(g, null, rounded(390 * k, 860 * k, 0.08, 0.1), { color: '#aeb3ba', metal: 0.8, rough: 0.35 }, { at: [X(225), Y(450), 0] });
  put(g, null, rounded(362 * k, 832 * k, 0.04, 0.08), { color: '#3b3e44', metal: 0.5, rough: 0.5 }, { at: [X(225), Y(450), 0.05] });
  // side buttons
  [[30, 120], [406, 120], [30, 790], [406, 790]].forEach(([x, y]) => put(g, null, box(0.03, 0.014, 0.03), { color: '#2b2e33', metal: 0.6 }, { at: [X(x + 7), Y(y + 3), 0.0] }));
  // antenna: copper/orange band along the top edge
  r('antenna', 60, 30, 330, 14, 0.03, { color: '#d48a1f', metal: 0.6, rough: 0.4 }, 0, 0.01);
  r('antenna', 70, 34, 310, 5, 0.005, { color: '#f0b44a', metal: 0.7 }, 0.03, 0.004);
  put(g, 'antenna', box(0.02, 0.08, 0.02), { color: '#d48a1f', metal: 0.6 }, { at: [X(60), Y(80), 0.06] });
  // logic board (upper) in green with a dark top
  r(null, 56, 52, 338, 250, 0.02, PCB, 0, 0.04);
  // camera module: black housing with lens ring and glass
  r('camera-module', 72, 66, 120, 140, 0.05, BLACK, 0.02, 0.035);
  put(g, 'camera-module', cyl(0.095, 0.05, 40), { color: '#2b2e34', metal: 0.5, rough: 0.4 }, { at: [X(110), Y(110), 0.14], rot: rotX(Math.PI / 2) });
  put(g, 'camera-module', cyl(0.065, 0.02, 40), { color: '#0b1220', rough: 0.1, metal: 0.3 }, { at: [X(110), Y(110), 0.17], rot: rotX(Math.PI / 2) });
  put(g, 'camera-module', cyl(0.095, 0.05, 40), { color: '#2b2e34', metal: 0.5, rough: 0.4 }, { at: [X(160), Y(170), 0.14], rot: rotX(Math.PI / 2) });
  put(g, 'camera-module', cyl(0.06, 0.02, 40), { color: '#0b1220', rough: 0.1, metal: 0.3 }, { at: [X(160), Y(170), 0.17], rot: rotX(Math.PI / 2) });
  // system chip: metal shield over the SoC with the chip visible at the centre
  r('soc', 214, 150, 150, 120, 0.04, { color: '#aab0b8', metal: 0.8, rough: 0.35 }, 0.02, 0.01);
  r('soc', 246, 172, 86, 76, 0.03, { color: '#2a2c30', rough: 0.4 }, 0.06, 0.008);
  r('soc', 254, 180, 70, 60, 0.012, { color: '#3a3d43', metal: 0.4, rough: 0.35 }, 0.09, 0.006);
  // other small shields (modem, power chip, flash)
  r(null, 214, 70, 100, 60, 0.035, { color: '#aab0b8', metal: 0.8, rough: 0.35 }, 0.02, 0.01);
  r(null, 330, 70, 50, 60, 0.03, { color: '#cfd3d8', metal: 0.7, rough: 0.4 }, 0.02, 0.01);
  r(null, 68, 230, 120, 50, 0.035, { color: '#aab0b8', metal: 0.8, rough: 0.35 }, 0.02, 0.01);
  // battery: large soft pouch with a white label strip
  r('battery', 66, 318, 318, 470, 0.07, { color: '#4a4f58', rough: 0.5, metal: 0.15 }, 0.0, 0.03);
  r('battery', 76, 328, 298, 450, 0.012, { color: '#3a3d43', rough: 0.6 }, 0.07, 0.025);
  r('battery', 120, 520, 210, 70, 0.006, WHITE, 0.082, 0.01);
  r('battery', 136, 536, 120, 8, 0.004, { color: '#2c2e33' }, 0.088, 0.003);
  r('battery', 136, 554, 170, 6, 0.004, { color: '#8a9098' }, 0.088, 0.003);
  // speaker: small grilled box beside the charging port
  r('speaker', 70, 810, 120, 40, 0.06, { color: '#25262a', rough: 0.6 }, 0, 0.018);
  for (let i = 0; i < 5; i++) put(g, 'speaker', cyl(0.016, 0.008, 12), { color: '#8e939a', metal: 0.7 }, { at: [X(90 + i * 22), Y(830), 0.105], rot: rotX(Math.PI / 2) });
  // charging port (USB-C): metal shell with a dark slot and tongue
  r('charging-port', 190, 815, 70, 32, 0.06, { color: '#c3c8ce', metal: 0.9, rough: 0.3 }, 0, 0.015);
  r('charging-port', 198, 826, 54, 9, 0.02, { color: '#050505' }, 0.06, 0.004);
  r('charging-port', 205, 829, 40, 3, 0.012, GOLD, 0.07, 0.001);
  // lower board and cable strip
  r(null, 270, 810, 120, 40, 0.02, PCB, 0, 0.012);
  r(null, 226, 790, 6, 25, 0.02, { color: '#d48a1f', metal: 0.5 }, 0, 0.002);
}

// ---------------------------------------------------------------- speaker
// Tall cabinet with a small tweeter dome above a large woofer cone and a port; a cable from the back.
function speaker(g: THREE.Group) {
  const W = 1.1, H = 1.7, D = 0.8;
  put(g, 'cabinet', rounded(W, H, D, 0.1), { color: '#4a3220', rough: 0.55 }, { at: [0, 0, 0] });
  put(g, 'cabinet', box(W - 0.14, H - 0.14, 0.02), { color: '#1d1712', rough: 0.9 }, { at: [0, 0, D / 2 + 0.002] });
  const fz = D / 2 + 0.02;
  // tweeter: surround ring plus soft dome
  put(g, 'tweeter', torus(0.17, 0.035), { color: '#2a2a2d', metal: 0.5, rough: 0.4 }, { at: [0, 0.5, fz + 0.02] });
  put(g, 'tweeter', cyl(0.17, 0.03, 32), { color: '#16171a', rough: 0.7 }, { at: [0, 0.5, fz], rot: rotX(Math.PI / 2) });
  const dome = put(g, 'tweeter', sphere(0.13, 32, 16), { color: '#d9d5cc', metal: 0.3, rough: 0.35 }, { at: [0, 0.5, fz + 0.02] });
  dome.scale.z = 0.55;
  // woofer: rim, rubber surround, paper cone and dust cap
  put(g, 'woofer', torus(0.4, 0.04), { color: '#2a2a2d', metal: 0.5, rough: 0.4 }, { at: [0, -0.22, fz + 0.03] });
  put(g, 'woofer', torus(0.34, 0.03), { color: '#0f0f10', rough: 0.9 }, { at: [0, -0.22, fz + 0.03] });
  put(g, 'woofer', cone(0.33, 0.1, 0.12, 40), { color: '#1a1a1c', rough: 0.85 }, { at: [0, -0.22, fz - 0.0], rot: rotX(Math.PI / 2) });
  const cap = put(g, 'woofer', sphere(0.1, 24, 12), { color: '#2e2e32', rough: 0.6, metal: 0.2 }, { at: [0, -0.22, fz + 0.02] });
  cap.scale.z = 0.5;
  // bass port, bottom, as a dark rounded slot
  put(g, null, rounded(0.4, 0.09, 0.03, 0.04), { color: '#050505', rough: 0.9 }, { at: [0, -0.68, D / 2 + 0.01] });
  // feet
  [[-0.4, 0.28], [0.4, 0.28], [-0.4, -0.28], [0.4, -0.28]].forEach(([x, z]) => put(g, null, cyl(0.05, 0.05, 16), { color: '#0c0c0d', rough: 0.9 }, { at: [x, -H / 2 - 0.02, z] }));
  // cable out of the back with a plug-ready end
  put(g, 'cable', cyl(0.035, 0.05, 16), { color: '#0c0c0d', rough: 0.8 }, { at: [0.0, -0.55, -D / 2 - 0.02], rot: rotX(Math.PI / 2) });
  put(g, 'cable', tube([[0, -0.55, -D / 2 - 0.04], [0, -0.7, -D / 2 - 0.25], [0.3, -H / 2 - 0.04, -0.2], [0.65, -H / 2 - 0.03, 0.35], [0.85, -H / 2 - 0.03, 0.6]], 0.022), { color: '#111214', rough: 0.7 });
}

// ---------------------------------------------------------------- microphone
// Desk dynamic microphone on a round base stand: grille ball on top of a body, cable out of the base.
function microphone(g: THREE.Group) {
  // base
  put(g, 'stand', cyl(0.55, 0.1, 48), { color: '#3b3d42', metal: 0.6, rough: 0.4 }, { at: [0, -0.92, 0] });
  put(g, 'stand', cyl(0.5, 0.04, 48), { color: '#46494f', metal: 0.6, rough: 0.35 }, { at: [0, -0.86, 0] });
  put(g, 'stand', cyl(0.045, 0.4, 20), { color: '#d4d7dc', metal: 0.95, rough: 0.15 }, { at: [0, -0.62, 0] });
  put(g, 'stand', cyl(0.12, 0.05, 20), { color: '#2a2b2e', metal: 0.5, rough: 0.4 }, { at: [0, -0.84, 0] });
  // body: dark cylinder with a red power band-slide switch
  put(g, 'body', cyl(0.27, 0.9, 40), { color: '#25272b', metal: 0.5, rough: 0.5 }, { at: [0, -0.1, 0] });
  put(g, 'body', rounded(0.07, 0.14, 0.04, 0.03), { color: '#1a1b1e' }, { at: [0, -0.08, 0.27] });
  put(g, 'body', rounded(0.05, 0.08, 0.03, 0.02), { color: '#c0392b', rough: 0.5 }, { at: [0, -0.08, 0.29] });
  put(g, 'body', cyl(0.31, 0.07, 40), { color: '#d4d7dc', metal: 0.95, rough: 0.15 }, { at: [0, 0.37, 0] });
  // grille: wire mesh ball (rings and ribs) over the capsule
  const gc: Finish = { color: '#8f9399', metal: 0.8, rough: 0.35 };
  const ball = new THREE.Group();
  ball.position.set(0, 0.72, 0);
  g.add(ball);
  for (let i = -3; i <= 3; i++) {
    const rr = Math.sqrt(Math.max(0.0, 0.4 * 0.4 - (i * 0.1) ** 2));
    put(ball, 'grille', torus(rr, 0.008), gc, { at: [0, i * 0.1, 0], rot: rotX(Math.PI / 2) });
  }
  for (let i = 0; i < 10; i++) {
    const t = new THREE.Group();
    t.rotation.y = (i / 10) * Math.PI;
    ball.add(t);
    put(t, 'grille', torus(0.4, 0.008), gc, {});
  }
  put(ball, 'grille', cyl(0.2, 0.04, 28), { color: '#d4d7dc', metal: 0.95, rough: 0.15 }, { at: [0, -0.36, 0] });
  // capsule: gold diaphragm disc and its dark holder inside the grille
  put(ball, 'capsule', cyl(0.2, 0.18, 28), { color: '#1a1a1a', rough: 0.7 }, { at: [0, 0.0, 0] });
  put(ball, 'capsule', cyl(0.16, 0.2, 28), { color: '#b88a24', metal: 0.8, rough: 0.35 }, { at: [0, 0.0, 0] });
  put(ball, 'capsule', cyl(0.04, 0.22, 16), { color: '#7a5a14', metal: 0.7, rough: 0.4 }, { at: [0, 0.0, 0] });
  // cable from the back of the base
  put(g, 'cable', tube([[0, -0.9, -0.5], [0, -0.92, -0.62], [-0.2, -0.97, -0.5], [-0.6, -0.97, -0.2], [-0.85, -0.97, 0.25]], 0.025), { color: '#111214', rough: 0.7 });
  put(g, 'cable', cyl(0.028, 0.04, 14), { color: '#111214', rough: 0.7 }, { at: [0, -0.9, -0.5], rot: rotX(Math.PI / 2) });
}

// ---------------------------------------------------------------- webcam
// Webcam clipped on top of a monitor: pill shell with a big lens, ring light and microphone holes; a hinge clip behind.
function webcam(g: THREE.Group) {
  // monitor top edge as setting
  put(g, null, box(2.0, 0.5, 0.12), { color: '#26282d', rough: 0.6 }, { at: [0, -0.45, -0.1] });
  put(g, null, box(1.86, 0.4, 0.01), { color: '#0b1220', rough: 0.15, metal: 0.2 }, { at: [0, -0.43, -0.035] });
  // clip: hinge on top of the monitor, spans behind and in front of the bezel
  put(g, 'clip', rounded(0.5, 0.45, 0.3, 0.06), { color: '#2c2e33', rough: 0.7 }, { at: [0, -0.1, -0.1] });
  put(g, 'clip', box(0.46, 0.04, 0.18), { color: '#1d1e22', rough: 0.9 }, { at: [0, -0.28, 0.03] });
  put(g, 'clip', box(0.3, 0.1, 0.06), { color: '#2c2e33', rough: 0.7 }, { at: [0, 0.14, -0.04] });
  // neck hinge
  put(g, 'clip', cyl(0.08, 0.24, 16), { color: '#1b1c20', rough: 0.7 }, { at: [0, 0.16, -0.04], rot: [0, 0, Math.PI / 2] });
  // pill shell on the neck
  put(g, null, rounded(1.9, 0.62, 0.3, 0.3), { color: '#2a2c31', metal: 0.4, rough: 0.45 }, { at: [0, 0.55, 0] });
  put(g, null, rounded(1.78, 0.5, 0.02, 0.25), { color: '#08090b', rough: 0.25 }, { at: [0, 0.55, 0.151] });
  // lens: black ring, glass, iris reflection
  put(g, 'lens', cyl(0.25, 0.08, 40), { color: '#16171a', metal: 0.6, rough: 0.3 }, { at: [0, 0.55, 0.19], rot: rotX(Math.PI / 2) });
  put(g, 'lens', torus(0.2, 0.025), { color: '#8f9399', metal: 0.9, rough: 0.25 }, { at: [0, 0.55, 0.235] });
  const glass = put(g, 'lens', sphere(0.17, 32, 16), { color: '#0b1220', metal: 0.2, rough: 0.08 }, { at: [0, 0.55, 0.22] });
  glass.scale.z = 0.4;
  put(g, 'lens', cyl(0.04, 0.01, 16), { color: '#3b5a9a', rough: 0.2, metal: 0.4 }, { at: [0, 0.55, 0.245], rot: rotX(Math.PI / 2) });
  // status light: small green LED that glows when the camera is on
  put(g, 'light', cyl(0.045, 0.02, 20), { color: '#29d369', emissive: '#29d369', rough: 0.4 }, { at: [0.55, 0.55, 0.165], rot: rotX(Math.PI / 2) });
  put(g, 'light', torus(0.05, 0.008), { color: '#5a5d63', metal: 0.7, rough: 0.4 }, { at: [0.55, 0.55, 0.17] });
  // built-in microphone: two tiny pinholes on each side
  [-0.62, -0.72, 0.8, 0.9].forEach((x) => put(g, 'microphone', cyl(0.018, 0.012, 12), { color: '#050505', rough: 0.9 }, { at: [x, 0.55, 0.162], rot: rotX(Math.PI / 2) }));
  put(g, 'microphone', rounded(0.34, 0.08, 0.01, 0.04), { color: '#1f2024', rough: 0.7 }, { at: [-0.68, 0.55, 0.158] });
}

// Builds into an inner group, then shifts it so the bounding-box centre sits on the origin.
function centred(fn: (g: THREE.Group) => void) {
  return (g: THREE.Group) => {
    const inner = new THREE.Group();
    fn(inner);
    g.add(inner);
    g.updateMatrixWorld(true);
    const c = new THREE.Box3().setFromObject(inner).getCenter(new THREE.Vector3());
    inner.position.sub(c);
  };
}

export const BUILD_B: Record<string, (g: THREE.Group) => void> = {
  motherboard,
  'cpu-chip': cpuChip,
  'ram-stick': ramStick,
  ssd: centred(ssd),
  hdd,
  'phone-inside': phoneInside,
  speaker: centred(speaker),
  microphone: centred(microphone),
  webcam,
};

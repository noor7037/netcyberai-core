import * as THREE from 'three';
import { box, capsule, cone, cyl, put, rounded, sphere, torus, tube, type Finish } from './kit';
// 3D builders, part c (C559). Each builder fills the group with meshes; every mesh that is a part carries
// userData.part = the part id from ../objects.ts.

type P3 = [number, number, number];
const BLACK: Finish = { color: '#16181c', rough: 0.8 };
const DARK: Finish = { color: '#0a0b0d', rough: 0.9 };
const ALU: Finish = { color: '#b9bec6', metal: 0.7, rough: 0.35 };
const STEEL: Finish = { color: '#8d939b', metal: 0.8, rough: 0.35 };
const GOLD: Finish = { color: '#d4a937', metal: 0.9, rough: 0.3 };
const PCB: Finish = { color: '#1e6b3a', rough: 0.55 };
const GLASS: Finish = { color: '#0b1220', rough: 0.15, metal: 0.2 };
const WHITE: Finish = { color: '#ecebe6', rough: 0.55 };
const RED: Finish = { color: '#c62828', rough: 0.6 };
const BLUE: Finish = { color: '#1e57b8', rough: 0.6 };
const TABLE: Finish = { color: '#b08a5a', rough: 0.8 };
const HALF = Math.PI / 2;

// Many identical small meshes drawn as one InstancedMesh (marked with the part itself, per the contract).
function instanced(g: THREE.Object3D, part: string | null, geo: THREE.BufferGeometry, finish: Finish, at: P3[]): void {
  const m = put(g, null, geo, finish);
  const im = new THREE.InstancedMesh(geo, m.material, at.length);
  g.remove(m);
  const mx = new THREE.Matrix4();
  at.forEach((p, i) => im.setMatrixAt(i, mx.makeTranslation(...p)));
  im.instanceMatrix.needsUpdate = true;
  if (part) {
    im.userData.part = part;
    im.name = part;
  }
  g.add(im);
}

// ---------------------------------------------------------------- smart speaker
function smartSpeaker(g: THREE.Group): void {
  const R = 0.62, H = 1.5;
  put(g, 'speaker-grille', cone(R * 0.94, R, H, 48), { color: '#4b4f55', rough: 0.95 }, { at: [0, 0, 0] });
  // fine mesh rings on the fabric
  for (let i = 0; i < 9; i++) put(g, 'speaker-grille', torus(R * (0.98 - i * 0.0015), 0.006), { color: '#3b3e43', rough: 0.95 }, { at: [0, -H / 2 + 0.2 + i * 0.13, 0], rot: [HALF, 0, 0] });
  // light ring around the top
  put(g, 'light-ring', torus(R * 0.91, 0.025), { color: '#27c4f4', emissive: '#27c4f4', rough: 0.3 }, { at: [0, H / 2 + 0.02, 0], rot: [HALF, 0, 0] });
  // top cap
  put(g, null, cyl(R * 0.9, 0.08, 48), BLACK, { at: [0, H / 2 + 0.03, 0] });
  const top = H / 2 + 0.075;
  // four buttons: mute, volume down, volume up, action
  const bt: P3[] = [[0, 0, 0.3], [0, 0, -0.3], [0.3, 0, 0], [-0.3, 0, 0]];
  bt.forEach((p, i) => put(g, 'buttons', cyl(0.085, 0.04, 24), i === 0 ? { color: '#2b2f36', rough: 0.6 } : { color: '#3a3f47', rough: 0.6 }, { at: [p[0], top + 0.02, p[2]] }));
  // microphone holes
  const mics: P3[] = [];
  for (let i = 0; i < 6; i++) mics.push([Math.cos((i / 6) * Math.PI * 2 + 0.5) * 0.45, top + 0.003, Math.sin((i / 6) * Math.PI * 2 + 0.5) * 0.45]);
  mics.forEach((p) => put(g, 'mic-array', cyl(0.03, 0.012, 16), DARK, { at: p }));
  put(g, 'mic-array', cyl(0.03, 0.012, 16), DARK, { at: [0, top + 0.003, 0] });
  put(g, null, cyl(0.64, 0.05, 48), BLACK, { at: [0, -H / 2 - 0.02, 0] });
}

// ---------------------------------------------------------------- laptop ports panel
function portsPanel(g: THREE.Group): void {
  // the left side edge of a laptop, seen head-on: a slab with the ports on its front face
  put(g, null, box(2.0, 0.42, 0.8), { color: '#a3a8b0', metal: 0.6, rough: 0.4 }, { at: [0, 0, -0.4] });
  put(g, null, box(2.0, 0.05, 0.8), BLACK, { at: [0, 0.235, -0.4] });
  put(g, null, box(2.0, 0.04, 0.8), BLACK, { at: [0, -0.23, -0.4] });
  const z = 0.0;
  const port = (part: string, x: number, w: number, h: number, shell: Finish, rounded_ = false) => {
    put(g, part, rounded_ ? rounded(w, h, 0.06, h / 2 - 0.001) : box(w, h, 0.06), shell, { at: [x, 0, z + 0.01] });
    put(g, part, rounded_ ? rounded(w - 0.04, h - 0.04, 0.03, (h - 0.04) / 2 - 0.001) : box(w - 0.04, h - 0.04, 0.03), DARK, { at: [x, 0, z + 0.045] });
  };
  // usb-a with a tongue
  port('usb-a', -0.82, 0.3, 0.14, STEEL);
  put(g, 'usb-a', box(0.24, 0.035, 0.03), { color: '#2a62c4', rough: 0.6 }, { at: [-0.82, -0.01, z + 0.065] });
  // usb-c: rounded slot with tongue
  port('usb-c', -0.48, 0.2, 0.075, STEEL, true);
  put(g, 'usb-c', box(0.13, 0.014, 0.03), DARK, { at: [-0.48, 0, z + 0.065] });
  put(g, 'usb-c', box(0.12, 0.012, 0.02), GOLD, { at: [-0.48, 0, z + 0.068] });
  // hdmi: trapezoid-ish (box with chamfer pieces)
  port('hdmi', -0.08, 0.34, 0.12, STEEL);
  put(g, 'hdmi', box(0.3, 0.012, 0.02), GOLD, { at: [-0.08, -0.03, z + 0.067] });
  put(g, 'hdmi', box(0.05, 0.05, 0.065), STEEL, { at: [-0.265, -0.05, z + 0.01], rot: [0, 0, 0.7] });
  put(g, 'hdmi', box(0.05, 0.05, 0.065), STEEL, { at: [0.105, -0.05, z + 0.01], rot: [0, 0, -0.7] });
  // ethernet: RJ45 opening with a latch notch and gold pins
  port('ethernet', 0.36, 0.34, 0.3, STEEL);
  put(g, 'ethernet', box(0.07, 0.07, 0.04), DARK, { at: [0.36, 0.15, z + 0.065] });
  for (let i = 0; i < 8; i++) put(g, 'ethernet', box(0.016, 0.07, 0.01), GOLD, { at: [0.36 - 0.1 + i * 0.0285, -0.08, z + 0.065] });
  // audio jack: round hole with a ring
  put(g, 'audio-jack', torus(0.06, 0.018), STEEL, { at: [0.72, 0, z + 0.04] });
  put(g, 'audio-jack', cyl(0.055, 0.04, 24), DARK, { at: [0.72, 0, z + 0.03], rot: [HALF, 0, 0] });
  // charging port: round barrel
  put(g, 'charging-port', torus(0.095, 0.022), STEEL, { at: [0.93, 0, z + 0.04] });
  put(g, 'charging-port', cyl(0.09, 0.04, 28), DARK, { at: [0.93, 0, z + 0.03], rot: [HALF, 0, 0] });
  put(g, 'charging-port', cyl(0.025, 0.05, 16), STEEL, { at: [0.93, 0, z + 0.045], rot: [HALF, 0, 0] });
  // small status LED
  put(g, null, cyl(0.014, 0.01, 12), { color: '#ffd24a', emissive: '#ffb300' }, { at: [-1.0, 0.13, z + 0.01], rot: [HALF, 0, 0] });
}

// ---------------------------------------------------------------- phone battery
function phoneBattery(g: THREE.Group): void {
  // the cell: a flat pouch in a blue sleeve
  put(g, 'cell', rounded(1.5, 1.0, 0.1, 0.05), { color: '#2a56a8', rough: 0.45 }, { at: [-0.1, -0.15, 0] });
  put(g, 'cell', box(1.4, 0.04, 0.115), { color: '#c7ccd4', metal: 0.7, rough: 0.4 }, { at: [-0.1, -0.62, 0] });
  put(g, 'cell', box(1.1, 0.5, 0.012), { color: '#e8edf3', rough: 0.5 }, { at: [-0.1, -0.2, 0.056] });
  // protection circuit: small green board across the top of the cell
  put(g, 'protection-circuit', box(0.9, 0.2, 0.04), PCB, { at: [-0.1, 0.46, 0] });
  const chips: [number, number][] = [[-0.4, 0.07], [-0.15, 0.1], [0.1, 0.07], [0.3, 0.06]];
  chips.forEach(([x, w]) => put(g, 'protection-circuit', box(w + 0.03, 0.07, 0.025), BLACK, { at: [-0.1 + x, 0.46, 0.03] }));
  for (let i = 0; i < 5; i++) put(g, 'protection-circuit', box(0.025, 0.04, 0.015), GOLD, { at: [-0.45 + i * 0.18, 0.54, 0.025] });
  // flex strip and connector
  put(g, 'connector', box(0.45, 0.1, 0.015), { color: '#d98a20', rough: 0.6 }, { at: [0.55, 0.46, 0] });
  put(g, 'connector', box(0.3, 0.02, 0.015), { color: '#d98a20', rough: 0.6 }, { at: [0.78, 0.46, 0] });
  put(g, 'connector', box(0.3, 0.16, 0.08), WHITE, { at: [0.95, 0.46, 0] });
  for (let i = 0; i < 4; i++) put(g, 'connector', box(0.03, 0.1, 0.09), GOLD, { at: [0.87 + i * 0.07, 0.46, 0] });
}

// ---------------------------------------------------------------- bulb circuit
function bulbCircuit(g: THREE.Group): void {
  put(g, null, box(2.0, 0.08, 1.1), TABLE, { at: [0, -0.54, 0] });
  const y0 = -0.5;
  // cell lying on its side on the left
  put(g, 'cell', cyl(0.14, 0.62, 28), { color: '#b6561b', rough: 0.4, metal: 0.3 }, { at: [-0.72, y0 + 0.14, 0.3], rot: [0, 0, HALF] });
  put(g, 'cell', cyl(0.145, 0.16, 28), { color: '#1f6d3b', rough: 0.5 }, { at: [-0.72, y0 + 0.14, 0.3], rot: [0, 0, HALF] });
  put(g, 'cell', cyl(0.05, 0.05, 16), ALU, { at: [-0.37, y0 + 0.14, 0.3], rot: [0, 0, HALF] });
  put(g, 'cell', cyl(0.14, 0.02, 28), ALU, { at: [-1.04, y0 + 0.14, 0.3], rot: [0, 0, HALF] });
  // switch (knife style): base plate, two terminals, hinged lever
  put(g, 'switch', box(0.6, 0.05, 0.3), { color: '#6a4a2a', rough: 0.7 }, { at: [0.0, y0 + 0.045, 0.3] });
  put(g, 'switch', cyl(0.045, 0.1, 16), GOLD, { at: [-0.2, y0 + 0.12, 0.3] });
  put(g, 'switch', cyl(0.045, 0.1, 16), GOLD, { at: [0.2, y0 + 0.12, 0.3] });
  put(g, 'switch', box(0.46, 0.025, 0.06), ALU, { at: [0.0, y0 + 0.19, 0.3], rot: [0, 0, 0.18] });
  put(g, 'switch', box(0.05, 0.1, 0.1), RED, { at: [0.22, y0 + 0.23, 0.3] });
  // bulb on a holder at the right
  put(g, null, cyl(0.2, 0.06, 28), { color: '#7a5a38', rough: 0.7 }, { at: [0.75, y0 + 0.03, -0.1] });
  put(g, 'bulb', cyl(0.12, 0.18, 24), ALU, { at: [0.75, y0 + 0.15, -0.1] });
  put(g, 'bulb', sphere(0.26, 32, 24), { color: '#f7f3d8', rough: 0.1, emissive: '#ffe58a' }, { at: [0.75, y0 + 0.43, -0.1] });
  put(g, 'bulb', cyl(0.012, 0.28, 8), STEEL, { at: [0.75, y0 + 0.37, -0.1] });
  put(g, 'bulb', torus(0.05, 0.008), { color: '#ffb300', emissive: '#ff9a00' }, { at: [0.75, y0 + 0.5, -0.1] });
  // wires: cell -> switch -> bulb -> back to cell
  const w: Finish = { color: '#c62828', rough: 0.5 };
  const wb: Finish = { color: '#1c1c1c', rough: 0.5 };
  put(g, 'wires', tube([[-0.37, y0 + 0.14, 0.3], [-0.3, y0 + 0.14, 0.3], [-0.25, y0 + 0.16, 0.3], [-0.2, y0 + 0.16, 0.3]], 0.018), w);
  put(g, 'wires', tube([[0.2, y0 + 0.16, 0.3], [0.35, y0 + 0.1, 0.35], [0.55, y0 + 0.1, 0.1], [0.69, y0 + 0.12, -0.1]], 0.018), w);
  put(g, 'wires', tube([[0.81, y0 + 0.12, -0.1], [0.9, y0 + 0.06, -0.3], [0.2, y0 + 0.06, -0.45], [-0.6, y0 + 0.06, -0.4], [-1.04, y0 + 0.12, 0.0], [-1.1, y0 + 0.14, 0.3]], 0.018), wb);
}

// ---------------------------------------------------------------- breadboard with LED
function breadboardLed(g: THREE.Group): void {
  const W = 1.6, D = 1.1, T = 0.1;
  const cx = -0.15;
  put(g, 'breadboard', box(W, T, D), WHITE, { at: [cx, 0, 0] });
  put(g, 'breadboard', box(W - 0.1, 0.012, 0.045), { color: '#bdb9ae', rough: 0.7 }, { at: [cx, T / 2 + 0.004, 0] }); // centre trench
  // power rails (red and blue stripes) at top and bottom
  put(g, 'breadboard', box(W - 0.15, 0.006, 0.014), RED, { at: [cx, T / 2 + 0.003, -0.42] });
  put(g, 'breadboard', box(W - 0.15, 0.006, 0.014), BLUE, { at: [cx, T / 2 + 0.003, -0.34] });
  put(g, 'breadboard', box(W - 0.15, 0.006, 0.014), RED, { at: [cx, T / 2 + 0.003, 0.34] });
  put(g, 'breadboard', box(W - 0.15, 0.006, 0.014), BLUE, { at: [cx, T / 2 + 0.003, 0.42] });
  // hole grid: terminal rows and rails
  const holes: P3[] = [];
  const hy = T / 2 + 0.003;
  const xAt = (i: number) => cx - W / 2 + 0.12 + i * 0.1;
  for (let i = 0; i < 14; i++) {
    for (let r = 0; r < 5; r++) {
      holes.push([xAt(i), hy, -0.2 - r * 0.0 + (r - 5) * 0.0 - 0.05 - r * 0.05 + 0.2 - 0.0]);
    }
  }
  holes.length = 0;
  for (let i = 0; i < 14; i++) {
    for (let r = 0; r < 5; r++) {
      holes.push([xAt(i), hy, -0.07 - r * 0.075]);
      holes.push([xAt(i), hy, 0.07 + r * 0.075]);
    }
  }
  for (let i = 0; i < 14; i++) for (const z of [-0.45 - 0.0, -0.375, 0.375, 0.45]) if (i % 6 !== 5) holes.push([xAt(i) + 0.0, hy, z + (z < 0 ? -0.0 : 0)]);
  instanced(g, 'breadboard', box(0.03, 0.008, 0.03), DARK, holes);

  // resistor lying across two holes, with colour bands (brown, black, red, gold)
  const ry = T / 2 + 0.09;
  const rx0 = xAt(1), rx1 = xAt(5), rz = 0.22;
  put(g, 'resistor', cyl(0.007, 0.07, 8), STEEL, { at: [rx0, T / 2 + 0.03, rz] });
  put(g, 'resistor', cyl(0.007, 0.07, 8), STEEL, { at: [rx1, T / 2 + 0.03, rz] });
  put(g, 'resistor', cyl(0.007, rx1 - rx0 - 0.0, 8), STEEL, { at: [(rx0 + rx1) / 2, ry, rz], rot: [0, 0, HALF] });
  put(g, 'resistor', cyl(0.007, 0.07, 8), STEEL, { at: [rx0, ry - 0.03, rz] });
  put(g, 'resistor', cyl(0.007, 0.07, 8), STEEL, { at: [rx1, ry - 0.03, rz] });
  const rm = (rx0 + rx1) / 2;
  put(g, 'resistor', capsule(0.04, 0.2), { color: '#d9c39a', rough: 0.7 }, { at: [rm, ry, rz], rot: [0, 0, HALF] });
  const bands: [number, Finish][] = [[-0.07, { color: '#6b3a1c' }], [-0.035, { color: '#111111' }], [0.0, RED], [0.075, { color: '#d4a937', metal: 0.8 }]];
  bands.forEach(([dx, f]) => put(g, 'resistor', cyl(0.0425, 0.017, 16), f, { at: [rm + dx, ry, rz], rot: [0, 0, HALF] }));

  // LED: two legs in holes, clear red dome
  const lx = xAt(9);
  put(g, 'led', cyl(0.006, 0.28, 8), STEEL, { at: [lx, T / 2 + 0.07, -0.07 - 0.075 * 2 - 0.0] });
  put(g, 'led', cyl(0.006, 0.2, 8), STEEL, { at: [lx + 0.1, T / 2 + 0.05, -0.07 - 0.075 * 2 - 0.0] });
  put(g, 'led', cyl(0.06, 0.12, 24), { color: '#e53935', rough: 0.15, emissive: '#c62828' }, { at: [lx + 0.05, T / 2 + 0.2, -0.22] });
  put(g, 'led', sphere(0.06, 24, 16), { color: '#e53935', rough: 0.15, emissive: '#c62828' }, { at: [lx + 0.05, T / 2 + 0.26, -0.22] });
  put(g, 'led', cyl(0.067, 0.02, 24), { color: '#e53935', rough: 0.15, emissive: '#c62828' }, { at: [lx + 0.05, T / 2 + 0.135, -0.22] });
  put(g, 'led', cyl(0.006, 0.19, 8), STEEL, { at: [lx, T / 2 + 0.06, -0.22] });
  put(g, 'led', cyl(0.006, 0.19, 8), STEEL, { at: [lx + 0.1, T / 2 + 0.06, -0.22] });
  put(g, 'led', cyl(0.067, 0.08, 24), { color: '#e53935', rough: 0.15, emissive: '#c62828' }, { at: [lx + 0.05, T / 2 + 0.2, -0.22] });

  // jumper wires: tubes from a rail to the resistor and from the LED to the other rail
  const jy = T / 2 + 0.01;
  put(g, 'jumper-wires', tube([[xAt(0), jy, 0.34], [xAt(0), jy + 0.15, 0.3], [xAt(1) - 0.0, jy + 0.12, rz + 0.0], [rx0, jy, rz]], 0.014), { color: '#c62828', rough: 0.5 });
  put(g, 'jumper-wires', tube([[rx1, jy, 0.22], [rx1 + 0.12, jy + 0.12, 0.05], [lx, jy + 0.1, -0.1], [lx, jy, -0.22]], 0.014), { color: '#f2c200', rough: 0.5 });
  put(g, 'jumper-wires', tube([[lx + 0.1, jy, -0.22], [lx + 0.14, jy + 0.16, -0.3], [xAt(11), jy + 0.2, -0.38], [xAt(11), jy, -0.375]], 0.014), { color: '#1c1c1c', rough: 0.5 });

  // 9 V battery on the right, with a snap connector and two leads
  const bx = 0.95;
  put(g, 'battery', box(0.3, 0.55, 0.17), { color: '#1b1b1d', rough: 0.55 }, { at: [bx, 0.17, 0.0] });
  put(g, 'battery', box(0.3, 0.2, 0.172), { color: '#d4a937', rough: 0.5 }, { at: [bx, 0.34, 0.0] });
  put(g, 'battery', box(0.3, 0.06, 0.18), { color: '#9a9ea6', metal: 0.7, rough: 0.4 }, { at: [bx, -0.12, 0.0] });
  put(g, 'battery', cyl(0.045, 0.06, 20), ALU, { at: [bx - 0.07, 0.47, 0.0] });
  put(g, 'battery', cyl(0.05, 0.05, 6), ALU, { at: [bx + 0.07, 0.47, 0.0] });
  put(g, 'battery', box(0.2, 0.1, 0.12), BLACK, { at: [bx, 0.52, 0.0] });
  put(g, 'battery', tube([[bx - 0.07, 0.52, 0.0], [bx - 0.2, 0.6, 0.15], [0.55, 0.3, 0.3], [0.55, T / 2 + 0.05, 0.34]], 0.016), { color: '#c62828' });
  put(g, 'battery', tube([[bx + 0.07, 0.52, 0.0], [bx + 0.05, 0.68, -0.2], [0.58, 0.35, -0.38], [0.55, T / 2 + 0.05, -0.375]], 0.016), { color: '#1c1c1c' });
}

// ---------------------------------------------------------------- microcontroller board
function microcontroller(g: THREE.Group): void {
  const W = 1.9, D = 1.2, T = 0.05;
  put(g, null, box(W, T, D), { color: '#1b4f8f', rough: 0.5 }, { at: [0, 0, 0] }); // generic blue development board, no logos
  const top = T / 2;
  const x0 = -W / 2;
  // USB port (left edge, upper)
  put(g, 'usb-port', box(0.38, 0.22, 0.34), ALU, { at: [x0 + 0.1, top + 0.11, -0.3] });
  put(g, 'usb-port', box(0.03, 0.12, 0.24), DARK, { at: [x0 - 0.09, top + 0.11, -0.3] });
  // power jack (left edge, lower)
  put(g, 'power-jack', box(0.36, 0.22, 0.3), BLACK, { at: [x0 + 0.08, top + 0.11, 0.33] });
  put(g, 'power-jack', cyl(0.07, 0.04, 20), DARK, { at: [x0 - 0.1, top + 0.11, 0.33], rot: [0, 0, HALF] });
  put(g, 'power-jack', cyl(0.018, 0.05, 10), STEEL, { at: [x0 - 0.1, top + 0.11, 0.33], rot: [0, 0, HALF] });
  // reset button: square base + round cap
  put(g, 'reset-button', box(0.14, 0.05, 0.14), STEEL, { at: [-0.62, top + 0.025, -0.3] });
  put(g, 'reset-button', cyl(0.045, 0.05, 18), { color: '#c62828', rough: 0.5 }, { at: [-0.62, top + 0.07, -0.3] });
  // on-board LED
  put(g, 'onboard-led', box(0.06, 0.03, 0.04), { color: '#ffc400', emissive: '#ff9100', rough: 0.3 }, { at: [-0.1, top + 0.015, -0.4] });
  put(g, null, box(0.06, 0.03, 0.04), { color: '#29d36a', emissive: '#1ea84f', rough: 0.3 }, { at: [0.0, top + 0.015, -0.4] });
  // processor: square flat-pack chip with pins on four sides
  put(g, 'processor', box(0.5, 0.07, 0.5), BLACK, { at: [0.3, top + 0.035, 0.05] });
  put(g, 'processor', cyl(0.035, 0.012, 14), { color: '#2b2e33', rough: 0.6 }, { at: [0.1, top + 0.075, -0.13] });
  for (let i = 0; i < 12; i++) {
    const o = -0.22 + i * 0.04;
    put(g, 'processor', box(0.06, 0.01, 0.02), STEEL, { at: [0.3 + o, top + 0.015, 0.05 - 0.27] });
    put(g, 'processor', box(0.06, 0.01, 0.02), STEEL, { at: [0.3 + o, top + 0.015, 0.05 + 0.27] });
    put(g, 'processor', box(0.02, 0.01, 0.06), STEEL, { at: [0.3 - 0.27, top + 0.015, 0.05 + o] });
    put(g, 'processor', box(0.02, 0.01, 0.06), STEEL, { at: [0.3 + 0.27, top + 0.015, 0.05 + o] });
  }
  // small crystal and a few capacitors (decoration)
  put(g, null, box(0.16, 0.05, 0.07), ALU, { at: [-0.3, top + 0.025, 0.1] });
  [[-0.45, 0.35], [-0.3, 0.35], [-0.15, 0.35], [-0.45, 0.45]].forEach(([x, z]) => put(g, null, box(0.07, 0.03, 0.04), { color: '#c9b79c', rough: 0.7 }, { at: [x, top + 0.015, z] }));
  // header pins along the top and bottom edges
  const hz = D / 2 - 0.06;
  for (const s of [-1, 1]) {
    put(g, 'pins', box(1.5, 0.09, 0.1), BLACK, { at: [0.15, top + 0.045, s * hz] });
    const pts: P3[] = [];
    for (let i = 0; i < 15; i++) pts.push([-0.55 + i * 0.1, top + 0.17, s * hz]);
    instanced(g, 'pins', box(0.025, 0.2, 0.025), GOLD, pts);
  }
  // mounting holes
  [[-0.8, -0.45], [0.82, -0.45], [0.82, 0.3]].forEach(([x, z]) => put(g, null, cyl(0.045, 0.06, 16), { color: '#d8d2c0', rough: 0.9 }, { at: [x, 0, z] }));
}

// ---------------------------------------------------------------- sensor robot car
function sensorRobot(g: THREE.Group): void {
  // +Z is the front of the robot
  const wheelY = -0.08;
  put(g, null, rounded(1.1, 1.5, 0.05, 0.12), { color: '#dfe6ea', rough: 0.35, metal: 0.05 }, { at: [0, 0, 0.0], rot: [HALF, 0, 0] }); // clear acrylic chassis
  // wheels and motors on both sides
  for (const s of [-1, 1]) {
    put(g, 'motors', box(0.22, 0.2, 0.42), { color: '#f2c200', rough: 0.55 }, { at: [s * 0.4, -0.07, -0.15] });
    put(g, 'motors', cyl(0.04, 0.12, 14), STEEL, { at: [s * 0.55, -0.07, -0.15], rot: [0, 0, HALF] });
    put(g, 'wheels', cyl(0.3, 0.16, 36), { color: '#1a1a1c', rough: 0.9 }, { at: [s * 0.68, wheelY, -0.15], rot: [0, 0, HALF] });
    put(g, 'wheels', cyl(0.17, 0.17, 24), { color: '#f2f0ea', rough: 0.5 }, { at: [s * 0.68, wheelY, -0.15], rot: [0, 0, HALF] });
    put(g, 'wheels', cyl(0.04, 0.2, 12), STEEL, { at: [s * 0.68, wheelY, -0.15], rot: [0, 0, HALF] });
  }
  // rear caster ball
  put(g, null, cyl(0.04, 0.12, 12), STEEL, { at: [0, -0.09, -0.62] });
  put(g, null, sphere(0.07, 20, 14), STEEL, { at: [0, -0.2, -0.62] });
  // battery pack (4 x AA holder) on top, rear
  put(g, 'battery-pack', box(0.55, 0.16, 0.38), { color: '#24262b', rough: 0.7 }, { at: [0, 0.13, -0.38] });
  for (let i = 0; i < 4; i++) put(g, 'battery-pack', cyl(0.045, 0.34, 14), { color: '#c9a227', metal: 0.4, rough: 0.4 }, { at: [-0.19 + i * 0.127, 0.22, -0.38], rot: [HALF, 0, 0] });
  put(g, 'battery-pack', tube([[0.2, 0.15, -0.58], [0.3, 0.1, -0.7], [0.2, 0.1, -0.2]], 0.012), { color: '#c62828' });
  // controller board on top, centre
  put(g, 'controller-board', box(0.7, 0.04, 0.52), { color: '#1b4f8f', rough: 0.5 }, { at: [0, 0.1, 0.12] });
  put(g, 'controller-board', box(0.18, 0.08, 0.22), ALU, { at: [-0.22, 0.16, 0.12] });
  put(g, 'controller-board', box(0.2, 0.05, 0.2), BLACK, { at: [0.12, 0.14, 0.14] });
  for (const s of [-1, 1]) {
    put(g, 'controller-board', box(0.6, 0.06, 0.04), BLACK, { at: [0, 0.15, 0.12 + s * 0.23] });
    const pts: P3[] = [];
    for (let i = 0; i < 10; i++) pts.push([-0.27 + i * 0.06, 0.22, 0.12 + s * 0.23]);
    instanced(g, 'controller-board', box(0.014, 0.1, 0.014), GOLD, pts);
  }
  // ultrasonic sensor: blue board with two round "eyes", at the front
  put(g, 'ultrasonic-sensor', box(0.62, 0.22, 0.04), { color: '#1b4f8f', rough: 0.5 }, { at: [0, 0.22, 0.7] });
  for (const s of [-1, 1]) {
    put(g, 'ultrasonic-sensor', cyl(0.1, 0.12, 28), ALU, { at: [s * 0.18, 0.22, 0.78], rot: [HALF, 0, 0] });
    put(g, 'ultrasonic-sensor', cyl(0.075, 0.02, 24), DARK, { at: [s * 0.18, 0.22, 0.845], rot: [HALF, 0, 0] });
  }
  put(g, 'ultrasonic-sensor', cyl(0.025, 0.04, 14), STEEL, { at: [0, 0.2, 0.75], rot: [HALF, 0, 0] });
  put(g, null, box(0.5, 0.06, 0.08), { color: '#dfe6ea', rough: 0.35 }, { at: [0, 0.07, 0.68] }); // bracket
  // line sensors underneath at the front
  for (const s of [-0.3, -0.1, 0.1, 0.3]) {
    put(g, 'line-sensors', box(0.1, 0.03, 0.14), { color: '#16181c', rough: 0.6 }, { at: [s, -0.1, 0.62] });
    put(g, 'line-sensors', cyl(0.025, 0.02, 12), { color: '#ff3b30', emissive: '#d32f2f' }, { at: [s - 0.02, -0.12, 0.66] });
    put(g, 'line-sensors', cyl(0.02, 0.02, 12), { color: '#2a2a2e', rough: 0.3 }, { at: [s + 0.025, -0.12, 0.66] });
  }
  put(g, 'line-sensors', box(0.9, 0.02, 0.06), PCB, { at: [0, -0.07, 0.58] });
}

// ---------------------------------------------------------------- ceiling fan
function ceilingFan(g: THREE.Group): void {
  const fx = -0.3;
  // ceiling slab and canopy
  put(g, null, box(1.6, 0.06, 1.0), { color: '#d8d6cf', rough: 0.9 }, { at: [fx, 0.97, 0] });
  put(g, null, cone(0.07, 0.14, 0.1, 24), { color: '#e6e3dc', rough: 0.5 }, { at: [fx, 0.89, 0] });
  // down-rod
  put(g, 'rod', cyl(0.028, 0.46, 16), { color: '#cfd2d6', metal: 0.5, rough: 0.4 }, { at: [fx, 0.62, 0] });
  // motor housing
  put(g, 'motor-housing', cone(0.1, 0.2, 0.12, 36), { color: '#e6e3dc', rough: 0.5 }, { at: [fx, 0.34, 0] });
  put(g, 'motor-housing', cyl(0.22, 0.16, 40), { color: '#e6e3dc', rough: 0.5 }, { at: [fx, 0.2, 0] });
  put(g, 'motor-housing', cone(0.2, 0.12, 0.1, 36), { color: '#e6e3dc', rough: 0.5 }, { at: [fx, 0.07, 0] });
  put(g, 'motor-housing', sphere(0.06, 20, 12), { color: '#b9a88a', rough: 0.4 }, { at: [fx, 0.0, 0] });
  // three blades with blade irons (arms)
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.4;
    const arm = new THREE.Group();
    arm.position.set(fx, 0.14, 0);
    arm.rotation.y = a;
    put(arm, 'blades', box(0.22, 0.015, 0.05), { color: '#555a60', metal: 0.6, rough: 0.5 }, { at: [0.3, -0.0, 0] });
    const blade = put(arm, 'blades', box(0.62, 0.02, 0.2), { color: '#a07a4b', rough: 0.7 }, { at: [0.64, -0.02, 0] });
    blade.rotation.x = 0.1;
    put(arm, 'blades', cyl(0.022, 0.05, 10), STEEL, { at: [0.5, 0.0, 0.0] });
    g.add(arm);
  }
  // wall plate with regulator, separate from the fan
  put(g, null, box(0.46, 1.0, 0.04), { color: '#efeee8', rough: 0.8 }, { at: [0.95, 0.0, -0.3] });
  put(g, null, box(0.2, 0.6, 0.015), { color: '#d8d6cf', rough: 0.7 }, { at: [0.95, 0.22, -0.268] });
  put(g, 'regulator', rounded(0.3, 0.3, 0.05, 0.05), { color: '#efeee8', rough: 0.6 }, { at: [0.95, -0.2, -0.26] });
  put(g, 'regulator', cyl(0.095, 0.05, 32), { color: '#d4a937', metal: 0.7, rough: 0.35 }, { at: [0.95, -0.2, -0.22], rot: [HALF, 0, 0] });
  put(g, 'regulator', box(0.025, 0.1, 0.03), BLACK, { at: [0.95, -0.15, -0.19] });
  for (let i = 0; i < 6; i++) put(g, 'regulator', box(0.03, 0.01, 0.02), BLACK, { at: [0.95 + Math.cos(-0.9 + i * 0.36 - 0.0) * 0.15, -0.2 + Math.sin(-0.9 + i * 0.36) * 0.15, -0.23] });
}

// ---------------------------------------------------------------- smart TV
function smartTv(g: THREE.Group): void {
  const W = 1.9, H = 1.1;
  const cy = 0.2;
  put(g, null, box(2.0, 0.06, 0.9), TABLE, { at: [0, -0.62, 0.15] });
  put(g, null, rounded(W, H, 0.07, 0.03), BLACK, { at: [0, cy, 0] });
  put(g, 'screen', box(W - 0.1, H - 0.1, 0.01), GLASS, { at: [0, cy + 0.01, 0.04] });
  put(g, 'screen', box(0.5, 0.35, 0.012), { color: '#1b3a66', emissive: '#102a52', rough: 0.2 }, { at: [-0.45, cy + 0.15, 0.047] });
  put(g, 'screen', box(0.5, 0.35, 0.012), { color: '#6a2a52', emissive: '#4a1a3a', rough: 0.2 }, { at: [0.15, cy + 0.15, 0.047] });
  put(g, 'screen', box(0.5, 0.35, 0.012), { color: '#1f5a4a', emissive: '#103c30', rough: 0.2 }, { at: [0.75, cy + 0.15, 0.047] });
  put(g, 'screen', box(0.5, 0.2, 0.012), { color: '#3a4258', emissive: '#252c40', rough: 0.2 }, { at: [-0.45, cy - 0.17, 0.047] });
  put(g, 'screen', box(0.5, 0.2, 0.012), { color: '#7a5a1a', emissive: '#4a3610', rough: 0.2 }, { at: [0.15, cy - 0.17, 0.047] });
  put(g, null, box(W - 0.02, 0.012, 0.05), { color: '#2a2d33', metal: 0.6, rough: 0.4 }, { at: [0, cy - H / 2 + 0.006, 0.0] });
  // microphone: small pinhole at the bottom bezel
  put(g, 'microphone', cyl(0.018, 0.01, 14), { color: '#050607', rough: 0.9 }, { at: [0.0, cy - H / 2 + 0.03, 0.037], rot: [HALF, 0, 0] });
  put(g, null, cyl(0.01, 0.01, 10), { color: '#22c55e', emissive: '#22c55e' }, { at: [0.8, cy - H / 2 + 0.03, 0.037], rot: [HALF, 0, 0] });
  // stand: short neck and a wide foot
  put(g, 'stand', box(0.22, 0.22, 0.05), STEEL, { at: [0, cy - H / 2 - 0.1, -0.02] });
  put(g, 'stand', box(0.8, 0.04, 0.38), STEEL, { at: [0, -0.57, 0.0] });
  put(g, 'stand', box(0.82, 0.02, 0.4), { color: '#2a2d33', rough: 0.6 }, { at: [0, -0.595, 0.0] });
  // remote on the table, lying flat in front
  put(g, 'remote', rounded(0.14, 0.52, 0.04, 0.04), BLACK, { at: [0.65, -0.57, 0.55], rot: [HALF, 0, 0.3] });
  const rr = new THREE.Group();
  rr.position.set(0.65, -0.545, 0.55);
  rr.rotation.y = 0.3;
  put(rr, 'remote', cyl(0.035, 0.012, 20), RED, { at: [0, 0, -0.2] });
  put(rr, 'remote', cyl(0.07, 0.012, 24), { color: '#3a3f47', rough: 0.6 }, { at: [0, 0, -0.08] });
  for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) put(rr, 'remote', box(0.035, 0.012, 0.03), { color: '#4a4f58', rough: 0.6 }, { at: [(c - 1) * 0.045, 0, 0.03 + r * 0.05] });
  g.add(rr);
}

export const BUILD_C: Record<string, (g: THREE.Group) => void> = {
  'smart-speaker': smartSpeaker,
  'ports-panel': portsPanel,
  'phone-battery': phoneBattery,
  'bulb-circuit': bulbCircuit,
  'breadboard-led': breadboardLed,
  'microcontroller': microcontroller,
  'sensor-robot': sensorRobot,
  'ceiling-fan': ceilingFan,
  'smart-tv': smartTv,
};

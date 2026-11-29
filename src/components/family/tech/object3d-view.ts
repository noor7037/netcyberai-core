// The Tech Lab 3D object view (C559): three.js in its own chunk, fetched only when the 3D view starts (Object3D.tsx).
// It builds the object from its primitives (src/lib/family/tech/object3d), lights it for real materials (an indoor
// environment map, hemisphere, key and fill lights, ACES tone mapping, sRGB output), lets the child turn it with one
// finger (the page still scrolls up and down over it), names the part under a tap, and lights the part being explained
// (its own copy of the material, glowing in the app's saffron) while the camera turns gently toward it.
// Reduced motion: nothing turns or blinks by itself and the camera jumps instead of gliding.

import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { lessonColors } from '@/lib/design-tokens';
import { buildObject3D, hasObject3D } from '@/lib/family/tech/object3d';

export type Object3DHandle = { focus: (part: string | null) => void; setVisible: (on: boolean) => void; destroy: () => void };
export type Object3DOptions = { reducedMotion: boolean; onPick: (part: string | null) => void; onFail: () => void };

export { hasObject3D };

const EASE_MS = 700;
const FOV = 32;
const GLOW = new THREE.Color(lessonColors.saffron);

// A soft round shadow under the object (a radial gradient on a flat plane).
function contactShadow(): THREE.Mesh {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const x = c.getContext('2d');
  if (x) {
    const grad = x.createRadialGradient(64, 64, 4, 64, 64, 64);
    grad.addColorStop(0, 'rgba(0,0,0,0.55)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = grad;
    x.fillRect(0, 0, 128, 128);
  }
  const tex = new THREE.CanvasTexture(c);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, opacity: 0.6 }));
  m.rotation.x = -Math.PI / 2;
  return m;
}

export async function startObject3D(canvas: HTMLCanvasElement, id: string, opts: Object3DOptions): Promise<Object3DHandle | null> {
  const root = buildObject3D(id);
  if (!root) return null;
  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' });
  } catch {
    return null;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const env = pmrem.fromScene(room, 0.04).texture;
  scene.environment = env;
  scene.environmentIntensity = 0.55;
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.05, 100);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x4b5563, 0.7));
  const key = new THREE.DirectionalLight(0xffffff, 2.0);
  key.position.set(2.5, 3.5, 4);
  const fill = new THREE.DirectionalLight(0xdfe8ff, 0.7);
  fill.position.set(-4, 1, 2);
  camera.add(key, fill);
  const rim = new THREE.DirectionalLight(0xffffff, 0.6);
  rim.position.set(-1, 3, -4);
  scene.add(camera, rim);

  // Centre the object and scale it to a radius of 1.
  root.updateMatrixWorld(true);
  const bounds = new THREE.Box3().setFromObject(root);
  const ball = bounds.getBoundingSphere(new THREE.Sphere());
  const holder = new THREE.Group();
  root.position.sub(ball.center);
  holder.add(root);
  holder.scale.setScalar(1 / (ball.radius || 1));
  scene.add(holder);
  const shadow = contactShadow();
  const low = (bounds.min.y - ball.center.y) / (ball.radius || 1);
  const size = bounds.getSize(new THREE.Vector3()).multiplyScalar(1 / (ball.radius || 1));
  shadow.position.y = low - 0.005;
  shadow.scale.set(size.x * 1.5, Math.max(size.z, 0.4) * 1.6, 1);
  scene.add(shadow);

  const meshes: THREE.Mesh[] = [];
  const lights: THREE.Mesh[] = [];
  const materials = new Set<THREE.Material>();
  holder.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    meshes.push(m);
    materials.add(m.material as THREE.Material);
    if (typeof m.userData.blink === 'number') {
      // A status light gets its own material so it can blink without touching its neighbours.
      m.material = (m.material as THREE.MeshStandardMaterial).clone();
      materials.add(m.material);
      lights.push(m);
    }
  });

  const controls = new OrbitControls(camera, canvas);
  controls.enablePan = false;
  controls.enableZoom = false; // the page's scroll and pinch stay the page's
  controls.enableDamping = !opts.reducedMotion;
  controls.minPolarAngle = 0.25;
  controls.maxPolarAngle = Math.PI * 0.78;
  controls.autoRotateSpeed = 0.9;
  canvas.style.touchAction = 'pan-y'; // one finger sideways turns it; up and down still scrolls the page
  let ease: { from: THREE.Vector3; to: THREE.Vector3; fromT: THREE.Vector3; toT: THREE.Vector3; start: number } | null = null;
  let touched = false;
  let focused: string | null = null;
  const autoTurn = () => (controls.autoRotate = !opts.reducedMotion && !touched && !focused);
  autoTurn();
  controls.addEventListener('start', () => {
    touched = true;
    ease = null;
    autoTurn();
  });

  // The distance that fits a radius-1 ball in the view, whichever way the canvas is shaped.
  let fitDist = 3.4;
  const place = () => {
    const vf = THREE.MathUtils.degToRad(FOV) / 2;
    const hf = Math.atan(Math.tan(vf) * camera.aspect);
    fitDist = 1.04 / Math.sin(Math.min(vf, hf));
  };
  camera.position.set(0.55, 0.95, 2.6).setLength(fitDist);
  const resize = () => {
    const w = canvas.clientWidth || 320;
    const h = canvas.clientHeight || 240;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    place();
    if (!focused && !ease) camera.position.sub(controls.target).setLength(fitDist).add(controls.target);
  };
  resize();
  const watch = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(resize);
  watch?.observe(canvas);

  const glide = (to: THREE.Vector3, toT: THREE.Vector3) => {
    if (opts.reducedMotion) {
      camera.position.copy(to);
      controls.target.copy(toT);
      ease = null;
    } else ease = { from: camera.position.clone(), to, fromT: controls.target.clone(), toT, start: performance.now() };
  };

  const ray = new THREE.Raycaster();
  const focus = (part: string | null) => {
    focused = part && meshes.some((m) => m.userData.part === part) ? part : null;
    for (const m of meshes) {
      const lit = !!focused && m.userData.part === focused;
      const own = m.userData.litMat as THREE.MeshStandardMaterial | undefined;
      if (lit && !own) {
        const base = m.material as THREE.MeshStandardMaterial;
        const copy = base.clone();
        copy.emissive = GLOW.clone();
        copy.emissiveIntensity = 0.75;
        copy.color = base.color.clone().lerp(GLOW, 0.25);
        m.userData.baseMat = base;
        m.userData.litMat = copy;
        m.material = copy;
      } else if (!lit && own) {
        m.material = m.userData.baseMat as THREE.Material;
        own.dispose();
        delete m.userData.litMat;
        delete m.userData.baseMat;
      }
    }
    autoTurn();
    if (!focused) {
      // Back to the whole object, from where the camera is now.
      const dir = camera.position.clone().sub(controls.target).normalize();
      glide(dir.multiplyScalar(fitDist), new THREE.Vector3());
      return;
    }
    holder.updateMatrixWorld(true);
    const box = new THREE.Box3();
    for (const m of meshes) if (m.userData.part === focused) box.expandByObject(m);
    if (box.isEmpty()) return;
    const c = box.getCenter(new THREE.Vector3());
    // Turn toward the part, seen from a little above: of the headings round the object, the one nearest the camera's
    // now (leaning toward the part's own side) from which the part is not hidden behind something else.
    const cam = camera.position.clone().sub(controls.target);
    const now = Math.atan2(cam.x, cam.z);
    const toward = Math.hypot(c.x, c.z) > 0.15 ? Math.atan2(c.x, c.z) : now;
    const y = Math.max(-0.1, Math.min(0.6, 0.28 + (c.length() > 0.15 ? (c.y / c.length()) * 0.3 : 0)));
    const across = Math.sqrt(1 - y * y);
    const target = c.clone().multiplyScalar(0.35);
    const along = (a: number) => new THREE.Vector3(Math.sin(a) * across, y, Math.cos(a) * across);
    const turn = (d: number) => Math.atan2(Math.sin(d), Math.cos(d));
    const start = now + turn(toward - now) * 0.6;
    const seen = (a: number) => {
      const from = target.clone().add(along(a).multiplyScalar(fitDist * 0.88));
      ray.set(from, c.clone().sub(from).normalize());
      const first = ray.intersectObjects(meshes, false).find((h) => h.object.userData.part || !(h.object as THREE.Mesh<THREE.BufferGeometry, THREE.Material>).material.transparent);
      // Seen when the first thing the eye meets is the part, or nothing stands in front of the part's own box (a socket
      // set into the case is met by the case at the box's face).
      const entry = ray.ray.intersectBox(box, new THREE.Vector3());
      return first?.object.userData.part === focused || (!!first && !!entry && first.distance >= entry.distanceTo(from) - 0.02);
    };
    const offsets = [0, 0.5, -0.5, 1, -1, 1.6, -1.6, 2.3, -2.3, Math.PI];
    const heading = start + (offsets.find((o) => seen(start + o)) ?? 0);
    const dir = along(heading);
    glide(target.clone().add(dir.multiplyScalar(fitDist * 0.88)), target);
  };

  // A tap (not a drag) names the part under the finger.
  let down: { x: number; y: number } | null = null;
  const onDown = (e: PointerEvent) => (down = { x: e.clientX, y: e.clientY });
  const onUp = (e: PointerEvent) => {
    if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6) return void (down = null);
    down = null;
    const rect = canvas.getBoundingClientRect();
    ray.setFromCamera(new THREE.Vector2(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1), camera);
    // Glass in front (the tower's side panel) never hides a part behind it; anything else solid does.
    const hit = ray.intersectObjects(meshes, false).find((h) => h.object.userData.part || !(h.object as THREE.Mesh<THREE.BufferGeometry, THREE.Material>).material.transparent);
    const part = (hit?.object.userData.part as string | undefined) ?? null;
    opts.onPick(part);
  };
  canvas.addEventListener('pointerdown', onDown);
  canvas.addEventListener('pointerup', onUp);
  const lost = (e: Event) => {
    e.preventDefault();
    opts.onFail();
  };
  canvas.addEventListener('webglcontextlost', lost);

  let frame = 0;
  let running = false;
  let gone = false;
  const tick = (now: number) => {
    if (gone || !running) return;
    if (ease) {
      const t = Math.min(1, (now - ease.start) / EASE_MS);
      const k = t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
      camera.position.lerpVectors(ease.from, ease.to, k);
      controls.target.lerpVectors(ease.fromT, ease.toT, k);
      if (t >= 1) ease = null;
    }
    if (!opts.reducedMotion) {
      for (const m of lights) {
        const mat = m.material as THREE.MeshStandardMaterial;
        if (m.userData.litMat) continue;
        mat.emissiveIntensity = Math.sin(now / 260 + (m.userData.blink as number) * 4) > -0.3 ? 1 : 0.15;
      }
    }
    controls.update();
    renderer.render(scene, camera);
    frame = requestAnimationFrame(tick);
  };
  const setVisible = (on: boolean) => {
    if (gone || on === running) return;
    running = on;
    if (on) frame = requestAnimationFrame(tick);
    else cancelAnimationFrame(frame);
  };
  setVisible(true);

  return {
    focus,
    setVisible,
    destroy: () => {
      gone = true;
      running = false;
      cancelAnimationFrame(frame);
      watch?.disconnect();
      canvas.removeEventListener('pointerdown', onDown);
      canvas.removeEventListener('pointerup', onUp);
      canvas.removeEventListener('webglcontextlost', lost);
      controls.dispose();
      for (const m of meshes) {
        m.geometry.dispose();
        (m.userData.litMat as THREE.Material | undefined)?.dispose();
        if (m.userData.baseMat) m.material = m.userData.baseMat as THREE.Material;
      }
      // The builders share one material per finish across objects; three.js uploads it again if it is used later.
      for (const mat of materials) mat.dispose();
      shadow.geometry.dispose();
      (shadow.material as THREE.MeshBasicMaterial).map?.dispose();
      (shadow.material as THREE.Material).dispose();
      env.dispose();
      pmrem.dispose();
      room.dispose();
      renderer.dispose();
    },
  };
}

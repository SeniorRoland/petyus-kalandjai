// Petyus kalandjai – 3. rész: a család autója – fekete kombi. Az ablakai üvegek (áttetszők: belátni, látszanak az ülések, a
// kormány, a műszerfal, és aki bent ül), a bal oldali két ajtaja nyitható (a sofőré és a mögötte lévő – ezeken szállnak ki).
// Helyi koordináták: az orra +z felé, a bal oldala +x (mint a szereplőknél), y = 0 a talaj.
import * as THREE from 'three';
import { partMesh } from '../world.js';
import { scene } from '../scene.js';

const BODY = 0x16181c, TRIM = 0x0b0c0e, CHROME = 0xb9bec4, SEAT = 0x3b3d42, DASH = 0x24262a, TYRE = 0x1a1a1a, RIM = 0x8d939a;
const glassMat = new THREE.MeshLambertMaterial({ color: 0x9cc4dc, transparent: true, opacity: 0.28, depthWrite: false, side: THREE.DoubleSide, emissive: 0x1a2a36 });
const W = 0.92, BELT = 0.98, ROOF = 1.8, FRONT = 2.4, BACK = -2.4;

function pane(w, h, x, y, z, ry = 0, rx = 0) {   // a sheet of glass (its centre, its turn)
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), glassMat); m.position.set(x, y, z); m.rotation.order = 'YXZ'; m.rotation.set(rx, ry, 0); m.renderOrder = 3; return m;
}
// a door on the left side: hinged at its front edge (z1), it reaches back to z0; panel below the belt line, frame and glass above
function door(z0, z1) {
  const pivot = new THREE.Group(); pivot.position.set(W, 0, z1);
  const L = z1 - z0;
  pivot.add(partMesh((b) => {
    b.bx(-0.04, 0.32, -L / 2, 0.08, BELT - 0.32, L - 0.02, BODY, 0, 0.015);
    b.bx(-0.02, BELT - 0.06, -L / 2, 0.09, 0.04, L - 0.02, CHROME, 0, 0);               // the chrome strip
    b.bx(0.005, 0.7, -L + 0.18, 0.03, 0.04, 0.14, CHROME, 0, 0);                       // the handle
    b.bx(-0.05, ROOF - 0.08, -L / 2, 0.05, 0.05, L - 0.02, TRIM, 0, 0);                // the frame: top…
    b.bx(-0.05, BELT, -0.03, 0.05, ROOF - BELT - 0.06, 0.05, TRIM, 0, 0);              // …front…
    b.bx(-0.05, BELT, -L + 0.03, 0.05, ROOF - BELT - 0.06, 0.05, TRIM, 0, 0);          // …back
  }));
  pivot.add(pane(L - 0.1, ROOF - BELT - 0.12, -0.05, (BELT + ROOF - 0.08) / 2, -L / 2, Math.PI / 2));
  return { pivot, open: 0, target: 0 };
}

export function buildCar(x, z, heading, groundY) {
  const root = new THREE.Group(); root.position.set(x, groundY, z); root.rotation.y = heading;
  // the body: sills, the right side, the nose (bonnet), the tail; the left side's middle is the doors
  root.add(partMesh((b) => {
    b.bx(0, 0.3, 0, 2 * W - 0.16, 0.12, FRONT - BACK, BODY, 0, 0.01);                       // the floor pan
    b.bx(-W + 0.04, 0.32, (FRONT + BACK) / 2, 0.08, BELT - 0.32, FRONT - BACK - 0.2, BODY, 0, 0.015);   // the right side
    b.bx(W - 0.04, 0.32, 1.65, 0.08, BELT - 0.32, 1.3, BODY, 0, 0.015);                     // the left front wing
    b.bx(W - 0.04, 0.32, -1.85, 0.08, BELT - 0.32, 1.1, BODY, 0, 0.015);                    // the left rear wing
    b.bx(0, 0.32, 1.85, 2 * W, BELT - 0.32 - 0.04, 1.1, BODY, 0, 0.015);                    // the bonnet's block
    b.bx(0, BELT - 0.04, 1.85, 2 * W - 0.06, 0.04, 1.1, BODY, 0, 0);
    b.bx(0, 0.32, -2.2, 2 * W, BELT - 0.32, 0.4, BODY, 0, 0.015);                           // the tail (the boot's door below the glass)
    b.bx(0, 0.22, FRONT - 0.05, 2 * W - 0.1, 0.22, 0.14, TRIM, 0, 0);                       // the bumpers
    b.bx(0, 0.22, BACK + 0.05, 2 * W - 0.1, 0.22, 0.14, TRIM, 0, 0);
    for (const s of [-1, 1]) {
      b.bx(s * 0.6, 0.66, FRONT - 0.02, 0.34, 0.12, 0.06, 0xf5f2e8, 0, 0);                // the headlights
      b.bx(s * 0.72, 0.68, BACK + 0.01, 0.2, 0.16, 0.06, 0xc0262a, 0, 0);                 // the tail lights
      b.bx(s * (W - 0.03), ROOF + 0.02, -0.5, 0.05, 0.05, 3.3, CHROME, 0, 0);             // the roof rails
      b.bx(s * (W + 0.07), BELT + 0.02, 0.95, 0.12, 0.09, 0.08, BODY, 0, 0);              // the mirrors
    }
    b.bx(0, 0.36, FRONT, 0.52, 0.12, 0.04, 0xf2f2f2, 0, 0); b.bx(0, 0.36, BACK, 0.52, 0.12, 0.04, 0xf2f2f2, 0, 0);   // the plates
    b.bx(0, 0.6, FRONT, 0.7, 0.16, 0.04, TRIM, 0, 0);                                        // the grille
    // the roof (an estate: long, flat to the very back), the pillars
    b.bx(0, ROOF - 0.04, -0.55, 2 * W - 0.1, 0.06, 3.55, BODY, 0, 0.01);
    for (const s of [-1, 1]) {
      b.bx(s * (W - 0.06), BELT, 1.15, 0.07, ROOF - BELT - 0.04, 0.08, BODY, 0, 0);       // A
      if (s < 0) b.bx(s * (W - 0.06), BELT, -0.27, 0.07, ROOF - BELT - 0.04, 0.12, BODY, 0, 0);   // B (the right side; the left's is on the doors)
      b.bx(s * (W - 0.06), BELT, -1.42, 0.07, ROOF - BELT - 0.04, 0.12, BODY, 0, 0);      // C
      b.bx(s * (W - 0.06), BELT, -2.3, 0.07, ROOF - BELT - 0.04, 0.12, BODY, 0, 0);       // D
    }
    // inside: the dashboard, the seats (front two, the rear bench), the boot's floor
    b.bx(0, 0.62, 1.05, 2 * W - 0.2, 0.36, 0.3, DASH, 0, 0);
    for (const s of [-1, 1]) { b.bx(s * 0.4, 0.3, 0.35, 0.5, 0.12, 0.5, SEAT, 0, 0.02); b.bx(s * 0.4, 0.42, 0.06, 0.5, 0.66, 0.12, SEAT, 0, 0.02); b.bx(s * 0.4, 1.08, 0.06, 0.26, 0.16, 0.1, SEAT, 0, 0); }
    b.bx(0, 0.3, -0.85, 2 * W - 0.26, 0.12, 0.5, SEAT, 0, 0.02); b.bx(0, 0.42, -1.14, 2 * W - 0.26, 0.62, 0.12, SEAT, 0, 0.02);
    b.bx(0, 0.42, -1.75, 2 * W - 0.26, 0.04, 0.9, TRIM, 0, 0);                                // the boot
    b.bx(0.1, 0.46, -1.8, 0.4, 0.3, 0.3, 0x2f6f4c, 0, 0.03);                                 // a bag in the boot
  }));
  // the steering wheel (the driver sits on the left: +x)
  const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.025, 6, 16), new THREE.MeshLambertMaterial({ color: 0x1b1b1b }));
  wheel.position.set(0.4, 0.95, 0.8); wheel.rotation.x = -0.35; root.add(wheel);
  // the wheels
  for (const s of [-1, 1]) for (const wz of [1.45, -1.45]) {
    const t = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.33, 0.24, 14), new THREE.MeshLambertMaterial({ color: TYRE }));
    t.rotation.z = Math.PI / 2; t.position.set(s * (W - 0.1), 0.33, wz); root.add(t);
    const r = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.25, 10), new THREE.MeshLambertMaterial({ color: RIM }));
    r.rotation.z = Math.PI / 2; r.position.copy(t.position); root.add(r);
  }
  // the glass: the windscreen (sloping), the right side's windows, the left's quarter light, the back window
  root.add(pane(2 * W - 0.14, 0.62, 0, (BELT + ROOF) / 2, 1.32, 0, -0.75));
  for (const [z0, z1] of [[-0.27, 1.15], [-1.42, -0.27], [-2.3, -1.42]]) root.add(pane(z1 - z0 - 0.08, ROOF - BELT - 0.1, -W + 0.05, (BELT + ROOF) / 2, (z0 + z1) / 2, Math.PI / 2));
  root.add(pane(0.8, ROOF - BELT - 0.1, W - 0.05, (BELT + ROOF) / 2, -1.86, Math.PI / 2));
  root.add(pane(2 * W - 0.14, ROOF - BELT - 0.08, 0, (BELT + ROOF) / 2, BACK + 0.05, 0));
  // the left doors: the driver's (front) and the one behind it
  const front = door(-0.27, 1.15), rear = door(-1.42, -0.27);
  root.add(front.pivot, rear.pivot);
  root.traverse((o) => { if (o.isMesh && o.material !== glassMat) { o.castShadow = true; o.receiveShadow = true; } });
  scene.add(root);
  const car = { root, doors: [front, rear], lights: null, x, z, heading, groundY };
  // the seats in world coordinates (where the driver / the child behind him sits), and the spots beside the doors outside
  car.toWorld = (lx, lz) => { const c = Math.cos(heading), s = Math.sin(heading); return [x + lx * c + lz * s, z - lx * s + lz * c]; };
  car.seat = { driver: car.toWorld(0.4, 0.35), rear: car.toWorld(0.4, -0.85) };
  car.out = { driver: car.toWorld(1.95, 0.5), rear: car.toWorld(1.55, -0.95) };   // (the driver steps clear of his open door)
  return car;
}
// every frame: the doors swing to their targets
export function updateCar(car, dt) {
  if (!car) return;
  for (const d of car.doors) { d.open += (d.target - d.open) * Math.min(1, dt * 6); d.pivot.rotation.y = -1.15 * d.open; }
}

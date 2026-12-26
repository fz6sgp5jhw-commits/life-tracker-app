// Biology Lab: the 3D cells. Everything here is a drawing made of simple shapes, not a scan of a real cell.
// The words for each part are in content.js; the keys (nucleus, golgi, ...) match the ones there.
//
// How it is built:
//   kit()        gives each scene its tools: mesh() for one shape, many() for lots of the same shape, flow() for moving dots
//   SCENES       one function per scene, which places the shapes
//   createCells  the stage: camera, light, tapping, labels, and turning parts pale when they aren't the topic
import * as T from './three.min.js';
import { COLOR as C } from './content.js';

const INK = '#2f1c12';
const TAU = Math.PI * 2;
const V = (x, y, z = 0) => new T.Vector3(x, y, z);
const mix = (a, b, t) => a + (b - a) * t;
const clamp01 = (t) => Math.min(1, Math.max(0, t));
const ease = (t) => { t = clamp01(t); return t * t * (3 - 2 * t); };
// The same "random" numbers every time, so the cell looks the same on each visit
function dice(seed) { return () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }; }

// Three flat steps of light instead of a smooth fade: the comic look from DESIGN.md
const ramp = new T.DataTexture(new Uint8Array([150, 205, 255]), 3, 1, T.RedFormat);
ramp.minFilter = ramp.magFilter = T.NearestFilter;
ramp.needsUpdate = true;

// ---------- shapes ----------
// Half a hollow body, open toward you. n = 2 is round, larger n is more like a box.
function bowlShape(rx, ry, rz, n, across = 72, deep = 24) {
  const pos = [], index = [], e = 2 / n;
  const pow = (v) => Math.sign(v) * Math.abs(v) ** e;
  for (let j = 0; j <= deep; j++) {
    const v = (j / deep) * Math.PI / 2, ring = Math.cos(v) ** e;
    for (let i = 0; i <= across; i++) {
      const u = (i / across) * TAU;
      pos.push(rx * pow(Math.cos(u)) * ring, ry * pow(Math.sin(u)) * ring, -rz * Math.sin(v) ** e);
    }
  }
  for (let j = 0; j < deep; j++) for (let i = 0; i < across; i++) {
    const a = j * (across + 1) + i, b = a + across + 1;
    index.push(a, b, a + 1, b, b + 1, a + 1);
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}
function outline2d(rx, ry, n, count = 72) {
  const e = 2 / n, pow = (v) => Math.sign(v) * Math.abs(v) ** e;
  return Array.from({ length: count }, (_, i) => { const u = (i / count) * TAU; return new T.Vector2(rx * pow(Math.cos(u)), ry * pow(Math.sin(u))); });
}
// The cut edge of a bowl: a flat ring as thick as the skin
function rimShape(rx, ry, n, thick, depth = 0.12) {
  const s = new T.Shape(outline2d(rx, ry, n));
  s.holes.push(new T.Path(outline2d(rx - thick, ry - thick, n).reverse()));
  return new T.ExtrudeGeometry(s, { depth, bevelEnabled: false });
}
// A curved sheet seen from its edge: part of a ring, pushed back into the cell
function sheet(r, thick, from, to, depth) {
  const s = new T.Shape();
  s.absarc(0, 0, r + thick / 2, from, to, false);
  s.absarc((r) * Math.cos(to), (r) * Math.sin(to), thick / 2, to, to + Math.PI, false);
  s.absarc(0, 0, r - thick / 2, to, from, true);
  s.absarc((r) * Math.cos(from), (r) * Math.sin(from), thick / 2, from + Math.PI, from + TAU, false);
  return new T.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 28 });
}
const tube = (points, r, seg = 40) => new T.TubeGeometry(new T.CatmullRomCurve3(points), seg, r, 7, false);

// The inside of a mitochondrion, with slots cut in from the top and bottom in turn: those slots are the folds
function foldedShape(rx, ry, folds, slot, inset) {
  const n = 2.6, w = slot + inset, X = rx - inset;
  const edge = (x) => (ry - inset) * Math.max(0, 1 - Math.abs(x / X) ** n) ** (1 / n);
  const at = (i) => -rx * 0.78 + (i + 0.5) * (rx * 1.56 / folds);
  const top = [], bottom = [];
  const walk = (list, sign, mine) => {
    let slots = [];
    for (let i = 0; i < folds; i++) if (i % 2 === mine) slots.push(at(i));
    for (let k = 0; k <= 90; k++) {
      const x = -X * Math.cos((k / 90) * Math.PI);
      if (slots.length && x > slots[0] - w) {
        const c = slots.shift(), end = -edge(c) * 0.45 - inset;
        list.push(V(c - w, sign * edge(c - w)));
        for (let q = 0; q <= 8; q++) { const a = Math.PI + (q / 8) * Math.PI; list.push(V(c + w * Math.cos(a), sign * (end + w * Math.sin(a) + w))); }
        list.push(V(c + w, sign * edge(c + w)));
      } else if (!list.length || x > list[list.length - 1].x + 0.001) list.push(V(x, sign * edge(x)));
    }
  };
  walk(top, 1, 0); walk(bottom, -1, 1);
  return { shape: new T.Shape([...top, ...bottom.reverse()].map((p) => new T.Vector2(p.x, p.y))), at, edge };
}

// ---------- the tools each scene draws with ----------
function kit() {
  const root = new T.Group(), parts = {}, flows = [], updates = [];
  const part = (key) => (parts[key] ||= { mats: [], anchor: null });

  function material(key, color, more = {}) {
    const m = new T.MeshToonMaterial({ color, gradientMap: ramp, ...more });
    part(key).mats.push({ m, base: new T.Color(color) });
    return m;
  }
  // The ink line: the same shape again, a little fatter, seen from behind
  function ink(key, fat) {
    const m = new T.MeshBasicMaterial({ color: INK, side: T.BackSide });
    m.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', `vec3 transformed = position + normalize(normal) * ${fat.toFixed(3)};`); };
    m.customProgramCacheKey = () => 'ink' + fat.toFixed(3);
    part(key).mats.push({ m, base: new T.Color(INK), ink: true });
    return m;
  }
  function place(o, at, turn, size) {
    if (at) o.position.copy(at);
    if (turn) o.rotation.set(turn[0], turn[1], turn[2]);
    if (size) o.scale.setScalar(size);
    return o;
  }
  function mesh(key, shape, color, { at, turn, size, line = 0.05, parent = root, ...more } = {}) {
    const o = new T.Mesh(shape, material(key, color, more));
    o.userData.part = key;
    if (line) { const l = new T.Mesh(shape, ink(key, line)); l.raycast = () => {}; o.add(l); }
    parent.add(place(o, at, turn, size));
    return o;
  }
  // Many copies of one shape in one go, which keeps a phone fast
  function many(key, shape, color, spots, { line = 0.03, parent = root, ...more } = {}) {
    const helper = new T.Object3D();
    const set = (o) => { spots.forEach((s, i) => { helper.position.copy(s.at); helper.quaternion.identity(); if (s.up) helper.quaternion.setFromUnitVectors(V(0, 1), s.up); helper.scale.setScalar(s.size || 1); helper.updateMatrix(); o.setMatrixAt(i, helper.matrix); }); o.frustumCulled = false; };
    const o = new T.InstancedMesh(shape, material(key, color, more), spots.length);
    set(o); o.userData.part = key;
    if (line) { const l = new T.InstancedMesh(shape, ink(key, line), spots.length); set(l); l.raycast = () => {}; o.add(l); }
    parent.add(o);
    return o;
  }
  // Dots that travel along a path while a step with this `run` name is showing
  function flow(run, color, points, { count = 4, size = 0.22, speed = 0.12, delay = 0, spread = 0, shape } = {}) {
    const path = new T.CatmullRomCurve3(points), group = new T.Group(), roll = dice(count * 77 + points.length);
    const mat = new T.MeshToonMaterial({ color, gradientMap: ramp }), geo = shape || new T.SphereGeometry(size, 14, 10);
    const line = new T.MeshBasicMaterial({ color: INK, side: T.BackSide });
    const dots = Array.from({ length: count }, (_, i) => {
      const d = new T.Mesh(geo, mat), l = new T.Mesh(geo, line);
      l.scale.setScalar(1.22); d.add(l); group.add(d);
      return { d, phase: i / count, off: V((roll() - 0.5) * spread, (roll() - 0.5) * spread * 0.4, (roll() - 0.5) * spread) };
    });
    group.visible = false; root.add(group);
    flows.push({ run, group, tick(t) {
      for (const { d, phase, off } of dots) {
        const at = (((t * speed + phase - delay) % 1) + 1) % 1;
        path.getPoint(at, d.position); d.position.add(off);
        d.scale.setScalar(Math.max(0.001, Math.min(1, at * 12, (1 - at) * 12)));   // grows in and shrinks out, so nothing pops
      }
    } });
  }
  const anchor = (key, x, y, z = 0) => { part(key).anchor = V(x, y, z); };
  // A hollow body, open toward you: outside, inside and the cut edge
  function bowl(key, rx, ry, rz, n, thick, color, inside, { parent = root, at, line = 0.07 } = {}) {
    const g = place(new T.Group(), at); parent.add(g);
    mesh(key, bowlShape(rx, ry, rz, n), color, { parent: g, line });
    mesh(key, bowlShape(rx - thick, ry - thick, rz - thick, n), inside, { parent: g, line: 0, side: T.DoubleSide });
    mesh(key, rimShape(rx, ry, n, thick), color, { parent: g, line: line * 0.7 });
    return g;
  }
  return { root, parts, flows, updates, mesh, many, flow, anchor, bowl, material, part };
}

// ---------- parts that more than one cell uses ----------
function nucleus(k, at, r) {
  const g = k.bowl('nucleus', r, r, r * 0.8, 2, 0.24, C.purple, '#d9cbef', { at });
  const roll = dice(11), pores = [];
  for (let i = 0; i < 26; i++) {
    const a = roll() * TAU, b = 0.25 + roll() * 0.9, q = r - 0.24;
    const p = V(Math.cos(a) * Math.cos(b) * q, Math.sin(a) * Math.cos(b) * q, -Math.sin(b) * (r * 0.8 - 0.24));
    pores.push({ at: p, up: p.clone().normalize() });
  }
  k.many('nucleus', new T.CylinderGeometry(0.17, 0.17, 0.12, 10), '#5d4691', pores, { parent: g, line: 0 });
  k.mesh('nucleolus', new T.SphereGeometry(r * 0.3, 24, 18), C.pink, { parent: g, at: V(r * 0.25, -r * 0.2, -r * 0.25) });
  const hues = [C.blue, C.teal, C.gold, C.red];
  hues.forEach((c, i) => {
    const pts = Array.from({ length: 9 }, (_, j) => { const a = roll() * TAU, q = r * (0.35 + roll() * 0.38); return V(Math.cos(a) * q, Math.sin(a) * q, -r * (0.08 + roll() * 0.35)); });
    k.mesh('dna', tube(pts, 0.075, 90), c, { parent: g, line: 0.03, side: T.FrontSide });
  });
  k.anchor('nucleus', at.x - r * 0.55, at.y + r * 0.95, 0.2);
  k.anchor('nucleolus', at.x + r * 0.25, at.y - r * 0.2, 0.6);
  k.anchor('dna', at.x - r * 0.4, at.y + r * 0.25, 0.4);
}
function roughER(k, at, radii, from, to) {
  const dots = [], roll = dice(5);
  radii.forEach((r, i) => {
    k.mesh('roughER', sheet(r, 0.3, from + i * 0.07, to - i * 0.09, 2.4), C.blue, { at: V(at.x, at.y, -2.2), line: 0.045, side: T.DoubleSide });
    for (let a = from + i * 0.07; a < to - i * 0.09; a += 0.42 / r) for (const s of [-1, 1])
      if (roll() < 0.8) dots.push({ at: V(at.x + Math.cos(a) * (r + s * 0.22), at.y + Math.sin(a) * (r + s * 0.22), 0.12 - roll() * 0.7) });
  });
  k.many('ribosomes', new T.SphereGeometry(0.1, 8, 6), '#7c4a2c', dots, { line: 0.02 });
}
function golgi(k, at, turn) {
  const g = new T.Group(); g.position.copy(at); g.rotation.z = turn; k.root.add(g);
  for (let i = 0; i < 5; i++) k.mesh('golgi', sheet(2.0 + i * 0.44, 0.27, -0.62 + Math.abs(i - 2) * 0.1, 0.62 - Math.abs(i - 2) * 0.1, 1.7), i % 2 ? '#edba5c' : C.gold, { parent: g, at: V(-2.6, 0, -1.5), line: 0.045, side: T.DoubleSide });
}
function mitochondrion(k, at, turn, size = 1) {
  const g = new T.Group(); g.position.copy(at); g.rotation.set(0.12, 0, turn); g.scale.setScalar(size); k.root.add(g);
  k.bowl('mito', 1.75, 0.9, 0.8, 2.6, 0.12, C.red, '#f6cdb9', { parent: g, line: 0.05 });
  const deep = { depth: 0.4, bevelEnabled: false };
  k.mesh('mito', new T.ExtrudeGeometry(foldedShape(1.55, 0.7, 7, 0.055, 0).shape, deep), '#b0432f', { parent: g, at: V(0, 0, -0.42), line: 0 });
  k.mesh('mito', new T.ExtrudeGeometry(foldedShape(1.55, 0.7, 7, 0.055, 0.055).shape, deep), '#ffd9a8', { parent: g, at: V(0, 0, -0.36), line: 0 });
}
function smoothER(k, at, size = 1) {
  const g = new T.Group(); g.position.copy(at); g.scale.setScalar(size); k.root.add(g);
  [[[-1.9, 0.5], [-1, 0.1], [0, 0.55], [1.1, 0.1], [1.9, 0.6]], [[-1.6, -0.6], [-0.6, -0.35], [0.4, -0.75], [1.6, -0.5]], [[-1, 0.1], [-0.8, -0.35], [-1.1, -1.2]], [[0, 0.55], [0.3, -0.1], [0.4, -0.75], [0.1, -1.4]], [[1.1, 0.1], [1.2, -0.5], [1.4, -1.2]]]
    .forEach((pts, i) => k.mesh('smoothER', tube(pts.map(([x, y]) => V(x, y, -0.3 - (i % 2) * 0.25)), 0.17), '#7fb7d8', { parent: g, line: 0.045 }));
}
function freeRibosomes(k, count, okay) {
  const roll = dice(21), spots = [];
  while (spots.length < count) { const p = V((roll() - 0.5) * 20, (roll() - 0.5) * 20, -0.4 - roll() * 1.6); if (okay(p)) spots.push({ at: p }); }
  k.many('ribosomes', new T.SphereGeometry(0.1, 8, 6), '#7c4a2c', spots, { line: 0.02 });
}
const bubbles = (k, key, color, list) => list.forEach(([x, y, r]) => k.mesh(key, new T.SphereGeometry(r, 20, 16), color, { at: V(x, y, -r * 0.3), line: 0.045 }));
function tracks(k, from, ends) { ends.forEach(([x, y]) => k.mesh('skeleton', tube([from, V((from.x + x) / 2 + (y - from.y) * 0.08, (from.y + y) / 2, -3), V(x, y, -2.2)], 0.06, 30), C.teal, { line: 0.03 })); }

// ---------- the scenes ----------
const SCENES = {
  animal(k) {
    k.bowl('membrane', 10, 9, 6.5, 2.15, 0.42, C.gold, '#fbeccd');
    const at = V(-2.6, 0.9, -0.2);
    nucleus(k, at, 3.1);
    roughER(k, at, [3.7, 4.3, 4.9], -1.15, 0.95);
    smoothER(k, V(-0.6, -4.6, 0), 1);
    golgi(k, V(5.6, -2.2, 0), -0.35);
    mitochondrion(k, V(3.6, 6.1, 0), 0.25, 1.05);
    mitochondrion(k, V(7.4, 2.6, 0), 1.25, 1);
    mitochondrion(k, V(-5.4, -4.9, 0), -0.55, 1.05);
    mitochondrion(k, V(3.2, -6.6, 0), 0.15, 0.95);
    bubbles(k, 'lysosome', C.green, [[-7.8, -1.6, 0.62], [-2.7, -7.1, 0.55], [6.3, 5, 0.5]]);
    bubbles(k, 'vesicle', '#f7d99a', [[3.4, -1.9, 0.3], [3.7, -3.1, 0.26], [7.5, -3.4, 0.3], [8.0, -2.0, 0.26], [6.4, -5.2, 0.3]]);
    const mid = V(-1.4, 5.9, -0.5), rods = (g) => { for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; k.mesh('centrosome', new T.CylinderGeometry(0.1, 0.1, 1.1, 8), C.teal, { parent: g, at: V(Math.cos(a) * 0.34, 0, Math.sin(a) * 0.34), line: 0.025 }); } };
    const one = new T.Group(), two = new T.Group();
    one.position.copy(mid); one.rotation.set(1.2, 0, 0.3); two.position.set(mid.x + 1.15, mid.y + 0.1, mid.z); two.rotation.set(0, 0, 1.35);
    k.root.add(one, two); rods(one); rods(two);
    tracks(k, V(-1, 5.6, -1.8), [[-8.2, 2.8], [-6.6, 5.4], [8.6, 0.6], [6.4, -5.6], [0.8, -7.8], [6.2, 5.6]]);
    const inside = (p) => (p.x / 9.2) ** 2 + (p.y / 8.2) ** 2 < 1 && p.distanceTo(V(at.x, at.y, p.z)) > 3.5 && !(p.x > 0 && p.x < 3 && Math.abs(p.y - 1) < 4);
    freeRibosomes(k, 110, inside);
    k.anchor('membrane', 6.4, -7.2, 0.2); k.anchor('roughER', 2.2, 2.6, 0.4); k.anchor('smoothER', -0.9, -5.2, 0.4); k.anchor('ribosomes', 0.9, 7.2, 0);
    k.anchor('golgi', 5.6, -1.3, 0.4); k.anchor('mito', -7.0, -4.9, 0.4); k.anchor('lysosome', -7.8, -1.6, 0.5); k.anchor('vesicle', 7.6, -4.4, 0.4);
    k.anchor('centrosome', -1.0, 6.4, 0.4); k.anchor('skeleton', -6.6, 4.2, -0.5);
    // the two journeys: which dots move in each step
    const strand = new T.CapsuleGeometry(0.12, 0.7, 4, 10);
    k.flow('j0-0', C.red, [V(-2.6, 1.2, 0.5), V(-1, 0.9, 0.7), V(0.6, 0.7, 0.8), V(1.3, 0.5, 0.8)], { count: 2, speed: 0.16, shape: strand });
    k.flow('j0-1', C.red, [V(1.4, 1.6, 0.9), V(1.8, 0.6, 0.9), V(1.6, -0.6, 0.9)], { count: 1, speed: 0.14, shape: strand });
    k.flow('j0-1', C.green, [V(1.8, 0.6, 0.7), V(1.5, -0.8, 0.7), V(1.2, -2.2, 0.7), V(1.6, -3.0, 0.7)], { count: 4, speed: 0.12, size: 0.24 });
    k.flow('j0-2', C.green, [V(1.6, -2.4, 0.7), V(2.8, -2.3, 0.8), V(4.4, -2.4, 0.9), V(6.4, -2.6, 0.9)], { count: 3, speed: 0.13, size: 0.32 });
    k.flow('j0-3', C.green, [V(6.4, -2.6, 0.9), V(7.8, -3.0, 0.9), V(9.2, -3.6, 0.8), V(11, -4.2, 0.6), V(12.5, -4.2, 0.6)], { count: 4, speed: 0.13, size: 0.3 });
    const sugar = new T.CylinderGeometry(0.36, 0.36, 0.2, 6);
    k.flow('j1-0', C.gold, [V(12.5, 6.2, 0.5), V(10, 5.2, 0.6), V(8.2, 4.8, 0.7), V(5.6, 3.6, 0.8)], { count: 3, speed: 0.13, shape: sugar });
    k.flow('j1-1', C.gold, [V(6.0, 3.9, 0.8), V(5.4, 3.3, 0.9), V(5.1, 2.6, 0.9)], { count: 1, speed: 0.2, shape: sugar });
    for (const s of [-1, 1]) k.flow('j1-1', C.red, [V(5.1, 2.6, 0.9), V(5.2 + s * 0.6, 1.7, 0.9), V(5.6 + s * 0.8, 0.8, 0.9)], { count: 1, speed: 0.2, size: 0.26, delay: 0.2 });
    k.flow('j1-2', C.red, [V(4.6, 1.0, 0.9), V(6, 1.6, 0.9), V(7.2, 2.3, 0.7)], { count: 2, speed: 0.15, size: 0.26 });
    k.flow('j1-2', '#cfc6bb', [V(7.4, 2.8, 0.7), V(8.8, 4.2, 0.9), V(11.5, 6, 0.8)], { count: 3, speed: 0.13, size: 0.2 });
    [[-2.6, 1.5], [1.6, 0.4], [5.6, -2.2], [9.6, 0.4], [-0.6, -4.8]].forEach(([x, y], i) => k.flow('j1-3', C.green, [V(7.2, 2.6, 0.8), V((7.2 + x) / 2, (2.6 + y) / 2 + 0.8, 1.6), V(x, y, 0.8)], { count: 3, speed: 0.12, size: 0.2, delay: i * 0.07 }));
    return { size: 10.6, focus: { 'j0-0': [-1.2, 1, 7.5], 'j0-1': [1, 0, 7.5], 'j0-2': [3.8, -2, 7], 'j0-3': [7, -3, 7.5], 'j1-0': [7.5, 4, 7.5], 'j1-1': [5, 2.6, 6.5], 'j1-2': [6.6, 2.6, 6.5] } };
  },

  plant(k) {
    k.bowl('wall', 10.4, 9.4, 6.6, 6, 0.6, C.green, '#cfe3b9');
    k.bowl('membrane', 9.7, 8.7, 6.0, 6, 0.22, C.gold, '#f3f1cf', { line: 0.04 });
    k.bowl('vacuole', 4.6, 5.6, 4.6, 3, 0.18, '#5aa3cf', '#cfe9f5', { at: V(2.2, -0.6, 0.1) });
    const at = V(-6, 4.6, -0.1);
    nucleus(k, at, 2.4);
    roughER(k, at, [2.9, 3.4, 3.9], -1.75, -0.35);
    smoothER(k, V(1.4, 6.6, 0), 0.72);
    golgi(k, V(-5.3, -1.6, 0), 2.4);
    mitochondrion(k, V(-5.2, -4.7, 0), 0.3, 0.9);
    mitochondrion(k, V(5.6, 7.1, 0), -0.1, 0.9);
    const leaf = (x, y, turn) => {
      const g = new T.Group(); g.position.set(x, y, 0); g.rotation.z = turn; k.root.add(g);
      k.bowl('chloroplast', 1.8, 1.0, 0.9, 2.3, 0.12, '#4c8f4b', '#cbe6a8', { parent: g, line: 0.05 });
      const discs = [];
      [-0.95, -0.1, 0.8].forEach((cx, s) => { for (let i = 0; i < 4 - (s === 0 ? 1 : 0); i++) discs.push({ at: V(cx, -0.42 + i * 0.24 + (s === 0 ? 0.1 : 0), -0.12) }); });
      k.many('chloroplast', new T.CylinderGeometry(0.33, 0.33, 0.17, 16), '#3c7d3e', discs, { parent: g, line: 0.03 });
    };
    leaf(8.2, 4.4, 1.5); leaf(8.3, -0.6, 1.62); leaf(7.4, -6.6, 0.35); leaf(0.4, -7.4, 0.05); leaf(-7.6, -6.8, -0.5); leaf(-8.2, -1.4, 1.5);
    bubbles(k, 'vesicle', '#f7d99a', [[-3.4, -0.4, 0.28], [-3.3, -2.6, 0.3], [-3.6, 1.0, 0.25]]);
    tracks(k, V(-3.4, 1.8, -2), [[-9, 1.2], [-8, -4.4], [-1.6, 7.9], [3.4, 8.0]]);
    freeRibosomes(k, 90, (p) => Math.abs(p.x) < 9 && Math.abs(p.y) < 8 && p.distanceTo(V(at.x, at.y, p.z)) > 4.3 && !((Math.abs(p.x - 2.2) / 5) ** 3 + (Math.abs(p.y + 0.6) / 6) ** 3 < 1));
    k.anchor('wall', 8.4, -9.4, 0.2); k.anchor('membrane', -1.4, 8.5, 0.2); k.anchor('vacuole', 2.4, -0.6, 0.6); k.anchor('chloroplast', 8.2, 4.4, 0.5);
    k.anchor('roughER', -3.4, 2.4, 0.4); k.anchor('smoothER', 1.6, 6.2, 0.4); k.anchor('golgi', -5.6, -1.5, 0.4); k.anchor('mito', -5.2, -4.7, 0.5); k.anchor('vesicle', -3.4, -3.0, 0.4);
    k.anchor('ribosomes', -8.6, 0.8, 0.2); k.anchor('skeleton', -2.4, 5, -0.5);
    return { size: 10.9 };
  },

  membrane(k) {
    const holes = [[-5.6, 1.5], [-1.9, 1.7], [2.5, 2.1], [6.5, 1.6]], spots = [], tails = [], roll = dice(3);
    for (let x = -9; x <= 9; x += 0.92) for (let z = -4.4; z <= 1.2; z += 0.92) {
      if (holes.some(([hx, r]) => Math.hypot(x - hx, z) < r)) continue;
      const dx = x + (roll() - 0.5) * 0.18, dz = z + (roll() - 0.5) * 0.18;
      for (const s of [1, -1]) {
        spots.push({ at: V(dx, s * 1.95, dz) });
        for (const q of [-0.15, 0.15]) tails.push({ at: V(dx + q, s * 1.0, dz), up: V((roll() - 0.5) * 0.22, 1, (roll() - 0.5) * 0.2).normalize() });
      }
    }
    k.many('lipids', new T.SphereGeometry(0.42, 16, 12), C.blue, spots, { line: 0.045 });
    k.many('lipids', new T.CapsuleGeometry(0.085, 1.15, 3, 7), '#f0c56a', tails, { line: 0.025 });
    // channel: a thick tube with a slice left out so you can see down it
    const cut = (points, phi0) => new T.LatheGeometry(points.map(([x, y]) => new T.Vector2(x, y)), 40, phi0, TAU * 0.74);
    k.mesh('channel', cut([[0.34, -2.3], [0.62, -1.4], [0.7, -0.4], [0.3, 0.7], [0.3, 1.5], [0.75, 2.5], [1.15, 2.6], [1.25, 1.6], [1.1, 0], [1.2, -1.6], [0.95, -2.5], [0.34, -2.3]], 0.82), C.purple, { at: V(-5.6, 0, 0), side: T.DoubleSide, line: 0.05 });
    // carrier: two halves that rock open to one side, then the other
    const halves = [-1, 1].map((s) => { const g = new T.Group(); g.position.set(-1.9, 0, 0); k.root.add(g);
      [[0, 0.2], [-0.45, -0.75], [0.5, -0.6]].forEach(([q, z]) => k.mesh('carrier', new T.CapsuleGeometry(0.42, 3.4, 6, 16), C.green, { parent: g, at: V(s * (0.78 + Math.abs(q) * 0.2), 0, z), line: 0.05 })); return { g, s }; });
    k.updates.push((t, run) => { const open = run === 'sugar' ? Math.sin(t * 1.3) * 0.16 : 0.1; halves.forEach(({ g, s }) => { g.rotation.z = s * open; }); });
    // pump
    const pump = new T.Group(); pump.position.set(2.5, 0, 0); k.root.add(pump);
    [[-0.75, 0], [0.75, 0], [-0.4, -0.9], [0.45, -0.9]].forEach(([x, z]) => k.mesh('pump', new T.CapsuleGeometry(0.5, 3.3, 6, 16), C.red, { parent: pump, at: V(x, 0.1, z), line: 0.05 }));
    k.mesh('pump', new T.SphereGeometry(1.05, 28, 20), '#dd7c66', { parent: pump, at: V(-0.75, -3.0, -0.3), line: 0.05 });
    k.mesh('pump', new T.SphereGeometry(0.85, 28, 20), '#dd7c66', { parent: pump, at: V(0.85, -2.9, -0.2), line: 0.05 });
    k.updates.push((t, run) => { pump.scale.x = run === 'pump' ? 1 + Math.sin(t * 2) * 0.05 : 1; });
    // receptor: seven coils in a ring
    for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU; k.mesh('receptor', new T.CapsuleGeometry(0.33, 3.5, 6, 14), i % 2 ? '#5fb3ab' : C.teal, { at: V(6.5 + Math.cos(a) * 0.95, 0.1, Math.sin(a) * 0.95), turn: [Math.sin(a) * 0.12, 0, Math.cos(a) * -0.12], line: 0.045 }); }
    const news = k.mesh('receptor', new T.SphereGeometry(0.62, 20, 16), '#e9b04a', { at: V(6.5, -2.9, 0.1), line: 0.045 });
    k.updates.push((t, run) => { const p = run === 'signal' ? (t * 0.22) % 1 : 0; news.position.set(6.5 + ease((p - 0.45) * 2.2) * 2.4, -2.9 - ease((p - 0.45) * 2.2) * 0.9, 0.1); });
    // what crosses
    [[-7.8, 0.6], [-3.7, 1.4], [0.6, 1.2], [4.6, 1.5]].forEach(([x, z], i) => k.flow('oxygen', C.red, [V(x - 0.5, 5.6, z + 0.6), V(x, 3.2, z + 0.7), V(x + 0.2, 0, z + 0.9), V(x, -3.2, z + 0.7), V(x + 0.6, -5.2, z + 0.6)], { count: 3, speed: 0.1, delay: i * 0.13, size: 0.24 }));
    const sugar = new T.CylinderGeometry(0.42, 0.42, 0.24, 6);
    k.flow('sugar', C.gold, [V(-3, 5.6, 1), V(-2, 3.4, 1), V(-1.9, 1.2, 0.95), V(-1.9, -1.2, 0.95), V(-1.8, -3.4, 1), V(-0.8, -5.2, 1)], { count: 3, speed: 0.09, shape: sugar });
    k.flow('potassium', C.green, [V(-6.6, -5.2, 0.6), V(-5.7, -3.4, 0.3), V(-5.6, -1, 0.15), V(-5.6, 1.2, 0.15), V(-5.6, 3.2, 0.3), V(-4.6, 5.4, 0.6)], { count: 6, speed: 0.11, size: 0.27 });
    [-0.5, 0, 0.5].forEach((q, i) => k.flow('pump', C.blue, [V(1.4 + q, -5.4, 1.3), V(2.4 + q * 0.7, -2.6, 1.4), V(2.5 + q * 0.6, 0, 1.0), V(2.4 + q, 3, 1), V(1.6 + q * 2, 5.4, 1)], { count: 1, speed: 0.16, size: 0.24, delay: i * 0.03 }));
    [-0.3, 0.3].forEach((q, i) => k.flow('pump', C.green, [V(4 + q, 5.4, 1), V(2.9 + q, 3, 1.1), V(2.6 + q, 0, 1.0), V(2.8 + q, -2.8, 1.5), V(4 + q * 2, -5.2, 1.2)], { count: 1, speed: 0.16, size: 0.3, delay: 0.5 + i * 0.03 }));
    k.flow('pump', C.gold, [V(-1, -4.6, 1), V(0.6, -3.8, 1.1), V(1.6, -3.2, 1)], { count: 1, speed: 0.16, size: 0.34, delay: 0.85 });
    k.flow('signal', C.gold, [V(4.6, 5.8, 0.8), V(5.8, 4, 0.5), V(6.5, 2.4, 0.3), V(6.5, 2.0, 0.3), V(6.5, 1.9, 0.3)], { count: 1, speed: 0.22, size: 0.36 });
    k.anchor('lipids', -8.4, 2.3, 1.2); k.anchor('channel', -5.6, 2.8, 0.8); k.anchor('carrier', -1.9, 2.6, 0.8); k.anchor('pump', 2.5, 2.6, 0.8); k.anchor('receptor', 6.6, 2.7, 0.8);
    return { size: 9.8, flat: 6, tilt: 0.42, words: [['Outside', -8.2, 4.6], ['Inside', -8.2, -4.4]],
      focus: { oxygen: [-1, 0, 9], sugar: [-1.9, 0, 6.6], potassium: [-5.2, 0, 6.6], pump: [2.4, -0.4, 6.8], signal: [6.2, 0, 6.8] } };
  },

  mitochondrion(k) {
    const rx = 9.2, ry = 4.9, folds = 8, slot = 0.34;
    k.bowl('outer', rx + 0.9, ry + 0.9, 4.4, 2.6, 0.3, C.red, '#f8d8c6');
    const deep = { depth: 2.2, bevelEnabled: false }, F = foldedShape(rx, ry, folds, slot, 0);
    k.mesh('inner', new T.ExtrudeGeometry(F.shape, deep), '#b0432f', { at: V(0, 0, -2.2), line: 0.06 });
    k.mesh('matrix', new T.ExtrudeGeometry(foldedShape(rx, ry, folds, slot, 0.22).shape, deep), '#ffdfb0', { at: V(0, 0, -2.12), line: 0.03 });
    const stems = [], heads = [], chain = [];
    for (let i = 0; i < folds; i++) {
      const s = i % 2 ? -1 : 1, x = F.at(i), walls = [x - slot, x + slot];
      walls.forEach((wx, w) => { const n = w ? 1 : -1;
        [2.6, 0.9, -0.7].forEach((y, q) => { const p = V(wx + n * 0.1, s * y, 0.15);
          if ((q + w) % 2) { stems.push({ at: V(p.x + n * 0.18, p.y, p.z), up: V(n, 0) }); heads.push({ at: V(p.x + n * 0.52, p.y, p.z) });
            k.flow('in', C.blue, [V(x, p.y + s * 0.9, 0.4), V(x, p.y, 0.5), V(p.x + n * 0.5, p.y, 0.7), V(p.x + n * 1.0, p.y - 0.5, 0.5)], { count: 2, speed: 0.25, size: 0.13, delay: q * 0.2 });
            if (i % 2 === w) k.flow('in', C.green, [V(p.x + n * 0.6, p.y, 0.6), V(p.x + n * 1.0, p.y + 0.6, 0.8)], { count: 1, speed: 0.3, size: 0.2, delay: q * 0.3 }); }
          else { chain.push({ at: p, up: V(n, 0) }); k.flow('out', C.blue, [V(p.x + n * 0.9, p.y - 0.4, 0.4), V(p.x + n * 0.4, p.y, 0.6), V(x, p.y, 0.5), V(x, p.y + s * 0.9, 0.4)], { count: 2, speed: 0.25, size: 0.13, delay: q * 0.2 }); }
        }); });
    }
    k.many('chain', new T.CapsuleGeometry(0.24, 0.24, 5, 12), C.teal, chain, { line: 0.035 });
    k.many('synthase', new T.CylinderGeometry(0.11, 0.17, 0.5, 10), '#b98be0', stems, { line: 0.03 });
    k.many('synthase', new T.SphereGeometry(0.29, 16, 12), C.purple, heads, { line: 0.035 });
    k.anchor('outer', -7.8, 5.0, 0.3); k.anchor('inner', 1.0, 5.1, 0.4); k.anchor('matrix', 8.0, 0.2, 0.5); k.anchor('chain', -4.2, -2.4, 0.6); k.anchor('synthase', 3.2, -0.6, 0.8);
    return { size: 10.6, flat: 6.4, focus: { out: [-2, 0.6, 5.4], in: [1.6, 0.6, 5.4] } };
  },

  chloroplast(k) {
    k.bowl('envelope', 10, 5.6, 4.6, 2.3, 0.22, '#4c8f4b', '#8fbf78');
    k.bowl('stroma', 9.55, 5.15, 4.2, 2.3, 0.2, '#79b36a', '#dcefbd', { line: 0.04 });
    const stacks = [[-6.6, 4, -0.2], [-3.4, 7, 0], [0, 8, 0.1], [3.5, 6, -0.2], [6.7, 4, 0]], discs = [], tops = [];
    stacks.forEach(([x, n, y]) => { for (let i = 0; i < n; i++) discs.push({ at: V(x, y + (i - (n - 1) / 2) * 0.72, -0.6) }); tops.push([x, y + (n / 2) * 0.72, n]); });
    k.many('thylakoids', new T.CylinderGeometry(1.15, 1.15, 0.52, 32), '#4f9a4d', discs, { line: 0.055 });
    [[0, 1, 0.5], [0, 1, -0.95], [1, 2, 1.1], [1, 2, -1.05], [2, 3, 0.45], [2, 3, -1.0], [3, 4, 0.5], [3, 4, -0.95]].forEach(([a, b, y]) => {
      const x0 = stacks[a][0], x1 = stacks[b][0];
      k.mesh('bridges', new T.BoxGeometry(x1 - x0 - 1.6, 0.2, 1.1), '#8cc774', { at: V((x0 + x1) / 2, y, -0.8), line: 0.04 });
    });
    tops.forEach(([x, y], i) => {
      k.flow('light', '#ffd84a', [V(x + 3.2, 9.4, 1.5), V(x + 1.6, y + 2.2, 1.0), V(x + 0.3, y - 0.2, 0.8)], { count: 3, speed: 0.22, size: 0.22, delay: i * 0.13 });
      k.flow('light', C.red, [V(x, y - 1, 0.8), V(x - 1, y + 1, 1.2), V(x - 2.4, 8.6, 1.2)], { count: 2, speed: 0.12, size: 0.2, delay: i * 0.17 });
      k.flow('store', C.gold, [V(x, 0.4, 0.7), V(x + 1.6, 1.2, 1.1), V(x + 1.7, 2.4 - Math.abs(x) * 0.12, 0.9)], { count: 2, speed: 0.16, size: 0.24, delay: i * 0.12 });
    });
    [[-5, 3.1], [-1.7, 3.7], [1.8, 3.8], [5.1, 3.1]].forEach(([x, y], i) => {
      k.flow('sugar', '#8b8178', [V(x - 1.4, 8.4, 1), V(x - 0.8, 6, 1), V(x, y, 0.8)], { count: 3, speed: 0.14, size: 0.18, delay: i * 0.12 });
      k.flow('sugar', C.gold, [V(x, y, 0.8), V(x + 0.8, y - 0.3, 1.1), V(x + 1.5, y - 0.1, 1.1)], { count: 1, speed: 0.14, delay: i * 0.2, shape: new T.CylinderGeometry(0.36, 0.36, 0.2, 6) });
    });
    k.anchor('envelope', -8.4, 3.9, 0.3); k.anchor('thylakoids', 0, 0.2, 0.7); k.anchor('stroma', 4.4, -3.5, 0.3); k.anchor('bridges', -5, -1.0, 0.4);
    return { size: 10.6, flat: 7 };
  },

  division(k) {
    // The skin is worked out again for every moment: a rounded body that gets longer and pinches in the middle
    const L = 9.6, R = 6.6, nx = 56, na = 20;
    const profile = (u, pinch, off) => { const len = (L + pinch * 2.2) - off, x = -Math.cos(u * Math.PI) * len; return [x, (R - off) * Math.sin(u * Math.PI) ** 0.8 * (1 - pinch * 0.985 * Math.exp(-((x / 2.6) ** 2))) + 0.001]; };
    const body = (flip) => { const g = new T.BufferGeometry(), idx = []; g.setAttribute('position', new T.BufferAttribute(new Float32Array((nx + 1) * (na + 1) * 3), 3));
      for (let i = 0; i < nx; i++) for (let j = 0; j < na; j++) { const a = i * (na + 1) + j, b = a + na + 1; flip ? idx.push(a, b, a + 1, b, b + 1, a + 1) : idx.push(a, a + 1, b, b, a + 1, b + 1); } g.setIndex(idx); return g; };
    const outer = body(false), inner = body(true), rim = new T.BufferGeometry(), rimIdx = [];
    rim.setAttribute('position', new T.BufferAttribute(new Float32Array((nx + 1) * 4 * 3), 3));
    for (let i = 0; i < nx; i++) for (const s of [0, 2]) { const a = i * 4 + s, b = a + 4; rimIdx.push(a, a + 1, b, b, a + 1, b + 1); }
    rim.setIndex(rimIdx);
    const shapeSkin = (pinch) => {
      for (const [g, off] of [[outer, 0], [inner, 0.34]]) { const p = g.attributes.position; for (let i = 0; i <= nx; i++) { const [x, r] = profile(i / nx, pinch, off); for (let j = 0; j <= na; j++) { const a = (j / na) * Math.PI; p.setXYZ(i * (na + 1) + j, x, r * Math.cos(a), -r * 0.8 * Math.sin(a)); } } p.needsUpdate = true; g.computeVertexNormals(); g.computeBoundingSphere(); }
      const p = rim.attributes.position;
      for (let i = 0; i <= nx; i++) { const [x, r] = profile(i / nx, pinch, 0), [y, q] = profile(i / nx, pinch, 0.34), z = 0.05; p.setXYZ(i * 4, x, r, z); p.setXYZ(i * 4 + 1, y, q, z); p.setXYZ(i * 4 + 2, y, -q, z); p.setXYZ(i * 4 + 3, x, -r, z); }
      p.needsUpdate = true; rim.computeVertexNormals(); rim.computeBoundingSphere();
    };
    shapeSkin(0);
    k.mesh('skin', outer, C.gold, { line: 0.09, side: T.DoubleSide }); k.mesh('skin', inner, '#fbeccd', { line: 0, side: T.DoubleSide }); k.mesh('skin', rim, C.gold, { line: 0, side: T.DoubleSide });

    // Envelopes: one at the start, two at the end. They shrink away to nothing when they come apart.
    const ring = (r) => { const g = new T.Group(); k.root.add(g); k.bowl('envelope', r, r, r * 0.8, 2, 0.18, C.purple, '#e2d6f3', { parent: g, line: 0.05 }); return g; };
    const first = ring(3.3), ends = [ring(2.3), ring(2.3)];
    // Loose DNA threads
    const loose = (r, seed) => { const g = new T.Group(), roll = dice(seed); k.root.add(g); [C.blue, C.red, '#86b9dd', '#eb9a87'].forEach((c) => { const pts = Array.from({ length: 8 }, () => { const a = roll() * TAU, q = r * (0.2 + roll() * 0.55); return V(Math.cos(a) * q, Math.sin(a) * q, -r * 0.1 - roll() * r * 0.3); }); k.mesh('chromosome', tube(pts, 0.08, 80), c, { parent: g, line: 0.03 }); }); return g; };
    const threads = loose(3.3, 9), threadEnds = [loose(2.3, 4), loose(2.3, 4)];
    // Four chromosomes, two of each size. Blue came from one parent, red from the other.
    const arm = (len) => new T.CapsuleGeometry(0.27, len, 6, 14);
    const list = [[C.blue, 1.5, -1.3, 1.5, 3.6], [C.red, 1.5, 1.2, 1.0, 1.2], ['#86b9dd', 0.8, -0.8, -1.4, -1.2], ['#eb9a87', 0.8, 1.4, -1.0, -3.2]].map(([color, len, x, y, row], i) => {
      const halves = [-1, 1].map((s) => { const g = new T.Group(); k.root.add(g);
        const arms = [1, -1].map((d) => { const pivot = new T.Group(); g.add(pivot); k.mesh('chromosome', arm(len), color, { parent: pivot, at: V(0, d * (len / 2 + 0.15)), line: 0.045 }); return { pivot, d }; });
        const rope = k.mesh('spindle', new T.CylinderGeometry(0.045, 0.045, 1, 6), C.teal, { line: 0.02 });
        return { g, s, arms, rope }; });
      return { halves, x, y, row, lean: (i - 1.5) * 0.25 };
    });
    const free = [-4.6, -2.4, 0, 2.4, 4.6].map((y) => ({ y, m: [-1, 1].map((s) => ({ s, o: k.mesh('spindle', new T.CylinderGeometry(0.04, 0.04, 1, 6), '#7cc4bd', { line: 0.015 }) })) }));
    const poles = [-1, 1].map((s) => ({ s, o: k.mesh('spindle', new T.SphereGeometry(0.36, 16, 12), C.teal, { line: 0.05 }) }));
    const link = (o, a, b, show) => { o.visible = show > 0.02; const d = b.clone().sub(a); o.position.copy(a).addScaledVector(d, 0.5 * show); o.scale.set(1, Math.max(0.001, d.length() * show), 1); o.quaternion.setFromUnitVectors(V(0, 1), d.normalize()); };
    const seen = (g, s) => { g.visible = s > 0.02; g.scale.setScalar(Math.max(0.001, s)); };

    // t runs from 0 (interphase) to 5 (two cells); each whole number is one named step
    function moment(t) {
      const pinch = ease(t - 4), stretch = pinch * 2.2;
      shapeSkin(pinch);
      const packed = ease(t * 1.2), lined = ease(t - 1), apart = ease(t - 2), home = ease(t - 3), relax = ease(t - 3.3);
      seen(first, t < 1 ? 1 : 1 - ease((t - 1) * 1.8)); seen(threads, 1 - packed);
      const endX = 4.9 + stretch * 0.45;
      ends.forEach((g, i) => { g.position.x = (i ? 1 : -1) * endX; seen(g, relax); });
      threadEnds.forEach((g, i) => { g.position.x = (i ? 1 : -1) * endX; g.position.z = 0.02; seen(g, relax); });
      const poleX = mix(0.6, 7.6, ease(t * 0.75)), poleY = mix(4.6, 0, ease(t * 0.75 - 0.35)), ropes = ease((t - 1.15) * 1.6) * (1 - ease((t - 3.2) * 2));
      const pole = (s) => V(s * (poleX + stretch * 0.4), poleY, 0.1);
      poles.forEach(({ s, o }) => o.position.copy(pole(s)));
      for (const c of list) for (const h of c.halves) {
        const gap = mix(0.24, 4.3, apart), x = mix(c.x, 0, lined) + h.s * gap, y = mix(mix(c.y, c.row, lined), c.row * 0.32, ease(apart * 0.35 + home * 0.65));
        h.g.position.set(mix(x, h.s * endX, home), y, 0.35);
        seen(h.g, packed * (1 - relax));
        h.g.rotation.z = c.lean * (1 - lined);
        // joined: the arms lean outward and make an X. Pulled: the arms trail behind and make a V.
        const swing = Math.sin(Math.PI * clamp01((t - 2) / 2)) * 0.95;
        for (const { pivot, d } of h.arms) pivot.rotation.z = -h.s * d * mix(0.3, 0, clamp01(apart * 3)) + h.s * d * swing;
        link(h.rope, pole(h.s), h.g.position.clone().setZ(0.2), ropes);
      }
      for (const f of free) for (const { s, o } of f.m) link(o, pole(s), V(0, f.y, -0.5), ropes * (1 - home));
    }
    moment(0);
    k.anchor('chromosome', 0, 5.0, 0.4); k.anchor('spindle', 4.4, 2.6, 0.6); k.anchor('envelope', 0, -4.4, 0.4); k.anchor('skin', -6.6, 5.0, 0.4);
    return { size: 11.6, flat: 7.4, moment, showLabel: (key, t) => (key === 'spindle' ? t > 1.6 && t < 3.6 : key === 'envelope' ? t < 1.2 : key === 'chromosome' ? t > 0.7 && t < 2.6 : true) };
  },
};

// ---------- the stage ----------
export function createCells(host, { onTap, names }) {
  const renderer = new T.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1));
  host.appendChild(renderer.domElement);
  const labels = document.createElement('div'); labels.className = 'labels'; host.appendChild(labels);
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(32, 1, 1, 200);
  const sun = new T.DirectionalLight('#fff6e6', 2.3); sun.position.set(-6, 10, 14);
  scene.add(sun, new T.HemisphereLight('#ffffff', '#e8cfae', 1.5));
  const orbit = new T.OrbitControls(camera, renderer.domElement);
  orbit.enablePan = false; orbit.enableDamping = true; orbit.dampingFactor = 0.12;
  // The cells are open at the front, so turning stops before you would be behind them
  orbit.minAzimuthAngle = -1.15; orbit.maxAzimuthAngle = 1.15; orbit.minPolarAngle = 0.5; orbit.maxPolarAngle = 2.5;

  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const built = {};
  let now = null, run = '', t = 0, last = 0, dirty = true, awake = false, fly = null, moment = 0, momentTo = 0, tags = [], showNames = true;

  function fit() {
    const w = host.clientWidth, h = host.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix(); dirty = true;
  }
  // How far back the camera must be so `half` (across) and `tall` (up) both fit
  function distance(half, tall) { const v = Math.tan((camera.fov / 2) * Math.PI / 180); return Math.max(tall / v, half / (v * camera.aspect)) * 1.04 + 1; }
  function home() { const i = now.info; return { target: V(0, 0, 0), dist: distance(i.size, i.flat || i.size * 0.92) }; }
  function aim(to, quick) {
    const dir = quick ? V(-0.24, now.info.tilt || 0.26, 1).normalize() : camera.position.clone().sub(orbit.target).normalize();
    if (quick || calm.matches) { orbit.target.copy(to.target); camera.position.copy(to.target).addScaledVector(dir, to.dist); orbit.update(); dirty = true; fly = null; return; }
    fly = { from: orbit.target.clone(), to: to.target, d0: camera.position.distanceTo(orbit.target), d1: to.dist, dir, p: 0 };
  }

  function paint(on) {
    const dark = matchMedia('(prefers-color-scheme: dark)').matches, paper = new T.Color(dark ? '#3a2e25' : '#f3e6d3'), line = new T.Color(dark ? '#5c4a3c' : '#cbb79f');
    for (const [key, p] of Object.entries(now.k.parts)) { const lit = !on || !on.length || on.includes(key); for (const { m, base, ink } of p.mats) { m.color.copy(base); if (!lit) m.color.lerp(ink ? line : paper, ink ? 0.85 : 0.72); } }
    tags.forEach((g) => { g.lit = !on || !on.length || on.includes(g.key); g.el.classList.toggle('dim', !g.lit); });
    dirty = true;
  }

  function placeLabels() {
    const w = host.clientWidth, h = host.clientHeight, taken = [];
    // lit names get their place first; a name that would cover another one waits its turn
    for (const g of [...tags].sort((a, b) => (b.lit ? 1 : 0) - (a.lit ? 1 : 0))) {
      const p = g.at.clone().project(camera), x = (p.x + 1) / 2 * w, y = (1 - p.y) / 2 * h - (g.word ? 0 : 12), bw = g.w / 2 + 3, bh = 13;
      const X = Math.min(w - bw, Math.max(bw, x));
      const free = x > -20 && x < w + 20 && y > bh && y < h - bh && !taken.some((q) => Math.abs(q.x - X) < q.w + bw && Math.abs(q.y - y) < q.h + bh);
      const show = (showNames || g.word) && free && (!now.info.showLabel || g.word || now.info.showLabel(g.key, moment));
      g.el.style.visibility = show ? 'visible' : 'hidden';
      if (show) { taken.push({ x: X, y, w: bw, h: bh }); g.el.style.transform = `translate(${X}px, ${y}px) translate(-50%, -50%)`; }
    }
  }

  function frame(ms) {
    if (!awake) return;
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, (ms - last) / 1000 || 0); last = ms;
    if (!now) return;
    if (fly) { fly.p = Math.min(1, fly.p + dt / 0.8); const e = ease(fly.p); orbit.target.lerpVectors(fly.from, fly.to, e); camera.position.copy(orbit.target).addScaledVector(fly.dir, mix(fly.d0, fly.d1, e)); if (fly.p === 1) fly = null; dirty = true; }
    if (orbit.update()) dirty = true;
    if (moment !== momentTo) { const d = momentTo - moment; moment = calm.matches || Math.abs(d) < 0.01 ? momentTo : moment + Math.sign(d) * Math.min(Math.abs(d), dt * 0.7); now.info.moment(moment); api.onMoment?.(moment); dirty = true; }
    const moving = run && now.k.flows.some((f) => f.run === run);
    if (moving && !calm.matches) { t += dt; dirty = true; }
    if (!dirty) return;
    dirty = false;
    for (const f of now.k.flows) { f.group.visible = f.run === run; if (f.group.visible) f.tick(t + 1.7); }
    for (const u of now.k.updates) u(t, run);
    renderer.render(scene, camera);
    placeLabels();
  }

  // A tap is a press that didn't move; a drag turns the cell
  const ray = new T.Raycaster(); let down = null;
  renderer.domElement.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY }; fly = null; });
  // The names cover part of the cell, so a drag can start on one: hand the press to the picture, and remember the name
  let namedAt = -1e9;
  labels.addEventListener('pointerdown', (e) => {
    const name = tags.find((g) => g.key && g.el === e.target);
    if (!name) return;
    renderer.domElement.dispatchEvent(new PointerEvent('pointerdown', e));
    down.key = name.key;
  });
  renderer.domElement.addEventListener('pointerup', (e) => {
    if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 8) return;
    if (down.key) { namedAt = performance.now(); return onTap(down.key); }
    const b = renderer.domElement.getBoundingClientRect();
    ray.setFromCamera(new T.Vector2(((e.clientX - b.left) / b.width) * 2 - 1, 1 - ((e.clientY - b.top) / b.height) * 2), camera);
    const hit = ray.intersectObject(now.k.root, true).find((h) => h.object.userData.part && h.object.visible);
    onTap(hit ? hit.object.userData.part : null);
  });
  new ResizeObserver(() => { fit(); if (now && !fly) { const h = now.at || home(); orbit.target.copy(h.target); aim({ target: h.target, dist: distance(h.half || now.info.size, h.tall || now.info.flat || now.info.size * 0.92) }, false); } }).observe(host);

  const api = {
    show(id) {
      if (now) scene.remove(now.k.root);
      if (!built[id]) { const k = kit(), info = SCENES[id](k); built[id] = { k, info }; }
      now = built[id]; now.at = null; scene.add(now.k.root);
      labels.textContent = ''; tags = [];
      const words = names(id);
      for (const [key, p] of Object.entries(now.k.parts)) if (p.anchor && words[key]) {
        const el = document.createElement('button'); el.type = 'button'; el.textContent = words[key]; el.onclick = () => { if (performance.now() - namedAt > 500) onTap(key); };   // the keyboard; a finger is handled above
        labels.appendChild(el); tags.push({ key, el, at: p.anchor, w: el.offsetWidth, lit: true });
      }
      for (const [text, x, y] of now.info.words || []) { const el = document.createElement('span'); el.textContent = text; labels.appendChild(el); tags.push({ key: '', word: true, el, at: V(x, y, 1), w: el.offsetWidth, lit: true }); }
      run = ''; t = 0; moment = momentTo = 0; now.info.moment?.(0);
      fit(); aim(home(), true); paint(null);
    },
    // on = parts to keep in colour, runName = which dots move
    focus(on, runName = '') {
      run = runName; t = 0; paint(on);
      const f = now.info.focus?.[runName];
      now.at = f ? { target: V(f[0], f[1], 0), half: f[2], tall: f[2] * 0.8 } : null;
      aim(f ? { target: now.at.target, dist: distance(f[2], f[2] * 0.8) } : home());
    },
    pick(key) { run = ''; paint(key ? [key] : null); },
    moment(to, jump) { momentTo = to; if (jump) { moment = to; now.info.moment(to); api.onMoment?.(to); } dirty = true; },
    onMoment: null,
    names(on) { showNames = on; dirty = true; },
    zoom(f) { fly = null; const d = camera.position.clone().sub(orbit.target); camera.position.copy(orbit.target).addScaledVector(d, 1 / f); dirty = true; },
    reset() { now.at = null; aim(home(), true); },
    wake(on) { if (on && !awake) { awake = true; dirty = true; last = performance.now(); requestAnimationFrame(frame); } if (!on) awake = false; },
    repaint(on) { paint(on); },
  };
  return api;
}

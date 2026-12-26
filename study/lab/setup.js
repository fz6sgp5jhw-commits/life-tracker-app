// Set-up viewer for physics cards: a stepped picture of how to set a problem up (free-body diagrams, axes,
// components, the equations; a projectile's path and its two independent motions), one short "why" per step.
// A card asks for it with one line:   *Setup:* incline angle=27 motion=up mu=0.15 a=against | Toy car on a ramp
// The directions, components and equations come from this code (the same list of forces draws the arrows and writes
// the equations), never from typed text. It shows the SET-UP only: the numbers a problem asks for stay in the answer.
// The first half (parse, scenes, equations, SVG strings) has no DOM, so node can test it; render() is the DOM part.

import { buildMotion } from './setup-motion.js';
import { buildThermo } from './setup-thermo.js';
import { buildFe } from './setup-fe.js';
import { buildChe } from './setup-che.js';
import { buildEm } from './setup-em.js';
import { buildBio } from './setup-bio.js';

const D = Math.PI / 180;
const norm = (a) => { a %= 360; if (a > 180) a -= 360; if (a <= -180) a += 360; return a; };
const near = (a, b) => Math.abs(a - b) < 1e-6;
const f1 = (x) => String(+x.toFixed(1));
const deg = (x) => `${f1(x)}°`;
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// ---------- the spec line ----------
export function parseSpec(str) {
  const t = String(str).trim().split(/\s+/);
  const o = { kind: t.shift() };
  for (const x of t) {
    const i = x.indexOf('=');
    const k = i < 0 ? x : x.slice(0, i), v = i < 0 ? '1' : x.slice(i + 1);
    (o[k] ||= []).push(v);
  }
  return o;
}
const one = (o, k, d) => (o[k] ? o[k][0] : d);
const num = (o, k, d) => (o[k] ? parseFloat(o[k][0]) : d);

// ---------- components: the text of F cos/sin of an angle, from the real directions ----------
// beta, axis: directions in degrees (maths convention, up = 90). Returns the sign and the words of F's part along axis.
export function comp(beta, axis, S, named) {
  const d = norm(beta - axis), c = Math.cos(d * D);
  if (Math.abs(c) < 1e-9) return { sign: 0, text: '' };
  if (near(Math.abs(c), 1)) return { sign: c > 0 ? 1 : -1, text: S };
  const phi = Math.acos(Math.abs(c)) / D;   // acute angle between the force and the axis
  let tr = null;
  for (const a of named) {
    if (near(phi, a)) { tr = `cos ${deg(a)}`; break; }
    if (near(phi, 90 - a)) { tr = `sin ${deg(a)}`; break; }
  }
  return { sign: c > 0 ? 1 : -1, text: `${S} ${tr || `cos ${deg(phi)}`}` };
}
export function sumLine(forces, axis, named, rhs) {
  let s = '', first = true;
  for (const f of forces) {
    const c = comp(f.angle, axis, f.sym, named);
    if (!c.sign) continue;
    s += first ? (c.sign > 0 ? '' : '−') + c.text : (c.sign > 0 ? ' + ' : ' − ') + c.text;
    first = false;
  }
  return `${s || '0'} = ${rhs}`;
}

// ---------- one body on a surface (or hanging): the forces on it ----------
// o: theta (slope, 0 flat, 90 hanging), mirror (slope rises to the left), surface (false when hanging),
//    motion 'up' | 'down' | 'rest' (along the slope; 'up' is toward the pulley / uphill), a 'with' | 'against' | 'zero',
//    mu (friction coefficient, shown), tend ('up'|'down' for a block at rest), tension, applied [{angle,sym}] (angles from x'),
//    floor (an elevator: the push comes straight up from the floor)
export function blockScene(o) {
  const theta = o.theta ?? 0, mirror = !!o.mirror, surface = o.surface !== false, m = o.m || 'm';
  const U = o.floor ? 90 : theta === 90 ? 90 : mirror ? 180 - theta : theta;            // up the slope
  const Nang = o.floor ? 90 : mirror ? U - 90 : U + 90;                                // out of the surface
  const motion = o.motion || 'rest';
  const xAxis = motion === 'down' ? U + 180 : U;                                       // x' points the way it moves
  const forces = [];
  const named = [theta, ...(o.applied || []).map((f) => Math.abs(f.alpha ?? 0))].filter((a) => a > 0 && a < 90);
  forces.push({ id: 'W', sym: `${m}g`, angle: -90, kind: 'weight' });
  if (surface) forces.push({ id: 'N', sym: 'N', angle: Nang, kind: 'normal' });
  if (o.tension) forces.push({ id: 'T', sym: o.tension === true ? 'T' : o.tension, angle: o.tdown ? norm(U + 180) : U, kind: 'tension' });
  for (const f of o.applied || []) forces.push({ id: f.sym, sym: f.sym, angle: norm(xAxis + f.angle), kind: 'applied', alpha: f.alpha });
  const hasMu = surface && o.mu !== undefined && o.mu !== null;
  if (hasMu) {
    const moving = motion !== 'rest';
    // friction opposes the motion, or the way it would slide when at rest
    const slide = moving ? (motion === 'up' ? 1 : -1) : (o.tend === 'down' ? -1 : 1);
    forces.push({ id: 'f', sym: moving ? 'fₖ' : 'fₛ', angle: norm(slide > 0 ? U + 180 : U), kind: 'friction', mu: o.mu, moving });
  }
  const aSign = motion === 'rest' || o.a === 'zero' ? 0 : o.a === 'against' ? -1 : 1;
  return { theta, mirror, surface, m, U, Nang, xAxis, motion, forces, named, aSign, mu: hasMu ? o.mu : null, floor: !!o.floor, hang: theta === 90 && !surface, o };
}
export function blockEquations(sc) {
  const rhsX = sc.aSign > 0 ? `${sc.m}a` : sc.aSign < 0 ? `−${sc.m}a` : '0';
  const yAxis = sc.Nang;
  const eq = [];
  eq.push(['x', sumLine(sc.forces, sc.xAxis, sc.named, rhsX)]);
  if (sc.surface && !sc.floor) eq.push(['y', sumLine(sc.forces, yAxis, sc.named, '0')]);
  const fr = sc.forces.find((f) => f.kind === 'friction');
  if (fr) eq.push(['friction', `${fr.sym} = μ${fr.moving ? 'ₖ' : 'ₛ'}N${fr.moving ? '' : '   (at most)'}`]);
  return eq;
}

// ---------- the "why" words ----------
const WHY = {
  weight: 'Gravity pulls straight down on everything, whatever the surface does: W = mg.',
  normal: 'The surface pushes back, perpendicular to itself and away from it. It is not automatically mg: the y-equation gives it.',
  scale: 'The scale pushes up on the person. N is the force it reads, so N is the number you want.',
  friction_k: 'Sliding friction acts along the surface against the motion: fₖ = μₖN. Find N first.',
  friction_s: 'Friction on something at rest matches whatever tries to slide it, up to a most of μₛN. It is not automatically μₛN.',
  tension: 'A string pulls along itself, toward the pulley. A light string over a frictionless pulley has one tension T all along it.',
  applied: 'A push or pull: it points where the problem says. Any part of it that is not along an axis is split in the next step.',
};
function motionWords(sc) {
  const dirs = sc.floor ? { up: 'upward', down: 'downward' } : sc.hang ? { up: 'up', down: 'down' } : sc.theta ? { up: 'up the slope', down: 'down the slope' } : { up: 'to the right', down: 'to the left' };
  if (sc.motion === 'rest') return 'It is at rest (or about to move), so a = 0 when it just holds.';
  const d = dirs[sc.motion];
  const how = sc.aSign === 0 ? 'at constant speed' : sc.aSign > 0 ? 'speeding up' : 'slowing down';
  return `It moves ${d}, ${how}. That sets which way a points.`;
}

// ---------- drawing ----------
const COL = { W: '#b3261e', N: '#1d6fa5', T: '#7a4fb0', f: '#b36b00', F: '#1b7a3a', ax: '#3a3a3a', mot: '#555', comp: '#888' };
const colOf = (f) => (f.kind === 'weight' ? COL.W : f.kind === 'normal' ? COL.N : f.kind === 'tension' ? COL.T : f.kind === 'friction' ? COL.f : COL.F);
const vec = (ang, len) => [len * Math.cos(ang * D), -len * Math.sin(ang * D)];
const P = (x) => Math.round(x * 10) / 10;
function arrow(x0, y0, ang, len, color, label, o = {}) {
  const [dx, dy] = vec(ang, len), x1 = x0 + dx, y1 = y0 + dy;
  const h = 7, a = Math.atan2(dy, dx), sp = 0.45;
  const hx = [x1 - h * Math.cos(a - sp), y1 - h * Math.sin(a - sp), x1 - h * Math.cos(a + sp), y1 - h * Math.sin(a + sp)];
  const lx = x1 + (dx / len) * 12 + (o.lx || 0), ly = y1 + (dy / len) * 12 + (o.ly || 0) + 4;
  return `<g class="su-arrow"${o.dash ? ' opacity=".8"' : ''}><line x1="${P(x0)}" y1="${P(y0)}" x2="${P(x1)}" y2="${P(y1)}" stroke="${color}" stroke-width="${o.w || 2.6}"${o.dash ? ' stroke-dasharray="4 3"' : ''} stroke-linecap="round"/>`
    + `<polygon points="${P(x1)},${P(y1)} ${P(hx[0])},${P(hx[1])} ${P(hx[2])},${P(hx[3])}" fill="${color}"/>`
    + (label ? `<text x="${P(lx)}" y="${P(ly)}" fill="${color}" font-size="${o.fs || 14}" font-weight="700" text-anchor="middle">${esc(label)}</text>` : '') + '</g>';
}
const LEN = 50;

// A surface + block. cx,cy: where the block's centre is; returns {svg, c:[x,y]}.
function ground(sc, W = 340, H = 250, ox = 0) {
  const th = sc.theta, flat = th < 1;
  if (sc.floor) {   // an elevator
    const cx = ox + W / 2, base = 176;
    return { svg: `<rect x="${cx - 62}" y="36" width="124" height="${base - 36 + 6}" fill="none" stroke="var(--line,#999)" stroke-width="2.5"/><line x1="${cx - 62}" y1="${base + 6}" x2="${cx + 62}" y2="${base + 6}" stroke="var(--ink,#222)" stroke-width="4"/>`
      + `<rect x="${cx - 17}" y="${base - 38}" width="34" height="38" rx="4" fill="var(--card,#fff)" stroke="var(--ink,#222)" stroke-width="2.2"/>`, c: [cx, base - 19], u: [0, -1], n: [0, -1] };
  }
  if (sc.hang) {
    const cx = ox + W / 2;
    return { svg: `<line x1="${cx}" y1="14" x2="${cx}" y2="92" stroke="var(--ink,#222)" stroke-width="2"/><rect x="${cx - 18}" y="92" width="36" height="36" rx="4" fill="var(--card,#fff)" stroke="var(--ink,#222)" stroke-width="2.2"/>`, c: [cx, 110], u: [0, -1], n: [1, 0] };
  }
  const baseY = flat ? 164 : 212, cx = ox + W / 2;
  const L = flat ? 270 : Math.min(260, 150 / Math.sin(th * D), 270 / Math.cos(th * D));
  const s = sc.mirror ? -1 : 1;                           // mirror flips x about the middle
  const u = [s * Math.cos(th * D), -Math.sin(th * D)];    // up the slope (screen)
  const n = [s * -Math.sin(th * D), -Math.cos(th * D)];   // out of the surface (screen)
  const run = L * Math.cos(th * D), rise = L * Math.sin(th * D);
  let svg;
  if (flat) {
    svg = `<line x1="${cx - L / 2}" y1="${baseY}" x2="${cx + L / 2}" y2="${baseY}" stroke="var(--ink,#222)" stroke-width="4"/>`;
  } else {
    const xLow = cx - s * run / 2, xHigh = cx + s * run / 2, yTop = baseY - rise;
    svg = `<polygon points="${P(xLow)},${baseY} ${P(xHigh)},${P(yTop)} ${P(xHigh)},${baseY}" fill="var(--line,#ccc)" fill-opacity=".35" stroke="var(--ink,#222)" stroke-width="3" stroke-linejoin="round"/>`
      + `<path d="M${P(xLow + s * 34)},${baseY} A34 34 0 0 ${s > 0 ? 0 : 1} ${P(xLow + s * 34 * Math.cos(th * D))},${P(baseY - 34 * Math.sin(th * D))}" fill="none" stroke="var(--muted,#666)" stroke-width="1.5"/>`
      + `<text x="${P(xLow + s * 48)}" y="${baseY - 6}" font-size="13" fill="var(--muted,#666)" text-anchor="middle">${deg(th)}</text>`;
  }
  // block centre: halfway along the surface, half a block above it
  const mid = flat ? [cx, baseY] : [cx, baseY - rise / 2];
  const c = [mid[0] + n[0] * 19, mid[1] + n[1] * 19];
  const ang = flat ? 0 : (sc.mirror ? 180 - th : th);
  const block = `<g transform="translate(${P(c[0])} ${P(c[1])}) rotate(${P(-ang + (sc.mirror ? 180 : 0) * 0)})"><rect x="-26" y="-19" width="52" height="38" rx="3" fill="var(--card,#fff)" stroke="var(--ink,#222)" stroke-width="2.2"/></g>`;
  return { svg: svg + block, c, u, n };
}

// the picture for one step. vis: which force ids are drawn, axes, comps, motion
function drawBlock(sc, vis, box = {}) {
  const g = ground(sc, box.w || 340, 250, box.ox || 0);
  let svg = g.svg;
  const [cx, cy] = g.c;
  const have = (id) => vis.forces.includes(id);
  const motionAng = sc.motion === 'rest' ? null : sc.xAxis;
  if (vis.motion && motionAng !== null) {
    // the velocity and acceleration arrows sit beside the block (off the surface), pointing the way they point
    const away = sc.floor ? [1, 0] : g.n, off = sc.floor ? 86 : 62;
    const px = cx + away[0] * off, py = cy + away[1] * off, d = vec(sc.xAxis, 20);
    svg += arrow(px - d[0], py - d[1], sc.xAxis, 40, COL.mot, 'v', { w: 2.2, ly: -4, lx: sc.floor ? 8 : 0 });
    if (sc.aSign) {
      const q = sc.floor ? [22, 0] : [g.n[0] * 24, g.n[1] * 24], d2 = vec(sc.xAxis, 13);
      svg += arrow(px + q[0] - d2[0], py + q[1] - d2[1], norm(sc.xAxis + (sc.aSign < 0 ? 180 : 0)), 26, '#0a7d7d', 'a', { w: 2.2, ly: -4, lx: sc.floor ? 8 : 0 });
    }
  }
  if (vis.axes) {
    svg += arrow(cx, cy, sc.xAxis, 76, COL.ax, sc.floor ? 'y' : 'x', { w: 1.4, fs: 13, lx: 0 });
    if (sc.floor) { /* x and y are the same line here: one axis */ }
    else if (sc.surface) svg += arrow(cx, cy, sc.Nang, 76, COL.ax, 'y', { w: 1.4, fs: 13 });
    else svg += arrow(cx, cy, 180, 76, COL.ax, 'y', { w: 1.4, fs: 13 });
  }
  if (vis.comps) {
    for (const f of sc.forces) {
      if (!have(f.id)) continue;
      const cx1 = comp(f.angle, sc.xAxis, f.sym, sc.named), cy1 = sc.surface ? comp(f.angle, sc.Nang, f.sym, sc.named) : { sign: 0 };
      if (!(cx1.sign && cy1.sign)) continue;       // only a force that lies off both axes is split
      const d = norm(f.angle - sc.xAxis), dy = norm(f.angle - sc.Nang);
      const ax = Math.cos(d * D) * LEN, ay = Math.cos(dy * D) * LEN;
      svg += arrow(cx, cy, sc.xAxis + (ax < 0 ? 180 : 0), Math.abs(ax), colOf(f), null, { dash: true, w: 2 });
      svg += arrow(cx, cy, sc.Nang + (ay < 0 ? 180 : 0), Math.abs(ay), colOf(f), null, { dash: true, w: 2 });
    }
  }
  for (const f of sc.forces) if (have(f.id)) svg += arrow(cx, cy, f.angle, LEN, colOf(f), f.id === 'f' ? f.sym : f.id === 'W' ? 'mg' : f.sym, { lx: f.kind === 'normal' && sc.floor ? -4 : 0 });
  return svg;
}

// ---------- scenes -> steps ----------
const fixName = (sym) => sym;
function blockSteps(sc, label = '') {
  const steps = [];
  const ids = [];
  const vis = (extra) => ({ forces: ids.slice(), ...extra });
  const frame = (v) => drawBlock(sc, v);
  const pre = label ? `${label}: ` : '';
  steps.push({ title: `${pre}The situation`, why: sc.floor
    ? `Draw it first. ${motionWords(sc)}`
    : `Draw the object on its surface first. ${motionWords(sc)}`, svg: frame(vis({ motion: true })) });
  steps.push({ title: `${pre}Pick axes`, why: sc.floor
    ? 'Take the way it accelerates as the positive direction. Signs then come from the arrows, not from guessing.'
    : sc.theta > 1 && !sc.hang
      ? 'Put x along the slope (the way it moves) and y perpendicular to it. The acceleration is along x only, so the y forces must balance.'
      : sc.hang ? 'Put x along the string, the way it moves. There is no surface, so only the string and gravity act.'
      : 'Put x along the motion and y up. The acceleration is along x only, so the y forces must balance.',
    svg: frame(vis({ motion: true, axes: true })) });
  for (const f of sc.forces) {
    ids.push(f.id);
    let why;
    if (f.kind === 'weight') why = WHY.weight;
    else if (f.kind === 'normal') why = sc.floor ? WHY.scale : WHY.normal;
    else if (f.kind === 'friction') why = f.moving ? WHY.friction_k : WHY.friction_s;
    else if (f.kind === 'tension') why = WHY.tension;
    else why = WHY.applied;
    const nm = f.kind === 'weight' ? 'Weight' : f.kind === 'normal' ? (sc.floor ? 'Scale force (normal)' : 'Normal force') : f.kind === 'friction' ? (f.moving ? 'Kinetic friction' : 'Static friction') : f.kind === 'tension' ? 'Tension' : `Applied force ${f.sym}`;
    steps.push({ title: `${pre}${nm}`, why, svg: frame(vis({ motion: true, axes: true })) });
  }
  const off = sc.forces.filter((f) => comp(f.angle, sc.xAxis, f.sym, sc.named).sign && (sc.surface ? comp(f.angle, sc.Nang, f.sym, sc.named).sign : false));
  if (off.length) {
    const eg = off.find((f) => f.kind === 'weight') || off[0];
    const cx = comp(eg.angle, sc.xAxis, eg.sym, sc.named).text, cy = comp(eg.angle, sc.Nang, eg.sym, sc.named).text;
    steps.push({ title: `${pre}Split the slanted forces`, why: `A force that is not along an axis is replaced by its two parts. ${eg.kind === 'weight' ? 'Weight' : eg.sym} gives ${cx} along x and ${cy} along y (dashed).`, svg: frame(vis({ motion: true, axes: true, comps: true })) });
  }
  const eq = blockEquations(sc);
  steps.push({ title: `${pre}Newton's second law`, why: sc.surface
    ? 'Sum the forces on each axis. y has no acceleration, so it gives N; x has the acceleration, so it gives a.'
    : 'Sum the forces along x. A positive term points the way x does.', svg: frame(vis({ axes: true, motion: true })), eq: eq.map(([k, s]) => (k === 'friction' ? s : sc.floor ? `Σ F (${sc.motion === 'down' ? 'down' : 'up'} is positive):  ${s}` : `Σ F${k === 'x' ? 'ₓ' : 'ᵧ'}:  ${s}`)) });
  return steps;
}

// ----- pulley: two blocks tied by one string -----
function pulleyScene(o) {
  const side = (s, mu, which) => {
    const [kind, ang] = String(s).split(':');
    const down = one(o, 'down', 'right') === which;
    const theta = kind === 'hang' ? 90 : kind === 'table' ? 0 : parseFloat(ang);
    return { kind, theta, mirror: which === 'right', surface: kind !== 'hang', motion: down ? 'down' : 'up', mu: kind === 'hang' ? undefined : mu, m: which === 'left' ? 'm₁' : 'm₂', tension: true, a: 'with' };
  };
  const mu1 = o.mu1 ? parseFloat(o.mu1[0]) : o.mu ? parseFloat(o.mu[0]) : undefined;
  const mu2 = o.mu2 ? parseFloat(o.mu2[0]) : o.mu ? parseFloat(o.mu[0]) : undefined;
  return { left: side(one(o, 'left', 'table'), mu1, 'left'), right: side(one(o, 'right', 'hang'), mu2, 'right'), o };
}
function pulleyOverview(ps, mark) {
  const ax = 170, ay = 64, r = 15;
  let svg = `<circle cx="${ax}" cy="${ay}" r="${r}" fill="var(--card,#fff)" stroke="var(--ink,#222)" stroke-width="2.5"/><circle cx="${ax}" cy="${ay}" r="2.5" fill="var(--ink,#222)"/>`;
  const blocks = [];
  for (const which of ['left', 'right']) {
    const s = ps[which], sgn = which === 'right' ? 1 : -1;
    let cx, cy, rope;
    if (s.kind === 'hang') {
      cx = ax + r; svg += `<line x1="${cx}" y1="${ay}" x2="${cx}" y2="132" stroke="var(--ink,#222)" stroke-width="2"/>`;
      cy = 150; svg += `<rect x="${cx - 19}" y="132" width="38" height="36" rx="3" fill="var(--card,#fff)" stroke="var(--ink,#222)" stroke-width="2.2"/>`;
      blocks.push([which, cx, cy, 1, 0]);
    } else if (s.kind === 'table') {
      const top = ay + r - 2;
      svg += `<line x1="${ax - r}" y1="${top}" x2="${ax - 150}" y2="${top}" stroke="var(--ink,#222)" stroke-width="4"/>`;
      cx = ax - 100; cy = top - 19; svg += `<line x1="${cx}" y1="${ay - r + 2}" x2="${ax}" y2="${ay - r + 2}" stroke="var(--ink,#222)" stroke-width="2"/>`
        + `<rect x="${cx - 25}" y="${cy - 19}" width="50" height="38" rx="3" fill="var(--card,#fff)" stroke="var(--ink,#222)" stroke-width="2.2"/>`;
      blocks.push([which, cx, cy, 0, -1]);
    } else {
      const th = s.theta, tl = Math.min(200, 150 / Math.sin(th * D), 140 / Math.cos(th * D));
      const ux = sgn * Math.cos(th * D), uy = Math.sin(th * D);    // down the slope, away from the apex (screen)
      const ex = ax + sgn * (r - 2) + ux * tl, ey = ay + r - 2 + uy * tl;
      svg += `<polygon points="${P(ax + sgn * (r - 2))},${ay + r - 2} ${P(ex)},${P(ey)} ${P(ax + sgn * (r - 2))},${P(ey)}" fill="var(--line,#ccc)" fill-opacity=".35" stroke="var(--ink,#222)" stroke-width="3" stroke-linejoin="round"/>`;
      const t = tl * 0.55, bx = ax + sgn * (r - 2) + ux * t, by = ay + r - 2 + uy * t;
      const nx = sgn * Math.sin(th * D), ny = -Math.cos(th * D);   // out of the slope
      cx = bx + nx * 19; cy = by + ny * 19;
      const rot = sgn > 0 ? th : -th;
      svg += `<line x1="${P(cx)}" y1="${P(cy)}" x2="${ax + sgn * 0}" y2="${ay - r + 1}" stroke="var(--ink,#222)" stroke-width="2"/>`
        + `<g transform="translate(${P(cx)} ${P(cy)}) rotate(${P(rot)})"><rect x="-24" y="-18" width="48" height="36" rx="3" fill="var(--card,#fff)" stroke="var(--ink,#222)" stroke-width="2.2"/></g>`
        + `<text x="${P(ax + sgn * (r + 34))}" y="${P(ey - 6)}" font-size="13" fill="var(--muted,#666)" text-anchor="middle">${deg(th)}</text>`;
      blocks.push([which, cx, cy, nx, ny]);
    }
  }
  for (const [which, cx, cy] of blocks) svg += `<text x="${P(cx)}" y="${P(cy + 5)}" font-size="14" font-weight="700" text-anchor="middle" fill="var(--ink,#222)">${which === 'left' ? 'm₁' : 'm₂'}</text>`;
  if (mark) {   // the way each block moves
    for (const [which, cx, cy, nx, ny] of blocks) {
      const s = ps[which], th = s.theta, up = s.motion === 'up';
      const base = s.kind === 'hang' ? 90 : s.mirror ? 180 - th : th, ang = up ? base : base + 180, d = vec(ang, 17);
      svg += arrow(cx + nx * 44 - d[0], cy + ny * 44 - d[1], ang, 34, COL.mot, 'v', { w: 2.2, ly: -4 });
    }
  }
  return svg;
}
function pulleySteps(o) {
  const ps = pulleyScene(o);
  const sa = blockScene(ps.left), sb = blockScene(ps.right);
  const steps = [];
  steps.push({ title: 'The situation', why: `Two blocks share one string over a pulley. ${ps.left.motion === 'down' ? 'm₁' : 'm₂'} moves down, so the other block moves toward the pulley at the same time.`, svg: pulleyOverview(ps, true) });
  const allIds = (sc) => sc.forces.map((f) => f.id);
  const visA = { forces: allIds(sa), motion: true, axes: true }, visB = { forces: allIds(sb), motion: true, axes: true };
  const listForces = (sc) => sc.forces.map((f) => f.kind === 'weight' ? 'mg down' : f.kind === 'normal' ? 'N out of the surface' : f.kind === 'tension' ? 'T along the string toward the pulley' : f.kind === 'friction' ? `${f.sym} against its motion` : f.sym).join(', ');
  steps.push({ title: 'm₁ alone', why: `Cut each block out and draw only the forces on it. On m₁: ${listForces(sa)}.`, svg: drawBlock(sa, visA) });
  steps.push({ title: 'm₂ alone', why: `On m₂: ${listForces(sb)}. The tension T is the same string, so it is the same size on both blocks.`, svg: drawBlock(sb, visB) });
  steps.push({ title: 'Link the blocks', why: 'One string that does not stretch: both blocks have the same speed, so the same size of acceleration a. A light string over a frictionless pulley has the same T on both sides.', svg: pulleyOverview(ps, true) });
  const ea = blockEquations(sa), eb = blockEquations(sb);
  const fmt = (arr) => arr.map(([k, t]) => (k === 'friction' ? t : `Σ F${k === 'x' ? 'ₓ' : 'ᵧ'}:  ${t}`));
  const eqA = fmt(ea), eqB = fmt(eb);
  steps.push({ title: 'Pick a direction for each block', why: 'For each block, call "along its own motion" the +x direction (up the slope for the one that climbs, down for the one that hangs). Both blocks then speed up in their own +x, so the one acceleration a is positive for both. Forces along +x count plus, against +x count minus.', svg: pulleyOverview(ps, true) });
  steps.push({ title: 'Newton’s second law for m₁', why: 'Add up the forces along x and set the total equal to m₁a. The y line is only a balance: the block does not move off the surface, so the push of the surface (N) cancels the part of the weight pressing into it. You need that line only if friction is involved.', svg: drawBlock(sa, visA), eq: ['m₁:', ...eqA] });
  steps.push({ title: 'Newton’s second law for m₂', why: 'Same thing for the other block. T is the same string, so it is the same size here as on m₁, and a is the same size too (the string does not stretch).', svg: drawBlock(sb, visB), eq: ['m₂:', ...eqB] });
  steps.push({ title: 'Two equations, two unknowns', why: 'The two x-equations share T and a. Adding them makes T cancel (it pulls one block forward and the other back, so it is plus in one and minus in the other). What is left says: the net force pulling the whole system along its path, divided by the total mass, is a.', svg: pulleyOverview(ps, true), eq: ['add the two x-equations:', '(driving forces) − (opposing forces)', '    = (m₁ + m₂) a', 'put a back into either equation to get T'] });
  steps.push({ title: 'Why the constant-acceleration equations are allowed', why: 'The forces here do not change while the blocks move (the weights, the slope and the friction stay the same), so by Newton’s law a stays the same too. A constant a is exactly what v = v₀ + at, Δx = v₀t + ½at² and v² = v₀² + 2aΔx need. They would be wrong for a spring or a changing force.', svg: pulleyOverview(ps, true), eq: ['constant forces  →  constant a  →  kinematics equations apply'] });
  steps.push({ title: 'Which way to go: forces or motion?', why: 'Newton’s law links the forces to a. The kinematics equations link a to what you can watch: distance, time and speed. If the problem gives a distance and a time, use them first to find a, then feed that a into Newton’s law to find the unknown mass or tension. If it gives the masses, do it the other way round.', svg: pulleyOverview(ps, true), eq: ['from rest, so v₀ = 0:', 'Δx = ½ a t²   →   a = 2Δx / t²', 'or  v² = 2aΔx   →   a = v² / (2Δx)', 'then use that a in the m₁ and m₂ equations'] });
  return { steps, scenes: [sa, sb] };
}

// ----- projectile -----
// v (m/s), angle (° above horizontal, negative = below), h (m above the landing level, negative = lands higher).
// Instead of h a problem may give range (m): the height then comes from it. Instead of v, with angle 0: v comes from range.
export function trajectory(o) {
  const g = 9.8, al = num(o, 'angle', 0);
  let v = num(o, 'v', 0), h = num(o, 'h', 0);
  const range = num(o, 'range', null);
  if (range !== null && !o.v && near(al, 0) && h > 0) v = range / Math.sqrt(2 * h / g);
  const vx0 = v * Math.cos(al * D), vy0 = v * Math.sin(al * D);
  if (range !== null && !o.h) { const t = range / vx0; h = 0.5 * g * t * t - vy0 * t; }
  const vx = vx0, vy = vy0;
  const disc = vy * vy + 2 * g * h, t = (vy + Math.sqrt(Math.max(0, disc))) / g;   // lands when h + vy t - g t²/2 = 0
  const vyEnd = vy - g * t;
  const tTop = vy > 0 ? vy / g : 0, yTop = h + (vy > 0 ? vy * vy / (2 * g) : 0);
  return { v, al, h, g, vx, vy, t, range: vx * t, vyEnd, speedEnd: Math.hypot(vx, vyEnd), angEnd: Math.atan2(-vyEnd, vx) / D, tTop, yTop, disc };
}
function projectileSteps(o) {
  const T = trajectory(o), steps = [];
  const W = 340, gx0 = 40, gy = 218, yl = Math.min(0, T.h);                 // yl: the lower of the launch and landing levels
  const xmax = Math.max(T.range, 1), ymax = Math.max(T.yTop, T.h, 0) - yl || 1;
  const sc = Math.min((W - gx0 - 22) / xmax, (gy - 30) / ymax);             // one scale for both axes, so angles look right
  const X = (x) => gx0 + x * sc, Y = (y) => gy - (y - yl) * sc;
  const pts = []; for (let i = 0; i <= 48; i++) { const t = T.t * i / 48, x = T.vx * t, y = T.h + T.vy * t - 0.5 * T.g * t * t; pts.push(`${P(X(x))},${P(Y(y))}`); }
  const slab = (x, y0, y1, w) => `<rect x="${P(x)}" y="${P(Y(y1))}" width="${w}" height="${P(Y(y0) - Y(y1))}" fill="var(--line,#ccc)" fill-opacity=".45" stroke="var(--ink,#222)" stroke-width="2.5"/>`;
  const base = (extra = '') => `<line x1="8" y1="${P(Y(yl))}" x2="${W - 6}" y2="${P(Y(yl))}" stroke="var(--ink,#222)" stroke-width="3.5"/>`
    + (T.h > 0.01 ? slab(gx0 - 34, 0, T.h, 34) : '')                         // launched from a height: a platform under the launch
    + (T.h < -0.01 ? slab(X(T.range) - 14, T.h, 0, W - X(T.range) + 8) : '') // lands higher: a platform under the landing
    + `<polyline points="${pts.join(' ')}" fill="none" stroke="var(--muted,#666)" stroke-width="2" stroke-dasharray="5 4"/>${extra}`;
  const L0 = [X(0), Y(T.h)], al = T.al;
  const at = (t) => [T.vx * t, T.h + T.vy * t - 0.5 * T.g * t * t, T.vx, T.vy - T.g * t];
  const dist = T.h > 0.01 ? `, ${f1(T.h)} m above where it lands` : T.h < -0.01 ? `, and lands ${f1(-T.h)} m higher than it started` : ', and lands at the same height it started';
  steps.push({ title: 'The situation', why: `Draw the launch and the path. The launch speed is v₀ at ${f1(Math.abs(al))}° ${al < 0 ? 'below' : al === 0 ? '' : 'above'}${al === 0 ? ' (horizontal)' : ' the horizontal'}${dist}. Air is ignored.`, svg: base(arrow(L0[0], L0[1], al, 46, COL.F, 'v₀', { w: 2.8 })) });
  steps.push({ title: 'Pick axes', why: 'x horizontal, y up. The two directions are independent: gravity acts only on y, so x and y are solved separately and only the time is shared.', svg: base(arrow(L0[0], L0[1], 0, 62, COL.ax, 'x', { w: 1.4, fs: 13 }) + arrow(L0[0], L0[1], 90, 62, COL.ax, 'y', { w: 1.4, fs: 13 })) });
  const parts = near(al, 0) ? '' : arrow(L0[0], L0[1], 0, Math.abs(Math.cos(al * D)) * 46, COL.F, 'v₀ₓ', { dash: true, w: 2.2, ly: 6 }) + arrow(L0[0], L0[1], al < 0 ? -90 : 90, Math.abs(Math.sin(al * D)) * 46, COL.F, 'v₀ᵧ', { dash: true, w: 2.2, lx: -6 });
  steps.push({ title: 'Split the launch velocity', why: near(al, 0) ? 'Launched horizontally, v₀ is all along x: v₀ₓ = v₀ and v₀ᵧ = 0.' : `v₀ has two independent parts: v₀ₓ = v₀ cos ${deg(Math.abs(al))} along x, and v₀ᵧ = ${al < 0 ? '−' : ''}v₀ sin ${deg(Math.abs(al))} along y.`, svg: base(arrow(L0[0], L0[1], al, 46, COL.F, 'v₀', { w: 2.8 }) + parts) });
  let hz = ''; for (const f of [0, 0.25, 0.5, 0.75, 1]) { const [x, y] = at(T.t * f); hz += arrow(X(x), Y(y), 0, 30, COL.F, null, { w: 2.2 }); }
  steps.push({ title: 'Horizontal: constant speed', why: 'Nothing pushes sideways, so aₓ = 0 and vₓ never changes. The arrows stay the same length all along the path.', svg: base(hz), eq: ['x:  aₓ = 0   so   vₓ = v₀ₓ   and   x = v₀ₓ t'] });
  const vmax = Math.max(Math.abs(T.vy), Math.abs(T.vyEnd), 1e-9); let vt = '';
  for (const f of [0, 0.25, 0.5, 0.75, 1]) { const [x, y, , vy] = at(T.t * f); if (Math.abs(vy) > 0.05) vt += arrow(X(x), Y(y), vy >= 0 ? 90 : -90, Math.abs(vy) / vmax * 46 + 4, COL.N, null, { w: 2.2 }); }
  steps.push({ title: 'Vertical: gravity acts', why: 'Only gravity acts on y, so aᵧ = −g the whole way: vᵧ shrinks going up, is zero at the top, and grows downward after. One y-equation covers the whole flight.', svg: base(vt + arrow(X(T.range * 0.5), Y(Math.max(T.yTop, T.h)) - 8, -90, 26, COL.W, 'g', { w: 2.4, lx: 9 })), eq: ['y:  aᵧ = −g   so   vᵧ = v₀ᵧ − g t   and   y = y₀ + v₀ᵧ t − ½ g t²'] });
  steps.push({ title: 'Time ties the two together', why: 'Get the time from the direction that has the information (usually y: it lands when y reaches the landing level), then use that same t in the x-equation for the distance.', svg: base(`<circle cx="${P(X(T.range))}" cy="${P(Y(0))}" r="5" fill="${COL.W}"/>`), eq: ['Land when  y = 0:   y₀ + v₀ᵧ t − ½ g t² = 0   →  t', 'Then  x = v₀ₓ t,   vᵧ = v₀ᵧ − g t,   speed = √(vₓ² + vᵧ²)'] });
  const nums = [`v₀ₓ = ${f1(T.vx)} m/s`, `v₀ᵧ = ${f1(T.vy)} m/s`, ...(o.h ? [] : [`launch height above the landing level: ${f1(T.h)} m`]), ...(o.v ? [] : [`launch speed: ${f1(T.v)} m/s`]), `time of flight: ${+T.t.toFixed(2)} s`, `horizontal distance: ${f1(T.range)} m`, `at landing: vₓ = ${f1(T.vx)} m/s, vᵧ = ${f1(T.vyEnd)} m/s, speed ${f1(T.speedEnd)} m/s, ${f1(Math.abs(T.angEnd))}° ${T.angEnd >= 0 ? 'below' : 'above'} the horizontal`];
  return { steps, numbers: nums };
}

// ----- energy: before and after bars -----
// energy i=K,Us f=Ug [W=1] [Eth=1]  (K moving, Ug height, Us spring; W = a push/pull does work; Eth = friction or drag makes heat)
const FORMS = {
  K: { name: 'Kinetic', sym: ['½mv₁²', '½mv₂²'], col: '#1d6fa5', why: ['It is moving, so it has kinetic energy ½mv². (Zero if it starts from rest.)', 'It is still moving here, so it has kinetic energy.'] },
  Ug: { name: 'Gravitational', sym: ['mgy₁', 'mgy₂'], col: '#b3261e', why: ['It is up high: mgy, measured from a zero level you choose. Pick the lowest point as y = 0 to keep the numbers simple.', 'It is at a different height, so its gravitational energy mgy is different.'] },
  Us: { name: 'Spring', sym: ['½kx₁²', '½kx₂²'], col: '#1b7a3a', why: ['The spring is squeezed (or stretched) by x, so it stores ½kx². It is zero when the spring is relaxed.', 'The spring is squeezed here, so it stores ½kx² again.'] },
};
function energySteps(o) {
  const I = (one(o, 'i', '') || '').split(',').filter(Boolean), F = (one(o, 'f', '') || '').split(',').filter(Boolean);
  const hasW = !!o.W, hasE = !!o.Eth;
  const W = 340;
  const bars = (list, x0, extra, glow) => {
    let svg = '';
    ['K', 'Ug', 'Us'].forEach((k, j) => {
      const x = x0 + j * 36, on = list.includes(k), h = 96, y = 190 - h;
      svg += on ? `<rect x="${x}" y="${y}" width="28" height="${h}" fill="${FORMS[k].col}" fill-opacity="${glow === k ? 1 : 0.85}" stroke="var(--ink,#222)" stroke-width="2"/>`
        : `<rect x="${x}" y="${190 - 4}" width="28" height="4" fill="none" stroke="var(--muted,#888)" stroke-width="1.5" stroke-dasharray="3 2"/>`;
      svg += `<text x="${x + 14}" y="208" text-anchor="middle" font-size="13" font-weight="700" fill="${on ? FORMS[k].col : 'var(--muted,#888)'}">${k === 'Ug' ? 'Ug' : k === 'Us' ? 'Uₛ' : k}</text>`;
    });
    if (extra) svg += `<rect x="${x0 + 108}" y="${190 - 96}" width="28" height="96" fill="#b36b00" fill-opacity=".85" stroke="var(--ink,#222)" stroke-width="2"/><text x="${x0 + 122}" y="208" text-anchor="middle" font-size="13" font-weight="700" fill="#b36b00">${extra}</text>`;
    return svg;
  };
  const frame = (a, b, extraA, extraB, hot) => `<line x1="14" y1="190" x2="326" y2="190" stroke="var(--ink,#222)" stroke-width="2.5"/><line x1="170" y1="40" x2="170" y2="220" stroke="var(--line,#ccc)" stroke-dasharray="4 4"/>`
    + `<text x="85" y="30" text-anchor="middle" font-size="15" font-weight="700" fill="var(--ink,#222)">Before</text><text x="255" y="30" text-anchor="middle" font-size="15" font-weight="700" fill="var(--ink,#222)">After</text>`
    + (a ? bars(I, 18, extraA, hot) : '') + (b ? bars(F, 188, extraB, hot) : '');
  const side = (list, n) => list.map((k) => FORMS[k].sym[n]).join(' + ') || '0';
  const left = (hasW ? 'W + ' : '') + side(I, 0), right = side(F, 1) + (hasE ? ' + fₖd' : '');
  const steps = [];
  steps.push({ title: 'Pick a before and an after', why: 'Energy compares two moments: choose a "before" and an "after". What happens in between (the path, the shape of the ramp) does not matter. Then ask which kinds of energy exist at each moment.', svg: frame(false, false) });
  steps.push({ title: 'Energy before', why: I.map((k) => `${FORMS[k].name}: ${FORMS[k].why[0]}`).join(' ') + ' An empty dashed slot means none of that kind.', svg: frame(true, false, hasW ? 'W' : null) });
  steps.push({ title: 'Energy after', why: F.map((k) => `${FORMS[k].name}: ${FORMS[k].why[1]}`).join(' ') + ' Which kinds are gone and which are new?', svg: frame(true, true, hasW ? 'W' : null, hasE ? 'Eₜₕ' : null) });
  if (hasW || hasE) steps.push({ title: hasW && hasE ? 'Work in, heat out' : hasW ? 'Work by a push or pull' : 'Friction makes heat', why: [hasW ? 'A push or pull along the motion does work W = F d cos φ on the object, which adds energy.' : '', hasE ? 'Friction or air drag turns kinetic energy into thermal energy: Eₜₕ = fₖ d (for sliding, fₖ = μₖN). It ends up on the right-hand side.' : ''].filter(Boolean).join(' '), svg: frame(true, true, hasW ? 'W' : null, hasE ? 'Eₜₕ' : null) });
  steps.push({ title: 'The energy equation', why: 'Energy in = energy out: what you start with, plus any work done on it, equals what you end with, plus any heat made. Drop the terms whose slot was empty.', svg: frame(true, true, hasW ? 'W' : null, hasE ? 'Eₜₕ' : null), eq: [`${left}  =  ${right}`] });
  return { steps };
}

// ----- collisions: momentum before and after, impulse -----
// collision type=stick|elastic|rebound|bounce|glancing  [m1= m2= (sizes the blocks)]  [then=swing|slide]
function collisionSteps(o) {
  const kind = one(o, 'type', 'stick'), then = one(o, 'then');
  const m1 = num(o, 'm1', 2), m2 = num(o, 'm2', 2);
  const sz = (m) => Math.max(26, Math.min(58, 26 + 8 * Math.sqrt(m / Math.min(m1, m2))));
  const gy = (row) => (row === 0 ? 100 : 206);
  const block = (x, row, w, label) => `<rect x="${P(x - w / 2)}" y="${gy(row) - w * 0.8}" width="${P(w)}" height="${P(w * 0.8)}" rx="3" fill="var(--card,#fff)" stroke="var(--ink,#222)" stroke-width="2.2"/><text x="${P(x)}" y="${P(gy(row) - w * 0.32)}" font-size="13" font-weight="700" text-anchor="middle" fill="var(--ink,#222)">${label}</text>`;
  const floor = (row) => `<line x1="10" y1="${gy(row)}" x2="330" y2="${gy(row)}" stroke="var(--ink,#222)" stroke-width="3"/>`;
  const lab = (t, row) => `<text x="14" y="${gy(row) - 66}" font-size="14" font-weight="700" fill="var(--muted,#666)">${t}</text>`;
  const w1 = sz(m1), w2 = sz(m2);
  const pv = (x, row, w, ang, len, text, col, dash) => { const d = vec(ang, len / 2); return arrow(x - d[0], gy(row) - w * 0.8 - 14 - d[1], ang, len, col || COL.F, text, { w: 2.6, ly: -6, dash }); };   // above the block, so it never runs through the label
  let steps = [];
  if (kind === 'bounce') {
    const wall = (row) => `<rect x="296" y="${gy(row) - 72}" width="14" height="72" fill="var(--line,#ccc)" fill-opacity=".5" stroke="var(--ink,#222)" stroke-width="2.5"/>`;
    const ball = (x, row) => `<circle cx="${x}" cy="${gy(row) - 15}" r="15" fill="var(--card,#fff)" stroke="var(--ink,#222)" stroke-width="2.2"/>`;
    const sit = (a, b) => floor(0) + wall(0) + ball(a, 0) + lab('Just before', 0) + arrow(a + 18, gy(0) - 15, 0, 56, COL.F, 'v₁', { w: 2.6, ly: -8 })
      + floor(1) + wall(1) + ball(b, 1) + lab('Just after', 1) + arrow(b - 18, gy(1) - 15, 180, 44, COL.F, 'v₂', { w: 2.6, ly: -8 });
    steps.push({ title: 'The situation', why: 'A ball hits a wall (or table) and bounces back. The contact lasts a very short time Δt. Compare the moment just before with the moment just after.', svg: sit(180, 200) });
    steps.push({ title: 'Choose a positive direction', why: 'Momentum has a direction, so pick one positive direction first (toward the wall, say). Then v₁ is positive and v₂, which points back, is negative: the change is bigger than it looks.', svg: sit(180, 200) + arrow(40, 52, 0, 60, COL.ax, '+', { w: 1.8, fs: 15 }) });
    steps.push({ title: 'Impulse = change in momentum', why: 'The wall pushes on the ball for a short time. Its impulse equals the change of momentum, and the average force is that impulse spread over the contact time.', svg: sit(180, 200), eq: ['J = Δp = m v₂ − m v₁   (with signs: v₂ is negative)', 'F_avg = J / Δt'] });
    steps.push({ title: 'Which forces count', why: 'During a very short, hard contact the wall\'s force is far larger than the ball\'s weight, so the weight is usually ignored for the average force. If the problem says to include it, subtract mg.', svg: sit(180, 200), eq: ['J = Δp = m(v₂ − v₁)', 'F_avg = m(v₂ − v₁) / Δt'] });
    return { steps };
  }
  const x1 = 90, x2 = 230;
  const before = (v2) => floor(0) + lab('Before', 0) + block(x1, 0, w1, 'm₁') + block(x2, 0, w2, 'm₂') + pv(x1, 0, w1, 0, 52, 'v₁') + (v2 ? pv(x2, 0, w2, 0, 40, 'v₂') : `<text x="${x2}" y="${gy(0) + 16}" font-size="12" text-anchor="middle" fill="var(--muted,#666)">at rest</text>`);
  const after = (dash) => {
    let svg = floor(1) + lab('After', 1);
    if (kind === 'stick') svg += block(160, 1, Math.min(70, w1 + w2 * 0.6), 'm₁+m₂') + pv(160, 1, Math.min(70, w1 + w2 * 0.6), 0, 42, 'v′', COL.N, dash);
    else if (kind === 'glancing') svg = '';
    else svg += block(110, 1, w1, 'm₁') + block(250, 1, w2, 'm₂') + pv(110, 1, w1, kind === 'rebound' ? 180 : 0, 38, 'v₁′', COL.N, dash) + pv(250, 1, w2, 0, 52, 'v₂′', COL.N, dash);
    return svg;
  };
  if (kind === 'glancing') {
    const cx = 170, cy = 120, a = num(o, 'a1', 20), b2 = num(o, 'a2', 50);
    const g1 = arrow(40, cy, 0, 96, COL.F, 'v₁', { w: 2.8 }) + `<circle cx="${cx}" cy="${cy}" r="14" fill="var(--card,#fff)" stroke="var(--ink,#222)" stroke-width="2.2"/>`;
    const gAfter = arrow(cx, cy, a, 78, COL.N, 'v₁′', { w: 2.8 }) + arrow(cx, cy, -b2, 78, COL.N, 'v₂′', { w: 2.8 }) + `<path d="M${cx + 46},${cy} A46 46 0 0 0 ${P(cx + 46 * Math.cos(a * D))},${P(cy - 46 * Math.sin(a * D))}" fill="none" stroke="var(--muted,#888)"/><path d="M${cx + 46},${cy} A46 46 0 0 1 ${P(cx + 46 * Math.cos(b2 * D))},${P(cy + 46 * Math.sin(b2 * D))}" fill="none" stroke="var(--muted,#888)"/>`;
    const ax = arrow(20, 224, 0, 44, COL.ax, 'x', { w: 1.4, fs: 12 }) + arrow(20, 224, 90, 36, COL.ax, 'y', { w: 1.4, fs: 12 });
    steps.push({ title: 'The situation', why: 'Two objects collide off-centre. Before: m₁ comes in along +x and m₂ is at rest. After: they leave at two angles (shown from the collision point).', svg: g1 + gAfter + ax });
    steps.push({ title: 'Momentum is a vector', why: 'The system is isolated during the collision, so total momentum is conserved. Because it is a vector, each component is conserved separately: one equation for x and one for y.', svg: g1 + gAfter + ax });
    steps.push({ title: 'Components of the final velocities', why: 'Split each final velocity into x and y parts with the angles. A is above the x-axis, B below, so B has a negative y-part.', svg: g1 + gAfter + ax, eq: ['x:  m₁v₁ = m₁v₁′ cos θ₁ + m₂v₂′ cos θ₂', 'y:  0 = m₁v₁′ sin θ₁ − m₂v₂′ sin θ₂'] });
    steps.push({ title: 'Solve the pair', why: 'Two equations, two unknown speeds (when the angles are given). Eliminate one speed, then find the other. Equal masses let m cancel.', svg: g1 + gAfter + ax, eq: ['y gives v₁′ in terms of v₂′,', 'then put it in the x equation.'] });
    return { steps };
  }
  const rest = kind !== 'elastic' || true;
  steps.push({ title: 'The situation', why: `${kind === 'stick' ? 'The two objects collide and stick together, moving as one.' : kind === 'elastic' ? 'The two objects collide and bounce apart with no kinetic energy lost (elastic).' : 'The first object hits the second and rebounds the other way.'} Draw a before picture and an after picture.`, svg: before(false) + after(true) });
  steps.push({ title: 'Pick the system and an axis', why: 'Take both objects together as the system. During the hit, the forces between them are internal and huge; outside forces (gravity, the support) are vertical and balanced. So horizontal momentum is conserved. Choose +x to the right.', svg: before(false) + after(true) + arrow(20, 44, 0, 46, COL.ax, '+x', { w: 1.6, fs: 13 }) });
  steps.push({ title: 'Momentum before', why: 'Total momentum before is the sum of m v for each object, with its sign. An object at rest contributes zero.', svg: before(false) + after(true), eq: ['p_before = m₁v₁ + m₂(0)'] });
  steps.push({ title: 'Momentum after', why: kind === 'stick' ? 'They move together at one speed v′, so the mass is m₁ + m₂.' : kind === 'rebound' ? 'A rebound is a negative velocity for m₁: the sign matters.' : 'Each has its own speed afterwards (sign set by direction).', svg: before(false) + after(false), eq: [kind === 'stick' ? 'p_after = (m₁ + m₂) v′' : kind === 'rebound' ? 'p_after = m₁(−v₁′) + m₂v₂′   (v₁′ is the speed back)' : 'p_after = m₁v₁′ + m₂v₂′'] });
  const eqs = [kind === 'stick' ? 'm₁v₁ = (m₁ + m₂) v′' : kind === 'rebound' ? 'm₁v₁ = −m₁v₁′ + m₂v₂′' : 'm₁v₁ = m₁v₁′ + m₂v₂′'];
  if (kind === 'elastic') eqs.push('½m₁v₁² = ½m₁v₁′² + ½m₂v₂′²   (elastic: kinetic energy is also conserved)');
  if (kind === 'stick') eqs.push('Kinetic energy is NOT conserved: it is lost: K_lost = ½m₁v₁² − ½(m₁+m₂)v′²');
  if (kind === 'rebound') eqs.push('If the rebound speed is given, this is the only unknown: v₂′.');
  steps.push({ title: 'Momentum equation', why: 'Set momentum before equal to momentum after. Momentum is conserved in every collision; kinetic energy is conserved only in an elastic one.', svg: before(false) + after(false), eq: eqs });
  if (then === 'swing') steps.push({ title: 'Then it swings up', why: 'After the hit, a different law takes over: the pair swings up with their kinetic energy turning into height. Use energy for this second stage, with the speed v′ from the collision as the start.', svg: before(false) + after(false), eq: ['½(m₁ + m₂)v′² = (m₁ + m₂) g h'] });
  if (then === 'slide') steps.push({ title: 'Then it slides to a stop', why: 'After the hit the pair slides and friction removes the kinetic energy: use energy (or Newton\'s laws) for this second stage, starting from the speed v′ just after the collision.', svg: before(false) + after(false), eq: ['½(m₁ + m₂)v′² = μₖ (m₁ + m₂) g d'] });
  return { steps };
}

// ----- statics: beams, poles, ladders, planks (forces AND torques) -----
// statics type=beam wire=ANGLE [at=0.8] [load=FRAC]        horizontal beam on a wall hinge, cable up to the wall
// statics type=tilted angle=ALPHA [lamp=FRAC] [h=HEIGHT]   leaning pole on a ground hinge, horizontal rope to a wall
// statics type=ladder angle=THETA [person=FRAC] [mu=1]     ladder on a smooth wall
// statics type=plank [person=FRAC]                          plank on two end supports
function staticsSteps(o) {
  const t = one(o, 'type', 'beam');
  const INK = 'var(--ink,#222)', MUT = 'var(--muted,#777)', PIV = '#a67c00';
  const line = (x1, y1, x2, y2, w = 3, c = INK, ex = '') => `<line x1="${P(x1)}" y1="${P(y1)}" x2="${P(x2)}" y2="${P(y2)}" stroke="${c}" stroke-width="${w}" stroke-linecap="round" ${ex}/>`;
  const txt = (x, y, s, c = MUT, fs = 12) => `<text x="${P(x)}" y="${P(y)}" font-size="${fs}" font-weight="700" fill="${c}" text-anchor="middle">${esc(s)}</text>`;
  const dim = (x1, x2, y, label) => line(x1, y, x2, y, 1.5, MUT, 'stroke-dasharray="4 3"') + line(x1, y - 5, x1, y + 5, 1.5, MUT) + line(x2, y - 5, x2, y + 5, 1.5, MUT) + txt((x1 + x2) / 2, y - 5, label);
  const hatchV = (x, y1, y2, dir) => `<rect x="${dir < 0 ? x - 10 : x}" y="${y1}" width="10" height="${y2 - y1}" fill="var(--line,#ccc)" fill-opacity=".55" stroke="${INK}" stroke-width="2"/>`;
  const floorL = (x1, x2, y) => `<rect x="${x1}" y="${y}" width="${x2 - x1}" height="10" fill="var(--line,#ccc)" fill-opacity=".55" stroke="${INK}" stroke-width="2"/>`;
  const pivotMark = (x, y) => `<circle cx="${P(x)}" cy="${P(y)}" r="11" fill="none" stroke="${PIV}" stroke-width="3"/>` + txt(x, y + 27, 'pivot', PIV);
  const hinge = (x, y) => `<circle cx="${P(x)}" cy="${P(y)}" r="5" fill="var(--card,#fff)" stroke="${INK}" stroke-width="2.5"/>`;
  const person = (x, y) => `<circle cx="${P(x)}" cy="${P(y - 9)}" r="9" fill="var(--card,#fff)" stroke="${INK}" stroke-width="2.2"/>`;
  let sc;
  if (t === 'beam') {
    const th = num(o, 'wire', 30), at = num(o, 'at', 1), hasLoad = o.load != null, lf = num(o, 'load', 1);
    const x0 = 40, y0 = 135, Lpx = Math.max(100, Math.min(210, 115 / (at * Math.tan(th * D)))), ex = x0 + Lpx;
    const ax = x0 + at * Lpx, ay = y0 - at * Lpx * Math.tan(th * D), lx = x0 + lf * Lpx, mx = x0 + Lpx / 2;
    const base = hatchV(x0 - 5, 20, 225, -1) + line(x0, y0, ex, y0, 8) + hinge(x0, y0)
      + line(ax, y0, x0 - 5, ay, 2.5, COL.T) + txt(ax - 30, y0 - 8, 'θ', COL.T, 14)
      + (hasLoad ? `<rect x="${P(lx - 11)}" y="${y0 + 6}" width="22" height="22" fill="var(--card,#fff)" stroke="${INK}" stroke-width="2.2"/>` + txt(lx, y0 + 22, 'M', INK, 12) : '');
    const forces = arrow(mx, y0, 270, 38, COL.W, 'mg', { ly: 4 }) + (hasLoad ? arrow(lx, y0 + 28, 270, 26, COL.W, 'Mg', { lx: 16, ly: -10 }) : '')
      + arrow(ax, y0, 180 - th, 62, COL.T, 'T', { w: 3 }) + arrow(x0, y0 + 11, 0, 40, COL.F, 'Hₓ', { dash: 1, ly: 2 }) + arrow(x0, y0, 90, 40, COL.F, 'Hᵧ', { dash: 1, lx: 12 });
    const arms = dim(x0, mx, y0 + 76, 'L/2') + (hasLoad ? dim(x0, lx, y0 + 94, 'x') : '') + dim(x0, ax, y0 + 112, at === 1 ? 'L' : 'd');
    const dd = at === 1 ? 'L' : 'd';
    sc = { base, forces, arms, pv: [x0, y0],
      sit: `A uniform beam is hinged to a wall and held level by a cable that runs up to the wall at angle θ to the beam${hasLoad ? ', with a load M hanging on it' : ''}. Nothing moves.`,
      forcesWhy: `Draw every force on the beam: its own weight mg at the centre (uniform beam), ${hasLoad ? 'the load Mg where it hangs, ' : ''}the cable tension T along the cable, and the hinge force, whose size and direction you do not know. Draw it as two parts, Hₓ and Hᵧ (dashed).`,
      pivotWhy: 'Torques can be taken about any point. Pick the hinge: the unknown hinge force acts right there, so it has no lever arm and drops out of the torque equation, leaving T as the only unknown.',
      armsWhy: `Torque = (lever arm) × (the part of the force perpendicular to the beam). The weights act straight down, so their lever arms are the distances along the beam. The cable pulls at angle θ, so only T sin θ turns the beam, at distance ${dd}. Cable torque turns it one way (counterclockwise), weights turn it the other.`,
      tEq: [`Στ (about hinge, counterclockwise +):`, `  T ${dd} sin θ − mg(L/2)${hasLoad ? ' − Mg x' : ''} = 0`],
      fEq: ['ΣFₓ:  Hₓ − T cos θ = 0', `ΣFᵧ:  Hᵧ + T sin θ − mg${hasLoad ? ' − Mg' : ''} = 0`] };
  } else if (t === 'tilted') {
    const al = num(o, 'angle', 55), hasLamp = o.lamp != null, lf = num(o, 'lamp', 1), h = o.h != null;
    const x0 = 60, y0 = 205, Lpx = 150, tx = x0 + Lpx * Math.cos(al * D), ty = y0 - Lpx * Math.sin(al * D), wx = 305;
    const lx = x0 + lf * Lpx * Math.cos(al * D), ly = y0 - lf * Lpx * Math.sin(al * D), mx = x0 + Lpx / 2 * Math.cos(al * D), my = y0 - Lpx / 2 * Math.sin(al * D);
    const base = floorL(20, 120, y0 + 3) + hatchV(wx, 20, y0 + 13, 1) + line(x0, y0, tx, ty, 8) + hinge(x0, y0) + line(tx, ty, wx, ty, 2.5, COL.T)
      + (hasLamp ? line(lx, ly, lx, ly + 17, 1.8) + `<circle cx="${P(lx)}" cy="${P(ly + 26)}" r="9" fill="var(--card,#fff)" stroke="${INK}" stroke-width="2.2"/>` : '') + txt(x0 + 34, y0 - 8, 'α', INK, 13);
    const forces = arrow(mx, my, 270, 36, COL.W, 'mg', { ly: 4 }) + (hasLamp ? arrow(lx, ly + 35, 270, 30, COL.W, 'Mg', { ly: 4 }) : '')
      + arrow(tx, ty, 0, 52, COL.T, 'T', { w: 3, ly: -2 }) + arrow(x0, y0 - 8, 180, 40, COL.F, 'Hₓ', { dash: 1, ly: -6 }) + arrow(x0, y0, 90, 40, COL.F, 'Hᵧ', { dash: 1, lx: 12 });
    const arms = line(x0, y0, x0 + Lpx * Math.cos(al * D), y0, 1.5, MUT, 'stroke-dasharray="4 3"') + line(tx, y0, tx, ty, 1.5, MUT, 'stroke-dasharray="4 3"') + txt(tx + 14, (y0 + ty) / 2, h ? 'h' : 'L sin α', MUT, 12) + txt(x0 + 140, y0 + 30, 'weights: horizontal distances', MUT, 11);
    sc = { base, forces, arms, pv: [x0, y0],
      sit: `A uniform pole is hinged at its foot and leans at angle α to the ground. A horizontal rope from its upper part to a wall holds it${hasLamp ? ', and a lamp hangs from it' : ''}. Nothing moves.`,
      forcesWhy: `Forces on the pole: its weight mg at the centre${hasLamp ? ', the lamp\'s weight Mg where it hangs' : ''}, the rope tension T pulling horizontally toward the wall, and the hinge force (unknown size and direction), drawn as Hₓ and Hᵧ.`,
      pivotWhy: 'Take torques about the hinge. The hinge force acts at that point, so it has no lever arm and disappears from the torque equation.',
      armsWhy: `The weights pull straight down, so their lever arms are horizontal distances: (L/2) cos α for the pole's weight${hasLamp ? ' and x cos α for the lamp' : ''}. The rope is horizontal, so its lever arm is the vertical height at which it is tied${h ? ' (given as h)' : ': L sin α when it is at the top'}.`,
      tEq: ['Στ (about hinge):', `  T ${h ? 'h' : 'L sin α'} − mg(L/2) cos α${hasLamp ? ' − Mg x cos α' : ''} = 0`],
      fEq: ['ΣFₓ:  T − Hₓ = 0', `ΣFᵧ:  Hᵧ − mg${hasLamp ? ' − Mg' : ''} = 0`] };
  } else if (t === 'ladder') {
    const th = num(o, 'angle', 60), pf = num(o, 'person', 0.5), mu = !!o.mu;
    const wx = 268, fy = 205, Lpx = 185, fx = wx - Lpx * Math.cos(th * D), ty = fy - Lpx * Math.sin(th * D);
    const px = fx + pf * Lpx * Math.cos(th * D), py = fy - pf * Lpx * Math.sin(th * D), mx = (fx + wx) / 2, my = (fy + ty) / 2;
    const base = floorL(10, 330, fy) + hatchV(wx, 10, fy, 1) + line(fx, fy, wx, ty, 6) + person(px, py - 2) + txt(fx + 36, fy - 6, 'θ', INK, 13);
    const forces = arrow(mx, my, 270, 36, COL.W, 'mg', { ly: 4, lx: 14 }) + arrow(px, py - 20, 270, 32, COL.W, 'Mg', { ly: 4, lx: -14 }) + arrow(wx, ty, 180, 50, COL.N, 'N_w', { ly: -6 })
      + arrow(fx, fy, 90, 50, COL.N, 'N_f', { lx: -16, ly: 6 }) + arrow(fx, fy, 0, 44, COL.f, 'f', { ly: -6 });
    const arms = line(wx + 16, ty, wx + 16, fy, 1.5, MUT, 'stroke-dasharray="4 3"') + line(wx + 11, ty, wx + 21, ty, 1.5, MUT) + line(wx + 11, fy, wx + 21, fy, 1.5, MUT) + txt(wx + 40, (ty + fy) / 2 + 4, 'L sin θ', MUT, 12) + txt(fx + 110, fy + 28, 'weights: horizontal distances', MUT, 11);
    sc = { base, forces, arms, pv: [fx, fy],
      sit: `A uniform ladder leans on a frictionless wall at angle θ to the floor, with a person standing on it. The floor has friction, the wall does not. Nothing moves.`,
      forcesWhy: 'Forces on the ladder: its weight mg at the middle, the person\'s weight Mg where they stand, the wall pushes straight out (smooth wall, so only a horizontal normal force N_w), the floor pushes up (N_f), and friction f along the floor toward the wall. The floor force has two parts.',
      pivotWhy: 'Take torques about the foot of the ladder. Both floor forces (N_f and f) act right there, so they have no lever arm. Only N_w and the two weights are left.',
      armsWhy: 'The weights pull straight down: their lever arms are horizontal distances, (L/2) cos θ and x cos θ (x measured along the ladder from the foot). The wall force is horizontal at the top: its lever arm is the height, L sin θ. The wall pushes the ladder one way round, the weights the other.',
      tEq: ['Στ (about the foot):', '  N_w L sin θ − mg(L/2) cos θ − Mg x cos θ = 0'],
      fEq: ['ΣFₓ:  f − N_w = 0', 'ΣFᵧ:  N_f − mg − Mg = 0', mu ? 'No slipping:  f ≤ μₛ N_f' : 'f is only as big as it has to be (f = N_w), not μₛN_f'] };
  } else {
    const pf = num(o, 'person', 0.5);
    const x0 = 40, x1 = 300, y0 = 130, mx = (x0 + x1) / 2, px = x0 + pf * (x1 - x0);
    const tri = (x) => `<polygon points="${x},${y0 + 5} ${x - 14},${y0 + 38} ${x + 14},${y0 + 38}" fill="var(--line,#ccc)" fill-opacity=".6" stroke="${INK}" stroke-width="2"/>`;
    const base = line(x0, y0, x1, y0, 8) + tri(x0 + 8) + tri(x1 - 8) + person(px, y0 - 4);
    const forces = arrow(x0 + 8, y0 + 4, 90, 54, COL.N, 'N_L', { lx: -16, ly: 6 }) + arrow(x1 - 8, y0 + 4, 90, 54, COL.N, 'N_R', { lx: 16, ly: 6 }) + arrow(mx, y0 + 4, 270, 32, COL.W, 'mg', { ly: 4 }) + arrow(px, y0 - 20, 270, 32, COL.W, 'Mg', { ly: 4 });
    const arms = dim(x0 + 8, mx, y0 + 76, 'L/2') + dim(x0 + 8, px, y0 + 94, 'x') + dim(x0 + 8, x1 - 8, y0 + 112, 'L');
    sc = { base, forces, arms, pv: [x0 + 8, y0],
      sit: 'A uniform plank rests on two supports, one at each end, with a person standing on it. Nothing moves.',
      forcesWhy: 'Forces on the plank: its weight mg at the centre, the person\'s weight Mg where they stand, and an upward push from each support (N_L and N_R). Supports only push; they cannot pull.',
      pivotWhy: 'Take torques about the left support. N_L acts right there, so it has no lever arm and drops out, leaving N_R as the one unknown.',
      armsWhy: 'Every force here is vertical, so the lever arms are just the distances along the plank from the pivot: L/2 for the plank\'s weight, x for the person, L for the right support. N_R turns it counterclockwise, the two weights clockwise.',
      tEq: ['Στ (about the left support):', '  N_R L − mg(L/2) − Mg x = 0'],
      fEq: ['ΣFᵧ:  N_L + N_R − mg − Mg = 0'] };
  }
  const f = sc.base + sc.forces;
  const steps = [
    { title: 'The situation', why: sc.sit, svg: sc.base },
    { title: 'Draw every force', why: sc.forcesWhy, svg: f },
    { title: 'At rest means two things', why: 'Nothing moves and nothing turns. So the forces cancel (ΣF = 0, in x and in y) and the torques cancel (Στ = 0 about any point you choose).', svg: f, eq: ['ΣF = 0   (x and y separately)', 'Στ = 0   (about any one point)'] },
    { title: 'Choose the pivot', why: sc.pivotWhy, svg: f + pivotMark(...sc.pv) },
    { title: 'Torque of each force', why: sc.armsWhy, svg: f + pivotMark(...sc.pv) + sc.arms },
    { title: 'The torque equation', why: 'Counterclockwise torques are positive, clockwise negative. Add them up and set the sum to zero: this one equation has only one unknown force in it.', svg: f + pivotMark(...sc.pv), eq: sc.tEq },
    { title: 'Then the force equations', why: 'Use ΣF = 0 for whatever is left over (the hinge or floor forces, or friction). Solve the torque equation first, then these.', svg: f, eq: [...sc.tEq, ...sc.fEq] },
  ];
  return { steps };
}

// ----- rotation: kinematics, pulleys, angular momentum, rolling -----
// rotation type=spin [torque=1]  | type=pulley [pull=1] | type=lcons hit=moving|dropped | type=rolling shape=sphere|disc|hoop
function rotationSteps(o) {
  const t = one(o, 'type', 'spin');
  const INK = 'var(--ink,#222)', MUT = 'var(--muted,#777)';
  const txt = (x, y, s, c = MUT, fs = 12, a = 'middle') => `<text x="${P(x)}" y="${P(y)}" font-size="${fs}" font-weight="700" fill="${c}" text-anchor="${a}">${esc(s)}</text>`;
  const disc = (cx, cy, r) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="var(--card,#fff)" stroke="${INK}" stroke-width="2.5"/><circle cx="${cx}" cy="${cy}" r="3.5" fill="${INK}"/>`;
  const turn = (cx, cy, r, color, label) => {
    const a0 = -40 * D, a1 = 200 * D, p0 = [cx + r * Math.cos(a0), cy + r * Math.sin(a0)], p1 = [cx + r * Math.cos(a1), cy + r * Math.sin(a1)];
    const ang = Math.atan2(-Math.cos(a0), Math.sin(a0)), w = (d) => [p0[0] - 10 * Math.cos(ang + d), p0[1] - 10 * Math.sin(ang + d)];
    const w1 = w(0.45), w2 = w(-0.45);
    return `<path d="M${P(p1[0])},${P(p1[1])} A${r},${r} 0 1 0 ${P(p0[0])},${P(p0[1])}" fill="none" stroke="${color}" stroke-width="3"/><polygon points="${P(p0[0])},${P(p0[1])} ${P(w1[0])},${P(w1[1])} ${P(w2[0])},${P(w2[1])}" fill="${color}"/>` + txt(cx, cy - r - 4, label, color, 14);
  };
  let steps = [];
  if (t === 'spin') {
    const tq = !!o.torque;
    const sit = (a) => disc(82, 125, 46) + turn(82, 125, 60, COL.F, 'ω₀') + (a ? turn(258, 125, 60, COL.N, 'ω') + disc(258, 125, 46) + txt(170, 124, '→', INK, 22) + txt(170, 146, 'time t', MUT, 12) : '') + txt(82, 205, 'start', MUT, 12) + (a ? txt(258, 205, 'end', MUT, 12) : '');
    steps.push({ title: 'The situation', why: 'Something spins and speeds up or slows down at a steady rate. It starts at ω₀, ends at ω, and the change takes time t. Angular acceleration α is the steady change in ω per second.', svg: sit(true) });
    steps.push({ title: 'Convert the units first', why: 'The equations need radians and seconds. One revolution is 2π rad, and 1 rpm = 2π/60 rad/s. Counting revolutions at the end means dividing the angle by 2π.', svg: sit(true), eq: ['ω (rad/s) = rpm × 2π / 60', 'revolutions = θ / 2π'] });
    steps.push({ title: 'Pick a positive direction', why: 'Take the direction the wheel is already turning as positive. If it is slowing down, α is then negative (it points against the spin).', svg: sit(true) });
    steps.push({ title: 'Linear ↔ angular', why: 'Every straight-line equation has an angular twin: position x → angle θ, speed v → ω, acceleration a → α. Same shapes, same algebra.', svg: txt(170, 50, 'straight line', COL.F, 15) + txt(170, 76, 'v = v₀ + at', INK, 14) + txt(170, 100, 'x = v₀t + ½at²', INK, 14) + txt(170, 124, 'v² = v₀² + 2ax', INK, 14) + txt(170, 160, 'rotation', COL.N, 15) + txt(170, 186, 'ω = ω₀ + αt', INK, 14) + txt(170, 210, 'θ = ω₀t + ½αt²', INK, 14) + txt(170, 234, 'ω² = ω₀² + 2αθ', INK, 14) });
    steps.push({ title: 'The equations', why: 'Pick the one that has exactly the quantities you know and the one you want, and nothing else.', svg: sit(true), eq: ['ω = ω₀ + α t', 'θ = ω₀ t + ½ α t²', 'ω² = ω₀² + 2 α θ', 'θ = ½ (ω₀ + ω) t'] });
    if (tq) steps.push({ title: 'Then torque (if asked)', why: 'To find the torque, first find α from kinematics, then use the rotational second law: net torque = I α. A friction force at the rim gives τ = f R.', svg: sit(true), eq: ['Στ = I α', 'τ = f R   (force at the rim, perpendicular to the radius)'] });
    return { steps };
  }
  if (t === 'pulley') {
    const pull = !!o.pull;
    const cx = 170, cy = 70, R = 42;
    const ropeL = (x, y1, y2) => `<line x1="${x}" y1="${y1}" x2="${x}" y2="${y2}" stroke="${COL.T}" stroke-width="2.5"/>`;
    const blk = (x, y, s) => `<rect x="${x - 17}" y="${y}" width="34" height="30" rx="3" fill="var(--card,#fff)" stroke="${INK}" stroke-width="2.4"/>` + txt(x, y + 20, s, INK, 13);
    const base = disc(cx, cy, R) + ropeL(cx - R, cy, 170) + blk(cx - R, 170, 'm') + (pull ? arrow(cx + R, cy, 270, 80, COL.F, 'F', { w: 3.2, lx: 14 }) + ropeL(cx + R, cy, 120) : ropeL(cx + R, cy, 120) + `<line x1="${cx + R}" y1="${cy}" x2="${cx + R}" y2="${cy}"/>`) + txt(cx, cy - R - 8, pull ? 'pulley (mass M, inertia I)' : 'pulley (mass M, radius R)', MUT, 12);
    const noPull = disc(cx, cy, R) + ropeL(cx - R, cy, 170) + blk(cx - R, 170, 'm') + txt(cx, cy - R - 8, 'pulley (mass M, radius R)', MUT, 12) + `<line x1="${cx + R}" y1="${cy}" x2="${cx + R}" y2="${cy}"/>`;
    const sceneA = pull ? base : noPull;
    const massOnly = blk(170, 120, 'm') + arrow(170, 150, 270, 50, COL.W, 'mg', { ly: 4 }) + arrow(170, 120, 90, 56, COL.T, pull ? 'T₁' : 'T', { ly: 2 }) + arrow(236, 120, pull ? 90 : 270, 40, COL.F, 'a', { dash: 1, lx: 4 }) + txt(170, 242, 'the hanging mass alone', MUT, 12);
    const pulOnly = disc(170, 125, 50) + arrow(120, 125, 270, 60, COL.T, pull ? 'T₁' : 'T', { w: 3, lx: -10 }) + (pull ? arrow(220, 125, 270, 60, COL.T, 'F', { w: 3, lx: 12 }) : '') + turn(170, 125, 70, COL.N, 'α') + txt(170, 242, 'the pulley alone: torques make it spin', MUT, 12);
    steps.push({ title: 'The situation', why: pull ? 'A bucket hangs from a rope over a pulley with real mass. The other end is pulled down with a force F. The pulley is heavy, so it matters how hard it is to spin (I).' : 'A mass hangs from a rope wound over a pulley that has real mass. Because the pulley is heavy, the tension is NOT simply mg: the pulley also has to be spun up.', svg: sceneA });
    steps.push({ title: 'The hanging mass', why: pull ? 'Draw only the bucket: gravity mg down and the rope tension T₁ up. It accelerates up with a, so T₁ is bigger than mg.' : 'Draw only the mass: gravity mg down and the rope tension T up. It accelerates down with a, so mg is bigger than T.', svg: massOnly, eq: [pull ? 'T₁ − mg = m a   (up is positive)' : 'mg − T = m a   (down is positive)'] });
    steps.push({ title: 'The pulley', why: pull ? 'Only the rope forces turn the pulley, at the rim (radius R). The pull F spins it one way, the tension T₁ the other. Net torque = I α.' : 'The rope pulls the rim with T, at distance R from the axle. That torque spins the pulley: τ = T R = I α. (Solid disc: I = ½ M R².)', svg: pulOnly, eq: [pull ? '(F − T₁) R = I α' : 'T R = I α'] });
    steps.push({ title: 'Link them: the rope does not slip', why: 'The rope moves with the rim, so the mass\'s acceleration equals the rim\'s: a = α R. This ties the straight-line and spinning equations together.', svg: sceneA, eq: ['a = α R'] });
    steps.push({ title: 'The equations', why: 'Three equations, three unknowns (a, α, T). Substitute α = a / R, then eliminate T.', svg: sceneA, eq: pull ? ['T₁ − mg = m a', '(F − T₁) R = I α', 'a = α R', '⇒  a = (F − mg) / (m + I/R²)'] : ['mg − T = m a', 'T R = I α', 'a = α R', '⇒  a = mg / (m + I/R²)   (solid disc: a = mg / (m + M/2))'] });
    return { steps };
  }
  if (t === 'lcons') {
    const moving = one(o, 'hit', 'dropped') === 'moving';
    const mass = (x, y) => `<circle cx="${P(x)}" cy="${P(y)}" r="9" fill="var(--card,#fff)" stroke="${INK}" stroke-width="2.4"/>`;
    const before = disc(82, 130, 46) + turn(82, 130, 60, COL.F, 'ω₁') + (moving ? mass(150, 70) + arrow(141, 70, 180, 36, COL.W, 'v', { w: 3, ly: -9 }) : mass(140, 52) + arrow(140, 64, 270, 26, COL.W, '', { w: 3 })) + txt(82, 205, 'before', MUT, 12);
    const after = disc(258, 130, 46) + (moving ? mass(258, 70) : mass(284, 130)) + turn(258, 130, 60, COL.N, 'ω₂') + txt(258, 205, 'after', MUT, 12);
    const both = before + after + txt(170, 128, '→', INK, 22);
    steps.push({ title: 'The situation', why: moving ? 'Something already moving hits (or lands on) a turning object and sticks. Before: the object spins at ω₁ and the small mass comes in along a tangent. After: they turn together at ω₂.' : 'A small mass is dropped onto something that is already turning, and it sticks. Before: the object spins at ω₁. After: they turn together at ω₂.', svg: both });
    steps.push({ title: 'Is angular momentum conserved?', why: 'The collision is quick and no outside torque acts about the axis (the axle or hinge holds the object but has no lever arm about itself). So total angular momentum about the axis is the same before and after. Energy is NOT conserved: sticking loses some.', svg: both, eq: ['L_before = L_after   (about the axis)'] });
    steps.push({ title: 'Angular momentum before', why: moving ? 'The turning object has L = I ω₁. The moving mass has L = m v r, where r is its lever arm: the perpendicular distance from the axis to its line of motion. Check the direction: if it runs along the turning, add; if against, subtract.' : 'Only the spinning object has any: L = I ω₁. A mass dropped straight down has no angular momentum about the axis.', svg: both, eq: [moving ? 'L_before = I ω₁ + m v r' : 'L_before = I ω₁'] });
    steps.push({ title: 'Angular momentum after', why: 'Now the mass moves in a circle of radius r, so it adds to the moment of inertia: I_total = I + m r². Both turn at ω₂.', svg: both, eq: ['L_after = (I + m r²) ω₂'] });
    steps.push({ title: 'The equation', why: 'Set them equal and solve for ω₂. For a uniform disc I = ½MR²; for a door about its hinge edge I = ⅓MW².', svg: both, eq: [moving ? 'I ω₁ + m v r = (I + m r²) ω₂' : 'I ω₁ = (I + m r²) ω₂', 'disc:  I = ½ M R²      door:  I = ⅓ M W²'] });
    return { steps };
  }
  // rolling
  const shape = one(o, 'shape', 'sphere'), k = { sphere: '2/5', disc: '1/2', hoop: '1' }[shape] || '2/5', kv = { sphere: 0.4, disc: 0.5, hoop: 1 }[shape] || 0.4;
  const ramp = `<polygon points="30,215 310,215 310,95" fill="var(--line,#ccc)" fill-opacity=".45" stroke="${INK}" stroke-width="2.5"/>`;
  const ball = (x, y) => `<circle cx="${x}" cy="${y}" r="22" fill="var(--card,#fff)" stroke="${INK}" stroke-width="2.5"/><line x1="${x}" y1="${y}" x2="${x + 22}" y2="${y}" stroke="${INK}" stroke-width="1.5"/>`;
  const sc2 = ramp + ball(118, 153) + arrow(118, 153, 23, 60, COL.F, 'v', { w: 3 }) + turn(118, 153, 36, COL.N, 'ω');
  steps.push({ title: 'The situation', why: `A ${shape === 'hoop' ? 'hoop' : shape === 'disc' ? 'disc' : 'solid sphere'} rolls without slipping on a ramp. It is moving and spinning at the same time, so it has two kinds of kinetic energy.`, svg: sc2 });
  steps.push({ title: 'Rolling without slipping', why: 'The point touching the ramp is instantly at rest, so the centre\'s speed is tied to the spin: v = ω R. This lets you swap v and ω freely.', svg: sc2, eq: ['v = ω R'] });
  steps.push({ title: 'Two kinds of kinetic energy', why: 'Moving energy of the centre plus spinning energy about the centre. Using ω = v/R, the spin part becomes a fraction of the moving part.', svg: sc2, eq: ['K = ½ m v² + ½ I ω²', `K = ½ m v² (1 + I/mR²) = ½ m v² (1 + ${k})   for this shape`] });
  steps.push({ title: 'Energy conservation', why: 'No slipping means no energy is lost to friction. The kinetic energy at the bottom (or the part you lose going up) is exchanged for height: m g h, with h = d sin θ for a distance d along the ramp.', svg: sc2, eq: [`½ m v² (1 + ${k}) = m g h`, 'h = d sin θ', 'Race order: the smaller I/mR², the faster: sphere (2/5), disc (1/2), hoop (1).'] });
  return { steps, k: kv };
}

// ----- the entry: a spec string -> {steps, numbers?} -----
export function buildSetup(spec) {
  const o = typeof spec === 'string' ? parseSpec(spec) : spec;
  if (o.kind === 'projectile') return projectileSteps(o);
  if (o.kind === 'pulley') return pulleySteps(o);
  if (o.kind === 'energy') return energySteps(o);
  if (o.kind === 'collision') return collisionSteps(o);
  if (o.kind === 'statics') return staticsSteps(o);
  if (o.kind === 'rotation') return rotationSteps(o);
  const more = buildMotion(o) || buildThermo(o) || buildFe(o) || buildChe(o) || buildEm(o) || buildBio(o);   // motion, graphs, fluids, heat, gases (setup-motion.js, setup-thermo.js); FE chapter pictures (setup-fe.js); chemical engineering subjects (setup-che.js); Physics 2 and Biology (setup-em.js, setup-bio.js)
  if (more) return more;
  const applied = (o.F || []).map((s, i) => { const [a, sym] = s.split(':'); const al = parseFloat(a); return { angle: al, alpha: al, sym: sym || (o.F.length > 1 ? `F${'₁₂₃₄'[i]}` : 'F') }; });
  let sc;
  if (o.kind === 'flat') sc = blockScene({ theta: 0, motion: one(o, 'motion', 'right') === 'rest' ? 'rest' : 'up', a: one(o, 'a', 'with'), mu: o.mu ? num(o, 'mu') : undefined, applied, tend: one(o, 'tend'), tension: o.T ? true : false });
  else if (o.kind === 'incline') {
    const th = num(o, 'angle', 30), mirror = one(o, 'mirror') === '1';
    const push = one(o, 'push');
    const ap = push === 'horizontal' ? [{ angle: 0, alpha: th, sym: 'F', raw: true }] : push === 'along' ? [{ angle: 0, alpha: 0, sym: 'F' }] : [];
    sc = blockScene({ theta: th, mirror, motion: one(o, 'motion', 'rest'), a: one(o, 'a', 'with'), mu: o.mu ? num(o, 'mu') : undefined, tend: one(o, 'tend'), applied: ap, tension: one(o, 'T') ? true : false, tdown: one(o, 'T') === 'down' });
    if (push === 'horizontal') {   // a horizontal push: its direction is fixed on the page, not relative to the slope
      const f = sc.forces.find((x) => x.sym === 'F'); if (f) f.angle = mirror ? 180 : 0;
    }
  } else if (o.kind === 'hang') sc = blockScene({ theta: 90, surface: false, motion: one(o, 'motion', 'up'), a: one(o, 'a', 'with'), tension: true });
  else if (o.kind === 'elevator') sc = blockScene({ theta: 90, floor: true, motion: one(o, 'motion', 'up'), a: one(o, 'a', 'with'), m: 'm' });
  else throw new Error(`Unknown set-up “${o.kind}”.`);
  return { steps: blockSteps(sc), scenes: [sc] };
}

// ---------- the DOM part ----------
export function render(body, spec) {
  const out = buildSetup(spec);
  const n = out.steps.length;
  let i = 0;
  // the Back/Next row comes first so it never moves while the words below change length
  body.innerHTML = '<div class="su"><div class="su-nav"><button type="button" class="lv-btn su-prev">‹ Back</button><span class="su-count"></span><button type="button" class="lv-btn su-next">Next ›</button></div>'
    + '<div class="su-fig"></div><p class="su-title"></p><p class="su-why"></p><pre class="su-eq"></pre>'
    + `<p class="lv-note">${esc(out.note || 'Arrow lengths are not to scale. This shows the set-up only: the numbers are for you to find.')}</p>`
    + (out.numbers ? `<details class="su-nums"><summary>Show the numbers (after you have tried)</summary><ul>${out.numbers.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></details>` : '') + '</div>';
  const q = (c) => body.querySelector(c);
  const show = () => {
    const s = out.steps[i];
    q('.su-fig').innerHTML = `<svg viewBox="0 0 340 250" role="img" aria-label="${esc(s.title)}: ${esc(s.why)}">${s.svg}</svg>`;
    q('.su-title').innerHTML = `<b>${esc(s.title)}</b>`;
    q('.su-why').textContent = s.why;
    const eq = q('.su-eq'); eq.textContent = s.eq ? s.eq.join('\n') : 'The equations for this set-up come on the last step.'; eq.classList.toggle('su-idle', !s.eq);
    q('.su-count').textContent = `Step ${i + 1} of ${n}`;
    q('.su-prev').disabled = i === 0; q('.su-next').disabled = i === n - 1;
  };
  q('.su-prev').onclick = () => { if (i > 0) { i--; show(); } };
  q('.su-next').onclick = () => { if (i < n - 1) { i++; show(); } };
  // keep the explanation the same height from step to step: reserve the tallest step's words
  let tall = 0, tallEq = 0;
  for (let k = 0; k < n; k++) { i = k; show(); tall = Math.max(tall, q('.su-title').offsetHeight + q('.su-why').offsetHeight); if (out.steps[k].eq) tallEq = Math.max(tallEq, q('.su-eq').offsetHeight); }
  i = 0; show();
  q('.su-why').style.minHeight = Math.max(0, tall - q('.su-title').offsetHeight) + 'px';
  if (tallEq) q('.su-eq').style.minHeight = tallEq + 'px';
}

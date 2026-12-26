// Set-up scenes for motion along a line, graphs, components, unit conversion, projectile comparisons,
// springs, pendulums and waves. Each scene returns { steps: [{ title, why, svg, eq? }], numbers? }.
// The unknown a problem asks for is solved here only for the "Show the numbers" fold; the steps show the set-up.
import { D, esc, INK, MUT, LINE, CARD, COL, P, num3, line, dash, text, rect, circ, dot, arr, arrA, floor, scaler, pairs, lab, one, numOf } from './setup-draw.js';

const f3 = (x) => num3(x);
const GOLD = '#f5c76b', GREEN = '#1b7a3a', RED = '#b3261e';

// ===================== kin: constant acceleration along a line =====================
// kin axis=x|y v0=5.6 v=? a=-7.06 dx=2 t=? [vsign=-1] [g=1]   (? is what the problem asks for; leave out what it does not give)
const VARS = [['v0', 'v₀', 'm/s'], ['v', 'v', 'm/s'], ['a', 'a', 'm/s²'], ['dx', 'Δx', 'm'], ['t', 't', 's']];
const EQS = [
  { vars: ['v', 'v0', 'a', 't'], text: 'v = v₀ + a t' },
  { vars: ['dx', 'v0', 't', 'a'], text: 'Δx = v₀ t + ½ a t²' },
  { vars: ['v', 'v0', 'a', 'dx'], text: 'v² = v₀² + 2 a Δx' },
  { vars: ['dx', 'v0', 'v', 't'], text: 'Δx = ½ (v₀ + v) t' },
  { vars: ['dx', 'v', 't', 'a'], text: 'Δx = v t − ½ a t²' },
];
const SOLVED = [
  { v: 'v = v₀ + a t', v0: 'v₀ = v − a t', a: 'a = (v − v₀) / t', t: 't = (v − v₀) / a' },
  { dx: 'Δx = v₀ t + ½ a t²', v0: 'v₀ = (Δx − ½ a t²) / t', a: 'a = 2(Δx − v₀ t) / t²', t: 'solve ½ a t² + v₀ t − Δx = 0 for t (a quadratic; keep the positive root)' },
  { v: 'v = ± √(v₀² + 2 a Δx)   (pick the sign of the direction it moves)', v0: 'v₀ = ± √(v² − 2 a Δx)', a: 'a = (v² − v₀²) / (2 Δx)', dx: 'Δx = (v² − v₀²) / (2 a)' },
  { dx: 'Δx = ½ (v₀ + v) t', v0: 'v₀ = 2Δx/t − v', v: 'v = 2Δx/t − v₀', t: 't = 2Δx / (v₀ + v)' },
  { dx: 'Δx = v t − ½ a t²', v: 'v = (Δx + ½ a t²) / t', a: 'a = 2(v t − Δx) / t²', t: 'solve ½ a t² − v t + Δx = 0 for t (keep the positive root)' },
];
const quad = (A, B, C) => { if (Math.abs(A) < 1e-12) return -C / B; const d = B * B - 4 * A * C; if (d < 0) return NaN; const r = [(-B + Math.sqrt(d)) / (2 * A), (-B - Math.sqrt(d)) / (2 * A)].filter((x) => x > 0); return r.length ? Math.max(...r) : NaN; };
export function solveKin(e, k, u, sg = 1) {
  const { v, v0, a, dx, t } = k;
  switch (e) {
    case 0: return u === 'v' ? v0 + a * t : u === 'v0' ? v - a * t : u === 'a' ? (v - v0) / t : (v - v0) / a;
    case 1: return u === 'dx' ? v0 * t + 0.5 * a * t * t : u === 'v0' ? (dx - 0.5 * a * t * t) / t : u === 'a' ? 2 * (dx - v0 * t) / (t * t) : quad(0.5 * a, v0, -dx);
    case 2: return u === 'v' ? sg * Math.sqrt(v0 * v0 + 2 * a * dx) : u === 'v0' ? sg * Math.sqrt(v * v - 2 * a * dx) : u === 'a' ? (v * v - v0 * v0) / (2 * dx) : (v * v - v0 * v0) / (2 * a);
    case 3: return u === 'dx' ? 0.5 * (v0 + v) * t : u === 'v0' ? 2 * dx / t - v : u === 'v' ? 2 * dx / t - v0 : 2 * dx / (v0 + v);
    default: return u === 'dx' ? v * t - 0.5 * a * t * t : u === 'v' ? (dx + 0.5 * a * t * t) / t : u === 'a' ? 2 * (v * t - dx) / (t * t) : quad(0.5 * a, -v, dx);
  }
}
export function pickEq(known, u) {
  const have = new Set([...Object.keys(known), u]);
  const i = EQS.findIndex((e) => e.vars.includes(u) && e.vars.every((x) => have.has(x)));
  return i;
}
function kinSteps(o) {
  const vertical = one(o, 'axis', 'x') === 'y';
  const known = {}; let unk = null;
  for (const [k] of VARS) { if (!o[k]) continue; if (o[k][0] === '?') unk = k; else known[k] = parseFloat(o[k][0]); }
  if (!unk) throw new Error('A kin set-up needs one unknown (?).');
  const ei = pickEq(known, unk);
  const sg = parseFloat(one(o, 'vsign', '1'));
  const result = ei >= 0 ? solveKin(ei, known, unk, sg) : NaN;
  const missing = ei >= 0 ? VARS.map((x) => x[0]).find((k) => !EQS[ei].vars.includes(k)) : null;
  const name = (k) => VARS.find((x) => x[0] === k)[1];
  const AX = vertical ? 'up' : 'right', neg = vertical ? 'down' : 'left';
  // --- picture: a line of motion with a start and an end
  const goesUp = vertical ? !(known.dx != null && known.dx < 0) : true;
  const peak = vertical && known.v0 > 0 && ((known.dx != null && known.dx <= 0) || (known.v != null && known.v < 0) || (unk === 'v' && sg < 0));
  const pic = (extra = '') => {
    if (vertical) {
      const x = 170, sy = goesUp ? 190 : 70, ey = goesUp ? 70 : 190, topY = Math.min(sy, ey, peak ? 55 : 999);
      let s = line(x, 30, x, 225, 2, LINE) + floor(110, 230, 225);
      if (peak) s += dash(x + 22, sy, x + 22, 52, MUT) + arr(x + 22, sy, x + 22, 52, COL.F, null, { w: 2 }) + arr(x + 22, 52, x + 22, ey, COL.N, null, { w: 2 });
      else s += arr(x + 22, sy, x + 22, ey, COL.F, null, { w: 2.2 });
      s += circ(x, sy, 9, CARD) + circ(x, ey, 9, 'none', MUT, 1.8) + text(x - 20, sy + 4, 'start', INK, 12, 'end') + text(x - 20, ey + 4, 'end', MUT, 12, 'end');
      if (peak) s += text(x + 36, 56, 'top', MUT, 12, 'start');
      return s + extra;
    }
    const y = 150;
    return line(30, y, 310, y, 2, LINE) + floor(20, 320, y + 18) + rect(64, y - 28, 34, 28, CARD, INK, 2.2, 4) + rect(214, y - 28, 34, 28, 'none', MUT, 1.8, 4, 'stroke-dasharray="4 3"')
      + arr(100, y - 14, 212, y - 14, COL.F, null, { w: 2.2 }) + text(81, y - 36, 'start', INK, 12) + text(231, y - 36, 'end', MUT, 12) + extra;
  };
  const axisArrow = () => vertical ? arr(290, 190, 290, 90, INK, '+', { w: 2, fs: 18 }) + text(290, 212, 'up is +', MUT, 12) : arr(220, 215, 300, 215, INK, '+', { w: 2, fs: 18, lx: 4 }) + text(190, 219, 'right is +', MUT, 12);
  const table = (hl) => {
    let s = '';
    VARS.forEach(([k, sym, un], i) => {
      const y = 36 + i * 38, isU = k === unk, isM = hl && k === missing, val = isU ? '?' : known[k] != null ? `${f3(known[k])} ${un}` : 'not given';
      s += rect(70, y, 200, 32, isU ? GOLD : isM ? 'none' : CARD, isU ? INK : isM ? MUT : LINE, isU ? 2.4 : 1.6, 6, isM ? 'stroke-dasharray="4 3"' : '');
      s += text(100, y + 22, sym, INK, 17) + text(172, y + 22, isM ? 'not needed' : val, isU || known[k] != null ? INK : MUT, 14, 'start');
    });
    return s;
  };
  const steps = [];
  steps.push({ title: 'Draw the motion', why: vertical ? `Sketch a vertical line and mark where it starts and where it ends${peak ? ' (it goes up to a top first, then comes down)' : ''}. Everything the problem says happens between those two marks.` : 'Sketch a line of motion and mark where it starts and where it ends. Everything the problem says happens between those two marks.', svg: pic() });
  steps.push({ title: 'Pick a positive direction', why: `Choose ${AX} as positive. A velocity, acceleration or displacement that points ${neg} then gets a minus sign${vertical && o.g ? ' (so gravity is a = −g)' : ''}.`, svg: pic(axisArrow()) });
  steps.push({ title: 'List what you know', why: `Write the five motion quantities. Fill in what the problem gives${o.v0 || known.v0 === 0 ? ' (a start from rest or a stop at the top means a speed of 0)' : ''}, and mark the one you want with a ?.`, svg: table(false) });
  if (ei >= 0) {
    steps.push({ title: 'Choose the equation', why: `Pick the equation that has ${name(unk)} and the quantities you know, and leaves out ${missing ? name(missing) : 'nothing you need'}${missing ? ', which you neither know nor want' : ''}.`, svg: table(true) });
    steps.push({ title: 'The equation', why: `The equation with no ${missing ? name(missing) : 'extra unknown'} in it. Solve it for ${name(unk)}.`, svg: table(true), eq: [EQS[ei].text, `solve for ${name(unk)}:  ${SOLVED[ei][unk]}`] });
  } else steps.push({ title: 'Two steps', why: 'No single equation has exactly these quantities, so find a missing one first, then use it.', svg: table(false), eq: EQS.map((e) => e.text) });
  const unit = VARS.find((x) => x[0] === unk)[2];
  return { steps, numbers: [`${name(unk)} = ${f3(result)} ${unit}`], result, eq: ei };
}

// ===================== vt: a velocity–time graph =====================
// vt pts=0,5;2,0       (t,v corners of the line)
export function vtMath(pts) {
  const segs = [];
  for (let i = 1; i < pts.length; i++) {
    const [t1, v1] = pts[i - 1], [t2, v2] = pts[i], dt = t2 - t1;
    const area = 0.5 * (v1 + v2) * dt;
    let dist;
    if (v1 * v2 >= 0) dist = Math.abs(area);
    else { const tc = Math.abs(v1) / (Math.abs(v1) + Math.abs(v2)) * dt; dist = 0.5 * Math.abs(v1) * tc + 0.5 * Math.abs(v2) * (dt - tc); }
    segs.push({ t1, v1, t2, v2, a: (v2 - v1) / dt, area, dist });
  }
  return { segs, disp: segs.reduce((s, x) => s + x.area, 0), dist: segs.reduce((s, x) => s + x.dist, 0) };
}
function vtSteps(o) {
  const pts = pairs(one(o, 'pts')), m = vtMath(pts);
  const tmax = pts[pts.length - 1][0], vs = pts.map((p) => p[1]), vmax = Math.max(0, ...vs), vmin = Math.min(0, ...vs);
  const pad = (vmax - vmin) * 0.18 || 1, X = scaler(0, tmax, 56, 312), Y = scaler(vmax + pad, vmin - pad, 26, 214), y0 = Y(0);
  const axes = line(56, 20, 56, 222, 2) + line(56, y0, 322, y0, 2) + text(322, y0 + 32, 't (s)', MUT, 12, 'end') + text(60, 18, 'v (m/s)', MUT, 12, 'start') + text(48, y0 + 4, '0', MUT, 11, 'end');
  const tickT = pts.map((p) => line(X(p[0]), y0 - 4, X(p[0]), y0 + 4, 1.6) + text(X(p[0]), vmin < 0 ? y0 - 8 : y0 + 17, f3(p[0]), MUT, 11)).join('');
  const poly = `<polyline points="${pts.map((p) => `${P(X(p[0]))},${P(Y(p[1]))}`).join(' ')}" fill="none" stroke="${COL.N}" stroke-width="3.2" stroke-linejoin="round"/>`;
  const dots = pts.map((p) => dot(X(p[0]), Y(p[1]), INK, 3.6) + text(X(p[0]) + (p[0] === 0 ? 14 : 0), Y(p[1]) + (p[1] >= 0 ? -9 : 17), f3(p[1]), INK, 11)).join('');
  const slopes = m.segs.map((s, i) => { const xa = X(s.t1), xb = X(s.t2), ya = Y(s.v1), yb = Y(s.v2); if (Math.abs(s.a) < 1e-9) return text((xa + xb) / 2, ya - 14, 'a = 0', COL.f, 12);
    return dash(xa, ya, xb, ya, COL.f, 1.8) + dash(xb, ya, xb, yb, COL.f, 1.8) + text((xa + xb) / 2, Math.min(ya, yb) - 10 - (s.a < 0 && s.v2 >= 0 ? 0 : 0), `a = Δv/Δt`, COL.f, 11); }).join('');
  const shade = m.segs.map((s) => { const poly2 = (ta, va, tb, vb) => `<polygon points="${P(X(ta))},${P(y0)} ${P(X(ta))},${P(Y(va))} ${P(X(tb))},${P(Y(vb))} ${P(X(tb))},${P(y0)}" fill="${(va + vb) >= 0 ? GREEN : RED}" fill-opacity=".28" stroke="none"/>`;
    if (s.v1 * s.v2 >= 0) return poly2(s.t1, s.v1, s.t2, s.v2); const tc = s.t1 + Math.abs(s.v1) / (Math.abs(s.v1) + Math.abs(s.v2)) * (s.t2 - s.t1); return poly2(s.t1, s.v1, tc, 0) + poly2(tc, 0, s.t2, s.v2); }).join('');
  const steps = [];
  steps.push({ title: 'Set up the axes', why: 'Time goes along the bottom and velocity up the side. Above the time axis the velocity is positive; below it, negative.', svg: axes });
  steps.push({ title: 'Draw the line', why: 'Each corner is a (time, velocity) point from the problem. A straight stretch means the acceleration is constant there.', svg: axes + tickT + poly + dots });
  steps.push({ title: 'Slope is acceleration', why: 'The slope of the line (rise Δv over run Δt) is the acceleration. Rising is positive, falling is negative, flat is zero. Falling can still mean moving forward: it just means the speed is shrinking.', svg: axes + tickT + poly + dots + slopes });
  steps.push({ title: 'Area is displacement', why: 'The area between the line and the time axis is the displacement. Area above the axis counts as positive and area below as negative. For total distance travelled, add the sizes of both.', svg: axes + tickT + shade + poly + dots });
  const eq = [];
  m.segs.forEach((s, i) => { eq.push(`${m.segs.length > 1 ? `piece ${i + 1}:  ` : ''}a = Δv/Δt = (${f3(s.v2)} − ${f3(s.v1)}) / (${f3(s.t2)} − ${f3(s.t1)})`); });
  eq.push('Δx = area = Σ ½ (v₁ + v₂) Δt   (one trapezoid per straight piece)');
  const numbers = m.segs.map((s, i) => `${m.segs.length > 1 ? `piece ${i + 1}: ` : ''}a = ${f3(s.a)} m/s², area = ${f3(s.area)} m`).concat([`displacement = ${f3(m.disp)} m`, `distance travelled = ${f3(m.dist)} m`]);
  steps.push({ title: 'The two readings', why: 'Read acceleration from the slope of each straight piece and displacement from the area under it.', svg: axes + tickT + shade + poly + dots + slopes, eq });
  return { steps, numbers, m };
}

// ===================== comp: a vector and its x and y parts =====================
// comp mag=36.1 angle=22.7 [below=1] name=v₀ unit=m/s
function compSteps(o) {
  const mag = numOf(o, 'mag', 1), th = numOf(o, 'angle', 30), below = !!o.below, nm = one(o, 'name', 'v₀'), unit = one(o, 'unit', 'm/s');
  const sg = below ? -1 : 1, O = [70, below ? 80 : 170], L = 190;
  const ang = sg * th, tip = [O[0] + L * Math.cos(th * D), O[1] - sg * L * Math.sin(th * D) * 1];
  const xr = (c = INK) => arr(O[0] - 10, O[1], O[0] + 225, O[1], c, 'x', { w: 1.6, fs: 13, lx: 4 });
  const yr = (c = INK) => arr(O[0], O[1] + 70, O[0], O[1] - 100, c, 'y', { w: 1.6, fs: 13 });
  const arc = `<path d="M ${P(O[0] + 46)} ${O[1]} A 46 46 0 0 ${below ? 1 : 0} ${P(O[0] + 46 * Math.cos(th * D))} ${P(O[1] - sg * 46 * Math.sin(th * D))}" fill="none" stroke="${INK}" stroke-width="1.8"/>` + text(O[0] + 66, O[1] - sg * 16, 'θ', INK, 15);
  const vec = arr(O[0], O[1], tip[0], tip[1], COL.F, nm, { w: 3.2, fs: 15, lx: 10, ly: below ? 6 : -4 });
  const base = dash(O[0], O[1], O[0] + 215, O[1], MUT);
  const px = [tip[0], O[1]];
  const legs = (adj, opp) => arr(O[0], O[1], px[0], px[1], adj, nm + 'ₓ', { dash: true, w: 2.6, ly: below ? -16 : 14, lx: 0 }) + arr(px[0], px[1], tip[0], tip[1], opp, nm + 'ᵧ', { dash: true, w: 2.6, lx: 20, ly: -4 }) + dash(O[0], O[1], tip[0], tip[1], 'none');
  const steps = [];
  steps.push({ title: 'Draw the vector', why: `Draw ${nm} from a point, ${th}° ${below ? 'below' : 'above'} the horizontal. The angle is measured from the horizontal line, not from the vertical.`, svg: base + vec + arc });
  steps.push({ title: 'Pick axes', why: 'x is horizontal and y is vertical, with up as positive. Components are measured along these two directions.', svg: xr() + yr() + vec + arc });
  steps.push({ title: 'Drop to the axes', why: 'The vector is replaced by two parts: one along x, one along y. Together they form a right triangle with the vector as its long side.', svg: xr() + yr() + vec + legs(COL.N, COL.W) + arc });
  steps.push({ title: 'Which part is cos, which is sin', why: `The angle sits between ${nm} and the horizontal. The x part is next to the angle (adjacent), so it uses cos. The y part is across from the angle (opposite), so it uses sin.`, svg: xr() + yr() + vec + legs(COL.N, COL.W) + arc + text(O[0] + L * Math.cos(th * D) / 2, O[1] + (below ? -12 : 18), 'adjacent → cos', COL.N, 12) + text(tip[0] + 6, (O[1] + tip[1]) / 2 + (below ? -4 : 4), 'opposite → sin', COL.W, 12, 'start') });
  const x = mag * Math.cos(th * D), y = sg * mag * Math.sin(th * D);
  steps.push({ title: 'Signs and equations', why: `${below ? 'It points downward, so the y part is negative (up is positive).' : 'It points up and to the right, so both parts are positive.'} Always check the sign against the picture.`, svg: xr() + yr() + vec + legs(COL.N, COL.W) + arc,
    eq: [`${nm}ₓ = ${nm} cos θ`, `${nm}ᵧ = ${below ? '−' : ''}${nm} sin θ`, `check: (${nm}ₓ)² + (${nm}ᵧ)² = ${nm}²`] });
  return { steps, numbers: [`${nm}ₓ = ${f3(x)} ${unit}`, `${nm}ᵧ = ${f3(y)} ${unit}`], x, y };
}

// ===================== units: convert first, then use the formula =====================
// units case=spring x=18 k=44 | case=flow q=0.15 d=4.5 | case=temp c=22
function unitsSteps(o) {
  const cs = one(o, 'case');
  const chain = (from, factor, to, y = 60) => rect(14, y, 96, 40, CARD, INK, 2, 8) + text(62, y + 25, from, INK, 15) + arr(112, y + 20, 160, y + 20, MUT, null, { w: 2 }) + text(136, y + 12, factor, MUT, 10) + rect(166, y, 160, 40, GOLD, INK, 2, 8) + text(246, y + 25, to, INK, 15);
  if (cs === 'spring') {
    const xcm = numOf(o, 'x', 10), k = numOf(o, 'k', 1), xm = xcm / 100;
    const spr = (sx, len) => { let d = `M 40 130`; const n = 9, w = len / n; for (let i = 0; i < n; i++) d += ` l ${P(w / 4)} -14 l ${P(w / 2)} 28 l ${P(w / 4)} -14`; return `<path d="${d}" fill="none" stroke="${INK}" stroke-width="2.4"/>`; };
    const pic = rect(26, 90, 14, 80, LINE, INK, 2) + spr(40, 130) + rect(170, 108, 40, 44, CARD, INK, 2.4, 4) + line(30, 170, 300, 170, 2) + dash(260, 110, 260, 172, MUT) + dash(210, 130, 260, 130, MUT) + dash(170, 180, 170, 200, MUT) + dash(260, 180, 260, 200, MUT);
    const withx = pic + arr(260, 196, 170, 196, COL.F, null, { w: 2 }) + text(215, 190, 'x', COL.F, 14) + text(263, 120, 'relaxed length', MUT, 11, 'start');
    const steps = [{ title: 'The compressed spring', why: `The spring is squeezed by x = ${f3(xcm)} cm from its relaxed length. The stored energy depends on how far it is squeezed.`, svg: withx },
      { title: 'Convert to metres first', why: 'k is in N per metre, so x must be in metres. Centimetres give an answer that is 10 000 times too large.', svg: chain(`${f3(xcm)} cm`, '÷ 100', `${f3(xm)} m`) + text(170, 130, 'k = ' + f3(k) + ' N/m  needs  x in m', INK, 14) },
      { title: 'Spring energy', why: 'Stored energy grows with the square of how far you squeeze: double x and you get four times the energy.', svg: withx, eq: ['U = ½ k x²'] }];
    return { steps, numbers: [`x = ${f3(xm)} m`, `U = ${f3(0.5 * k * xm * xm)} J`] };
  }
  if (cs === 'flow') {
    const q = numOf(o, 'q', 1), dcm = numOf(o, 'd', 1), qSI = q / 1000, dm = dcm / 100, A = Math.PI * dm * dm / 4, v = qSI / A;
    const pipe = rect(30, 70, 220, 56, '#bcd7ea', INK, 2.4) + arr(40, 98, 120, 98, COL.N, 'Q', { w: 2.6, fs: 14 }) + dash(262, 66, 262, 130, MUT) + text(278, 102, `d = ${f3(dcm)} cm`, INK, 12, 'start');
    const steps = [{ title: 'The pipe', why: `Water flows through a round pipe of diameter d = ${f3(dcm)} cm. The flow rate Q is the volume passing each second.`, svg: pipe },
      { title: 'Convert to SI units', why: 'Use cubic metres per second and metres: 1 L = 0.001 m³ and 1 cm = 0.01 m.', svg: chain(`${f3(q)} L/s`, '× 0.001', `${f3(qSI)} m³/s`, 30) + chain(`${f3(dcm)} cm`, '÷ 100', `${f3(dm)} m`, 110) },
      { title: 'Area of the pipe', why: 'The water crosses a circle, so use the circle’s area from the diameter: A = π (d/2)².', svg: circ(170, 100, 54, '#bcd7ea') + line(116, 100, 224, 100, 2, INK) + text(170, 92, 'd', INK, 14) + text(170, 190, 'cross-section of the pipe', MUT, 12) },
      { title: 'Flow rate and speed', why: 'Every second the water fills a long thin cylinder of cross-section A and length v. So the flow rate is the area times the speed.', svg: pipe, eq: ['A = π (d/2)²', 'Q = A v', 'v = Q / A'] }];
    return { steps, numbers: [`Q = ${f3(qSI)} m³/s`, `A = ${f3(A)} m²`, `v = ${f3(v)} m/s`] };
  }
  if (cs === 'temp') {
    const c = numOf(o, 'c', 20), K = c + 273.15, ty = (t) => 200 - (t + 10) * 3.2;
    const th = rect(110, 30, 24, 180, CARD, INK, 2.4, 12) + rect(115, ty(c), 14, 210 - ty(c), COL.hot, 'none', 0, 7) + line(134, ty(c), 190, ty(c), 2, INK) + text(200, ty(c) + 5, `${f3(c)} °C`, INK, 14, 'start');
    const steps = [{ title: 'The thermometer', why: `The room is at ${f3(c)} °C. Gas laws and heat formulas that use T need the absolute scale, kelvin.`, svg: th },
      { title: 'Celsius to kelvin', why: 'A kelvin is the same size as a Celsius degree, but kelvin starts at absolute zero. Add 273.15 to go from °C to K (subtract to go back).', svg: chain(`${f3(c)} °C`, '+ 273.15', `${f3(K)} K`) }];
    return { steps, numbers: [`T = ${f3(K)} K`] };
  }
  throw new Error(`Unknown units case “${cs}”.`);
}

// ===================== paths: two motions compared =====================
// paths type=dropthrow | kicks
function pathsSteps(o) {
  const t = one(o, 'type', 'dropthrow'), steps = [];
  if (t === 'dropthrow') {
    const a = (x) => `<line x1="${x}" y1="40" x2="${x}" y2="206" stroke="${LINE}" stroke-width="1"/>`;
    const gnd = floor(20, 320, 206), top = circ(60, 44, 9, CARD), pts = [0.25, 0.5, 0.75, 1];
    const drop = pts.map((f) => { const y = 44 + 162 * f * f; return circ(60, y - 9 * (f === 1 ? 1 : 0), 8, 'none', COL.N, 1.8); }).join(''), thr = pts.map((f) => circ(60 + 220 * f, 44 + 162 * f * f - (f === 1 ? 9 : 0), 8, 'none', COL.F, 1.8)).join('');
    const same = pts.map((f) => dash(60, 44 + 162 * f * f - (f === 1 ? 9 : 0), 60 + 220 * f, 44 + 162 * f * f - (f === 1 ? 9 : 0), MUT, 1.2)).join('');
    steps.push({ title: 'The situation', why: 'Two balls leave the same point at the same moment: one is dropped, one is thrown sideways. Air is ignored.', svg: gnd + top + arr(70, 44, 120, 44, COL.F, '15 m/s', { fs: 12 }) });
    steps.push({ title: 'Compare the heights', why: 'At each instant both balls are at the same height. Sideways speed does not change how fast gravity pulls down: x and y are independent.', svg: gnd + top + drop + thr + same + text(36, 120, 'dropped', COL.N, 11) + text(260, 120, 'thrown', COL.F, 11) });
    steps.push({ title: 'The vertical equation', why: 'Both start with zero vertical speed from the same height, so they follow the same y-equation and reach the ground at the same time.', svg: gnd + top + drop + thr + same, eq: ['y = y₀ − ½ g t²   (the same for both)', 'so both land at  t = √(2 y₀ / g)'] });
  } else {
    const gnd = line(30, 190, 320, 190, 2.4), arcp = (ang, c) => { const v = 70, r = ang * D, pts = []; for (let i = 0; i <= 30; i++) { const tt = i / 30 * 2 * v * Math.sin(r) / 98; pts.push(`${P(40 + v * Math.cos(r) * tt * 2.2)},${P(190 - (v * Math.sin(r) * tt - 49 * tt * tt) * 2.2)}`); } return `<polyline points="${pts.join(' ')}" fill="none" stroke="${c}" stroke-width="2.6" stroke-dasharray="5 4"/>`; };
    steps.push({ title: 'The situation', why: 'Two punts leave level ground at the same speed v, one at 30° and one at 60° above the horizontal. Air is ignored.', svg: gnd + arrA(40, 190, 30, 55, COL.F, '30°', { w: 2.6 }) + arrA(40, 190, 60, 55, COL.N, '60°', { w: 2.6 }) });
    steps.push({ title: 'Split each launch', why: 'Only the vertical part of the velocity decides how long the ball stays in the air. The steeper kick has the larger vᵧ = v sin θ.', svg: gnd + arcp(30, COL.F) + arcp(60, COL.N) + text(160, 76, '60°: higher', COL.N, 12) + text(260, 176, '30°: lower', COL.F, 12) });
    steps.push({ title: 'Time in the air', why: 'Up and back down to the same level takes twice the time to reach the top. A larger vᵧ means a longer hang time.', svg: gnd + arcp(30, COL.F) + arcp(60, COL.N), eq: ['t = 2 v sin θ / g', 'sin 60° > sin 30°  so the 60° kick hangs longer', 'range = v² sin 2θ / g   (equal for 30° and 60°)'] });
  }
  return { steps };
}

// ===================== osc: springs, pendulums, waves =====================
// osc type=spring [ask=T|f|vmax|amax|energy|speedAt|where|mass] | hang | pend [ask=T|L|g] | wave [ask=string|sound|drive] | doppler
function oscSteps(o) {
  const t = one(o, 'type', 'spring'), ask = one(o, 'ask', ''), steps = [];
  if (t === 'spring' || t === 'hang') {
    const hang = t === 'hang', cx = 190, A = 62;
    const block = (x, c = CARD, st = INK, d = '') => rect(x - 17, 108, 34, 34, c, st, 2.2, 4, d);
    const springPath = (xEnd) => { let d = `M 44 125`; const n = 8, w = (xEnd - 17 - 44) / n; for (let i = 0; i < n; i++) d += ` l ${P(w / 4)} -12 l ${P(w / 2)} 24 l ${P(w / 4)} -12`; return `<path d="${d}" fill="none" stroke="${INK}" stroke-width="2.4"/>`; };
    const wall = rect(30, 80, 14, 90, LINE, INK, 2), gnd = line(30, 170, 320, 170, 2);
    if (hang) {
      const sx = 120, top = rect(70, 22, 100, 12, LINE, INK, 2), sp = (y2) => { let d = `M ${sx} 34`; const n = 8, w = (y2 - 34) / n; for (let i = 0; i < n; i++) d += ` l -12 ${P(w / 4)} l 24 ${P(w / 2)} l -12 ${P(w / 4)}`; return `<path d="${d}" fill="none" stroke="${INK}" stroke-width="2.4"/>`; };
      const rest = 86, low = 132;
      steps.push({ title: 'Hang it at rest', why: 'A mass hung on a vertical spring stretches it until the spring’s pull balances the weight. That stretch Δy is how soft the spring is.', svg: top + sp(rest) + rect(sx - 20, rest, 40, 36, CARD, INK, 2.2, 4) + dash(60, 34, 60, rest, MUT) + text(54, 66, 'relaxed', MUT, 11, 'end') + arr(220, 40, 220, rest, COL.F, null, { w: 2 }) + text(232, 70, 'Δy', COL.F, 15, 'start') });
      steps.push({ title: 'Balance at the rest position', why: 'At rest the forces cancel: the spring pulls up with kΔy and the weight pulls down with mg. This gives k/m = g/Δy without needing k or m.', svg: top + sp(rest) + rect(sx - 20, rest, 40, 36, CARD, INK, 2.2, 4) + arrA(sx, rest + 18, 90, 40, COL.N, 'kΔy', { lx: 20 }) + arrA(sx, rest + 18, -90, 40, COL.W, 'mg', { lx: 18 }), eq: ['k Δy = m g   so   k/m = g / Δy'] });
      steps.push({ title: 'Pull down and let go', why: 'Pulled down a little and released, it oscillates about the rest position, not about the relaxed length.', svg: top + sp(low) + rect(sx - 20, low, 40, 36, CARD, INK, 2.2, 4) + rect(sx - 20, rest, 40, 36, 'none', MUT, 1.6, 4, 'stroke-dasharray="4 3"') + arr(220, low + 18, 220, rest + 18, COL.F, 'A', { lx: 14, w: 2 }), eq: ['T = 2π √(m/k) = 2π √(Δy / g)'] });
      return { steps, numbers: [] };
    }
    const sp = (x) => wall + gnd + springPath(x) + block(x);
    steps.push({ title: 'The oscillator', why: 'A block on a frictionless table is fastened to a spring. At the rest position the spring is relaxed and pushes with no force.', svg: sp(cx) + dash(cx, 90, cx, 180, MUT) + text(cx, 196, 'rest position', MUT, 11) });
    steps.push({ title: 'Pull it aside: amplitude A', why: 'Pulled out a distance A and released from rest, it swings between +A and −A. The amplitude A is the largest distance from the rest position.', svg: sp(cx + A) + block(cx - A, 'none', MUT, 'stroke-dasharray="4 3"') + dash(cx, 90, cx, 180, MUT) + dash(cx + A, 90, cx + A, 180, MUT) + arr(cx, 186, cx + A, 186, COL.F, 'A', { w: 2, ly: 10 }) });
    const rows = (y, x, vf, af, lbl) => { const b = rect(x - 15, y - 15, 30, 30, CARD, INK, 2, 4); return line(40, y + 15, 330, y + 15, 1.4, LINE) + b + (af ? arr(x, y - 22, x + af, y - 22, COL.N, 'a', { w: 2.4, fs: 12, ly: 0 }) : '') + (vf ? arr(x, y, x + vf, y, COL.F, 'v', { w: 2.4, fs: 12 }) : '') + text(52, y + 4, lbl, INK, 12, 'start'); };
    steps.push({ title: 'Speed and acceleration', why: 'At the ends the spring pulls hardest (largest acceleration) and the block stops for an instant (v = 0). At the rest position the force is zero (a = 0) and the speed is greatest.', svg: rows(60, 230, 0, -44, '+A') + rows(120, 175, 56, 0, '0') + rows(180, 120, 0, 44, '−A') });
    const bar = (x, y, hU, hK) => rect(x, y - hU * 34, 14, hU * 34, '#7a4fb0', INK, 1.6) + rect(x + 18, y - hK * 34, 14, hK * 34, '#1d6fa5', INK, 1.6);
    steps.push({ title: 'Energy swaps back and forth', why: 'The total energy ½kA² stays the same. At the ends it is all spring energy (purple); at the rest position it is all kinetic (blue). In between it is shared, and the two always add up to the same total.', svg: line(30, 100, 330, 100, 1.5, LINE) + line(30, 190, 330, 190, 1.5, LINE) + bar(66, 100, 1, 0) + bar(158, 100, 0, 1) + bar(250, 100, 1, 0) + text(82, 120, '+A', INK, 12) + text(174, 120, '0', INK, 12) + text(266, 120, '−A', INK, 12) + bar(66, 190, 0.25, 0.75) + text(82, 210, 'A/2', INK, 12) + text(240, 160, 'purple: spring   blue: kinetic', MUT, 11, 'start') });
    const EQ = { T: ['T = 2π √(m/k)'], f: ['f = 1/T = (1/2π) √(k/m)'], vmax: ['½ k A² = ½ m v²max', 'vmax = A √(k/m)'], amax: ['at the end, F = k A and F = m a', 'amax = k A / m'], energy: ['E = ½ k A²'], speedAt: ['½ k A² = ½ k x² + ½ m v²', 'v = √( (k/m) (A² − x²) )'], where: ['speed is greatest at x = 0 (all energy kinetic)', 'acceleration is greatest at x = ±A (F = kA)'], mass: ['T = 2π √(m/k)', 'm → 4m   gives   T → 2T'] };
    steps.push({ title: 'The equations', why: 'Pick the one that matches what the problem asks about.', svg: sp(cx + A) + block(cx - A, 'none', MUT, 'stroke-dasharray="4 3"') + dash(cx, 90, cx, 180, MUT), eq: EQ[ask] || [].concat(...Object.values(EQ).slice(0, 5)) });
    return { steps };
  }
  if (t === 'pend') {
    const px = 170, py = 30, L = 150, th = 16 * D, bx = px + L * Math.sin(th), by = py + L * Math.cos(th);
    const pend = rect(120, 22, 100, 10, LINE, INK, 2) + line(px, py + 5, bx, by, 2.4) + circ(bx, by, 13, '#7a4fb0') + dash(px, py, px, py + L + 20, MUT) + `<path d="M ${P(px)} ${P(py + 60)} A 60 60 0 0 0 ${P(px + 60 * Math.sin(th))} ${P(py + 60 * Math.cos(th))}" fill="none" stroke="${INK}" stroke-width="1.6"/>` + text(px + 12, py + 76, 'θ', INK, 13);
    steps.push({ title: 'The pendulum', why: 'A small ball on a light string of length L swings through a small angle θ about the lowest point.', svg: pend + text(px + 78, py + 70, 'L', INK, 15) });
    steps.push({ title: 'The pull toward the middle', why: 'Gravity’s part along the arc, mg sin θ, always points back toward the lowest point. For small angles it grows in step with the displacement, which is what makes the motion a steady oscillation.', svg: pend + arrA(bx, by, -90, 54, COL.W, 'mg', { lx: 14 }) + arr(bx, by, bx - 44 * Math.cos(th), by + 44 * Math.sin(th), COL.N, 'mg sin θ', { lx: -26, ly: 12 }) });
    steps.push({ title: 'Period', why: 'For a small swing the period depends only on the length and g. It does not depend on the mass or on how far you pull it.', svg: pend + text(px + 78, py + 70, 'L', INK, 15), eq: ['T = 2π √(L / g)', 'L = g T² / (4π²)', 'g = 4π² L / T²   (T = total time ÷ number of swings)'] });
    return { steps };
  }
  if (t === 'wave') {
    const sine = (x0, x1, y, amp, lam, c, w = 3) => { const pts = []; for (let x = x0; x <= x1; x += 2) pts.push(`${x},${P(y - amp * Math.sin((x - x0) / lam * 2 * Math.PI))}`); return `<polyline points="${pts.join(' ')}" fill="none" stroke="${c}" stroke-width="${w}"/>`; };
    const lam = ask === 'drive' ? 100 : 120, w1 = sine(30, 320, 110, 36, lam, COL.N);
    if (ask === 'string') {
      steps.push({ title: 'The taut string', why: 'A string under tension T with mass per unit length μ carries waves. Pulling tighter makes the wave faster; a heavier string makes it slower.', svg: line(40, 110, 300, 110, 2.6, INK) + arr(300, 110, 330, 110, COL.T, 'T', { w: 3 }) + arr(40, 110, 12, 110, COL.T, 'T', { w: 3 }) + text(170, 100, 'μ = mass per metre', MUT, 12) + circ(40, 110, 4, INK) });
    }
    steps.push({ title: 'The wave', why: ask === 'sound' ? 'A sound wave is a pattern of high and low pressure that repeats. Draw it as a wave and mark one full repeat.' : 'Drive the string up and down and a wave travels along it. One full repeat of the shape is a wavelength λ.', svg: w1 + dash(30, 110, 320, 110, MUT, 1.2) });
    steps.push({ title: 'Wavelength and frequency', why: 'λ is the distance between two matching points, like crest to crest. The frequency f is how many repeats pass a point each second.', svg: w1 + dash(30, 110, 320, 110, MUT, 1.2) + dash(30 + lam / 4, 70, 30 + lam / 4, 60, MUT) + dash(30 + lam * 1.25, 70, 30 + lam * 1.25, 60, MUT) + arr(30 + lam / 4, 60, 30 + lam * 1.25, 60, COL.F, 'λ', { w: 2, ly: -12 }) });
    const EQ = { string: ['v = √(T / μ)', 'λ = v / f'], sound: ['v = f λ', 'λ = v / f'], drive: ['v = √(T / μ)  is set by the string, so it does not change', 'v = f λ  so  doubling f halves λ'] };
    steps.push({ title: 'The equations', why: 'Speed, frequency and wavelength are tied together. What sets the speed depends on the medium.', svg: w1 + dash(30, 110, 320, 110, MUT, 1.2), eq: EQ[ask] || ['v = f λ'] });
    return { steps };
  }
  if (t === 'doppler') {
    const src = 120, ls = 290, rings = [[src, 28], [src - 12, 52], [src - 24, 76], [src - 36, 100]].map(([x, r]) => `<circle cx="${x + 30}" cy="120" r="${r}" fill="none" stroke="${COL.N}" stroke-width="1.6"/>`).join('');
    steps.push({ title: 'The situation', why: 'A siren moves toward a listener who is standing still. Each wave crest starts from a place closer to the listener than the last one.', svg: circ(src + 30 + 0, 120, 9, COL.hot) + arr(src + 40, 120, src + 90, 120, COL.F, 'vₛ', { w: 2.6 }) + circ(ls, 120, 9, CARD) + text(ls, 150, 'listener', MUT, 12) });
    steps.push({ title: 'Crests bunch up', why: 'Ahead of the siren the crests are squeezed closer together: a shorter wavelength, so the listener receives them more often and hears a higher pitch.', svg: rings + circ(src + 30, 120, 6, COL.hot) + circ(ls, 120, 9, CARD) + arr(src + 40, 120, src + 90, 120, COL.F, null, { w: 2 }) });
    steps.push({ title: 'The Doppler equation', why: 'For a source moving toward you, put the source speed in the denominator with a minus sign. The result is larger than the original frequency.', svg: rings + circ(src + 30, 120, 6, COL.hot) + circ(ls, 120, 9, CARD), eq: ["f′ = f · v / (v − vₛ)   (source moving toward the listener)"] });
    return { steps };
  }
  throw new Error(`Unknown oscillation set-up “${t}”.`);
}


// ===================== poly: a curve y = y0 + k t² (slope or area) =====================
// poly y0=2.5 k=1.4 t=4.5 ylab=ω mode=slope|area
function polySteps(o) {
  const y0 = numOf(o, 'y0', 0), k = numOf(o, 'k', 1), T = numOf(o, 't', 1), ylab = one(o, 'ylab', 'y'), mode = one(o, 'mode', 'slope');
  const f = (t) => y0 + k * t * t, ymax = f(T) * 1.15 || 1, X = scaler(0, T * 1.1, 56, 312), Y = scaler(0, ymax, 214, 28);
  const axes = arr(56, 214, 314, 214, INK, 't', { w: 2, fs: 14, lx: 0, ly: -10 }) + arr(56, 214, 56, 18, INK, ylab, { w: 2, fs: 14, lx: 8 });
  const pts = []; for (let i = 0; i <= 40; i++) { const t = T * i / 40; pts.push(`${P(X(t))},${P(Y(f(t)))}`); }
  const curve = `<polyline points="${pts.join(' ')}" fill="none" stroke="${COL.N}" stroke-width="3.2"/>`;
  const mark = dot(X(T), Y(f(T)), INK, 4.5) + dash(X(T), Y(f(T)), X(T), 214, MUT) + text(X(T), 230, `t = ${f3(T)}`, INK, 12);
  const shade = `<polygon points="${pts.join(' ')} ${P(X(T))},214 56,214" fill="${GREEN}" fill-opacity=".28"/>`;
  const sl = 2 * k * T, tan = `<line x1="${P(X(T - 1.2))}" y1="${P(Y(f(T) - sl * 1.2))}" x2="${P(X(T + 0.4))}" y2="${P(Y(f(T) + sl * 0.4))}" stroke="${COL.f}" stroke-width="2.6" stroke-dasharray="5 3"/>`;
  const steps = [{ title: 'Axes', why: `Time goes along the bottom and ${ylab} up the side.`, svg: axes }, { title: 'The curve', why: `The problem gives ${ylab} as a formula in t, so the line is a curve, not a straight line.`, svg: axes + curve + mark }];
  if (mode === 'slope') steps.push({ title: 'Slope is the rate of change', why: `The rate at which ${ylab} changes at one moment is the slope of the curve there: a tangent line. Differentiate the formula to get it exactly.`, svg: axes + curve + mark + tan, eq: [`${ylab}(t) = ${f3(y0)} + ${f3(k)} t²`, `slope = d${ylab}/dt = ${f3(2 * k)} t`, `at t = ${f3(T)}:  ${f3(2 * k)} × ${f3(T)}`] });
  else steps.push({ title: 'Area is the accumulated total', why: `The area under the curve from 0 to t adds up ${ylab} over the time. Integrate the formula to get it exactly.`, svg: axes + shade + curve + mark, eq: [`${ylab}(t) = ${f3(y0)} + ${f3(k)} t²`, `area = ∫ ${ylab} dt = ${f3(y0)} t + ${f3(k / 3)} t³`, `from 0 to ${f3(T)}`] });
  return { steps, numbers: [mode === 'slope' ? `slope at t = ${f3(T)}: ${f3(2 * k * T)}` : `area = ${f3(y0 * T + k * T ** 3 / 3)}`] };
}

// ===================== split: two bodies pushed apart (momentum zero) =====================
function splitSteps() {
  const boat = (x, c) => `<path d="M ${x} 130 h 80 l -12 22 h -56 z" fill="${c}" stroke="${INK}" stroke-width="2.4"/>`;
  const still = line(20, 154, 320, 154, 2, LINE) + boat(70, '#d9b48a') + boat(190, '#c9a06b') + circ(110, 120, 9, CARD) + circ(230, 120, 9, CARD);
  return { steps: [
    { title: 'Before: at rest', why: 'Both canoes sit still in the middle of the lake. Their total momentum is zero.', svg: still + text(170, 60, 'p_total = 0', INK, 15) },
    { title: 'The push', why: 'The man pushes on the other canoe, and (Newton’s third law) it pushes back on him just as hard. The two forces are equal and opposite and act only between the canoes.', svg: still + arr(150, 118, 190, 118, COL.F, 'F', { w: 3.4, ly: -14 }) + arr(190, 142, 150, 142, COL.N, 'F', { w: 3.4, ly: 10 }) },
    { title: 'After: moving apart', why: 'They glide away in opposite directions. Nothing from outside pushes sideways, so the total momentum is still zero: the two momenta cancel.', svg: line(20, 154, 320, 154, 2, LINE) + boat(30, '#d9b48a') + boat(230, '#c9a06b') + circ(70, 120, 9, CARD) + circ(270, 120, 9, CARD) + arr(70, 106, 22, 106, COL.N, 'p₁', { w: 3 }) + arr(270, 106, 318, 106, COL.F, 'p₂', { w: 3 }),
      eq: ['p_before = p_after', '0 = m₁v₁ + m₂v₂   (so p₁ = −p₂)', 'Kinetic energy is NOT zero afterwards: the men’s muscles supplied it'] },
  ] };
}

// ===================== torque: r and F as components =====================
// torque r=0.25,-0.18 F=32,21
function torqueSteps(o) {
  const [rx, ry] = one(o, 'r', '1,1').split(',').map(Number), [fx, fy] = one(o, 'F', '1,1').split(',').map(Number);
  const O = [150, 120], s = 80 / Math.max(Math.abs(rx), Math.abs(ry), 0.1), pt = [O[0] + rx * s, O[1] - ry * s];
  const ax = arr(40, O[1], 300, O[1], INK, 'x', { w: 1.6, fs: 13, lx: 4 }) + arr(O[0], 216, O[0], 20, INK, 'y', { w: 1.6, fs: 13 }) + circ(O[0], O[1], 5, GOLD) + text(O[0] - 12, O[1] + 18, 'axis', MUT, 11, 'end');
  const r = arr(O[0], O[1], pt[0], pt[1], COL.F, 'r', { w: 3, ly: 4 }), fmag = Math.hypot(fx, fy), F = arr(pt[0], pt[1], pt[0] + fx / fmag * 55, pt[1] - fy / fmag * 55, COL.W, 'F', { w: 3 });
  const steps = [{ title: 'Position and force', why: 'r points from the axis to where the force acts. F is the force at that point. Both are given as x and y components.', svg: ax + r + F },
    { title: 'Torque is a cross product', why: 'In a flat picture torque points along z (out of or into the page). It adds the turning effect of each force part: x of r with y of F, minus y of r with x of F.', svg: ax + r + F, eq: ['τ_z = x F_y − y F_x'] },
    { title: 'Check the sign', why: 'Positive z means counter-clockwise turning, negative means clockwise. Check it against your picture: which way would F spin the arm around the axis?', svg: ax + r + F, eq: [`τ_z = (${f3(rx)})(${f3(fy)}) − (${f3(ry)})(${f3(fx)})`] }];
  return { steps, numbers: [`τ_z = ${f3(rx * fy - ry * fx)} N·m`] };
}

// ===================== inertia: a pulley built from pieces =====================
function inertiaSteps() {
  const cx = 170, cy = 120, ring = `<circle cx="${cx}" cy="${cy}" r="76" fill="${LINE}" fill-opacity=".5" stroke="${INK}" stroke-width="2.6"/><circle cx="${cx}" cy="${cy}" r="62" fill="${CARD}" stroke="${INK}" stroke-width="2.6"/>`;
  const rods = line(cx - 62, cy, cx + 62, cy, 5, '#8a8f98') + line(cx, cy - 62, cx, cy + 62, 5, '#8a8f98') + circ(cx, cy, 4, INK);
  const dims = line(cx, cy, cx + 76, cy, 1.4, MUT, 'stroke-dasharray="3 2"') + text(cx + 54, cy + 14, 'R₂', MUT, 12) + text(cx + 28, cy - 6, 'R₁', MUT, 12);
  return { steps: [
    { title: 'The pulley is three pieces', why: 'It is a hollow cylinder (a thick ring) with two thin rods fixed across the inside. They all turn about the same axle, so their moments of inertia add.', svg: ring + rods },
    { title: 'The hollow cylinder', why: 'Use the formula for a hollow cylinder with inner radius R₁ and outer radius R₂. The diameters in the problem must be halved to radii.', svg: ring + dims, eq: ['I_ring = ½ M (R₁² + R₂²)'] },
    { title: 'Each rod', why: 'A thin rod turning about its middle has I = (1/12) m L², with L its full length (the inner diameter). There are two of them.', svg: ring + rods, eq: ['I_rod = (1/12) m L²', 'I_total = I_ring + 2 I_rod'] },
  ], numbers: [`I = ${f3(0.5 * 2.1 * (0.125 ** 2 + 0.15 ** 2) + 2 * (1 / 12) * 0.6 * 0.25 ** 2)} kg·m²  (for the numbers in the problem)`] };
}

// ===================== spinner: angular momentum when mass moves in =====================
function spinnerSteps(o) {
  const stool = one(o, 'arm', 'skater') === 'stool', who = stool ? 'student on the stool' : 'skater';
  const fig = (r, w, c) => circ(170, 120, 10, '#e6c9a8') + [0, 90, 180, 270].map((a) => circ(170 + r * Math.cos(a * D), 120 - r * Math.sin(a * D) * 0.5, 7, c)).join('') + `<ellipse cx="170" cy="120" rx="${r + 10}" ry="${(r + 10) * 0.5}" fill="none" stroke="${MUT}" stroke-dasharray="4 3"/>` + `<path d="M ${170 - w} 66 a ${w} ${w * 0.4} 0 1 1 ${2 * w} 0" fill="none" stroke="${COL.F}" stroke-width="3"/>`;
  const out = fig(80, 70, '#8a8f98'), inn = fig(28, 110, '#8a8f98');
  return { steps: [
    { title: 'Before: arms out', why: `The ${who} spins with arms (and weights) far from the axis. Mass far out means a large moment of inertia I.`, svg: out + text(170, 40, 'large I, slow ω', INK, 14) },
    { title: 'Pull the arms in', why: 'The pull is along the radius, so it gives no torque about the axis, and friction is ignored. With no outside torque, angular momentum L = Iω is conserved.', svg: inn + text(170, 40, 'small I, fast ω', INK, 14) },
    { title: 'What changes', why: 'I falls, so ω must rise to keep L the same. Kinetic energy ½Iω² goes up (L²/2I): the muscles did work pulling the mass in.', svg: out + inn.replace(/stroke="var\(--muted,#777\)"/g, 'stroke="none"'), eq: ['L = I ω = constant', 'I smaller  so  ω larger', 'K = ½ I ω² = L² / (2I)  grows when I shrinks'] },
  ] };
}

// ===================== discs: three discs with different r and ω =====================
function discsSteps() {
  const D3 = [['a', 'r', 'ω', 40, 60, 1], ['b', 'r/2', '2ω', 20, 150, 2], ['c', '2r', 'ω/3', 80, 262, 1 / 3]];
  const pic = D3.map(([n, rr, w, R, x, k]) => circ(x, 120, R * 0.78, CARD) + text(x, 124, n, INK, 15) + `<path d="M ${x - R * 0.78 - 4} 120 a ${R * 0.78 + 4} ${R * 0.78 + 4} 0 0 1 ${R * 1.56 + 8} 0" fill="none" stroke="${COL.F}" stroke-width="${1.5 + k}"/>` + text(x, 120 + R * 0.78 + 20, `r: ${rr}`, MUT, 12) + text(x, 120 + R * 0.78 + 36, `ω: ${w}`, MUT, 12)).join('');
  return { steps: [{ title: 'Three discs', why: 'Same mass, different radius and spin: a is (r, ω), b is (r/2, 2ω) and c is (2r, ω/3).', svg: pic },
    { title: 'Kinetic energy of a spinning disc', why: 'A solid disc has I = ½ m r², so K = ½ I ω² = ¼ m (r ω)². The mass is the same, so compare (r ω)².', svg: pic, eq: ['K = ½ I ω²  with  I = ½ m r²', 'K = ¼ m (r ω)²'] },
    { title: 'Compute r ω for each', why: 'a: r·ω. b: (r/2)(2ω) = r ω. c: (2r)(ω/3) = (2/3) r ω. Square it for the energy.', svg: pic, eq: ['a: (r ω)²', 'b: (r/2 · 2ω)² = (r ω)²', 'c: (2r · ω/3)² = (4/9)(r ω)²'] }] };
}

// ===================== posts: a beam on two posts =====================
function postsSteps() {
  const beam = rect(50, 110, 250, 16, '#c9a06b', INK, 2.4, 2) + rect(90, 126, 14, 84, LINE, INK, 2) + rect(190, 126, 14, 84, LINE, INK, 2) + floor(40, 310, 210) + text(97, 230, 'A', INK, 15) + text(197, 230, 'B', INK, 15) + dot(258, 118, COL.W, 5);
  return { steps: [{ title: 'Beam on two posts', why: 'The beam rests on post A at left and post B to the right of A. Its centre of gravity (the dot) lies beyond B.', svg: beam + text(258, 100, 'centre of gravity', MUT, 11) },
    { title: 'Weight and the two push-ups', why: 'Gravity pulls down at the centre of gravity. Each post can only push up on the beam or, if it has to, hold it down.', svg: beam + arrA(258, 118, -90, 50, COL.W, 'mg', { lx: 18 }) + arrA(197, 110, 90, 44, COL.N, 'N_B', { lx: 18 }) },
    { title: 'Take torques about B', why: 'About post B the weight tries to rotate the beam clockwise (its end drops). To balance it, the force at A must try to rotate it counter-clockwise, which means A must pull down on the beam.', svg: beam + arrA(258, 118, -90, 50, COL.W, 'mg', { lx: 18 }) + arrA(197, 110, 90, 44, COL.N, 'N_B', { lx: 18 }) + arrA(97, 110, -90, 36, COL.F, 'F_A', { lx: 18 }), eq: ['Στ about B = 0', 'F_A (down) × d_A  balances  mg × d_cg', 'so post A pushes DOWN on the beam'] }] };
}

export function buildMotion(o) {
  switch (o.kind) {
    case 'kin': return kinSteps(o);
    case 'vt': return vtSteps(o);
    case 'comp': return compSteps(o);
    case 'units': return unitsSteps(o);
    case 'paths': return pathsSteps(o);
    case 'osc': return oscSteps(o);
    case 'poly': return polySteps(o);
    case 'split': return splitSteps(o);
    case 'torque': return torqueSteps(o);
    case 'inertia': return inertiaSteps(o);
    case 'spinner': return spinnerSteps(o);
    case 'discs': return discsSteps(o);
    case 'posts': return postsSteps(o);
    default: return null;
  }
}

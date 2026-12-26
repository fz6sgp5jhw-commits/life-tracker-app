// Set-up scenes for fluids (tanks, buoyancy, pipes, hydraulics), heat (heating curves, mixing) and gases
// (cylinders, p–V graphs, the first law). Each scene returns { steps: [{ title, why, svg, eq? }], numbers? }.
import { D, esc, INK, MUT, LINE, CARD, COL, P, num3, line, dash, text, rect, circ, dot, arr, arrA, floor, scaler, lab, one, numOf } from './setup-draw.js';

const f3 = (x) => num3(x);
const GOLD = '#f5c76b', WATER = '#bcd7ea', OIL = '#e8d48a';
const LIQ = (c) => ({ fill: c, 'fill-opacity': '.85' });

// ===================== tank: pressure at a depth =====================
// tank rho=806 h=2.5 [ask=P|h|compare] [two=1 rho2=1000] [shape=connected]
function tankSteps(o) {
  const ask = one(o, 'ask', 'P'), steps = [];
  const rho = one(o, 'rho', 'ρ'), h = one(o, 'h', 'h');
  const tank = (x, w, depth, col, name, top = 70, base = 200) => {
    const y = base - depth;
    return rect(x, top, w, base - top, 'none', INK, 2.6) + `<rect x="${x + 1.3}" y="${y}" width="${w - 2.6}" height="${base - y - 1.3}" fill="${col}" fill-opacity=".9"/>` + line(x + 1.3, y, x + w - 1.3, y, 2, '#4d7ea8') + text(x + w / 2, base + 16, name, INK, 12);
  };
  if (one(o, 'shape') === 'connected') {
    const lvl = 112, base = 200;
    const wide = `<rect x="40" y="${lvl}" width="110" height="${base - lvl}" fill="${WATER}"/>`, narrow = `<rect x="230" y="${lvl}" width="50" height="${base - lvl}" fill="${WATER}"/>`, pipe = `<rect x="150" y="184" width="80" height="16" fill="${WATER}"/>`;
    const vessels = wide + narrow + pipe + `<path d="M 40 70 V 200 H 150 V 216 H 230 V 200 H 280 V 70" fill="none" stroke="${INK}" stroke-width="2.6"/><path d="M 150 200 V 184 H 230 V 200" fill="none" stroke="${INK}" stroke-width="2.6"/>`;
    steps.push({ title: 'Two vessels joined at the bottom', why: 'The water finds the same level in both vessels, even though one is wide and one is narrow.', svg: vessels + dash(30, lvl, 290, lvl, MUT) + text(160, lvl - 8, 'same level', MUT, 12) });
    steps.push({ title: 'Pressure depends on depth only', why: 'Pressure at a point under water comes from the height of water above it (ρ g h), not from how wide the vessel is. Equal depth means equal pressure.', svg: vessels + dash(30, lvl, 290, lvl, MUT) + dot(95, 190, COL.W, 5) + dot(255, 190, COL.W, 5) + arr(95, lvl, 95, 188, COL.N, 'h', { w: 2, lx: 10, ly: -30 }) + arr(255, lvl, 255, 188, COL.N, 'h', { w: 2, lx: 10, ly: -30 }) });
    steps.push({ title: 'Compare the bottoms', why: 'Both bottoms are at depth h below the same open surface, with the same liquid. If the pressures differed, water would flow along the pipe until they matched.', svg: vessels + dash(30, lvl, 290, lvl, MUT), eq: ['P = P₀ + ρ g h   (same ρ, same h, same P₀)', 'so  P(wide) = P(narrow)'] });
    return { steps };
  }
  if (one(o, 'two')) {
    const d = 100;
    const pic = tank(40, 110, d, WATER, `water ${one(o, 'rho2', '1000')} kg/m³`) + tank(190, 110, d, OIL, `oil ${rho} kg/m³`);
    steps.push({ title: 'Two open tanks', why: 'Both are filled to the same depth h, one with water and one with oil. Both are open to the air at the top.', svg: pic + arr(40, 94, 40, 94, MUT, null) + dash(30, 200 - d, 310, 200 - d, MUT) });
    steps.push({ title: 'Pressure from the liquid', why: 'At the bottom, the liquid above adds ρ g h to the air pressure. With the same h and g, the denser liquid adds more.', svg: pic + arr(95, 200 - d, 95, 194, COL.N, 'ρgh', { w: 2, lx: 24, ly: -34 }) + arr(245, 200 - d, 245, 194, COL.N, 'ρgh', { w: 2, lx: 24, ly: -34 }) });
    steps.push({ title: 'Compare the two bottoms', why: 'Oil is less dense than water, so its column presses less. The air pressure on top is the same in both.', svg: pic, eq: ['P = P₀ + ρ g h', 'oil: ρ is smaller  so  P(oil) < P(water)  (the ρ g h part is 806/1000 of the water’s)'] });
    return { steps };
  }
  const depth = 110, y = 200 - depth;
  const pic = tank(90, 140, depth, ask === 'h' ? WATER : OIL, ask === 'h' ? 'lake water' : `liquid ρ = ${rho} kg/m³`) + arr(160, 36, 160, 66, COL.f, 'P₀', { w: 3, lx: 18, ly: -10 }) + arr(190, 36, 190, 66, COL.f, null, { w: 3 }) + arr(130, 36, 130, 66, COL.f, null, { w: 3 });
  const pt = dot(160, 192, COL.W, 5) + text(176, 195, ask === 'h' ? 'P = 3 atm' : 'P = ?', COL.W, 13, 'start');
  const dim = arr(66, y, 66, 198, MUT, null, { w: 1.6 }) + arr(66, 198, 66, y, MUT, null, { w: 1.6 }) + text(52, 150, `h = ${h}`, INK, 12, 'end');
  steps.push({ title: 'The tank', why: ask === 'h' ? 'Going down into a lake, the pressure rises. The question asks how deep you must go for the absolute pressure to reach 3.00 atm.' : 'An open tank is filled with liquid to a depth h. Air presses down on the top surface with the pressure P₀.', svg: pic + dim + pt });
  steps.push({ title: 'The liquid’s own pressure', why: 'Picture a column of liquid above the point, as wide as a coin. Its weight pressed on that area is ρ g h: more depth or a denser liquid gives more pressure.', svg: pic + `<rect x="148" y="${y}" width="24" height="${198 - y}" fill="none" stroke="${COL.N}" stroke-width="2" stroke-dasharray="4 3"/>` + pt + text(252, 128, 'liquid above', COL.N, 11, 'start') + text(252, 142, 'the point:', COL.N, 11, 'start') + text(252, 156, 'weight ÷ area', COL.N, 11, 'start') + text(252, 170, '= ρ g h', COL.N, 11, 'start') });
  steps.push({ title: 'Add the air', why: 'The air also presses on the surface, and the liquid passes that push on. Absolute pressure at depth is the air pressure plus the liquid’s part.', svg: pic + pt + arr(160, y + 4, 160, 186, COL.N, 'ρgh', { w: 2.4, lx: 26, ly: -34 }), eq: ['P = P₀ + ρ g h', ask === 'h' ? 'h = (P − P₀) / (ρ g)' : 'ρ g h is the gauge part; P₀ is the air above'] });
  return { steps, numbers: [] };
}

// ===================== buoy: buoyant force =====================
// buoy mode=hang|float|two|move [frac=0.2] [same=volume|mass]
function buoySteps(o) {
  const mode = one(o, 'mode', 'hang'), steps = [];
  const beaker = (x, w, top, col = WATER, lvl = 96) => `<rect x="${x}" y="${lvl}" width="${w}" height="${210 - lvl}" fill="${col}" fill-opacity=".9"/>` + `<path d="M ${x} ${top} V 210 H ${x + w} V ${top}" fill="none" stroke="${INK}" stroke-width="2.6"/>` + line(x, lvl, x + w, lvl, 2, '#4d7ea8');
  const FORCES = (cx, cy, withT) => arrA(cx, cy, -90, 52, COL.W, 'mg', { lx: 18 }) + arrA(cx, cy, 90, 40, COL.N, 'B', { lx: 14, ly: 6 }) + (withT ? arrA(cx, cy - 22, 90, 40, COL.T, 'T', { lx: 14 }) : '');
  if (mode === 'hang') {
    const cx = 170, by = 130, pic = beaker(80, 180, 70) + line(cx, 24, cx, by - 22, 2.4) + rect(cx - 22, by - 22, 44, 44, '#8a8f98', INK, 2.4, 3) + rect(40, 18, 260, 8, LINE, INK, 2);
    steps.push({ title: 'The situation', why: 'A block hangs from a rope while completely under the liquid. The rope’s tension is what a scale on the rope would read.', svg: pic });
    steps.push({ title: 'Forces on the block', why: 'Three forces: the rope pulls up (T), the liquid pushes up (the buoyant force B), and gravity pulls down (mg). The block is at rest, so they balance.', svg: pic + arrA(cx, by, -90, 56, COL.W, 'mg', { lx: 20 }) + arrA(cx + 14, by - 22, 90, 50, COL.T, 'T', { lx: 18 }) + arrA(cx - 14, by - 22, 90, 38, COL.N, 'B', { lx: -16 }) });
    steps.push({ title: 'Where B comes from', why: 'The liquid pushes up with a force equal to the weight of the liquid the block pushes aside. A fully submerged block pushes aside its own volume V.', svg: pic + `<rect x="${cx - 22}" y="${by - 22}" width="44" height="44" fill="none" stroke="${COL.N}" stroke-width="2" stroke-dasharray="4 3"/>` + text(cx, 196, 'displaced liquid, volume V', COL.N, 12) });
    steps.push({ title: 'Balance the forces', why: 'Up forces equal down forces. Use B = ρ_liquid V g, and V = m / ρ_block for the block’s volume.', svg: pic + arrA(cx, by, -90, 56, COL.W, 'mg', { lx: 20 }) + arrA(cx + 14, by - 22, 90, 50, COL.T, 'T', { lx: 18 }) + arrA(cx - 14, by - 22, 90, 38, COL.N, 'B', { lx: -16 }), eq: ['T + B = m g', 'B = ρ_liquid V g', 'V = m / ρ_block'] });
    return { steps };
  }
  if (mode === 'float') {
    const frac = numOf(o, 'frac', 0.2), cx = 170, h = 64, top = 96 - frac * h, pic = beaker(60, 220, 60, WATER, 96) + rect(cx - 34, top, 68, h, '#c9a06b', INK, 2.4, 3) + line(60, 96, 280, 96, 2, '#4d7ea8');
    steps.push({ title: 'The situation', why: `The object floats with ${Math.round(frac * 100)}% of its volume above the surface. So ${Math.round((1 - frac) * 100)}% is below the surface and pushes water aside.`, svg: pic + text(cx, top - 8, 'above', MUT, 11) });
    steps.push({ title: 'Forces', why: 'Floating means at rest at the surface: gravity down (mg) is balanced by the buoyant force up (B).', svg: pic + arrA(cx, top + h / 2, -90, 50, COL.W, 'mg', { lx: 18 }) + arrA(cx, top + h / 2, 90, 50, COL.N, 'B', { lx: 16 }) });
    steps.push({ title: 'Only the submerged part counts', why: 'The liquid pushed aside is the part below the surface, so V_displaced = (1 − fraction above) × V.', svg: pic + `<rect x="${cx - 34}" y="96" width="68" height="${top + h - 96}" fill="none" stroke="${COL.N}" stroke-width="2" stroke-dasharray="4 3"/>` + text(cx + 40, 122, 'V displaced', COL.N, 11, 'start') });
    steps.push({ title: 'Balance', why: 'Set the buoyant force equal to the weight. The g cancels, leaving a statement about masses and volumes.', svg: pic + arrA(cx, top + h / 2, -90, 50, COL.W, 'mg', { lx: 18 }) + arrA(cx, top + h / 2, 90, 50, COL.N, 'B', { lx: 16 }), eq: ['B = m g', 'ρ_liquid V_displaced g = m g', 'V_displaced = (1 − fraction above) V'] });
    return { steps };
  }
  if (mode === 'two') {
    const sameVol = one(o, 'same', 'volume') === 'volume', pic = beaker(50, 240, 70) + rect(95, 120, 46, 46, '#e0c9a0', INK, 2.4, 3) + (sameVol ? rect(200, 120, 46, 46, '#6e7078', INK, 2.4, 3) : rect(200, 134, 28, 28, '#6e7078', INK, 2.4, 3));
    steps.push({ title: 'Two blocks, both fully under', why: sameVol ? 'Two objects of the same volume but different mass sit fully submerged in one fluid.' : 'A cork and a lead block of the same mass are held fully under water. Lead is much denser, so it is the smaller block.', svg: pic });
    steps.push({ title: 'What sets the buoyant force', why: 'Buoyant force equals the weight of the liquid pushed aside, which depends only on the liquid’s density and the volume displaced. It does not depend on what the object is made of or how heavy it is.', svg: pic + arrA(118, 120, 90, 40, COL.N, 'B', { lx: 14 }) + arrA(223, 120, 90, 40, COL.N, 'B', { lx: 14 }) });
    steps.push({ title: 'Compare', why: sameVol ? 'Same volume displaced means the same B, even though one block is heavier.' : 'The cork has the larger volume, so it displaces more water and gets the larger buoyant force.', svg: pic, eq: ['B = ρ_liquid V g', sameVol ? 'same V, same liquid  so  same B' : 'same mass, V(cork) > V(lead)  so  B(cork) > B(lead)'] });
    return { steps };
  }
  // move: the same block in two liquids
  const pic = beaker(30, 130, 70, WATER, 100) + rect(70, 86, 50, 40, '#c9a06b', INK, 2.4, 3) + beaker(180, 130, 70, OIL, 100) + rect(220, 74, 50, 52, '#c9a06b', INK, 2.4, 3);
  steps.push({ title: 'The same block in two liquids', why: 'It floats in water (density 1000) and is moved to oil (density 800). The block itself does not change.', svg: pic + text(95, 226, 'water', INK, 12) + text(245, 226, 'oil', INK, 12) });
  steps.push({ title: 'Floating means B = mg', why: 'In either liquid the block floats, so the buoyant force equals its weight. The weight is the same in both.', svg: pic + arrA(95, 106, -90, 34, COL.W, 'mg', { lx: 16 }) + arrA(95, 106, 90, 34, COL.N, 'B', { lx: 16 }) + arrA(245, 100, -90, 34, COL.W, 'mg', { lx: 16 }) + arrA(245, 100, 90, 34, COL.N, 'B', { lx: 16 }) });
  steps.push({ title: 'A lighter liquid needs more of the block', why: 'The same weight of liquid must be pushed aside, but a lighter liquid has less weight per volume, so more volume must be pushed aside: the block sinks deeper.', svg: pic, eq: ['ρ_liquid V_sub g = m g', 'V_sub = m / ρ_liquid', 'smaller ρ_liquid  so  larger V_sub'] });
  return { steps };
}

// ===================== pipe: continuity and Bernoulli =====================
// pipe mode=narrow|widen|rise [d1= d2= h=]
function pipeSteps(o) {
  const mode = one(o, 'mode', 'narrow'), steps = [];
  const d1 = one(o, 'd1'), d2 = one(o, 'd2'), rise = mode === 'rise', widen = mode === 'widen';
  const w1 = widen ? 30 : 56, w2 = widen ? 56 : 30, y1 = rise ? 168 : 120, y2 = rise ? 70 : 120;
  const sect = (x0, x1, yc, w) => `<rect x="${x0}" y="${yc - w / 2}" width="${x1 - x0}" height="${w}" fill="${WATER}" stroke="${INK}" stroke-width="2.6"/>`;
  let pipe;
  if (rise) pipe = sect(24, 130, y1, w1) + `<path d="M 130 ${y1 - w1 / 2} L 200 ${y2 - w2 / 2} L 200 ${y2 + w2 / 2} L 130 ${y1 + w1 / 2} Z" fill="${WATER}" stroke="${INK}" stroke-width="2.6"/>` + sect(200, 316, y2, w2);
  else pipe = sect(24, 140, y1, w1) + `<path d="M 140 ${y1 - w1 / 2} L 190 ${y2 - w2 / 2} L 190 ${y2 + w2 / 2} L 140 ${y1 + w1 / 2} Z" fill="${WATER}" stroke="${INK}" stroke-width="2.6"/>` + sect(190, 316, y2, w2);
  const tag = (x, yc, s) => text(x, yc - 40 > 20 ? yc - 40 : yc + 54, s, INK, 14);
  const lbl = tag(76, y1, '1') + tag(254, y2, '2');
  steps.push({ title: 'Draw the pipe', why: `${rise ? 'The pipe goes uphill and narrows.' : widen ? 'The pipe gets wider.' : 'The pipe gets narrower.'} Mark point 1 (where you know something) and point 2 (where you want to know).`, svg: pipe + lbl + (d1 ? text(76, y1 + w1 / 2 + 18, `d₁ = ${d1} cm`, MUT, 11) : '') + (d2 ? text(254, y2 + w2 / 2 + 18, `d₂ = ${d2} cm`, MUT, 11) : '') });
  const L1 = widen ? 60 : 36, L2 = widen ? 36 : 60;
  steps.push({ title: 'The same water per second', why: 'Water cannot pile up or vanish, so the volume passing each second is the same everywhere: A₁v₁ = A₂v₂. Where the pipe is narrower, the water must move faster.', svg: pipe + lbl + arr(50, y1, 50 + L1, y1, COL.F, 'v₁', { w: 2.6, ly: -8 }) + arr(220, y2, 220 + L2, y2, COL.F, 'v₂', { w: 2.6, ly: -8 }), eq: ['A₁ v₁ = A₂ v₂', 'A = π (d/2)²'] });
  const PL = (x, yc, w, s, big) => arr(x - (big ? 0 : 0), yc - w / 2 - (big ? 30 : 14), x, yc - w / 2 - 2, COL.N, s, { w: big ? 3.6 : 2.2, lx: 14, ly: -2 });
  steps.push({ title: 'Faster water, lower pressure', why: 'Moving water in a steady flow trades pressure for speed: where it speeds up, the pressure drops (Bernoulli). The pushing arrows are shorter where the water is faster.', svg: pipe + lbl + PL(76, y1, w1, 'P₁', widen) + PL(254, y2, w2, 'P₂', !widen) });
  if (rise) steps.push({ title: 'Going uphill costs pressure', why: 'Lifting water by a height h takes pressure too: ρ g h. Measure both heights from the same level.', svg: pipe + lbl + dash(70, y2, 70, y1 - w1 / 2 - 6, MUT) + dash(24, y2, 316, y2, MUT) + arr(46, y1 - w1 / 2 - 6, 46, y2, COL.W, 'h', { w: 2, lx: -14, ly: 6 }) });
  steps.push({ title: 'The equations', why: 'Use continuity to get one speed from the other, then Bernoulli’s equation (energy per volume) between points 1 and 2.', svg: pipe + lbl, eq: ['A₁ v₁ = A₂ v₂', rise ? 'P₁ + ½ρv₁² + ρg y₁ = P₂ + ½ρv₂² + ρg y₂' : 'P₁ + ½ρv₁² = P₂ + ½ρv₂²   (same height)'] });
  return { steps };
}

// ===================== hyd: hydraulic lift =====================
function hydSteps() {
  const steps = [], U = `<path d="M 40 110 V 210 H 300 V 80" fill="none" stroke="${INK}" stroke-width="2.6"/><path d="M 110 110 V 190 H 210 V 80" fill="none" stroke="${INK}" stroke-width="2.6"/>` + `<rect x="41" y="146" width="68" height="62" fill="${WATER}"/><rect x="109" y="192" width="102" height="16" fill="${WATER}"/><rect x="211" y="146" width="88" height="62" fill="${WATER}"/>`;
  const pistons = rect(41, 134, 68, 12, '#8a8f98', INK, 2) + rect(211, 136, 88, 10, '#8a8f98', INK, 2);
  steps.push({ title: 'Two pistons, one fluid', why: 'A small piston and a large piston close off the same sealed fluid. A small area A₁ on one side, a large area A₂ on the other.', svg: U + pistons + text(75, 124, 'A₁ small', INK, 12) + text(255, 124, 'A₂ large', INK, 12) });
  steps.push({ title: 'Forces', why: 'You push down on the small piston with F₁. The fluid pushes up on the large piston with F₂, which carries the load.', svg: U + pistons + arr(75, 80, 75, 130, COL.F, 'F₁', { w: 3, lx: 18, ly: -10 }) + arr(255, 160, 255, 106, COL.N, 'F₂', { w: 3, lx: 18, ly: 8 }) });
  steps.push({ title: 'The same pressure everywhere', why: 'In a sealed fluid the pressure is the same at both pistons: force over area matches. A small force on a small area balances a big force on a big area.', svg: U + pistons + arr(75, 80, 75, 130, COL.F, 'F₁', { w: 3, lx: 18, ly: -10 }) + arr(255, 160, 255, 106, COL.N, 'F₂', { w: 3, lx: 18, ly: 8 }), eq: ['P = F₁/A₁ = F₂/A₂', 'F₁ = F₂ (A₁ / A₂)', 'for round pistons A = π (d/2)², so A₁/A₂ = (d₁/d₂)²'] });
  steps.push({ title: 'No free work', why: 'The big piston rises less than the small one falls: you trade force for distance. The work in equals the work out.', svg: U + pistons + arr(75, 90, 75, 120, COL.F, 'd₁', { w: 2.6, lx: 18 }) + arr(255, 138, 255, 128, COL.N, 'd₂', { w: 2.6, lx: 18 }), eq: ['F₁ d₁ = F₂ d₂   (work in = work out)', 'd₂ = d₁ (A₁ / A₂)'] });
  return { steps };
}

// ===================== heat: heating curve =====================
export const HEAT = { cice: 2090, cw: 4186, Lf: 334000, Lv: 2.26e6 };
export function heatPieces(start, end, sub) {
  if (sub === 'metal') return [{ id: 'warm', kind: 'warm', t1: start, t2: end }];
  const out = []; let T = start;
  if (T < 0) { const e = Math.min(end, 0); out.push({ id: 'ice', kind: 'warm', t1: T, t2: e, c: 'ice' }); T = e; }
  if (end > 0 && start <= 0) out.push({ id: 'melt', kind: 'phase', t1: 0, t2: 0, L: 'Lf' });
  if (start < 100 && end > 0 || (start >= 0 && start < 100)) { const a = Math.max(T, 0), e = Math.min(end, 100); if (e > a) out.push({ id: 'water', kind: 'warm', t1: a, t2: e, c: 'water' }); T = Math.max(T, e); }
  if (end > 100 && start <= 100) out.push({ id: 'boil', kind: 'phase', t1: 100, t2: 100, L: 'Lv' });
  if (end > 100) out.push({ id: 'steam', kind: 'warm', t1: 100, t2: end, c: 'steam' });
  return out;
}
function heatSteps(o) {
  const start0 = numOf(o, 'start', 20), end0 = numOf(o, 'end', 100), sub = one(o, 'sub', 'water'), only = one(o, 'only'), power = one(o, 'power');
  const drop = one(o, 'drop'), pcs = heatPieces(start0, end0, sub).filter((p) => p.id !== drop), steps = [];
  const start = pcs.length ? pcs[0].t1 : start0, end = pcs.length ? pcs[pcs.length - 1].t2 : end0;
  const Tlo = Math.min(start, 0, end) - 12, Thi = Math.max(end, sub === 'metal' ? end : 100) + 12;
  const nW = pcs.reduce((s, p) => s + (p.kind === 'warm' ? 70 : 50), 0), sc = 250 / Math.max(nW, 1);
  const Y = scaler(Thi, Tlo, 30, 206); let x = 56;
  const geo = pcs.map((p) => { const w = (p.kind === 'warm' ? 70 : 50) * sc, g = { ...p, x0: x, x1: x + w }; x += w; return g; });
  const axes = line(56, 22, 56, 214, 2) + line(56, 214, 320, 214, 2) + text(316, 232, 'heat added Q →', MUT, 12, 'end') + text(62, 20, 'T (°C)', MUT, 12, 'start');
  const refs = [0, 100].filter((t) => sub !== 'metal' && t > Tlo && t < Thi).map((t) => dash(56, Y(t), 320, Y(t), LINE, 1.2) + text(50, Y(t) + 4, String(t), MUT, 11, 'end')).join('');
  const col = (p) => p.kind === 'phase' ? COL.hot : COL.N;
  const dim = (p) => only && only !== p.id ? 0.22 : 1;
  const curve = (which) => geo.map((p) => { if (which && p.kind !== which) return ''; const y1 = Y(p.t1), y2 = Y(p.t2); return `<g opacity="${dim(p)}">` + line(p.x0, y1, p.x1, y2, 4, col(p)) + (p.kind === 'warm' ? text((p.x0 + p.x1) / 2 + 4, (y1 + y2) / 2 + 18, 'Q = m c ΔT', COL.N, 11) : text((p.x0 + p.x1) / 2, y1 - 9, 'Q = m L', COL.hot, 11)) + '</g>'; }).join('');
  const plain = geo.map((p) => `<g opacity="${dim(p)}">` + line(p.x0, Y(p.t1), p.x1, Y(p.t2), 4, col(p)) + '</g>').join('');
  const ends = geo.length ? dot(geo[0].x0, Y(start), INK, 5) + text(geo[0].x0 + 8, Y(start) - 8, `${f3(start)} °C`, INK, 12, 'start') + dot(geo[geo.length - 1].x1, Y(end), INK, 5) + text(geo[geo.length - 1].x1 - 6, Y(end) - 8, `${f3(end)} °C`, INK, 12, 'end') : '';
  steps.push({ title: 'Temperature against heat', why: 'Put temperature up the side and the heat you add along the bottom. Mark where it starts and where it must end up.', svg: axes + refs + ends });
  steps.push({ title: 'Which pieces are there?', why: sub === 'metal' ? 'No phase change here, so heating is one steady climb from the start to the end temperature.' : 'Warming a solid, liquid or gas is a slope. Melting (at 0 °C) and boiling (at 100 °C) are flat: the heat goes into changing phase, not into raising the temperature.', svg: axes + refs + plain + ends });
  steps.push({ title: 'Slopes: warming', why: 'On a slope the temperature changes, so the heat is Q = m c ΔT, with the specific heat c of whatever is warming (ice, water, steam or a metal).', svg: axes + refs + curve('warm') + ends });
  if (geo.some((p) => p.kind === 'phase')) steps.push({ title: 'Flat parts: changing phase', why: 'While ice melts or water boils, the temperature stays put. The heat is Q = m L with the latent heat L: L_f for melting, L_v for boiling.', svg: axes + refs + curve() + ends });
  const eq = geo.map((p) => p.kind === 'phase' ? `${p.id === 'melt' ? 'melt' : 'boil'}:  Q = m L${p.id === 'melt' ? '_f' : '_v'}` : `${p.id === 'ice' ? 'warm ice' : p.id === 'steam' ? 'warm steam' : p.id === 'water' ? 'warm water' : 'warm it'}:  Q = m c (T_f − T_i)`);
  if (only) { const pc = geo.find((p) => p.id === only); if (pc) steps.push({ title: 'The piece you need', why: 'Only this piece is asked for. The other pieces are context: they show where it sits on the way from the start to the end.', svg: axes + refs + curve() + ends, eq: [eq[geo.indexOf(pc)]] }); }
  else steps.push({ title: 'Add the pieces', why: 'Every piece uses the same mass. Work out each Q separately, then add them for the total heat.', svg: axes + refs + curve() + ends, eq: eq.concat(geo.length > 1 ? ['Q_total = Q₁ + Q₂ + …'] : []) });
  if (power) steps.push({ title: 'A heater supplies energy at a steady rate', why: 'Power is energy per second, so the time is the total heat divided by the power.', svg: axes + refs + curve() + ends, eq: ['Q = P t', 't = Q / P'] });
  // numbers: when the mass is given
  const nums = []; const m = numOf(o, 'm', NaN), c = numOf(o, 'c', NaN);
  if (m === m) {
    let tot = 0;
    geo.filter((p) => !only || p.id === only).forEach((p) => { let Q; if (p.kind === 'phase') Q = m * HEAT[p.L]; else { const cc = p.c === 'ice' ? HEAT.cice : p.c === 'water' ? HEAT.cw : p.c === 'steam' ? numOf(o, 'csteam', 2010) : c; Q = m * cc * (p.t2 - p.t1); } tot += Q; nums.push(`${p.id}: Q = ${f3(Q)} J`); });
    if (geo.length > 1 && !only) nums.push(`total Q = ${f3(tot)} J`); if (power && !only) nums.push(`t = ${f3(tot / parseFloat(power))} s`);
  }
  return { steps, numbers: nums.length ? nums : undefined, geo };
}

// ===================== mix: bodies that share heat =====================
// mix obj=copper,0.25,180 obj=water,0.60,20  [solve=tf]   | mix type=flow th=80 tc=20
export const CTAB = { water: 4186, copper: 385, aluminum: 910, ice: 2090, steel: 450 };
function mixSteps(o) {
  const steps = [];
  if (one(o, 'type') === 'flow') {
    const hot = rect(30, 90, 100, 80, '#f2b79a', INK, 2.4, 8), cold = rect(210, 90, 100, 80, '#b9d6ee', INK, 2.4, 8);
    const pic = hot + cold + text(80, 136, 'hot', INK, 15) + text(260, 136, 'cold', INK, 15);
    steps.push({ title: 'Two objects touch', why: 'One is hotter than the other. Touching lets energy pass between their atoms.', svg: pic });
    steps.push({ title: 'Heat flows from hot to cold', why: 'The direction of heat flow is set by the temperature difference: always from the higher temperature to the lower. Size, mass or amount of energy stored does not decide it.', svg: pic + arr(134, 130, 206, 130, COL.hot, 'Q', { w: 4, fs: 16, ly: -22 }) });
    steps.push({ title: 'Until the temperatures match', why: 'The flow stops when both are at the same temperature (thermal equilibrium).', svg: rect(110, 90, 120, 80, '#d8c8e0', INK, 2.4, 8) + text(170, 136, 'same T', INK, 15), eq: ['Q flows from T_hot to T_cold', 'no net flow when T_hot = T_cold'] });
    return { steps };
  }
  const objs = (o.obj || []).map((s) => { const [n, m, T] = s.split(','); return { n, m, T }; });
  const cup = `<path d="M 80 70 V 200 Q 80 214 94 214 H 246 Q 260 214 260 200 V 70" fill="none" stroke="${INK}" stroke-width="3"/>` + text(170, 58, 'insulated container', MUT, 12) + `<rect x="82" y="104" width="176" height="108" fill="${WATER}" fill-opacity=".5"/>`;
  const nb = objs.length, bw = nb > 2 ? 48 : 60, gp = (170 - nb * bw) / (nb + 1), bx = (i) => 86 + gp + i * (bw + gp);
  const bodies = (fin) => objs.map((b, i) => { const x = bx(i), hot = !fin && parseFloat(b.T) > 60; return rect(x, 134, bw, 56, fin ? '#d8c8e0' : /ice/.test(b.n) ? '#e6f4fa' : /water/.test(b.n) ? '#bcd7ea' : hot ? '#f2b79a' : '#d9b48a', INK, 2.2, 6) + text(x + bw / 2, 160, b.n, INK, 11) + text(x + bw / 2, 176, fin ? 'T_f' : `${b.T === '?' ? '?' : b.T + ' °C'}`, fin ? COL.f : INK, 12) + text(x + bw / 2, 206, b.m === '?' ? '' : `${b.m} kg`, MUT, 11); }).join('');
  steps.push({ title: 'Put everything in one insulated container', why: 'Nothing leaks to the outside, so any heat one body loses is gained by another. Label each body with its mass and starting temperature.', svg: cup + bodies(false) });
  steps.push({ title: 'Who gives, who takes', why: 'The hotter body gives heat (its temperature falls) and the colder bodies take it (their temperatures rise). Ice also takes heat to melt before it warms.', svg: cup + bodies(false) + objs.map((b, i) => { const x = bx(i) + bw / 2, hot = parseFloat(b.T) > (objs.length > 1 ? Math.min(...objs.map((q) => parseFloat(q.T))) + 1 : 0); return hot ? arr(x, 128, x, 96, COL.hot, 'Q out', { w: 2.4, ly: -6 }) : arr(x, 96, x, 128, COL.N, 'Q in', { w: 2.4, ly: -34 }); }).join('') });
  steps.push({ title: 'One final temperature', why: 'Everything ends at the same temperature T_f. That single unknown appears in every term.', svg: cup + bodies(true) });
  const term = (b) => { const m = 'm', c = b.n === 'ice' ? 'c_ice' : b.n === 'water' ? 'c_w' : `c_${b.n}`; return b.n === 'ice' ? `m_ice L_f + m_ice c_w (T_f − 0)` : `m_${b.n} ${c} (T_f − ${b.T === '?' ? 'T_i' : b.T})`; };
  const eqs = ['Q_lost + Q_gained = 0  (total heat change is zero)', objs.map(term).join('  +  ') + '  =  0'];
  const numbers = [];
  if (one(o, 'solve') === 'tf') {
    // ice: m L + m c_w (Tf − 0) + Σ m c (Tf − T) = 0  →  Tf (Σ m c) = Σ m c T − m L
    let sumMC = 0, sumMCT = 0, lat = 0;
    objs.forEach((b) => { const m = parseFloat(b.m), T = parseFloat(b.T); if (b.n === 'ice') { sumMC += m * CTAB.water; lat += m * 334000; } else { sumMC += m * CTAB[b.n]; sumMCT += m * CTAB[b.n] * T; } });
    numbers.push(`T_f = ${f3((sumMCT - lat) / sumMC)} °C`);
  }
  steps.push({ title: 'Heat lost equals heat gained', why: 'Write m c (T_f − T_i) for each body (it comes out negative for the one that cools). Include m L for any ice that melts. The terms add to zero.', svg: cup + bodies(true), eq: eqs });
  return { steps, numbers: numbers.length ? numbers : undefined };
}

// ===================== cyl: a gas before and after =====================
// cyl law=combined|ideal|rigid|charles|boyle|first  s1=1.50×10⁵_Pa,0.650_m³,22_°C  s2=?,0.420_m³,148_°C  vr=0.646   (q= w= for first)
function cylSteps(o) {
  const law = one(o, 'law', 'combined'), steps = [];
  const vr = numOf(o, 'vr', 1), two = !!o.s2, v1 = vr > 1 ? 1 / vr : 1, v2 = vr > 1 ? 1 : vr;   // the bigger volume fills the cylinder
  const cyl = (x, v, label, hot, extra = '') => {
    const top = 64, bot = 200, w = 90, ph = top + (1 - Math.min(1, v)) * 80 + 8, fill = hot ? '#f2b79a' : '#bcd7ea';
    return `<rect x="${x}" y="${ph}" width="${w}" height="${bot - ph}" fill="${fill}" fill-opacity=".8"/>` + `<path d="M ${x} ${top} V ${bot} H ${x + w} V ${top}" fill="none" stroke="${INK}" stroke-width="2.8"/>`
      + rect(x - 4, ph - 8, w + 8, 8, '#8a8f98', INK, 2) + line(x + w / 2, ph - 8, x + w / 2, ph - 30, 3, INK) + rect(x + w / 2 - 14, ph - 36, 28, 7, '#8a8f98', INK, 1.6) + extra
      + [0, 1, 2, 3, 4, 5].map((i) => dot(x + 14 + (i % 3) * 30, ph + 22 + Math.floor(i / 3) * 40 * (1 - 0.3 * (1 - v)), COL.gas, 3.2)).join('');
  };
  const lbl = (x, s) => { const [p, v, t] = String(s).split(','), rows = [['p', p], ['V', v], ['T', t]].filter(([, val]) => val && val !== '-'); return rows.map(([k, val], i) => text(x + 45, 218 + i * 13, `${k} = ${lab(val)}`, val === '?' ? COL.W : INK, 11)).join(''); };
  if (law === 'first') {
    const q = one(o, 'q', 'Q'), w = one(o, 'w', 'W');
    const pic = cyl(125, 0.8, '', false) + arr(60, 170, 120, 170, COL.hot, `Q ${lab(q)}`, { w: 3, ly: -18, lx: -14 }) + arr(170, 70, 170, 34, COL.F, `W ${lab(w)}`, { w: 3, lx: 36, ly: 8 });
    steps.push({ title: 'The gas and the piston', why: 'Heat Q flows into the gas from outside and the gas pushes the piston out, doing work W on its surroundings.', svg: pic });
    steps.push({ title: 'Count energy in and out', why: 'Heat added raises the gas’s internal energy. Work done BY the gas takes energy away. What is left is the change ΔU.', svg: pic, eq: ['ΔU = Q − W', 'Q > 0: heat into the gas;  W > 0: work done by the gas'] });
    return { steps };
  }
  const hot2 = law === 'combined' || law === 'rigid' || law === 'charles';
  steps.push({ title: two ? 'Before and after' : 'The gas', why: two ? 'Draw the gas in its starting state and its final state. A piston changes the volume V; heating or cooling changes the temperature T; the pressure p follows.' : 'A fixed amount of gas fills the container. Its pressure, volume and temperature are tied together.', svg: cyl(two ? 40 : 125, v1, '', false) + (two ? cyl(210, v2, '', hot2) + arr(150, 140, 200, 140, MUT, null, { w: 2.2 }) : '') + (one(o, 's1') ? lbl(two ? 40 : 125, one(o, 's1')) : '') + (two ? lbl(210, one(o, 's2')) : '') });
  const k = /°C/.test(String(one(o, 's1', '')) + String(one(o, 's2', '')));
  if (k) steps.push({ title: 'Temperatures must be in kelvin', why: 'The gas laws count from absolute zero. Add 273.15 to every Celsius temperature before using them (and subtract at the end if you want °C back).', svg: `<rect x="40" y="70" width="110" height="50" rx="8" fill="${CARD}" stroke="${INK}" stroke-width="2"/>` + text(95, 102, 'T (°C)', INK, 16) + arr(154, 95, 186, 95, MUT, null, { w: 2 }) + text(170, 84, '+273.15', MUT, 10) + `<rect x="190" y="70" width="110" height="50" rx="8" fill="${GOLD}" stroke="${INK}" stroke-width="2"/>` + text(245, 102, 'T (K)', INK, 16) });
  const E = { combined: ['p₁ V₁ / T₁ = p₂ V₂ / T₂', 'solve for the unknown, e.g.  p₂ = p₁ (V₁/V₂) (T₂/T₁)'], ideal: ['p V = n R T', 'R = 8.314 J/(mol·K); p in Pa, V in m³, T in K'], rigid: ['V is fixed, so  p₁ / T₁ = p₂ / T₂', 'p₂ = p₁ (T₂ / T₁)   (kelvin; gauge pressure needs + 1 atm first)'], charles: ['p is fixed, so  V₁ / T₁ = V₂ / T₂', 'T₂ = T₁ (V₂ / V₁)'], boyle: ['T is fixed, so  p₁ V₁ = p₂ V₂'] };
  steps.push({ title: 'Which things change?', why: { combined: 'Pressure, volume and temperature all change, so use the combined gas law: the ratio pV/T stays the same for a fixed amount of gas.', ideal: 'You know three of p, V, n, T and want the fourth. Use the ideal gas law, with temperature in kelvin.', rigid: 'A rigid container keeps V fixed, so only p and T change together.', charles: 'Constant pressure means only V and T change together.', boyle: 'Constant temperature means only p and V change, in opposite directions.' }[law] || '', svg: cyl(two ? 40 : 125, v1, '', false) + (two ? cyl(210, v2, '', hot2) + arr(150, 140, 200, 140, MUT, null, { w: 2.2 }) : ''), eq: E[law] });
  return { steps };
}

// ===================== pv: a p–V graph =====================
// pv proc=isobaric|isothermal|adiabatic|isochoric|line|general dir=expand|compress
function pvSteps(o) {
  const proc = one(o, 'proc', 'isothermal'), comp = one(o, 'dir', 'expand') === 'compress', steps = [];
  const X = scaler(0, 3.4, 60, 306), Y = scaler(0, 3.4, 210, 26);
  const axes = arr(56, 214, 314, 214, INK, 'V', { w: 2, fs: 14, lx: 0, ly: -10 }) + arr(56, 214, 56, 16, INK, 'p', { w: 2, fs: 14, lx: 8 });
  const g = 1.4, pts = { isobaric: [[1, 2], [2.6, 2]], isothermal: [[1, 2.4], [2.4, 2.4 / 2.4]], adiabatic: [[1, 2.4], [2.4, 2.4 / Math.pow(2.4, g)]], isochoric: [[1.6, 0.9], [1.6, 2.6]], line: [[0.8, 1.2], [2.6, 3]], general: [[0.9, 2.5], [2.6, 1.0]] }[proc];
  let [A, B] = pts; if (comp) [A, B] = [B, A];
  const curve = (f, a, b, c = COL.N, w = 3.4, d = '') => { const q = []; for (let i = 0; i <= 40; i++) { const v = a + (b - a) * i / 40; q.push(`${P(X(v))},${P(Y(f(v)))}`); } return `<polyline points="${q.join(' ')}" fill="none" stroke="${c}" stroke-width="${w}" ${d}/>`; };
  const k = A[0] * A[1];
  const F = { isobaric: () => A[1], isothermal: (v) => k / v, adiabatic: (v) => A[1] * Math.pow(A[0] / v, g), line: (v) => A[1] + (B[1] - A[1]) * (v - A[0]) / (B[0] - A[0]) }[proc];
  let path, area = '';
  const lo = Math.min(A[0], B[0]), hi = Math.max(A[0], B[0]);
  if (proc === 'isochoric') path = line(X(A[0]), Y(A[1]), X(B[0]), Y(B[1]), 3.4, COL.N);
  else if (proc === 'general') { const q = []; for (let i = 0; i <= 40; i++) { const t = i / 40, v = A[0] + (B[0] - A[0]) * t, p = A[1] + (B[1] - A[1]) * (1 - Math.pow(1 - t, 2.2)); q.push([v, p]); } path = `<polyline points="${q.map(([v, p]) => `${P(X(v))},${P(Y(p))}`).join(' ')}" fill="none" stroke="${COL.N}" stroke-width="3.4"/>`; area = `<polygon points="${q.map(([v, p]) => `${P(X(v))},${P(Y(p))}`).join(' ')} ${P(X(B[0]))},${P(Y(0))} ${P(X(A[0]))},${P(Y(0))}" fill="${COL.F}" fill-opacity=".25"/>`; }
  else { path = curve(F, A[0], B[0]); const q = []; for (let i = 0; i <= 40; i++) { const v = A[0] + (B[0] - A[0]) * i / 40; q.push(`${P(X(v))},${P(Y(F(v)))}`); } area = `<polygon points="${q.join(' ')} ${P(X(B[0]))},${P(Y(0))} ${P(X(A[0]))},${P(Y(0))}" fill="${COL.F}" fill-opacity=".25"/>`; }
  if (proc === 'isochoric') area = '';
  const states = dot(X(A[0]), Y(A[1]), INK, 5) + text(X(A[0]) - 12, Y(A[1]) - 8, 'A', INK, 14) + dot(X(B[0]), Y(B[1]), INK, 5) + text(X(B[0]) + 12, Y(B[1]) - 8, 'B', INK, 14);
  const iso = proc === 'adiabatic' ? curve((v) => k / v, lo - 0.2 > 0.3 ? lo - 0.2 : lo, hi + 0.1, MUT, 2, 'stroke-dasharray="5 4"') + text(X(hi) + 4, Y(k / hi) - 6, 'isotherm', MUT, 11, 'start') : '';
  steps.push({ title: 'Axes', why: 'Volume goes along the bottom and pressure up the side. Each point on the graph is one state of the gas.', svg: axes });
  steps.push({ title: 'Mark the two states', why: `Point A is where the gas starts and B is where it ends. The volume ${comp ? 'decreases (it is squeezed)' : 'increases (it expands)'} from A to B${proc === 'isochoric' ? '' : ''}.`, svg: axes + states });
  const WHY = { isobaric: 'Constant pressure: a horizontal line.', isothermal: 'Constant temperature: pV stays the same, so p falls as V rises along a hyperbola.', adiabatic: 'No heat in or out: the gas drops faster than an isotherm because its temperature falls too as it expands.', isochoric: 'Constant volume: a vertical line.', line: 'A straight line on the graph.', general: 'Any curve joining the two states.' };
  steps.push({ title: 'The path', why: WHY[proc] + (comp ? ' Going from the larger volume to the smaller means compression.' : ''), svg: axes + iso + path + states });
  steps.push({ title: 'Area is work', why: proc === 'isochoric' ? 'The volume does not change, so the area under the path is zero: no work is done.' : `The area under the path is the work done by the gas. ${comp ? 'Volume decreases here, so the gas has work done ON it (W is negative).' : 'The volume increases, so the gas does positive work.'}`, svg: axes + iso + area + path + states });
  const EQ = { isobaric: ['W = p ΔV', 'ΔU = Q − W'], isothermal: ['T constant so ΔU = 0, hence  Q = W', 'W = n R T ln(V_B / V_A) = p_A V_A ln(V_B / V_A)', 'p_A V_A = p_B V_B'], adiabatic: ['Q = 0, so  ΔU = −W', 'p V^γ = constant  and  T V^(γ−1) = constant', comp ? 'compression: W on the gas, so the gas heats up' : 'expansion: the gas does work and cools'], isochoric: ['W = 0, so  ΔU = Q', 'p / T = constant'], line: ['W = area of the trapezoid = ½ (p_A + p_B) ΔV'], general: ['W = area under the curve (the sign follows ΔV)', 'ΔU = Q − W'] }[proc];
  steps.push({ title: 'The equations', why: 'Match the process to its rule. Always check the sign of the work against the direction of the volume change.', svg: axes + iso + area + path + states, eq: EQ });
  return { steps };
}

export function buildThermo(o) {
  switch (o.kind) {
    case 'tank': return tankSteps(o);
    case 'buoy': return buoySteps(o);
    case 'pipe': return pipeSteps(o);
    case 'hyd': return hydSteps(o);
    case 'heat': return heatSteps(o);
    case 'mix': return mixSteps(o);
    case 'cyl': return cylSteps(o);
    case 'pv': return pvSteps(o);
    default: return null;
  }
}

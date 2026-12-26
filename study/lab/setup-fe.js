// Pictures for the FE Chemical chapters (Phase 1): one small stepped drawing per exam area.
// A card asks for one with a line like:   *Setup:* fe pic=pump | Lifting water to a roof tank
// Same shape as the physics scenes: each function returns steps {title, why, svg, eq}. No DOM, so node can test it.
import { INK, MUT, LINE, CARD, COL, P, line, dash, text, rect, circ, dot, arr, scaler, one } from './setup-draw.js';

const WATER = '#a9d3ea', SALT = '#7fb2cf', WARM = '#f2b8a0';
const small = (x, y, s, c = MUT, a = 'middle') => text(x, y, s, c, 12, a);
const box = (x, y, w, h, s, fill = CARD) => rect(x, y, w, h, fill, INK, 2.4, 6) + text(x + w / 2, y + h / 2 + 5, s, INK, 13);
const poly = (pts, c = COL.N, w = 3.2, ex = '') => `<polyline points="${pts.map(([x, y]) => `${P(x)},${P(y)}`).join(' ')}" fill="none" stroke="${c}" stroke-width="${w}" ${ex}/>`;
const area = (pts, c, o = 0.3) => `<polygon points="${pts.map(([x, y]) => `${P(x)},${P(y)}`).join(' ')}" fill="${c}" fill-opacity="${o}"/>`;
const curve = (f, a, b, n = 50) => Array.from({ length: n + 1 }, (_, i) => f(a + (b - a) * i / n));
const axes = (xl, yl) => arr(46, 208, 322, 208, INK, null, { w: 2 }) + arr(46, 208, 46, 18, INK, null, { w: 2 }) + small(318, 226, xl, INK, 'end') + small(54, 20, yl, INK, 'start');

// ---------- 3 · balances ----------
function balance() {
  const b = box(120, 85, 100, 70, 'machine');
  const feed = arr(20, 120, 114, 120, COL.N, null) + small(62, 108, 'seawater');
  const outs = arr(224, 102, 312, 60, COL.F, null) + small(270, 48, 'fresh water') + arr(224, 138, 312, 180, COL.W, null) + small(270, 200, 'brine');
  const edge = rect(104, 70, 132, 100, 'none', MUT, 1.6, 8, 'stroke-dasharray="5 4"');
  return [
    { title: 'Draw the box', why: 'The dashed line is the boundary. You don’t need to know what happens inside it. You only care about what crosses it.', svg: b + edge + feed + outs, eq: ['in = out   (steady, no reaction)'] },
    { title: 'Count everything', why: 'Write each stream’s total. One of them is unknown, and the balance gives it to you.', svg: b + edge + feed + outs + text(62, 140, '1,000', COL.N) + text(306, 92, '400', COL.F) + text(306, 158, '?', COL.W, 16), eq: ['1,000 = 400 + brine', 'brine = 600 kg/h'] },
    { title: 'Count only the salt', why: 'Now follow one ingredient. The fresh water carries none, so every bit of the salt leaves in the brine.', svg: b + edge + feed + outs + text(62, 140, '35 salt', COL.N) + text(306, 92, '0 salt', COL.F) + text(300, 158, '35 salt', COL.W), eq: ['salt in = salt out', '35 = 0 + 35 kg/h'] },
  ];
}
// ---------- 4 · thermodynamics ----------
function fridge() {
  const cold = box(18, 85, 92, 70, 'cold box', '#d5e8f3'), room = box(230, 85, 92, 70, 'warm room', '#f7ddd0');
  const mach = circ(170, 120, 30) + text(170, 125, 'fridge', INK, 13);
  const qc = arr(114, 120, 137, 120, COL.cold, null) + small(125, 76, '300 W', COL.cold), w = arr(170, 208, 170, 154, COL.f, null) + small(170, 226, '100 W of electricity', COL.f), qh = arr(203, 120, 226, 120, COL.hot, null) + small(214, 76, '400 W', COL.hot);
  return [
    { title: 'By itself, heat only goes downhill', why: 'Heat leaks from the warm room into the cold box, all day. Nobody has to push it.', svg: cold + room + arr(222, 120, 118, 120, COL.hot, null) + small(170, 106, 'leaks in', COL.hot), eq: ['hot → cold: free'] },
    { title: 'Carry it back, and pay', why: 'The fridge picks up that heat and moves it back uphill to the room. It needs work to do that, which comes from the plug.', svg: cold + room + mach + qc + w, eq: ['cold → hot: costs work'] },
    { title: 'Count the energy', why: 'Everything that enters the fridge must leave it. So the room gets the heat from the box and the electricity as well.', svg: cold + room + mach + qc + w + qh, eq: ['300 + 100 = 400 W'] },
  ];
}
// ---------- 5 · fluids ----------
function pump() {
  const ground = line(16, 214, 324, 214, 2, MUT);
  const low = rect(24, 172, 74, 42, CARD) + rect(25.5, 184, 71, 28.5, WATER, 'none', 0), build = rect(234, 92, 78, 122, LINE, INK, 2, 0, 'fill-opacity=".35"');
  const top = rect(244, 54, 58, 38, CARD) + rect(245.5, 66, 55, 24.5, WATER, 'none', 0);
  const pipe = `<path d="M98 200 H176 V38 H272 V54" fill="none" stroke="${COL.N}" stroke-width="5" stroke-linejoin="round"/>`;
  const p = circ(138, 200, 14, CARD, COL.f, 3) + text(138, 205, 'P', COL.f, 14);
  const h = arr(192, 206, 192, 62, MUT, null, { w: 1.6 }) + arr(192, 62, 192, 206, MUT, null, { w: 1.6 }) + text(198, 138, '20 m', INK, 13, 'start');
  const all = ground + low + build + top + pipe + p;
  return [
    { title: 'The parts', why: 'A tank on the ground, a pump (P), a pipe, and a tank on the roof.', svg: all, eq: ['5 liters every second'] },
    { title: 'The climb', why: 'Every kilogram of water has to be lifted 20 m. That costs the same energy no matter what path the pipe takes.', svg: all + h, eq: ['power = density × g × flow × height'] },
    { title: 'What friction adds', why: 'Water rubs along the pipe walls. Engineers write that loss as extra meters to climb. A narrow, long or rough pipe adds more.', svg: all + h + [70, 104, 138, 170].map((y) => line(167, y, 172, y + 7, 2, COL.W) + line(185, y, 180, y + 7, 2, COL.W)).join('') + small(160, 128, 'rubbing', COL.W, 'end'), eq: ['total head = 20 m + friction head'] },
  ];
}
// ---------- 6 · heat transfer ----------
function wall() {
  const w = rect(130, 40, 80, 160, '#f3e2b8'), names = small(66, 34, 'inside') + small(274, 34, 'outside') + small(170, 220, 'foam');
  const t1 = text(66, 76, '20 °C', COL.hot), t2 = text(274, 176, '−5 °C', COL.cold);
  const prof = line(24, 86, 130, 86, 3.2, COL.hot) + line(130, 86, 210, 156, 3.2, COL.f) + line(210, 156, 316, 156, 3.2, COL.cold);
  return [
    { title: 'Two sides', why: 'The room is warm and the street is cold. The wall stands between them.', svg: w + names + t1 + t2, eq: ['difference = 25 degrees'] },
    { title: 'The temperature slides down', why: 'Inside the foam, the temperature drops steadily from one face to the other. A steeper slide means faster heat.', svg: w + names + t1 + t2 + prof, eq: ['slope = difference ÷ thickness'] },
    { title: 'Heat goes down the slope', why: 'More area or a better conductor lets more through. A thicker wall lets less through.', svg: w + names + t1 + t2 + prof + arr(92, 178, 250, 178, COL.W, null, { w: 4, h: 10 }) + small(170, 194, 'heat', COL.W), eq: ['heat = k × area × difference ÷ thickness'] },
  ];
}
// ---------- 7 · separations ----------
function column() {
  const shell = rect(130, 30, 70, 180, CARD, INK, 2.4, 14), trays = [62, 86, 110, 134, 158, 182].map((y) => line(134, y, 196, y, 2, MUT)).join('');
  const feed = arr(56, 122, 126, 122, COL.gas, null) + small(74, 110, 'the mix', COL.gas), top = arr(204, 44, 272, 44, COL.F, null) + small(240, 32, 'easy one', COL.F), bot = arr(204, 198, 272, 198, COL.W, null) + small(244, 218, 'stubborn one', COL.W);
  const up = arr(150, 178, 150, 68, COL.hot, null, { w: 2.2 }), dn = arr(181, 68, 181, 178, COL.cold, null, { w: 2.2 });
  const heat = arr(165, 238, 165, 214, COL.hot, null) + small(154, 234, 'heat', COL.hot, 'end');
  // the x-y staircase, drawn from a constant relative volatility of 2.5 (benzene and toluene at 90 °C: 136 ÷ 54)
  const a = 2.5, X = scaler(0, 1, 66, 266), Y = scaler(0, 1, 206, 26), y = (x) => a * x / (1 + (a - 1) * x), inv = (v) => v / (a - (a - 1) * v);
  const pts = []; let x = 0.95, v = 0.95, n = 0; pts.push([X(x), Y(v)]);
  while (x > 0.08 && n < 12) { x = inv(v); pts.push([X(x), Y(v)]); v = x; pts.push([X(x), Y(v)]); n++; }
  const eqd = rect(66, 26, 200, 180, 'none', INK, 2) + line(66, 206, 266, 26, 1.8, MUT) + poly(curve((q) => [X(q), Y(y(q))], 0, 1), COL.N, 3) + small(166, 226, 'in the liquid →') + small(276, 60, 'in the', MUT, 'start') + small(276, 76, 'vapor', MUT, 'start');
  return [
    { title: 'A tower with shelves', why: 'The mix enters in the middle and is boiled from below. The easy one (benzene) ends up at the top, the stubborn one (toluene) at the bottom.', svg: shell + trays + feed + top + bot + heat, eq: ['feed = top + bottom   (a balance!)'] },
    { title: 'Up and down, shelf by shelf', why: 'Vapor climbs and liquid falls. On every shelf (a tray) they meet and trade. Each trade makes the vapor a little richer in the easy one.', svg: shell + trays + feed + top + bot + heat + up + dn, eq: ['one tray = one small step of purity'] },
    { title: 'The same thing as a staircase', why: 'The curve shows the vapor you get from each liquid. Each stair is one ideal tray. Count the stairs and you know how many trays the tower needs, at the very least.', svg: eqd + poly(pts, COL.W, 2.4), eq: [`stairs drawn here: ${n}`] },
  ];
}
// ---------- 8 · reactors ----------
function reactors() {
  const tank = `<path d="M36 70 V170 H130 V70" fill="none" stroke="${INK}" stroke-width="2.6"/>` + rect(37.5, 88, 91, 80.5, SALT, 'none', 0, 0, 'fill-opacity=".35"') + line(83, 48, 83, 138, 2.6) + line(64, 138, 102, 138, 4) + arr(8, 60, 48, 84, COL.N, null, { w: 2.2 }) + arr(130, 150, 160, 150, COL.N, null, { w: 2.2 }) + small(83, 194, 'stirred tank (CSTR)', INK);
  const seg = [0.95, 0.68, 0.46, 0.3, 0.16].map((o, i) => rect(192 + i * 24, 108, 24, 28, SALT, 'none', 0, 0, `fill-opacity="${o}"`)).join('');
  const pipe = seg + rect(192, 108, 120, 28, 'none', INK, 2.6) + arr(168, 122, 190, 122, COL.N, null, { w: 2.2 }) + arr(314, 122, 336, 122, COL.N, null, { w: 2.2 }) + small(252, 160, 'pipe (PFR)', INK);
  const X = scaler(0, 1, 46, 306), Y = scaler(0, 1, 208, 40);
  const g = axes('along the reactor', 'pollutant') + poly(curve((s) => [X(s), Y(Math.pow(0.1, s))], 0, 1), COL.F) + line(X(0), Y(0.1), X(1), Y(0.1), 3.2, COL.W) + text(150, 100, 'pipe', COL.F, 13) + text(118, 184, 'tank: low all over', COL.W, 13);
  return [
    { title: 'Same reaction, two shapes', why: 'In the tank, everything is mixed, so it is one pale color all over. In the pipe, the water starts strong and gets paler as it moves.', svg: tank + pipe, eq: ['both must reach 90% gone'] },
    { title: 'How much is left, inside each', why: 'The pipe uses its high start, where the reaction is quick. The tank is stuck at the low end value everywhere, where the reaction is slow.', svg: g, eq: ['tank: 90 min', 'pipe: 23 min'] },
  ];
}
// ---------- 9 · chemistry and biology ----------
function fermenter() {
  const v = rect(115, 60, 110, 140, CARD, INK, 2.6, 18) + rect(117, 96, 106, 102, '#ecd9a0', 'none', 0, 16);
  const cells = [[140, 120], [170, 112], [198, 128], [150, 150], [182, 156], [206, 172], [138, 178], [168, 182]].map(([x, y]) => circ(x, y, 5, '#c98b2b', INK, 1.2)).join('');
  const sugar = arr(24, 84, 110, 84, COL.N, null) + small(60, 72, 'sugar'), gas = arr(170, 56, 170, 18, MUT, null) + small(180, 28, 'CO₂ gas', MUT, 'start'), eth = arr(230, 178, 316, 178, COL.F, null) + small(274, 166, 'ethanol');
  return [
    { title: 'A tank kept comfortable', why: 'The dots are yeast cells. They need warmth, food, and not too much acid. The tank’s job is to keep them happy.', svg: v + cells + sugar, eq: ['sugar goes in'] },
    { title: 'What comes out', why: 'The cells turn sugar into ethanol and carbon dioxide. The recipe is a chemical equation, so you can work out the most you could ever get.', svg: v + cells + sugar + gas + eth, eq: ['C₆H₁₂O₆ → 2 C₂H₅OH + 2 CO₂'] },
    { title: 'In kilograms', why: 'Molar masses turn the recipe into kilograms. In and out match, as in every balance.', svg: v + cells + sugar + gas + eth + text(60, 104, '100 kg', COL.N) + text(180, 46, '49 kg', MUT, 13, 'start') + text(274, 198, '51 kg', COL.F), eq: ['100 = 51 + 49'] },
  ];
}
// ---------- 10 · process design ----------
function drawings() {
  const ar = (x1, x2, y) => arr(x1, y, x2, y, INK, null, { w: 2 });
  const pump2 = (x, y) => circ(x, y, 13) + `<polygon points="${x - 5},${y - 7} ${x - 5},${y + 7} ${x + 8},${y}" fill="${INK}"/>`;
  const plant = pump2(62, 130) + ar(20, 48, 130) + ar(76, 106, 130) + rect(110, 90, 60, 80, CARD, INK, 2.4, 14) + text(140, 135, 'reactor', INK, 12) + ar(171, 226, 130) + rect(230, 46, 40, 160, CARD, INK, 2.4, 14) + [80, 110, 140, 170].map((y) => line(233, y, 267, y, 1.6, MUT)).join('') + arr(271, 60, 316, 60, INK, null, { w: 2 }) + arr(271, 192, 316, 192, INK, null, { w: 2 });
  const valve = (x, y) => `<polygon points="${x - 9},${y - 7} ${x - 9},${y + 7} ${x + 9},${y - 7} ${x + 9},${y + 7}" fill="${CARD}" stroke="${COL.W}" stroke-width="2"/>`;
  const bub = (x, y, s) => circ(x, y, 14, CARD, COL.N, 2) + text(x, y + 4, s, COL.N, 11);
  return [
    { title: '1. Block diagram', why: 'Just the big steps, in order. You could draw it on a napkin.', svg: box(14, 95, 84, 50, 'mix') + ar(100, 124, 120) + box(128, 95, 84, 50, 'react') + ar(214, 238, 120) + box(242, 95, 84, 50, 'separate'), eq: ['question: what happens?'] },
    { title: '2. Process flow diagram (PFD)', why: 'Now each box is real equipment: a pump, a reactor, a column. Each stream gets a flow, a temperature and a pressure.', svg: plant + small(198, 118, '80 °C', COL.hot) + small(30, 114, '10 t/h', COL.N), eq: ['question: how much, how hot?'] },
    { title: '3. Piping and instrumentation (P&ID)', why: 'The builder’s drawing. It adds every valve (the bow ties) and every sensor and controller (the circles). TIC means temperature indicator and controller.', svg: plant + valve(92, 130) + valve(198, 130) + bub(140, 50, 'TIC') + dash(140, 64, 140, 88, COL.N) + bub(204, 82, 'FI') + dash(204, 96, 204, 122, COL.N), eq: ['question: how do we build and run it?'] },
  ];
}
// ---------- 11 · math ----------
function decay() {
  const X = scaler(0, 40, 46, 306), Y = scaler(0, 100, 208, 40), f = (t) => 100 * Math.exp(-t / 10);
  const g = axes('minutes', '% of salt left') + [10, 20, 30].map((t) => line(X(t), 205, X(t), 211, 2) + small(X(t), 226, String(t))).join('') + small(40, Y(100) + 4, '100', MUT, 'end');
  const c = poly(curve((t) => [X(t), Y(f(t))], 0, 40));
  const tan = (t, d, col) => { const m = -f(t) / 10; return line(X(t - d), Y(f(t) - m * d), X(t + d), Y(f(t) + m * d), 2.6, col); };
  return [
    { title: 'The curve', why: 'All the salt is there at the start. It drops quickly, then more and more slowly.', svg: g + c, eq: ['left = e^(−t ÷ 10)'] },
    { title: 'The slope is the speed', why: 'A steep line means the salt is leaving fast. Early on it is steep. Later it is nearly flat. That steepness is the derivative.', svg: g + c + tan(3, 3, COL.W) + tan(25, 6, COL.W) + text(X(6) + 8, Y(82), 'fast', COL.W, 13, 'start') + text(X(26), Y(18), 'slow', COL.W, 13), eq: ['speed of change = −(amount left) ÷ 10'] },
    { title: 'Read off the answer', why: 'Find 10% on the side, go across to the curve, and go down to the time.', svg: g + c + dash(46, Y(10), X(23.03), Y(10), COL.F, 2) + dash(X(23.03), Y(10), X(23.03), 208, COL.F, 2) + dot(X(23.03), Y(10), COL.F, 5) + text(X(24), Y(24), '10% left at 23 min', COL.F, 13), eq: ['t = 10 × ln(10) = 23 min'] },
  ];
}
// ---------- 12 · statistics ----------
function bell() {
  const X = scaler(495, 509, 24, 316), f = (m, s) => (x) => [X(x), 200 - 105 * (2 / s) * Math.exp(-((x - m) ** 2) / (2 * s * s)) * 0.98];
  const base = line(20, 200, 320, 200, 2) + [498, 500, 502, 504, 506].map((v) => line(X(v), 197, X(v), 204, 2) + small(X(v), 219, String(v))).join('') + small(170, 238, 'mL in the bottle');
  const c = poly(curve(f(502, 2), 495, 509, 80));
  const tail = area([[X(495), 200], ...curve(f(502, 2), 495, 500), [X(500), 200]], COL.W, 0.45);
  return [
    { title: 'Most are near the middle', why: 'The curve is high where many bottles land. The middle is the average, 502 mL.', svg: base + c + dash(X(502), 200, X(502), 92, COL.F) + small(X(502), 82, 'average', COL.F), eq: ['mean = 502 mL'] },
    { title: 'One step to the side', why: 'σ is the usual distance from the middle. Here it is 2 mL. About 68% of the bottles are within one σ, from 500 to 504.', svg: base + area([[X(500), 200], ...curve(f(502, 2), 500, 504), [X(504), 200]], COL.N, 0.25) + c + small(X(502), 160, '68%', COL.N) + arr(X(502), 180, X(504), 180, COL.N, null, { w: 2 }) + arr(X(502), 180, X(500), 180, COL.N, null, { w: 2 }), eq: ['σ = 2 mL'] },
    { title: 'The short ones', why: 'The red tail is every bottle below 500 mL. The label promised 500, so these are the problem.', svg: base + tail + c + text(X(498.2), 150, '16%', COL.W, 14), eq: ['z = (500 − 502) ÷ 2 = −1'] },
  ];
}
// ---------- 13 · circuits ----------
function circuit() {
  const zig = (x, y) => poly([[x, y], [x, y + 8], [x - 8, y + 13], [x + 8, y + 23], [x - 8, y + 33], [x + 8, y + 43], [x, y + 48], [x, y + 56]], COL.hot, 2.8);
  const src = circ(60, 125, 22) + text(60, 130, '120 V', INK, 11), w = (d) => `<path d="${d}" fill="none" stroke="${INK}" stroke-width="2.4"/>`;
  const one1 = w('M60 103 V50 H190 V97') + w('M190 153 V200 H60 V147') + zig(190, 97) + src;
  const two = w('M190 50 H280 V97') + w('M280 153 V200 H190') + zig(280, 97);
  const flow = (x, s) => arr(x, 50, x + 34, 50, COL.N, null) + text(x + 16, 38, s, COL.N, 13);
  return [
    { title: 'A loop', why: 'The outlet pushes charge around the loop. The zigzag is the heater: it resists the flow and gets hot.', svg: one1 + small(206, 130, 'heater', COL.hot, 'start'), eq: ['push = flow × resistance', 'V = I × R'] },
    { title: 'How much flows?', why: 'The heater’s label gives its power. Divide by the voltage and you have the current.', svg: one1 + small(206, 130, '1,200 W', COL.hot, 'start') + flow(104, '10 A'), eq: ['I = 1,200 ÷ 120 = 10 A'] },
    { title: 'Two side by side', why: 'Each heater touches both sides of the outlet, so each gets the full push. The shared wire carries both flows.', svg: one1 + two + flow(104, '20 A') + small(174, 130, '10 A', COL.N, 'end') + small(264, 130, '10 A', COL.N, 'end'), eq: ['10 + 10 = 20 A   (breaker: 15 A)'] },
  ];
}
// ---------- 14 · materials ----------
function stress() {
  const g = axes('stretch (strain)', 'pull (stress)');
  const el = [[46, 208], [92, 88]], pl = [[92, 88], [104, 82], [130, 82], [170, 62], [215, 52], [250, 60], [280, 82]];
  const yd = dot(92, 88, COL.f, 5), br = line(273, 75, 287, 89, 3, COL.W) + line(287, 75, 273, 89, 3, COL.W);
  return [
    { title: 'Springy at first', why: 'On this straight part, the rod stretches a little and springs back when you let go. A steeper line means a stiffer material.', svg: g + poly(el, COL.F, 4) + text(100, 150, 'springs back', COL.F, 13, 'start'), eq: ['stress = E × strain'] },
    { title: 'The line you don’t cross', why: 'At the yield point the rod stops springing back. Pull past it and it stays longer for good.', svg: g + poly(el, COL.F, 4) + poly(pl.slice(0, 5), COL.N, 4) + yd + text(84, 76, 'yield', COL.f, 13, 'end') + text(170, 110, 'stays stretched', COL.N, 13), eq: ['keep stress below the yield strength'] },
    { title: 'Then it breaks', why: 'Steel warns you by stretching first. That is called ductile. Glass has almost none of this second part, so it just snaps: brittle.', svg: g + poly(el, COL.F, 4) + poly(pl, COL.N, 4) + yd + br + text(280, 108, 'breaks', COL.W, 13) + text(84, 76, 'yield', COL.f, 13, 'end'), eq: ['safety factor = yield ÷ your stress'] },
  ];
}
// ---------- 15 · economics ----------
function cash() {
  const X = (y) => 40 + y * 52, base = line(30, 110, 316, 110, 2.4) + [0, 1, 2, 3, 4, 5].map((y) => line(X(y), 106, X(y), 114, 2) + (y ? small(X(y), 130, `yr ${y}`) : '')).join('') + small(X(0), 224, 'today');
  const pay = arr(X(0), 112, X(0), 206, COL.W, null, { w: 4 }) + text(X(0) + 12, 196, '−$5,000', COL.W, 13, 'start');
  const save = [1, 2, 3, 4, 5].map((y) => arr(X(y), 108, X(y), 66, COL.F, null, { w: 3 })).join('');
  const v = [1, 2, 3, 4, 5].map((y) => 1500 / Math.pow(1.08, y));
  return [
    { title: 'Draw it on a time line', why: 'Money out points down. Money in points up. You pay once, today, and then save the same amount at the end of every year.', svg: base + pay + save + small(X(3), 56, '$1,500 each year', COL.F), eq: ['one payment, five savings'] },
    { title: 'Bring each one back to today', why: 'The further away a saving is, the less it is worth now. The solid part shows what each $1,500 is worth today at 8% interest.', svg: base + pay + [1, 2, 3, 4, 5].map((y, i) => rect(X(y) - 15, 110 - 60, 30, 60, 'none', COL.F, 1.4, 0, 'stroke-dasharray="3 3"') + rect(X(y) - 15, 110 - 60 * v[i] / 1500, 30, 60 * v[i] / 1500, COL.F, 'none', 0, 0, 'fill-opacity=".45"') + small(X(y), 42, `$${Math.round(v[i]).toLocaleString('en-US')}`, COL.F)).join(''), eq: ['today = later ÷ 1.08^years'] },
    { title: 'Add them up', why: 'The five shrunken savings add to $5,989. The table factor does this whole step for you in one multiplication.', svg: base + pay + arr(X(0) - 12, 108, X(0) - 12, 16, COL.F, null, { w: 4 }) + text(X(0) + 4, 30, '+$5,989', COL.F, 13, 'start') + text(210, 180, 'ahead by $989', INK, 15), eq: ['5,989 − 5,000 = +989'] },
  ];
}
// ---------- 16 · control ----------
function loop() {
  const tank = rect(196, 120, 84, 84, CARD, INK, 2.6, 8) + rect(197.5, 146, 81, 56.5, WARM, 'none', 0, 6) + text(238, 180, 'tank', INK, 13);
  const steam = line(20, 176, 192, 176, 4, COL.hot) + arr(170, 176, 194, 176, COL.hot, null, { w: 4 }) + small(44, 196, 'steam', COL.hot);
  const valve = `<polygon points="88,164 88,188 116,164 116,188" fill="${CARD}" stroke="${INK}" stroke-width="2.4"/>` + small(102, 206, 'valve', INK);
  const sens = circ(300, 96, 17, CARD, COL.N, 2.4) + text(300, 100, 'look', COL.N, 11) + dash(292, 112, 268, 146, COL.N, 2);
  const ctl = rect(140, 40, 92, 40, CARD, COL.F, 2.4, 6) + text(186, 65, 'compare', COL.F, 13);
  const a = arr(290, 81, 236, 62, COL.N, null, { w: 2.2 }), b = `<path d="M140 60 H102" fill="none" stroke="${COL.W}" stroke-width="2.4"/>` + arr(102, 60, 102, 160, COL.W, null, { w: 2.4 }) + text(94, 116, 'act', COL.W, 13, 'end'), sp = arr(186, 12, 186, 37, COL.f, null, { w: 2.2 }) + small(196, 24, 'want 80 °C', COL.f, 'start');
  const all = tank + steam + valve;
  return [
    { title: 'The process', why: 'Steam heats the tank. The valve sets how much steam gets in. So the valve is the only thing we can turn.', svg: all, eq: ['more open → more steam → hotter'] },
    { title: 'Look and compare', why: 'A sensor reads the temperature. The controller compares it with what you want, and finds the error.', svg: all + sens + ctl + a + sp + small(312, 130, '75 °C', COL.N), eq: ['error = 80 − 75 = 5 degrees'] },
    { title: 'Act, then look again', why: 'The controller moves the valve. The tank warms, the sensor sees it, and the loop goes around again. A slow sensor or a slow tank means acting on old news.', svg: all + sens + ctl + a + sp + b + small(312, 130, '75 °C', COL.N), eq: ['valve = 50 + 2 × 5 = 60% open'] },
  ];
}
// ---------- 17 · safety ----------
function flame() {
  const X = scaler(0, 10, 30, 310), y = 110, h = 44;
  const scale = [0, 2, 4, 6, 8, 10].map((v) => line(X(v), y + h, X(v), y + h + 6, 2) + small(X(v), y + h + 20, String(v))).join('') + small(170, y + h + 40, '% hexane vapor in the air');
  const lean = rect(X(0), y, X(1.1) - X(0), h, '#cfe3d4', INK, 2), burn = rect(X(1.1), y, X(7.5) - X(1.1), h, '#f0a184', INK, 2), rich = rect(X(7.5), y, X(10) - X(7.5), h, '#ddd3ea', INK, 2);
  const lab = (b) => small(X(0.55), y - 26, 'too', COL.F) + small(X(0.55), y - 12, 'thin', COL.F) + (b ? text(X(4.3), y + 28, 'can burn', COL.W, 15) + small(X(8.75), y + 27, 'too rich', COL.gas) : '');
  return [
    { title: 'A little vapor: too thin', why: 'With very little hexane in the air, a flame can’t spread. There isn’t enough fuel.', svg: lean + rect(X(1.1), y, X(10) - X(1.1), h, 'none', INK, 2) + scale + lab(false), eq: ['below 1.1%: too thin to burn'] },
    { title: 'The dangerous middle', why: 'Between the two limits, one spark is enough. The lower limit is the one people watch, because a leak reaches it first.', svg: lean + burn + rich + scale + lab(true) + small(X(1.1) + 2, y - 12, '1.1', COL.W, 'start') + small(X(7.5), y - 12, '7.5', COL.W), eq: ['1.1% to 7.5%: can burn'] },
    { title: 'Stay far to the left', why: '“Too rich” is not safe either, since fresh air brings it back into the middle. So rooms are kept well below the lower limit, often with an alarm at a small part of it.', svg: lean + burn + rich + scale + lab(true) + dash(X(0.275), y, X(0.275), y + h + 4, INK, 2.4) + arr(X(1.7), 48, X(0.35), 76, INK, null, { w: 2 }) + small(X(1.8), 50, 'alarm somewhere here', INK, 'start'), eq: ['goal: far below the lower limit'] },
  ];
}
// ---------- 18 · solids ----------
function cubes() {
  const cube = (x, y, s, w = 2) => { const d = s * 0.4, pg = (p, f) => `<polygon points="${p.map((q) => q.map(P).join(',')).join(' ')}" fill="${f}" stroke="${INK}" stroke-width="${w}" stroke-linejoin="round"/>`;
    return pg([[x, y], [x + s, y], [x + s, y + s], [x, y + s]], '#e4cfa0') + pg([[x, y], [x + d, y - d], [x + s + d, y - d], [x + s, y]], '#f3e4c0') + pg([[x + s, y], [x + s + d, y - d], [x + s + d, y + s - d], [x + s, y + s]], '#cdb27a'); };
  const grid = (n, s, gap, x0, y0) => { let o = ''; for (let k = n - 1; k >= 0; k--) for (let r = n - 1; r >= 0; r--) for (let c = 0; c < n; c++) o += cube(x0 + c * (s + gap) + k * (s + gap) * 0.4, y0 + r * (s + gap) - k * (s + gap) * 0.4, s, n > 3 ? 1 : 1.8); return o; };
  return [
    { title: 'One cube', why: 'Six faces touch the air. Everything inside is hidden.', svg: cube(110, 95, 90), eq: ['surface: 1 ×'] },
    { title: 'Cut it in half, each way', why: 'Now there are 8 cubes, with the same total weight. Every cut opened two new faces that used to be hidden inside.', svg: grid(2, 45, 14, 96, 116), eq: ['pieces 2 times smaller', 'surface: 2 ×'] },
    { title: 'Keep cutting', why: 'With 64 cubes, the surface is 4 times what you started with. The rule is simple: pieces this many times smaller, surface that many times bigger.', svg: grid(4, 22, 9, 88, 104), eq: ['pieces 4 times smaller', 'surface: 4 ×'] },
  ];
}
// ---------- 19 · ethics ----------
function duties() {
  const st = (i, s, c, on) => `<g opacity="${on ? 1 : 0.25}">` + rect(60 + i * 0, 34 + i * 62, 220, 46, CARD, c, 3, 8) + text(170, 62 + i * 62, s, c, 14) + '</g>';
  const pic = (n) => st(0, '1. The public’s safety', COL.W, n >= 1) + st(1, '2. Your client or employer', COL.N, n >= 2) + st(2, '3. Yourself', COL.F, n >= 3);
  return [
    { title: 'First, the public', why: 'People who never signed anything and never met you, but who stand near what you built.', svg: pic(1), eq: ['safety, health, welfare'] },
    { title: 'Then, the people you work for', why: 'Be honest with them, keep their information private, and only take work you can do well.', svg: pic(2), eq: ['honest, private, competent'] },
    { title: 'Then, you', why: 'Your pay, your schedule and your friendships are real, but they come last when they clash with the other two.', svg: pic(3), eq: ['when two clash, the higher one wins'] },
  ];
}

const PICS = { balance, fridge, pump, wall, column, reactors, fermenter, drawings, decay, bell, circuit, stress, cash, loop, flame, cubes, duties };
export const FE_PICS = Object.keys(PICS);
export function buildFe(o) {
  if (o.kind !== 'fe') return null;
  const f = PICS[one(o, 'pic', '')];
  if (!f) throw new Error('I don’t have that picture yet.');
  return { steps: f(), note: 'Not to scale. The picture shows the idea.' };
}

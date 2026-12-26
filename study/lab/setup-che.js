// Pictures for the six chemical engineering subjects (balances, thermodynamics, fluids, heat, mass transfer, reactors).
// A card asks for one with a line like:   *Setup:* che pic=recycle | A reactor with a recycle
// Same shape as setup-fe.js: each function returns steps {title, why, svg, eq}. No DOM, so node can test it.
import { INK, MUT, LINE, CARD, COL, P, line, dash, text, rect, circ, dot, arr, scaler, one } from './setup-draw.js';

// ---------- small helpers ----------
const WATER = '#a9d3ea', SALT = '#7fb2cf', WARM = '#f2b8a0', SAND = '#f3e2b8';
const small = (x, y, s, c = MUT, a = 'middle') => text(x, y, s, c, 12, a);
const box = (x, y, w, h, s, fill = CARD) => rect(x, y, w, h, fill, INK, 2.4, 6) + text(x + w / 2, y + h / 2 + 5, s, INK, 13);
const points = (pts) => pts.map(([x, y]) => `${P(x)},${P(y)}`).join(' ');
const poly = (pts, c = COL.N, w = 3.2, ex = '') => `<polyline points="${points(pts)}" fill="none" stroke="${c}" stroke-width="${w}" ${ex}/>`;
const area = (pts, c, o = 0.3) => `<polygon points="${points(pts)}" fill="${c}" fill-opacity="${o}"/>`;
// Walks from a to b in small steps and asks f for the point at each step.
const curve = (f, a, b, n = 50) => Array.from({ length: n + 1 }, (_, i) => f(a + (b - a) * i / n));
const axes = (xl, yl) => arr(46, 208, 322, 208, INK, null, { w: 2 }) + arr(46, 208, 46, 18, INK, null, { w: 2 }) + small(318, 226, xl, INK, 'end') + small(54, 20, yl, INK, 'start');
const flow = (x1, y1, x2, y2, c = COL.N) => arr(x1, y1, x2, y2, c, null);
const thin = (x1, y1, x2, y2, c = INK) => arr(x1, y1, x2, y2, c, null, { w: 2 });
const border = (x, y, w, h, c = COL.W) => rect(x, y, w, h, 'none', c, 2, 8, 'stroke-dasharray="6 4"');
const dots = (list, r, fill) => list.map(([x, y]) => circ(x, y, r, fill, INK, 1.2)).join('');

// ================= Material and Energy Balances =================
function dof() {
  const drums = box(16, 40, 80, 56, '20%', '#e3eff6') + box(16, 150, 80, 56, '60%', SALT);
  const tank = box(210, 92, 110, 64, '35%', '#c3dcea');
  const pipes = flow(98, 68, 206, 112) + flow(98, 178, 206, 138);
  const names = text(152, 74, 'A = ?', COL.W, 15) + text(152, 186, 'B = ?', COL.W, 15);
  return [
    { title: 'Draw what you know', why: 'Two drums pour into one tank. The strengths are written on the drums and on the order.', svg: drums + tank + pipes + small(265, 176, '100 kg wanted'), eq: ['strength = share of alcohol'] },
    { title: 'Name what you don’t know', why: 'Give each unknown a letter. There are two: how much from each drum.', svg: drums + tank + pipes + names + small(265, 176, '100 kg wanted'), eq: ['unknowns: 2'] },
    { title: 'Count your facts', why: 'The total must be right, and the alcohol must be right. Two facts for two unknowns means nothing is left over.', svg: drums + tank + pipes + names + small(265, 176, '35 kg alcohol', COL.F), eq: ['A + B = 100', '0.20 A + 0.60 B = 35', '2 − 2 = 0 → solve it'] },
  ];
}
function recycle() {
  const mix = circ(76, 120, 12) + small(76, 152, 'mix');
  const units = mix + box(116, 94, 74, 52, 'reactor') + box(222, 94, 62, 52, 'split');
  const straight = flow(8, 120, 60, 120) + thin(90, 120, 113, 120) + thin(192, 120, 219, 120) + flow(286, 120, 334, 120, COL.F);
  const back = `<path d="M253 92 V44 H76 V100" fill="none" stroke="${COL.W}" stroke-width="3"/>` + thin(76, 88, 76, 105, COL.W) + small(164, 36, 'recycle: leftover A', COL.W);
  const all = units + straight + back;
  return [
    { title: 'The loop', why: 'Only a quarter of the A reacts in each pass. The splitter sends the rest back to the start.', svg: all + small(30, 108, 'fresh') + small(312, 108, 'product'), eq: ['25% reacts each pass'] },
    { title: 'Box 1: the whole plant', why: 'The recycle stays inside this box, so it is not in the balance. All the fresh A must end up as product.', svg: all + border(46, 18, 250, 150) + text(26, 144, '100', COL.N) + text(316, 144, '100', COL.F), eq: ['100 in = 100 reacted'] },
    { title: 'Box 2: the reactor', why: 'What reacts, 100, is a quarter of what enters. Divide the part by its fraction to get the whole.', svg: all + border(106, 84, 94, 72) + text(103, 178, '400', COL.N), eq: ['entering = 100 ÷ 0.25 = 400'] },
    { title: 'Box 3: the mixing point', why: 'Fresh and recycle come together here. Nothing reacts, so in = out.', svg: all + border(56, 98, 42, 62) + text(26, 144, '100', COL.N) + text(103, 184, '400', COL.N) + text(164, 62, '300', COL.W), eq: ['100 + recycle = 400', 'recycle = 300 kg/h'] },
  ];
}
function burner() {
  const b = box(130, 80, 80, 80, 'burner', '#f7ddd0');
  const ins = flow(56, 98, 126, 98, COL.gas) + flow(56, 144, 126, 144) + small(60, 84, 'methane', COL.gas) + small(50, 166, 'air', COL.N);
  const out = flow(214, 120, 262, 120, COL.W);
  const list = (rows) => rows.map(([s, c], i) => text(270, 78 + i * 28, s, c, 13, 'start')).join('');
  return [
    { title: 'What goes in', why: 'Count in moles. The reaction needs 2 oxygen for each methane, and we give 20% more than that.', svg: b + ins + out + text(24, 103, '10', COL.gas) + text(88, 186, '24 O₂ + 90.3 N₂', COL.N, 12), eq: ['needed: 10 × 2 = 20 O₂', 'supplied: 20 × 1.2 = 24'] },
    { title: 'Run the reaction 10 times', why: 'Each time, one methane and two oxygen disappear, and one CO₂ and two water appear.', svg: b + ins + out + text(170, 184, '× 10', COL.W, 16), eq: ['CH₄ + 2 O₂ → CO₂ + 2 H₂O', 'extent ξ = 10'] },
    { title: 'What comes out', why: 'Start with what came in, and add or subtract what the reaction did. The nitrogen only passes through.', svg: b + ins + out + list([['10 CO₂', COL.W], ['20 H₂O', COL.N], ['4 O₂', COL.F], ['90 N₂', MUT]]), eq: ['O₂: 24 − 2 × 10 = 4'] },
  ];
}
function heatcurve() {
  // Heat in kJ per kg runs along the bottom, so the flat part is truly seven times longer than the slope.
  const X = scaler(0, 2571, 50, 306), Y = scaler(0, 120, 208, 40);
  const g = axes('heat added', '°C') + small(40, Y(100) + 4, '100', MUT, 'end') + small(40, Y(25) + 4, '25', MUT, 'end');
  const warm = line(X(0), Y(25), X(314), Y(100), 4, COL.N), boil = line(X(314), Y(100), X(2571), Y(100), 4, COL.hot);
  const cut = dash(X(314), Y(100), X(314), 208);
  return [
    { title: 'Warming', why: 'Every bit of heat makes the water warmer, so the line climbs.', svg: g + warm + text(130, 150, 'warming', COL.N, 13), eq: ['1 × 4.18 × 75 = 314 kJ'] },
    { title: 'Boiling', why: 'Heat keeps going in, but the temperature stands still. The heat is pulling the molecules apart.', svg: g + warm + boil + cut + text(210, 58, 'boiling: flat', COL.hot, 13), eq: ['1 × 2,257 = 2,257 kJ'] },
    { title: 'Compare the lengths', why: 'The two parts are drawn to the same scale. The flat part is seven times as long as the climb.', svg: g + warm + boil + cut + text(X(157), 194, '314', COL.N, 11) + text(200, 194, '2,257', COL.hot) + thin(X(330), 178, X(2560), 178, COL.hot) + thin(X(2560), 178, X(330), 178, COL.hot), eq: ['total = 2,571 kJ for each kg'] },
  ];
}
function hess() {
  const top = rect(100, 24, 140, 38, CARD, INK, 2.4, 6) + text(170, 48, 'plain elements', INK, 13);
  const left = box(14, 108, 110, 42, 'CH₄ + 2 O₂', '#f7ddd0'), right = box(212, 182, 116, 42, 'CO₂ + 2 H₂O', '#e3eff6');
  const up = flow(70, 104, 118, 66, COL.hot), down = flow(222, 66, 276, 178, COL.cold);
  const direct = dash(126, 140, 206, 196, COL.W, 2.6) + text(150, 192, '?', COL.W, 20);
  return [
    { title: 'You want the direct path', why: 'You need the heat of burning methane. You could measure it, or you could go around.', svg: left + right + direct, eq: ['start → end = ?'] },
    { title: 'Go up: take it apart', why: 'Pull the methane apart into carbon and hydrogen. That costs heat. Oxygen is already an element, so it is free.', svg: left + right + direct + top + up + text(56, 82, '+74.8', COL.hot, 13), eq: ['−(−74.8) = +74.8'] },
    { title: 'Come down: put it together', why: 'Build CO₂ and water from the same elements. That gives off a lot of heat.', svg: left + right + direct + top + up + down + text(56, 82, '+74.8', COL.hot, 13) + text(286, 112, '−877.1', COL.cold, 13), eq: ['−393.5 + 2 × (−241.8) = −877.1'] },
    { title: 'Add the two', why: 'Start and end are the same, so the total is the same. Only the ends matter, not the path.', svg: left + right + top + up + down + flow(126, 140, 208, 196, COL.W) + text(122, 190, '−802.3', COL.W, 14) + text(56, 82, '+74.8', COL.hot, 13) + text(286, 112, '−877.1', COL.cold, 13), eq: ['74.8 − 877.1 = −802.3 kJ/mol'] },
  ];
}
function fill() {
  const tank = (o) => rect(20, 70, 90, 110, CARD, INK, 2.4, 4) + rect(21.5, 88, 87, 90.5, SALT, 'none', 0, 0, `fill-opacity="${o}"`) + thin(40, 34, 40, 84, COL.N) + thin(111, 168, 146, 168, COL.W) + small(52, 46, '2 g/L in', COL.N, 'start') + small(128, 190, 'out', COL.W);
  const X = scaler(0, 80, 176, 322), Y = scaler(0, 2, 190, 60), f = (t) => [X(t), Y(2 * (1 - Math.exp(-t / 20)))];
  const g = thin(176, 190, 332, 190) + thin(176, 190, 176, 34) + small(330, 208, 'minutes', INK, 'end') + small(182, 38, 'g/L in tank', INK, 'start') + dash(176, Y(2), 324, Y(2), COL.N) + small(170, Y(2) + 4, '2', MUT, 'end');
  const mark = (t, s) => dot(...f(t), COL.W, 5) + dash(X(t), 190, X(t), f(t)[1]) + small(X(t), 208, String(t)) + text(X(t) + 8, f(t)[1] + 18, s, COL.W, 12, 'start');
  return [
    { title: 'At the start', why: 'The tank is pure water. Salt comes in, and almost none leaves. So it piles up fast.', svg: tank(0.08) + g + poly(curve(f, 0, 5), COL.F), eq: ['stored = in − out'] },
    { title: 'After one tankful', why: 'The tank is saltier, so more salt leaves with the water. The climb slows down.', svg: tank(0.6) + g + poly(curve(f, 0, 20), COL.F) + mark(20, '63%'), eq: ['100 L ÷ 5 L/min = 20 min', 'C = 1.26 g/L'] },
    { title: 'In the end', why: 'The tank matches the feed. Salt in = salt out, and nothing changes anymore. That is steady state.', svg: tank(0.95) + g + poly(curve(f, 0, 80), COL.F) + mark(20, '63%'), eq: ['C → 2 g/L'] },
  ];
}
// ================= Thermodynamics =================
function dome() {
  // A drawn dome, not real data: x is volume, y is temperature.
  const L = [[70, 208], [78, 160], [92, 110], [112, 72], [136, 52]], R = [[136, 52], [176, 70], [214, 110], [250, 160], [276, 208]];
  const bell = `<path d="M70 208 C76 130 100 52 136 52 C190 52 236 140 276 208" fill="${WATER}" fill-opacity=".45" stroke="${COL.N}" stroke-width="3"/>`;
  const g = axes('volume of each kg', 'temperature');
  const y = 150, xl = 80.5, xr = 243, at = (q) => xl + (xr - xl) * q;
  const names = small(76, 74, 'liquid', COL.N) + small(278, 110, 'steam', COL.hot);
  const boil = line(xl, y, xr, y, 3, COL.hot);
  return [
    { title: 'Three places', why: 'Left of the dome it is all liquid. Right of it, all steam. Under the dome, both are there together.', svg: g + bell + names + text(160, 128, 'both', INK, 14), eq: ['where are you?'] },
    { title: 'Boiling is a walk across', why: 'As water boils, you move from left to right along a flat line. The temperature doesn’t change, so it can’t tell you where on the line you are.', svg: g + bell + names + boil + arr(130, y - 14, 200, y - 14, COL.hot, null, { w: 2 }) + small(40, y + 4, '100', MUT, 'end'), eq: ['at 101 kPa: always 100 °C'] },
    { title: 'Quality says how far', why: 'The dot is 90% of the way across, so 90% of the mass is vapor. That is the second number you need.', svg: g + bell + names + boil + dot(at(0.9), y, COL.W, 6) + text(at(0.9) - 6, y + 24, 'x = 0.90', COL.W, 13) + small(at(0) - 12, y + 4, '0') + small(at(1) + 4, y - 10, '1', MUT, 'start'), eq: ['h = 419 + 0.90 × 2,257', 'h = 2,450 kJ/kg'] },
  ];
}
function entropy() {
  const hot = box(20, 76, 96, 88, '500 K', WARM), cold = box(224, 76, 96, 88, '300 K', '#d5e8f3');
  const q = flow(120, 120, 220, 120, COL.hot) + text(170, 108, '1,000 J', COL.hot, 13);
  return [
    { title: 'Energy: nothing is lost', why: 'A thousand joules leave the hot side, and a thousand arrive at the cold side.', svg: hot + cold + q, eq: ['1,000 out = 1,000 in'] },
    { title: 'Entropy: it doesn’t match', why: 'Divide the same heat by each temperature. The cold side gains more entropy than the hot side loses.', svg: hot + cold + q + text(68, 192, '−2.00', COL.W, 15) + text(272, 192, '+3.33', COL.F, 15) + small(170, 192, 'J/K'), eq: ['1,000 ÷ 500 = 2.00', '1,000 ÷ 300 = 3.33'] },
    { title: 'The total decides', why: 'The sum went up, so this happens by itself.', svg: hot + cold + q + text(68, 192, '−2.00', COL.W, 15) + text(272, 192, '+3.33', COL.F, 15) + text(170, 222, 'total +1.33', COL.F, 15), eq: ['above zero: allowed'] },
    { title: 'Backward', why: 'From cold to hot, every sign flips and the total is below zero. It never happens unless you add work, as in a fridge.', svg: hot + cold + flow(220, 120, 120, 120, COL.cold) + text(170, 108, '1,000 J', COL.cold, 13) + text(170, 222, 'total −1.33', COL.W, 15) + line(156, 134, 184, 162, 4, COL.W) + line(184, 134, 156, 162, 4, COL.W), eq: ['below zero: impossible'] },
  ];
}
function rankine() {
  const units = box(124, 20, 92, 42, 'boiler', WARM) + box(244, 100, 82, 42, 'turbine') + box(118, 184, 104, 42, 'condenser', '#d5e8f3') + box(18, 100, 70, 42, 'pump');
  const pipe = (d) => `<path d="${d}" fill="none" stroke="${INK}" stroke-width="2.4"/>`;
  const loop = pipe('M53 98 V41 H112') + thin(108, 41, 121, 41) + pipe('M218 41 H285 V88') + thin(285, 84, 285, 97) + pipe('M285 144 V205 H234') + thin(238, 205, 225, 205) + pipe('M116 205 H53 V154') + thin(53, 158, 53, 145);
  const qin = small(170, 82, 'heat in 2,800', COL.hot), qout = small(170, 174, 'heat out 2,000', COL.cold), w = text(230, 126, 'work', COL.F, 13, 'end');
  return [
    { title: 'Push and boil', why: 'The pump pushes water into the boiler. The fuel turns it into hot, high-pressure steam.', svg: units + loop + qin, eq: ['heat in = 2,800 kJ/kg'] },
    { title: 'Spin the turbine', why: 'The steam expands and pushes the blades. This is the part you wanted: it makes electricity.', svg: units + loop + qin + w, eq: ['work out'] },
    { title: 'Why throw heat away?', why: 'The steam must become water again, so that the pump can push it. That heat has to go somewhere cold. It is the price of the second law.', svg: units + loop + qin + w + qout, eq: ['heat out = 2,000 kJ/kg'] },
    { title: 'Once around', why: 'The water is back where it started. So whatever heat didn’t leave must have become work.', svg: units + loop + qin + w + qout + text(170, 126, '800', COL.F, 17), eq: ['2,800 − 2,000 = 800', '800 ÷ 2,800 = 29%'] },
  ];
}
function txy() {
  const X = scaler(0, 1, 56, 306);
  // Two drawn lenses. "bub" is where the liquid starts to boil, "dew" is where the vapor starts to condense.
  const g = axes('share of the easy one', 'temperature');
  const bub = (x) => [X(x), 70 + 110 * x + 60 * x * (1 - x)], dew = (x) => [X(x), 70 + 110 * x - 60 * x * (1 - x)];
  const az = 0.65, dip = (x) => 170 - 190 * (x - az) ** 2;
  const gap = (x) => 90 * x * (1 - x) * Math.abs(x - az);
  const bub2 = (x) => [X(x), dip(x)], dew2 = (x) => [X(x), dip(x) - 2.2 * gap(x)];
  const lens = poly(curve(bub, 0, 1), COL.N) + poly(curve(dew, 0, 1), COL.hot);
  // the liquid at x = 0.40 and the vapor in balance with it, at the same height
  const yL = bub(0.4)[1]; let v = 0.4; while (dew(v)[1] < yL) v += 0.002;
  const tie = dot(X(0.4), yL, COL.N, 5) + dash(X(0.4), yL, X(v), yL, INK, 2) + dot(X(v), yL, COL.hot, 5);
  return [
    { title: 'Two curves', why: 'Below the lower curve everything is liquid. Above the upper one, everything is vapor. In between, you have both.', svg: g + lens + text(110, 178, 'liquid', COL.N, 13) + text(230, 74, 'vapor', COL.hot, 13), eq: ['between the curves: a mix'] },
    { title: 'One boil', why: 'Start on the liquid curve and go straight across. The vapor is richer in the easy one. That gap is what distillation uses.', svg: g + lens + tie + small(X(0.4) - 8, yL + 18, 'liquid', COL.N, 'end') + small(X(v) + 8, yL - 8, 'vapor', COL.hot, 'start'), eq: ['wide gap: easy to separate'] },
    { title: 'A mix with a pinch', why: 'These two dislike each other, so the mix boils below either pure one. Where the curves touch, vapor and liquid are the same. You can’t get past that point by boiling.', svg: g + poly(curve(bub2, 0, 1), COL.N) + poly(curve(dew2, 0, 1), COL.hot) + dot(...bub2(az), COL.W, 6) + text(X(az), 194, 'azeotrope', COL.W, 13), eq: ['at the pinch: y = x'] },
  ];
}
function equil() {
  const X = scaler(0, 10, 50, 306), Y = scaler(0, 1, 204, 44), xe = 2 / 3;
  const left = (t) => [X(t), Y(1 - xe * (1 - Math.exp(-t / 1.8)))], made = (t) => [X(t), Y(xe * (1 - Math.exp(-t / 1.8)))];
  const g = axes('time', 'mol') + small(40, Y(1) + 4, '1', MUT, 'end');
  const names = (a, b) => text(312, Y(0.333) - 8, a, COL.W, 12, 'end') + text(312, Y(0.667) - 8, b, COL.F, 12, 'end');
  return [
    { title: 'At first', why: 'Only CO and steam are there. They react quickly, and there is no product to go back.', svg: g + poly(curve(left, 0, 1.5), COL.W) + poly(curve(made, 0, 1.5), COL.F), eq: ['CO + H₂O ⇌ CO₂ + H₂'] },
    { title: 'It levels off', why: 'As product builds up, more of it turns back. At some point both directions are equally fast. Nothing seems to happen anymore.', svg: g + poly(curve(left, 0, 10), COL.W) + poly(curve(made, 0, 10), COL.F) + names('CO left', 'H₂ made'), eq: ['forward speed = backward speed'] },
    { title: 'Check it with K', why: 'Put the final amounts into K. They always give the same number at this temperature.', svg: g + poly(curve(left, 0, 10), COL.W) + poly(curve(made, 0, 10), COL.F) + names('0.33', '0.67'), eq: ['K = (0.67 × 0.67) ÷ (0.33 × 0.33)', 'K = 4'] },
  ];
}
// ================= Fluid Mechanics =================
function shear() {
  const floor = rect(40, 184, 260, 16, MUT, INK, 2), plate = rect(70, 76, 180, 14, CARD, INK, 2.4) + flow(254, 83, 312, 83, COL.W) + small(290, 70, 'pull', COL.W);
  const fluid = rect(40, 91, 260, 92, WATER, 'none', 0, 0, 'fill-opacity=".6"');
  const arrows = [0.85, 0.65, 0.45, 0.25].map((s) => thin(110, 184 - 92 * s, 110 + 110 * s, 184 - 92 * s, COL.N)).join('');
  return [
    { title: 'A plate on a thin layer', why: 'There is fluid between the plate and the floor. You pull the plate sideways.', svg: floor + fluid + plate, eq: ['how hard must you pull?'] },
    { title: 'Layers slide over each other', why: 'Fluid sticks to what it touches. At the plate it moves with the plate. At the floor it stands still. In between, each layer drags the next one.', svg: floor + fluid + plate + arrows + dash(110, 184, 220, 91) + small(238, 178, 'still', INK), eq: ['speed changes across the gap'] },
    { title: 'What makes it hard', why: 'Thick fluid, a fast pull or a thin gap all mean more dragging.', svg: floor + fluid + plate + arrows + thin(282, 94, 282, 182, INK) + thin(282, 182, 282, 94, INK) + small(274, 142, 'gap', INK, 'end'), eq: ['stress = viscosity × speed ÷ gap'] },
  ];
}
function energyline() {
  const pipe = rect(30, 188, 270, 20, WATER, INK, 2.2) + thin(10, 198, 28, 198, COL.N) + thin(302, 198, 330, 198, COL.N);
  const tubes = (hs) => hs.map((h, i) => { const x = 60 + i * 66; return rect(x - 6, 50, 12, 138, CARD, INK, 1.8) + rect(x - 5, 188 - h, 10, h, SALT, 'none', 0); }).join('');
  const tops = (hs) => hs.map((h, i) => [60 + i * 66, 188 - h]);
  const flat = [110, 110, 110, 110], fall = [110, 86, 62, 38];
  return [
    { title: 'A perfect pipe', why: 'The little tubes show the pressure: water climbs higher where it is bigger. With no friction, it is the same all along.', svg: pipe + tubes(flat) + poly(tops(flat), COL.F, 2.4, 'stroke-dasharray="6 4"'), eq: ['pressure + speed + height = same'] },
    { title: 'A real pipe', why: 'The same pipe with rubbing. Each tube is lower than the one before. The water moves just as fast, but it is losing pressure.', svg: pipe + tubes(fall) + poly(tops(fall), COL.W, 2.6), eq: ['speed: same all along'] },
    { title: 'What was lost', why: 'The gap between the two lines is the friction head. It turned into a tiny bit of heat. A pump has to give it back.', svg: pipe + tubes(fall) + poly(tops(flat), COL.F, 2.4, 'stroke-dasharray="6 4"') + poly(tops(fall), COL.W, 2.6) + thin(278, 80, 278, 148, COL.W) + thin(278, 148, 278, 80, COL.W) + text(286, 118, 'lost', COL.W, 13, 'start'), eq: ['f × (L ÷ D) × speed² ÷ (2g)'] },
  ];
}
function pumpcurve() {
  const X = scaler(0, 10, 46, 300), Y = scaler(0, 50, 208, 36), pump = (q) => 45 - 0.4 * q * q, sys = (k) => (q) => 10 + k * q * q;
  const g = axes('flow', 'height (head)'), cp = poly(curve((q) => [X(q), Y(pump(q))], 0, 10), COL.N), cs = (k, end, c = COL.W, ex = '') => poly(curve((q) => [X(q), Y(sys(k)(q))], 0, end), c, 3, ex);
  const meet = (k) => Math.sqrt(35 / (0.4 + k)), pt = (k, c) => dot(X(meet(k)), Y(pump(meet(k))), c, 6) + dash(X(meet(k)), Y(pump(meet(k))), X(meet(k)), 208, c, 2);
  return [
    { title: 'What the pump can do', why: 'With little flow, the pump can push high. The more it delivers, the lower it can push.', svg: g + cp + text(250, 116, 'pump', COL.N, 13, 'start'), eq: ['more flow, less head'] },
    { title: 'What the pipe asks for', why: 'Even with no flow, you must reach the height of the tank. Then friction adds more, and it grows with the square of the flow.', svg: g + cp + cs(0.45, 9) + text(250, 116, 'pump', COL.N, 13, 'start') + text(276, 54, 'pipe', COL.W, 13, 'start'), eq: ['head = climb + friction'] },
    { title: 'They must agree', why: 'The pump gives exactly what the pipe asks for at one point only. That is where it runs.', svg: g + cp + cs(0.45, 9) + pt(0.45, COL.F) + text(X(meet(0.45)) + 12, Y(pump(meet(0.45))) + 5, 'it runs here', COL.F, 13, 'start'), eq: ['pump head = pipe head'] },
    { title: 'Close a valve a little', why: 'The pipe now asks for more at every flow, so its curve is steeper. The meeting point slides to less flow and more head.', svg: g + cp + cs(0.45, 9, LINE) + cs(1.6, 4.9) + pt(0.45, MUT) + pt(1.6, COL.F), eq: ['less flow, more head'] },
  ];
}
function nonnewton() {
  const X = scaler(0, 1, 46, 300), Y = scaler(0, 1, 208, 44), g = axes('how fast you shear it', 'push needed');
  const w = poly(curve((s) => [X(s), Y(0.62 * s)], 0, 1), COL.N), k = poly(curve((s) => [X(s), Y(0.8 * Math.sqrt(s))], 0, 1, 80), COL.W), c = poly(curve((s) => [X(s), Y(0.95 * s * s)], 0, 1), COL.F);
  const nw = text(306, 144, 'water', COL.N, 12, 'end'), nk = text(130, 78, 'ketchup', COL.W, 12), nc = text(262, 40, 'cornstarch', COL.F, 12);
  return [
    { title: 'Water: a straight line', why: 'Twice as fast needs twice the push. The steepness is the viscosity, and it never changes.', svg: g + w + nw, eq: ['n = 1   (Newtonian)'] },
    { title: 'Ketchup: it gives in', why: 'It needs a big push at first. Then the line bends over: moving faster hardly costs more. It got thinner.', svg: g + w + nw + k + nk, eq: ['n below 1   (shear-thinning)'] },
    { title: 'Cornstarch in water: it fights back', why: 'Slowly, it flows like a liquid. Hit it fast and it feels almost solid.', svg: g + w + nw + k + nk + c + nc, eq: ['n above 1   (shear-thickening)'] },
  ];
}
// ================= Heat Transfer =================
function layers() {
  // Resistances 0.286 and 1.429, so the brick takes 4 of the 24 degrees and the foam takes 20.
  const Y = scaler(-4, 20, 190, 50), xb = 90, xf = 206, xe = 240;
  const wall = rect(xb, 36, xf - xb, 166, WARM) + rect(xf, 36, xe - xf, 166, SAND) + small(148, 220, 'brick 20 cm') + small(236, 220, 'foam 5 cm', MUT, 'start');
  const ends = text(56, Y(20) + 5, '20 °C', COL.hot, 13) + text(284, Y(-4) + 5, '−4 °C', COL.cold, 13);
  const prof = line(xb, Y(20), xf, Y(16), 4, COL.hot) + line(xf, Y(16), xe, Y(-4), 4, COL.cold);
  return [
    { title: 'Two layers, one after the other', why: 'Heat has no way around. All of it must cross the brick and then the foam.', svg: wall + ends, eq: ['same heat through both'] },
    { title: 'Give each a resistance', why: 'Thickness divided by k. The foam is four times thinner, but it conducts twenty times worse.', svg: wall + ends + text(148, 130, '0.29', INK, 16) + text(248, 130, '1.43', INK, 16, 'start'), eq: ['0.20 ÷ 0.70 = 0.29', '0.05 ÷ 0.035 = 1.43'] },
    { title: 'Where the temperature drops', why: 'The line hardly falls in the brick and plunges in the foam. The big resistance takes the big drop.', svg: wall + ends + prof, eq: ['brick: 4 degrees', 'foam: 20 degrees'] },
    { title: 'Now the heat', why: 'Add the resistances and divide. It works just like current through two resistors.', svg: wall + ends + prof + arr(40, 166, 312, 166, COL.W, null, { w: 4, h: 10 }) + text(150, 156, '14 W', COL.W, 15), eq: ['24 ÷ 1.71 = 14 W for each m²'] },
  ];
}
function boundary() {
  const metal = rect(40, 176, 260, 34, WARM, INK, 2.4) + text(170, 198, 'hot metal', INK, 13);
  const layer = (h) => rect(40, 176 - h, 260, h, SAND, MUT, 1.4, 0, 'fill-opacity=".9"');
  const heat = (h) => [90, 170, 250].map((x) => arr(x, 174, x, 170 - h, COL.hot, null, { w: h > 40 ? 2 : 4.5 })).join('');
  const wind = [60, 84, 108].map((y) => flow(30, y, 120, y)).join('') + text(210, 90, 'fan on', COL.N, 14);
  return [
    { title: 'Still air', why: 'Next to the metal sits a thick, lazy layer of air. Heat must creep through it, and air conducts badly.', svg: metal + layer(62) + heat(62) + small(170, 100, 'still layer'), eq: ['h is small: about 10'] },
    { title: 'Turn on the fan', why: 'Moving air wipes most of that layer away. The heat has less to creep through, so more gets out.', svg: metal + layer(14) + heat(14) + wind, eq: ['h is bigger: about 100'] },
    { title: 'One number for all of it', why: 'You rarely know how thick the layer is. So we measure how much heat gets through and call the result h.', svg: metal + layer(14) + heat(14) + wind + text(232, 146, 'h', COL.W, 20), eq: ['heat = h × area × (surface − air)'] },
  ];
}
function radiation() {
  const room = rect(24, 26, 292, 190, CARD, INK, 3, 4), you = circ(170, 92, 18, WARM) + rect(150, 112, 40, 72, WARM, INK, 2.2, 12);
  const out = arr(196, 130, 262, 130, COL.hot, null, { w: 4 }) + arr(144, 130, 78, 130, COL.hot, null, { w: 4 });
  const back = arr(262, 156, 196, 156, COL.F, null, { w: 3 }) + arr(78, 156, 144, 156, COL.F, null, { w: 3 });
  const win = rect(306, 70, 12, 100, '#d5e8f3', COL.cold, 2.4) + small(300, 62, 'cold window', COL.cold, 'end');
  return [
    { title: 'You send', why: 'Your body sends heat as invisible light in all directions. It crosses the room without warming the air.', svg: room + you + out + text(80, 116, '306 K', COL.hot, 13), eq: ['sent = ε × σ × area × 306⁴'] },
    { title: 'The walls send back', why: 'The walls are a little cooler, so they send back a little less. What you lose is only the difference.', svg: room + you + out + back + text(76, 182, '293 K', COL.F, 13), eq: ['net = ε σ A × (306⁴ − 293⁴)', 'about 136 W'] },
    { title: 'A cold window', why: 'A cold surface sends back much less. You lose more on that side, and you feel cold even if the air is warm.', svg: room + win + you + out + arr(78, 156, 144, 156, COL.F, null, { w: 3 }) + arr(300, 156, 200, 156, COL.cold, null, { w: 1.6 }), eq: ['less comes back → you feel cold'] },
  ];
}
function exchanger() {
  const X = scaler(0, 1, 60, 290), Y = scaler(0, 110, 206, 36), g = axes('along the exchanger', '°C');
  const lab = (s, v, t, c, a) => text(X(s) + (a === 'end' ? -6 : 6), Y(v) + 5, t, c, 12, a);
  // Drawn as smooth curves that pass through the right end temperatures.
  const bend = (a, b, m) => (s) => [X(s), Y(a + (b - a) * (1 - Math.exp(-m * s)) / (1 - Math.exp(-m)))];
  const gap = (s, a, b, t, side) => thin(X(s), Y(a), X(s), Y(b), COL.W) + thin(X(s), Y(b), X(s), Y(a), COL.W) + text(X(s) + (side === 'end' ? -8 : 8), (Y(a) + Y(b)) / 2 + 4, t, COL.W, 14, side);
  const oil = poly(curve(bend(100, 60, 0.4), 0, 1), COL.hot), wat = poly(curve(bend(40, 20, 0.4), 0, 1), COL.cold);
  const oil2 = poly(curve(bend(100, 60, 1.39), 0, 1), COL.hot), wat2 = poly(curve(bend(20, 40, 1.39), 0, 1), COL.cold);
  const names = text(180, 66, 'oil →', COL.hot, 13), wn = (s, y) => text(180, y, s, COL.cold, 13);
  return [
    { title: 'Opposite ways', why: 'The oil goes right and cools from 100 to 60. The water goes left and warms from 20 to 40.', svg: g + oil + wat + names + wn('← water', 194) + small(42, Y(100) + 4, '100', COL.hot, 'end') + small(42, Y(40) + 4, '40', COL.cold, 'end') + small(296, Y(60) + 4, '60', COL.hot, 'start') + small(296, Y(20) + 4, '20', COL.cold, 'start'), eq: ['168 kW moves from oil to water'] },
    { title: 'The gap at each end', why: 'The gap is what pushes the heat across. It is 60 at one end and 40 at the other. The log-mean is the fair average.', svg: g + oil + wat + gap(0.02, 97, 43, '60', 'start') + gap(0.98, 58, 23, '40', 'end'), eq: ['LMTD = 20 ÷ ln(60 ÷ 40) = 49.3', 'area = 11.4 m²'] },
    { title: 'Both the same way', why: 'Now the gap starts huge and ends tiny. The last part of the wall hardly works, so you need more wall for the same job.', svg: g + oil2 + wat2 + gap(0.02, 97, 24, '80', 'start') + gap(0.98, 59, 42, '20', 'end') + text(190, 72, 'oil →', COL.hot, 13) + wn('water →', 184), eq: ['LMTD = 60 ÷ ln(80 ÷ 20) = 43.3', 'area = 12.9 m²'] },
  ];
}
// ================= Mass Transfer and Separations =================
function diffusion() {
  const xl = 96, xr = 244;
  const zone = rect(20, 40, xl - 20, 160, SALT, INK, 2) + rect(xl, 40, xr - xl, 160, '#e3eff6', INK, 2) + rect(xr, 40, 320 - xr, 160, CARD, INK, 2);
  // Fewer dots the further right you go. Fixed positions, so the picture is the same every time.
  const crowd = [[36, 60], [60, 78], [82, 56], [34, 104], [58, 122], [80, 100], [40, 148], [66, 166], [84, 144], [34, 184], [108, 70], [114, 116], [106, 160], [128, 92], [134, 148], [152, 66], [158, 124], [178, 96], [186, 162], [212, 118]];
  const names = small(58, 32, 'crowded') + small(170, 32, 'still layer') + small(282, 32, 'empty');
  const prof = line(20, 64, xl, 64, 3.4, COL.N) + line(xl, 64, xr, 192, 3.4, COL.W) + line(xr, 192, 320, 192, 3.4, COL.N);
  return [
    { title: 'Nobody pushes them', why: 'Each molecule wanders at random. But there are more on the left, so more happen to go right than left.', svg: zone + names + dots(crowd, 5, COL.W), eq: ['crowded → empty'] },
    { title: 'The concentration slides down', why: 'Across the still layer it falls in a straight line, from 100 to 0. This is the same picture as temperature in a wall.', svg: zone + names + prof + text(58, 84, '100', COL.N, 13) + text(282, 180, '0', COL.N, 13), eq: ['flux = D × difference ÷ thickness', '0.001 mol per m² each second'] },
    { title: 'Stir it', why: 'Now the layer is half as thick. The slope is twice as steep, and twice as much gets across.', svg: rect(20, 40, 113, 160, SALT, INK, 2) + rect(133, 40, 74, 160, '#e3eff6', INK, 2) + rect(207, 40, 113, 160, CARD, INK, 2) + small(170, 32, 'thinner') + line(20, 64, 133, 64, 3.4, COL.N) + line(133, 64, 207, 192, 3.4, COL.W) + line(207, 192, 320, 192, 3.4, COL.N), eq: ['half the thickness = double the flux'] },
  ];
}
function column() {
  const shell = rect(124, 26, 74, 188, CARD, INK, 2.4, 14), tray = [64, 94, 124, 154, 184].map((y) => line(128, y, 194, y, 2, MUT)).join('');
  const feed = flow(48, 122, 120, 122, COL.gas) + small(70, 110, '100, half light', COL.gas), top = flow(202, 44, 262, 44, COL.F), bot = flow(202, 200, 262, 200, COL.W);
  const nt = text(270, 48, '50', COL.F, 15, 'start') + small(270, 66, '95% light', COL.F, 'start'), nb = text(270, 204, '50', COL.W, 15, 'start') + small(270, 222, '5% light', COL.W, 'start');
  const back = `<path d="M232 44 V84 H212" fill="none" stroke="${COL.cold}" stroke-width="2.6"/>` + thin(214, 84, 200, 84, COL.cold) + small(238, 88, 'reflux', COL.cold, 'start');
  // One tray, close up
  const plate = rect(50, 128, 240, 26, WATER, INK, 2) + [90, 140, 190, 240].map((x) => arr(x, 196, x, 160, COL.hot, null, { w: 2.4 }) + arr(x, 122, x, 84, COL.F, null, { w: 2.4 })).join('') + arr(30, 60, 58, 122, COL.cold, null) + arr(284, 158, 312, 214, COL.cold, null);
  return [
    { title: 'Balance the whole tower', why: 'Before any trays, count what goes in and what comes out. The light part must add up.', svg: shell + tray + feed + top + bot + nt + nb, eq: ['50 = 0.95 D + 0.05 (100 − D)', 'D = 50 kmol/h'] },
    { title: 'Zoom in on one tray', why: 'Hot vapor bubbles up through the liquid. The heavy part condenses and gives its heat to the light part, which boils off. No extra heater needed.', svg: plate + small(170, 74, 'vapor: more light', COL.F) + small(170, 214, 'vapor from below', COL.hot) + small(66, 52, 'liquid', COL.cold), eq: ['one ideal tray = one stage'] },
    { title: 'Send some back', why: 'Part of the condensed top product returns and washes the rising vapor. That is reflux. More of it means a purer top, but more to boil.', svg: shell + tray + feed + top + bot + back, eq: ['R = sent back ÷ kept'] },
    { title: 'How many stages?', why: 'With all the reflux sent back, you need the fewest. For this split it is 6.4. A real column needs more.', svg: shell + tray + feed + top + bot + nt + nb + text(161, 82, '?', COL.W, 18), eq: ['ln(19 × 19) ÷ ln 2.5 = 6.4'] },
  ];
}
function packed() {
  const shell = rect(122, 24, 84, 190, CARD, INK, 2.4, 12);
  const rings = []; for (let r = 0; r < 7; r++) for (let c = 0; c < 4; c++) rings.push([136 + c * 17 + (r % 2) * 5, 58 + r * 21]);
  const fillr = rings.map(([x, y]) => circ(x, y, 7, SAND, MUT, 1.6)).join('');
  const water = flow(62, 40, 118, 40) + small(70, 28, 'clean water', COL.N) + flow(118, 202, 62, 202) + small(70, 222, 'water + ammonia', COL.N);
  const gas = flow(266, 202, 210, 202, COL.W) + small(272, 190, 'dirty air 1%', COL.W) + flow(210, 40, 266, 40, COL.F) + small(272, 28, 'clean air 0.1%', COL.F);
  const X = scaler(0, 100, 0, 110), H = (h) => 194 - 146 * h / 2.76;
  const side = thin(246, 194, 246, 40) + small(254, 34, 'height', INK, 'start');
  const step = (h, a, left) => line(242, H(h), 250, H(h), 2.4) + small(256, H(h) + 10, a, INK, 'start') + small(256, H(h) + 26, left, MUT, 'start');
  return [
    { title: 'Water down, air up', why: 'The rings are only there to spread the water into a thin film. More wet surface means more places to cross over.', svg: shell + fillr + water + gas, eq: ['ammonia: air → water'] },
    { title: 'How hard is the job?', why: 'You want a tenth of the ammonia left. The logarithm turns that into a number of transfer units.', svg: shell + fillr + water + gas, eq: ['NTU = ln(1 ÷ 0.1) = 2.3'] },
    { title: 'How tall?', why: 'Each unit takes 0.6 m of this packing. To go from 90% to 99% clean, you need the same height again.', svg: shell + fillr + side + step(1.38, '1.4 m', '10% left') + step(2.76, '2.8 m', '1% left') + arr(222, 194, 222, 60, COL.W, null, { w: 2.6 }), eq: ['height = 0.6 × 2.3 = 1.4 m'] },
  ];
}
function choose() {
  const row = (i, a, b, c) => rect(16, 22 + i * 53, 146, 42, CARD, INK, 2, 6) + text(89, 48 + i * 53, a, INK, 12) + flow(166, 43 + i * 53, 194, 43 + i * 53, c) + rect(198, 22 + i * 53, 128, 42, 'none', c, 2.6, 6) + text(262, 48 + i * 53, b, c, 13);
  const all = [['boils more easily', 'distillation', COL.hot], ['prefers another liquid', 'extraction', COL.N], ['is smaller', 'membrane', COL.F], ['sticks to a surface', 'adsorption', COL.W]];
  const show = (n) => all.slice(0, n).map((r, i) => row(i, ...r)).join('');
  return [
    { title: 'Start with boiling', why: 'If one part boils clearly more easily, distillation is the usual first choice. It is well known and works at a huge scale.', svg: show(1), eq: ['question: what is different?'] },
    { title: 'If heat is a problem', why: 'Some things break when heated, or boil at almost the same point. Then let one part move into another liquid.', svg: show(2), eq: ['works cold'] },
    { title: 'If the sizes differ', why: 'Push the mix against a film that lets small molecules through and holds the big ones back.', svg: show(3), eq: ['no boiling, so less energy'] },
    { title: 'If there is only a trace', why: 'For a tiny amount, catch it on a surface that it likes. Carbon in a water filter does this.', svg: show(4), eq: ['difference → method'] },
  ];
}
function humid() {
  const X = scaler(0, 40, 50, 300), Y = scaler(0, 7.5, 208, 36);
  // Vapor pressure of water in kPa (Antoine-type fit): 3.17 at 25 °C and 5.63 at 35 °C.
  const ps = (t) => 0.61094 * Math.exp(17.625 * t / (t + 243.04)), g = axes('°C', 'water in air (kPa)') + [10, 20, 30].map((t) => small(X(t), 226, String(t))).join('');
  const lim = poly(curve((t) => [X(t), Y(ps(t))], 0, 40), COL.N) + text(214, 66, 'the limit', COL.N, 13, 'end'), y = Y(1.585);
  const here = dot(X(25), y, COL.W, 6), full = dash(X(25), y, X(25), Y(3.17), COL.W, 2) + dot(X(25), Y(3.17), COL.N, 4);
  return [
    { title: 'The limit', why: 'At each temperature, air can hold only so much water. The limit climbs faster and faster.', svg: g + lim, eq: ['25 °C: 3.17 kPa', '35 °C: 5.63 kPa'] },
    { title: 'Half full', why: 'The dot is today’s air. It holds half of what it could at 25 °C, so the relative humidity is 50%.', svg: g + lim + here + full + text(X(25) + 10, y + 18, 'today', COL.W, 13, 'start'), eq: ['1.585 ÷ 3.17 = 50%'] },
    { title: 'Warm it', why: 'Move right. No water was added, but the limit went up. Now the air is only 28% full, so it is thirsty. This is a dryer.', svg: g + lim + here + flow(X(25) + 8, y, X(35) - 7, y, COL.hot) + dot(X(35), y, COL.hot, 6) + dash(X(35), y, X(35), Y(5.63), COL.hot, 2), eq: ['1.585 ÷ 5.63 = 28%'] },
    { title: 'Cool it', why: 'Move left until you hit the limit. From there, water must drip out. That is the dew point, and it is why a cold can gets wet.', svg: g + lim + here + flow(X(25) - 8, y, X(13.9) + 8, y, COL.cold) + dot(X(13.9), y, COL.cold, 6) + text(X(13.9), y + 24, 'dew point', COL.cold, 12), eq: ['about 14 °C'] },
  ];
}
// ================= Reaction Engineering =================
function hill() {
  const base = thin(46, 208, 322, 208) + thin(46, 208, 46, 18) + small(318, 226, 'from A to B', INK, 'end') + small(54, 20, 'energy', INK, 'start');
  const h = (top) => `<path d="M56 160 H100 C130 160 134 ${top} 170 ${top} C206 ${top} 210 190 240 190 H306" fill="none" stroke="${COL.N}" stroke-width="3.4"/>`;
  const names = text(76, 180, 'A', INK, 15) + text(286, 182, 'B', INK, 15), ea = thin(170, 158, 170, 62, COL.W) + dash(100, 160, 176, 160) + text(178, 124, 'Ea', COL.W, 14, 'start');
  // Balls that reach over the top are green, the rest stay red.
  const balls = (up) => [[66, 150], [80, 150], [94, 150]].map(([x, y]) => circ(x, y, 6, '#e8a08c', INK, 1.4)).join('') + up.map(([x, y]) => circ(x, y, 6, '#9cc48a', INK, 1.4)).join('');
  return [
    { title: 'A hill in the way', why: 'B is lower than A, so the reaction wants to go. But the molecules must first get over a hill. Its height is Ea.', svg: base + h(56) + names + ea, eq: ['Ea = activation energy'] },
    { title: 'Cool: few make it', why: 'Molecules bump into each other all the time, but only a rare bump is hard enough. So the reaction is slow.', svg: base + h(56) + names + balls([[170, 46]]), eq: ['at 300 K: k'] },
    { title: 'Warmer: many more make it', why: 'Ten degrees more is a small change in average energy. But it nearly doubles the number of bumps that are hard enough.', svg: base + h(56) + names + balls([[156, 48], [184, 50]]), eq: ['at 310 K: 1.9 × k', '(for Ea = 50 kJ/mol)'] },
  ];
}
function series() {
  const X = scaler(0, 30, 46, 306), Y = scaler(0, 1, 208, 40), a = 0.2, b = 0.1, g = axes('minutes', 'share of the start');
  const A = (t) => Math.exp(-a * t), B = (t) => a / (a - b) * (Math.exp(-b * t) - Math.exp(-a * t)), C = (t) => 1 - A(t) - B(t), c = (f, col) => poly(curve((t) => [X(t), Y(f(t))], 0, 30), col);
  const tm = Math.log(a / b) / (a - b), mark = dash(X(tm), 208, X(tm), Y(B(tm)), COL.F, 2) + dot(X(tm), Y(B(tm)), COL.F, 6);
  const nA = text(72, 62, 'A', COL.N, 15), nB = text(X(11), Y(B(11)) - 10, 'B', COL.F, 15), nC = text(X(27), Y(C(27)) - 10, 'C', COL.W, 15);
  return [
    { title: 'A goes down, B comes up', why: 'At first almost everything is A, so B is made quickly. This is the one you want.', svg: g + c(A, COL.N) + c(B, COL.F) + nA + nB, eq: ['A → B → C'] },
    { title: 'But B doesn’t last', why: 'B turns into C, the waste. The more B there is, the faster it goes. Wait long enough and everything is C.', svg: g + c(A, COL.N) + c(B, COL.F) + c(C, COL.W) + nA + nB + nC, eq: ['too long = mostly waste'] },
    { title: 'Stop at the top', why: 'There is one best moment, when half of the start is B. Take it out then, and send the leftover A back.', svg: g + c(A, COL.N) + c(B, COL.F) + c(C, COL.W) + nA + nC + mark + text(X(tm), 226, '6.9', COL.F, 13), eq: ['t = ln(0.2 ÷ 0.1) ÷ 0.1 = 6.9 min', 'B = 50%'] },
  ];
}
function levenspiel() {
  // 1/(k(1 − X)) with k = 0.1. At X = 0.9 it reaches 100, so the areas come out in minutes.
  const X = scaler(0, 1, 50, 310), Y = scaler(0, 110, 208, 34), inv = (x) => 1 / (0.1 * (1 - x)), x1 = 1 - Math.sqrt(0.1);
  const g = axes('', '1 ÷ speed') + small(160, 226, 'conversion', INK), c = poly(curve((x) => [X(x), Y(inv(x))], 0, 0.9, 90), COL.N) + small(X(0.9), 226, '0.9');
  const block = (a, b, col) => area([[X(a), 208], [X(a), Y(inv(b))], [X(b), Y(inv(b))], [X(b), 208]], col, 0.3) + poly([[X(a), 208], [X(a), Y(inv(b))], [X(b), Y(inv(b))], [X(b), 208]], col, 2);
  const under = area([[X(0), 208], ...curve((x) => [X(x), Y(inv(x))], 0, 0.9, 90), [X(0.9), 208]], COL.F, 0.4);
  return [
    { title: 'Slower and slower', why: 'As A is used up, the reaction slows. So 1 ÷ speed climbs, steeply at the end. The last bit of conversion is the costly one.', svg: g + c, eq: ['tall = slow'] },
    { title: 'One tank: the whole rectangle', why: 'The tank is mixed, so all of it works at the final, slowest speed. Its size is the full rectangle.', svg: g + block(0, 0.9, COL.W) + c + text(150, 120, '90 min', COL.W, 17), eq: ['0.9 × 100 = 90'] },
    { title: 'A pipe: only under the curve', why: 'In a pipe, each part works at its own speed. The size is just the area below the curve.', svg: g + under + c + text(180, 150, '23 min', COL.F, 17), eq: ['ln(10) ÷ 0.1 = 23'] },
    { title: 'Two tanks: in between', why: 'The first tank does the easy part at a decent speed. Only the second works at the slow end. Much of the wasted corner is gone.', svg: g + block(0, x1, COL.gas) + block(x1, 0.9, COL.gas) + c + text(130, 150, '43 min', COL.gas, 17), eq: ['21.6 + 21.6 = 43'] },
  ];
}
function enzyme() {
  const X = scaler(0, 50, 50, 306), Y = scaler(0, 100, 208, 50), v = (s) => 100 * s / (5 + s), g = axes('amount of sugar', 'speed') + dash(46, Y(100), 316, Y(100), MUT) + small(312, Y(100) - 8, 'Vmax = 100', MUT, 'end');
  const c = (e) => poly(curve((s) => [X(s), Y(v(s))], 0, e, 80), COL.N);
  // Four enzymes, drawn as cups. A filled cup is busy.
  const cups = (n) => [0, 1, 2, 3].map((i) => `<path d="M${172 + i * 36} 142 a12 12 0 0 0 24 0 Z" fill="${CARD}" stroke="${INK}" stroke-width="2.2"/>` + (i < n ? circ(184 + i * 36, 139, 7, COL.W, INK, 1.4) : '')).join('');
  return [
    { title: 'Little sugar', why: 'The cups are enzymes, and most of them are waiting. Every extra bit of sugar finds a free one, so the speed climbs quickly.', svg: g + c(5) + cups(1), eq: ['more sugar = more speed'] },
    { title: 'Half busy', why: 'When half of the enzymes are busy, you are at half of the top speed. The amount of sugar there is called Km.', svg: g + c(12) + cups(2) + dash(X(5), 208, X(5), Y(50), COL.F, 2) + dash(46, Y(50), X(5), Y(50), COL.F, 2) + dot(X(5), Y(50), COL.F, 6) + text(X(5), 226, 'Km = 5', COL.F, 12), eq: ['100 × 5 ÷ (5 + 5) = 50'] },
    { title: 'All busy', why: 'More sugar only makes the line longer. To go faster now, you need more enzymes.', svg: g + c(50) + cups(4) + dot(X(45), Y(90), COL.W, 6) + [0, 1, 2, 3].map((i) => circ(205 + i * 22, 172, 5, COL.W, INK, 1.2)).join('') + small(238, 194, 'a line waiting'), eq: ['100 × 45 ÷ (5 + 45) = 90'] },
  ];
}

// ---------- the list, and the one function setup.js calls ----------
const PICS = { dof, recycle, burner, heatcurve, hess, fill, dome, entropy, rankine, txy, equil, shear, energyline, pumpcurve, nonnewton, layers, boundary, radiation, exchanger, diffusion, column, packed, choose, humid, hill, series, levenspiel, enzyme };
export const CHE_PICS = Object.keys(PICS);
export function buildChe(o) {
  if (o.kind !== 'che') return null;
  const draw = PICS[one(o, 'pic', '')];
  if (!draw) throw new Error('I don’t have that picture yet.');
  return { steps: draw(), note: 'Not to scale. The picture shows the idea.' };
}

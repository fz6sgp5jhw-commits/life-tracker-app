// Pictures for the Physics 2 chapters (electricity, magnetism, light): one small stepped drawing per chapter.
// A card asks for one with a line like:   *Setup:* em pic=coulomb | Same signs push, opposite signs pull
// Same shape as setup-fe.js: each function returns steps {title, why, svg, eq}. No DOM, so node can test it.
import { INK, MUT, LINE, CARD, COL, P, line, dash, text, rect, circ, dot, arr, one } from './setup-draw.js';

const PLUS = COL.W, MINUS = COL.N, E = COL.F, B = COL.T, FORCE = COL.f;
const small = (x, y, s, c = MUT, a = 'middle') => text(x, y, s, c, 12, a);
const charge = (x, y, sign, r = 15) => circ(x, y, r, CARD, sign === '+' ? PLUS : MINUS, 3) + text(x, y + 6, sign === '+' ? '+' : '−', sign === '+' ? PLUS : MINUS, 18);
const path = (d, c = INK, w = 2.6, ex = '') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round" ${ex}/>`;
const box = (x, y, w, h, s, c = INK, fill = CARD) => rect(x, y, w, h, fill, c, 2.4, 8) + text(x + w / 2, y + h / 2 + 5, s, c, 13);
const into = (x, y, c = B) => circ(x, y, 7, CARD, c, 1.6) + line(x - 4, y - 4, x + 4, y + 4, 1.6, c) + line(x - 4, y + 4, x + 4, y - 4, 1.6, c);   // field into the page
const outOf = (x, y, c = B) => circ(x, y, 7, CARD, c, 1.6) + dot(x, y, c, 2.4);                                                                  // field out of the page
const wave = (x0, x1, y, amp, len, shift = 0) => { let d = ''; for (let x = x0; x <= x1; x += 3) d += `${d ? 'L' : 'M'}${P(x)} ${P(y - amp * Math.sin(2 * Math.PI * (x - x0) / len + shift))} `; return d; };

// ---------- the map ----------
function map() {
  const names = [['1. Charges at rest', PLUS], ['2. Charges moving', FORCE], ['3. Fields that change', B], ['4. Light', E]];
  const card = (i, on) => `<g opacity="${on ? 1 : 0.25}">` + box(60, 14 + i * 58, 220, 40, names[i][0], names[i][1]) + (i ? arr(170, 14 + i * 58 - 18, 170, 14 + i * 58 - 2, MUT, null, { w: 2 }) : '') + '</g>';
  const upTo = (n) => names.map((_, i) => card(i, i < n)).join('');
  return [
    { title: 'Charges at rest', why: 'Charge pushes and pulls. We describe that with fields and with voltage. Chapters 16 to 20.', svg: upTo(1), eq: ['force, field, voltage'] },
    { title: 'Charges moving', why: 'Moving charge is a current. It runs through circuits, and it makes magnetic fields. Chapters 21 to 24.', svg: upTo(2), eq: ['circuits and magnets'] },
    { title: 'Fields that change', why: 'A changing magnetic field makes a voltage. That is how power plants work. Chapters 25 and 26.', svg: upTo(3), eq: ['generators, transformers, radios'] },
    { title: 'Light', why: 'Electric and magnetic fields can keep each other going. That is a wave, and it is light. Chapters 27 to 29.', svg: upTo(4), eq: ['waves, lenses, stripes'] },
  ];
}
// ---------- Coulomb ----------
function coulomb() {
  const gap = (a, b, y, s) => dash(a, y, b, y) + small((a + b) / 2, y + 16, s);
  const same = charge(110, 90, '+') + charge(230, 90, '+') + arr(93, 90, 53, 90, FORCE, null) + arr(247, 90, 287, 90, FORCE, null);
  const opp = charge(110, 180, '+') + charge(230, 180, '-') + arr(127, 180, 167, 180, FORCE, null) + arr(213, 180, 173, 180, FORCE, null);
  const near = charge(140, 180, '+') + charge(200, 180, '+') + arr(123, 180, 13, 180, FORCE, null, { w: 4 }) + arr(217, 180, 327, 180, FORCE, null, { w: 4 });
  return [
    { title: 'Same signs push apart', why: 'Each charge feels a force pointing away from the other. The two forces are always the same size.', svg: same + gap(110, 230, 122, 'r'), eq: ['F on one = F on the other'] },
    { title: 'Opposite signs pull together', why: 'Now each one is pulled toward the other. The size comes from the same formula. The signs only set the direction.', svg: same + small(170, 60, 'push') + opp + small(170, 214, 'pull'), eq: ['F = k q₁ q₂ ÷ r²'] },
    { title: 'Closer is much stronger', why: 'Halve the distance and the force is four times bigger, because the distance is squared.', svg: same + gap(110, 230, 122, 'r') + near + small(170, 214, 'half of r'), eq: ['½ the distance → 4 × the force'] },
  ];
}
// ---------- field of a charge ----------
function field() {
  const cx = 120, cy = 125, rays = (r1, r2, w) => [0, 45, 90, 135, 180, 225, 270, 315].map((a) => { const t = a * Math.PI / 180; return arr(cx + r1 * Math.cos(t), cy - r1 * Math.sin(t), cx + r2 * Math.cos(t), cy - r2 * Math.sin(t), E, null, { w }); }).join('');
  const src = charge(cx, cy, '+');
  return [
    { title: 'A charge fills the space around it', why: 'At every point there is an arrow: the way a positive charge would be pushed if you put one there.', svg: src + rays(22, 58, 3), eq: ['E = k q ÷ r²'] },
    { title: 'Farther out, weaker', why: 'The arrows get shorter with distance. Twice as far away, the field is a quarter as strong.', svg: src + rays(22, 58, 3) + rays(76, 92, 1.8), eq: ['E falls as 1 ÷ r²'] },
    { title: 'Now put a charge there', why: 'The field was already waiting. A positive charge is pushed along the arrow. A negative one is pushed against it.', svg: src + rays(22, 58, 3) + charge(250, 80, '+', 12) + arr(264, 80, 316, 80, FORCE, null) + charge(290, 170, '-', 12) + arr(276, 170, 224, 170, FORCE, null) + small(262, 56, 'pushed along') + small(262, 200, 'pushed against'), eq: ['F = q E'] },
  ];
}
// ---------- Gauss ----------
function gauss() {
  const cx = 170, cy = 122, ray = (r1, r2) => Array.from({ length: 8 }, (_, i) => { const t = (i * 45 + 22.5) * Math.PI / 180; return arr(cx + r1 * Math.cos(t), cy - r1 * Math.sin(t), cx + r2 * Math.cos(t), cy - r2 * Math.sin(t), E, null, { w: 2.2 }); }).join('');
  const bub = (r) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${B}" fill-opacity=".08" stroke="${B}" stroke-width="2" stroke-dasharray="6 5"/>`;
  const thru = [-36, -12, 12, 36].map((d) => arr(28, cy + d, 312, cy + d, E, null, { w: 2.2 })).join('');
  return [
    { title: 'Lines come out of a charge', why: 'Draw 8 lines coming out of a positive charge. The number is our choice. More charge would mean more lines.', svg: ray(20, 104) + charge(cx, cy, '+'), eq: ['8 lines leave the charge'] },
    { title: 'Wrap it in a bubble', why: 'The bubble is imaginary. Count the lines coming out: 8. A bigger bubble gives 8 too, because every line still has to cross it.', svg: bub(48) + bub(82) + ray(20, 104) + charge(cx, cy, '+'), eq: ['flux out = charge inside ÷ ε₀'] },
    { title: 'Charge outside doesn’t count', why: 'With the charge outside, every line that enters the bubble also leaves it. The total is zero.', svg: bub(62) + thru + small(170, 214, '4 in, 4 out'), eq: ['charge inside = 0 → flux = 0'] },
  ];
}
// ---------- potential ----------
function potential() {
  const hill = `<polygon points="40,60 300,190 300,205 40,205" fill="${LINE}" fill-opacity=".45" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>`;
  const labs = text(24, 48, '500 V', PLUS, 13, 'start') + text(300, 224, '0 V', MINUS, 13, 'end');
  const h = (x) => 60 + (x - 40) * 0.5;
  return [
    { title: 'Voltage is a height', why: 'Think of a hill. One end is at 500 volts, the other is at 0. The height at each point is the voltage there.', svg: hill + labs, eq: ['volts = joules per coulomb'] },
    { title: 'A positive charge rolls down', why: 'Let a proton go at the top. It speeds up on its way down, as a ball would.', svg: hill + labs + charge(104, h(104) - 17, '+', 13) + arr(124, h(124) - 16, 180, h(180) - 16, FORCE, null), eq: ['energy lost = q × (drop in volts)'] },
    { title: 'Only the drop matters', why: 'At the bottom all of that energy is motion. You never had to know the shape of the hill or how long it took.', svg: hill + labs + charge(262, h(262) - 17, '+', 13) + arr(280, h(280) - 14, 326, h(326) - 14, FORCE, null, { w: 4 }) + dash(40, 60, 316, 60) + arr(200, 62, 200, h(200) - 4, MUT, null, { w: 1.8 }) + small(208, 88, 'the drop', MUT, 'start'), eq: ['q V = ½ m v²'] },
  ];
}
// ---------- capacitor ----------
function capacitor() {
  const plates = rect(120, 40, 12, 150, LINE, INK, 2.4) + rect(208, 40, 12, 150, LINE, INK, 2.4);
  const wires = path('M120 115 H50 V222 H154 M186 222 H290 V115 H220') + line(154, 210, 154, 234, 3) + line(186, 215, 186, 229, 5);
  const ys = [52, 74, 96, 136, 160], q = (n) => ys.slice(0, n).map((y) => text(107, y + 6, '+', PLUS, 18) + text(233, y + 6, '−', MINUS, 18)).join('');
  const f = (n) => ys.slice(0, n).map((y) => arr(136, y, 204, y, E, null, { w: 2.2 })).join('');
  return [
    { title: 'Two plates and a gap', why: 'No charge can cross the gap. At first both plates are neutral.', svg: plates + wires + small(170, 246, 'battery'), eq: ['Q = 0'] },
    { title: 'The battery moves charge', why: 'It takes electrons off one plate and puts them on the other. One side becomes plus, the other minus, by the same amount.', svg: plates + wires + q(3) + small(170, 246, 'battery'), eq: ['Q = C V'] },
    { title: 'Energy waits in the gap', why: 'There is now a field between the plates. That is where the energy is. Connect the two sides and it all rushes out.', svg: plates + wires + q(5) + f(5) + small(170, 246, 'battery'), eq: ['U = ½ C V²'] },
  ];
}
// ---------- current ----------
function current() {
  const wire = (y, h, n) => rect(40, y - h / 2, 260, h, LINE, INK, 2.2, h / 2, 'fill-opacity=".5"') + Array.from({ length: n }, (_, i) => dot(62 + i * (216 / (n - 1)), y + (h > 20 ? (i % 3 - 1) * h / 4 : 0), FORCE, 4)).join('');
  const glow = (y, n) => Array.from({ length: n }, (_, i) => path(`M${70 + i * (200 / Math.max(1, n - 1))} ${y} q5 -6 0 -12 q-5 -6 0 -12`, COL.hot, 2)).join('');
  return [
    { title: 'Current is charge passing by', why: 'Stand at one spot in the wire and count the charge that passes in one second. That is the current, in amps.', svg: wire(110, 16, 9) + dash(170, 70, 170, 150, INK, 2) + arr(130, 170, 210, 170, FORCE, 'I'), eq: ['1 A = 1 coulomb each second'] },
    { title: 'Thin is hard, thick is easy', why: 'The same current has to squeeze through a thin wire, and has plenty of room in a thick one. Length makes it harder too.', svg: wire(80, 14, 9) + small(170, 58, 'thin: more resistance') + wire(170, 44, 15) + small(170, 214, 'thick: less resistance'), eq: ['R = ρ L ÷ A', 'V = I R'] },
    { title: 'Resistance makes heat', why: 'Pushing through resistance turns energy into heat. With the same current, the thin wire gets much hotter.', svg: glow(66, 6) + wire(80, 14, 9) + glow(142, 2) + wire(170, 44, 15) + small(170, 214, 'four times the area, a quarter of the heat'), eq: ['heat each second = I² R'] },
  ];
}
// ---------- circuit ----------
function circuit() {
  const zig = (x, y, s, c = COL.N) => rect(x - 26, y - 12, 52, 24, CARD, c, 2.4, 4) + text(x, y + 5, s, c, 13);
  const bat = line(28, 118, 60, 118, 3) + line(36, 130, 52, 130, 5) + text(66, 129, '12 V', INK, 13, 'start');
  const outer = path('M44 118 V40 H230 M44 130 V210 H230');
  const full = outer + path('M230 40 V66 M190 66 H280 M190 66 V170 M280 66 V170 M190 170 H280 M230 170 V210') + bat + zig(130, 40, '4 Ω') + zig(190, 118, '3 Ω', COL.T) + zig(280, 118, '6 Ω', COL.T);
  const mid = outer + path('M230 40 V210') + bat + zig(130, 40, '4 Ω') + zig(230, 118, '2 Ω', COL.T);
  const one6 = outer + path('M230 40 V210') + bat + zig(230, 118, '6 Ω', COL.F);
  return [
    { title: 'The circuit', why: 'Everything from the battery goes through the 4 Ω. Then the path splits in two.', svg: full, eq: ['find the current everywhere'] },
    { title: 'Shrink the pair', why: 'The 3 Ω and the 6 Ω are side by side. Together they act like one 2 Ω. Two paths are easier than one, so it is less than either.', svg: mid, eq: ['1/3 + 1/6 = 1/2  →  2 Ω'] },
    { title: 'Shrink again', why: 'Now there is one path: 4 Ω and then 2 Ω. Add them. The battery can’t tell this from the real circuit.', svg: one6 + text(130, 32, '2 A', FORCE, 14) + arr(110, 50, 150, 50, FORCE, null), eq: ['4 + 2 = 6 Ω', '12 ÷ 6 = 2 A'] },
    { title: 'Unfold it', why: 'Go back to the first picture with what you know. The 2 A splits, and more goes the easier way.', svg: full + text(130, 72, '2 A', FORCE, 13) + text(150, 146, '1.33 A', FORCE, 12) + text(312, 146, '0.67 A', FORCE, 12), eq: ['4 Ω takes 8 V, the pair gets 4 V', '1.33 + 0.67 = 2 A ✓'] },
  ];
}
// ---------- magnetic force ----------
function magforce() {
  const grid = [50, 110, 170, 230, 290].map((x) => [40, 90, 140, 190].map((y) => into(x, y)).join('')).join('');
  const ring = `<circle cx="170" cy="115" r="62" fill="none" stroke="${INK}" stroke-width="2" stroke-dasharray="5 5"/>`;
  return [
    { title: 'A field into the page', why: 'Each cross is the tail of an arrow going away from you. The field is the same everywhere here.', svg: grid, eq: ['⊗ = into the page'] },
    { title: 'A charge comes in', why: 'It moves right. The force is at a right angle to both the motion and the field. For a positive charge here, that is up.', svg: grid + charge(140, 165, '+', 13) + arr(156, 165, 214, 165, COL.N, 'v') + arr(140, 149, 140, 92, FORCE, 'F'), eq: ['F = q v B'] },
    { title: 'The path is a circle', why: 'As it turns, the force turns too, and always points to the middle. It bends the path but never changes the speed.', svg: grid + ring + charge(170, 177, '+', 12) + arr(184, 177, 236, 177, COL.N, 'v') + arr(170, 162, 170, 124, FORCE, null) + charge(232, 115, '+', 12) + arr(232, 101, 232, 56, COL.N, null) + arr(218, 115, 180, 115, FORCE, null), eq: ['r = m v ÷ (q B)'] },
  ];
}
// ---------- field made by a wire ----------
function wirefield() {
  const rings = [28, 54, 88].map((r, i) => `<circle cx="170" cy="120" r="${r}" fill="none" stroke="${B}" stroke-width="${3.4 - i}"/>` + arr(170 + r, 122, 170 + r, 112, B, null, { w: 3.4 - i, h: 9 })).join('');
  const w = circ(170, 120, 12, CARD, FORCE, 3) + dot(170, 120, FORCE, 4);
  const xs = [80, 110, 140, 170, 200, 230, 260], coil = xs.map((x) => circ(x, 66, 9, CARD, FORCE, 2.4) + dot(x, 66, FORCE, 3) + circ(x, 174, 9, CARD, FORCE, 2.4) + line(x - 4, 170, x + 4, 178, 2, FORCE) + line(x - 4, 178, x + 4, 170, 2, FORCE)).join('');
  return [
    { title: 'A wire, seen from its end', why: 'The dot means the current is coming out of the page at you.', svg: w + small(170, 156, 'current toward you'), eq: ['I, out of the page'] },
    { title: 'The field goes around it', why: 'Point your right thumb at yourself, along the current. Your fingers curl the way the field goes. It is weaker farther out.', svg: rings + w, eq: ['B = μ₀ I ÷ (2π r)'] },
    { title: 'Wind it into a coil', why: 'This is a long coil cut in half. Current comes out along the top and goes in along the bottom. Inside, every turn’s field points the same way.', svg: coil + [98, 120, 142].map((y) => arr(50, y, 284, y, B, null, { w: 3 })).join('') + small(170, 212, 'inside: strong and even'), eq: ['B = μ₀ n I'] },
  ];
}
// ---------- induction ----------
function induction() {
  const mag = (x) => rect(x, 100, 40, 40, '#f2b8a0', INK, 2.4) + text(x + 20, 126, 'S', INK, 15) + rect(x + 40, 100, 40, 40, '#a9d3ea', INK, 2.4) + text(x + 60, 126, 'N', INK, 15);
  const loop = `<ellipse cx="262" cy="120" rx="20" ry="62" fill="none" stroke="${INK}" stroke-width="5"/>`;
  const meter = (a) => circ(262, 218, 17, CARD, INK, 2.4) + line(262, 224, 262 + 13 * Math.sin(a), 224 - 14 * Math.cos(a), 2.4, COL.W) + line(262, 182, 262, 201, 2.4);
  const f = (x) => [-20, 0, 20].map((d) => arr(x, 120 + d * 0.8, x + 46, 120 + d * 1.5, B, null, { w: 2 })).join('');
  return [
    { title: 'A magnet at rest', why: 'Field passes through the loop, but nothing changes. The meter reads zero, however strong the magnet is.', svg: mag(50) + f(136) + loop + meter(0), eq: ['no change → no voltage'] },
    { title: 'Push it in', why: 'More and more field passes through the loop. While it is changing, there is a voltage, and current flows.', svg: mag(76) + arr(70, 162, 140, 162, FORCE, null) + small(104, 184, 'moving') + f(162) + loop + meter(0.8), eq: ['EMF = N × (change in flux) ÷ time'] },
    { title: 'The loop fights back', why: 'Its current makes a field pointing back at the magnet, and pushes it away. You have to do work to keep it coming.', svg: mag(76) + arr(250, 60, 176, 60, COL.W, null, { w: 3 }) + small(196, 46, 'the loop’s own push', COL.W) + arr(70, 162, 140, 162, FORCE, null) + small(104, 184, 'your push') + loop + meter(0.8), eq: ['Lenz: it opposes the change'] },
    { title: 'Pull it out', why: 'Now the field through the loop is shrinking. The current flips, and tries to hold the magnet back.', svg: mag(50) + arr(120, 162, 50, 162, FORCE, null) + small(84, 184, 'moving') + f(136) + loop + meter(-0.8), eq: ['opposite change → opposite current'] },
  ];
}
// ---------- LC ----------
function lc() {
  const wires = path('M80 100 V46 H260 V84 M80 122 V200 H260 V160');
  const cap = (q) => line(52, 100, 108, 100, 5) + line(52, 122, 108, 122, 5) + (q ? [62, 98].map((x) => text(x, 92, q > 0 ? '+' : '−', q > 0 ? PLUS : MINUS, 18) + text(x, 141, q > 0 ? '−' : '+', q > 0 ? MINUS : PLUS, 18)).join('') : '');
  const coil = path('M260 84 q22 9 0 19 q22 9 0 19 q22 9 0 19 q22 9 0 19', INK, 3.4);
  const bf = [246, 260, 274].map((x) => arr(x + 34, 160, x + 34, 88, B, null, { w: 2.2 })).join('');
  return [
    { title: 'Start: energy in the capacitor', why: 'The plates are charged. No current flows yet. It is like a swing held up high.', svg: wires + cap(1) + coil, eq: ['all of it in ½ C V²'] },
    { title: 'Middle: energy in the coil', why: 'The charge has rushed around, and the plates are empty. But the coil keeps the current going, like a swing at its lowest and fastest point.', svg: wires + cap(0) + coil + bf + arr(130, 46, 200, 46, FORCE, 'I', { lx: -44, ly: -14 }), eq: ['all of it in ½ L I²'] },
    { title: 'The other side', why: 'The current has filled the plates the opposite way. Next it all runs back. This repeats at a rhythm set only by L and C.', svg: wires + cap(-1) + coil, eq: ['f = 1 ÷ (2π√(L C))'] },
  ];
}
// ---------- EM wave ----------
function emwave() {
  const axis = arr(20, 110, 326, 110, MUT, null, { w: 1.6 });
  const e = path(wave(24, 300, 110, 58, 138), E, 3), b = path(wave(24, 300, 110, 22, 138), B, 3, 'stroke-dasharray="6 4"');
  const names = ['radio', 'micro', 'infrared', 'visible', 'UV', 'X-ray', 'gamma'], fill = ['#e8d6c4', '#efd0b0', '#f2b8a0', '#f5e08a', '#c9b6e8', '#a9d3ea', '#8fbad6'];
  const bar = names.map((n, i) => rect(8 + i * 46.4, 96, 46, 40, fill[i], INK, 1.4) + text(31 + i * 46.4, 120, n, '#222', 10)).join('');
  return [
    { title: 'An electric field that shakes', why: 'It points up, then down, then up again, and the whole pattern moves forward.', svg: axis + e + small(60, 34, 'electric', E), eq: ['one full wave = one wavelength λ'] },
    { title: 'And a magnetic one with it', why: 'The dashed wave is the magnetic field. It really points in and out of the page. Each one’s change keeps the other going.', svg: axis + e + b + small(60, 34, 'electric', E) + small(196, 146, 'magnetic', B), eq: ['c = f λ = 3.00 × 10⁸ m/s'] },
    { title: 'One thing, seven names', why: 'Radio and X-rays are the same kind of wave. Only the wavelength is different. Your eyes catch one thin slice.', svg: bar + arr(20, 160, 320, 160, INK, null, { w: 2 }) + small(20, 180, 'long waves', INK, 'start') + small(320, 180, 'short waves', INK, 'end') + small(170, 80, 'not to scale'), eq: ['shorter wave → more energy per photon'] },
  ];
}
// ---------- lens ----------
function lens() {
  const y0 = 120, L = 170, u = 4, f = 10 * u;                       // object 30, f 10, image 15 (cm), 4 px per cm
  const ax = line(14, y0, 326, y0, 1.6, MUT), gl = `<path d="M${L} 40 Q${L + 16} ${y0} ${L} 200 Q${L - 16} ${y0} ${L} 40 Z" fill="#a9d3ea" fill-opacity=".55" stroke="${INK}" stroke-width="2.2"/>`;
  const ox = L - 30 * u, ix = L + 15 * u, h = 52, hi = h / 2;
  const foc = dot(L - f, y0, INK, 4) + dot(L + f, y0, INK, 4) + small(L - f, y0 + 18, 'f', INK) + small(L + f + 9, y0 - 8, 'f', INK);
  const obj = arr(ox, y0, ox, y0 - h, COL.F, null, { w: 4 }) + small(ox, y0 + 18, 'candle');
  const slope = hi / (ix - L), ray1 = path(`M${ox} ${y0 - h} H${L} L${ix} ${y0 + hi} L${ix + 40} ${y0 + hi + 40 * (h + hi) / (ix - L)}`, COL.W, 2.2);
  const ray2 = path(`M${ox} ${y0 - h} L${L} ${y0} L${ix + 56} ${P(y0 + hi + 56 * slope)}`, COL.N, 2.2);
  const img = arr(ix, y0, ix, y0 + hi, COL.F, null, { w: 4 }) + small(ix + 48, y0 - 8, 'image');
  return [
    { title: 'The first ray', why: 'From the top of the candle, one ray goes straight across. The lens bends it so that it passes through the focal point f.', svg: ax + gl + foc + obj + ray1, eq: ['in level → out through f'] },
    { title: 'The second ray', why: 'Another ray goes through the middle of the lens. It hardly bends at all.', svg: ax + gl + foc + obj + ray1 + ray2, eq: ['through the middle → straight on'] },
    { title: 'Where they meet', why: 'The rays cross here, so this is where the image of the candle’s top lands. It is upside down, and half as tall.', svg: ax + gl + foc + obj + ray1 + ray2 + img, eq: ['1/f = 1/d_o + 1/d_i', '1/10 = 1/30 + 1/15'] },
  ];
}
// ---------- two slits ----------
function slits() {
  const bar = rect(96, 20, 8, 72, INK, INK, 0) + rect(96, 104, 8, 32, INK, INK, 0) + rect(96, 148, 8, 72, INK, INK, 0), wall = rect(306, 20, 8, 200, LINE, INK, 2);
  const arcs = (cy, c) => [28, 56, 84, 112, 140, 168].map((r) => { const t = 0.72; return path(`M${P(104 + r * Math.cos(t))} ${P(cy - r * Math.sin(t))} A${r} ${r} 0 0 1 ${P(104 + r * Math.cos(t))} ${P(cy + r * Math.sin(t))}`, c, 1.8); }).join('');
  const inc = [20, 44, 68].map((x) => line(x, 40, x, 200, 2, COL.W)).join('') + small(46, 28, 'laser', COL.W);
  const spots = [120, 78, 162, 36, 204].map((y) => rect(302, y - 9, 16, 18, '#f5c76b', INK, 1.4, 4)).join('');
  return [
    { title: 'Light spreads from each slit', why: 'Each slit is so narrow that light fans out after it, like ripples from a stone. Now there are two sets of ripples.', svg: inc + arcs(98, COL.W) + arcs(142, COL.N) + bar + wall, eq: ['two slits, a distance d apart'] },
    { title: 'Middle: same distance', why: 'The middle of the wall is equally far from both slits. The waves arrive in step, so it is bright.', svg: bar + wall + line(104, 98, 304, 120, 2.4, COL.W) + line(104, 142, 304, 120, 2.4, COL.N) + rect(302, 111, 16, 18, '#f5c76b', INK, 1.4, 4) + small(210, 170, 'same length', INK), eq: ['path difference = 0 → bright'] },
    { title: 'Off to the side', why: 'Here one path is longer. If the extra is exactly one wavelength, the waves are in step again. If it is half a wavelength, they cancel.', svg: bar + wall + line(104, 98, 304, 78, 2.4, COL.W) + line(104, 142, 304, 78, 2.4, COL.N) + rect(302, 69, 16, 18, '#f5c76b', INK, 1.4, 4) + small(214, 140, 'this one is longer', COL.N), eq: ['extra = 1 λ → bright', 'extra = ½ λ → dark'] },
    { title: 'So you get stripes', why: 'Bright and dark take turns along the wall. Measure the space between them, and you can work out the gap between the slits.', svg: bar + wall + spots + arr(270, 118, 270, 80, INK, null, { w: 1.8 }) + arr(270, 80, 270, 118, INK, null, { w: 1.8 }) + text(262, 104, 'Δy', INK, 14, 'end') + dash(108, 236, 302, 236) + small(205, 230, 'L', INK), eq: ['Δy = λ L ÷ d'] },
  ];
}

const PICS = { map, coulomb, field, gauss, potential, capacitor, current, circuit, magforce, wirefield, induction, lc, emwave, lens, slits };
export const EM_PICS = Object.keys(PICS);
export function buildEm(o) {
  if (o.kind !== 'em') return null;
  const f = PICS[one(o, 'pic', '')];
  if (!f) throw new Error('I don’t have that picture yet.');
  return { steps: f(), note: 'Not to scale. The picture shows the idea.' };
}

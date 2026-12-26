// Pictures for the Biology chapters: one small stepped drawing per chapter.
// A card asks for one with a line like:   *Setup:* bio pic=membrane | What gets through, and how
// Same shape as setup-fe.js: each function returns steps {title, why, svg, eq}. No DOM, so node can test it.
import { INK, MUT, LINE, CARD, COL, P, line, dash, text, rect, circ, dot, arr, one } from './setup-draw.js';

const RED = COL.W, BLUE = COL.N, GREEN = COL.F, PURPLE = COL.T, GOLD = COL.f;
const small = (x, y, s, c = MUT, a = 'middle') => text(x, y, s, c, 12, a);
const path = (d, c = INK, w = 2.6, fill = 'none', ex = '') => `<path d="${d}" fill="${fill}" stroke="${c}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round" ${ex}/>`;
const box = (x, y, w, h, s, c = INK, fill = CARD) => rect(x, y, w, h, fill, c, 2.4, 8) + text(x + w / 2, y + h / 2 + 5, s, c, 13);
const oval = (x, y, rx, ry, c = INK, w = 2.6, fill = CARD, ex = '') => `<ellipse cx="${P(x)}" cy="${P(y)}" rx="${rx}" ry="${ry}" fill="${fill}" stroke="${c}" stroke-width="${w}" ${ex}/>`;
const dim = (s, on) => `<g opacity="${on ? 1 : 0.22}">${s}</g>`;

// ---------- 1 · levels ----------
function levels() {
  const L = [['atoms and molecules', 'water, sugar, DNA', BLUE], ['cell', 'the smallest living thing', GREEN], ['organism', 'one plant, one person', GOLD], ['ecosystem', 'everyone, plus the place', PURPLE]];
  const pic = (n) => L.map(([a, b, c], i) => dim(rect(40 + i * 12, 190 - i * 56, 260 - i * 24, 46, CARD, c, 2.6, 8) + text(170, 209 - i * 56, a, c, 14) + small(170, 226 - i * 56, b), i < n)).join('');
  return [
    { title: 'Molecules', why: 'Not alive by themselves. But their shapes decide everything above them. Chapters 2 and 3.', svg: pic(1), eq: ['parts'] },
    { title: 'The cell', why: 'Here life begins. A cell uses energy, follows instructions and makes more cells. Chapters 4 to 16.', svg: pic(2), eq: ['parts → something alive'] },
    { title: 'The organism', why: 'Some living things are one cell. You are around 30 trillion, sharing the work.', svg: pic(3), eq: ['many cells → one body'] },
    { title: 'Populations and ecosystems', why: 'Groups change over generations, and depend on each other for energy. Chapters 17 and 18.', svg: pic(4), eq: ['many bodies → a living world'] },
  ];
}
// ---------- 2 · water ----------
function water() {
  const mol = (x, y, a = 0, signs = true) => { const h = [a + 38, a - 38 + 0].map((d) => { const t = (d + 90) * Math.PI / 180; return [x + 30 * Math.cos(t), y + 30 * Math.sin(t)]; }); return h.map(([hx, hy]) => line(x, y, hx, hy, 4) + circ(hx, hy, 11, CARD, BLUE, 2.4) + text(hx, hy + 5, 'H', BLUE, 12)).join('') + circ(x, y, 18, CARD, RED, 3) + text(x, y + 5, 'O', RED, 15) + (signs ? text(x, y - 24, '−', RED, 18) + h.map(([hx, hy]) => text(hx, hy + 25, '+', BLUE, 15)).join('') : ''); };
  return [
    { title: 'One lopsided molecule', why: 'Oxygen pulls harder on the shared electrons. So its side is a little negative, and the hydrogen side a little positive.', svg: mol(170, 100), eq: ['H₂O: one side −, the other +'] },
    { title: 'They stick to each other', why: 'The plus side of one is drawn to the minus side of the next. That weak pull is a hydrogen bond, drawn dashed.', svg: mol(170, 50, 0, false) + mol(110, 150, 0, false) + mol(230, 150, 0, false) + dash(150, 84, 116, 130, GOLD, 3) + dash(190, 84, 224, 130, GOLD, 3), eq: ['weak alone, strong in a crowd'] },
    { title: 'And to anything with a charge', why: 'Here is a sodium ion from salt. Water turns its oxygen side to it, surrounds it and carries it off. That is dissolving.', svg: circ(170, 122, 20, '#f7ddd0', INK, 2.6) + text(170, 127, 'Na⁺', INK, 13) + [[170, 66, 180], [170, 178, 0], [104, 122, 90], [236, 122, -90]].map(([x, y, a]) => mol(x, y, a, false)).join(''), eq: ['salt dissolves, oil doesn’t'] },
  ];
}
// ---------- 3 · polymers ----------
function polymer() {
  const bead = (x, y, c = GOLD) => circ(x, y, 17, '#f7e3b8', c, 2.6), w = (x, y) => circ(x, y, 11, '#a9d3ea', BLUE, 2) + text(x, y + 4, 'H₂O', '#1d3f55', 9);
  const chain = (n, x0, y) => line(x0, y, x0 + (n - 1) * 48, y, 5) + Array.from({ length: n }, (_, i) => bead(x0 + i * 48, y)).join('');
  return [
    { title: 'Single beads', why: 'Small molecules of the same family: sugars, or amino acids, or nucleotides.', svg: [74, 138, 202, 266].map((x) => bead(x, 110)).join(''), eq: ['4 beads'] },
    { title: 'Join them, and water comes off', why: 'Each join lets go of one water molecule. Four beads need three joins, so three waters leave.', svg: chain(4, 98, 110) + [122, 170, 218].map((x) => arr(x, 98, x, 66, BLUE, null, { w: 2 }) + w(x, 50)).join(''), eq: ['dehydration: build'] },
    { title: 'Put water back, and it comes apart', why: 'This is digestion. An enzyme uses one water to cut each link.', svg: line(74, 110, 122, 110, 5) + bead(74, 110) + bead(122, 110) + line(218, 110, 266, 110, 5) + bead(218, 110) + bead(266, 110) + arr(170, 62, 170, 100, BLUE, null, { w: 2.4 }) + w(170, 48), eq: ['hydrolysis: break'] },
  ];
}
// ---------- 4 · cell ----------
function cell() {
  const skin = oval(170, 124, 156, 108, INK, 3, '#f6efe0');
  const nuc = (on) => dim(circ(100, 124, 44, '#dcd0ee', PURPLE, 3) + text(100, 118, 'nucleus', PURPLE, 13) + small(100, 136, 'DNA', PURPLE), on);
  const er = (on) => dim([0, 1, 2].map((i) => path(`M${156 + i * 13} 70 q10 26 0 54 q-10 28 0 54`, BLUE, 4)).join('') + [[150, 84], [150, 112], [150, 140], [150, 166]].map(([x, y]) => dot(x, y, INK, 4)).join('') + small(172, 58, 'rough ER', BLUE), on);
  const gol = (on) => dim([0, 1, 2, 3].map((i) => path(`M${214 + i * 9} 100 q12 22 0 46`, GOLD, 5)).join('') + small(236, 90, 'Golgi', GOLD), on);
  const mito = (on) => dim(oval(238, 186, 30, 14, RED, 2.6, '#f7ddd0') + path('M216 186 l7 -8 l7 16 l7 -16 l7 16 l7 -16 l7 8', RED, 1.8) + small(232, 168, 'mitochondrion', RED), on);
  const bub = (x, y) => circ(x, y, 9, '#f7e3b8', GOLD, 2.2) + dot(x, y, INK, 3);
  return [
    { title: 'The instructions', why: 'The nucleus keeps the DNA. A copy of one instruction leaves through its pores.', svg: skin + nuc(1) + er(0) + gol(0) + mito(0), eq: ['nucleus: the plans'] },
    { title: 'The workshop', why: 'Ribosomes (the dots) read the copy and build a protein. The rough ER folds it.', svg: skin + nuc(1) + er(1) + gol(0) + mito(0), eq: ['ribosomes: build', 'rough ER: fold'] },
    { title: 'Shipping', why: 'A small bubble carries the protein to the Golgi. There it is finished, labeled and sent to the edge of the cell.', svg: skin + nuc(1) + er(1) + gol(1) + mito(0) + bub(202, 122) + bub(270, 120) + bub(300, 124) + arr(310, 124, 336, 124, GOLD, null), eq: ['Golgi: sort and ship'] },
    { title: 'The power', why: 'None of this is free. Mitochondria turn food into ATP, which pays for every step.', svg: skin + nuc(1) + er(1) + gol(1) + mito(1), eq: ['mitochondria: energy'] },
  ];
}
// ---------- 5 · membrane ----------
function membrane() {
  const lip = (x, up) => circ(x, up ? 98 : 158, 7, '#a9d3ea', BLUE, 1.8) + line(x - 3, up ? 105 : 151, x - 3, up ? 126 : 130, 1.8, GOLD) + line(x + 3, up ? 105 : 151, x + 3, up ? 126 : 130, 1.8, GOLD);
  const skip = (g) => Array.from({ length: 21 }, (_, i) => 10 + i * 16).filter((x) => !g.some(([a, b]) => x > a && x < b)).map((x) => lip(x, 1) + lip(x, 0)).join('');
  const labs = small(8, 20, 'outside', MUT, 'start') + small(8, 242, 'inside', MUT, 'start');
  const door = (x, c) => rect(x - 20, 88, 13, 80, '#dcd0ee', c, 2.2, 5) + rect(x + 7, 88, 13, 80, '#dcd0ee', c, 2.2, 5);
  const o2 = [[52, 40], [80, 56], [60, 70]].map(([x, y]) => dot(x, y, RED, 5)).join('') + arr(66, 78, 66, 192, RED, null, { w: 2.4 }) + small(66, 214, 'O₂', RED);
  const chan = door(170, PURPLE) + [[152, 40], [172, 54], [190, 38], [166, 70]].map(([x, y]) => dot(x, y, GREEN, 5)).join('') + arr(170, 78, 170, 192, GREEN, null, { w: 2.4 }) + small(170, 214, 'sugar', GREEN);
  const pump = door(276, GOLD) + [[258, 44], [276, 34], [294, 46], [268, 60], [288, 64]].map(([x, y]) => dot(x, y, BLUE, 5)).join('') + dot(276, 196, BLUE, 5) + arr(276, 186, 276, 76, BLUE, null, { w: 2.4 }) + small(276, 220, 'Na⁺', BLUE) + small(318, 82, 'ATP', GOLD);
  return [
    { title: 'Two layers, tails inside', why: 'The heads like water, so they face it. The tails avoid it, so they hide in the middle. That oily middle is the wall.', svg: labs + skip([]), eq: ['small and oily: gets through', 'charged or big: stopped'] },
    { title: 'Straight through', why: 'Oxygen is tiny with no charge. It slips between, from where there is more to where there is less.', svg: labs + skip([]) + o2, eq: ['diffusion: free'] },
    { title: 'Through a door', why: 'Sugar can’t cross the oily part. A protein gives it a way in. It still only goes from more to less.', svg: labs + skip([[146, 194]]) + o2 + chan, eq: ['facilitated diffusion: free'] },
    { title: 'Pushed uphill', why: 'Here sodium is sent out, where there is already plenty. That never happens by itself. The cell pays with ATP.', svg: labs + skip([[146, 194], [246, 304]]) + o2 + chan + pump, eq: ['active transport: costs ATP'] },
  ];
}
// ---------- 6 · enzyme ----------
function enzyme() {
  const ax = arr(30, 214, 326, 214, INK, null, { w: 2 }) + arr(30, 214, 30, 16, INK, null, { w: 2 }) + small(322, 232, 'progress', INK, 'end') + small(38, 20, 'energy', INK, 'start');
  const hill = (h, c, w = 3.4, ex = '') => path(`M44 120 H86 C130 120 128 ${h} 170 ${h} C212 ${h} 210 180 254 180 H312`, c, w, 'none', ex);
  const labs = small(64, 110, 'start', INK) + small(284, 200, 'finish', INK);
  return [
    { title: 'A hill in the way', why: 'The finish is lower than the start, so the reaction “wants” to go. But first it must get over the hill, and few molecules can.', svg: ax + hill(34, RED) + labs + arr(170, 118, 170, 40, RED, null, { w: 2 }) + dash(86, 120, 200, 120), eq: ['the hill = activation energy'] },
    { title: 'The enzyme lowers the hill', why: 'It holds the molecule in just the right way. Now many more can get over, millions of times faster in some cases.', svg: ax + hill(34, RED, 2.4, 'stroke-dasharray="6 5"') + hill(88, GREEN) + labs + small(214, 64, 'without', RED, 'start') + small(170, 80, 'with', GREEN), eq: ['lower hill → faster'] },
    { title: 'What did not change', why: 'The start and the finish are where they were. The enzyme changes how fast, never which way or how much energy comes out.', svg: ax + hill(88, GREEN) + labs + dash(86, 120, 312, 120) + arr(296, 122, 296, 176, BLUE, null, { w: 2.2 }) + small(288, 150, 'same drop', BLUE, 'end'), eq: ['same start, same finish'] },
  ];
}
// ---------- 7 · respiration ----------
function respiration() {
  const mem = rect(112, 20, 222, 200, '#f7ddd0', RED, 2.6, 26, 'fill-opacity=".45"') + small(222, 238, 'mitochondrion', RED) + small(52, 238, 'cytoplasm');
  const gly = box(10, 88, 88, 48, 'glycolysis', GOLD), cyc = (on) => dim(circ(174, 112, 40, CARD, BLUE, 3) + text(174, 108, 'citric acid', BLUE, 12) + text(174, 124, 'cycle', BLUE, 12), on), etc = (on) => dim(box(244, 82, 80, 60, 'ATP wheel', GREEN), on);
  const atp = (x, y, s) => text(x, y, s, GREEN, 14);
  return [
    { title: 'Split it', why: 'In the cytoplasm, one glucose becomes two pyruvates. That makes 2 ATP, and needs no oxygen.', svg: mem + arr(54, 44, 54, 82, INK, null) + small(54, 36, 'glucose', INK) + gly + cyc(0) + etc(0) + atp(54, 162, '2 ATP'), eq: ['1 glucose → 2 pyruvate'] },
    { title: 'Take it apart', why: 'In the mitochondrion the last carbons come off as CO₂, which you breathe out. The energy is loaded onto carriers.', svg: mem + gly + arr(100, 112, 130, 112, INK, null) + cyc(1) + etc(0) + atp(54, 162, '2 ATP') + atp(174, 176, '2 ATP') + arr(174, 70, 174, 36, MUT, null) + small(196, 40, 'CO₂', MUT, 'start'), eq: ['carbon leaves as CO₂'] },
    { title: 'Cash it in', why: 'The carriers drop their electrons down a chain. That pumps H⁺, which flows back through a wheel that makes ATP. Oxygen takes the used electrons and becomes water.', svg: mem + gly + arr(100, 112, 130, 112, INK, null) + cyc(1) + arr(216, 112, 242, 112, INK, null) + etc(1) + atp(54, 162, '2 ATP') + atp(174, 176, '2 ATP') + atp(284, 168, 'about 26') + arr(284, 48, 284, 78, BLUE, null) + small(284, 40, 'O₂', BLUE) + small(284, 200, '→ water', BLUE), eq: ['total: about 30 ATP'] },
  ];
}
// ---------- 8 · photosynthesis ----------
function photosynthesis() {
  const leaf = rect(14, 40, 312, 160, '#cfe5c4', GREEN, 2.8, 30, 'fill-opacity=".5"') + small(170, 220, 'chloroplast', GREEN);
  const a = rect(32, 84, 104, 72, CARD, GOLD, 2.6, 8) + text(84, 116, 'light', GOLD, 14) + text(84, 134, 'reactions', GOLD, 14);
  const b = (on) => dim(rect(204, 84, 104, 72, CARD, BLUE, 2.6, 8) + text(256, 116, 'Calvin', BLUE, 14) + text(256, 134, 'cycle', BLUE, 14), on);
  const inA = arr(56, 10, 56, 80, GOLD, null, { w: 3.4 }) + small(66, 18, 'light', GOLD, 'start') + arr(108, 32, 108, 80, INK, null) + small(116, 30, 'water', INK, 'start'), o2 = arr(84, 158, 84, 236, RED, null) + small(94, 240, 'O₂', RED, 'start');
  const pay = arr(138, 106, 200, 106, GREEN, null) + small(169, 98, 'ATP', GREEN) + small(169, 124, 'NADPH', GREEN);
  return [
    { title: 'Catch the light', why: 'Light knocks electrons loose in chlorophyll. Water is split to replace them, and its oxygen goes off as O₂.', svg: leaf + a + b(0) + inA + o2, eq: ['water + light → O₂ + energy'] },
    { title: 'Hand over the energy', why: 'The energy is stored in ATP and NADPH. They are the only link between the two halves.', svg: leaf + a + b(0) + inA + o2 + pay, eq: ['energy carried by ATP, NADPH'] },
    { title: 'Build the sugar', why: 'The Calvin cycle spends that energy to join CO₂ from the air into sugar. No light needed here, only what the first half made.', svg: leaf + a + b(1) + inA + o2 + pay + arr(256, 10, 256, 80, INK, null) + small(266, 18, 'CO₂', INK, 'start') + arr(256, 158, 256, 236, PURPLE, null) + small(266, 240, 'sugar', PURPLE, 'start'), eq: ['CO₂ + energy → sugar'] },
  ];
}
// ---------- 9 · signal ----------
function signal() {
  const mem = rect(0, 78, 340, 14, '#f7e3b8', GOLD, 2), rec = rect(56, 62, 34, 48, '#dcd0ee', PURPLE, 2.6, 7) + small(50, 128, 'receptor', PURPLE);
  const lig = (y) => `<polygon points="73,${y + 14} 61,${y - 6} 85,${y - 6}" fill="${RED}"/>`, labs = small(334, 66, 'outside', MUT, 'end') + small(334, 110, 'inside', MUT, 'end');
  const dots = [[118, 150], [136, 166], [112, 180], [140, 190], [124, 206]].map(([x, y]) => dot(x, y, BLUE, 5)).join('') + small(126, 230, 'cAMP', BLUE);
  const many = Array.from({ length: 24 }, (_, i) => dot(252 + (i % 6) * 13, 146 + Math.floor(i / 6) * 14, GREEN, 4)).join('') + small(284, 216, 'glucose', GREEN);
  return [
    { title: 'Knock', why: 'The message lands on a receptor that fits it. It never enters the cell.', svg: mem + rec + lig(44) + labs, eq: ['reception'] },
    { title: 'Pass it on', why: 'The receptor changes shape on the inside. That sets off many small messengers, which spread the news.', svg: mem + rec + lig(44) + labs + arr(94, 126, 112, 142, INK, null) + dots, eq: ['transduction', '1 → about 100'] },
    { title: 'Act', why: 'They switch on enzymes, and each enzyme does its job again and again. One message has become a flood.', svg: mem + rec + lig(44) + labs + arr(94, 126, 112, 142, INK, null) + dots + arr(154, 176, 174, 176, INK, null) + box(178, 156, 58, 40, 'enzyme', GOLD) + many, eq: ['response', '1 → about 1,000,000'] },
  ];
}
// ---------- chromosomes, shared by 10 and 11 ----------
const X = (x, y, c, s = 1, tip = null) => path(`M${x - 9 * s} ${y - 17 * s} Q${x} ${y} ${x - 9 * s} ${y + 17 * s}`, c, 6 * s) + path(`M${x + 9 * s} ${y - 17 * s} Q${x} ${y} ${x + 9 * s} ${y + 17 * s}`, c, 6 * s) + (tip ? path(`M${x + 6.4 * s} ${y + 11 * s} L${x + 9 * s} ${y + 17 * s}`, tip, 6 * s) : '') + dot(x, y, INK, 3);
const I = (x, y, c, s = 1, tip = null) => line(x, y - 16 * s, x, y + 16 * s, 6 * s, c) + (tip ? line(x, y + 8 * s, x, y + 16 * s, 6 * s, tip) : '') + dot(x, y, INK, 2.6);
const ring = (x, y, r, ry = r) => oval(x, y, r, ry, INK, 2.6, '#f6efe0');
// ---------- 10 · mitosis ----------
function mitosis() {
  const rope = (x1, x2, ys) => ys.map((y) => line(x1, 120, 170, y, 1.4, MUT) + line(x2, 120, 170, y, 1.4, MUT)).join('');
  return [
    { title: 'Copy', why: 'This cell has 4 chromosomes: two pairs, red from one parent and blue from the other. Each has been copied, so it looks like an X.', svg: ring(170, 120, 96) + X(130, 90, RED) + X(206, 96, BLUE) + X(140, 156, BLUE, 0.7) + X(202, 154, RED, 0.7), eq: ['4 chromosomes, 8 chromatids'] },
    { title: 'Line up', why: 'Ropes from both ends grab each X and bring it to the middle, in single file.', svg: ring(170, 120, 118, 104) + rope(60, 280, [44, 94, 144, 194]) + X(170, 44, RED) + X(170, 94, BLUE) + X(170, 144, RED, 0.7) + X(170, 194, BLUE, 0.7), eq: ['metaphase: in the middle'] },
    { title: 'Pull apart', why: 'Each X splits, and one copy goes each way. Both sides get exactly the same set.', svg: ring(170, 120, 150, 100) + [60, 280].map((x) => I(x + (x < 170 ? 26 : -26), 70, RED) + I(x + (x < 170 ? 14 : -14), 106, BLUE) + I(x + (x < 170 ? 14 : -14), 142, RED, 0.7) + I(x + (x < 170 ? 26 : -26), 172, BLUE, 0.7)).join('') + arr(150, 120, 112, 120, MUT, null) + arr(190, 120, 228, 120, MUT, null), eq: ['anaphase: copies separate'] },
    { title: 'Two matching cells', why: 'Count them: 4 chromosomes in each, the same 4 the first cell had.', svg: ring(90, 120, 72) + ring(250, 120, 72) + [90, 250].map((x) => I(x - 30, 104, RED) + I(x - 6, 120, BLUE) + I(x + 16, 112, RED, 0.7) + I(x + 36, 126, BLUE, 0.7)).join(''), eq: ['4 → 4 and 4'] },
  ];
}
// ---------- 11 · meiosis ----------
function meiosis() {
  const quad = [[60, RED, BLUE, null, null], [133, RED, BLUE, BLUE, null], [207, BLUE, RED, RED, null], [280, BLUE, RED, null, null]];
  return [
    { title: 'Find your partner', why: 'The same 4 chromosomes, already copied. This time the pairs come together, red beside blue.', svg: ring(170, 120, 100) + X(146, 88, RED) + X(182, 88, BLUE) + X(150, 160, RED, 0.7) + X(178, 160, BLUE, 0.7), eq: ['2 pairs, each copied'] },
    { title: 'Swap pieces', why: 'While they touch, partners trade matching ends. Now no chromosome is purely from one parent. (Only the large pair is shown trading.)', svg: ring(170, 120, 100) + X(146, 88, RED, 1, BLUE) + X(182, 88, BLUE, 1, RED) + X(150, 160, RED, 0.7) + X(178, 160, BLUE, 0.7), eq: ['crossing over'] },
    { title: 'First split: separate the pairs', why: 'One of each pair goes each way. The number is now cut in half. Which side each one goes to is pure chance.', svg: ring(90, 120, 70) + ring(250, 120, 70) + X(74, 108, RED, 1, BLUE) + X(112, 134, BLUE, 0.7) + X(234, 108, BLUE, 1, RED) + X(272, 134, RED, 0.7), eq: ['4 → 2 and 2', 'still copied'] },
    { title: 'Second split: separate the copies', why: 'Like mitosis. The result is four cells, with 2 chromosomes each, and no two alike.', svg: quad.map(([x, a, b, t]) => ring(x, 120, 33, 52) + I(x - 9, 116, a, 1, t) + I(x + 11, 124, b, 0.7)).join(''), eq: ['four cells, all different'] },
  ];
}
// ---------- 12 · Punnett ----------
function punnett() {
  const x0 = 110, y0 = 60, s = 74, L = ['A', 'a'], fill = { AA: '#cfe5c4', Aa: '#f7e3b8', aa: '#f2b8a0' };
  const heads = L.map((l, i) => text(x0 + s * (i + 0.5), y0 - 10, l, BLUE, 20) + text(x0 - 18, y0 + s * (i + 0.5) + 7, l, RED, 20)).join('') + small(x0 + s, 20, 'father Aa', BLUE) + small(42, y0 + s + 4, 'mother Aa', RED);
  const grid = (show, only) => [0, 1].map((r) => [0, 1].map((c) => { const g = r === 0 && c === 0 ? 'AA' : r === 1 && c === 1 ? 'aa' : 'Aa'; return rect(x0 + c * s, y0 + r * s, s, s, show ? fill[g] : CARD, INK, 2.4, 0, only && g === 'aa' ? 'opacity=".25"' : '') + (show ? text(x0 + s * (c + 0.5), y0 + s * (r + 0.5) + 7, g, '#222', 20) : ''); }).join('')).join('');
  return [
    { title: 'What each parent can give', why: 'Each parent is Aa, healthy but a carrier. Each passes on one letter, A or a, with equal chance.', svg: heads + grid(false), eq: ['half A, half a'] },
    { title: 'Fill in the boxes', why: 'Each box takes one letter from the top and one from the side. The four boxes are equally likely.', svg: heads + grid(true), eq: ['1 AA : 2 Aa : 1 aa'] },
    { title: 'Read the chances', why: 'Only aa has the disease: 1 box of 4. If you already know a person is healthy, cross that box out. Of the 3 left, 2 are carriers.', svg: heads + grid(true, true) + line(x0 + s + 8, y0 + s + 8, x0 + 2 * s - 8, y0 + 2 * s - 8, 4, RED), eq: ['ill: 1 in 4', 'carrier, if healthy: 2 in 3'] },
  ];
}
// ---------- 13 · DNA ----------
const PAIR = { A: 'T', T: 'A', G: 'C', C: 'G' }, BASE = { A: GREEN, T: RED, G: GOLD, C: BLUE, U: PURPLE };
const strand = (seq, x, y, dx, up, gap = 24) => line(x - 12, y, x + (seq.length - 1) * dx + 12, y, 4) + [...seq].map((b, i) => line(x + i * dx, y, x + i * dx, y + (up ? gap : -gap) * 0.4, 3, BASE[b]) + text(x + i * dx, y + (up ? gap * 0.4 + 14 : -gap * 0.4 - 4), b, BASE[b], 15)).join('');
function dna() {
  const s = 'ATGCCGTA', c = [...s].map((b) => PAIR[b]).join(''), ends = (y, a, b) => small(28, y + 4, a, INK) + small(312, y + 4, b, INK);
  const at = (seq, y, up) => strand(seq, 58, y, 32, up);
  return [
    { title: 'Two strands that fit', why: 'A always faces T, and G always faces C. The strands run in opposite directions.', svg: at(s, 92, true) + at(c, 148, false) + ends(92, '5′', '3′') + ends(148, '3′', '5′'), eq: ['A–T, G–C'] },
    { title: 'Open it', why: 'An enzyme pulls the two apart. Each strand alone still tells you exactly what the other one was.', svg: at(s, 50, true) + at(c, 192, false) + ends(50, '5′', '3′') + ends(192, '3′', '5′') + arr(170, 116, 170, 90, MUT, null) + arr(170, 128, 170, 154, MUT, null), eq: ['each strand is a mold'] },
    { title: 'Fill in both', why: 'New letters (on the blue lines) pair up with each old strand. Now there are two molecules, the same as the first. Each is half old, half new.', svg: at(s, 24, true) + at(c, 84, false).replace(`stroke="${INK}"`, `stroke="${BLUE}"`) + at(s, 150, true).replace(`stroke="${INK}"`, `stroke="${BLUE}"`) + at(c, 210, false) + small(312, 28, 'old', INK) + small(312, 88, 'new', BLUE) + small(312, 154, 'new', BLUE) + small(312, 214, 'old', INK), eq: ['semiconservative'] },
  ];
}
// ---------- 14 · gene to protein ----------
function geneflow() {
  const tpl = 'TACAAACCGATT', rna = [...tpl].map((b) => ({ A: 'U', T: 'A', G: 'C', C: 'G' }[b])).join('');
  const code = { AUG: 'Met', UUU: 'Phe', GGC: 'Gly', UAA: 'stop' }, cod = rna.match(/.../g);
  const t = strand(tpl, 38, 40, 24, true), r = strand(rna, 38, 104, 24, false).replace(`stroke="${INK}"`, `stroke="${PURPLE}"`);
  const cuts = cod.map((c, i) => rect(27 + i * 72, 78, 70, 32, 'none', PURPLE, 2, 6)).join('');
  const aa = cod.map((c, i) => arr(62 + i * 72, 114, 62 + i * 72, 144, MUT, null, { w: 2 }) + (code[c] === 'stop' ? text(62 + i * 72, 176, 'stop', RED, 14) : (i ? line(62 + (i - 1) * 72 + 22, 171, 62 + i * 72 - 22, 171, 5) : '') + circ(62 + i * 72, 171, 22, '#f7e3b8', GOLD, 2.6) + text(62 + i * 72, 176, code[c], '#222', 13))).join('');
  return [
    { title: 'The gene', why: 'One strand of the DNA is used as the template. It never leaves the nucleus.', svg: t + small(170, 16, 'DNA template', INK), eq: ['DNA'] },
    { title: 'Copy it', why: 'RNA letters pair with the template. RNA uses U where DNA would use T. This copy can travel.', svg: t + r + small(170, 16, 'DNA template', INK) + small(170, 128, 'mRNA', PURPLE), eq: ['transcription: DNA → mRNA'] },
    { title: 'Read it in threes', why: 'A ribosome reads three letters at a time and adds one amino acid for each. The last three say stop.', svg: t + r + cuts + aa + small(170, 16, 'DNA template', INK) + small(134, 214, 'protein', GOLD), eq: ['translation: mRNA → protein'] },
  ];
}
// ---------- 15 · operon ----------
function operon() {
  const dnaL = line(10, 150, 330, 150, 5) + rect(40, 138, 56, 24, '#a9d3ea', INK, 2) + small(68, 180, 'landing place') + rect(110, 138, 40, 24, '#f2b8a0', INK, 2) + small(130, 194, 'switch') + rect(170, 138, 146, 24, '#cfe5c4', INK, 2) + text(243, 155, 'lactose genes', '#222', 12);
  const rep = (x, y) => path(`M${x - 22} ${y} q0 -30 22 -30 q22 0 22 30 l-10 0 l-4 -8 l-16 0 l-4 8 z`, RED, 2.6, '#f2b8a0') + small(x, y - 38, 'repressor', RED);
  const pol = (x, dx = -14) => oval(x, 128, 25, 17, PURPLE, 2.6, '#dcd0ee') + small(x + dx, 104, 'polymerase', PURPLE), lac = (x, y) => `<polygon points="${x},${y - 8} ${x + 8},${y} ${x},${y + 8} ${x - 8},${y}" fill="${GOLD}"/>`;
  return [
    { title: 'No lactose: blocked', why: 'The repressor sits on the switch. The enzyme that copies genes lands, but can’t get past.', svg: dnaL + pol(66) + rep(130, 138), eq: ['genes OFF'] },
    { title: 'Lactose arrives', why: 'It fits into the repressor and changes its shape. The repressor lets go of the DNA.', svg: dnaL + pol(66) + rep(180, 74) + lac(180, 56) + lac(230, 40) + lac(256, 62) + small(290, 54, 'lactose', GOLD), eq: ['lactose removes the block'] },
    { title: 'The way is open', why: 'Now the genes are copied and the enzymes get made. They use up the lactose. When it’s gone, the repressor goes back, and the switch turns itself off.', svg: dnaL + pol(240, 24) + arr(100, 122, 200, 122, PURPLE, null) + path('M214 110 q-20 -30 -46 -22 q-22 6 -40 -14', PURPLE, 3) + small(120, 64, 'mRNA', PURPLE), eq: ['genes ON'] },
  ];
}
// ---------- 16 · cloning ----------
function cloning() {
  const cx = 84, cy = 110, r = 50, arc = (a0, a1, c, w, R = r, X0 = cx, Y0 = cy) => { const q = (a) => [X0 + R * Math.cos(a * Math.PI / 180), Y0 - R * Math.sin(a * Math.PI / 180)], [x1, y1] = q(a0), [x2, y2] = q(a1); return path(`M${P(x1)} ${P(y1)} A${R} ${R} 0 ${a1 - a0 > 180 ? 1 : 0} 0 ${P(x2)} ${P(y2)}`, c, w); };
  const bug = (x, y, s = 1) => rect(x - 34 * s, y - 18 * s, 68 * s, 36 * s, '#cfe5c4', GREEN, 2.4, 18 * s) + arc(110, 430, BLUE, 2.6, 9 * s, x, y) + arc(70, 110, RED, 4, 9 * s, x, y);
  return [
    { title: 'Cut both', why: 'The same scissors open the ring and cut out the human gene. So the loose ends match.', svg: arc(112, 428, BLUE, 7) + small(cx, 186, 'bacterial ring', BLUE) + line(190, 110, 230, 110, 5, MUT) + line(230, 110, 282, 110, 8, RED) + line(282, 110, 322, 110, 5, MUT) + small(256, 92, 'insulin gene', RED) + dash(230, 96, 230, 124, INK, 2) + dash(282, 96, 282, 124, INK, 2) + small(256, 186, 'human DNA'), eq: ['restriction enzyme: cut'] },
    { title: 'Paste', why: 'The gene drops into the gap, and another enzyme seals it. The ring now carries a human instruction.', svg: arc(112, 428, BLUE, 7, 58, 170, 116) + arc(68, 112, RED, 9, 58, 170, 116) + small(170, 42, 'insulin gene', RED), eq: ['ligase: glue'] },
    { title: 'Grow', why: 'Put the ring back into a bacterium. Each time it divides, it copies the ring too. A tank of them makes insulin all day.', svg: bug(170, 36) + arr(150, 60, 104, 86, MUT, null) + arr(190, 60, 236, 86, MUT, null) + bug(92, 112) + bug(248, 112) + [44, 128, 212, 296].map((x) => bug(x, 192, 0.9)).join('') + arr(84, 136, 58, 166, MUT, null, { w: 2 }) + arr(100, 136, 122, 166, MUT, null, { w: 2 }) + arr(240, 136, 218, 166, MUT, null, { w: 2 }) + arr(256, 136, 282, 166, MUT, null, { w: 2 }), eq: ['1 → 2 → 4 → billions'] },
  ];
}
// ---------- 17 · selection ----------
function selection() {
  const pos = Array.from({ length: 20 }, (_, i) => [54 + (i % 5) * 58, 44 + Math.floor(i / 5) * 48]), tough = [7, 13];
  const germ = ([x, y], t) => oval(x, y, 18, 11, t ? RED : BLUE, 2.6, t ? '#f2b8a0' : '#cfe3ef'), dead = ([x, y]) => `<g opacity=".3">${oval(x, y, 18, 11, MUT, 2, 'none')}</g>` + line(x - 7, y - 7, x + 7, y + 7, 2.4, MUT) + line(x - 7, y + 7, x + 7, y - 7, 2.4, MUT);
  return [
    { title: 'They already differ', why: 'Before any drug, two of these twenty happen to have a mutation that protects them (red). It came by chance.', svg: pos.map((p, i) => germ(p, tough.includes(i))).join(''), eq: ['2 of 20 are resistant'] },
    { title: 'The drug arrives', why: 'It kills the ones it can. The two red ones were not made by the drug. They were already there.', svg: pos.map((p, i) => (tough.includes(i) ? germ(p, 1) : dead(p))).join(''), eq: ['selection'] },
    { title: 'The survivors multiply', why: 'They have all the food and space, and their children carry the same mutation.', svg: pos.map((p, i) => germ(p, i !== 4)).join(''), eq: ['19 of 20 are resistant'] },
    { title: 'What changed?', why: 'No single bacterium changed. The population did. That is evolution, and this drug won’t work well next time.', svg: pos.map((p, i) => germ(p, i !== 4)).join(''), eq: ['individuals are selected', 'populations evolve'] },
  ];
}
// ---------- 18 · pyramid ----------
function pyramid() {
  const L = [['grass', '50,000', GREEN, '#cfe5c4'], ['grasshoppers', '5,000', GOLD, '#f7e3b8'], ['mice', '500', BLUE, '#cfe3ef'], ['hawks', '50', RED, '#f2b8a0']], wd = [250, 184, 118, 56];
  const pic = (n) => L.map(([a, k, c, f], i) => dim(rect(150 - wd[i] / 2, 186 - i * 48, wd[i], 44, f, c, 2.4, 4) + (i < 3 ? text(150, 205 - i * 48, a, '#222', 13) + text(150, 222 - i * 48, k, '#222', 12) : text(194, 62, 'hawks: 50', c, 13, 'start')), i < n)).join('');
  const heat = (n) => Array.from({ length: n }, (_, i) => arr(150 + wd[i] / 2 + 6, 208 - i * 48, 150 + wd[i] / 2 + 40, 208 - i * 48, COL.hot, null, { w: 2.4 })).join('') + small(316, 236, 'heat', COL.hot, 'end');
  return [
    { title: 'Plants catch the light', why: 'Everything above lives on what they store. The numbers are kcal for each square meter in a year.', svg: pic(1), eq: ['start: 50,000'] },
    { title: 'Each step keeps about a tenth', why: 'A grasshopper spends most of what it eats on staying alive. That part leaves as heat.', svg: pic(2) + heat(1), eq: ['50,000 × 10% = 5,000'] },
    { title: 'So the top is tiny', why: 'After three steps, a thousandth is left. (The boxes aren’t to scale: the real top would be too thin to see.)', svg: pic(4) + heat(3), eq: ['50,000 → 5,000 → 500 → 50'] },
  ];
}

const PICS = { levels, water, polymer, cell, membrane, enzyme, respiration, photosynthesis, signal, mitosis, meiosis, punnett, dna, geneflow, operon, cloning, selection, pyramid };
export const BIO_PICS = Object.keys(PICS);
export function buildBio(o) {
  if (o.kind !== 'bio') return null;
  const f = PICS[one(o, 'pic', '')];
  if (!f) throw new Error('I don’t have that picture yet.');
  return { steps: f(), note: 'Not to scale. The picture shows the idea.' };
}

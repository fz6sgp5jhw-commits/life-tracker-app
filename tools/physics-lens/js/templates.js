// Phase L3: diagram templates for rotation papers (a beam on a wall, a door from above, a disc pulley …). Each template
// takes a few numbers and returns a paper scene like those in papers.js: the picture, the bodies (a beam is a segment, so
// a force starts where it acts on it), where each force acts, its lever arm about the pivot and its torque term.
// The numbers of a real exam live only in the private file (`paper: { template, args, steps }`); the templates are generic.
// Every picture is static markup built here from numbers (never user text).
import { VARS, EQS } from './data.js';
import { ramp, ROLL_FORCES, ROLL_WRONG } from './papers.js';
import { cleanSkill } from './gaps.js';

const fix = v => +v.toFixed(2);
const D = Math.PI / 180;
const hatch = (x, y0, y1, step = 40) => Array.from({ length: Math.floor((y1 - y0) / step) + 1 }, (_, i) => `M${x} ${y0 + i * step} l-10 10`).join(' ');
const at = (p, u, l) => ({ x: fix(p.x + u[0] * l), y: fix(p.y + u[1] * l) });

// the beam forces every beam paper shares: its weight at the centre, the hinge at the pivot
const beamWeight = (mid, arm, tau, len = 70) => ({ dir: 'down', at: 'mid', len, label: 'W = Mg', ink: 'given', arm, tau, dx: 8,
  where: 'at the centre of the beam (it is uniform)', say: 'The beam’s weight acts at its centre: it is uniform.' });
const hinge = { dir: 'hinge', at: 'pivot', len: 55, label: 'H', ink: 'sepia', any: true,
  say: 'The hinge pushes on the beam too. You don’t need its direction: it acts at the pivot, so it has no torque about it.' };

// a uniform beam hinged to a wall. form 'end': level, held by a cable from its far end to the wall at `deg` to the beam, a
// load (`load`: 'person' or 'box', or 'none': no load, the angle φ unknown and `deg` only for the drawing) `x` metres from the wall (L = beam length). form 'tilt': tilted `deg` above the level,
// held by a horizontal cable tied `h` metres above the hinge, a lamp hanging from its top end.
function beam({ form = 'end', L = 4, deg = 30, x = 1.5, h = 3, load = 'person' }){
  const tilt = form === 'tilt', th = deg * D;
  const H = tilt ? { x: 90, y: 330 } : { x: 70, y: 290 };
  const Lpx = tilt ? Math.min(360, 280 / Math.sin(th)) : Math.min(380, 250 / Math.tan(th));
  const u = tilt ? [Math.cos(th), -Math.sin(th)] : [1, 0], k = Lpx / L;
  const E = at(H, u, Lpx), mid = at(H, u, Lpx / 2);
  const wall = `<path class="ink" d="M${H.x} 20 L${H.x} 390 ${hatch(H.x, 30, 380)}"/>`;
  const pivotArt = `<circle class="ink" cx="${H.x}" cy="${H.y}" r="5"/><text x="${H.x - 52}" y="${H.y + 5}">hinge</text><circle class="dot" cx="${mid.x}" cy="${mid.y}" r="2.2"/>`;
  if (!tilt){
    const top = { x: H.x, y: fix(H.y - Lpx * Math.tan(th)) }, feet = at(H, u, x * k), atEnd = Math.abs(x - L) < 1e-9;
    const person = `<circle class="ink" cx="${feet.x}" cy="${feet.y - 58}" r="7"/><path class="ink" d="M${feet.x} ${feet.y - 51} L${feet.x} ${feet.y - 25} M${feet.x - 10} ${feet.y - 7} L${feet.x} ${feet.y - 25} L${feet.x + 10} ${feet.y - 7} M${feet.x - 12} ${feet.y - 42} L${feet.x + 12} ${feet.y - 38}"/>`;
    const box = `<rect class="ink" x="${feet.x - 16}" y="${feet.y - 39}" width="32" height="32"/>`, none = load === 'none';
    const P = { dir: 'down', at: 'load', len: 55, label: 'w = mg', ink: 'given', dx: -60, arm: atEnd ? 'r⊥ = L' : 'r⊥ = x', tau: atEnd ? '{m} {g} {L}' : '{m} {g} {xw}',
      where: `where the ${load === 'box' ? 'box sits' : 'person stands'}`, say: `The ${load === 'box' ? 'box' : 'person'} pushes down on the beam with their weight, where they ${load === 'box' ? 'sit' : 'stand'}.` };
    return {
      view: '0 0 520 400',
      art: `${wall}<rect class="ink" x="${H.x}" y="${H.y - 7}" width="${fix(Lpx)}" height="14"/>
        <path class="ink" d="M${E.x} ${E.y - 7} L${top.x} ${top.y}"/><text x="${fix(E.x - 74)}" y="${E.y - 16}">${none ? 'φ' : `${deg}°`}</text>${none ? `<text x="${fix((E.x + top.x) / 2 + 8)}" y="${fix((E.y + top.y) / 2 - 8)}">wire</text>` : ''}
        <path class="ink" d="M${fix(E.x - 55)} ${E.y - 7} A55 55 0 0 0 ${fix(E.x - 55 * Math.cos(th))} ${fix(E.y - 7 - 55 * Math.sin(th))}"/>
        ${none ? '' : load === 'box' ? box : person}${pivotArt}`,
      caption: 'Not to scale. Drag from the beam to draw each force where it acts.',
      label: none ? 'The given diagram: a level beam hinged to a wall, held by a wire from its far end to the wall at an angle φ. Drag from the beam to draw a force where it acts.'
        : `The given diagram: a level beam hinged to a wall, held by a cable from its far end at ${deg} degrees, with a load on it. Drag from the beam to draw a force where it acts.`,
      bodies: { beam: { seg: [H, E], x: mid.x, y: mid.y, r: 18, name: 'the beam' } },
      pivot: 'pivot', pivotName: 'the hinge',
      points: { pivot: H, mid, load: { x: feet.x, y: feet.y - 7 }, end: E },
      dirs: { down: [0, 1], up: [0, -1], cable: [top.x - E.x, top.y - E.y], out: [-1, 0], hinge: [0.5, -1] },
      forces: {
        W: beamWeight(mid, 'r⊥ = L/2', '{M} {g} {L} / 2'),
        ...(none ? {} : { P }),
        T: { dir: 'cable', at: 'end', len: 90, label: 'T', ink: none ? 'given' : 'found', arm: 'r⊥ = L sin φ', tau: '{Tn} {L} sin {phi}',
          where: `where the ${none ? 'wire' : 'cable'} is tied: the far end`, say: `A ${none ? 'wire' : 'cable'} can only pull, along itself: toward the wall and up.` },
        H: hinge,
      },
      arms: { W: 44, P: 22 },
      wrong: [{ dir: 'up', say: 'Up? Only the hinge pushes the beam up, and the cable pulls along itself. Start the hinge’s force at the hinge.' }],
      none: `No force on the beam points that way. Name what touches it or pulls it: the Earth, ${none ? '' : 'the load, '}the ${none ? 'wire' : 'cable'}, the hinge.`,
      forceHint: none ? 'Three forces act on the beam: its weight at the centre, the wire’s pull along the wire, and the hinge.'
        : 'Four forces act on the beam: two weights (each where it acts), the cable’s pull along the cable, and the hinge.',
    };
  }
  const tie = at(H, u, h / Math.sin(th) * k), cy = tie.y;
  return {
    view: '0 0 520 400',
    art: `${wall}<path class="ink" d="M40 390 L480 390"/>
      <path d="M${H.x} ${H.y} L${E.x} ${E.y}" style="stroke-width:9;stroke:var(--ink)"/><path d="M${H.x} ${H.y} L${E.x} ${E.y}" style="stroke-width:6;stroke:var(--paper)"/>
      <path class="ink" d="M${H.x} ${cy} L${tie.x} ${cy}"/>
      <path class="ink" d="M${E.x} ${E.y} L${E.x} ${E.y + 24}"/><circle class="ink" cx="${E.x}" cy="${E.y + 34}" r="10"/>
      <path class="ink" d="M${H.x + 60} ${H.y} A60 60 0 0 0 ${fix(H.x + 60 * Math.cos(th))} ${fix(H.y - 60 * Math.sin(th))}"/><text x="${H.x + 66}" y="${H.y - 10}">${deg}°</text>
      ${pivotArt}`,
    caption: 'Not to scale. Drag from the beam to draw each force where it acts.',
    label: `The given diagram: a beam hinged at the foot of a wall, tilted ${deg} degrees up, held by a horizontal cable, with a lamp at its top end. Drag from the beam to draw a force where it acts.`,
    bodies: { beam: { seg: [H, E], x: mid.x, y: mid.y, r: 18, name: 'the beam' } },
    pivot: 'pivot', pivotName: 'the hinge',
    points: { pivot: H, mid, load: E, tie },
    dirs: { down: [0, 1], up: [0, -1], cable: [-1, 0], out: [1, 0], hinge: [0.7, -1] },
    forces: {
      W: beamWeight(mid, 'r⊥ = (L/2) cos β', '{M} {g} ({L} / 2) cos {beta}'),
      P: { dir: 'down', at: 'load', len: 60, label: 'w = mg', ink: 'given', dx: 14, arm: 'r⊥ = L cos β', tau: '{m} {g} {L} cos {beta}',
        where: 'at the top end, where the lamp hangs', say: 'The lamp pulls the top end down with its weight.' },
      T: { dir: 'cable', at: 'tie', len: 80, label: 'T', ink: 'found', dy: -8, arm: 'r⊥ = h', tau: '{Tn} {hT}',
        where: 'where the cable is tied', say: 'The cable pulls the beam toward the wall, along itself: sideways.' },
      H: hinge,
    },
    arms: { W: 18, P: 46 },
    wrong: [{ dir: 'out', say: 'Away from the wall? A cable can only pull: it pulls the beam toward the wall.' },
      { dir: 'up', say: 'Up? Only the hinge pushes the beam up. Start the hinge’s force at the hinge.' }],
    none: 'No force on the beam points that way. Name what touches it or pulls it: the Earth, the lamp, the cable, the hinge.',
    forceHint: 'Four forces act on the beam: its weight at the centre, the lamp at the top end, the cable’s pull, and the hinge.',
  };
}

// a ball rolling on a ramp at `deg` (up or down): the ramp picture of papers.js with a rolling ball's three forces
function rollRamp({ deg = 30 }){
  return { ...ramp(deg, 'ball', 150), forces: ROLL_FORCES, wrong: ROLL_WRONG,
    none: 'No force on the ball points that way. Name what touches it or pulls it: the Earth, and the ramp (its push and its grip).',
    forceHint: 'Three forces act on the ball: the Earth’s pull, and two from the ramp where it touches (a push and a grip).' };
}

// a solid ball on a fixed axis at the top of its rim (a pin through a tangent axis), drawn where it is let go: its centre
// level with the axis; dashed, where it passes the bottom. Forces: its weight at the centre, the axis's push at the axis.
function pivotBall(){
  const A = { x: 170, y: 120 }, r = 60, C = { x: A.x + r, y: A.y }, B = { x: A.x, y: A.y + r };
  return {
    view: '0 0 520 300',
    art: `<path class="ink" d="M${A.x - 50} ${A.y - 50} L${A.x} ${A.y} M${A.x - 60} ${A.y - 40} l20 -20"/><circle class="ink" cx="${C.x}" cy="${C.y}" r="${r}"/>
      <circle class="ink" cx="${A.x}" cy="${A.y}" r="4"/><text x="${A.x - 58}" y="${A.y + 6}">axis</text><circle class="dot" cx="${C.x}" cy="${C.y}" r="2.2"/>
      <circle class="ink" cx="${B.x}" cy="${B.y}" r="${r}" style="stroke-dasharray:4 5;opacity:.6"/><circle class="dot" cx="${B.x}" cy="${B.y}" r="2"/>
      <path class="ink" d="M${C.x + 40} ${C.y} A${r + 40} ${r + 40} 0 0 1 ${B.x} ${B.y + 40}" style="stroke-dasharray:2 5"/>
      <text x="${B.x - 70}" y="${B.y + 6}">bottom</text>`,
    caption: 'Not to scale. Drag from the ball to draw a force on it.',
    label: 'The given diagram: a solid ball on an axis at the top of its rim, let go with its centre level with the axis; dashed, at the bottom of its swing. Drag from the ball to draw a force.',
    bodies: { ball: { ...C, r, name: 'the ball' } },
    points: { centre: C, axis: A },
    dirs: { down: [0, 1], up: [0, -1], axis: [-1, 0.2] },
    forces: {
      W: { dir: 'down', at: 'centre', len: 80, label: 'W = Mg', ink: 'given', say: 'The Earth pulls the ball down at its centre.' },
      A: { dir: 'axis', at: 'axis', len: 45, label: 'F_axis', ink: 'sepia', any: true, dy: -10, say: 'The axis holds the ball too. It acts at the axis, so it does no work as the ball swings.' },
    },
    wrong: [],
    none: 'No force on the ball points that way. Only the Earth and the axis act on it. Start the axis’s force at the axis.',
    forceHint: 'Two forces act on the ball: its weight at the centre, and the axis’s push where it is pinned.',
  };
}

// a disc (or a hollow cylinder with two rods across it) on a fixed axle, seen face on. Options: a rope pulled down from the
// left rim (`pull`: 'F' or 'T', the rope's force), a mass hanging from the right rim (`hang`: 'stone' or 'bucket'), friction
// at the axle (`axle`), a brake pad pressing on the right rim (`brake`, the disc spinning counterclockwise). `forces`: false
// for an energy paper (no diagram forces). Στ = Iα is written from the drawn forces, + the way it turns (`spin`).
function discPulley({ shape = 'disc', pull = '', hang = '', axle = false, brake = false, forces = true, icm = false }){
  const C = { x: 200, y: 140 }, r = 75, a = 12, left = { x: C.x - r, y: C.y }, right = { x: C.x + r, y: C.y }, top = { x: C.x, y: C.y - a };
  const parts = [`<path class="ink" d="M${C.x - 60} 18 L${C.x + 60} 18 ${Array.from({ length: 7 }, (_, i) => `M${C.x - 55 + i * 18} 18 l-10 -10`).join(' ')} M${C.x} 18 L${C.x} ${C.y - a}"/>`,
    `<circle class="ink" cx="${C.x}" cy="${C.y}" r="${r}"/><circle class="ink" cx="${C.x}" cy="${C.y}" r="${a}"/><circle class="dot" cx="${C.x}" cy="${C.y}" r="2.2"/>`];
  if (shape === 'hollow'){
    const ri = 60, rod = d => `M${fix(C.x - ri * Math.cos(d * D))} ${fix(C.y - ri * Math.sin(d * D))} L${fix(C.x + ri * Math.cos(d * D))} ${fix(C.y + ri * Math.sin(d * D))}`;
    parts.push(`<circle class="ink" cx="${C.x}" cy="${C.y}" r="${ri}"/><path class="ink" d="${rod(35)} ${rod(145)}" style="stroke-width:3"/>`);
  }
  if (pull) parts.push(`<path class="ink" d="M${left.x} ${C.y} L${left.x} 300"/><text x="${left.x - 58}" y="296">pulled</text>`);
  if (hang === 'stone') parts.push(`<path class="ink" d="M${right.x} ${C.y} L${right.x} 262"/><circle class="ink" cx="${right.x}" cy="276" r="14"/>`);
  if (hang === 'bucket') parts.push(`<path class="ink" d="M${right.x} ${C.y} L${right.x} 250 M${right.x - 16} 262 L${right.x} 250 L${right.x + 16} 262 M${right.x - 18} 262 L${right.x + 18} 262 L${right.x + 13} 298 L${right.x - 13} 298 Z"/>`);
  if (brake) parts.push(`<rect class="ink" x="${right.x}" y="${C.y - 16}" width="14" height="32"/><text x="${right.x + 20}" y="${C.y + 5}">brake</text>`);
  const turn = pull || brake ? 'ccw' : 'cw';   // the way it turns: a pull on the left (or a spinning disc before the brake) is counterclockwise
  parts.push(turn === 'ccw' ? `<path class="ink" d="M${C.x + 40} ${C.y - 100} A100 100 0 0 0 ${C.x - 40} ${C.y - 100}" marker-end="url(#paperHead)"/><text x="${C.x - 8}" y="${C.y - 106}">ω</text>`
    : `<path class="ink" d="M${C.x - 40} ${C.y - 100} A100 100 0 0 1 ${C.x + 40} ${C.y - 100}" marker-end="url(#paperHead)"/><text x="${C.x - 8}" y="${C.y - 106}">ω</text>`);
  const F = {};
  if (forces){
    F.W = { dir: 'down', at: 'centre', len: 60, label: 'Mg', ink: 'given', dx: 8, say: 'Its weight acts at the centre, on the axle: no lever arm.' };
    F.A = { dir: 'axle', at: 'centre', len: 50, label: 'axle', ink: 'sepia', dx: 8, where: 'at the axle, in the centre', say: 'The axle holds the disc. It acts at the axis: no torque.' };
    if (pull === 'T') F.T = { dir: 'down', at: 'left', len: 70, label: 'T', ink: 'found', dx: -26, arm: 'r⊥ = R', tau: '{R} {Tn}', where: 'where the rope leaves the rim', say: 'The rope pulls down where it leaves the rim: lever arm R.' };
    if (pull === 'F') F.F = { dir: 'down', at: 'left', len: 70, label: 'F', ink: 'given', dx: -26, arm: 'r⊥ = R', tau: '{R} {Fp}', where: 'where the rope leaves the rim', say: 'The pull acts where the rope leaves the rim: lever arm R.' };
    if (hang) F.T = { dir: 'down', at: 'right', len: 70, label: 'T', ink: 'found', dx: 8, arm: 'r⊥ = R', tau: '{R} {Tn}', where: 'where the rope to the bucket leaves the rim', say: 'The bucket’s rope pulls the rim down with T, not with mg.' };
    if (axle) F.f = { dir: 'right', at: 'top', len: 40, label: 'f', ink: 'given', dy: -8, arm: 'r⊥ = r', tau: '{rt} {f}', where: 'at the axle’s surface, where it rubs', say: 'Axle friction acts at the axle’s surface, against the turning: lever arm r, not R.' };
    if (brake){
      F.f = { dir: 'down', at: 'right', len: 60, label: 'f', ink: 'found', dx: 10, arm: 'r⊥ = R', tau: '{R} {f}', where: 'where the brake pad rubs: the rim', say: 'The pad’s friction acts at the rim, against the spin: lever arm R.' };
      F.N = { dir: 'left', at: 'right', len: 40, label: 'N', ink: 'sepia', dy: -10, where: 'where the brake pad presses: the rim', say: 'The pad pushes toward the centre: through the axis, no torque.' };
    }
  }
  const what = [shape === 'hollow' ? 'a hollow cylinder with two rods across it' : 'a solid disc', pull && 'a rope pulled down on the left', hang && `a ${hang} hanging on the right`, axle && 'friction at the axle', brake && 'a brake pad on the rim'].filter(Boolean).join(', ');
  return {
    view: '0 0 520 320', art: parts.join(''),
    caption: forces ? 'Not to scale. Drag from the disc to draw each force where it acts.' : 'Not to scale.',
    label: `The given diagram: ${what}, on a fixed axle.${forces ? ' Drag from the disc to draw a force where it acts.' : ''}`,
    bodies: { disc: { ...C, r, name: 'the disc' } },
    pivot: 'centre', pivotName: 'the axle', spin: turn, icm,
    points: { centre: C, left, right, top },
    dirs: { down: [0, 1], axle: brake ? [0.45, -1] : [0, -1], right: [1, 0], left: [-1, 0] },
    forces: F,
    wrong: [],
    none: forces ? 'No force on the disc points that way. Name what touches it: the rope, the axle, the Earth.' : 'This one is solved by energy: no forces to draw. Use the equation sheet.',
    forceHint: `Forces on the disc: its weight and the axle’s push at the centre${Object.keys(F).filter(n => F[n].tau).length ? ', and each rope or friction force where it acts' : ''}.`,
  };
}

// a small mass joining a turning body, seen from above: mud hitting the middle of a door (`onto: 'door'`), or a runner
// jumping onto the edge of a merry-go-round (`onto: 'disc'`). Angular momentum: no forces to draw.
function joins({ onto = 'door' }){
  if (onto === 'door'){
    const H = { x: 80, y: 170 }, E = { x: 400, y: 170 }, M = { x: 240, y: 170 };
    return {
      view: '0 0 520 300',
      art: `<path class="ink" d="M${H.x} 60 L${H.x} 280 ${hatch(H.x, 70, 270)}"/><rect class="ink" x="${H.x}" y="${H.y - 6}" width="${E.x - H.x}" height="12"/>
        <circle class="ink" cx="${H.x}" cy="${H.y}" r="5"/><text x="${H.x - 60}" y="${H.y + 26}">hinge</text>
        <circle class="ink" cx="${M.x}" cy="${M.y + 70}" r="7"/><path class="ink" d="M${M.x} ${M.y + 60} L${M.x} ${M.y + 14}" marker-end="url(#paperHead)"/><text x="${M.x + 10}" y="${M.y + 46}">v</text>
        <path class="ink" d="M${H.x} ${H.y - 26} L${M.x} ${H.y - 26} M${H.x} ${H.y - 31} l0 10 M${M.x} ${H.y - 31} l0 10" style="stroke-dasharray:3 4"/><text x="${(H.x + M.x) / 2 - 4}" y="${H.y - 32}">r</text>
        <text x="${E.x - 70}" y="${H.y + 30}">door (top view)</text>`,
      caption: 'Seen from above. Not to scale.',
      label: 'The given diagram, from above: a door hinged at the left, a lump of mud moving straight at its middle.',
      bodies: { door: { seg: [H, E], x: M.x, y: M.y, r: 18, name: 'the door' } }, points: { mid: M }, dirs: {}, forces: {}, wrong: [],
      none: 'This one is solved by angular momentum: no forces to draw. Use the equation sheet.', forceHint: 'No forces to draw: angular momentum about the hinge does it.',
    };
  }
  const C = { x: 220, y: 150 }, r = 110, P = { x: C.x + r, y: C.y };
  return {
    view: '0 0 520 300',
    art: `<circle class="ink" cx="${C.x}" cy="${C.y}" r="${r}"/><circle class="dot" cx="${C.x}" cy="${C.y}" r="2.5"/><path class="ink" d="M${C.x} ${C.y} L${P.x} ${P.y}" style="stroke-dasharray:3 4"/><text x="${C.x + 44}" y="${C.y - 6}">R</text>
      <path class="ink" d="M${C.x - 60} ${C.y - 124} A124 124 0 0 0 ${C.x - 124} ${C.y - 30}" marker-end="url(#paperHead)"/><text x="${C.x - 112}" y="${C.y - 104}">ω₁</text>
      <circle class="ink" cx="${P.x + 10}" cy="${P.y + 70}" r="8"/><path class="ink" d="M${P.x + 10} ${P.y + 58} L${P.x + 10} ${P.y + 12}" marker-end="url(#paperHead)"/><text x="${P.x + 20}" y="${P.y + 40}">v (along the edge)</text>`,
    caption: 'Seen from above. Not to scale.',
    label: 'The given diagram, from above: a turning merry-go-round, a runner moving along its edge about to jump on at the rim.',
    bodies: { disc: { ...C, r, name: 'the merry-go-round' } }, points: { centre: C }, dirs: {}, forces: {}, wrong: [],
    none: 'This one is solved by angular momentum: no forces to draw. Use the equation sheet.', forceHint: 'No forces to draw: angular momentum about the axle does it.',
  };
}

// n equal rods (blades) on a hub turning about the hub's axis: a rotor, a fan, or a wheel (spokes and a rim)
function rotor({ n = 3, what = 'rotor' }){
  const C = { x: 220, y: 150 }, l = 120, blades = Array.from({ length: n }, (_, i) => { const d = (90 + i * 360 / n) * D; return `M${C.x} ${C.y} L${fix(C.x + l * Math.cos(d))} ${fix(C.y - l * Math.sin(d))}`; }).join(' ');
  return {
    view: '0 0 520 300',
    art: `<path class="ink" d="${blades}" style="stroke-width:5"/><circle class="ink" cx="${C.x}" cy="${C.y}" r="10"/>
      <path class="ink" d="M${C.x + 140} ${C.y - 30} A143 143 0 0 1 ${C.x + 120} ${C.y + 78}" marker-end="url(#paperHead)"/><text x="${C.x + 146}" y="${C.y + 30}">ω</text>
      ${what === 'wheel' ? `<circle class="ink" cx="${C.x}" cy="${C.y}" r="${l}"/>` : ''}
      <text x="${C.x - 200}" y="${C.y + 140}">${what === 'rotor' ? `${n} blades, each turning about its end` : `a ${what}`}</text>`,
    caption: 'Not to scale.',
    label: `The given diagram: a ${what} with ${n} ${what === 'wheel' ? 'spokes' : 'blades'} turning about its hub.`,
    bodies: { hub: { ...C, r: 10, name: `the ${what}` } }, points: { centre: C }, dirs: {}, forces: {}, wrong: [],
    none: 'No forces to draw here: use the equation sheet.', forceHint: 'No forces to draw here.',
  };
}

// r and F as components on xy-axes: r from the axis (the origin) to where F acts, F drawn from there. Signs from the numbers.
function vectors({ rx = 0.25, ry = -0.18, Fx = 32, Fy = 21 }){
  const O = { x: 160, y: 140 }, k = 300 / Math.max(Math.abs(rx), Math.abs(ry), 1e-9) / 2.4, T = { x: fix(O.x + rx * k), y: fix(O.y - ry * k) };
  const fl = Math.hypot(Fx, Fy) || 1, Fe = { x: fix(T.x + 90 * Fx / fl), y: fix(T.y - 90 * Fy / fl) };
  return {
    view: '0 0 520 300',
    art: `<path class="ink" d="M30 ${O.y} L480 ${O.y} M${O.x} 280 L${O.x} 20" style="opacity:.6"/><text x="484" y="${O.y + 5}">x</text><text x="${O.x - 4}" y="14">y</text>
      <circle class="ink" cx="${O.x}" cy="${O.y}" r="5"/><text x="${O.x - 70}" y="${O.y - 10}">axis (z)</text>
      <path class="ink" d="M${O.x} ${O.y} L${T.x} ${T.y}" marker-end="url(#paperHead)"/><text x="${fix((O.x + T.x) / 2 - 18)}" y="${fix((O.y + T.y) / 2 + 18)}">r</text>
      <path d="M${T.x} ${T.y} L${Fe.x} ${Fe.y}" style="stroke:var(--given-ink);stroke-width:2" marker-end="url(#paperHead)"/><text x="${Fe.x + 6}" y="${Fe.y}">F</text>`,
    caption: 'Not to scale. k̂ points out of the page: + is counterclockwise.',
    label: 'The given diagram: xy-axes, r from the axis at the origin to where the force acts, and F drawn from there.',
    bodies: { tip: { ...T, r: 8, name: 'the point where F acts' } }, points: { tip: T }, dirs: {}, forces: {}, wrong: [],
    none: 'No force to draw: F is given as components. Use the equation sheet.', forceHint: 'No forces to draw: F is given.',
  };
}

// pictures for concept checks (no forces to draw): four pushes on a door; two masses on a rod with three axes; a beam on posts
// FB Q3: an adiabatic compression A → B on PV axes (B up and to the left of A), with an isotherm through A for comparison
function pvAdiabat(){
  const curve = (k, n) => Array.from({ length: 21 }, (_, i) => { const V = 120 + i * 17; return `${i ? 'L' : 'M'}${V} ${fix(260 - k / Math.pow(V / 100, n))}`; }).join(' ');
  return { view: '0 0 520 290', caption: 'Solid: the adiabatic path from A to B. Dashed: an isotherm, for comparison.', label: 'A PV graph: an adiabatic compression from A (large volume, low pressure) to B (small volume, high pressure).',
    art: `<path class="ink" d="M80 270 L480 270 M80 270 L80 20" marker-end="url(#paperHead)"/><text x="486" y="275">V</text><text x="70" y="16">P</text>
      <path class="ink" d="${curve(210, 1.67)}"/><path class="ink" d="${curve(130, 1)}" style="stroke-dasharray:5 5;opacity:.6"/>
      <circle class="dot" cx="460" cy="${fix(260 - 210 / Math.pow(4.6, 1.67))}" r="4"/><text x="466" y="${fix(250 - 210 / Math.pow(4.6, 1.67))}">A</text>
      <circle class="dot" cx="137" cy="${fix(260 - 210 / Math.pow(1.37, 1.67))}" r="4"/><text x="146" y="${fix(262 - 210 / Math.pow(1.37, 1.67))}">B</text>
      <path class="ink" d="M380 ${fix(250 - 210 / Math.pow(3.8, 1.67))} l-40 0" marker-end="url(#paperHead)" style="opacity:.7"/>` };
}
function door4(){
  const H = { x: 70, y: 150 }, E = { x: 430, y: 150 }, arrow = (x1, y1, x2, y2, t, tx, ty) => `<path class="ink" d="M${x1} ${y1} L${x2} ${y2}" marker-end="url(#paperHead)"/><text x="${tx}" y="${ty}">${t}</text>`;
  return { view: '0 0 520 260', caption: 'Seen from above. Four forces of the same size.', label: 'A door hinged at the left, seen from above, with four equal forces a to d.',
    art: `<path class="ink" d="M${H.x} 40 L${H.x} 250 ${hatch(H.x, 50, 240)}"/><rect class="ink" x="${H.x}" y="${H.y - 6}" width="${E.x - H.x}" height="12"/><circle class="ink" cx="${H.x}" cy="${H.y}" r="5"/>
      ${arrow(E.x - 6, 230, E.x - 6, 162, 'a', E.x + 2, 222)}${arrow(H.x + 60, 230, H.x + 60, 162, 'b', H.x + 68, 222)}${arrow(E.x + 70, 150, E.x + 4, 150, 'c', E.x + 50, 140)}${arrow(E.x + 40, 220, E.x - 2, 160, 'd', E.x + 44, 214)}` };
}
function rodMasses(){
  const y = 120, A = 90, B = 430, ax = (x, t) => `<path class="ink" d="M${x} ${y - 40} L${x} ${y + 40}" style="stroke-dasharray:4 4"/><text x="${x - 4}" y="${y + 58}">${t}</text>`;
  return { view: '0 0 520 200', caption: 'A light rod, two equal masses. Dashed: the three axes.', label: 'A light rod with equal masses at its ends; axes a at the middle, b a quarter of the way along, c through one mass.',
    art: `<path class="ink" d="M${A} ${y} L${B} ${y}" style="stroke-width:3"/><circle class="ink" cx="${A}" cy="${y}" r="13"/><circle class="ink" cx="${B}" cy="${y}" r="13"/>${ax((A + B) / 2, 'a')}${ax(A + (B - A) / 4, 'b')}${ax(B, 'c')}` };
}
function posts(){
  const y = 110, x0 = 40, x1 = 480, A = 80, B = 300, G = 380;
  return { view: '0 0 520 200', caption: 'A uniform beam on two posts; × marks its centre of gravity.', label: 'A beam on posts A near the left end and B further right, with its centre of gravity beyond B.',
    art: `<rect class="ink" x="${x0}" y="${y - 10}" width="${x1 - x0}" height="20"/><path class="ink" d="M${A} ${y + 10} L${A} 190 M${B} ${y + 10} L${B} 190 M20 190 L500 190"/>
      <text x="${A - 20}" y="170">A</text><text x="${B + 8}" y="170">B</text><path class="ink" d="M${G - 6} ${y - 6} l12 12 M${G + 6} ${y - 6} l-12 12"/><text x="${G - 8}" y="${y - 18}">cg</text>` };
}

// ---------- phase F3: heat-and-fluids pictures ----------
const NOFORCE = { dirs: {}, forces: {}, wrong: [], none: 'No forces to draw here: use the equation sheet.', forceHint: 'No forces to draw here.' };
const tank = (x0, x1, top, bot, surf) => `<path class="ink" d="M${x0} ${top} L${x0} ${bot} L${x1} ${bot} L${x1} ${top}"/><path class="ink" d="M${x0} ${surf} L${x1} ${surf}" style="stroke-dasharray:6 4"/>
  ${Array.from({ length: 4 }, (_, i) => `<path class="ink" d="M${x0 + 30 + i * (x1 - x0 - 60) / 3} ${surf + 8} l14 0" style="opacity:.5"/>`).join('')}`;

// a body in a liquid: hung from a rope, all under the surface (`form: 'hang'`), or floating with a part above (`'float'`)
function inLiquid({ form = 'hang' }){
  const hang = form === 'hang', surf = hang ? 110 : 150, C = { x: 250, y: hang ? 210 : 158 }, w = hang ? 70 : 120, h = hang ? 60 : 44;
  const top = { x: C.x, y: C.y - h / 2 }, art = tank(90, 410, 70, 300, surf) + (hang
    ? `<path class="ink" d="M190 30 L310 30 ${Array.from({ length: 6 }, (_, i) => `M${196 + i * 20} 30 l-10 -10`).join(' ')} M${C.x} 30 L${C.x} ${top.y}"/><text x="${C.x + 8}" y="70">rope</text>`
    : '') + `<rect class="ink" x="${C.x - w / 2}" y="${C.y - h / 2}" width="${w}" height="${h}" rx="${hang ? 2 : 18}"/><circle class="dot" cx="${C.x}" cy="${C.y}" r="2.2"/>`;
  const name = hang ? 'the block' : 'the floating body';
  return {
    view: '0 0 520 320', art,
    caption: `Not to scale. Drag from ${name} to draw each force on it.`,
    label: hang ? 'The given diagram: a block hanging from a rope, all of it under the surface of a liquid in a tank. Drag from the block to draw a force.'
      : 'The given diagram: a body floating in water, part of it above the surface. Drag from the body to draw a force.',
    bodies: { body: { ...C, r: 30, name } },
    points: { centre: C, top },
    dirs: { down: [0, 1], up: [0, -1] },
    forces: {
      W: { dir: 'down', at: 'centre', len: 80, label: 'W = mg', ink: 'given', dx: 8, say: 'The Earth pulls it down at its centre.' },
      B: { dir: 'up', at: 'centre', len: hang ? 50 : 80, label: 'F_B', ink: 'found', dx: 8, say: 'The liquid pushes up: the weight of the liquid it pushes aside.' },
      ...(hang ? { T: { dir: 'up', at: 'top', len: 40, label: 'T', ink: 'given', dx: -26, say: 'The rope pulls up where it is tied: a rope can only pull, along itself.' } } : {}),
    },
    wrong: [],
    none: `No force on ${name} points that way. Name what touches it or pulls it: the Earth, the liquid${hang ? ', the rope' : ''}.`,
    forceHint: hang ? 'Three forces act on the block: its weight down, and two up: the liquid’s push (buoyancy) and the rope.' : 'Two forces act on the body: its weight down and the water’s push up.',
  };
}

// a pipe: level and narrowing (`form: 'level'`), or rising `h` metres from a wide pipe to a narrow faucet (`'rise'`)
function pipe({ form = 'level', h = 9 }){
  const lbl = (x, y, t) => `<text x="${x}" y="${y}">${t}</text>`, arrow = (x, y) => `<path class="ink" d="M${x} ${y} l40 0" marker-end="url(#paperHead)"/>`;
  const art = form === 'level'
    ? `<path class="ink" d="M40 100 L230 100 L300 130 L480 130 M40 200 L230 200 L300 170 L480 170"/>${arrow(110, 150)}${arrow(380, 150)}
      ${lbl(100, 230, '1 (wide)')}${lbl(370, 205, '2 (narrow)')}${lbl(110, 140, 'v₁')}${lbl(380, 142, 'v₂')}`
    : `<path class="ink" d="M40 250 L300 250 L300 70 L470 70 M40 290 L330 290 L330 90 L470 90" /><path class="ink" d="M470 64 L470 96"/>
      ${arrow(90, 270)}${lbl(60, 312, '1 (heater, ⌀ wide)')}${lbl(380, 60, '2 (faucet, ⌀ narrow)')}
      <path class="ink" d="M370 270 L370 80 M362 270 l16 0 M362 80 l16 0" style="stroke-dasharray:3 4"/>${lbl(380, 180, `${h} m`)}`;
  return { view: '0 0 520 320', art, caption: 'Not to scale.', ...NOFORCE,
    label: form === 'level' ? 'The given diagram: a level pipe that narrows from point 1 to point 2.' : `The given diagram: water pumped from a wide pipe at point 1 up ${h} metres to a narrow faucet at point 2.`,
    bodies: { pipe: { x: 260, y: 150, r: 20, name: 'the pipe' } }, points: {} };
}

// a gas in a cylinder under a piston; `heat`: a flame under it
function cylinder({ heat = false }){
  const dots = Array.from({ length: 14 }, (_, i) => `<circle class="dot" cx="${185 + (i * 53) % 150}" cy="${170 + (i * 37) % 100}" r="2.5"/>`).join('');
  return { view: '0 0 520 320', ...NOFORCE, caption: 'Not to scale.',
    art: `<path class="ink" d="M170 60 L170 290 L350 290 L350 60"/><rect class="ink" x="172" y="130" width="176" height="18"/><path class="ink" d="M260 130 L260 60"/>${dots}
      <text x="365" y="210">gas</text>${heat ? '<path class="ink" d="M240 315 q-14 -18 6 -28 q-2 12 10 14 q6 -10 0 -20 q22 14 4 34 Z"/>' : ''}`,
    label: `The given diagram: a gas sealed in a cylinder under a piston${heat ? ', heated from below' : ''}.`,
    bodies: { gas: { x: 260, y: 220, r: 30, name: 'the gas' } }, points: {} };
}

// shared heat: ice dropped into water in a cup (`form: 'ice'`), or a kettle of water on a heater (`'kettle'`)
function cup({ form = 'ice' }){
  const art = form === 'ice'
    ? `<path class="ink" d="M150 80 L170 290 L350 290 L370 80"/><path class="ink" d="M158 130 L362 130" style="stroke-dasharray:6 4"/><rect class="ink" x="235" y="70" width="34" height="34" transform="rotate(12 252 87)"/>
      <path class="ink" d="M252 40 l0 24" marker-end="url(#paperHead)"/><text x="285" y="80">ice</text><text x="380" y="200">copper cup</text><text x="215" y="220">water</text>`
    : `<path class="ink" d="M170 120 Q160 280 200 280 L320 280 Q360 280 350 120 Z M350 150 Q400 140 420 100 M200 120 Q260 80 320 120"/><path class="ink" d="M175 170 L345 170" style="stroke-dasharray:6 4"/>
      <rect class="ink" x="150" y="284" width="220" height="16"/><text x="380" y="298">heater</text><text x="230" y="230">water</text><text x="380" y="200">kettle</text>`;
  return { view: '0 0 520 320', art, ...NOFORCE, caption: 'Not to scale.',
    label: form === 'ice' ? 'The given diagram: an ice cube dropped into water in a copper cup.' : 'The given diagram: a kettle of water on an electric heater.',
    bodies: { cup: { x: 260, y: 200, r: 30, name: form === 'ice' ? 'the cup' : 'the kettle' } }, points: {} };
}

// ---------- phase F3: pictures for the comprehensive four ----------
// a launch from a height: off a cliff or roof `h` metres up, at `deg` above (`up`) or below the horizontal; dashed, its path
function cliff({ h = 100, deg = 30, up = true }){
  const top = 110, edge = 160, th = deg * D, s = up ? -1 : 1, a = { x: edge + fix(60 * Math.cos(th)), y: fix(top + s * 60 * Math.sin(th)) };
  const path = up ? `M${edge} ${top} Q${edge + 120} ${top - 120} ${edge + 260} 300` : `M${edge} ${top} Q${edge + 90} ${top + 40} ${edge + 200} 300`;
  return { view: '0 0 520 320', ...NOFORCE, caption: 'Not to scale. + is up and away from the launch.',
    art: `<path class="ink" d="M20 ${top} L${edge} ${top} L${edge} 300 L500 300 ${hatch(edge, top + 10, 290)}"/><path class="ink" d="${path}" style="stroke-dasharray:4 5"/>
      <path class="ink" d="M${edge} ${top} L${a.x} ${a.y}" marker-end="url(#paperHead)"/><path class="ink" d="M${edge} ${top} L${edge + 70} ${top}" style="opacity:.5"/><text x="${edge + 74}" y="${top + (up ? -8 : 22)}">${deg}°</text>
      <path class="ink" d="M${edge - 30} ${top} L${edge - 30} 300 M${edge - 38} ${top} l16 0 M${edge - 38} 300 l16 0" style="stroke-dasharray:3 4"/><text x="${edge - 100}" y="210">${h} m</text>`,
    label: `The given diagram: launched from the top of a ${h} m drop at ${deg} degrees ${up ? 'above' : 'below'} the horizontal, landing on the ground below.`,
    bodies: { ball: { x: edge, y: top, r: 10, name: 'the ball' } }, points: {} };
}
// a spring at the foot of a ramp at `deg`, a small block pressed against it; it is let go and slides up
function springRamp({ deg = 30 }){
  const R = ramp(deg, 'block', 90);
  return { ...R, ...NOFORCE, caption: 'Not to scale. The block is pressed against the spring at the foot of the ramp.',
    art: R.art + `<path class="ink" d="M${fix(R.points.contact.x + 32 * Math.cos(deg * D))} ${fix(R.points.contact.y + 32 * Math.sin(deg * D))} l${fix(26 * Math.cos(deg * D))} ${fix(26 * Math.sin(deg * D))}" style="stroke-dasharray:2 3;stroke-width:3"/><text x="${fix(R.points.contact.x + 40)}" y="${fix(R.points.contact.y + 50)}">spring</text>`,
    label: `The given diagram: a block pressed against a spring at the foot of a ramp inclined at ${deg} degrees.` };
}
// a skier at the bottom of a hill `h` metres high, moving toward it; `down`: at the top, moving down it
function hill({ h = 5, down = false }){
  if (down) return { view: '0 0 520 300', ...NOFORCE, caption: 'Not to scale.',
    art: `<path class="ink" d="M20 100 L160 100 Q220 100 260 180 Q300 260 380 260 L500 260"/><path class="ink" d="M60 100 L60 260 M52 100 l16 0 M52 260 l16 0" style="stroke-dasharray:3 4"/><text x="70" y="185">${h} m</text>
      <circle class="ink" cx="130" cy="76" r="9"/><path class="ink" d="M130 85 L130 98 M106 100 L156 100"/><path class="ink" d="M150 60 l40 0" marker-end="url(#paperHead)"/><text x="154" y="52">v₀</text>
      <text x="400" y="250">bottom</text>`,
    label: `The given diagram: a skier at the top of a slope ${h} metres high, moving down it.`,
    bodies: { skier: { x: 130, y: 76, r: 12, name: 'the skier' } }, points: {} };
  return { view: '0 0 520 300', ...NOFORCE, caption: 'Not to scale.',
    art: `<path class="ink" d="M20 260 L200 260 Q300 260 340 140 L500 140"/><path class="ink" d="M420 140 L420 260 M412 140 l16 0 M412 260 l16 0" style="stroke-dasharray:3 4"/><text x="430" y="205">${h} m</text>
      <circle class="ink" cx="110" cy="236" r="9"/><path class="ink" d="M110 245 L110 258 M86 260 L136 260"/><path class="ink" d="M130 220 l40 0" marker-end="url(#paperHead)"/><text x="134" y="212">v₀</text>
      <text x="440" y="130">top</text>`,
    label: `The given diagram: a skier at the bottom of a hill ${h} metres high, moving toward it.`,
    bodies: { skier: { x: 110, y: 236, r: 12, name: 'the skier' } }, points: {} };
}

// ---------- phase F3: Newton's-law pictures (no forces to draw: the lines come from the equation sheet) ----------
const arrowTo = (x1, y1, x2, y2, t = '', tx = x2 + 6, ty = y2 - 6) => `<path class="ink" d="M${fix(x1)} ${fix(y1)} L${fix(x2)} ${fix(y2)}" marker-end="url(#paperHead)"/>${t ? `<text x="${fix(tx)}" y="${fix(ty)}">${t}</text>` : ''}`;
const figure = (x, y) => `<circle class="ink" cx="${x}" cy="${y - 52}" r="7"/><path class="ink" d="M${x} ${y - 45} L${x} ${y - 20} M${x - 9} ${y} L${x} ${y - 20} L${x + 9} ${y} M${x - 11} ${y - 36} L${x + 11} ${y - 32}"/>`;
const pic = (art, label, name, at, view = '0 0 520 300') => ({ view, ...NOFORCE, caption: 'Not to scale.', art, label, bodies: { body: { ...at, r: 14, name } }, points: {} });

// level ground: a skier pushed by a horizontal thrust (`form: 'skis'`), a box pushed by a horizontal force (`'box'`), a runner sliding (`'runner'`)
function floor({ form = 'box' }){
  const g = '<path class="ink" d="M20 240 L500 240"/>';
  if (form === 'skis') return pic(`${g}${figure(220, 230)}<path class="ink" d="M170 236 L290 236 q10 0 14 -8"/>${arrowTo(120, 200, 196, 200, 'F (thrust)', 100, 188)}${arrowTo(250, 140, 310, 140, 'v', 316, 144)}`,
    'The given diagram: a skier on level snow, pushed forward by a horizontal thrust.', 'the skier', { x: 220, y: 200 });
  if (form === 'runner') return pic(`${g}<circle class="ink" cx="250" cy="200" r="8"/><path class="ink" d="M190 236 L250 208 M190 236 L160 230 M215 224 L240 236"/>${arrowTo(270, 170, 330, 170, 'v₀', 336, 174)}`,
    'The given diagram: a runner sliding along level ground.', 'the runner', { x: 220, y: 215 });
  return pic(`${g}<rect class="ink" x="220" y="180" width="70" height="60"/>${arrowTo(140, 210, 216, 210, 'F', 150, 200)}${arrowTo(250, 150, 310, 150, 'v', 316, 154)}`,
    'The given diagram: a box on a level floor, pushed by a horizontal force.', 'the box', { x: 255, y: 210 });
}
// a crate on level ground: pushed down at `deg1` below the horizontal and pulled up at `deg2` above it (`form: 'two'`),
// or pulled by a rope at `deg2` above the horizontal (`'pull'`)
function crate({ form = 'two', deg1 = 30, deg2 = 20 }){
  const a = deg1 * D, b = deg2 * D, C = { x: 250, y: 205 };
  const pull = arrowTo(290, C.y - 10, fix(290 + 110 * Math.cos(b)), fix(C.y - 10 - 110 * Math.sin(b)), form === 'two' ? 'F₂' : 'F', fix(300 + 110 * Math.cos(b)), fix(C.y - 14 - 110 * Math.sin(b)));
  const push = arrowTo(fix(210 - 110 * Math.cos(a)), fix(C.y - 30 - 110 * Math.sin(a)), 210, C.y - 30, 'F₁', fix(196 - 110 * Math.cos(a)), fix(C.y - 38 - 110 * Math.sin(a)));
  const angle = (x, y, t, up) => `<path class="ink" d="M${x} ${y} l${up ? 60 : -60} 0" style="opacity:.5"/><text x="${up ? x + 64 : x - 92}" y="${y + (up ? -4 : 0)}">${t}</text>`;
  return pic(`<path class="ink" d="M20 240 L500 240"/><rect class="ink" x="210" y="170" width="80" height="70"/>${pull}${angle(290, C.y - 10, `${deg2}°`, true)}${form === 'two' ? push + angle(210, C.y - 30, `${deg1}°`, false) : ''}`,
    form === 'two' ? `The given diagram: a crate on level ground, pushed from behind at ${deg1} degrees below the horizontal and pulled in front at ${deg2} degrees above it.`
      : `The given diagram: a crate on level ground pulled by a rope at ${deg2} degrees above the horizontal.`, 'the crate', C);
}
// a person on a scale in an elevator moving up
function elevator(){
  return pic(`<rect class="ink" x="170" y="40" width="180" height="230"/><path class="ink" d="M260 40 L260 10"/><rect class="ink" x="230" y="252" width="60" height="12"/><text x="300" y="262">scale</text>
    ${figure(260, 250)}${arrowTo(400, 200, 400, 120, 'v (up, slowing)', 380, 108)}`, 'The given diagram: a person standing on a scale in an elevator that moves up.', 'the person', { x: 260, y: 220 });
}
// a block pushed up a ramp at `deg` by a horizontal force (`form: 'push'`), or a toy car sent up a ramp `len` long and `h` high (`'car'`)
function rampPush({ deg = 30, form = 'push', len = 2, h = 1.2 }){
  const R = ramp(deg, 'block', 140), c = R.points.centre;
  if (form === 'car') return { ...R, ...NOFORCE, caption: 'Not to scale.',
    art: R.art.replace(/<text[^>]*>[^<]*°<\/text>/, '') + `<text x="${fix(c.x - 10)}" y="${fix(c.y - 50)}">${len} m along the ramp</text><text x="12" y="${fix(150)}">${h} m</text>${arrowTo(c.x - 30, c.y - 28, c.x - 80, fix(c.y - 28 - 50 * Math.tan(deg * D)), 'v₀', c.x - 100, fix(c.y - 36 - 50 * Math.tan(deg * D)))}`,
    label: `The given diagram: a toy car sent up a ramp ${len} metres long and ${h} metres high.` };
  return { ...R, ...NOFORCE, caption: 'Not to scale. The push F is horizontal.',
    art: R.art + arrowTo(c.x + 110, c.y, c.x + 32, c.y, 'F (horizontal)', c.x + 60, c.y - 10),
    label: `The given diagram: a block pushed up a smooth ramp at ${deg} degrees by a horizontal force.` };
}
// a block on a slope at `deg`, tied by a string over a pulley to a hanging block: the pulley at the top (`way: 'up'`, the
// string pulls the block up the slope) or at the foot (`'down'`, the cord pulls it down the slope)
function rampPulley({ deg = 30, way = 'up' }){
  const th = deg * D, up = way === 'up';
  const F = { x: up ? 60 : 460, y: 260 }, len = 320, T = { x: fix(F.x + (up ? 1 : -1) * len * Math.cos(th)), y: fix(F.y - len * Math.sin(th)) };
  const d = [(T.x - F.x) / len, (T.y - F.y) / len], nn = up ? [d[1], -d[0]] : [-d[1], d[0]];   // along the slope, up it; out of it
  const B = { x: F.x + d[0] * 170, y: F.y + d[1] * 170 }, corner = (p, k1, k2) => `${fix(p.x + d[0] * k1 + nn[0] * k2)} ${fix(p.y + d[1] * k1 + nn[1] * k2)}`;
  const block = `<path class="ink" d="M${corner(B, -25, 0)} L${corner(B, 25, 0)} L${corner(B, 25, 44)} L${corner(B, -25, 44)} Z"/>`;
  const P = up ? { x: T.x + 14, y: T.y - 14 } : { x: F.x - 14, y: F.y - 14 }, r = 12;
  const tie = up ? corner(B, 25, 22) : corner(B, -25, 22), hangX = up ? P.x + r : P.x - r;
  const art = `<path class="ink" d="M${F.x} ${F.y} L${T.x} ${F.y} L${T.x} ${T.y} Z"/><circle class="ink" cx="${P.x}" cy="${P.y}" r="${r}"/>${block}
    <path class="ink" d="M${tie} L${P.x} ${P.y - r} M${hangX} ${P.y} L${hangX} ${P.y + 70}"/><rect class="ink" x="${hangX - 16}" y="${P.y + 70}" width="32" height="32"/>
    <text x="${up ? F.x + 70 : F.x - 110}" y="${F.y - 8}">${deg}°</text><text x="${fix(B.x + nn[0] * 70)}" y="${fix(B.y + nn[1] * 70)}">m₁</text><text x="${hangX + (up ? 22 : -46)}" y="${P.y + 92}">m₂</text>`;
  return pic(art, up ? `The given diagram: block 1 on a slope at ${deg} degrees, tied by a string over a pulley at the top to a hanging block 2.`
    : `The given diagram: block 1 on a slope at ${deg} degrees, tied by a cord down the slope, over a pulley at the foot, to a hanging block 2.`, 'block 1', B, '0 0 520 380');
}
// two slopes back to back, `a` and `b` degrees, a pulley at the peak: block 1 on the left slope, block 2 on the right
function twoInclines({ a = 50, b = 20 }){
  const top = { x: 230, y: 70 }, ya = 280, L = { x: fix(top.x - (ya - top.y) / Math.tan(a * D)), y: ya }, R = { x: fix(top.x + (ya - top.y) / Math.tan(b * D)), y: ya };
  const on = (p, q, k, s) => { const l = Math.hypot(q.x - p.x, q.y - p.y), d = [(q.x - p.x) / l, (q.y - p.y) / l], n = [d[1] * s, -d[0] * s], c = { x: p.x + d[0] * l * k, y: p.y + d[1] * l * k };
    const pt = (u, v) => `${fix(c.x + d[0] * u + n[0] * v)} ${fix(c.y + d[1] * u + n[1] * v)}`;
    return { box: `<path class="ink" d="M${pt(-20, 0)} L${pt(20, 0)} L${pt(20, 36)} L${pt(-20, 36)} Z"/>`, tie: pt(20, 18), lab: pt(0, 60) }; };
  const A = on(L, top, 0.55, 1), B = on(R, top, 0.45, -1), lab = (p, t) => { const [x, y] = p.split(' '); return `<text x="${x}" y="${y}">${t}</text>`; };
  return pic(`<path class="ink" d="M${L.x} ${L.y} L${top.x} ${top.y} L${R.x} ${R.y} Z"/><circle class="ink" cx="${top.x}" cy="${top.y - 12}" r="11"/>${A.box}${B.box}
    <path class="ink" d="M${A.tie} L${top.x - 11} ${top.y - 12} M${B.tie} L${top.x + 11} ${top.y - 12}"/>${lab(A.lab, 'm₁')}${lab(B.lab, 'm₂')}
    <text x="${L.x + 40}" y="${ya - 8}">${a}°</text><text x="${R.x - 70}" y="${ya - 8}">${b}°</text>`,
    `The given diagram: two slopes back to back at ${a} and ${b} degrees, block 1 on the steep left slope and block 2 on the right, tied by one string over a pulley at the peak.`, 'block 1', { x: L.x, y: L.y });
}
// a ball dropped onto a vertical spring: it falls `hd`, then squeezes the spring
function springDrop(){
  return pic(`<path class="ink" d="M160 270 L360 270"/><path class="ink" d="M260 270 l0 -10 l-14 -6 l28 -12 l-28 -12 l28 -12 l-28 -12 l14 -6 l0 -10"/><path class="ink" d="M236 190 L284 190"/>
    <circle class="ink" cx="260" cy="70" r="12"/>${arrowTo(260, 90, 260, 150)}<path class="ink" d="M320 70 L320 190 M312 70 l16 0 M312 190 l16 0" style="stroke-dasharray:3 4"/><text x="332" y="134">h_d</text>
    <path class="ink" d="M200 190 L200 230 M192 190 l16 0 M192 230 l16 0" style="stroke-dasharray:3 4"/><text x="120" y="215">squeeze x</text>`,
    'The given diagram: a ball dropped from rest above a vertical spring; it falls onto the spring and squeezes it.', 'the ball', { x: 260, y: 70 });
}
// a ball dropped onto a table, bouncing back up lower
function bounce(){
  return pic(`<path class="ink" d="M120 260 L420 260"/><circle class="ink" cx="220" cy="60" r="11"/>${arrowTo(220, 78, 220, 240, 'down', 168, 160)}<circle class="ink" cx="310" cy="110" r="11" style="stroke-dasharray:3 3"/>${arrowTo(300, 240, 308, 128, 'up', 316, 190)}
    <path class="ink" d="M150 60 L150 260 M142 60 l16 0 M142 260 l16 0" style="stroke-dasharray:3 4"/><text x="100" y="160">h</text><path class="ink" d="M380 110 L380 260 M372 110 l16 0 M372 260 l16 0" style="stroke-dasharray:3 4"/><text x="390" y="190">h_b</text>`,
    'The given diagram: a ball dropped from rest onto a table, bouncing back up to a lower height.', 'the ball', { x: 220, y: 60 });
}

// a uniform ladder `L` long leaning at `deg` to the floor against a smooth wall (on the right), a person `x` along it
// from the foot. Torques about the foot: the floor's push and friction act there.
function ladder({ L = 5, deg = 55, x = 3 }){
  const th = deg * D, F = { x: 110, y: 360 }, Lpx = 300, u = [Math.cos(th), -Math.sin(th)], k = Lpx / L;
  const T = at(F, u, Lpx), mid = at(F, u, Lpx / 2), feet = at(F, u, x * k);
  return {
    view: '0 0 520 400',
    art: `<path class="ink" d="M30 ${F.y} L${T.x + 40} ${F.y} M${T.x} ${F.y} L${T.x} 30 ${hatch(T.x + 10, 40, F.y - 10)}"/>
      <path d="M${F.x} ${F.y} L${T.x} ${T.y}" style="stroke-width:9;stroke:var(--ink)"/><path d="M${F.x} ${F.y} L${T.x} ${T.y}" style="stroke-width:6;stroke:var(--paper)"/>
      <path class="ink" d="M${F.x + 50} ${F.y} A50 50 0 0 0 ${fix(F.x + 50 * Math.cos(th))} ${fix(F.y - 50 * Math.sin(th))}"/><text x="${F.x + 56}" y="${F.y - 10}">${deg}°</text>
      ${figure(feet.x - 6, feet.y)}<circle class="ink" cx="${F.x}" cy="${F.y}" r="4"/><text x="${F.x - 40}" y="${F.y + 24}">foot</text><circle class="dot" cx="${mid.x}" cy="${mid.y}" r="2.2"/>
      <text x="${T.x + 14}" y="${F.y - 120}">smooth wall</text>`,
    caption: 'Not to scale. Drag from the ladder to draw each force where it acts.',
    label: `The given diagram: a ladder leaning at ${deg} degrees to the floor against a smooth wall, with a person standing on it. Drag from the ladder to draw a force where it acts.`,
    bodies: { ladder: { seg: [F, T], x: mid.x, y: mid.y, r: 18, name: 'the ladder' } },
    pivot: 'pivot', pivotName: 'the foot',
    points: { pivot: F, mid, load: feet, top: T },
    dirs: { down: [0, 1], up: [0, -1], out: [-1, 0], in: [1, 0] },
    forces: {
      W: { dir: 'down', at: 'mid', len: 70, label: 'W = Mg', ink: 'given', dx: 8, arm: 'r⊥ = (L/2) cos β', tau: '{M} {g} ({L} / 2) cos {beta}',
        where: 'at the centre of the ladder (it is uniform)', say: 'The ladder’s weight acts at its centre: it is uniform.' },
      P: { dir: 'down', at: 'load', len: 60, label: 'w = mg', ink: 'given', dx: -58, arm: 'r⊥ = x cos β', tau: '{m} {g} {xw} cos {beta}',
        where: 'where the person stands', say: 'The person pushes down with their weight where they stand.' },
      Nw: { dir: 'out', at: 'top', len: 70, label: 'N_w', ink: 'found', dy: -8, arm: 'r⊥ = L sin β', tau: '{Nw} {L} sin {beta}',
        where: 'at the top, where the ladder touches the wall', say: 'A smooth wall can only push straight out from itself: no friction up there.' },
      f: { dir: 'in', at: 'pivot', len: 55, label: 'f', ink: 'given', dy: 16, where: 'at the foot, on the floor',
        say: 'The foot would slide away from the wall; floor friction holds it, pointing toward the wall. At the foot: no torque.' },
      Nf: { dir: 'up', at: 'pivot', len: 70, label: 'n', ink: 'sepia', dx: -22, where: 'at the foot, on the floor', say: 'The floor pushes the foot up. It acts at the foot: no torque about it.' },
    },
    arms: { W: 26, P: 46 },
    wrong: [],
    none: 'No force on the ladder points that way. Name what touches it or pulls it: the Earth, the person, the wall, the floor (a push and friction).',
    forceHint: 'Five forces act on the ladder: two weights (each where it acts), the wall’s push at the top, and the floor’s push and friction at the foot.',
  };
}

export const TEMPLATES = { beam, rollRamp, pivotBall, discPulley, joins, rotor, vectors, inLiquid, pipe, cylinder, cup, cliff, springRamp, hill,
  floor, crate, elevator, rampPush, rampPulley, twoInclines, springDrop, bounce, ladder };
export const FIGS = { door4, rodMasses, posts, pvAdiabat };
const ARGS = { beam: { form: ['end', 'tilt'], load: ['person', 'box', 'none'], L: 'n', deg: 'n', x: 'n', h: 'n' }, rollRamp: { deg: 'n' }, pivotBall: {},
  discPulley: { shape: ['disc', 'hollow'], pull: ['F', 'T'], hang: ['stone', 'bucket'], axle: [true, false], brake: [true, false], forces: [true, false], icm: [true, false] },
  joins: { onto: ['door', 'disc'] }, rotor: { n: 'n', what: ['rotor', 'fan', 'wheel'] }, vectors: { rx: 'n', ry: 'n', Fx: 'n', Fy: 'n' },
  inLiquid: { form: ['hang', 'float'] }, pipe: { form: ['level', 'rise'], h: 'n' }, cylinder: { heat: [true, false] }, cup: { form: ['ice', 'kettle'] },
  cliff: { h: 'n', deg: 'n', up: [true, false] }, springRamp: { deg: 'n' }, hill: { h: 'n', down: [true, false] },
  floor: { form: ['skis', 'box', 'runner'] }, crate: { form: ['two', 'pull'], deg1: 'n', deg2: 'n' }, elevator: {},
  rampPush: { deg: 'n', form: ['push', 'car'], len: 'n', h: 'n' }, rampPulley: { deg: 'n', way: ['up', 'down'] }, twoInclines: { a: 'n', b: 'n' },
  springDrop: {}, bounce: {}, ladder: { L: 'n', deg: 'n', x: 'n' } };

// the torque line a drawn diagram writes: counterclockwise torques = clockwise ones, each force's sense from the picture
// (r from the pivot to where it acts, crossed with its direction; the picture's y runs down).
// a spinning body (`spin`: the way it turns) writes Στ = Iα instead: torques that way minus those against = Iα
export function torqueLaw(S){
  const P = S.points[S.pivot], side = { ccw: [], cw: [] };
  for (const F of Object.values(S.forces)){
    if (!F.tau) continue;
    const A = S.points[F.at], d = S.dirs[F.dir], z = (A.x - P.x) * d[1] - (A.y - P.y) * d[0];
    side[z < 0 ? 'ccw' : 'cw'].push(F.tau);
  }
  if (!S.spin) return `${side.ccw.join(' + ') || '0'} = ${side.cw.join(' + ') || '0'}`;
  const pos = side[S.spin], neg = side[S.spin === 'ccw' ? 'cw' : 'ccw'], minus = neg.length > 1 ? `(${neg.join(' + ')})` : neg[0];
  const lhs = pos.length ? pos.join(' + ') + (neg.length ? ` − ${minus}` : '') : neg.length ? `−${minus}` : '0';
  return `${lhs} = {${S.icm ? 'Icm' : 'I'}} {alpha}`;
}

// a scene from a private spec: the template's picture and forces, the file's steps
export function buildPaper(spec){
  const S = TEMPLATES[spec.template](spec.args), needs = Object.keys(S.forces).filter(n => S.forces[n].tau);
  if (S.pivot && needs.length) S.law = S.spin
    ? { id: '@tau', title: `Στ = Iα about ${S.pivotName} (from your diagram)`, src: torqueLaw(S), needs,
      meaning: `+ is the way it turns (${S.spin === 'ccw' ? 'counterclockwise' : 'clockwise'}): each force × its lever arm, + if it turns it that way, − if against.` }
    : { id: '@tau', title: `Στ = 0 about ${S.pivotName} (from your diagram)`, src: torqueLaw(S), needs,
      meaning: 'Nothing turns, so the torques balance: counterclockwise ones on the left, clockwise ones on the right, each force × its lever arm.' };
  // the solution sheet's own lines (phase L3b): Find, the system and + direction, the Discussion, a note on the answers
  const own = Object.fromEntries(['find', 'system', 'discussion', 'note'].filter(k => spec[k]).map(k => [k, spec[k]]));
  return { ...S, ...own, steps: spec.steps };
}
// a concept check's picture: { fig, args } from the private file, checked; returns static markup built here
export function cleanFig(f){ return f && typeof f === 'object' && FIGS[f.fig] ? { fig: f.fig } : null; }

// ---------- checking a private paper spec (its args and steps), like cleanProblem ----------
const DO = ['mark', 'force', 'add', 'type', 'sub', 'num'];
const str = (x, n) => typeof x === 'string' && x.length <= n ? x : null;
export function cleanPaper(p){
  if (!p || typeof p !== 'object' || !TEMPLATES[p.template] || !Array.isArray(p.steps)) return null;
  const spec = ARGS[p.template], args = {};
  for (const [k, v] of Object.entries(p.args || {})){
    const t = spec[k];
    if (t === 'n' ? Number.isFinite(v) && Math.abs(v) < 1e6 : Array.isArray(t) && t.includes(v)) args[k] = v;
  }
  let S; try { S = buildPaper({ template: p.template, args, steps: [] }); } catch { return null; }
  const eqOk = id => !!EQS[id] || (S.law && id === S.law.id), xOk = x => !!VARS[x], onto = v => v === -1 || !!str(v, 120);
  const steps = [];
  for (const st of p.steps.slice(0, 80)){
    if (!st || !DO.includes(st.do) || !str(st.next, 200) || !str(st.why, 300)) return null;
    const o = { do: st.do, next: st.next, why: st.why };
    if (st.do === 'mark'){ if (!str(st.words, 60)) return null; o.words = st.words; }
    if (st.do === 'force'){ if (!S.forces[st.name]) return null; o.name = st.name; }
    if (st.do === 'add'){ if (!eqOk(st.eq)) return null; o.eq = st.eq; }
    if (st.do === 'type'){ if (!str(st.under, 120) || !str(st.line, 200)) return null; o.under = st.under; o.line = st.line; }
    if (st.do === 'sub'){ if (!xOk(st.x) || !(onto(st.from)) || !onto(st.onto) || !str(st.gives, 200)) return null; Object.assign(o, { x: st.x, from: st.from, onto: st.onto, gives: st.gives }); }
    if (st.do === 'num'){ if (!xOk(st.id)) return null; o.id = st.id; }
    const sk = cleanSkill(st.skill); if (sk) o.skill = sk;   // phase L4: the step's own skill labels (exam map)
    steps.push(o);
  }
  if (!steps.length) return null;
  const own = {};
  for (const [k, n] of [['find', 300], ['system', 300], ['discussion', 700], ['note', 200]]) if (str(p[k], n)) own[k] = p[k];
  return { template: p.template, args, steps, ...own };
}

// Phase P3: what the problem paper needs beyond the problem itself.
// HIDDEN_WORDS: words in a problem's text that hide a fact, the conditions marking them sets, and the note written beside them.
// A problem's hidden facts are the entries whose words are in its text and whose conditions (those its unit has) agree with
// the stop's key.cond.
// PAPERS: the given diagram for a problem (lesson stops first), with where each force acts and the wrong directions explained.
// Every picture here is static markup written for the app (never user text).

export const HIDDEN_WORDS = [
  { re: /(?:released|starts?|starting|let go) from rest|from rest|at rest/i, key: 'from rest', sets: { rest: true },
    note: 'Starts still: v₀ = 0 and ω₀ = 0, so K₀ = 0.' },
  { re: /\bto (?:rest|a stop)\b/i, key: 'to rest', sets: { stop: true }, note: 'Ends still: ω = 0.' },
  { re: /rolls? without slipping/i, key: 'without slipping', sets: { body: 'roll', smooth: true },
    note: 'v = Rω and a = Rα. Friction is static: it makes the ball turn but does no work.', given: 'a = Rα' },
  { re: /solid sphere/i, key: 'solid sphere', sets: { shape: 'sphere' }, note: 'Solid sphere: I_cm = ⅖MR².', given: 'I_cm = ⅖MR²' },
  { re: /hollow sphere|spherical shell/i, key: 'hollow', sets: { shape: 'shell' }, note: 'Hollow sphere: I_cm = ⅔MR².', given: 'I_cm = ⅔MR²' },
  { re: /solid (?:disc|disk|cylinder)/i, key: 'solid', sets: { shape: 'disc' }, note: 'Solid disc or cylinder: I_cm = ½MR².', given: 'I_cm = ½MR²' },
  { re: /\b(?:thin )?(?:ring|hoop)\b/i, key: 'hoop', sets: { shape: 'ring' }, note: 'Thin ring: all the mass at the rim, I_cm = MR².', given: 'I_cm = MR²' },
  { re: /frictionless|smooth/i, key: 'frictionless', sets: { smooth: true, friction: false }, note: 'No friction: nothing grips it or slows it.' },
  { re: /kinetic friction|rough/i, key: 'friction', sets: { friction: true }, note: 'Rough: kinetic friction f = μN acts against the sliding.' },
  { re: /down the ramp|slides? down/i, key: 'down', sets: { up: false }, note: 'It moves down the slope: take + down the slope.' },
  { re: /(?:at )?(?:constant|steady) speed/i, key: 'constant speed', sets: { steady: true }, note: 'Constant speed: no acceleration, a = 0. The forces balance.' },
];

// a ramp falling to the right at `deg`, with a ball (radius 30) or a block (50 × 50) touching it `along` px down the slope.
// Everything a ramp paper needs except its forces and steps: the picture, the body, where forces act, the directions.
const fix = v => +v.toFixed(2);
export function ramp(deg, kind, along){
  const th = deg * Math.PI / 180, W = Math.min(440, 205 / Math.tan(th)), H = W * Math.tan(th);
  const d = [Math.cos(th), Math.sin(th)], n = [Math.sin(th), -Math.cos(th)];
  const go = (p, k, l) => ({ x: fix(p.x + k[0] * l), y: fix(p.y + k[1] * l) });
  const contact = go({ x: 40, y: 260 - H }, d, along), centre = go(contact, n, kind === 'ball' ? 30 : 25);
  const R = 40 + W, shape = kind === 'ball' ? `<circle class="ink" cx="${centre.x}" cy="${centre.y}" r="30"/>`
    : `<path class="ink" d="M${[go(contact, d, -25), go(contact, d, 25), go(go(contact, d, 25), n, 50), go(go(contact, d, -25), n, 50)].map(p => `${p.x} ${p.y}`).join(' L')} Z"/>`;
  const name = kind === 'ball' ? 'the ball' : 'the block';
  return {
    view: '0 0 520 290',
    art: `<path class="ink" d="M40 260 L${fix(R)} 260 L40 ${fix(260 - H)} Z"/>
    <path class="ink" d="M${fix(R - 60)} 260 A60 60 0 0 1 ${fix(R - 60 * Math.cos(th))} ${fix(260 - 60 * Math.sin(th))}"/>
    <text x="${fix(R - 92)}" y="252">${deg}°</text>
    ${shape}
    <circle cx="${centre.x}" cy="${centre.y}" r="2.2" class="dot"/>`,
    caption: `Not to scale. Drag from ${name} to draw a force.`,
    label: `The given diagram: ${kind === 'ball' ? 'a ball' : 'a block'} on a ramp inclined at ${deg} degrees. Drag from ${name} to draw a force.`,
    bodies: { [kind]: { ...centre, r: 30, name } },
    points: { centre, contact },
    dirs: { down: [0, 1], out: n, up: [-d[0], -d[1]], dslope: d },
  };
}

// Ball down a ramp (roll/long): a solid sphere on a 25° ramp
export const ROLL_FORCES = {
  W: { dir: 'down', at: 'centre', len: 90, label: 'W = Mg', ink: 'given', say: 'Weight, straight down from the centre.' },
  N: { dir: 'out', at: 'contact', len: 80, label: 'N', ink: 'sepia', say: 'Normal force, square to the ramp.' },
  f: { dir: 'up', at: 'contact', len: 38, label: 'fₛ', ink: 'found', dx: -30, say: 'Static friction, up the slope.' },
};
export const ROLL_WRONG = [{ dir: 'dslope', say: 'Friction down the slope? The ball’s spin changes as it rolls, and the friction at the bottom is what changes it: it points up the slope.' }];
const rampScene = {
  ...ramp(25, 'ball', 150),
  forces: ROLL_FORCES,
  wrong: [{ dir: 'dslope', say: 'Friction down the slope? The ball speeds up its spin as it rolls down, so the friction at the bottom must point up the slope.' }],
  none: 'No force on the ball points that way. Name what touches it or pulls it: the Earth, and the ramp (its push and its grip).',
  forceHint: 'Three forces act on the ball: one from the Earth, and two from the ramp where it touches (a push and a grip).',
  // the worked path: Guided's Next line is the first step not done yet, Hint writes its why, Watch does them in order.
  // type: a line typed under the block holding `under`; sub: drag x = … (from) onto x in another line (onto); gives: what it writes
  // the solution sheet's own lines (phase L3b): Find ({id} in the target colour), the system and + direction, and the
  // Discussion written once every part is solved ([[template]]: a number computed by expr.js, never typed)
  find: 'A solid sphere rolls from rest down a ramp. Find (a) its acceleration {a} and (b) its speed {v} after its centre has dropped 1.2 m.',
  system: 'The system: the ball, with + down the slope. Gravity pulls it along; static friction at the contact holds it back and turns it.',
  discussion: 'The mass and radius cancel: any uniform solid sphere rolls down this ramp the same way. A block sliding without friction would reach √(2gh) = [[√(2 {g} {h})]] m/s; the ball is slower because part of the drop’s energy goes into its spin.',
  steps: [
    { do: 'mark', words: 'from rest', next: 'mark the words that hide a fact.', why: '“Released from rest” means it starts with no speed and no spin.' },
    { do: 'mark', words: 'rolls without slipping', next: 'mark the words that hide a fact.', why: '“Rolls without slipping” ties the spin to the motion: friction is static.' },
    { do: 'mark', words: 'solid sphere', next: 'mark the words that hide a fact.', why: '“Uniform solid sphere” tells you how hard it is to spin: I_cm = ⅖MR².' },
    { do: 'force', name: 'W', next: 'draw each force: drag from the ball.', why: 'The Earth pulls the ball straight down: its weight.' },
    { do: 'force', name: 'N', next: 'draw each force: drag from the ball.', why: 'The ramp pushes out, square to its surface: the normal force.' },
    { do: 'force', name: 'f', next: 'draw each force: drag from the ball.', why: 'The ramp grips the ball where it touches. That grip spins it faster, so it points up the slope.' },
    { do: 'add', eq: 'RF1', next: 'add ΣF = Ma along the slope (Equation sheet).', why: '(a) asks an acceleration: Newton’s second law along the slope. It has two unknowns, f_s and a.' },
    { do: 'add', eq: 'RF2', next: 'add the torque about the centre.', why: 'A second equation: only friction has a lever arm about the centre, so only friction turns the ball.' },
    { do: 'type', under: 'f_s R = I_cm α', line: 'f_s = I_cm α / R', next: 'solve the torque line for f_s.', why: 'Divide both sides by R.' },
    { do: 'add', eq: 'RO2', next: 'add a = Rα.', why: 'Rolling without slipping ties the spin to the motion: a = Rα.' },
    { do: 'type', under: 'a = R α', line: 'α = a / R', next: 'solve a = Rα for α.', why: 'Divide both sides by R.' },
    { do: 'sub', x: 'alpha', from: -1, onto: 'f_s = I_cm α / R', gives: 'f_s = I_cm (a / R) / R', next: 'drag α = a/R onto the α in the f_s line.', why: 'Swap α for a, so a is the only unknown left there.' },
    { do: 'add', eq: 'J5', next: 'add I_cm for a solid sphere.', why: 'The problem says “solid sphere”: I_cm = ⅖MR².' },
    { do: 'sub', x: 'Icm', from: 'J5', onto: -1, gives: 'f_s = (2/5 M R²)(a / R) / R', next: 'drag it into the f_s line.', why: 'Put the shape in.' },
    { do: 'type', under: 'f_s = (2', line: 'f_s = 2/5 M a', next: 'simplify the f_s line.', why: 'R² on top and R·R below cancel.' },
    { do: 'sub', x: 'fs', from: -1, onto: 'RF1', gives: 'M g sin θ − 2/5 M a = M a', next: 'drag f_s into ΣF = Ma.', why: 'Now friction is written with a: put it into the force line.' },
    { do: 'type', under: 'M a = M a', line: 'a = 5/7 g sin θ', next: 'solve that line for a.', why: 'Add ⅖Ma to both sides: Mg sin θ = (7/5)Ma. The mass cancels.' },
    { do: 'num', id: 'a', next: 'press Numbers in.', why: 'Symbols first, numbers last: the app puts the givens in.' },
    { do: 'add', eq: 'EN1', next: 'for (b), add energy conservation.', why: '(b) gives a drop and asks a speed, no time: energy.' },
    { do: 'type', under: 'K₀ + U₀', line: 'U₀ = K', next: 'drop what the problem makes zero.', why: 'From rest K₀ = 0, heights from the end U = 0, and rolling loses no energy: W_nc = 0.' },
    { do: 'add', eq: 'EN3', next: 'add U₀ = Mgh.', why: 'The energy of height at the start.' },
    { do: 'add', eq: 'RO3', next: 'add K for a rolling body.', why: 'Rolling: it moves and turns, so K has two parts.' },
    { do: 'add', eq: 'RO1', next: 'add v = Rω.', why: 'Rolling without slipping ties ω to v.' },
    { do: 'type', under: 'v = R ω', line: 'ω = v / R', next: 'solve v = Rω for ω.', why: 'Divide by R.' },
    { do: 'sub', x: 'w', from: -1, onto: 'RO3', gives: 'K = ½ M v² + ½ I_cm (v / R)²', next: 'drag ω = v/R into the K line.', why: 'Write the turning energy with v.' },
    { do: 'sub', x: 'Icm', from: 'J5', onto: -1, gives: 'K = ½ M v² + ½ (2/5 M R²)(v / R)²', next: 'drag I_cm = ⅖MR² into it.', why: 'Put the shape in.' },
    { do: 'sub', x: 'K', from: -1, onto: 'U₀ = K', gives: 'U₀ = ½ M v² + ½ (2/5 M R²)(v / R)²', next: 'drag K into U₀ = K.', why: 'The energy line now has v in it.' },
    { do: 'sub', x: 'U0', from: 'EN3', onto: -1, gives: 'M g h = ½ M v² + ½ (2/5 M R²)(v / R)²', next: 'drag U₀ = Mgh into it.', why: 'And the height.' },
    { do: 'type', under: 'M g h =', line: 'v = sqrt(10/7 g h)', next: 'solve it for v.', why: 'R² cancels: Mgh = (7/10)Mv². M cancels too.' },
    { do: 'num', id: 'v', next: 'press Numbers in.', why: 'Numbers last.' },
  ],
};

// Gravity along a slope (practice p0): a block on a frictionless 25° ramp
const blockScene = {
  ...ramp(25, 'block', 165.5),
  forces: {
    W: { dir: 'down', at: 'centre', len: 90, label: 'W = mg', ink: 'given', say: 'Weight, straight down from the centre.' },
    N: { dir: 'out', at: 'contact', len: 80, label: 'N', ink: 'sepia', say: 'Normal force, square to the ramp.' },
  },
  wrong: [{ dir: 'up', say: 'Friction? The ramp is frictionless: it only pushes, square to its surface.' },
    { dir: 'dslope', say: 'Nothing pushes the block down the slope: that is the part of its weight along the slope, already in W.' }],
  none: 'No force on the block points that way. Name what touches it or pulls it: the Earth, and the ramp.',
  forceHint: 'Two forces act on the block: the Earth’s pull, and the ramp’s push where it touches.',
  find: 'A block slides from rest down a frictionless ramp. Find its speed {vf} after it has slid 3.0 m.',
  system: 'The system: the block, with + down the slope.',
  discussion: 'The mass never entered: on a frictionless ramp every block speeds up at g sin θ = [[{g} sin {inc}]] m/s². It ends as fast as a fall through the same height, d sin θ, would leave it: nothing is lost to friction.',
  steps: [
    { do: 'mark', words: 'from rest', next: 'mark the words that hide a fact.', why: '“Starts from rest”: v₀ = 0.' },
    { do: 'mark', words: 'frictionless', next: 'mark the words that hide a fact.', why: '“Frictionless”: no friction force.' },
    { do: 'mark', words: 'down the ramp', next: 'mark the words that hide a fact.', why: 'It slides down the ramp: + down the slope.' },
    { do: 'force', name: 'W', next: 'draw each force: drag from the block.', why: 'The Earth pulls it straight down.' },
    { do: 'force', name: 'N', next: 'draw each force: drag from the block.', why: 'The ramp pushes out, square to its surface.' },
    { do: 'add', eq: 'N1', next: 'add F = ma (Equation sheet).', why: 'The speed needs the acceleration first: Newton’s second law along the slope.' },
    { do: 'add', eq: 'I6', next: 'add the net force along the slope.', why: 'No friction: the net force is the weight’s part along the slope.' },
    { do: 'sub', x: 'F', from: 'I6', onto: 'N1', gives: 'W∥ = m a', next: 'drag F into F = ma.', why: 'Name the force.' },
    { do: 'add', eq: 'I1', next: 'add W∥ = W sin θ.', why: 'The weight’s part along the slope.' },
    { do: 'sub', x: 'Wpar', from: 'I1', onto: -1, gives: 'W sin θ = m a', next: 'drag W∥ into it.', why: 'Write it with W.' },
    { do: 'add', eq: 'N2', next: 'add W = mg.', why: 'Weight is mass × g.' },
    { do: 'sub', x: 'W', from: 'N2', onto: -1, gives: 'm g sin θ = m a', next: 'drag W into it.', why: 'Now only m, g and θ.' },
    { do: 'type', under: 'm g sin θ = m a', line: 'a = g sin θ', next: 'solve it for a.', why: 'The mass cancels.' },
    { do: 'add', eq: 'X3', next: 'add v² = v₀² + 2aΔx.', why: 'A distance and a speed, no time: this one.' },
    { do: 'sub', x: 'a', from: -1, onto: 'X3', gives: 'v² = v₀² + 2 g sin θ Δx', next: 'drag a into it.', why: 'Put the acceleration in.' },
    { do: 'type', under: 'v² = v₀² + 2 g sin θ', line: 'v = sqrt(2 g sin θ Δx)', next: 'solve it for v.', why: 'From rest v₀ = 0; take the square root.' },
    { do: 'num', id: 'vf', next: 'press Numbers in.', why: 'Numbers last.' },
  ],
};

// Crate with friction (practice p1): a crate sliding down a rough 30° ramp
const crateScene = {
  ...ramp(30, 'block', 140),
  forces: {
    W: { dir: 'down', at: 'centre', len: 90, label: 'W = mg', ink: 'given', say: 'Weight, straight down from the centre.' },
    N: { dir: 'out', at: 'contact', len: 80, label: 'N', ink: 'sepia', say: 'Normal force, square to the ramp.' },
    f: { dir: 'up', at: 'contact', len: 45, label: 'f', ink: 'found', dx: -26, say: 'Kinetic friction, up the slope: against the sliding.' },
  },
  wrong: [{ dir: 'dslope', say: 'Friction down the slope? The crate slides down, and kinetic friction always acts against the sliding: up the slope.' }],
  none: 'No force on the crate points that way. Name what touches it or pulls it: the Earth, and the ramp (its push and its rub).',
  forceHint: 'Three forces act on the crate: the Earth’s pull, and two from the ramp where it touches (a push and a rub).',
  find: 'A crate slides down a rough ramp. Find its acceleration {a}.',
  system: 'The system: the crate, with + down the slope.',
  discussion: 'The mass cancels: a = g(sin θ − μ cos θ) for any crate on this ramp. Without friction it would be g sin θ = [[{g} sin {inc}]] m/s²; friction takes away μg cos θ = [[{mu} {g} cos {inc}]] m/s².',
  steps: [
    { do: 'mark', words: 'slides down', next: 'mark the words that hide a fact.', why: '“Slides down”: it moves down the slope, so friction acts up the slope.' },
    { do: 'mark', words: 'kinetic friction', next: 'mark the words that hide a fact.', why: '“Kinetic friction”: the ramp rubs, f = μN.' },
    { do: 'force', name: 'W', next: 'draw each force: drag from the crate.', why: 'The Earth pulls it straight down.' },
    { do: 'force', name: 'N', next: 'draw each force: drag from the crate.', why: 'The ramp pushes out, square to its surface.' },
    { do: 'force', name: 'f', next: 'draw each force: drag from the crate.', why: 'It slides down, so kinetic friction points up the slope.' },
    { do: 'add', eq: 'N1', next: 'add F = ma (Equation sheet).', why: 'An acceleration: Newton’s second law along the slope.' },
    { do: 'add', eq: 'I5d', next: 'add the net force sliding down.', why: 'Down the slope: the weight’s part along it, minus friction.' },
    { do: 'sub', x: 'F', from: 'I5d', onto: 'N1', gives: 'W∥ − f = m a', next: 'drag F into F = ma.', why: 'Write the net force out.' },
    { do: 'add', eq: 'I4', next: 'add f = μN.', why: 'Kinetic friction: f = μN.' },
    { do: 'sub', x: 'f', from: 'I4', onto: -1, gives: 'W∥ − μ N = m a', next: 'drag f into it.', why: 'Friction from the normal force.' },
    { do: 'add', eq: 'I3', next: 'add N = W⊥.', why: 'Nothing moves into the ramp: N balances W⊥.' },
    { do: 'sub', x: 'N', from: 'I3', onto: -1, gives: 'W∥ − μ W⊥ = m a', next: 'drag N into it.', why: 'The normal force from the weight.' },
    { do: 'add', eq: 'I2', next: 'add W⊥ = W cos θ.', why: 'The weight’s part into the ramp.' },
    { do: 'sub', x: 'Wperp', from: 'I2', onto: -1, gives: 'W∥ − μ W cos θ = m a', next: 'drag W⊥ into it.', why: 'Write it with W.' },
    { do: 'add', eq: 'I1', next: 'add W∥ = W sin θ.', why: 'The weight’s part along the ramp.' },
    { do: 'sub', x: 'Wpar', from: 'I1', onto: -1, gives: 'W sin θ − μ W cos θ = m a', next: 'drag W∥ into it.', why: 'Write it with W.' },
    { do: 'add', eq: 'N2', next: 'add W = mg.', why: 'Weight is mass × g.' },
    { do: 'sub', x: 'W', from: 'N2', onto: -1, gives: 'm g sin θ − μ m g cos θ = m a', next: 'drag W into it.', why: 'Now only m, g, θ and μ.' },
    { do: 'type', under: '= m a', line: 'a = g (sin θ − μ cos θ)', next: 'solve it for a.', why: 'The mass cancels.' },
    { do: 'num', id: 'a', next: 'press Numbers in.', why: 'Numbers last.' },
  ],
};

// a block (m₁) on a table, tied by a string over a pulley at the table's edge to a hanging mass (m₂); `rough`: the table
// rubs. Everything a table-and-pulley paper needs except its steps: the picture, the two bodies, their forces (tension
// along the string on each), the wrong directions explained per body. + is the way the pair moves when m₂ falls.
function tablePulley(rough){
  const c1 = { x: 180, y: 105 }, c2 = { x: 360, y: 192 };
  const hatch = rough ? `<path class="ink" d="${Array.from({ length: 14 }, (_, i) => `M${96 + i * 16} 130 l-8 9`).join(' ')}"/>` : '';
  const T = 'Tension, along the string';
  return {
    view: '0 0 520 300',
    art: `<path class="ink" d="M40 130 L330 130 L330 142 L40 142 Z M62 142 L62 276 M308 142 L308 276 M20 276 L500 276"/>${hatch}
    <path class="ink" d="M330 134 L345 115"/><circle class="ink" cx="345" cy="115" r="15"/><circle cx="345" cy="115" r="2.2" class="dot"/>
    <path class="ink" d="M220 100 L345 100 M360 115 L360 170"/>
    <path class="ink" d="M140 80 L220 80 L220 130 L140 130 Z"/><text x="146" y="124">m₁</text>
    <path class="ink" d="M338 170 L382 170 L382 214 L338 214 Z"/><text x="388" y="212">m₂</text>
    <circle cx="${c1.x}" cy="${c1.y}" r="2.2" class="dot"/><circle cx="${c2.x}" cy="${c2.y}" r="2.2" class="dot"/>`,
    caption: 'Not to scale. Drag from a body to draw a force on it.',
    label: `The given diagram: a block on a ${rough ? 'rough' : 'smooth'} table, tied by a string over a pulley at its edge to a hanging mass. Drag from a body to draw a force on it.`,
    bodies: { block: { ...c1, r: 36, name: 'the block' }, hang: { ...c2, r: 24, name: 'the hanging mass' } },
    points: { c1, c2, contact: { x: 180, y: 130 }, rub: { x: 150, y: 130 }, knot1: { x: 220, y: 100 }, knot2: { x: 360, y: 170 } },
    dirs: { down: [0, 1], up: [0, -1], fwd: [1, 0], back: [-1, 0] },
    forces: {
      W1: { on: 'block', dir: 'down', at: 'c1', len: 75, label: 'W₁ = m₁g', ink: 'given', say: 'Weight of the block, straight down.' },
      N1: { on: 'block', dir: 'up', at: 'contact', len: 85, label: 'N₁', ink: 'sepia', dx: 6, say: 'The table pushes the block up.' },
      T1: { on: 'block', dir: 'fwd', at: 'knot1', len: 60, label: 'T', ink: 'found', dy: -10, say: `${T}: it pulls the block toward the pulley.` },
      ...rough && { f: { on: 'block', dir: 'back', at: 'rub', len: 50, label: 'f', ink: 'sepia', dx: -16, say: 'Kinetic friction, backward: against the sliding.' } },
      W2: { on: 'hang', dir: 'down', at: 'c2', len: 45, label: 'W₂ = m₂g', ink: 'given', say: 'Weight of the hanging mass, straight down.' },
      T2: { on: 'hang', dir: 'up', at: 'knot2', len: 40, label: 'T', ink: 'found', dx: 10, say: `${T}: it holds the hanging mass up.` },
    },
    wrong: [
      ...rough ? [] : [{ on: 'block', dir: 'back', say: 'Tension pushing the block away from the pulley? A string can only pull: it pulls the block along the string, toward the pulley.' }],
      { on: 'block', dir: 'up', say: 'Up is the table’s push, N₁. The string runs flat to the pulley, so its pull on the block is sideways.' },
      ...['fwd', 'back'].map(dir => ({ on: 'hang', dir, say: 'Sideways? The string above the hanging mass is vertical, so its tension pulls it straight up. Nothing pushes it sideways.' })),
    ],
    none: { block: `No force on the block points that way. Name what touches it or pulls it: the Earth, the table${rough ? ' (its push and its rub)' : ''}, and the string.`,
      hang: 'No force on the hanging mass points that way. Only the Earth and the string act on it.' },
    forceHint: `Draw each body’s forces from that body. The block: the Earth, the table${rough ? ' (push and rub)' : ''}, the string. The hanging mass: the Earth and the string.`,
  };
}
const FORCES = (rough) => ['W1', 'N1', 'T1', ...rough ? ['f'] : [], 'W2', 'T2'].map(name => ({ do: 'force', name, next: 'draw each force: drag from its body.',
  why: { W1: 'The Earth pulls the block down.', N1: 'The table pushes the block up.', T1: 'The string pulls the block toward the pulley.', f: 'The block slides forward, so friction points back.',
    W2: 'The Earth pulls the hanging mass down.', T2: 'The same string pulls the hanging mass up, with the same T.' }[name] }));
const MARK = (words, why) => ({ do: 'mark', words, next: 'mark the words that hide a fact.', why });
// the start every table-and-pulley path shares: each body's Newton line, then the hanging mass's line with W₂ written out
const HANG = [
  { do: 'add', eq: 'P6', next: 'add ΣF = ma for the hanging mass (Equation sheet).', why: 'Hanging mass, + down (the way it falls): W₂ down, T up.' },
  { do: 'add', eq: 'P2', next: 'add W₂ = m₂g.', why: 'Its weight.' },
  { do: 'sub', x: 'W2', from: 'P2', onto: 'P6', gives: 'm2 g − Tn = m2 a', next: 'drag W₂ into it.', why: 'Write W₂ with m₂ and g.' },
];
// smooth table: T = m₁a for the block, into the hanging line, solved for a
const SMOOTH_A = [
  ...HANG,
  { do: 'add', eq: 'P5', next: 'add ΣF = ma for the block.', why: 'The block, + toward the pulley: T is the only sideways force. The string gives both the same a.' },
  { do: 'sub', x: 'Tn', from: 'P5', onto: -1, gives: 'm2 g − m1 a = m2 a', next: 'drag T = m₁a into the hanging line.', why: 'T cancels out: one line, one unknown, a.' },
  { do: 'type', under: 'm₂ g −', line: 'a = m2 g / (m1 + m2)', next: 'solve it for a.', why: 'Add m₁a to both sides: m₂g = (m₁ + m₂)a.' },
];

// Two bodies, one string (practice p5): smooth table, a and T
const PULLEY_SYSTEM = 'Two bodies, each with its own forces: the block on the table and the hanging mass. + is the way they move: toward the pulley for the block, down for the hanging mass.';
const p5Scene = {
  ...tablePulley(false),
  find: 'Two blocks joined by a string over a pulley start to move. Find (a) their acceleration {a} and (b) the tension {Tn} in the string.',
  system: PULLEY_SYSTEM,
  discussion: 'The tension is less than the hanging weight m₂g = [[{m2} {g}]] N: if it were not, the hanging mass would not speed up. Alone it would fall at g; tied to the block, its weight speeds up both masses, so a = m₂g / (m₁ + m₂).',
  steps: [
    MARK('frictionless', '“Frictionless”: the table only pushes up; nothing rubs.'),
    ...FORCES(false),
    ...SMOOTH_A,
    { do: 'num', id: 'a', next: 'press Numbers in.', why: 'Numbers last.' },
    { do: 'sub', x: 'a', from: -1, onto: 'P5', gives: 'Tn = m1 m2 g / (m1 + m2)', next: 'for (b), drag a into T = m₁a.', why: 'T from the block’s line, with a written in symbols.' },
    { do: 'num', id: 'Tn', next: 'press Numbers in.', why: 'Numbers last.' },
  ],
};
// the rough table: friction from the block's weight, f = μk m₁g
const FRICTION = [
  { do: 'add', eq: 'P4', next: 'add f = μN₁.', why: 'Kinetic friction: f = μk N₁.' },
  { do: 'add', eq: 'P3', next: 'add N₁ = W₁.', why: 'The block doesn’t move up or down: N₁ balances W₁.' },
  { do: 'add', eq: 'P1', next: 'add W₁ = m₁g.', why: 'The block’s weight.' },
  { do: 'sub', x: 'W1', from: 'P1', onto: 'P3', gives: 'N1 = m1 g', next: 'drag W₁ into N₁ = W₁.', why: 'N₁ with m₁ and g.' },
];
// Friction on a connected block (practice p6): rough table, a
const p6Scene = {
  ...tablePulley(true),
  find: 'A hanging mass pulls a block across a rough table. Find their acceleration {a}.',
  system: PULLEY_SYSTEM,
  discussion: 'Friction on the block is μm₁g = [[{mu} {m1} {g}]] N, against the hanging weight m₂g = [[{m2} {g}]] N: the weight wins, so they speed up. On a frictionless table a would be m₂g / (m₁ + m₂) = [[{m2} {g} / ({m1} + {m2})]] m/s².',
  steps: [
    MARK('kinetic friction', '“Kinetic friction”: the table rubs the sliding block, f = μk N₁.'),
    ...FORCES(true),
    ...HANG,
    { do: 'add', eq: 'P5f', next: 'add ΣF = ma for the block.', why: 'The block, + toward the pulley: T forward, f back.' },
    { do: 'type', under: 'T − f', line: 'Tn = m1 a + f', next: 'solve it for T.', why: 'Add f to both sides.' },
    ...FRICTION,
    { do: 'sub', x: 'N1', from: -1, onto: 'P4', gives: 'f = mu m1 g', next: 'drag N₁ into f = μN₁.', why: 'Friction with m₁ and g.' },
    { do: 'sub', x: 'f', from: -1, onto: '= m₁ a + f', gives: 'Tn = m1 a + mu m1 g', next: 'drag f into the T line.', why: 'Now T has only a as its unknown.' },
    { do: 'sub', x: 'Tn', from: -1, onto: 'g − T', gives: 'm2 g − (m1 a + mu m1 g) = m2 a', next: 'drag T into the hanging line.', why: 'T cancels out: one unknown, a.' },
    { do: 'type', under: 'μk', line: 'a = g (m2 − mu m1) / (m1 + m2)', next: 'solve it for a.', why: 'Collect the a terms: m₂g − μk m₁g = (m₁ + m₂)a.' },
    { do: 'num', id: 'a', next: 'press Numbers in.', why: 'Numbers last.' },
  ],
};
// Constant speed means balance (practice p7): a = 0, so T = W₂ and f = T, which gives μk
const p7Scene = {
  ...tablePulley(true),
  find: 'A hanging mass pulls a box across a table at constant speed. Find the coefficient of kinetic friction {mu}.',
  system: PULLEY_SYSTEM,
  discussion: 'At constant speed nothing accelerates, so friction on the box balances the hanging weight: μ = m₂ / m₁. g cancels: the same box and mass would give the same μ on the Moon.',
  steps: [
    MARK('kinetic friction', '“Kinetic friction”: the table rubs the sliding box, f = μk N₁.'),
    MARK('constant speed', '“Constant speed”: a = 0, so the forces on each body balance.'),
    ...FORCES(true),
    { do: 'add', eq: 'P6', next: 'add ΣF = ma for the hanging mass (Equation sheet).', why: 'Hanging mass, + down: W₂ down, T up.' },
    { do: 'type', under: '− T = m₂ a', line: 'Tn = W2', next: 'drop what is zero, for T.', why: 'a = 0: the string holds up exactly the weight.' },
    { do: 'add', eq: 'P2', next: 'add W₂ = m₂g.', why: 'Its weight.' },
    { do: 'sub', x: 'W2', from: 'P2', onto: 'T = W₂', gives: 'Tn = m2 g', next: 'drag W₂ into T = W₂.', why: 'T with m₂ and g.' },
    { do: 'add', eq: 'P5f', next: 'add ΣF = ma for the box.', why: 'The box, + toward the pulley: T forward, f back.' },
    { do: 'type', under: 'T − f', line: 'f = Tn', next: 'drop what is zero, for f.', why: 'a = 0: friction balances the pull.' },
    { do: 'sub', x: 'Tn', from: 'T = m₂ g', onto: 'f = T', gives: 'f = m2 g', next: 'drag T = m₂g into f = T.', why: 'Friction equals the hanging weight.' },
    ...FRICTION.slice(0, 1),
    { do: 'sub', x: 'f', from: 'f = m₂ g', onto: 'P4', gives: 'm2 g = mu N1', next: 'drag f into f = μN₁.', why: 'Now μk and N₁ are left.' },
    ...FRICTION.slice(1),
    { do: 'sub', x: 'N1', from: -1, onto: '= μk N₁', gives: 'm2 g = mu m1 g', next: 'drag N₁ into m₂g = μN₁.', why: 'N₁ with m₁ and g.' },
    { do: 'type', under: 'm₂ g = μk', line: 'mu = m2 / m1', next: 'solve it for μk.', why: 'g cancels: μk = m₂ / m₁.' },
    { do: 'num', id: 'mu', next: 'press Numbers in.', why: 'Numbers last.' },
  ],
};
// Acceleration, then distance (practice p8): smooth table, a, then Δx in a time from rest
const p8Scene = {
  ...tablePulley(false),
  find: 'Two blocks joined over a pulley are released from rest. Find how far {dx} the hanging mass falls in 1.2 s.',
  system: PULLEY_SYSTEM,
  discussion: 'The blocks speed up at m₂g / (m₁ + m₂) = [[{m2} {g} / ({m1} + {m2})]] m/s². Falling freely, the mass would drop ½gt² = [[0.5 {g} {t}^2]] m in the same time: the block on the table holds it back.',
  steps: [
    MARK('frictionless', '“Frictionless”: the table only pushes up; nothing rubs.'),
    MARK('from rest', '“Released from rest”: v₀ = 0.'),
    ...FORCES(false),
    ...SMOOTH_A,
    { do: 'add', eq: 'X2', next: 'add Δx = v₀t + ½at².', why: 'A time and a distance, with a known: this one.' },
    { do: 'sub', x: 'a', from: -1, onto: 'X2', gives: 'dx = v0 t + ½ (m2 g / (m1 + m2)) t²', next: 'drag a into it.', why: 'Put the acceleration in, in symbols.' },
    { do: 'num', id: 'dx', next: 'press Numbers in.', why: 'Numbers last: v₀ = 0 from rest.' },
  ],
};
// Working back from a measurement (practice p9): a is measured; T from the hanging mass, then μk from the block
const p9Scene = {
  ...tablePulley(true),
  find: 'A hanging mass pulls a block across a table at a measured acceleration. Find (a) the coefficient of kinetic friction {mu} and (b) the tension {Tn} in the string.',
  system: PULLEY_SYSTEM,
  discussion: 'The tension is less than the hanging weight m₂g = [[{m2} {g}]] N, since the hanging mass speeds up. On a frictionless table the blocks would speed up at [[{m2} {g} / ({m1} + {m2})]] m/s², not the measured 1.5 m/s²: the difference is friction.',
  steps: [
    MARK('kinetic friction', '“Kinetic friction”: the table rubs the sliding block, f = μk N₁.'),
    ...FORCES(true),
    ...HANG,
    { do: 'type', under: 'g − T', line: 'Tn = m2 g − m2 a', next: 'solve it for T.', why: 'a is measured, so the hanging mass alone gives T.' },
    { do: 'num', id: 'Tn', next: 'press Numbers in for (b).', why: 'Numbers last.' },
    { do: 'add', eq: 'P5f', next: 'for (a), add ΣF = ma for the block.', why: 'The block, + toward the pulley: T forward, f back.' },
    { do: 'type', under: 'T − f', line: 'f = Tn − m1 a', next: 'solve it for f.', why: 'Friction is what the pull has left over.' },
    { do: 'sub', x: 'Tn', from: 'T = m₂ g', onto: '= T − m₁ a', gives: 'f = m2 g − m2 a − m1 a', next: 'drag T into the f line.', why: 'f in measured symbols.' },
    { do: 'add', eq: 'P4', next: 'add f = μN₁.', why: 'Kinetic friction: f = μk N₁.' },
    { do: 'type', under: '= μk N₁', line: 'mu = f / N1', next: 'solve it for μk.', why: 'Divide by N₁.' },
    { do: 'sub', x: 'f', from: 'm₂ a − m₁ a', onto: 'μk = f', gives: 'mu = (m2 g − m2 a − m1 a) / N1', next: 'drag f into it.', why: 'Put friction in.' },
    ...FRICTION.slice(1),
    { do: 'sub', x: 'N1', from: -1, onto: 'μk =', gives: 'mu = (m2 g − m2 a − m1 a) / (m1 g)', next: 'drag N₁ into it.', why: 'N₁ with m₁ and g.' },
    { do: 'num', id: 'mu', next: 'press Numbers in.', why: 'Numbers last.' },
  ],
};

export const PAPERS = { 'roll/long': rampScene, p0: blockScene, p1: crateScene, p5: p5Scene, p6: p6Scene, p7: p7Scene, p8: p8Scene, p9: p9Scene };

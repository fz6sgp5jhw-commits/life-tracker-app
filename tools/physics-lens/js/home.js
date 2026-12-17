// Physics Lens — the contents (phase H1, a book in P2, one table of contents in L1): chapters (folded) → topics → problem
// cards. Every problem is a card opened the same way, by Watch / Guided / Free, whether it is practice, a lesson stop or an
// exam question. Exam questions come from the student's private file (Course → Add my problems, js/course.js): each one is
// tagged (“Exam 4A · Q7”) inside its topic; a question not built yet shows as a “coming” card, so the whole exam is visible.
// A topic heading opens its page: the reading first (js/readings.js), then the same cards. Design: docs/paper-design.md.
// A problem is named by a ref: 'p3' is PRACTICE[3], 'disc/twin' is that lesson stop. The app opens it (app.open).
// Law tags come from each problem's route (the laws its answer key uses, the same ones Check my route grades); the
// body count and "changes with time" come from its answer key. No physics is computed here.

import { LAWS } from './course.js';
import { READINGS, CREDIT } from './readings.js';
import { buildPaper } from './templates.js';
import { examName } from './rehearsal.js';

// a lesson's three stops, in plain words (never long / twin / transfer)
export const STEP_NAMES = { long: 'Learn it step by step', twin: 'Try one like it', transfer: 'Use it somewhere new' };
const LAW_SHORT = { forces: 'ΣF = ma', energy: 'Energy conservation', momentum: 'Angular momentum L₁ = L₂', pmomentum: 'Momentum conservation',
  work: 'Work and power', impulse: 'Impulse J = Δp', kinematics: 'Kinematics' };
const ROUTE = { forces: 'forces route', kinematics: 'forces route', energy: 'energy route', work: 'energy route', pmomentum: 'momentum route', impulse: 'momentum route', momentum: 'momentum route' };
// practice problems carry no route: their unit decides it
const UNIT_LAWS = { incline: ['forces'], pulley: ['forces'], blocks: ['forces'], rotation: ['kinematics'], torque: ['forces'] };

// chapters in textbook order (the user's choice, L1); a rotation topic's flow (phase L2) names, for each step of its
// page, the problems to use in order of preference ('4A 7' is that exam question, else a ref): watch one done (a 4A one),
// do one guided (4B), then a similar one on your own. Each topic: { id, title, reading (READINGS key, default id),
// lesson (whose recap the reading quotes), book (Schnick chapter), cards: [ref, concept title, overview, concepts] }
const C = (ref, title, overview, concepts) => [ref, title, overview, concepts];
// phase F2: the final exam. Its exams are FA and FB (shown as Final A and Final B, examName in js/rehearsal.js); the Final review holds its four
// comprehensive topics (Q9–12) with the practice problems the instructor named; `also` lists questions that live in
// another topic and show here too. Fluids and Heat and gases (Q1–8) come last, in textbook order.
export const SECTIONS = [
  { id: 'review', title: 'Final review: the comprehensive four', about: 'Questions 9–12 of the final, half its points: projectiles, Newton’s 2nd law, energy and statics, each with the problems your instructor named.', topics: [
    { id: 'rv_proj', flow: { watch: ['FA 9'], guided: ['FB 9'], free: ['1A 12', '1B 12'] }, reading: 'proj', book: 'ch 10, 13', cards: [] },
    { id: 'rv_newton', flow: { watch: ['FA 10'], guided: ['FB 10'], free: ['2B 10', '2A 12'] }, title: 'Newton’s 2nd law', reading: 'pulley', cards: [] },
    { id: 'rv_energy', flow: { watch: ['FA 11'], guided: ['FB 11'], free: ['3B 7', '3B 6'] }, title: 'Conservation of energy', reading: 'launch', also: ['3A 10', '3A 12'], cards: [] },
    { id: 'rv_statics', flow: { watch: ['FA 12'], guided: ['FB 12'], free: ['4B 11', '4A 6'] }, title: 'Static equilibrium', reading: 'statics', book: 'ch 23', also: ['4A 6', '4B 11'], cards: [] },
  ] },
  { id: 'forces', title: 'Forces and Newton’s laws', about: 'Draw every force on a body, add them along each direction, and ΣF = ma gives the motion.', topics: [
    { id: 'incline', cards: [
      C('p3', 'Forces that balance', 'A box rests on a ramp: with no acceleration, the forces across the slope cancel.', ['equilibrium', 'normal force']),
      C('p0', 'Gravity along a slope', 'A block slides down a smooth ramp: only part of its weight pulls it along.', ['weight components', 'constant acceleration']),
      C('p2', 'Slowing down going up', 'A puck shoved up a ramp: the slope’s pull now points against the motion.', ['weight components', 'deceleration']),
      C('p1', 'Kinetic friction', 'A crate slides down a rough ramp: friction takes away part of the pull.', ['kinetic friction', 'normal force']),
      C('p4', 'Force, then motion', 'A sled down a rough hill: find the acceleration, then use it to time the slide.', ['kinetic friction', 'kinematics'])] },
    { id: 'pulley', cards: [
      C('p5', 'Two bodies, one string', 'A block on a table pulled by a hanging mass: the string ties their accelerations together.', ['tension', 'connected bodies']),
      C('p6', 'Friction on a connected block', 'The same table and pulley, but the table is rough.', ['tension', 'kinetic friction']),
      C('p7', 'Constant speed means balance', 'A box slides at steady speed: no acceleration, so the forces balance and give μ.', ['equilibrium', 'kinetic friction']),
      C('p8', 'Acceleration, then distance', 'Find how fast the pair speeds up, then how far the mass falls in a given time.', ['tension', 'kinematics']),
      C('p9', 'Working back from a measurement', 'A measured acceleration tells you the friction and the tension.', ['tension', 'kinetic friction'])] },
    { id: 'ftime', lesson: 'ftime', cards: [
      C('ftime/long', 'Integrating a(t)', 'A push that grows with time: integrate the acceleration to get the speed.', ['a = dv/dt', 'varying force']),
      C('ftime/twin', 'Net force over an interval', 'A force that changes sign: integrate it to find the kinetic energy gained.', ['a = dv/dt', 'varying force']),
      C('ftime/transfer', 'From force to distance', 'Integrate twice: force to speed to distance travelled.', ['v = dx/dt', 'varying force'])] },
  ] },
  { id: 'energy', title: 'Energy and work', about: 'Instead of following forces moment by moment, compare energy before and after.', topics: [
    { id: 'work', lesson: 'work', cards: [
      C('work/long', 'Work at an angle', 'A rope pulls a sled at an angle: only the part along the motion does work.', ['W = Fd cos φ', 'power']),
      C('work/twin', 'Work by a sideways push', 'A horizontal push on a crate going up a ramp.', ['W = Fd cos φ']),
      C('work/transfer', 'Power to force', 'A winch’s power and speed tell you its pull.', ['power', 'constant speed'])] },
    { id: 'spring', lesson: 'spring', cards: [
      C('spring/long', 'A spring holding a mass', 'Lowered slowly, the mass hangs where the spring’s pull equals its weight.', ['Hooke’s law', 'spring energy']),
      C('spring/twin', 'A mass dropped on a spring', 'Let go, it falls twice as far: energy, not balance, decides where it stops.', ['spring energy', 'energy conservation']),
      C('spring/transfer', 'A spring scale', 'A bag stretches a scale’s spring: find k, then the stored energy.', ['Hooke’s law', 'spring energy'])] },
    { id: 'launch', lesson: 'launch', cards: [
      C('launch/long', 'A spring launch up a rough ramp', 'Spring energy becomes height and motion, minus the work friction takes.', ['spring energy', 'work by friction']),
      C('launch/twin', 'A puck launcher', 'The same launch on a tilted board.', ['spring energy', 'work by friction']),
      C('launch/transfer', 'A collision, then a swing', 'Clay sticks to a hanging block: momentum in the hit, energy in the swing.', ['perfectly inelastic', 'energy conservation'])] },
  ] },
  { id: 'momentum', title: 'Momentum and collisions', about: 'In a hit or a split, the total momentum of the bodies stays the same.', topics: [
    { id: 'impulse', lesson: 'impulse', cards: [
      C('impulse/long', 'A bounce off a wall', 'A ball reverses: the wall’s impulse is its change in momentum.', ['J = Δp', 'average force']),
      C('impulse/twin', 'A force–time graph', 'The area under a force–time graph is the impulse.', ['J = area under F–t', 'J = Δp']),
      C('impulse/transfer', 'A crash', 'A car hits a truck: equal and opposite impulses on each.', ['J = Δp', 'Newton’s third law'])] },
    { id: 'glance', lesson: 'glance', cards: [
      C('glance/long', 'Pucks glancing apart', 'Momentum adds up separately along x and along y.', ['momentum components', 'glancing collision']),
      C('glance/twin', 'Pool balls', 'A cue ball strikes an object ball off centre.', ['momentum components', 'glancing collision']),
      C('glance/transfer', 'A growing push', 'A force that rises over a distance: the area under F–x is the work.', ['W = area under F–x', 'work–energy'])] },
    { id: 'elastic', lesson: 'elastic', cards: [
      C('elastic/long', 'Two carts bounce', 'An elastic hit keeps both momentum and kinetic energy.', ['elastic collision', 'momentum conservation']),
      C('elastic/twin', 'Light hits heavy', 'A light ball bounces back off a heavy one.', ['elastic collision', 'momentum conservation']),
      C('elastic/transfer', 'A launch, a slide, then a hit', 'A spring, a rough floor, then an elastic bump: three stages, one after another.', ['spring energy', 'elastic collision'])] },
    { id: 'explode', lesson: 'explode', cards: [
      C('explode/long', 'A boulder splits in three', 'Starting at rest, the pieces’ momenta add to zero.', ['momentum components', 'explosion']),
      C('explode/twin', 'A shell bursts', 'Two pieces known: the third balances them.', ['momentum components', 'explosion']),
      C('explode/transfer', 'A plate breaks', 'The same balance, with angles in every direction.', ['momentum components', 'explosion'])] },
  ] },
  // Rotation is the whole of Exams 4A and 4B: the eight topics of the exam map (private/exam-map.md), in teaching order
  { id: 'rotation', title: 'Rotation', about: 'Spin, moment of inertia, torque, balance, Στ = Iα, pulleys, rolling and angular momentum: everything on Exams 4A and 4B.', topics: [
    { id: 'R1', flow: { watch: ['4A 11', 'p10'], guided: ['4B 5', 'p11'], free: ['4A 10', 'p12'] }, title: 'Spin variables: θ, ω and α', reading: 'rotation', book: 'ch 19', cards: [
      C('p11', 'Speeding up a spin', 'A wheel spins faster at a steady rate: how far does it turn?', ['angular kinematics', 'constant α']),
      C('p10', 'Spinning down', 'A fan switched off coasts to a stop: how much time does it take?', ['angular kinematics', 'unit conversion']),
      C('p12', 'From spin to speed', 'A point on a spinning disk: its speed is v = rω.', ['v = rω', 'angular kinematics'])] },
    { id: 'R2', flow: { watch: ['4A 12a'], guided: ['4B 9'], free: ['4A 2'] }, reading: 'inertia', book: 'ch 22', cards: [] },
    { id: 'R3', flow: { watch: ['4A 1'], guided: ['4B 6'], free: [] }, reading: 'torque', book: 'ch 20–21', cards: [] },
    { id: 'R4', flow: { watch: ['4A 6'], guided: ['4B 11'], free: ['4B 1'] }, reading: 'statics', book: 'ch 23', cards: [] },
    { id: 'R5', flow: { watch: ['4A 9'], guided: ['4B 12'], free: [] }, reading: 'spinup', book: 'ch 20', cards: [] },
    { id: 'R6', flow: { watch: ['4A 12b,c', 'disc/long'], guided: ['4B 2', 'disc/transfer'], free: ['disc/transfer'] }, title: 'A pulley with mass', reading: 'disc', lesson: 'disc', book: 'ch 20 and 16', cards: [
      C('disc/long', 'Torque and a falling block', 'A block hangs from a string wound on a disc: the string’s pull turns the disc.', ['Στ = Iα', 'a = Rα']),
      C('disc/transfer', 'Finding the tension', 'A well rope: the tension is less than the bucket’s weight while it speeds up.', ['Στ = Iα', 'tension'])] },
    { id: 'R7', flow: { watch: ['4A 7', 'roll/long'], guided: ['4B 7', 'roll/twin'], free: ['4B 10', 'disc/twin', 'roll/transfer'] }, title: 'Rotational energy and rolling', reading: 'roll', lesson: 'roll', book: 'ch 3, 24–25', cards: [
      C('roll/long', 'A ball rolls down a ramp', 'Rolling is slower than sliding: some energy goes into the spin.', ['rolling without slipping', 'K = ½mv² + ½Iω²']),
      C('roll/twin', 'A ball rolls up a ramp', 'Both kinds of kinetic energy turn into height.', ['rolling without slipping', 'energy conservation']),
      C('roll/transfer', 'A disc swinging on its rim', 'A pivot off centre: the parallel-axis theorem gives I.', ['parallel-axis theorem', 'energy conservation']),
      C('disc/twin', 'The same idea by energy', 'A bucket on a windlass: the bucket’s lost height spins the drum.', ['moment of inertia', 'rolling constraint'])] },
    { id: 'R8', flow: { watch: ['4A 8'], guided: ['4B 8'], free: ['4B 3'] }, reading: 'angmom', book: 'ch 5', cards: [] },
  ] },
  { id: 'fluids', title: 'Fluids', about: 'Pressure, buoyancy and flow: part of questions 1–8 of the final.', topics: [
    { id: 'F1', flow: { watch: ['FA 2'], guided: ['FB 1'], free: [] }, reading: 'pressure', book: 'ch 33–34', cards: [] },
    { id: 'F2', flow: { watch: ['FA 4'], guided: ['FB 4'], free: ['FA 1'] }, reading: 'buoyancy', book: 'ch 33', cards: [] },
    { id: 'F3', flow: { watch: ['FA 5'], guided: ['FB 8'], free: [] }, reading: 'flow', book: 'ch 34', cards: [] },
  ] },
  { id: 'heat', title: 'Heat and gases', about: 'Heat, phase changes, the ideal gas and the first law: the rest of questions 1–8 of the final.', topics: [
    { id: 'H1', flow: { watch: ['FA 3'], guided: [], free: [] }, reading: 'heatflow', book: 'ch 35', cards: [] },
    { id: 'H2', flow: { watch: ['FA 8'], guided: ['FB 5'], free: ['FB 2'] }, reading: 'phase', book: 'ch 36', cards: [] },
    { id: 'G1', flow: { watch: ['FA 6'], guided: ['FB 6'], free: [] }, reading: 'gaslaw', book: 'not in the book', cards: [] },
    { id: 'G2', flow: { watch: ['FA 7'], guided: ['FB 7'], free: ['FB 3'] }, reading: 'firstlaw', book: 'ch 37', cards: [] },
  ] },
];

// every built-in card, flattened: { ref, title, overview, concepts, step?, topic, section }
export function cards(){
  return SECTIONS.flatMap(s => s.topics.flatMap(t => t.cards.map(([ref, title, overview, concepts]) => {
    const step = ref.split('/')[1];
    return { ref, title, overview, concepts, ...(step ? { step } : {}), topic: t.id, section: s.id };
  })));
}

// the problem a ref names, with its laws: { problem, ch, laws, lesson?, stop? }
export function resolve(ref, { practice, lessons, exams }){
  const m = /^p(\d+)$/.exec(ref);
  if (ref.startsWith('x/')){
    const e = (typeof exams === 'function' ? exams() : exams || []).find(x => x.ref === ref);
    if (!e) return null;
    if (e.mc) return { mc: e.mc, exam: e, problem: { title: e.title, text: e.mc.ask, key: { givens: {} } }, laws: [] };
    return { problem: e.problem, ch: e.ch, laws: UNIT_LAWS[e.ch] || [], exam: e, ...(e.paper ? { paper: buildPaper(e.paper) } : {}) };
  }
  if (m){ const p = practice[+m[1]]; return p && { problem: p, ch: p.ch, laws: UNIT_LAWS[p.ch] || ['forces'] }; }
  const [lid, kind] = ref.split('/'), lesson = lessons.find(l => l.id === lid), stop = lesson && lesson.stops.find(s => s.kind === kind);
  return stop && { problem: stop.problem, ch: lesson.chapter, laws: stop.route.laws, lesson, stop, ...(stop.paper ? { paper: buildPaper(stop.paper) } : {}) };
}

// tags: the law(s), the concepts, the route, one or two bodies, constant or changing
export function tagsOf(card, r, vars){
  const key = r.problem.key, masses = Object.keys(key.givens).filter(id => vars[id]?.unit === 'kg');
  return {
    laws: r.laws.map(k => LAW_SHORT[k]),
    concepts: card.concepts,
    traits: [...new Set(r.laws.map(k => ROUTE[k]))].concat(masses.length > 1 ? 'two or more bodies' : 'one body', key.fns || key.cond?.varA ? 'changes with time' : []),
  };
}

const qNum = (q) => parseInt(q, 10) || 0;
// a flow key ('4A 6', 'FA 9') as the tag its card carries ('Exam 4A · Q6', 'Final A · Q9')
const keyTag = (k) => { const [x, q] = k.split(' '); return `${examName(x)} · Q${q}`; };
// the topics with their cards: built-in cards first (practice, the textbook-style problems), then the exam questions in
// exam and question order. An exam entry { exam, q, topic, title, overview, ref? } with a ref tags that card and moves it
// to its topic; one without a ref is a “coming” card. Entries naming no topic here are left out.
export function layout(exams = []){
  const all = cards(), byRef = new Map(all.map(c => [c.ref, c])), topicIds = new Set(all.map(c => c.topic).concat(SECTIONS.flatMap(s => s.topics.map(t => t.id))));
  const tagged = [];
  for (const e of [...exams].sort((a, b) => a.exam.localeCompare(b.exam) || qNum(a.q) - qNum(b.q) || a.q.localeCompare(b.q))){
    if (!topicIds.has(e.topic)) continue;
    const tag = `${examName(e.exam)} · Q${e.q}`;
    // a question that brings its own problem or concept check (phase L3) is a card of its own
    if (e.ref?.startsWith('x/')){ tagged.push({ ref: e.ref, exam: tag, examId: e.exam, q: e.q, topic: e.topic, title: e.title, overview: e.overview, concepts: [], ...(e.mc ? { mc: true } : {}) }); continue; }
    const c = e.ref && byRef.get(e.ref);
    if (e.ref && !c) continue;
    if (c){ Object.assign(c, { exam: tag, examId: e.exam, q: e.q, topic: e.topic, title: e.title || c.title, overview: e.overview || c.overview }); byRef.delete(e.ref); tagged.push(c); }
    else tagged.push({ exam: tag, coming: true, topic: e.topic, title: e.title, overview: e.overview });
  }
  const plain = all.filter(c => !c.exam);
  // a topic's `also`: exam questions filed under another topic that show here too (the same card, opened the same way)
  const alsoIn = (t) => (t.also || []).map(k => tagged.find(c => c.exam === keyTag(k) && c.topic !== t.id)).filter(Boolean);
  return SECTIONS.map(s => ({ ...s, topics: s.topics.map(t => {
    const R = READINGS[t.reading || t.id];
    return { ...t, title: t.title || R.title, cards: [...plain.filter(c => c.topic === t.id), ...tagged.filter(c => c.topic === t.id), ...alsoIn(t)] };
  }) }));
}

const GAPS = '@gaps';   // the My gaps page's place in `at` (a topic id is a word, never this)
const REPORT = '@report';   // the last exam rehearsal's report (phase L5, js/rehearsal.js)
// app: { gaps() → the My gaps page, open(ref, level), own(), practice, lessons, vars, exams() → the private exam list, local(ref) → a stop from the file }
export function createHome({ el, app, progress = () => ({}) }){
  const mk = (tag, props = {}, kids = []) => { const e = document.createElement(tag); Object.assign(e, props); for (const k of kids) e.append(k); return e; };
  let sections = [], at = null;   // the open topic's id, or null for the contents
  const opened = new Set(['rotation', 'fluids']);   // folded chapters: which are open (Rotation, Exam 4's, and Fluids, the final's, start open)
  const tagRow = (t) => mk('div', { className: 'htags' }, [
    ...t.laws.map(x => mk('span', { className: 'htag law', textContent: x, title: LAWS[Object.keys(LAW_SHORT).find(k => LAW_SHORT[k] === x)] || '' })),
    ...t.concepts.map(x => mk('span', { className: 'htag', textContent: x })),
    ...t.traits.map(x => mk('span', { className: 'htag trait', textContent: x }))]);
  // one card, the same on the contents and on the topic page; a coming exam question has no ref and its buttons are off
  function card(c){
    const b = mk('article', { className: 'hcard' + (c.coming ? ' coming' : '') });
    const label = c.exam || (app.local?.(c.ref) ? 'Yours' : 'Practice');
    const tag = mk('span', { className: 'xtag' + (c.exam ? ' exam' : ''), textContent: label });
    const go = (level, text, title) => {
      const x = mk('button', { textContent: text, title, className: level === 'walk' ? 'go' : '', disabled: !!c.coming });
      x.dataset.go = level; if (!c.coming) x.onclick = () => app.open(c.ref, level);
      return x;
    };
    const buttons = c.mc ? mk('div', { className: 'hgo' }, [go('own', 'Answer it', 'A concept check: pick an answer; each option says why it is right or wrong')]) : mk('div', { className: 'hgo' }, [go('demo', 'Watch', 'The app solves this problem and says why at each step'), go('walk', 'Guided', 'You solve it, with the app walking you through'), go('own', 'Free', 'You solve it on your own; hints are there if you ask')]);
    if (c.coming){
      b.dataset.exam = c.exam;
      b.append(tag, mk('h3', { textContent: c.title }), mk('p', { className: 'hover', textContent: c.overview }),
        mk('p', { className: 'hsoon', textContent: 'Coming: this question isn’t built yet.' }), buttons);
      return b;
    }
    const r = resolve(c.ref, app), done = progress()[c.ref];
    b.dataset.ref = c.ref; if (c.exam) b.dataset.exam = c.exam;
    b.append(tag, ...(c.step && !c.exam ? [mk('div', { className: 'hstep', textContent: STEP_NAMES[c.step] })] : []),
      ...(done && done.done ? [mk('div', { className: 'hdone', textContent: `✓ Done ${'★'.repeat(done.stars)}${'☆'.repeat(3 - done.stars)}` })] : []),
      mk('h3', { textContent: c.title }), mk('p', { className: 'hover', textContent: c.overview }),
      mk('details', { className: 'htext' }, [mk('summary', { textContent: 'The problem' }), mk('p', { textContent: r.problem.text })]),
      ...(c.mc ? [] : [tagRow(tagsOf(c, r, app.vars))]), buttons);
    return b;
  }
  // each exam's built questions in question order: [{ exam, qs: [{ ref, q, topic, title }] }]
  function runs(){
    const by = new Map(), seen = new Set();   // a card listed in two topics (`also`) runs once
    for (const c of sections.flatMap(s => s.topics.flatMap(t => t.cards))){
      if (c.coming || !c.examId || seen.has(c)) continue;
      seen.add(c);
      if (!by.has(c.examId)) by.set(c.examId, []);
      by.get(c.examId).push({ ref: c.ref, q: c.q, topic: c.topic, title: c.title });
    }
    return [...by].sort(([a], [b]) => a.localeCompare(b)).map(([exam, qs]) => ({ exam, qs: qs.sort((a, b) => qNum(a.q) - qNum(b.q) || a.q.localeCompare(b.q)) }));
  }
  const find = id => { for (const [i, s] of sections.entries()) { const t = s.topics.find(x => x.id === id); if (t) return { s, i, t }; } return null; };
  const counts = (t) => {
    const ready = t.cards.filter(c => !c.coming), done = ready.filter(c => progress()[c.ref]?.done).length;
    if (!t.cards.length) return 'problems coming';
    return `${t.cards.length} problem${t.cards.length > 1 ? 's' : ''}${ready.length < t.cards.length ? ` · ${ready.length} ready` : ''}${done ? ` · ${done} done` : ''}`;
  };
  // the contents: each chapter folded (click to open), its topics as headings with dotted leaders, each topic's cards under it
  function contents(){
    const own = mk('article', { className: 'hcard hown', id: 'homeOwn' }, [mk('h3', { textContent: 'Your own problem' }),
      mk('p', { className: 'hover', textContent: 'A blank sheet: type or paste a problem from your homework and set it up yourself.' })]);
    const ob = mk('button', { className: 'go', textContent: 'Open a blank sheet', id: 'homeOwnBtn' }); ob.onclick = () => app.own(); own.append(mk('div', { className: 'hgo' }, [ob]));
    const topic = (t, n) => {
      const b = mk('button', { className: 'htopic', title: 'Read this topic, then its problems' }, [mk('span', { className: 'hnum', textContent: n }), mk('span', { className: 'httl', textContent: t.title }),
        ...(t.book ? [mk('span', { className: 'hbook', textContent: `Schnick ${t.book}` })] : []), mk('span', { className: 'hdots' }), mk('span', { className: 'hcount', textContent: counts(t) })]);
      b.dataset.topic = t.id; b.onclick = () => show(t.id);
      return mk('li', { className: 'htopicrow' }, [b, ...(t.cards.length ? [mk('div', { className: 'hcards' }, t.cards.map(card))] : [])]);
    };
    const chapter = (s, i) => {
      const d = mk('details', { className: 'hsec hchap', id: 'home-' + s.id, open: opened.has(s.id) });
      d.dataset.chapter = s.id;
      d.ontoggle = () => { if (d.open) opened.add(s.id); else opened.delete(s.id); };
      d.append(mk('summary', {}, [mk('h2', { textContent: `${i + 1}. ${s.title}` }), mk('p', { className: 'habout', textContent: s.about })]),
        mk('ol', { className: 'htoc' }, s.topics.map((t, k) => topic(t, `${i + 1}.${k + 1}`))));
      return d;
    };
    // an exam run: its questions back to back, each with Previous, Next and its topic's concepts on a bar
    const rs = runs(), run = (r) => {
      const go = (level, text) => { const x = mk('button', { textContent: text, className: level === 'walk' ? 'go' : '' }); x.dataset.go = level; x.onclick = () => app.run?.(r.exam, r.qs, level); return x; };
      // phase L5: a rehearsal is Free with an optional timer, and ends in a report of what you missed
      const timer = mk('select', { title: 'A timer for the rehearsal (optional)' }, [['', 'No timer'], ['30', '30 min'], ['50', '50 min'], ['75', '75 min'], ['120', '2 hours']].map(([value, textContent]) => mk('option', { value, textContent })));
      timer.dataset.timer = ''; timer.setAttribute('aria-label', `Timer for ${examName(r.exam)}`);
      const reh = mk('button', { textContent: 'Rehearse', title: 'The whole exam in Free, as on the day; at the end a report of what you missed and a similar exam' });
      reh.dataset.go = 'exam'; reh.onclick = () => app.run?.(r.exam, r.qs, 'exam', { minutes: +timer.value || 0 });
      const li = mk('li', { className: 'hrun' }, [mk('span', { className: 'httl', textContent: examName(r.exam) }), mk('span', { className: 'hcount', textContent: `${r.qs.length} question${r.qs.length > 1 ? 's' : ''}` }),
        mk('div', { className: 'hgo' }, [go('walk', 'Guided run'), go('demo', 'Watch'), go('own', 'Free'), mk('span', { className: 'hreh' }, [reh, timer])])]);
      li.dataset.run = r.exam; return li;
    };
    const runBox = rs.length ? [mk('section', { className: 'hsec hruns', id: 'homeRuns' }, [mk('h2', { textContent: 'Do an exam' }),
      mk('p', { className: 'habout', textContent: 'Every built question of one exam, one after another. A bar on each question has Previous, Next and the concepts it uses. Rehearse: no hints, an optional timer, then a report of what you missed.' }),
      mk('ul', {}, rs.map(run))])] : [];
    // phase L4: My gaps, the skills missed most (js/gaps.js), opened from the head of the contents
    const gb = mk('button', { id: 'homeGaps', textContent: 'My gaps', title: 'The concepts and mechanics you miss most, with a reading and a fresh problem for each' });
    gb.onclick = () => show(GAPS);
    return [mk('div', { className: 'hhead' }, [mk('h2', { textContent: 'Contents' }),
      mk('p', { textContent: 'Every problem is here, practice and exam questions alike, each in its topic. Open a chapter; a topic’s title opens its reading.' }),
      ...(app.gaps ? [mk('div', { className: 'hgo' }, [gb])] : [])]),
      ...runBox, ...sections.map(chapter),
      mk('section', { className: 'hsec' }, [mk('div', { className: 'hcards' }, [own])])];
  }
  // a topic page: the reading, then the problems. A taught reading (phase L2: idea, why, how, traps, credit) is set out in
  // sections; the others keep the P2 layout (paragraphs, key formulas, the usual mistake, the lesson's recap)
  function reading(t, R, lesson){
    const fig = mk('figure', { className: 'hfig' }); fig.innerHTML = R.picture;   // static, from readings.js
    fig.append(mk('figcaption', { textContent: R.caption }));
    const formulas = mk('div', { className: 'hform' }, [mk('h3', { textContent: 'Key formulas' }),
      mk('dl', {}, R.formulas.flatMap(([f, what]) => [mk('dt', { textContent: f }), mk('dd', { textContent: what })]))]);
    const short = lesson ? [mk('p', { className: 'hshort' }, [mk('b', { textContent: 'In short. ' }), lesson.recap])] : [];
    const head = mk('h2', { textContent: t.title });
    if (!R.idea) return [head, fig, ...R.paras.map(p => mk('p', { textContent: p })), formulas, mk('p', { className: 'hmistake' }, [mk('b', { textContent: 'The usual mistake. ' }), R.mistake]), ...short];
    const part = (title, kids) => [mk('h3', { className: 'hpart', textContent: title }), ...kids];
    return [head, ...part('The idea', [fig, ...R.idea.map(p => mk('p', { textContent: p }))]),
      ...part('Why it works', R.why.map(p => mk('p', { textContent: p }))),
      ...part('How to use it', [mk('ol', { className: 'hhow' }, R.how.map(x => mk('li', { textContent: x })))]),
      formulas,
      mk('div', { className: 'hmistake htraps' }, [mk('h3', { textContent: 'The usual traps' }), mk('ul', {}, R.traps.map(x => mk('li', { textContent: x })))]),
      ...short, mk('p', { className: 'hcredit', textContent: R.own ? `Written for this app: ${R.book}.` : `${CREDIT}: ${R.book}.` })];
  }
  // a topic's flow: one problem for each step, the first listed that is on the contents (an exam question not built yet
  // holds its step as a coming card; without the exam file the practice problems listed after it stand in); each card once
  const STEPS = [['watch', 'demo', 'Watch it done', 'Press Watch: the app solves it line by line and says why.'],
    ['guided', 'walk', 'Your turn, with help', 'Press Guided: you solve it, and the app says the next step.'],
    ['free', 'own', 'On your own', 'Press Free: a similar one, hints only if you ask.']];
  function flowOf(t){
    const used = new Set(), byKey = (k) => t.cards.find(c => (c.exam ? c.exam === keyTag(k) : false) || c.ref === k);
    return STEPS.map(([slot, level, title, say]) => {
      const cands = (t.flow[slot] || []).map(byKey).filter(c => c && !used.has(c));
      const c = cands[0] || null;   // the user's choice (L2): an exam question not built yet keeps its step, shown as coming
      if (c) used.add(c);
      return { level, title, say, c };
    });
  }
  function topicPage(id){
    const { s, i, t } = find(id), R = READINGS[t.reading || t.id], lesson = t.lesson && app.lessons.find(l => l.id === t.lesson);
    const back = mk('button', { className: 'hback', textContent: 'Contents' }); back.onclick = () => show(null);
    const tail = [];
    if (lesson){   // find the mistake: a worked solution of this lesson with one slip planted (js/sheet.js)
      const f = mk('button', { id: 'homeFind', textContent: 'Find the mistake', title: 'A worked solution with one faulty line: find it, name it, fix it' });
      f.dataset.find = lesson.id; f.onclick = () => app.findMistake?.(lesson.id);
      tail.push(mk('div', { className: 'hgo' }, [f]));
    }
    let problems;
    if (t.flow){
      const steps = flowOf(t), rest = t.cards.filter(c => !steps.some(x => x.c === c));
      problems = [mk('h2', { textContent: 'Practice it' }), mk('ol', { className: 'hflow' }, steps.map(({ level, title, say, c }, k) => {
        const li = mk('li', { className: 'hflowstep' }, [mk('h3', { textContent: `${k + 1}. ${title}` }), mk('p', { className: 'hsoon', textContent: c ? say : 'Coming: no problem for this step yet.' })]);
        li.dataset.step = level;
        if (c){ const el2 = card(c); el2.querySelectorAll('[data-go]').forEach(b => b.classList.toggle('go', b.dataset.go === level)); li.append(el2); }
        return li;
      })), ...(rest.length ? [mk('h2', { textContent: 'More problems' }), mk('div', { className: 'hcards' }, rest.map(card))] : [])];
    } else problems = [mk('h2', { textContent: 'Problems' }),
      t.cards.length ? mk('div', { className: 'hcards' }, t.cards.map(card)) : mk('p', { className: 'hsoon', textContent: 'This topic’s problems are coming.' })];
    return [mk('nav', { className: 'hcrumbs' }, [back, mk('span', { textContent: ` › ${i + 1}. ${s.title}` })]),
      mk('article', { className: 'hread', id: 'homeReading' }, reading(t, R, lesson)),
      mk('section', { className: 'hsec' }, [...problems, ...tail])];
  }
  // the My gaps page (phase L4): its rows come from js/gaps.js through app.gaps(); Contents goes back
  function gapsPage(){
    const back = mk('button', { className: 'hback', textContent: 'Contents' }); back.onclick = () => show(null);
    return [mk('nav', { className: 'hcrumbs' }, [back, mk('span', { textContent: ' › My gaps' })]), app.gaps()];
  }
  function reportPage(){
    const back = mk('button', { className: 'hback', textContent: 'Contents' }); back.onclick = () => show(null);
    return [mk('nav', { className: 'hcrumbs' }, [back, mk('span', { textContent: ' › Rehearsal report' })]), app.report()];
  }
  const ok = id => id === GAPS ? !!app.gaps : id === REPORT ? !!app.report?.() : !!(id && find(id));
  function render(){
    sections = layout(app.exams?.() || []);
    if (at && !ok(at)) at = null;
    el.closest('#home')?.classList.toggle('on-topic', !!at);
    el.replaceChildren(...(at === GAPS ? gapsPage() : at === REPORT ? reportPage() : at ? topicPage(at) : contents()));
  }
  function show(id){ at = ok(id) ? id : null; render(); window.scrollTo(0, 0); }
  // the topic holding a problem, and its chapter (tests and links open a card through the contents)
  const topicOf = ref => sections.flatMap(s => s.topics).find(t => t.cards.some(c => c.ref === ref))?.id;
  const chapterOf = id => sections.find(s => s.topics.some(t => t.id === id))?.id;
  function openChapter(id){ opened.add(id); el.querySelector(`[data-chapter="${id}"]`)?.setAttribute('open', ''); }
  render();
  return { render, openTopic: show, openGaps: () => show(GAPS), openReport: () => show(REPORT), runs, titleOf: id => find(id)?.t.title, topicOf, chapterOf, openChapter, get cards(){ return sections.flatMap(s => s.topics.flatMap(t => t.cards)); }, get topic(){ return at; } };
}

// Physics Lens — the gap finder (phase L4). Every step of a paper and every option of a concept check carries skill labels:
// `concept: …` (an idea of physics) and `mechanics: …` (a move on paper: drawing, reading, algebra, numbers). A step may
// bring its own (`skill`, as in the exam map: 'c: lever arm from the axis', 'm: rpm → rad/s'); otherwise its labels come
// from what the step does (the words it marks, the force it draws, the law it adds, the line it types).
// Misses are counted per skill on this device in localStorage `pl-gaps` (validated on read, cleared from the page):
// a wrong force, a missed word, a typing slip, a hint, a wrong option. The My gaps page lists the weakest skills first,
// each with its topic's reading and a fresh problem from that topic. No physics is computed here.
import { EQS, CHAPTERS } from './data.js';
import { HIDDEN_WORDS } from './papers.js';

export const GAP_KEY = 'pl-gaps';
export const KINDS = { force: ['wrong force', 'wrong forces'], word: ['missed word', 'missed words'], slip: ['typing slip', 'typing slips'],
  hint: ['hint', 'hints'], option: ['wrong option', 'wrong options'] };

// ---------- labels ----------
const LABEL = /^(c|m|concept|mechanics):\s*([^<>]{2,80})$/;
// a label or a list of them ('c: …' / 'concept: …', 'm: …' / 'mechanics: …') → normalised, or null when none is good
export function cleanSkill(x){
  const out = [];
  for (const s of (Array.isArray(x) ? x : [x]).slice(0, 4)){
    const m = typeof s === 'string' && LABEL.exec(s.trim());
    if (m) out.push(`${m[1][0] === 'c' ? 'concept' : 'mechanics'}: ${m[2].trim()}`);
  }
  return out.length ? [...new Set(out)] : null;
}
export const kindOf = label => label.startsWith('concept: ') ? 'concept' : 'mechanics';
export const nameOf = label => label.replace(/^(concept|mechanics): /, '');

// the fact each kind of hidden words teaches (papers.js HIDDEN_WORDS keys)
const MARK_CONCEPT = { 'from rest': 'starting from rest', 'to rest': 'coming to rest', 'without slipping': 'rolling without slipping',
  'solid sphere': 'moment of inertia of a shape', hollow: 'moment of inertia of a shape', solid: 'moment of inertia of a shape', hoop: 'moment of inertia of a shape',
  frictionless: 'friction, or none', friction: 'friction, or none', down: 'choosing the + direction', 'constant speed': 'constant speed means balanced forces' };
const MECH = { mark: 'reading hidden facts in the words', add: 'picking the law that fits', type: 'algebra: solving a line for one unknown',
  sub: 'algebra: putting one line into another', num: 'numbers in: units and arithmetic' };
// a typing slip says what went wrong (paperwork.js checkLine): its mechanics label
const SLIP_MECH = [[/sign/i, 'signs: a term crossing the “=”'], [/constant factor/i, 'a constant factor carried wrong'], [/isn’t in the line above|none of the symbols/i, 'one line from the one before']];

// the section of the chapters that holds an equation: its concept (the scene's chapter first)
function eqConcept(id, scene, ch){
  if (scene?.law && id === scene.law.id) return scene.spin ? 'Στ = Iα from the diagram' : 'Στ = 0 about the pivot';
  const chs = [CHAPTERS[ch], ...Object.values(CHAPTERS)].filter(Boolean);
  for (const c of chs) for (const s of c.sections) if (s.eqs.includes(id)) return s.title;
  return EQS[id]?.label || 'the law for this problem';
}
// a step's labels: [concept, mechanics] (its own `skill` first, the missing kind derived). ctx: { scene, ch, topic }
export function labelsOf(st, { scene, ch, topic } = {}){
  const own = cleanSkill(st.skill) || [], have = k => own.some(l => kindOf(l) === k);
  let concept, mech;
  if (st.do === 'mark'){
    const h = HIDDEN_WORDS.find(x => x.re.test(st.words || ''));
    concept = (h && MARK_CONCEPT[h.key]) || topic; mech = MECH.mark;
  } else if (st.do === 'force'){
    const turns = scene && (scene.pivot || scene.spin);
    concept = turns ? 'torque: where a force acts sets its lever arm' : 'free-body diagram: every force on the body';
    mech = turns ? 'drawing a force where it acts' : 'drawing forces in their directions';
  } else if (st.do === 'add'){ concept = eqConcept(st.eq, scene, ch); mech = MECH.add; }
  else {
    // algebra and numbers serve the law they work on: the last law added before this step
    const steps = scene?.steps || [], i = steps.indexOf(st), law = steps.slice(0, i < 0 ? steps.length : i).reverse().find(x => x.do === 'add');
    concept = law ? eqConcept(law.eq, scene, ch) : topic; mech = MECH[st.do] || MECH.type;
  }
  return [...own, ...(have('concept') ? [] : [`concept: ${concept || 'the idea of this problem'}`]), ...(have('mechanics') ? [] : [`mechanics: ${mech}`])];
}
// an option of a concept check: its own skill, else the question's (from the exam map), else the topic's idea
export function optionLabels(o, { skills, topic } = {}){
  return cleanSkill(o.skill) || cleanSkill(skills) || [`concept: ${topic || 'the idea of this question'}`];
}
// the labels a miss counts toward: a typing slip adds what kind of slip it was
export function missLabels(kind, labels, detail = ''){
  if (kind !== 'slip') return labels;
  const m = SLIP_MECH.find(([re]) => re.test(detail));
  return m ? [...labels, `mechanics: ${m[1]}`] : labels;
}

// ---------- the tally: { v: 1, skills: { label: { n, by: { kind: n }, topics: { id: n }, refs: [ref…] } } } ----------
const count = x => Number.isInteger(x) && x > 0 && x < 1e6 ? x : 0;
const okRef = r => typeof r === 'string' && /^[\w/.,-]{1,40}$/.test(r);
export function validate(raw){
  const out = { v: 1, skills: {} };
  if (!raw || typeof raw !== 'object' || raw.v !== 1 || !raw.skills || typeof raw.skills !== 'object') return out;
  for (const [label, s] of Object.entries(raw.skills).slice(0, 300)){
    const l = cleanSkill(label)?.[0];
    if (!l || l !== label || !s || typeof s !== 'object') continue;
    const by = {}, topics = {};
    for (const k of Object.keys(KINDS)) if (count(s.by?.[k])) by[k] = count(s.by[k]);
    for (const [t, n] of Object.entries(s.topics || {}).slice(0, 20)) if (/^\w{1,16}$/.test(t) && count(n)) topics[t] = count(n);
    const n = Object.values(by).reduce((a, b) => a + b, 0);
    if (n) out.skills[l] = { n, by, topics, refs: (Array.isArray(s.refs) ? s.refs : []).filter(okRef).slice(-8) };
  }
  return out;
}
export function add(store, kind, labels, { ref, topic } = {}){
  if (!KINDS[kind]) return store;
  for (const l of new Set(labels)){
    const s = store.skills[l] ||= { n: 0, by: {}, topics: {}, refs: [] };
    s.n++; s.by[kind] = (s.by[kind] || 0) + 1;
    if (topic && /^\w{1,16}$/.test(topic)) s.topics[topic] = (s.topics[topic] || 0) + 1;
    if (okRef(ref) && !s.refs.includes(ref)) s.refs = [...s.refs, ref].slice(-8);
  }
  return store;
}
export function read(){ try { return validate(JSON.parse(localStorage.getItem(GAP_KEY) || 'null')); } catch { return validate(null); } }
export function note(kind, labels, ctx){
  const s = add(read(), kind, labels, ctx);
  try { localStorage.setItem(GAP_KEY, JSON.stringify(s)); } catch {}
  return s;
}
export function clear(){ try { localStorage.removeItem(GAP_KEY); } catch {} }

// weakest first: [{ label, kind, name, n, by, topic, refs }] per kind (the topic where it was missed most)
export function ranked(store){
  const rows = Object.entries(store.skills).map(([label, s]) => ({ label, kind: kindOf(label), name: nameOf(label), ...s,
    topic: Object.entries(s.topics).sort((a, b) => b[1] - a[1])[0]?.[0] || null }))
    .sort((a, b) => b.n - a.n || a.name.localeCompare(b.name));
  return { concept: rows.filter(r => r.kind === 'concept'), mechanics: rows.filter(r => r.kind === 'mechanics') };
}
// a fresh problem from a topic: a ready card not missed on, not yet done; else one not missed on; else any
export function fresh(cards, topic, refs = [], progress = {}){
  const ready = cards.filter(c => c.topic === topic && c.ref && !c.coming);
  return ready.find(c => !refs.includes(c.ref) && !progress[c.ref]?.done) || ready.find(c => !refs.includes(c.ref)) || ready[0] || null;
}
export const summary = by => Object.entries(by).map(([k, n]) => `${n} ${KINDS[k][n > 1 ? 1 : 0]}`).join(', ');

// one row of a gap list (My gaps, and the rehearsal report in js/rehearsal.js): the count, the skill and how it was missed,
// Read: its topic and, when opts.fresh gives one, a fresh problem from it
const mk = (tag, props = {}, kids = []) => { const e = document.createElement(tag); Object.assign(e, props); for (const k of kids) e.append(k); return e; };
export function gapRow(x, opts){
  const t = x.topic && opts.titleOf(x.topic), c = opts.fresh?.(x), li = mk('li', { className: 'gaprow' });
  li.dataset.skill = x.label;
  const go = [];
  if (t){ const b = mk('button', { textContent: `Read: ${t}`, title: 'The topic’s reading: the idea, why it works, the usual traps' }); b.dataset.read = x.topic; b.onclick = () => opts.read(x.topic); go.push(b); }
  if (c){ const b = mk('button', { className: 'go', textContent: 'Try a fresh one', title: c.title }); b.dataset.fresh = c.ref; b.onclick = () => opts.open(c); go.push(b); }
  li.append(mk('span', { className: 'gapn', textContent: String(x.n) }), mk('div', {}, [mk('b', { textContent: x.name }), mk('p', { className: 'small', textContent: summary(x.by) })]), mk('div', { className: 'hgo' }, go));
  return li;
}

// ---------- the My gaps page: opts { titleOf(topic), fresh(row) → card, read(topic), open(card), back() } ----------
export function gapsPage(opts){
  const page = mk('article', { className: 'hread', id: 'gapsPage' });
  function draw(){
    const r = ranked(read()), total = r.concept.length + r.mechanics.length;
    const row = x => gapRow(x, opts);
    const list = (title, id, rows, none) => mk('section', { id }, [mk('h3', { className: 'hpart', textContent: title }),
      rows.length ? mk('ol', { className: 'gaplist' }, rows.map(row)) : mk('p', { className: 'hsoon', textContent: none })]);
    const kids = [mk('h2', { textContent: 'My gaps' }),
      mk('p', { textContent: 'Each wrong force, missed word, typing slip, hint and wrong option counts toward the skill it tests. The ones you miss most are at the top: read the topic again, then try a fresh problem.' })];
    if (!total) kids.push(mk('p', { className: 'hsoon', id: 'gapsNone', textContent: 'Nothing counted yet. Solve a problem in Guided or Free, or answer a concept check, and your gaps show here.' }));
    else {
      kids.push(list('Concepts', 'gapsConcepts', r.concept, 'No concept missed yet.'), list('Mechanics', 'gapsMechanics', r.mechanics, 'No mechanics missed yet.'));
      // Clear asks on the page (some browsers block window.confirm)
      const clr = mk('button', { id: 'gapsClear', className: 'warnbtn', textContent: 'Clear my gaps' }), ask = mk('span', { hidden: true });
      const yes = mk('button', { id: 'gapsYes', className: 'warnbtn', textContent: 'Yes, clear' }), no = mk('button', { id: 'gapsNo', textContent: 'No' });
      ask.append(mk('span', { textContent: 'Clear every count on this device? ' }), yes, no);
      clr.onclick = () => { clr.hidden = true; ask.hidden = false; };
      no.onclick = () => { clr.hidden = false; ask.hidden = true; };
      yes.onclick = () => { clear(); draw(); };
      kids.push(mk('p', { className: 'small', textContent: 'Kept only on this device, in this browser.' }), mk('div', { className: 'hgo' }, [clr, ask]));
    }
    page.replaceChildren(...kids);
  }
  draw();
  return page;
}

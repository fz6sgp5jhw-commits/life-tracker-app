// Phase P3: the problem paper. A problem opened from a card is shown as an exam paper: its text, a given diagram, Given /
// Find lines, one instruction line and a small toolbar (Equation sheet, Hint, Check, Undo); no side panels.
// The student marks the words that hide a fact (which sets the app's conditions) and draws forces on the given diagram.
// Ported from the P1 prototype (prototypes/paper.js): markHidden, wrapPhrase, placeNote, placeForce.
import { HIDDEN_WORDS, PAPERS } from './papers.js';
import { createWork } from './paperwork.js';
import { FIGS } from './templates.js';
import { fmt } from './data.js';
import { examName } from './rehearsal.js';
import { parse, evalNum } from './expr.js';

const NS = 'http://www.w3.org/2000/svg';
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const svgEl = (tag, attrs) => { const n = document.createElementNS(NS, tag); for (const k in attrs) n.setAttribute(k, attrs[k]); return n; };
const INK = { given: 'var(--given-ink)', found: 'var(--found-ink)', sepia: 'var(--sepia)' };
const LETTERS = 'abcdefgh';
const norm = t => t.toLowerCase().replace(/\s+/g, ' ').trim();

// the number as the problem writes it (2.0 kg, not 2 kg), else the stored value
function asWritten(text, v, unit){
  const u = unit === 'no unit' ? '' : unit.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  for (const m of text.matchAll(new RegExp(`(\\d+(?:\\.\\d+)?)\\s*${u}(?![A-Za-z])`, 'g'))) if (Math.abs(parseFloat(m[1]) - v) < 1e-9) return m[1];
  return String(v);
}
// a given in rpm, rev, cm … is written on, as a unit line: ω₀ = 320 rpm × (2π rad / 60 s) = 33.51 rad/s (code computes it)
const PER = { rpm: '2π rad / 60 s', 'rev/s': '2π rad / 1 rev', rev: '2π rad / 1 rev', cm: '1 m / 100 cm', mm: '1 m / 1000 mm', g: '1 kg / 1000 g', min: '60 s / 1 min', 'km/h': '1 m/s / 3.6 km/h' };
const unitLine = (q, v, unit) => unit === q.unit || !PER[unit] || !q.units?.[unit] || v == null ? '' : ` × (${PER[unit]}) = ${fmt(v * q.units[unit])} ${q.unit}`;
const line = (sym, num, unit) => `${sym} = ${num}${!unit || unit === 'no unit' ? '' : unit === '°' ? unit : ' ' + unit}`;

// a paper is drawn for a ref in papers.js, or comes with a private exam question or stop (r.paper, js/templates.js)
export function hasPaper(ref, r){ return !!(PAPERS[ref] || r?.paper); }

// app: { vars, chapter(), conditions(), cond(), setCond(key, v), give(id, mag, unit), givenVal(id) }
export function createPaper({ root, app }){
  let P = null;   // the open paper: its parts and what the student has done on it

  const say = (text, kind = '') => { P.say.textContent = text; P.say.className = 'say ' + kind; };
  // after a right move Guided always adds the next step in one short line
  // phase L4: a miss counts toward the skills of the step it was on (js/gaps.js); Watch never counts
  const miss = (kind, st, detail) => { if (P.level !== 'demo') app.miss?.({ kind, step: st, scene: P.scene, ref: P.ref, detail }); };
  const firstOf = (d, pick = () => true) => P.scene.steps.find(st => st.do === d && !done(st) && pick(st)) || { do: d };
  const after = msg => { if (P.level === 'demo') return; const n = plan(); say(P.level === 'walk' ? `✓ ${msg} ${n ? `Next: ${n.next}` : 'Every part is solved.'}` : `✓ ${msg}`, 'good'); };

  // ---------- building the paper ----------
  function open(ref, r, level){
    wstep = 0;
    const scene = r.paper || PAPERS[ref], p = r.problem, key = p.key || {};
    const text = p.text, conds = app.conditions(), want = key.cond || {};
    const has = new Set(conds.map(c => c.key));   // only the conditions this unit has; a key the stop leaves out (rest, when v₀ = 0 is stored as a given) is taken from the words
    const agrees = h => { const ks = Object.keys(h.sets).filter(k => has.has(k)); return ks.length > 0 && ks.every(k => !(k in want) || want[k] === h.sets[k]); };
    const hidden = HIDDEN_WORDS.map(h => ({ ...h, m: text.match(h.re) })).filter(h => h.m && agrees(h))
      .map(h => ({ ...h, words: h.m[0], sets: Object.fromEntries(Object.entries(h.sets).filter(([k]) => has.has(k))) }));
    // conditions no words show (heights from the end, on Earth, the axis) are set for the student, not marked
    const byWords = new Set(hidden.flatMap(h => Object.keys(h.sets)));
    for (const [k, v] of Object.entries(want)) if (!byWords.has(k)) app.setCond(k, v);
    for (const c of conds) if (c.default === true && !(c.key in want) && !byWords.has(c.key)) app.setCond(c.key, true);   // on Earth
    // a given a hidden fact sets (v₀ = 0 from rest, g on Earth) comes from marking or from the set condition, not the Given list;
    // one the problem states with no such words (a measured a = 1.5 m/s², with nothing at constant speed) stays a Given
    const setBy = new Set(conds.filter(c => c.type === 'hidden' && c.sets && (byWords.has(c.key) || app.cond()[c.key])).flatMap(c => Object.keys(c.sets)));
    P = { ref, level, scene, hidden, marked: new Map(), drawn: {}, undo: [], hint: null, pen: null, seq: 0 };

    const crumbs = el('p', 'pcrumbs', r.lesson ? `${r.lesson.title} › ${p.title}` : p.title);
    const head = el('div', 'paperhead');
    const h1 = el('h1', '', p.title); h1.append(el('span', 'modeTag', { demo: 'Watch', walk: 'Guided', own: 'Free' }[level]));
    const tools = el('div', 'toolbar'); tools.id = 'paperTools'; tools.setAttribute('role', 'toolbar'); tools.setAttribute('aria-label', 'Tools');
    const tool = (id, name, title, fn) => { const b = el('button', '', name); b.id = id; b.title = title; b.onclick = fn; tools.append(b); return b; };
    tool('paperNext', 'Next ▸', 'Write the next step, with why', watchNext).hidden = level !== 'demo';
    tool('paperSheet', 'Equation sheet', 'Pick formulas to add to the paper', () => P.W.toggleSheet());
    tool('paperHint', 'Hint', 'A hint, written in pencil on the paper', hint).hidden = level !== 'walk';
    tool('paperCheck', 'Check', 'Check what is on the paper so far', check).hidden = level === 'demo';
    tool('paperUndo', 'Undo', 'Take back the last thing you did', () => { const f = P.undo.pop(); if (f){ f(); say('Taken back.'); } else say('Nothing to take back.'); }).hidden = level === 'demo';
    if (level === 'demo') tools.firstChild.className = 'primary';
    head.append(h1, tools);
    P.say = el('p', 'say'); P.say.id = 'paperSay'; P.say.setAttribute('aria-live', 'polite');

    const qrow = el('div', 'qrow');
    P.q = el('div', 'qtext', text); P.q.id = 'paperText';
    P.margin = el('div', 'margin'); P.margin.id = 'paperMargin';
    qrow.append(P.q, P.margin);
    P.q.addEventListener('mouseup', markSelection);

    // phase L3b: the solution sheet. Find, Answers and Given beside the labelled diagram, then Assumptions, Known values,
    // Analysis and Discussion (docs/paper-design.md, "The solution-sheet layout")
    const top = el('div', 'cols'), left = el('div', 'gf'), figcol = el('div', 'figcol');
    P.fig = svgEl('svg', { id: 'paperFig', viewBox: scene.view, 'aria-label': scene.label });
    P.fig.innerHTML = `<defs><marker id="paperHead" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" fill="context-stroke"/></marker></defs>${scene.art}`;   // static, from papers.js
    P.forces = svgEl('g', {}); P.fig.append(P.forces);
    const [, , , vh] = scene.view.split(' ').map(Number);
    const cap = svgEl('text', { x: 40, y: vh - 6, class: 'cap' }); cap.textContent = scene.caption; P.fig.append(cap);
    P.figNotes = el('div');
    figcol.append(P.fig, P.figNotes);
    wireFig();

    const ts = key.targets || [];
    const part = id => ts.length > 1 ? `(${LETTERS[ts.indexOf(id)]}) ` : '';
    // Find: one plain sentence, the targets in the target colour. A paper's own sentence names them as {id}.
    const find = el('p'); find.id = 'paperFind'; find.append(lbl('Find.'));
    const tgt = id => el('span', 'tgt', app.vars[id].plain);
    if (scene.find) scene.find.split(/\{(\w+)\}/).forEach((bit, i) => find.append(i % 2 && app.vars[bit] ? tgt(bit) : bit));
    else {
      const name = id => (app.chapter().names || {})[id] || app.vars[id].name;
      find.append('Find ');
      ts.forEach((id, i) => { if (i) find.append(i === ts.length - 1 ? ' and ' : ', '); find.append(`${part(id)}${name(id)} `, tgt(id)); });
      find.append('.');
    }
    // Answers: at the top, blurred until every part is solved or Show is pressed
    const ansP = el('p'); ansP.append(lbl('Answers.'));
    P.ans = el('span', 'ans hid'); P.ans.id = 'paperAnswers'; P.ans.setAttribute('aria-hidden', 'true');
    ts.forEach(id => { const t = el('span', 't', `${part(id)}${app.vars[id].plain} = ?`); t.dataset.id = id; P.ans.append(t); });
    P.show = el('button', 'show', 'Show'); P.show.id = 'paperShow'; P.show.title = 'Show the answers before you finish'; P.show.onclick = () => reveal();
    ansP.append(P.ans, P.show);
    P.ansNote = el('p', 'why', scene.note || ''); P.ansNote.hidden = true;
    const given = el('div'); given.id = 'paperGiven'; given.append(lbl('Given.'));
    for (const [id, [v, unit, dir = 0]] of Object.entries(key.givens || {})){
      if (setBy.has(id)) continue;
      const way = dir && app.vars[id].dir ? `, ${app.vars[id].dir[dir]}` : '';   // the second direction word makes it −: said, never a typed minus
      given.append(el('div', 'g', v == null ? `${app.vars[id].plain} (no number: it cancels)` : line(app.vars[id].plain, asWritten(text, v, unit), unit) + unitLine(app.vars[id], v, unit) + way));
      app.give(id, v, unit, dir);
    }
    left.append(find, ansP, ...(scene.note ? [P.ansNote] : []), given);
    top.append(left, figcol);

    // Assumptions (numbered: the marked words in the order they stand, then what the problem never says) and the
    // Known values they bring (I_cm = ⅖MR², K₀ = 0, g), each naming its assumption
    const setsOf = c => c.sets ? Object.entries(c.sets).map(([id, v]) => line(app.vars[id].plain, v, v ? app.vars[id].unit : '')) : [];
    const auto = [...Object.entries(want).filter(([k]) => !byWords.has(k)), ...conds.filter(c => c.default === true && !(c.key in want) && !byWords.has(c.key)).map(c => [c.key, true])];
    P.defaults = auto.map(([k, v]) => v === true && conds.find(c => c.key === k && (c.type === 'hidden' || c.type === 'toggle'))).filter(Boolean)
      .map(c => ({ text: c.label.replace(/\s*\(untick[^)]*\)/, '') + '.', known: setsOf(c) }));
    if (scene.dirs?.down && !(scene.pivot && !scene.spin)) P.defaults.push({ text: 'Air drag is negligible.', known: [] });
    P.setsOf = setsOf;
    const asec = el('section', 'psec'), ksec = el('section', 'psec');
    P.assume = el('ol', 'assume'); P.assume.id = 'paperAssume';
    P.assumeEmpty = el('p', 'empty', level === 'demo' ? 'Written as each fact is found.' : 'Mark the words that hide a fact: each one is written here, with its words.');
    asec.append(lbl('Assumptions.'), P.assumeEmpty, P.assume);
    P.known = el('dl', 'props'); P.known.id = 'paperKnown'; P.knownSec = ksec;
    ksec.append(lbl('Known values.'), P.known);

    // Analysis: the system and the + direction, then the working (laws in symbols, numbers last)
    P.work = el('div', 'work'); P.work.id = 'paperWork';
    const intro = el('p'); intro.append(lbl('Analysis.'), scene.system || system(scene));
    P.work.append(intro, el('p', 'empty', 'Open the equation sheet and add the formulas you need. Then type each next line under them.'));
    // Discussion: written by the app once every part is solved
    P.disc = el('section', 'psec'); P.disc.id = 'paperDiscuss'; P.disc.hidden = true;
    P.key = key; P.ts = ts; P.vals = {};
    renderNotes();

    // the working (phase P4, js/paperwork.js)
    const alt = [['rev', /\brev(?:olution)?s?\b/i], ['rpm', /\brpm\b/i], ['atm', /\batm\b/i], ['min', /\bminutes?\b/i]].filter(([, re]) => re.test(text)).map(([u]) => u);
    P.W = createWork({ work: P.work, app: { alt, uses: (scene.steps || []).filter(st => st.do === 'add').map(st => st.eq), law: scene.law && { ...scene.law, ready: () => scene.law.needs.every(n => P.drawn[n]) }, chapter: app.chapter, cond: app.cond, givenVal: app.givenVal, targets: ts, mine: [...Object.keys(key.givens || {}), ...ts], part, undo: P.undo, say, after,
      slip: why => miss('slip', firstOf('type'), why),
      found(id, val, text){
        const t = P.ans.querySelector(`[data-id="${id}"]`); if (t){ t.textContent = text; t.className = 't f'; }
        P.vals[id] = val;
        if (ts.every(x => P.W.answered(x))){ reveal(); discuss(); }
      } } });
    root.replaceChildren(crumbs, head, P.say, qrow, el('h2', 'soln', 'Solution'), top, asec, ksec, P.work, P.disc, P.W.card);
    root.hidden = false; document.body.classList.add('on-paper');
    window.scrollTo(0, 0);
    if (level === 'demo') root.classList.add('watching'); else root.classList.remove('watching');
    say(level === 'walk' ? `Read the problem. Next: ${plan().next} Select them with the mouse.` : level === 'demo' ? 'Watch: press Next ▸ for each step. Its why is written in pencil beside it.' : 'Free: mark the hidden facts, draw the forces, then solve.');
  }
  // ---------- the solution sheet's own sections (phase L3b) ----------
  const lbl = t => el('span', 'lbl', t);
  // the system and the + direction, when a paper has no sentence of its own
  function system(S){
    const names = Object.values(S.bodies).map(b => b.name), sys = names.length ? `The system: ${names.join(' and ')}. ` : '';
    if (S.spin) return `${sys}+ is the way it turns (${S.spin === 'ccw' ? 'counterclockwise' : 'clockwise'}).`;
    if (S.pivot && S.law) return `${sys}Nothing moves: the torques about ${S.pivotName} balance.`;
    if (S.dirs?.dslope) return `${sys}+ down the slope.`;
    return sys.trim();
  }
  // the numbered list: marked words in the order they were marked (numbers never shift), then the defaults; each mark
  // shows its number
  function renderNotes(){
    const marked = [...P.marked.entries()];
    const known = h => h.given ? [h.given] : app.conditions().filter(c => c.type === 'hidden' && c.sets && h.sets[c.key]).flatMap(P.setsOf);
    const items = [...marked.map(([h, m]) => ({ text: h.note, src: h.words, known: known(h), mark: m })), ...P.defaults];
    P.assume.replaceChildren(...items.map((it, i) => {
      const li = el('li', '', it.text);
      if (it.src) li.append(' ', el('span', 'src', `(“${it.src}”)`));
      if (it.mark) it.mark.dataset.n = i + 1;
      return li;
    }));
    P.assumeEmpty.hidden = items.length > 0 || P.hidden.length === 0;
    const rows = items.flatMap((it, i) => it.known.map(k => [k, `from assumption ${i + 1}`]));
    P.known.replaceChildren(...rows.flatMap(([k, src]) => [el('dt', '', k), el('dd', '', src)]));
    P.knownSec.hidden = !rows.length;
  }
  function reveal(){ P.ans.classList.remove('hid'); P.ans.removeAttribute('aria-hidden'); P.show.hidden = true; P.ansNote.hidden = false; }
  // a paper's discussion may hold numbers as [[template]] (expr.js): computed here from the givens and answers, never typed
  function fill(text){
    const env = { ...Object.fromEntries(app.chapter().vars.map(id => [id, app.givenVal(id)]).filter(([, v]) => v !== undefined)), ...P.vals };
    return text.replace(/\[\[([^\]]+)\]\]/g, (_, src) => { try { const v = evalNum(parse(src), env); return Number.isFinite(v) ? fmt(v) : '…'; } catch { return '…'; } });
  }
  function discuss(){
    const said = [];
    if (P.scene.discussion) said.push(fill(P.scene.discussion));
    else {
      const gone = Object.entries(P.key.givens || {}).filter(([, [v]]) => v == null).map(([id]) => app.vars[id].plain);
      if (gone.length) said.push(`${gone.join(' and ')} ${gone.length > 1 ? 'cancel: the answers do not depend on them' : 'cancels: the answer does not depend on it'}.`);
    }
    said.push(`Units check: ${P.ts.map(id => app.vars[id].unit === 'no unit' ? `${app.vars[id].plain} has no unit` : `${app.vars[id].plain} in ${app.vars[id].unit}`).join(', ')}.`);
    const p = el('p'); p.append(lbl('Discussion.'), said.join(' '));
    P.disc.replaceChildren(p); P.disc.hidden = false;
  }

  // ---------- a concept check (phase L3): a multiple-choice question; each option, once picked, says why it is right or
  // wrong; picking the right one shows every option's why ----------
  function openCheck(ref, r){
    close();
    P = { ref, W: { destroy(){} }, mc: true, wrong: 0, right: false };
    const m = r.mc, h1 = el('h1', '', r.exam.title); h1.append(el('span', 'modeTag', 'Concept check'));
    const sayP = el('p', 'say', 'Pick the answer you would write. Each option says why it is right or wrong.'); sayP.id = 'paperSay'; sayP.setAttribute('aria-live', 'polite');
    const q = el('div', 'qtext', m.ask); q.id = 'paperText';
    const list = el('ol', 'mcopts'); list.id = 'paperMC';
    const rows = m.options.map((o, i) => {
      const li = el('li'), b = el('button', '', `${LETTERS[i]}. ${o.t}`), why = el('p', 'why', `${o.right ? '✓ Right' : '✗ Wrong'}: ${o.why}`);
      b.dataset.opt = i; why.hidden = true; li.append(b, why);
      b.onclick = () => {
        why.hidden = false; li.classList.add(o.right ? 'right' : 'wrong');
        if (o.right){ P.right = true; rows.forEach(x => { x.why.hidden = false; x.b.disabled = true; }); sayP.textContent = '✓ Right. Read why each of the others is wrong.'; sayP.className = 'say good'; }
        else { P.wrong++; app.miss?.({ kind: 'option', option: o, skills: r.exam?.skills, ref }); b.disabled = true; sayP.textContent = 'Not this one: its reason is under it. Try again.'; sayP.className = 'say bad'; }
      };
      list.append(li); return { b, why };
    });
    // its picture, if it has one: static markup from templates.js, built from no user text
    const F = m.fig && FIGS[m.fig.fig](), fig = F && svgEl('svg', { id: 'paperFig', viewBox: F.view, 'aria-label': F.label, class: 'mcfig' });
    if (fig){ fig.innerHTML = `<defs><marker id="paperHead" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" fill="context-stroke"/></marker></defs>${F.art}`;
      const cap = svgEl('text', { x: 40, y: F.view.split(' ')[3] - 6, class: 'cap' }); cap.textContent = F.caption; fig.append(cap); }
    const qcol = el('div', fig ? 'cols' : ''); qcol.append(q, ...(fig ? [fig] : []));   // its picture beside the question
    root.replaceChildren(el('p', 'pcrumbs', `${r.exam ? `${examName(r.exam.exam)} · Q${r.exam.q}` : ''}`), h1, sayP, qcol, list);
    root.hidden = false; document.body.classList.add('on-paper'); root.classList.remove('watching');
    window.scrollTo(0, 0);
  }
  function close(){ P?.W.destroy(); P = null; root.hidden = true; root.replaceChildren(); document.body.classList.remove('on-paper'); }

  // ---------- 1. mark the words ----------
  function placeNote(anchor, text, cls){
    const n = el('div', 'note ' + cls, text);
    n.style.top = (anchor.offsetTop - 2) + 'px';
    n.dataset.at = anchor.offsetTop; n.dataset.seq = ++P.seq;
    P.margin.append(n);
    // keep notes from overlapping, in the order of the words they belong to, then the order written;
    // a tall stack makes the row taller instead of covering the diagram
    const notes = [...P.margin.children].sort((a, b) => a.dataset.at - b.dataset.at || a.dataset.seq - b.dataset.seq);
    let y = -Infinity;
    for (const k of notes){ const t = Math.max(parseFloat(k.style.top), y); k.style.top = t + 'px'; y = t + k.offsetHeight + 4; }
    P.margin.style.minHeight = y + 'px';
    return n;
  }
  function wrapPhrase(phrase, cls = ''){
    const walk = document.createTreeWalker(P.q, NodeFilter.SHOW_TEXT);
    for (let node; (node = walk.nextNode());){
      if (node.parentNode !== P.q) continue;   // not inside an earlier mark
      const i = node.textContent.indexOf(phrase);
      if (i < 0) continue;
      const r = document.createRange(); r.setStart(node, i); r.setEnd(node, i + phrase.length);
      const m = document.createElement('mark'); if (cls) m.className = cls; r.surroundContents(m);
      return m;
    }
    return null;
  }
  function unwrap(m){ m.replaceWith(document.createTextNode(m.textContent)); P.q.normalize(); }
  function markHidden(h){
    const m = wrapPhrase(h.words); if (!m) return null;
    const was = Object.fromEntries(Object.keys(h.sets).map(k => [k, app.cond()[k]]));
    for (const [k, v] of Object.entries(h.sets)) app.setCond(k, v);
    P.marked.set(h, m);
    renderNotes();   // its assumption, numbered, with the words it came from
    P.undo.push(() => { unwrap(m); P.marked.delete(h); renderNotes(); for (const [k, v] of Object.entries(was)) app.setCond(k, v); });
    after('Marked.');
    return m;
  }
  function fade(raw){
    const m = (() => { try { return wrapPhrase(raw, 'wrong'); } catch { return null; } })();
    if (m) setTimeout(() => { if (m.isConnected) unwrap(m); }, 1400);
  }
  function markSelection(){
    if (P.level === 'demo') return;
    const sel = window.getSelection(), raw = sel.toString().trim();
    if (!raw || !P.q.contains(sel.anchorNode)) return;
    const t = norm(raw);
    sel.removeAllRanges();
    const hit = P.hidden.find(h => !P.marked.has(h) && (t.includes(h.key) || (norm(h.words).includes(t) && t.length >= 4)));
    if (hit) return markHidden(hit);
    if (P.hidden.some(h => P.marked.has(h) && (t.includes(h.key) || norm(h.words).includes(t)))) return say('You already marked those words.');
    if (/\d/.test(t)) return say('That one is a number the problem gives you: it is already on the Given lines.');
    fade(raw);
    miss('word', firstOf('mark'));
    if (P.level !== 'walk') return say(`Nothing hidden in “${raw}”.`, 'bad');
    say(`No hidden fact in “${raw}”. Look for words that say how it starts, how it moves, or what shape it is.`, 'bad');
  }

  // ---------- 2. forces drawn on the given diagram ----------
  const unit = d => { const l = Math.hypot(d[0], d[1]); return [d[0] / l, d[1] / l]; };
  // how far a point is from a body: a circle (ball, block) or a segment (a beam, a door seen from above)
  function bodyGap(b, p){
    if (!b.seg) return Math.hypot(p.x - b.x, p.y - b.y) - b.r;
    const [a, c] = b.seg, v = [c.x - a.x, c.y - a.y], l = v[0] ** 2 + v[1] ** 2, t = Math.max(0, Math.min(1, ((p.x - a.x) * v[0] + (p.y - a.y) * v[1]) / l));
    return Math.hypot(p.x - a.x - t * v[0], p.y - a.y - t * v[1]) - 10;
  }
  // the lever arm about the pivot: from the pivot square to the force's line of action (extended, dotted, to meet it).
  // An arm along the body (`off`) is drawn as a dimension line beside it, with ticks at both ends.
  function leverArm(F, d, pv, off){
    const g = svgEl('g', { class: 'arm' }), A = P.scene.points[F.at];
    const t = (pv.x - A.x) * d[0] + (pv.y - A.y) * d[1], foot = { x: A.x + d[0] * t, y: A.y + d[1] * t };
    if (Math.hypot(foot.x - pv.x, foot.y - pv.y) < 2) return g;
    if (t < 0 || t > F.len) g.append(svgEl('line', { class: 'ext', x1: A.x, y1: A.y, x2: foot.x, y2: foot.y }));
    const q = unit([foot.x - pv.x, foot.y - pv.y]), text = (x, y) => { const n = svgEl('text', { x, y }); n.textContent = F.arm; return n; };
    if (off){
      const nn = [-q[1], q[0]].map(v => v * (q[0] >= 0 ? 1 : -1)), a = { x: pv.x + nn[0] * off, y: pv.y + nn[1] * off }, b = { x: foot.x + nn[0] * off, y: foot.y + nn[1] * off };
      g.append(svgEl('line', { x1: a.x, y1: a.y, x2: b.x, y2: b.y }));
      for (const e of [a, b]) g.append(svgEl('path', { d: `M${e.x - nn[0] * 5} ${e.y - nn[1] * 5} l${nn[0] * 10} ${nn[1] * 10}` }));
      g.append(text((a.x + b.x) / 2 - 18, (a.y + b.y) / 2 - 4));
      return g;
    }
    g.append(svgEl('line', { x1: pv.x, y1: pv.y, x2: foot.x, y2: foot.y }));
    const s = 8, w = t < 0 ? d : [-d[0], -d[1]], qq = [-q[0], -q[1]];
    g.append(svgEl('path', { d: `M${foot.x + qq[0] * s} ${foot.y + qq[1] * s} l${w[0] * s} ${w[1] * s} l${-qq[0] * s} ${-qq[1] * s}` }));
    g.append(text((pv.x + foot.x) / 2 + q[1] * 12 - 20, (pv.y + foot.y) / 2 - q[0] * 12 + 14));
    return g;
  }
  function placeForce(name){
    if (P.drawn[name]) return say('That force is already on the diagram.');
    const S = P.scene, F = S.forces[name], d = unit(S.dirs[F.dir]), at = S.points[F.at];   // F.at: where it acts (a string's knot, a contact)
    const g = svgEl('g', { class: 'force' }); g.dataset.force = name;
    const ink = INK[F.ink];
    g.append(svgEl('line', { x1: at.x, y1: at.y, x2: at.x + d[0] * F.len, y2: at.y + d[1] * F.len, stroke: ink, 'marker-end': 'url(#paperHead)' }));
    const lab = svgEl('text', { x: at.x + d[0] * (F.len + 10) + (F.dx ?? 6), y: at.y + d[1] * (F.len + 10) + (d[1] > 0.9 ? 12 : 4) + (F.dy ?? 0), fill: ink });
    lab.textContent = F.label;
    g.append(lab);
    P.forces.append(g);
    if (F.arm && S.pivot) g.append(leverArm(F, d, S.points[S.pivot], S.arms?.[name]));
    P.drawn[name] = g;
    P.undo.push(() => { g.remove(); delete P.drawn[name]; });
    after(F.say);
    return g;
  }
  // a force or a wrong direction belongs to body `on`; one-body scenes leave it out
  const onBody = x => x.on || Object.keys(P.scene.bodies)[0];
  function wireFig(){
    const fig = P.fig, S = P.scene;
    const pt = e => { const p = fig.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; return p.matrixTransform(fig.getScreenCTM().inverse()); };
    fig.addEventListener('pointerdown', e => {
      if (P.level === 'demo') return;
      const p = pt(e);
      // a drag belongs to the body it starts on (the nearest, within its hit radius)
      const gap = k => bodyGap(S.bodies[k], p);
      const on = Object.keys(S.bodies).filter(k => gap(k) <= 14).sort((a, b) => gap(a) - gap(b))[0];
      if (!on){
        const names = Object.values(S.bodies).map(b => b.name);
        return say(names.length > 1 ? `Start each force on a body: ${names.join(' or ')}. Each force acts on one of them.` : `Start each force on ${names[0]}: it is the body these forces act on.`);
      }
      fig.setPointerCapture(e.pointerId);
      P.pen = { on, p0: p, line: svgEl('line', { x1: p.x, y1: p.y, x2: p.x, y2: p.y, class: 'pen', 'marker-end': 'url(#paperHead)' }) };
      P.forces.append(P.pen.line);
    });
    fig.addEventListener('pointermove', e => { if (P.pen){ const p = pt(e); P.pen.line.setAttribute('x2', p.x); P.pen.line.setAttribute('y2', p.y); } });
    fig.addEventListener('pointerup', e => {
      if (!P.pen) return;
      const p = pt(e), dx = p.x - P.pen.p0.x, dy = p.y - P.pen.p0.y, len = Math.hypot(dx, dy), on = P.pen.on;
      P.pen0 = P.pen.p0; P.pen.line.remove(); P.pen = null;
      if (len < 18) return;
      const u = [dx / len, dy / len];
      const near = k => { const d = unit(S.dirs[k]); return Math.acos(Math.max(-1, Math.min(1, u[0] * d[0] + u[1] * d[1]))) < 22 * Math.PI / 180; };
      const mine = x => onBody(x) === on, p0 = P.pen0, from = n => Math.hypot(p0.x - S.points[S.forces[n].at].x, p0.y - S.points[S.forces[n].at].y);
      // a force acting at the pivot (a hinge) is placed by starting at it, whatever its direction
      const pin = Object.keys(S.forces).find(n => S.forces[n].any && mine(S.forces[n]) && !P.drawn[n] && from(n) < 24);
      if (pin) return placeForce(pin);
      // on an extended body two forces may share a direction (two weights): the one acting nearest the start
      const cands = Object.keys(S.forces).filter(n => !S.forces[n].any && mine(S.forces[n]) && near(S.forces[n].dir));
      const open = cands.filter(n => !P.drawn[n]), name = (open.length ? open : cands).sort((a, b) => from(a) - from(b))[0];
      if (name && S.forces[name].where && !P.drawn[name] && from(name) > 30){
        miss('force', P.scene.steps.find(st => st.do === 'force' && st.name === name) || firstOf('force'));
        return say(`Right direction, wrong place. This force acts ${S.forces[name].where}: where it acts sets its lever arm. Start it there.`, 'bad');
      }
      if (name) return placeForce(name);
      const w = S.wrong.find(x => mine(x) && near(x.dir));
      miss('force', firstOf('force', st => onBody(S.forces[st.name] || {}) === on));
      say(w ? w.say : typeof S.none === 'string' ? S.none : S.none[on], 'bad');
    });
  }

  // ---------- the plan: Guided's next step (one line) and its hint (a pencil note by the spot) ----------
  // a step of the paper's worked path (js/papers.js `steps`) is done when what it makes is on the paper, however it got there
  function done(st){
    if (st.do === 'mark') return [...P.marked.keys()].some(h => h.words.includes(st.words) || st.words.includes(h.key));
    if (st.do === 'force') return !!P.drawn[st.name];
    if (st.do === 'add') return !!P.W.blocks.querySelector(`.block[data-eq="${st.eq}"]`);
    if (st.do === 'type') return P.W.has(st.line);
    if (st.do === 'sub') return P.W.has(st.gives);
    if (st.do === 'num') return P.W.answered(st.id);
  }
  const plan = () => P.scene.steps.find(st => !done(st)) || null;
  const WHERE = { mark: () => P.q, force: () => P.figNotes };
  function hint(){
    const st = plan();
    if (P.hint) P.hint.remove();
    if (!st) return say('Every part is solved.');
    miss('hint', st);
    const text = '✎ ' + (st.do === 'force' ? P.scene.forceHint : st.do === 'mark' ? 'Some words hide a fact: how it starts, how it moves, or what shape it is.' : st.why);
    if (st.do === 'mark') P.hint = placeNote(P.q, text, 'pencil');
    else { P.hint = el('div', 'note pencil static', text); (WHERE[st.do] ? WHERE[st.do]() : P.work).append(P.hint); }
    say('A hint is in pencil on the paper.');
  }
  // ---------- Watch: the same paper, filled in one step at a time; each step's why in pencil beside what it wrote ----------
  let wstep = 0;
  function watchNext(){
    const steps = P.scene.steps;
    if (wstep >= steps.length) return;
    const st = steps[wstep++], text = `✎ ${wstep}. ${st.why}`;
    const made = st.do === 'mark' ? markWords(st.words) : st.do === 'force' ? placeForce(st.name) : P.W.perform(st);
    if (st.do === 'mark' && made) placeNote(made, text, 'pencil');
    else {
      const n = el('div', 'note pencil static', text);
      if (st.do === 'force') P.figNotes.append(n); else P.W.blocks.append(n);
      n.scrollIntoView?.({ block: 'nearest' });
    }
    say(`Watch: step ${wstep} of ${steps.length}. ${wstep < steps.length ? 'Press Next ▸.' : 'Done: now try it in Guided.'}`);
    const b = root.querySelector('#paperNext'); b.disabled = wstep >= steps.length;
  }
  function check(){
    const left = P.hidden.length - P.marked.size, f = Object.keys(P.scene.forces).length - Object.keys(P.drawn).length;
    if (!left && !f) return say('The setup is right: all hidden facts marked and all the forces drawn.', 'good');
    say([left && `${left} hidden fact${left > 1 ? 's' : ''} not marked yet`, f && `${f} force${f > 1 ? 's' : ''} missing from the diagram`].filter(Boolean).join('; ') + '.', 'bad');
  }

  // for tests: what is on the paper
  const scene = () => P && {
    marks: [...P.q.querySelectorAll('mark:not(.wrong)')].map(m => m.textContent),
    notes: [...P.margin.querySelectorAll('.note')].map(n => n.textContent),
    given: [...root.querySelectorAll('#paperGiven .g')].map(n => n.textContent),
    assume: [...P.assume.children].map(n => n.textContent),
    known: [...P.known.querySelectorAll('dt')].map(n => n.textContent),
    sections: [...root.querySelectorAll('.lbl')].map(n => n.textContent.replace(/\.$/, '')),
    forces: Object.keys(P.drawn),
  };
  // for tests: the bodies, each force's direction, the body it is drawn from and the point it snaps to
  const geometry = () => {
    const S = P.scene, d = k => unit(S.dirs[k]), each = f => Object.fromEntries(Object.entries(S.forces).map(([n, F]) => [n, f(F)]));
    return { bodies: S.bodies, ball: Object.values(S.bodies)[0], contact: S.points.contact,
      slope: S.dirs.dslope && { down: d('dslope'), out: d('out'), up: d('up') },
      forces: each(F => d(F.dir)), from: each(F => F.any || F.where || S.bodies[onBody(F)].seg ? S.points[F.at] : S.bodies[onBody(F)]), at: each(F => S.points[F.at]) };
  };
  const markWords = w => { const h = P.hidden.find(x => x.words.includes(w) || w.includes(x.key)); return h && !P.marked.has(h) ? markHidden(h) : null; };
  return { open, openCheck, close, get isOpen(){ return !!P; }, scene, geometry, placeForce: n => placeForce(n), markWords, watchNext,
    // how far the open question got (phase L5, the rehearsal report)
    status: () => !P ? null : P.mc ? { ref: P.ref, kind: 'mc', wrong: P.wrong, right: P.right }
      : { ref: P.ref, kind: 'paper', done: P.scene.steps.filter(done).length, total: P.scene.steps.length },
    steps: () => P && P.scene.steps.map(st => ({ ...st, done: !!done(st) })), plan: () => P && plan(),
    substitute: (x, from, onto) => P.W.substitute(x, from, onto), get work(){ return P && P.W; } };
}

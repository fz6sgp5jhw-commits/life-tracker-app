// Phase P4: solving on the paper. The equation sheet card (symbol key; each formula with its name, what it says and
// "Use it when …"), blocks of lines under each formula, typed lines checked against the line above them (slips named),
// "x = …" lines dragged onto an x in another line (the app writes the substituted line), and Numbers in.
// Lines are expr.js templates ({M}{g} sin {inc}); every number is computed by expr.js (evalNum), never typed in.
import { VARS, EQS, fmt } from './data.js';
import { parse, parseEq, evalNum, showTree, fromSI } from './expr.js';
import { toId } from './algebra.js';
import { SHEET } from './packs/notes-sheet.js';

const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const cap = s => s ? s[0].toUpperCase() + s.slice(1) : s;
const OPEN = '\u0001', SHUT = '\u0002';
// a formula in the sheet's notation: _x or _{..} a subscript, ^{..} a superscript (built with text nodes, never innerHTML)
function notation(f, d = el('div', 'nf')){
  const re = /([_^])(\{[^}]*\}|[^\s;,.:()/·+=−²^_]+)/g;
  // a vector's arrow (the combining U+20D7 in the data) is drawn over its letter by CSS: few fonts have the glyph
  const vec = t => t.split(/(\S\u20D7)/).filter(Boolean).map(p => p.endsWith('\u20D7') ? el('span', 'vec', p[0]) : p);
  let at = 0;
  for (const m of f.matchAll(re)){
    const sub = el(m[1] === '_' ? 'sub' : 'sup'); sub.append(...vec(m[2].replace(/^\{|\}$/g, '')));
    d.append(...vec(f.slice(at, m.index)), sub);
    at = m.index + m[0].length;
  }
  d.append(...vec(f.slice(at))); return d;
}

// ---------- reading and showing lines ----------
const vars = (n, out = new Set()) => { if (n.t === 'var') out.add(n.id); for (const k of ['a', 'b', 'n', 'd', 'x']) { const c = n[k]; if (Array.isArray(c)) c.forEach(x => vars(x, out)); else if (c && typeof c === 'object') vars(c, out); } return out; };
const eqVars = E => new Set([...vars(E.lhs), ...vars(E.rhs)]);
// a template shown as text, symbols spaced (M g sin θ), each symbol marked for the drop targets
function marked(src, plain){
  const E = parseEq(src);
  const side = n => showTree(n, id => OPEN + id + SHUT);
  let s = `${side(E.lhs)} = ${side(E.rhs)}`;
  s = s.replace(new RegExp(`${SHUT}(?=[${OPEN}A-Za-z√(])`, 'g'), SHUT + ' ').replace(new RegExp(`([A-Za-z0-9)½²³])(?=${OPEN})`, 'g'), '$1 ');
  return s.replace(/-/g, '−').split(new RegExp(`(${OPEN}[^${SHUT}]*${SHUT})`)).filter(Boolean)
    .map(p => p[0] === OPEN ? { id: p.slice(1, -1), text: plain(p.slice(1, -1)) } : { text: p });
}
const plainOf = src => marked(src, id => VARS[id].plain).map(p => p.text).join('');

// what the student types → a template. Names are read by their spelling (f_s, fs, I_cm, α, alpha, θ, K₀, K0).
function reader(ids){
  const names = new Map();
  for (const id of ids){ for (const w of [VARS[id].plain, id]){ const k = toId(w); if (k) names.set(k, id); } }
  const longest = Math.max(...[...names.keys()].map(k => k.length));
  const NAME = /[A-Za-zα-ωΑ-ΩΔΣ][A-Za-z0-9α-ωΑ-Ω₀-₉ₐ-ₜ∥⊥]*(?:_[A-Za-z0-9]+)?/y;
  return text => {
    const s = text.replace(/\bsqrt\b/g, '√').replace(/[·×*]/g, ' ').replace(/−/g, '-');
    let out = '', i = 0;
    while (i < s.length){
      NAME.lastIndex = i;
      const m = NAME.exec(s);
      if (!m){ out += s[i++]; continue; }
      const w = m[0];
      if (/^(sin|cos|tan|ln|exp)$/.test(w)){
        const inv = w.length === 3 && s.startsWith('⁻¹', i + 3) ? '⁻¹' : '';   // sin⁻¹, cos⁻¹, tan⁻¹ stay one name
        out += w + inv + ' '; i += w.length + inv.length; continue;
      }
      // the whole word, else known names one after another (Mgh → M g h)
      let j = 0, part = '';
      while (j < w.length){
        let k = Math.min(w.length, j + longest + 4), hit = null;
        for (; k > j; k--){ const id = names.get(toId(w.slice(j, k))); if (id){ hit = id; break; } }
        if (!hit) throw new Error(`I don’t know the symbol “${w}” here. Use the symbols on the paper (the equation sheet has a key).`);
        part += `{${hit}}`; j = k;
      }
      out += part; i += w.length;
    }
    return out;
  };
}

// ---------- the line checker: does typed line T follow from line E? If not, name the slip ----------
const resid = (E, env) => evalNum(E.lhs, env) - evalNum(E.rhs, env);
function solveFor(E, x, env){
  for (const [a, b] of [[0.7, 1.9], [0.2, 0.45], [2.5, 6], [-1.9, -0.7]]){ const r = secant(E, x, env, a, b); if (r != null) return r; }
  return null;
}
function secant(E, x, env, a, b){
  const f = v => { try { return resid(E, { ...env, [x]: v }); } catch { return NaN; } };
  let fa = f(a), fb = f(b);
  for (let i = 0; i < 80; i++){
    if (fb === fa) break;
    const c = b - fb * (b - a) / (fb - fa);
    a = b; fa = fb; b = c; fb = f(b);
    if (!Number.isFinite(fb)) return null;
    if (Math.abs(fb) < 1e-12 * (1 + Math.abs(b))) return b;
  }
  return Math.abs(fb) < 1e-9 ? b : null;
}
const close = (u, v) => Math.abs(u - v) <= 1e-6 * Math.max(1, Math.abs(u), Math.abs(v));
const num = (n, env) => { try { return evalNum(n, env); } catch { return NaN; } };   // √ of a negative throws: not a number here
const randomEnv = (ids, zeros) => Object.fromEntries(ids.map(v => [v, zeros.has(v) ? 0 : VARS[v].unit === '°' ? 20 + 50 * Math.random() : 0.6 + 1.2 * Math.random()]));   // angles in degrees
// zeros: what the problem makes zero (from rest, heights from the end): a line may drop them
function checkLine(T, E, zeros){
  const tv = eqVars(T), ev = eqVars(E), name = id => VARS[id].plain;
  const extra = [...tv].filter(v => !ev.has(v) && !zeros.has(v));
  if (extra.length) return `${extra.map(name).join(', ')} isn’t in the line above. Each line must come from the one before it.`;
  const one = T.lhs.t === 'var' ? T.lhs.id : null;
  const x = one && ev.has(one) && !zeros.has(one) ? one : [...tv].find(v => ev.has(v) && !zeros.has(v));
  if (!x) return 'This line has none of the symbols above.';
  // a typed "x = …": put its x back into the line above; it follows if that line holds (whichever root it took)
  if (one === x && !vars(T.rhs).has(x)){
    let tried = 0, good = 0;
    for (let k = 0; k < 400 && tried < 4; k++){
      const env = randomEnv([...new Set([...tv, ...ev])], zeros), xt = num(T.rhs, env);
      if (!Number.isFinite(xt)) continue;
      const e2 = { ...env, [x]: xt }, L = num(E.lhs, e2), R = num(E.rhs, e2);
      if (!Number.isFinite(L) || !Number.isFinite(R)) continue;
      tried++; if (close(L, R)) good++;
    }
    if (tried >= 2 && good === tried) return null;
  }
  // four points where both lines can be solved (a √ of a negative, or a secant that wanders off, skips a point)
  const ratios = [];
  for (let k = 0; k < 24 && ratios.length < 4; k++){
    const env = randomEnv([...new Set([...tv, ...ev])], zeros);
    let xe, xt;
    try { xe = solveFor(E, x, env); xt = solveFor(T, x, env); } catch { xe = null; }
    if (xe != null && xt != null && xe !== 0) ratios.push(xt / xe);
  }
  if (ratios.length < 2) return 'I can’t check this line: try writing it as one symbol = the rest.';
  if (ratios.every(r => close(r, 1))) return null;
  if (ratios.every(r => close(r, -1))) return `A sign slipped: your ${name(x)} comes out with the opposite sign. Moving a term across the “=” flips its sign once.`;
  if (ratios.every(r => close(r, ratios[0]))) return `Off by a constant factor: your ${name(x)} is ${fmt(ratios[0])} times what the line above gives. Check the fraction or number you carried.`;
  return `This doesn’t follow from the line above: put your ${name(x)} back into it and the two sides differ. Do one move at a time.`;
}

// app: { chapter(), cond(), givenVal(id) → SI value or undefined, targets: [ids], mine: [ids] (the problem's symbols), part(id), found(id, val, text), say(text, kind), after(text), undo: [] }
export function createWork({ work, app }){
  const blocks = el('div'); blocks.id = 'paperBlocks'; work.append(blocks);
  const empty = work.querySelector('.empty');
  const ch = app.chapter(), ids = ch.vars, read = reader(ids), nameOf = id => (ch.names && ch.names[id]) || VARS[id].name;
  const zeros = () => new Set(ids.filter(id => app.givenVal(id) === 0));
  let drag = null;

  // ---------- the equation sheet card: the student's own exam sheet (js/packs/notes-sheet.js) ----------
  // Each row is the sheet's formula in the sheet's notation; under it, the app's lines that are that formula with this
  // problem's symbols (Add to paper writes those, unchanged). Chapters this problem uses are open, the rest folded.
  const card = el('aside', 'sheetcard'); card.id = 'paperSheetCard'; card.hidden = true; card.setAttribute('aria-label', 'Equation sheet');
  function fillSheet(){
    const c = app.cond(), applies = id => !EQS[id].applies || EQS[id].applies(c);
    const here = new Set((ch.sections || []).filter(s => !s.applies || s.applies(c)).flatMap(s => s.eqs).filter(id => EQS[id] && applies(id)));
    const steps = new Set(app.uses || []);
    const used = [...new Set([...(app.law ? eqVars(parseEq(app.law.src)) : []), ...[...here].flatMap(id => [...eqVars(parseEq(EQS[id].eq))])])];
    const head = el('h2', '', 'Equation sheet'), x = el('button', '', '✕'); x.setAttribute('aria-label', 'Close'); x.onclick = () => { card.hidden = true; };
    head.append(x);
    // the key: this problem's own symbols first, the rest folded away
    const mine = used.filter(id => app.mine.includes(id)), rest = used.filter(id => !app.mine.includes(id));
    const say = l => l.map(id => `${VARS[id].plain} ${nameOf(id)}`).join(' · ');
    const key = el('div', 'key'); key.append(el('p', '', say(mine)));
    const more = el('details'); more.append(el('summary', '', 'All symbols'), el('p', '', say(rest))); key.append(more);
    const addBtn = (id, text = 'Add to paper') => { const b = el('button', '', text); b.dataset.add = id; b.onclick = () => { addEq(id); app.after('Added to the paper.'); }; return b; };
    // a law the drawn diagram writes (Στ = 0 about the hinge): offered once its forces are on the diagram
    const law = app.law, lawRows = law ? [el('h3', '', 'From your diagram'), (() => {
      const r = el('div', 'row'), left = el('div'), ok = law.ready();
      left.append(el('b', '', law.title), el('div', 'eq', ok ? plainOf(law.src) : 'Draw every force on the diagram first: its torques make this line.'), el('small', '', law.meaning));
      const b = addBtn(law.id); b.disabled = !ok;
      r.append(left, b); return r;
    })()] : [];
    // the app's lines on the sheet, and the ones this problem's steps add that aren't on it (shown last)
    const onSheet = new Set(SHEET.flatMap(C => C.groups.flatMap(g => g.rows.flatMap(r => r.eqs || []))));
    const chapters = SHEET.map(C => {
      const box = el('details', 'nch'), groups = [];
      let open = false;
      for (const g of C.groups){
        if (g.rows.length > 1 || g.rows[0].name) groups.push(el('h3', '', g.title));   // a one-formula group: its name is the row's
        for (const row of g.rows){
          const r = el('div', 'row'), forms = (row.eqs || []).filter(id => here.has(id) || steps.has(id));
          const named = row.name || (g.rows.length === 1 && g.title);   // a row in a group of several unnamed ones goes by the group's title
          r.append(...(named ? [el('b', '', named)] : []), notation(row.f), notation(row.says, el('small')), notation(`Use it when ${row.when}.`, el('small', 'when')));
          if (forms.length){ open = true; r.append(...forms.map(id => paperForm(id, forms.length > 1))); }
          else if (row.app) r.append(el('small', 'na', row.app));
          else if (!(row.eqs || []).length) r.append(el('small', 'na', 'Not in the app yet.'));
          groups.push(r);
        }
      }
      box.open = open; box.append(el('summary', '', C.ch), ...groups); return box;
    });
    const extra = [...steps].filter(id => EQS[id] && !onSheet.has(id));
    const extraRows = extra.length ? [el('h3', '', 'Not on your sheet (this problem’s steps use it)'), ...extra.map(id => {
      const q = EQS[id], r = el('div', 'row');
      r.append(el('b', '', cap(q.principle || q.cue)), paperForm(id, true));
      return r;
    })] : [];
    card.replaceChildren(head, key, ...lawRows, ...chapters, ...extraRows);
    // one of the app's lines under a sheet formula: the line itself, and its own condition when there are several
    function paperForm(id, several){
      const q = EQS[id], f = el('div', 'form'), left = el('div');
      left.append(el('span', 'on', 'On the paper: '), el('span', 'eq', plainOf(q.eq)));
      if (several && (q.condition || q.cue)) left.append(el('small', '', cap(q.condition || q.cue) + '.'));
      f.append(left, addBtn(id, 'Add')); return f;
    }
  }
  function toggleSheet(){ if (card.hidden) fillSheet(); card.hidden = !card.hidden; }

  // ---------- blocks of lines ----------
  function addBlock(src, from, eq){
    empty.hidden = true;
    const b = el('div', 'block'); if (eq) b.dataset.eq = eq;
    const fr = el('div', 'from'); fr.append(from); b.append(fr);
    const lines = el('div'); b.append(lines);
    addLine(lines, src, false);
    const next = el('div', 'next'), inp = el('input'), slip = el('p', 'slip');
    inp.placeholder = 'Next line… (Enter to check)'; inp.setAttribute('aria-label', 'Type the next line');
    next.append(inp); b.append(next, slip);
    b.enter = text => {
      let T;
      try { T = parseEq(read(text)); } catch (err) { slip.textContent = err.message.replace(/^parseEq: /, ''); return false; }
      const above = lines.lastElementChild.dataset.src;
      const why = checkLine(T, parseEq(above), zeros());
      if (why){ slip.textContent = why; app.slip?.(why); app.say('Not yet: the slip is named under your line.', 'bad'); return false; }
      slip.textContent = '';
      const ln = addLine(lines, read(text), true);
      app.undo.push(() => ln.remove());
      app.after('That line follows.');
      return true;
    };
    inp.addEventListener('keydown', e => { if (e.key === 'Enter' && inp.value.trim() && b.enter(inp.value)) inp.value = ''; });
    blocks.append(b);
    app.undo.push(() => { b.remove(); empty.hidden = !!blocks.children.length; });
    return b;
  }
  function addEq(id){ return app.law && id === app.law.id ? addBlock(app.law.src, app.law.title, id) : addBlock(EQS[id].eq, cap(EQS[id].principle || EQS[id].cue), id); }
  function addLine(parent, src, typed){
    const row = el('div', 'line' + (typed ? ' typed' : ''));
    const E = parseEq(src), one = E.lhs.t === 'var' ? E.lhs.id : null;
    row.dataset.src = src; if (one) row.dataset.one = one;
    if (one){ const g = el('span', 'grip', '⠿ ' + VARS[one].plain); g.title = `Drag onto a ${VARS[one].plain} in another line`; row.append(g); g.addEventListener('pointerdown', e => startDrag(e, row)); }
    const body = el('span', 'body');
    for (const p of marked(src, id => VARS[id].plain)){
      if (!p.id){ body.append(p.text); continue; }
      const s = el('span', 'sym', p.text); s.dataset.id = p.id; body.append(s);
    }
    row.append(body);
    if (typed) row.append(el('span', 'ok', '✓'));
    // numbers last: once a target stands alone in given symbols, offer the numbers
    if (one && app.targets.includes(one) && [...vars(E.rhs)].every(v => app.givenVal(v) !== undefined)){
      const b = el('button', 'num', 'Numbers in'); row.append(b);
      b.onclick = () => numbersIn(b, one, E);
    }
    parent.append(row);
    return row;
  }
  function numbersIn(b, id, E){
    const env = Object.fromEntries([...vars(E.rhs)].map(v => [v, app.givenVal(v)]));
    let val;
    try { val = evalNum(E.rhs, env); } catch (err) { return app.say(err.message, 'bad'); }
    const part = app.part(id), unit = VARS[id].unit;
    // a unit line back: the problem asks in rev or rpm, so the answer is also written in it (θ = 118.3 rad = 18.83 rev)
    // an absolute temperature is also said in °C (586.3 K = 313.2 °C): the offset comes from data.js, not a factor
    const alt = VARS[id].absolute ? ` = ${fmt(fromSI(val, '°C', { absolute: true }))} °C`
      : (app.alt || []).filter(u => u !== unit && VARS[id].units?.[u]).map(u => ` = ${fmt(val / VARS[id].units[u])} ${u}`).join('');
    const ans = el('span', 'answer', `${part}${VARS[id].plain} = ${fmt(val)} ${unit}${alt}`); ans.dataset.id = id;
    b.replaceWith(ans);
    app.found(id, val, `${part}${VARS[id].plain} = ${fmt(val)} ${unit}${alt}`);
    app.after(`Numbers last: ${VARS[id].plain} = ${fmt(val)} ${unit}.`);
  }

  // ---------- drag "x = …" onto an x in another line: the app writes the substituted line ----------
  const linesAll = () => [...blocks.querySelectorAll('.line')];
  function substituteRows(from, x, onto){
    const rhs = parseEq(from.dataset.src).rhs, rs = from.dataset.src.split('=').slice(1).join('=').trim();
    const wrapped = rhs.t === 'var' || rhs.t === 'num' ? rs : `(${rs})`;
    const out = onto.dataset.src.split(`{${x}}`).join(wrapped);
    const fr = el('span', '', `${plainOf(from.dataset.src)}  put into  ${plainOf(onto.dataset.src)}`);
    addBlock(out, fr);
    app.after('Substituted.');
  }
  function startDrag(e, row){
    e.preventDefault();
    const ghost = el('div', 'ghost', plainOf(row.dataset.src)); document.body.append(ghost);
    drag = { row, x: row.dataset.one, ghost };
    card.hidden = true;   // the sheet would cover the lines you drop onto
    document.body.classList.add('dragging');
    for (const s of blocks.querySelectorAll('.sym')) if (s.dataset.id === drag.x && !row.contains(s)) s.classList.add('drop');
    moveGhost(e);
  }
  function moveGhost(e){ drag.ghost.style.left = (e.clientX + 12) + 'px'; drag.ghost.style.top = (e.clientY + 8) + 'px'; }
  // near the top or bottom edge, the page scrolls while you drag, so a line far above or below can be reached
  let edge = 0, edgeTimer = 0;
  const scrollEdge = () => { if (!drag || !edge){ edgeTimer = 0; return; } window.scrollBy(0, edge * 14); edgeTimer = requestAnimationFrame(scrollEdge); };
  const onMove = e => {
    if (!drag) return;
    moveGhost(e);
    edge = e.clientY < 150 ? -1 : e.clientY > innerHeight - 24 ? 1 : 0;   // the top zone is under the sticky toolbar
    if (edge && !edgeTimer) edgeTimer = requestAnimationFrame(scrollEdge);
  };
  const onUp = e => {
    if (!drag) return;
    const { row, x, ghost } = drag; drag = null; edge = 0;
    ghost.remove(); document.body.classList.remove('dragging');
    blocks.querySelectorAll('.sym.drop').forEach(s => s.classList.remove('drop'));
    const t = document.elementFromPoint(e.clientX, e.clientY), sym = t && t.closest('.sym'), line = t && t.closest('#paperBlocks .line');
    if (!line || line === row) return;
    if (!line.querySelector(`.sym[data-id="${x}"]`)){
      const want = sym ? VARS[sym.dataset.id].plain : null, nx = VARS[x].plain;
      return app.say(want ? `This line gives ${nx}, not ${want}. Solve it for ${want} first: type that as the next line under it.` : `Drop it onto a ${nx} in another line.`, 'bad');
    }
    substituteRows(row, x, line);
  };
  document.addEventListener('pointermove', onMove);
  document.addEventListener('pointerup', onUp);

  // for tests and Watch: from / onto are an equation id (that block's last line), a line's text, or -1 (the newest that fits)
  function pick(which, test){
    const all = linesAll().filter(test);
    if (which === -1) return all.at(-1);
    if (EQS[which] || (app.law && which === app.law.id)) return all.filter(l => l.closest('.block').dataset.eq === which).at(-1);
    return all.filter(l => l.textContent.includes(which)).at(-1);
  }
  function subRows(x, from, onto){
    const f = pick(from, l => l.dataset.one === x);
    const o = f && pick(onto, l => l !== f && !!l.querySelector(`.sym[data-id="${x}"]`));
    if (!f || !o) throw new Error(`substitute: no line for ${x}`);
    return [f, o];
  }
  function substitute(x, from, onto){ const [f, o] = subRows(x, from, onto); substituteRows(f, x, o); }
  const lineSrcs = () => linesAll().map(l => l.dataset.src);
  // is a line like this (the same "x = …", or the same equation) on the paper? Spelling and order don't matter.
  function has(text){
    const E = parseEq(read(text)), one = E.lhs.t === 'var' ? E.lhs.id : '', z = zeros();
    return linesAll().some(l => (l.dataset.one || '') === one && sameAs(parseEq(l.dataset.src), E, z));
  }
  // "x = …" lines: the same x for the same values; other equations: the two sides' differences in a fixed ratio
  const sameAs = (A, B, z) => {
    try {
      // two "x = …" lines: their right sides agree wherever both are numbers (no solving needed)
      if (A.lhs.t === 'var'){
        const ids = [...new Set([...eqVars(A), ...eqVars(B)])], ok = [];
        for (let k = 0; k < 400 && ok.length < 4; k++){
          const env = randomEnv(ids, z), u = num(A.rhs, env), v = num(B.rhs, env);
          if (Number.isFinite(u) && Number.isFinite(v)) ok.push(close(u, v));
        }
        return ok.length >= 2 && ok.every(Boolean);
      }
      const ids = new Set([...eqVars(A), ...eqVars(B)]), rs = [];
      for (let k = 0; k < 3; k++){
        const env = randomEnv([...ids], z);
        rs.push(resid(A, env) / resid(B, env));
      }
      return rs.every(r => Number.isFinite(r) && r !== 0 && close(r, rs[0]));
    } catch { return false; }
  };
  const answered = id => !!blocks.querySelector(`.answer[data-id="${id}"]`);
  // Watch does a step itself, by the same moves a student makes
  function perform(st){
    if (st.do === 'add') return addEq(st.eq);
    if (st.do === 'type'){ const b = [...blocks.querySelectorAll('.block')].filter(b => [...b.querySelectorAll('.line')].some(l => l.textContent.includes(st.under))).at(-1); b.enter(st.line); return b; }
    if (st.do === 'sub') return substitute(st.x, st.from, st.onto);
    if (st.do === 'num') return [...blocks.querySelectorAll(`.line[data-one="${st.id}"] button.num`)].at(-1)?.click();
  }
  return { card, toggleSheet, addEq, substitute, subRows, lineSrcs, blocks, has, answered, perform, destroy(){ document.removeEventListener('pointermove', onMove); document.removeEventListener('pointerup', onUp); card.remove(); } };
}

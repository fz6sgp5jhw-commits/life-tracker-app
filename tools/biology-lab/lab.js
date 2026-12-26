// Biology Lab: the page around the 3D views. It keeps track of what is showing and writes the words beside it.
import { CELLS, MOLECULES } from './content.js';

const $ = (id) => document.getElementById(id);
const CELL_ORDER = ['animal', 'plant', 'membrane', 'mitochondrion', 'chloroplast', 'division'];
const isCell = (id) => id in CELLS;
const nameOf = (id) => (isCell(id) ? CELLS[id] : MOLECULES[id]).name;

// What is showing now. trail = the views you came from, for the Back button.
const now = { id: 'animal', step: -1, part: null, journey: -1 };
const trail = [];
const asked = new URLSearchParams(location.search);
const inLesson = asked.has('lesson');   // a small copy inside a chapter: no menus, and the chapter scrolls
document.documentElement.classList.toggle('lesson', inLesson);
let cells = null, molecules = null, names = true, spinning = false;

// ---------- small helpers ----------
function make(tag, text, cls) { const e = document.createElement(tag); if (text) e.textContent = text; if (cls) e.className = cls; return e; }
function button(text, does, cls) { const b = make('button', text, cls); b.type = 'button'; b.onclick = does; return b; }
function problem(text) { $('wait').textContent = text; $('wait').hidden = !text; }
const canDraw3D = () => { try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; } };
const NO_3D = 'This browser can’t show 3D right now. Close other tabs and reload, or try another browser. The words still work.';

// The steps for what is showing: a journey through the cell, or the view's own steps
function steps() {
  const v = isCell(now.id) ? CELLS[now.id] : MOLECULES[now.id];
  return now.journey >= 0 ? v.journeys[now.journey].steps : v.steps || [];
}

// ---------- drawing ----------
async function draw(fresh) {
  const cell = isCell(now.id);
  $('cells').hidden = !cell; $('mols').hidden = cell;
  $('names').hidden = !cell; $('spin').hidden = cell;
  if (!canDraw3D()) return problem(NO_3D);
  problem('');
  try {
    if (cell) {
      if (!cells) {
        problem('Loading the cell…');
        const { createCells } = await import('./cell.js');
        cells ||= createCells($('cells'), { onTap: tapPart, names: (id) => Object.fromEntries(Object.entries(CELLS[id].parts).map(([k, p]) => [k, p.n])) });
        cells.onMoment = (m) => { $('slide').value = m; };
        problem('');
        if (!isCell(now.id)) return;
        fresh = true;
      }
      cells.wake(true);
      if (fresh) cells.show(now.id);
      const s = steps()[now.step];
      if (now.id === 'division') { cells.moment(Math.max(0, now.step), fresh); if (!now.part) cells.repaint(null); }
      if (now.part) cells.pick(now.part);
      else if (s) cells.focus(now.id === 'division' ? null : s.on, now.journey >= 0 ? `j${now.journey}-${now.step}` : s.run || '');
      else cells.focus(null);
    } else {
      cells?.wake(false);
      if (!molecules) {
        problem('Loading the molecule…');
        const { createMolecules } = await import('./molecules.js');
        molecules ||= await createMolecules($('mols'));
        fresh = true;
      }
      if (fresh) { problem('Loading the molecule…'); spin(false); molecules.resize(); await molecules.show(now.id, now.step); } else molecules.step(now.step);
      problem('');
    }
  } catch (e) {
    console.warn(e);
    problem('This view didn’t load. Check your connection, then choose it again.');
  }
}

// ---------- the words ----------
function write() {
  const cell = isCell(now.id), v = cell ? CELLS[now.id] : MOLECULES[now.id], list = steps(), s = list[now.step], part = now.part && v.parts[now.part];
  const about = part || s || {};
  $('title').textContent = part ? part.n : s ? s.t : v.name;
  $('kicker').textContent = part || s ? (now.journey >= 0 ? v.journeys[now.journey].name : v.name) : '';
  $('text').textContent = part ? part.w : s ? s.w : v.intro;

  // step buttons
  const walking = list.length > 1 && !part && now.step >= 0;
  $('steps').hidden = !walking;
  $('count').textContent = walking ? `${now.step + 1} of ${list.length}` : '';
  $('prev').disabled = now.step <= 0 && !cell;
  $('next').disabled = now.step >= list.length - 1;
  $('slider').hidden = now.id !== 'division';

  // where to go next
  const links = $('links'); links.textContent = '';
  if (part) links.append(button('Show the whole view', () => tapPart(null)));
  if (!part && now.step < 0 && list.length) links.append(button('Start the steps', () => toStep(0), 'main'));
  if (!part && cell && v.journeys && now.journey < 0) v.journeys.forEach((j, i) => links.append(button(j.name, () => { now.journey = i; toStep(0); }, 'main')));
  if (now.journey >= 0 && !part) links.append(button('Leave the journey', () => { now.journey = -1; now.step = -1; draw(); write(); }));
  if (about.go && about.go !== now.id) links.append(button('Go inside: ' + nameOf(about.go), () => open(about.go)));
  if (about.mol && about.mol !== now.id) links.append(button('See the molecule: ' + nameOf(about.mol), () => open(about.mol)));
  const chapter = about.chap || v.chap;
  if (parent !== window && !inLesson) links.append(button('Read Chapter ' + chapter, () => parent.postMessage({ route: '#/biology/b1-c' + chapter }, location.origin)));

  // the colour key: for a molecule, what each colour is
  const key = $('key'); key.textContent = '';
  const swatch = (name, color, round) => { const row = make('span', name), dot = make('i', '', round && 'round'); dot.style.background = color; row.prepend(dot); key.append(row); };
  if (cell && s && s.dots && !part) s.dots.forEach(([name, color]) => swatch(name, color, true));   // what the moving dots are
  if (!cell) v.parts.forEach((p, i) => {
    if (s && s.on && !s.on.includes(i)) return;
    swatch(p.n, p.c);
  });

  // where the picture comes from
  const from = $('from'); from.textContent = '';
  if (cell) from.textContent = 'A drawing. Sizes and colors are chosen to be clear, not exact.';
  else if (v.small) from.textContent = 'A computed 3D shape. Colors are chosen to be clear.';
  else { const a = make('a', 'Protein Data Bank ' + v.file.toUpperCase()); a.href = 'https://www.rcsb.org/structure/' + v.file.toUpperCase(); a.target = '_blank'; a.rel = 'noopener'; from.append('A real measured structure: ', a, '. Colors are added.'); }

  $('back').hidden = !trail.length;
  if (trail.length) $('back').textContent = '◀ ' + nameOf(trail[trail.length - 1].id);
  $('pickCell').value = cell ? now.id : ''; $('pickMol').value = cell ? '' : now.id;
}

// ---------- moving around ----------
function go(id, step) {
  Object.assign(now, { id, step: step ?? (isCell(id) ? -1 : 0), part: null, journey: -1 });
  write(); draw(true); $('panel').scrollTop = 0;
}
function open(id) { trail.push({ ...now }); if (trail.length > 20) trail.shift(); go(id); }
function back() { const was = trail.pop(); if (!was) return; Object.assign(now, was); write(); draw(true); }
function toStep(i) {
  const list = steps();
  if (i < 0 && isCell(now.id)) { now.step = -1; now.journey = -1; } else now.step = Math.max(0, Math.min(list.length - 1, i));
  now.part = null; write(); draw();
}
function tapPart(key) {
  if (key && !CELLS[now.id].parts[key]) return;
  now.part = key && key !== now.part ? key : null;
  write(); draw();
}
function spin(on) { spinning = on; molecules?.spin(on); $('spin').setAttribute('aria-pressed', on); }

// ---------- the page ----------
function fill(select, first, groups) {
  const o = make('option', first); o.value = ''; o.disabled = true; select.append(o);
  for (const [label, ids] of groups) { const g = document.createElement('optgroup'); g.label = label; ids.forEach((id) => { const x = make('option', nameOf(id)); x.value = id; g.append(x); }); select.append(g); }
}
const chapters = [...new Set(Object.values(MOLECULES).map((m) => m.chap))].sort((a, b) => a - b);
fill($('pickCell'), 'Cells', [['Whole cells', CELL_ORDER.slice(0, 2)], ['Close up', CELL_ORDER.slice(2)]]);
fill($('pickMol'), 'Molecules', chapters.map((c) => ['Chapter ' + c, Object.keys(MOLECULES).filter((id) => MOLECULES[id].chap === c)]));
$('pickCell').onchange = (e) => open(e.target.value);
$('pickMol').onchange = (e) => open(e.target.value);
$('back').onclick = back;
$('prev').onclick = () => toStep(now.step - 1);
$('next').onclick = () => toStep(now.step + 1);
$('zin').onclick = () => (isCell(now.id) ? cells : molecules)?.zoom(1.25);
$('zout').onclick = () => (isCell(now.id) ? cells : molecules)?.zoom(0.8);
$('reset').onclick = () => (isCell(now.id) ? cells?.reset() : molecules?.reset(now.step));
$('names').onclick = () => { names = !names; cells?.names(names); $('names').setAttribute('aria-pressed', names); };
$('spin').onclick = () => spin(!spinning);
$('slide').oninput = (e) => {   // dragging the slider moves the cell by hand; the words follow the nearest step
  const at = +e.target.value; cells?.moment(at, true);
  const near = Math.round(at); if (near !== now.step || now.part) { now.part = null; now.step = near; write(); }
};
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => draw(false));
addEventListener('resize', () => { if (!isCell(now.id)) molecules?.resize(); });
document.addEventListener('visibilitychange', () => { if (cells && isCell(now.id)) cells.wake(!document.hidden); });

// In a lesson, a swipe up or down belongs to the page. 3Dmol would keep it, so its hold on one finger is taken away;
// the mouse wheel scrolls the page too.
if (inLesson) {
  const stage = $('stage');
  for (const kind of ['touchstart', 'touchmove']) stage.addEventListener(kind, (e) => { if (e.touches.length === 1) e.preventDefault = () => {}; }, { capture: true, passive: true });
  stage.addEventListener('touchcancel', () => { if (molecules) molecules.viewer.isDragging = false; });
  stage.addEventListener('wheel', (e) => { if (!e.ctrlKey) e.stopPropagation(); }, { capture: true, passive: true });
}

// A lesson opens a view with ?see=membrane, a step with &step=2, and a cell's journey with &journey=1
const see = asked.get('see');
const known = see && (Object.hasOwn(CELLS, see) || Object.hasOwn(MOLECULES, see));
const step = parseInt(asked.get('step'), 10);
go(known ? see : 'animal', known && step > 0 ? Math.min(step, (isCell(see) ? CELLS[see] : MOLECULES[see]).steps?.length || 0) - 1 : undefined);
const journey = parseInt(asked.get('journey'), 10) - 1;
if (known && CELLS[see]?.journeys?.[journey]) { now.journey = journey; toStep(0); }

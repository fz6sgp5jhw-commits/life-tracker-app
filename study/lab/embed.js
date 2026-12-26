// Library page viewers: a molecule, a reaction or a mechanism, drawn right beside the words.
// The chemistry is Molecule Lab's own (T8, one engine): predict.js, the mechanism viewer, its steps (mech-options.js)
// and its rules are loaded from tools/molecule-lab/. This file only finds the lines in a lesson and draws the boxes
// around them. Nothing here works a product out by hand.
//
// A Book line becomes a placeholder (build_reader.py), and the page calls mount(el) on it:
//   *Molecule:* SMILES | label            data-k="mol"
//   *Reaction:* SMILES >> reagent | name  data-k="rx"    start → reagent → major product
//   *Mechanism:* SMILES >> reagent | name  data-k="mech"  the arrows, one frame at a time
// Two more draw exactly what the Book line says, for chemistry the engine doesn't cover (alkynes, dienes,
// Diels-Alder). Nothing is predicted, so those lines are checked by hand against the course key:
//   *Scheme:* SMILES >> reagent >> SMILES ... | name          data-k="scheme"  a route, any number of steps
//   *Arrows:* frame => frame <=> frame | name                 data-k="arrows"  curved arrows on each frame
//     frame = SMILES {arrows} @ coordinates     atoms are named by their SMILES atom maps, [CH:1]
//     1>2 atom to atom · 1-2>3 from the bond · 1>2+3 to where a new bond forms · ~> fishhook · ^ bends it the
//     other way · lp1@90 draws a lone pair (at that angle) · @ 1:x,y 2:x,y=label places atoms (a bond is 1 long)
//     and labels them · a drawn hydrogen is a placed [CH3:n] labelled H
// Libraries load only when a step needs one, at pinned versions from jsDelivr.

import { ocl, resources, mol3d, LAB, addViewerStyles } from './load.js';

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const KIND_NAME = { mol: 'Molecule', rx: 'Reaction', mech: 'Mechanism', scheme: 'Route', arrows: 'Arrows', setup: 'Set-up', lab: 'In 3D' };

// ---------- loading, once each, only when asked ----------
let engineP;
const json = (f) => fetch(LAB + 'data/' + f).then((r) => { if (!r.ok) throw new Error(f + ' ' + r.status); return r.json(); });
// T8: the engine and its rules are Molecule Lab's own files, not a copy, so a lesson and the Lab can't disagree
const engine = () => (engineP ||= Promise.all([
  import(LAB + 'predict.js'), import(LAB + 'reagents.js'), import(LAB + 'mech-view.js'), import(LAB + 'mech-templates.js'), import(LAB + 'mech-options.js'),
  json('rules.json'), json('reagents.json'), json('mech-text.json'), json('additions.json'),
]).then(([P, R, V, T, O, rules, cat, texts, additions]) => ({ P, R, V, T, O, texts, data: { rules, cat, additions } })));

// ---------- folding: a viewer you closed stays closed (expertise reversal) ----------
const FOLD = 'learn:lv-fold';
const folded = () => { try { return JSON.parse(localStorage.getItem(FOLD)) || []; } catch { return []; } };
function setFold(key, on){
  try {
    const all = folded().filter((k) => k !== key);
    if (on) all.push(key);
    localStorage.setItem(FOLD, JSON.stringify(all.slice(-200)));
  } catch {}
}

// ---------- small helpers ----------
// noCIP: a racemic product is drawn as one hand only, so an R/S label on it would mislead; a question's
// figure shows no labels either, as on paper (an E/Z letter would answer a naming question)
function svgOf(OCL, mol, w = 300, h = 180, noCIP = false){
  const c = mol.getCompactCopy();
  let svg = '';
  try {
    svg = c.toSVG(w, h, 'lv' + Math.random().toString(36).slice(2, 8),
      { autoCrop: true, autoCropMargin: 12, strokeWidth: 1.3, factorTextSize: 1.05, suppressChiralText: true, suppressESR: true, suppressCIPParity: noCIP, noStereoProblem: noCIP });
  } catch (e) { console.warn(e); }
  return svg.replace(/ width="[^"]*" height="[^"]*"/, '');
}
// A typed structure with no E/Z given is drawn as a plain double bond (as on paper), not a crossed one
function plainDoubles(OCL, m){
  for (let b = 0; b < m.getAllBonds(); b++) if (m.getBondType(b) === OCL.Molecule.cBondTypeCross) m.setBondType(b, OCL.Molecule.cBondTypeDouble);
  return m;
}
function fromSmiles(OCL, smi){
  const m = OCL.Molecule.fromSmiles(smi);
  if (!m.getAllAtoms()) throw new Error('empty');
  m.inventCoordinates();
  return m;
}
// 3D background: the page's panel colour, or black inside the mechanism's black stage
const theme = (box) => (box && box.closest('.mv-stage') ? '#000000' : getComputedStyle(document.documentElement).getPropertyValue('--panel').trim() || '#ffffff');

// A 3D model in box (computed: OpenChemLib conformer, then MMFF94s+, as in Molecule Lab)
async function show3d(OCL, mol, box, note){
  box.hidden = false;
  box.innerHTML = '<div class="lv-3dview" role="img" aria-label="3D model"></div><p class="lv-note">Loading the 3D model…</p>';
  try {
    const [$3D] = await Promise.all([mol3d(), resources(OCL)]);
    const conf = new OCL.ConformerGenerator(42).getOneConformerAsMolecule(mol.getCompactCopy());
    if (!conf) throw new Error('no conformer');
    try { new OCL.ForceFieldMMFF94(conf, 'MMFF94s+').minimise({ maxIts: 4000 }); } catch {}
    const view = box.querySelector('.lv-3dview');
    const v = $3D.createViewer(view, { backgroundColor: theme(box), antialias: true });
    v.addModel(conf.toMolfile(), 'sdf');
    v.setStyle({}, { stick: { radius: 0.14, colorscheme: 'Jmol' }, sphere: { scale: 0.26, colorscheme: 'Jmol' } });
    v.zoomTo(); v.zoom(0.9); v.render();
    box.querySelector('.lv-note').textContent = note || 'Drag to turn it. A computed shape (OpenChemLib conformer, MMFF94s+).';
    // Visible zoom buttons: scroll and pinch gestures fight with scrolling the page
    const zoomBar = document.createElement('div');
    zoomBar.className = 'lv-zoom';
    zoomBar.innerHTML = '<button type="button" class="lv-btn" aria-label="Zoom in">+</button>'
      + '<button type="button" class="lv-btn" aria-label="Zoom out">−</button>'
      + '<button type="button" class="lv-btn">Reset</button>';
    const [zin, zout, zreset] = zoomBar.querySelectorAll('button');
    zin.onclick = () => { v.zoom(1.25, 150); v.render(); };
    zout.onclick = () => { v.zoom(0.8, 150); v.render(); };
    zreset.onclick = () => { v.zoomTo(); v.zoom(0.9); v.render(); };
    view.after(zoomBar);
    box._v = v;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const recolour = () => { if (box.isConnected){ v.setBackgroundColor(theme(box)); v.render(); } };
    mq.addEventListener('change', recolour);
    box.closest('.lv').addEventListener('lv:back', () => { v.resize(); recolour(); });
  } catch (e) {
    console.warn(e);
    box.innerHTML = '<p class="lv-note">No 3D model could be built for this structure.</p>';
  }
}

// ---------- the engine, run once per viewer ----------
async function runEngine(smi, rx){
  const [OCL, E] = await Promise.all([ocl(), engine()]);
  await resources(OCL);
  let mol;
  try { mol = fromSmiles(OCL, smi); } catch { throw new Shown(`I couldn't read the structure “${smi}”.`); }
  const R = E.R;
  let step = { reagent: R.findReagent(E.data.cat, rx), light: false, peroxide: false, heat: false, solvent: null };
  if (!step.reagent){
    // "1) BH3·THF 2) H2O2": two numbered parts of one reagent count as one step, as in the Lab
    const seq = R.parseSequence(E.data.cat, rx);
    const ps = seq && seq.steps && seq.steps.length === 1 ? seq.steps[0] : R.parseStep(E.data.cat, rx);
    if (ps.error) throw new Shown(`“${rx}” isn't in Molecule Lab's reagent list (${ps.error}).`);
    step = ps;
  }
  const r = step.reagent;
  let res = E.P.predict(OCL, mol, r, { solvent: step.solvent || r.solvent || null, heat: !!step.heat, light: !!step.light, peroxide: !!step.peroxide, cold: !!step.cold, eq: step.eq ?? null }, E.data);
  const lit = (E.P.LAMPS || Object.keys(res.pathways || {})).filter((pw) => res.pathways && res.pathways[pw] && res.pathways[pw].lamp !== 'none' && res.pathways[pw].products.length);
  const pw = lit.find((q) => res.pathways[q].lamp === 'major') || lit[0];
  const solvent = step.solvent || r.solvent || null;
  // TsCl/MsCl alone: step 1 of two, the activated alcohol is the product
  if (!pw && res.activation && res.site) return { OCL, E, mol, r, res, pw: 'activation', out: null, p: res.activation.product, others: 0, solvent };
  if (!pw){
    const why = [...(res.reasons || []), ...(res.notCovered && !(res.reasons || []).includes(res.notCovered) ? [res.notCovered] : [])].map((k) => E.data.rules.reasons[k] || E.data.additions.reasons[k] || k).join(' ');
    throw new Shown(`Molecule Lab's engine doesn't cover this reaction${why ? ': ' + why : '.'}`);
  }
  const out = res.pathways[pw];
  const p = out.products.find((x) => x.rank === 'major') || out.products[0];
  const others = lit.reduce((n, q) => n + res.pathways[q].products.length, 0) - 1;
  // acetylide + alkyl halide (pisystems.js): the engine ran SN2/E2 on the halide with the acetylide as the reagent
  if (res.input) return { OCL, E, mol, sub: res.input, r: res.reagent, res, pw, out, p, others, solvent: res.reagent.solvent || solvent };
  return { OCL, E, mol, r, res, pw, out, p, others, solvent };
}
class Shown extends Error {}

const STEREO_NOTE = (run) => (run.pw === 'Addition' && run.res.addition ? run.E.O.addStereo(run.p, run.res.addition, run.out) : '');

const productPic = (run) => svgOf(run.OCL, run.p.mol, 260, 160, ['racemic', 'mixture'].includes(run.p.stereo));
// The words and 3D button under a product; withPic adds the drawing too (the mechanism's last step)
function productCard(run, cap, withPic = true){
  const { OCL, p } = run;
  const box = document.createElement('div');
  box.className = 'lv-product';
  box.innerHTML = (withPic ? `<div class="lv-pic">${productPic(run)}</div>` : '')
    + `<p class="lv-note">${cap && withPic ? `<b>${esc(cap)}</b>. ` : ''}${esc(STEREO_NOTE(run))}${run.others > 0 ? ` (${run.others} other product${run.others > 1 ? 's form' : ' forms'} in smaller amounts.)` : ''}</p>`
    + '<div class="lv-tools"><button type="button" class="lv-btn lv-3dbtn">Product in 3D</button></div><div class="lv-3d" hidden></div>';
  wire3d(OCL, p.mol, box, p.stereo === 'racemic'
    ? 'Drag to turn it. It forms racemic, so only one of the two mirror images is shown. A computed shape (OpenChemLib, MMFF94s+).' : '');
  return box;
}
function wire3d(OCL, mol, scope, note){
  const b = scope.querySelector('.lv-3dbtn'), box = scope.querySelector('.lv-3d');
  let built = false;
  b.onclick = () => {
    if (!box.hidden){ box.hidden = true; b.setAttribute('aria-pressed', 'false'); return; }
    b.setAttribute('aria-pressed', 'true');
    if (built){ box.hidden = false; if (box._v){ box._v.resize(); box._v.render(); } return; }
    built = true;
    show3d(OCL, mol, box, note);
  };
}

// ---------- Scheme and Arrows: drawn as written, never predicted ----------
function readFrame(OCL, text){
  const [, smi, arrows, coords] = text.match(/^(\S+)(?:\s+\{([^}]*)\})?(?:\s+@\s+(.+))?$/) || [];
  if (!smi) throw new Shown(`I couldn't read “${text}”.`);
  let m;
  try { m = fromSmiles(OCL, smi); } catch { throw new Shown(`I couldn't read the structure “${smi}”.`); }
  if (coords){
    plainDoubles(OCL, m);
    const at = {};
    for (let a = 0; a < m.getAllAtoms(); a++) at[m.getAtomMapNo(a)] = a;
    for (const c of coords.trim().split(/\s+/)){
      const [, n, x, y, label] = c.match(/^(\d+):(-?[\d.]+),(-?[\d.]+)(?:=(.+))?$/) || [];
      if (at[n] === undefined) throw new Shown(`Atom ${n || c} isn't in the structure.`);
      m.setAtomX(at[n], x * 24); m.setAtomY(at[n], y * 24);
      // a label is the whole atom as drawn, so no charge or electron dot of its own beside it
      if (label){ m.setAtomCharge(at[n], 0); m.setAtomRadical(at[n], 0); m.setAtomCustomLabel(at[n], label); }
    }
  }
  return { m, arrows: (arrows || '').split(';').map((s) => s.trim()).filter(Boolean) };
}
function arrowSvg(OCL, f, id, w = 300, h = 210){
  // the atom maps are only names for the arrows: note them, then draw without them
  f.m.ensureHelperArrays(OCL.Molecule.cHelperNeighbours);
  const name = {};
  for (let a = 0; a < f.m.getAllAtoms(); a++){ name[a] = f.m.getAtomMapNo(a); f.m.setAtomMapNo(a, 0, false); }
  const clean = f.m.toSVG(w, h, id, { autoCrop: true, autoCropMargin: 34, strokeWidth: 1.3, factorTextSize: 1.05,
    suppressChiralText: true, suppressESR: true, suppressCIPParity: true, noStereoProblem: true }).replace(/ width="[^"]*" height="[^"]*"/, '');
  const pos = {}, all = [];
  for (const c of clean.matchAll(/:Atom:(\d+)"[^>]*? cx="([-\d.]+)" cy="([-\d.]+)"/g)){
    const p = { x: +c[2], y: +c[3] };
    all.push(p);
    if (name[c[1]]) pos[name[c[1]]] = p;
  }
  const mid = { x: all.reduce((t, p) => t + p.x, 0) / all.length, y: all.reduce((t, p) => t + p.y, 0) / all.length };
  const point = (s) => {
    const n = s.split(/[-+]/).map((k) => { if (!pos[k]) throw new Shown(`Arrow atom ${k} isn't in the structure.`); return pos[k]; });
    return { x: n.reduce((t, p) => t + p.x, 0) / n.length, y: n.reduce((t, p) => t + p.y, 0) / n.length, atom: n.length === 1 };
  };
  let over = '';
  for (const item of f.arrows){
    const lp = item.match(/^lp(\d+)(?:@(-?\d+))?$/);
    if (lp){
      const p = point(lp[1]), ang = lp[2] === undefined ? Math.atan2(p.y - mid.y, p.x - mid.x) : lp[2] * Math.PI / 180;
      const x = p.x + 13 * Math.cos(ang), y = p.y + 13 * Math.sin(ang), dx = -Math.sin(ang) * 3, dy = Math.cos(ang) * 3;
      over += `<circle cx="${x + dx}" cy="${y + dy}" r="1.7"/><circle cx="${x - dx}" cy="${y - dy}" r="1.7"/>`;
      continue;
    }
    const [, from, fish, to, flip] = item.match(/^([\d+-]+)(~?)>([\d+-]+)(\^?)$/) || [];
    if (!from) throw new Shown(`I couldn't read the arrow “${item}”.`);
    const A = point(from), B = point(to), dx = B.x - A.x, dy = B.y - A.y, d = Math.hypot(dx, dy) || 1;
    // bend away from the middle of the drawing, unless ^ says otherwise
    const bow = Math.max(13, d * 0.42);
    let nx = -dy / d, ny = dx / d;
    const mx = (A.x + B.x) / 2, my = (A.y + B.y) / 2;
    if (nx * (mx - mid.x) + ny * (my - mid.y) < 0){ nx = -nx; ny = -ny; }
    if (flip){ nx = -nx; ny = -ny; }
    const C = { x: mx + nx * bow, y: my + ny * bow };
    const pull = (P, r) => { const ex = C.x - P.x, ey = C.y - P.y, e = Math.hypot(ex, ey) || 1; return { x: P.x + ex / e * r, y: P.y + ey / e * r }; };
    const S = pull(A, A.atom ? 9 : 3), T = pull(B, B.atom ? 10 : 3);
    const t = Math.atan2(T.y - C.y, T.x - C.x), head = (s) => `${(T.x - 7 * Math.cos(t + s)).toFixed(1)},${(T.y - 7 * Math.sin(t + s)).toFixed(1)}`;
    over += `<path d="M${S.x.toFixed(1)},${S.y.toFixed(1)} Q${C.x.toFixed(1)},${C.y.toFixed(1)} ${T.x.toFixed(1)},${T.y.toFixed(1)}" fill="none" stroke-width="1.7"/>`
      + `<path d="M${head(0.45)} L${T.x.toFixed(1)},${T.y.toFixed(1)}${fish ? '' : ' L' + head(-0.45)}" fill="none" stroke-width="1.7" stroke-linecap="round"/>`;
  }
  return clean.replace('</svg>', `<g class="lv-arrows">${over}</g></svg>`);
}

const VIEWS = {
  async scheme(body, { smi }){
    const OCL = await ocl();
    const parts = smi.split('>>').map((s) => s.trim());
    let html = '';
    parts.forEach((t, i) => {
      if (i % 2){ html += `<div class="lv-arrow"><span>${esc(t)}</span><i aria-hidden="true">→</i></div>`; return; }
      let m;
      try { m = fromSmiles(OCL, t); } catch { throw new Shown(`I couldn't read the structure “${t}”.`); }
      html += `<div class="lv-pic">${svgOf(OCL, plainDoubles(OCL, m), 240, 150, true)}</div>`;
    });
    body.innerHTML = `<div class="lv-scheme">${html}</div>`;
  },
  async setup(body, { smi }){
    const m = await import('./setup.js');
    try { m.render(body, smi); } catch (e) { throw new Shown(e.message || 'I could not draw this set-up.'); }
  },
  // A small Biology Lab inside the lesson. smi is the address of the view, such as see=membrane&step=3
  async lab(body, { smi, cap }){
    const tool = window.HUB?.modules?.['biology-lab'];
    if (!tool || /claude\.ai|claudeusercontent/.test(location.hostname)) throw new Shown('The 3D view opens in the app.');
    const frame = document.createElement('iframe');
    frame.className = 'lv-lab'; frame.title = cap || 'A 3D view';
    frame.onload = () => {
      // The frame is as tall as what is in it, so the lesson has one scrollbar, not two
      const page = frame.contentDocument?.body;
      if (page) new ResizeObserver(() => { if (page.offsetHeight) frame.style.height = page.offsetHeight + 'px'; }).observe(page);
    };
    body.textContent = ''; body.appendChild(frame);
    // Loaded only when you scroll near it: a chapter can hold a few, and each one is real work for a phone
    const near = new IntersectionObserver((seen) => {
      if (!seen.some((s) => s.isIntersecting)) return;
      near.disconnect(); frame.src = encodeURI(tool.url) + '?' + smi + '&lesson=1';
    }, { rootMargin: '300px' });
    near.observe(frame);
  },
  async arrows(body, { smi }){
    const OCL = await ocl();
    const parts = smi.split(/\s+(=>|<=>)\s+/);
    const uid = 'la' + Math.random().toString(36).slice(2, 8);
    body.innerHTML = `<div class="lv-scheme">${parts.map((t, i) => (i % 2
      ? `<div class="lv-arrow"><i aria-hidden="true">${t === '=>' ? '→' : '↔'}</i></div>`
      : `<div class="lv-pic">${arrowSvg(OCL, readFrame(OCL, t.trim()), uid + i)}</div>`)).join('')}</div>`;
  },
  async mol(body, { smi }){
    const OCL = await ocl();
    let m;
    try { m = fromSmiles(OCL, smi); } catch { throw new Shown(`I couldn't read the structure “${smi}”.`); }
    body.innerHTML = `<div class="lv-pic">${svgOf(OCL, plainDoubles(OCL, m.getCompactCopy()), 300, 180, !!body.closest('.qfig, .nocip'))}</div>`
      + '<div class="lv-tools"><button type="button" class="lv-btn lv-3dbtn">3D</button></div><div class="lv-3d" hidden></div>';
    wire3d(OCL, m, body, '');
  },
  async rx(body, { smi, rx, cap }){
    const run = await runEngine(smi, rx);
    body.innerHTML = `<div class="lv-rxrow"><div class="lv-pic">${svgOf(run.OCL, run.mol, 220, 150)}</div>`
      + `<div class="lv-arrow"><span>${esc(run.r.label)}</span><i aria-hidden="true">→</i></div><div class="lv-pic">${productPic(run)}</div></div>`;
    body.appendChild(productCard(run, cap, false));
  },
  async mech(body, { smi, rx, cap }){
    const run = await runEngine(smi, rx);
    const T = run.E.T, sne = !!(run.res.site && (T.TEMPLATES[run.pw] || run.pw === 'activation'));
    const tplOk = run.pw === 'Addition' ? run.res.addition && T.ADD_TEMPLATES[run.res.addition.template] : sne;
    if (!tplOk){
      await VIEWS.rx(body, { smi, rx, cap });
      body.insertAdjacentHTML('beforeend', `<p class="lv-note">The step-by-step arrows for ${esc(run.pw)} aren't in the lesson viewer yet; this shows the product.</p>`);
      return;
    }
    body.innerHTML = '<div class="lv-mech"></div>';
    const host = body.querySelector('.lv-mech');
    const name = Promise.resolve(cap || 'the product'), card = () => productCard(run, cap);
    const { O, texts, data } = run.E;
    const screen = { productName: name, resultCard: card };
    const o = run.pw === 'Addition' ? O.additionOptions(run, texts, screen)
      : run.pw === 'activation' ? O.activationOptions(run, texts, screen) : O.mechOptions(run, texts, data.cat, screen);
    if (run.res.intro) o.intro = run.res.intro;
    try { run.E.V.openMechanism(host, o); } catch (e) {
      if (run.pw === 'Addition') throw e;
      // a substitution/elimination case the viewer can't draw: the product, as before
      console.warn(e);
      await VIEWS.rx(body, { smi, rx, cap });
      body.insertAdjacentHTML('beforeend', `<p class="lv-note">The step-by-step arrows for this ${esc(run.pw)} couldn't be drawn here; this shows the product.</p>`);
    }
  },
};

// ---------- the one entry point ----------
export function mount(el){
  addViewerStyles(document.head);   // the mechanism viewer's look is in its own file, loaded with the first viewer
  const k = el.dataset.k, smi = el.dataset.smi || '', rx = el.dataset.rx || '', cap = el.dataset.cap || '';
  const key = [k, smi, rx].join('|');
  const view = VIEWS[k];
  el.classList.add('lv-live');
  // Open in Lab: a molecule or reaction goes to the Lab to be explored. Never on a question's figure: the Lab names
  // a molecule and shows its R/S and E/Z, which would give away the answer the figure is there to ask for.
  const labTarget = ['mol', 'rx', 'mech'].includes(k) && !el.closest('.qfig') ? '#/lab/' + encodeURIComponent(smi) + (rx ? '/' + encodeURIComponent(rx) : '') : '';
  el.innerHTML = `<div class="lv-head"><span class="lv-kind">${esc(KIND_NAME[k] || 'Viewer')}</span>`
    + `<span class="lv-title">${esc(cap || (rx ? rx : ''))}</span>`
    + (labTarget ? `<a class="lv-btn lv-labbtn" href="${esc(labTarget)}" title="Open this in the Lab">Open in Lab</a>` : '')
    + '<button type="button" class="lv-btn lv-fold" aria-expanded="true">Hide</button></div><div class="lv-body"><p class="lv-note">Drawing…</p></div>';
  const body = el.querySelector('.lv-body'), btn = el.querySelector('.lv-fold');
  let started = false;
  const open = (on) => {
    body.hidden = !on; el.classList.toggle('lv-shut', !on);
    btn.textContent = on ? 'Hide' : 'Show'; btn.setAttribute('aria-expanded', String(on));
    if (on && !started){
      started = true;
      if (!view){ body.innerHTML = '<p class="lv-note">Unknown viewer.</p>'; return; }
      view(body, { smi, rx, cap }).catch((e) => {
        if (!(e instanceof Shown)) console.error(e);
        body.innerHTML = `<p class="lv-note lv-bad">${esc(e instanceof Shown ? e.message : "This viewer couldn't load here. The words around it still hold.")}</p>`;
      });
    }
  };
  btn.onclick = () => { const on = body.hidden; setFold(key, !on); open(on); };
  open(!folded().includes(key));
}

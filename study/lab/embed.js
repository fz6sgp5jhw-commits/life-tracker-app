// Library page viewers: a molecule, a reaction or a mechanism, drawn right beside the words.
// Parts taken from Molecule Lab (commit a54e3ed): the reaction engine (predict.js and the files it
// imports), the mechanism viewer (mech-view.js, mech-templates.js, density.js, mech-place.js) and its
// texts. This file is the glue that Molecule Lab's Reactions window used to be, cut down to what a
// lesson needs. Chemistry still comes only from the engine; nothing here works a product out by hand.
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

import { ocl, resources, mol3d, HERE, addViewerStyles } from './load.js';

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const CLS_TEXT = { methyl: 'methyl', 1: '1°', 2: '2°', 3: '3°', vinyl: 'vinyl', aryl: 'aryl' };
const RAD_CLS = ['methyl', '1°', '2°', '3°', '3°'];
const X2 = { Br: 'Br₂', Cl: 'Cl₂', I: 'I₂', F: 'F₂' };
const KIND_NAME = { mol: 'Molecule', rx: 'Reaction', mech: 'Mechanism', scheme: 'Route', arrows: 'Arrows', setup: 'Set-up' };

// ---------- loading, once each, only when asked ----------
let engineP;
const json = (f) => fetch(HERE + 'data/' + f).then((r) => { if (!r.ok) throw new Error(f + ' ' + r.status); return r.json(); });
const engine = () => (engineP ||= Promise.all([
  import('./predict.js'), import('./reagents.js'), import('./mech-view.js'), import('./mech-templates.js'), import('./reactivity.js'),
  json('rules.json'), json('reagents.json'), json('mech-text.json'), json('additions.json'),
]).then(([P, R, V, T, A, rules, cat, texts, additions]) => ({ P, R, V, T, A, texts, data: { rules, cat, additions } })));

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

// ---------- from Molecule Lab reactions-ui.js (additionOptions, trimShow, addStereo), unchanged but for its inputs ----------
function additionOptions(OCL, texts, res, r, p, out, productName, resultCard){
  const a = res.addition, entry = ENG.T.ADD_TEMPLATES[a.template];
  const m = res.subMol.getCompactCopy(); m.ensureHelperArrays(OCL.Molecule.cHelperRings);
  const carbons = (x) => { let n = 0; for (let i = 0; i < m.getConnAtoms(x); i++) if (m.getAtomicNo(m.getConnAtom(x, i)) === 6) n++; return n; };
  const [x, y] = out.alkene || [];
  const other = (q) => (q === x ? y : x);
  const flags = { ...(entry.flags || {}), major: p.rank === 'major', multi: out.alkenes > 1 };
  const notes = res.reasons || [];
  flags.tie = ['markovnikov_tie', 'boron_tie', 'epoxide_tie', 'epoxide_acid_mixed', 'alkyne_hx_tie', 'alkyne_two_ketones'].some((k) => notes.includes(k));
  const roles = {};
  const X = r.x || (r.nu && r.nu.smiles) || 'Br';
  const tokens = {}, virt = {};
  const vars = { Reagent: r.label, X, Xm: X + '⁻', X2: X2[X] || X + '₂', rank: p.rank || '', via: p.via || '', cat: 'metal' };
  const cls = (q) => CLS_TEXT[Math.min(3, carbons(q))] || `${carbons(q)}°`;
  const meter = (q) => Math.max(1, Math.min(4, carbons(q) + 1)); // 1° → 2 … 3° → 4 (schematic)
  const t = entry.t, tpl = a.template;
  if (tpl === 'addHX' || tpl === 'hydration'){
    roles.a = p.protonated; roles.b = other(p.protonated); roles.ca = roles.b; roles.c = p.centre ?? roles.b;
    if (['H', 'alkyl', 'ring'].includes(p.shift)){ flags.shift = true; flags['shift' + { H: 'H', alkyl: 'Alkyl', ring: 'Ring' }[p.shift]] = true; roles.n = p.centre; roles.g = p.group ?? null; }
    flags.canShift = (out.cations || []).some((c) => ['H', 'alkyl', 'ring'].includes(c.shift));
    const water = !!flags.water;
    virt.e = { atom: 'H' };
    virt.ex = water ? { atom: 'O', rest: 'H₂' } : { atom: X };
    virt.nu = water ? { atom: 'O', rest: 'H₂' } : { atom: X };
    Object.assign(tokens, { exDelta: water ? '' : 'δ−', exBound: water ? '+' : '', exFree: water ? '' : '−', nu: water ? '' : '−', nuAfter: water ? '+' : '', nuRestOx: 'H₂', nuRestR: 'H', c0: meter(roles.b), c1: p.cationCarbons ? Math.max(1, Math.min(4, p.cationCarbons + 1)) : meter(roles.c) });
    Object.assign(vars, { Nu: water ? 'H₂O' : X + '⁻', exGone: water ? 'H₂O' : X + '⁻', cation: cls(roles.b), cation2: p.cationCarbons ? CLS_TEXT[p.cationCarbons] || `${p.cationCarbons}°` : cls(roles.c) });
  } else if (tpl === 'halonium' || tpl === 'halohydrin'){
    roles.b = p.attack ?? y; roles.a = other(roles.b); roles.ca = roles.b;
    const water = !!flags.water;
    virt.e = { atom: X }; virt.ex = { atom: X };
    virt.nu = water ? { atom: 'O', rest: 'H₂' } : { atom: X };
    Object.assign(tokens, { nu: water ? '' : '−', nuAfter: water ? '+' : '', nuDelta: water ? 'δ+' : 'δ−', nuRestOx: 'H₂', nuRestR: 'H' });
    vars.Nu = water ? 'H₂O' : X + '⁻';
  } else if (tpl === 'hbrRadical'){
    roles.a = p.brOn; roles.b = p.centre; roles.ca = roles.b;
    virt.i1 = { atom: 'RO' }; virt.i2 = { atom: 'OR' }; virt.e = { atom: 'H' }; virt.ex = { atom: 'Br' }; virt.w1 = { atom: 'H' }; virt.w2 = { atom: 'Br' };
    tokens.c0 = meter(roles.b); vars.radical = cls(roles.b);
  } else if (tpl === 'radicalHalogenation'){
    roles.a = p.centre; roles.ca = p.centre;
    virt.e = { atom: 'H' }; for (const k of ['i1', 'i2', 'w1', 'w2']) virt[k] = { atom: X };
    flags.quizH = a.regio === 'weakest-ch' && p.rank === 'major';
    tokens.c0 = Math.max(1, Math.min(4, (p.radicalClass ?? 1) + 1)); vars.radical = RAD_CLS[p.radicalClass ?? 1];
  } else if ((tpl === 'hydroboration' || tpl === 'hydroborationBorane')){
    roles.a = p.regio ?? x; roles.b = other(roles.a); roles.ca = roles.a;
    virt.e = { atom: 'BH₂' }; virt.ex = { atom: 'H' };
  } else if (tpl === 'hydrogenation' || tpl === 'epoxidation' || tpl === 'ozonolysis'){
    roles.a = x; roles.b = y; roles.ca = x;
    if (tpl === 'hydrogenation'){ virt.e = { atom: 'H' }; virt.ex = { atom: 'H' }; tokens.cat = 'metal surface'; }
    if (tpl === 'epoxidation'){ virt.e = { atom: 'O' }; virt.ex = { atom: 'O' }; virt.e2 = { atom: 'C', rest: '(R)' }; virt.e3 = { atom: 'O' }; virt.e4 = { atom: 'H' }; }
    if (tpl === 'ozonolysis'){ virt.e = { atom: 'O' }; virt.ex = { atom: 'O' }; }
  } else if (tpl === 'dihydroxylation' || tpl === 'dihydroxylationMn'){
    roles.a = x; roles.b = y; roles.ca = x;
    const mn = !!flags.mn;
    virt.e = { atom: 'O' }; virt.ex = { atom: 'O' }; virt.e2 = { atom: mn ? 'Mn' : 'Os', rest: 'O₂' };
    tokens.metalCharge = mn ? '−' : '';
    vars.Metal = mn ? 'Mn' : 'Os';
  } else if (tpl === 'oxymercuration'){
    roles.b = p.centre; roles.a = p.protonated; roles.ca = roles.b;
    virt.e = { atom: 'Hg', rest: 'OAc' }; virt.ex = { atom: 'OAc' }; virt.nu = { atom: 'O', rest: 'H₂' };
    Object.assign(vars, { X: 'HgOAc', Nu: 'H₂O' });
  } else if (tpl === 'allylic'){
    roles.a = p.centre; roles.ca = p.centre; roles.d = p.brOn;
    roles.b = m.getBond(x, roles.a) >= 0 ? x : y; roles.c = other(roles.b);
    flags.far = p.brOn !== p.centre;
    // more than one allylic H position in the top group → the tap quiz has no single answer
    flags.tie = new Set((out.products || []).filter((q) => q.rank !== 'minor').map((q) => q.centre)).size > 1;
    virt.e = { atom: 'H' }; for (const k of ['i1', 'i2', 'w1', 'w2']) virt[k] = { atom: 'Br' };
    tokens.c0 = meter(roles.a); vars.radical = cls(roles.a); vars.X = 'Br';
  } else if (tpl === 'oxidativeCleavage' || tpl === 'oxidativeCleavageMn'){
    roles.a = x; roles.b = y; roles.ca = x;
    const mn = !!flags.mn, h = (q) => m.getAllHydrogens(q);
    flags.co2A = mn && h(x) === 2; flags.co2B = mn && h(y) === 2;
    flags.anyH = !!(h(x) || h(y));
    virt.e = { atom: 'O' }; virt.ex = { atom: 'O' };
    if (h(x)) virt.e2 = { atom: 'O', rest: flags.co2A ? '' : 'H' };
    if (h(y)) virt.e3 = { atom: 'O', rest: flags.co2B ? '' : 'H' };
    vars.Reagent = mn ? 'hot KMnO₄' : 'O₃, then H₂O₂';
  } else if (tpl === 'acetylide'){
    roles.a = x; roles.b = y;
    virt.e = { atom: 'H' }; virt.nu = { atom: 'N', rest: 'H₂' };
    vars.Nu = 'NH₂⁻';
  } else if (tpl === 'alkyneHX' || tpl === 'alkyneHX2'){
    roles.a = p.protonated; roles.b = p.centre; roles.ca = roles.b;
    virt.e = { atom: 'H' }; virt.ex = { atom: X }; virt.nu = { atom: X }; virt.i1 = { atom: X }; virt.i2 = { atom: 'H' };
    vars.Nu = X + '⁻';
  } else if (tpl === 'alkyneX2' || tpl === 'alkyneX2two'){
    roles.b = p.attack ?? y; roles.a = other(roles.b); roles.ca = roles.b;
    virt.e = { atom: X }; virt.ex = { atom: X }; virt.nu = { atom: X }; virt.i1 = { atom: X }; virt.i2 = { atom: X };
    vars.Nu = X + '⁻';
  } else if (tpl === 'alkyneHydration'){
    roles.a = p.protonated; roles.b = p.centre; roles.ca = roles.b;
    virt.e = { atom: 'Hg' }; virt.nu = { atom: 'O', rest: 'H₂' }; virt.i1 = { atom: 'H' }; virt.i2 = { atom: 'O', rest: 'H₂' };
    Object.assign(vars, { X: 'Hg', Nu: 'H₂O' });
  } else if (tpl === 'alkyneHydroboration'){
    roles.a = p.regio; roles.b = p.protonated; roles.ca = roles.a;
    virt.e = { atom: 'BH₂' }; virt.ex = { atom: 'H' }; virt.i1 = { atom: 'H' };
  } else if (tpl === 'lindlar' || tpl === 'alkyneHydrogenation'){
    roles.a = x; roles.b = y; roles.ca = x;
    for (const k of ['e', 'ex', 'i1', 'i2']) virt[k] = { atom: 'H' };
    tokens.cat = tpl === 'lindlar' ? 'Lindlar catalyst' : 'Pd surface'; vars.cat = tokens.cat;
  } else if (tpl === 'dissolvingMetal'){
    roles.a = x; roles.b = y; roles.ca = x;
    const M0 = /Li/.test(r.label) || /^Li/i.test(String(r.text || '')) ? 'Li' : 'Na';
    virt.e = { atom: 'H' }; virt.ex = { atom: 'H' }; virt.i1 = { atom: M0 }; virt.i2 = { atom: M0 };
    virt.w1 = { atom: 'N', rest: 'H₂' }; virt.w2 = { atom: 'N', rest: 'H₂' };
  } else if (tpl === 'alkyneOzonolysis'){
    roles.a = x; roles.b = y; roles.ca = x;
    virt.e = { atom: 'O' }; virt.ex = { atom: 'O' }; virt.e2 = { atom: 'O', rest: 'H' }; virt.e3 = { atom: 'O', rest: 'H' };
  } else if (tpl === 'doubleElim'){
    const el = out.elim;
    Object.assign(roles, { a: el.h1, b: el.c1, x1: el.x1, h2: el.h2, c2: el.c2, x2: el.x2, t: el.t, ca: el.c1 });
    flags.term = el.t != null; flags.workup = el.t != null && !(notes || []).includes('needs_water_workup');
    flags.acetylide = flags.term && !flags.workup;
    virt.e = { atom: 'H' }; virt.ex = { atom: 'H' }; virt.i1 = { atom: 'H' };
    virt.nu = { atom: 'N', rest: 'H₂' }; virt.w1 = { atom: 'N', rest: 'H₂' }; virt.i2 = { atom: 'N', rest: 'H₂' };
    vars.X = m.getAtomLabel(el.x1); vars.Nu = 'NH₂⁻';
  } else if (tpl === 'dieneHX'){
    Object.assign(roles, { a: p.protonated, b: p.cation, m3: p.middle, y: p.far, ca: p.cation });
    flags.far = !!p.addFar; roles.d = flags.far ? p.far : p.cation;
    virt.e = { atom: 'H' }; virt.ex = { atom: X }; virt.nu = { atom: X };
    vars.Nu = X + '⁻';
  } else if (tpl === 'dielsAlder'){
    const da = out.da;
    Object.assign(roles, { d1: da.d1, d2: da.d2, d3: da.d3, d4: da.d4, f1: da.f1, f2: da.f2, a: da.f1, b: da.f2, ca: da.f1 });
    flags.endo = notes.includes('da_endo');
    Object.assign(tokens, { philePartial: da.yne ? 'ptriple' : 'pdouble', phileAfter: da.yne ? 'double' : 'single' });
  } else if (tpl === 'epoxideOpening'){
    const ep = out.epoxide;
    roles.ca = p.attack; roles.lg = ep.o; roles.b = ep.c.find((q) => q !== p.attack); roles.c = p.attack;
    const acid = a.row === 'epoxide_acid';
    flags.acid = acid;
    virt.nu = acid ? { atom: 'O', rest: 'H₂' } : { atom: 'O', rest: 'H' };
    virt.hx = { atom: 'OH₂' };
    Object.assign(tokens, { nu: acid ? '' : '−', nuAfter: acid ? '+' : '', nuDelta: acid ? 'δ+' : 'δ−', lgLabel: acid ? 'OH' : 'O', lgOn: acid ? '+' : '', lgAfter: acid ? '' : '−', nuRestOpen: acid ? 'H₂' : 'H' });
    vars.Nu = acid ? 'H₂O' : 'HO⁻';
  }
  // faces (stereo additions): tier 0 = the faces are alike; 3 = not decided
  const tier = out.face ? out.face.tier : null;
  flags.faceSame = tier === 0; flags.faceMix = tier === 3;
  vars.stereo = addStereo(p, a, out);
  const site = { ca: roles.ca, lgAtom: roles.lg ?? null };
  return {
    OCL, mol: m, site, roles, flags, tokens, virt, template: trimShow(t, virt), texts, labels: {},
    vars, productName,
    resultCard, onResult(){},
    offer: null,
  };
}
function trimShow(t, virt){
  const opt = ['e2', 'e3'];
  if (opt.every((r) => virt[r] || !t.frames.some((f) => (f.show || []).includes(r)))) return t;
  return { ...t, frames: t.frames.map((f) => (f.show ? { ...f, show: f.show.filter((r) => !opt.includes(r) || virt[r]) } : f)) };
}
function addStereo(p, a, out){
  const flat = /cation|radical/.test(a.intermediate);
  const S = { racemic: flat ? 'Racemic (±): the flat intermediate is attacked from both faces equally.' : 'Racemic (±): the mirror-image product forms in equal amounts (the reagent can start on either face).',
    meso: 'Meso: the product has a mirror plane, so it is achiral.', achiral: 'No stereocentre, only cis/trans on the ring.',
    single: 'One stereoisomer: the starting material was one enantiomer.', relative: 'Only the relative configuration is known (the start was drawn without wedges).',
    mixture: 'A mixture of stereoisomers forms.', ez: 'No stereocentre, but the new C=C forms as both E and Z (drawn without E/Z).',
    transX: 'Trans (E): the two halogens add anti, so they sit on opposite sides of the C=C.', cisAlkene: 'Cis (Z): both H\u2019s came from the same face (syn).',
    transAlkene: 'Trans (E): the two H\u2019s are on opposite sides.' };
  let t = p.stereo ? S[p.stereo] || '' : 'No new stereocentre.';
  const f = out.face;
  if (f && f.tier === 1) t += ` Face: computed from the 3D shape (the other face is ${f.ratio.toFixed(1)}× more crowded).`;
  else if (f && f.tier === 2) t += ' Face: course rule, anti to the group on the neighbouring stereocentre.' + (a.closeCall ? ' Close call: the 3D shape showed only a small difference between the faces.' : '');
  else if (f && f.tier === 3) t += ' Face: not decided, so both faces are shown (diastereomers).';
  return t;
}

// ---------- from Molecule Lab reactions-ui.js (mechOptions, speciesText, sn2Stereo, openActivation): SN1/SN2/E1/E2 ----------
// ---------- and the alcohol-activation preludes, unchanged but for their inputs (a lesson has one site, no offer) ----------
const SUB = '₀₁₂₃₄₅₆₇₈₉';
const subs = (s) => s.replace(/\d/g, (d) => SUB[d]);
const fill = (t, v) => t.replace(/\{(\w+)\}/g, (m, k) => (k in v ? v[k] : m));
// Alcohol activation before the main mechanism: which prelude, and how the activated leaving group is drawn
const PRELUDE_OF = { HX: 'protonate', acid: 'protonate', PBr3: 'pbr3', SOCl2: 'socl2' };
const ACTIVATED = {
  protonate: { label: 'OH₂', LG: 'OH₂⁺', LGion: 'H₂O (neutral water)', bound: '+', free: '' },
  pbr3: { label: 'O(H)PBr₂', LG: 'O(H)PBr₂⁺', LGion: 'HOPBr₂ (neutral)', bound: '+', free: '' },
  socl2: { label: 'OS(O)Cl', LG: 'OS(O)Cl', LGion: '⁻OS(O)Cl (it falls apart into SO₂ + Cl⁻)', bound: '', free: '−' },
};
const ACT_ATOMS = { PBr3: [{ atom: 'P', rest: 'Br₂' }, { atom: 'Br' }], SOCl2: [{ atom: 'S', rest: '(O)Cl' }, { atom: 'Cl' }], TsCl: [{ atom: 'Ts' }, { atom: 'Cl' }], MsCl: [{ atom: 'Ms' }, { atom: 'Cl' }] };
const LG_ION = { OTs: 'TsO⁻', OMs: 'MsO⁻', OSO2R: 'a sulfonate anion' };
function speciesText(OCL, r){
  if (r.species) return r.species;
  if (r.smiles && r.smiles[0]){
    try {
      const m = OCL.Molecule.fromSmiles(r.smiles[0]);
      let q = 0; for (let a = 0; a < m.getAllAtoms(); a++) q += m.getAtomCharge(a);
      if (q < 0) return subs(m.getMolecularFormula().formula) + '⁻';
    } catch {}
    return r.label;
  }
  return 'Nu';
}
// The prepared substrate (same atom indices as the engine's site), as a fresh copy for the viewer
function subMol(run){ const c = ENG.A.analyse(run.OCL, run.sub || run.mol).mol.getCompactCopy(); c.ensureHelperArrays(run.OCL.Molecule.cHelperRings); return c; }
function mechOptions(run, productName, resultCard){
  const { OCL, res, r, p, out, pw } = run, texts = ENG.texts, site = res.site;
  const { TEMPLATES, PRELUDES } = ENG.T;
  const m = subMol(run);
  const S = texts.stereo;
  const prelude = site.lg === 'OH' ? PRELUDE_OF[r.act] : null;
  const act = prelude && ACTIVATED[prelude];
  // nucleophile: the reagent's attaching atom; an activator's halide comes as X⁻
  const nuMol = r.nu ? (r.nu.mol || OCL.Molecule.fromSmiles(r.nu.smiles)) : null;
  const nuAtom = nuMol ? nuMol.getAtomLabel(r.nu.atom) : '';
  const rLabel = r.id === 'custom' ? subs(r.formula || '?') : r.label;
  const sp = speciesText(OCL, r);
  const Nu = r.box === 'activator' ? (nuAtom ? nuAtom + '⁻' : '') : r.id === 'custom' && !sp.endsWith('⁻') ? rLabel : sp;
  const nuCharged = Nu.endsWith('⁻');
  const R0 = r.id === 'water' ? 'H' : r.id === 'custom' ? 'R' : (r.label.replace(/OH$/, '') || r.label);
  // base: E2 → the reagent; E1 → the solvent (a weak base; water for acid dehydration). An aprotic
  // solvent (DMSO…) isn't a base, so there the reagent's anion takes the β-H (course rule for 3° benzylic + CN⁻)
  const solv = ENG.R.findSolvent(ENG.data.cat, run.solvent) || { label: 'solvent' };
  const reagentBase = pw === 'E2' || (pw === 'E1' && solv.type === 'aprotic' && r.nu && r.box !== 'activator');
  const Base = reagentBase ? speciesText(OCL, r) : r.act === 'acid' ? 'H₂O' : solv.label;
  const baseCharged = reagentBase && Base.endsWith('⁻');
  const baseAtom = reagentBase ? (nuAtom || 'N') : 'O';
  // roles and flags
  const roles = { ca: site.ca, lg: site.lgAtom, c: site.ca, cb: null, n: null, g: null, ab: null, y: null };
  const flags = { major: p.rank === 'major', activated: !!act, nuNeutral: !nuCharged, e1: pw === 'E1', hofmann: pw === 'E2' && /Hofmann/.test(p.via || '') };
  const cations = (out && out.cations) || [];
  if (pw === 'SN1' || pw === 'E1'){
    roles.c = p.centre ?? site.ca;
    if (['H', 'alkyl', 'ring'].includes(p.shift)){
      flags.shift = true; flags['shift' + { H: 'H', alkyl: 'Alkyl', ring: 'Ring' }[p.shift]] = true;
      roles.n = p.centre; roles.g = p.group ?? null;
    }
    flags.canShift = cations.some((c) => ['H', 'alkyl', 'ring'].includes(c.shift));
    const al = cations.find((c) => c.shift === 'allylic');
    if (site.allylic && al){
      flags.allylic = true; roles.y = al.centre;
      for (let i = 0; i < m.getConnAtoms(site.ca); i++){ const b = m.getConnAtom(site.ca, i); for (let j = 0; j < m.getConnAtoms(al.centre); j++) if (m.getConnAtom(al.centre, j) === b) roles.ab = b; }
      flags.allylicFar = p.shift === 'allylic';
    }
  }
  if (pw === 'E1' || pw === 'E2') roles.cb = p.beta ?? null;
  // cation classes and the stability meter (from the rule-based cation score, not a calculation)
  const cation = CLS_TEXT[site.cls] + (site.allylic ? ' allylic' : site.benzylic ? ' benzylic' : '');
  const cation2 = flags.shift ? CLS_TEXT[p.cationCarbons] || `${p.cationCarbons}°` : cation;
  const meterOf = (sc) => Math.max(1, Math.min(4, (sc ?? 2) - 1));
  // leaving group as drawn, and what leaves
  const LG = act ? act.LG : site.lg;
  const LGion = act ? act.LGion : LG_ION[site.lg] || `${site.lg}⁻`;
  const tokens = {
    nu: nuCharged ? '−' : '', nuAfter: nuCharged ? '' : '+', nuDelta: nuCharged ? 'δ−' : 'δ+',
    nuRestOx: R0 === 'H' ? 'H₂' : `(H)(${R0})`, nuRestR: R0 === 'H' ? 'H' : `(${R0})`,
    base: baseCharged ? '−' : '', baseH: baseCharged ? '' : '+',
    baseRestH: baseCharged ? `(${Base.replace('⁻', '')}H)` : Base === 'H₂O' ? '(H₃O⁺)' : /OH$/.test(Base) ? `(${Base}₂⁺)` : `(${Base}–H⁺)`,
    lgBound: act ? act.bound : '', lgFree: act ? act.free : '−',
    c0: meterOf(site.cationScore), c1: meterOf(p.cationScore ?? site.cationScore),
  };
  const virt = {
    nu: { atom: nuAtom || '?', rest: nuCharged ? (nuMol && nuMol.getAtoms() > 1 ? `(${Nu})` : '') : `(${rLabel})` },
    base: { atom: baseAtom, rest: `(${Base})` },
    hx: { atom: r.act === 'acid' ? (r.id === 'h3po4' ? 'OPO₃H₂' : 'OSO₃H') : nuAtom },
  };
  if (ACT_ATOMS[r.act]){ virt.act = ACT_ATOMS[r.act][0]; virt.ax = ACT_ATOMS[r.act][1]; }
  // stereo sentence
  let stereo = '';
  if (pw === 'SN2') stereo = sn2Stereo(run, m);
  else if (pw === 'SN1') stereo = p.stereo === 'racemic' ? S.racemic : S.sn1_none;
  else stereo = p.ez ? fill(S.ez, { ez: p.ez }) : p.ezNotCovered ? S.ez_unknown : S.ez_none;
  const template = prelude ? { ...TEMPLATES[pw], frames: [...PRELUDES[prelude], ...TEMPLATES[pw].frames] } : TEMPLATES[pw];
  return {
    OCL, mol: m, site, roles, flags, tokens, virt, template, texts,
    labels: act ? { lg: act.label } : {},
    vars: { Nu, NuAtom: nuAtom, Base, LG, LGion, X: virt.hx.atom, Acid: rLabel, class: CLS_TEXT[site.cls], cation, cation2, via: p.via || '', stereo, rank: p.rank || '' },
    productName, resultCard, onResult(){},
    offer: null,
  };
}
// Step 1 of a two-step sequence (TsCl/MsCl): the activation on its own; the C–O bond is kept
function activationOptions(run, productName, resultCard){
  const { OCL, res, r } = run, site = res.site;
  const [actA, axA] = ACT_ATOMS[r.act] || ACT_ATOMS.TsCl;
  return {
    OCL, mol: subMol(run), site, roles: { ca: site.ca, lg: site.lgAtom }, flags: {}, tokens: {},
    virt: { act: actA, ax: axA }, template: ENG.T.ACTIVATION, texts: ENG.texts,
    vars: { Nu: '', LG: 'OH', class: CLS_TEXT[site.cls], stereo: '', rank: '' },
    productName, resultCard, onResult(){},
  };
}
// the stereo sentence for SN2, with R/S from OpenChemLib on the product (never swapped by hand)
function sn2Stereo(run, sub){
  const { OCL, res, r, p } = run, site = res.site, S = ENG.texts.stereo;
  if (site.stereo === 'undefined') return S.undefined;
  if (site.stereo === 'none') return S.none;
  if (site.stereo === 'cis/trans') return S.inversion_cistrans;
  try {
    const b = ENG.A.buildProduct(OCL, sub.getCompactCopy(), { replace: [{ atom: site.lgAtom, frag: r.nu }], del: site.lgAtoms.filter((a) => a !== site.lgAtom), invert: [site.ca] });
    if (b.mol.getIDCode() !== p.idcode) return '';
    const q = b.mol; q.ensureHelperArrays(OCL.Molecule.cHelperCIP);
    const c = q.getAtomCIPParity(b.map[site.ca]);
    const to = c === 1 ? 'R' : c === 2 ? 'S' : '';
    if (!to) return '';
    return fill(to === site.stereo ? S.inversion_same : S.inversion, { from: site.stereo, to });
  } catch { return ''; }
}

// ---------- the engine, run once per viewer ----------
let ENG = null;
async function runEngine(smi, rx){
  const [OCL, E] = await Promise.all([ocl(), engine()]);
  ENG = E;
  await resources(OCL);
  let mol;
  try { mol = fromSmiles(OCL, smi); } catch { throw new Shown(`I couldn't read the structure “${smi}”.`); }
  const R = E.R;
  let step = { reagent: R.findReagent(E.data.cat, rx), light: false, peroxide: false, heat: false, solvent: null };
  if (!step.reagent){
    const ps = R.parseStep(E.data.cat, rx);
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

// ---------- what the Lab's Homework result reuses (same drawings, 3D and mechanism as a lesson viewer) ----------
export { svgOf, show3d, addStereo };
// the step-by-step mechanism for one step, drawn into `body` (a lesson viewer's 'mech' view); a message in the body when it can't
export function drawMechanism(body, smi, rx, cap){
  return VIEWS.mech(body, { smi, rx, cap }).catch((e) => {
    body.innerHTML = `<p class="lv-note lv-bad">${esc(e instanceof Shown ? e.message : "The mechanism couldn't load here.")}</p>`;
  });
}

const STEREO_NOTE = (run) => (run.pw === 'Addition' && run.res.addition ? addStereo(run.p, run.res.addition, run.out) : '');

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
    const T = ENG.T, sne = !!(run.res.site && (T.TEMPLATES[run.pw] || run.pw === 'activation'));
    const tplOk = run.pw === 'Addition' ? run.res.addition && T.ADD_TEMPLATES[run.res.addition.template] : sne;
    if (!tplOk){
      await VIEWS.rx(body, { smi, rx, cap });
      body.insertAdjacentHTML('beforeend', `<p class="lv-note">The step-by-step arrows for ${esc(run.pw)} aren't in the lesson viewer yet; this shows the product.</p>`);
      return;
    }
    body.innerHTML = '<div class="lv-mech"></div>';
    const host = body.querySelector('.lv-mech');
    const name = Promise.resolve(cap || 'the product'), card = () => productCard(run, cap);
    const o = run.pw === 'Addition' ? additionOptions(run.OCL, run.E.texts, run.res, run.r, run.p, run.out, name, card)
      : run.pw === 'activation' ? activationOptions(run, name, card) : mechOptions(run, name, card);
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

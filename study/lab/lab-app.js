// The Lab: Molecule Lab's page inside the Library. Draw or type a structure, see its name, line drawing, 3D shape,
// chair and Newman views, and run the Reactions window (facts, Predict, sequences, pathways, mechanism viewer,
// ranking, planner). The chemistry is the engine's (predict.js and the files it imports); this file wires it to the page.
//
// Parts from Molecule Lab's index.html (commit a54e3ed), minus the Study tab and Study sheet (the Library replaces
// them), the Fischer "soon" tab and the multiple-choice name check. Changes the Library needs:
//   - the page lives in a shadow root, so its ids and styles can't clash with the Library (lab-root.js)
//   - no PubChem or OPSIN: an artifact can't call other sites, so names come only from the built-in namer
//     (namer.js) and a structure is typed as a SMILES or drawn
//   - the libraries load when the Lab is opened, not before (load.js)
//
// The Library calls mount(host) when the Lab is opened and unmount(host) when it leaves. The same Lab (its
// drawing, its reaction) comes back when the host element is put back on the page.

import { MARKUP } from './lab-markup.js';
import { setRoot, $, first, all } from './lab-root.js';
import { ocl, resources, mol3d, HERE, addViewerStyles } from './load.js';
import { findChairRings, buildChairs, toXYZ, flipFrames } from './chair.js';
import { nameMolecule } from './namer.js';
import { mountReactions } from './reactions-ui.js';
import { mountNewman } from './newman-ui.js';
import { mountHomework } from './homework.js';
import { watchChemText } from './chem-text.js';
import { parseStep, parseSequence } from './reagents.js';

// Examples under "Build from a SMILES": the label is the name, the text it fills in is the structure
const EXAMPLES = [
  ['2-methylbutan-1-ol', 'CCC(C)CO'], ['(R)-butan-2-ol', 'CC[C@@H](C)O'], ['cyclohexanone', 'O=C1CCCCC1'],
  ['(E)-but-2-enoic acid', 'C/C=C/C(=O)O'], ['3-ethyl-2-methylhexane', 'CCC(CC)C(C)C'], ['ethyl acetate', 'CCOC(C)=O'],
  ['aspirin', 'CC(=O)Oc1ccccc1C(=O)O'], ['menthol', 'CC(C)[C@@H]1CC[C@@H](C)C[C@H]1O'],
];

// opts.problems: where saved Homework problems go ({ load(), save(list) }); the Library supplies one that also keeps the account copy
export function mount(host, opts = {}) {
  host._lab ||= start(host, opts);   // a promise, so two quick calls still build one Lab
  return host._lab;
}

export function unmount(host) {
  if (host._lab) host._lab.then((lab) => lab.pause());
}

// the stylesheets must be in before the editor is made: it sizes itself from the box it is drawn in
const stylesheetsLoaded = (shadow) => Promise.all([...shadow.querySelectorAll('link[rel="stylesheet"]')].map((link) => (link.sheet ? null
  : new Promise((done) => { link.addEventListener('load', done, { once: true }); link.addEventListener('error', done, { once: true }); }))));

async function start(host, opts) {
  const shadow = host.attachShadow({ mode: 'open' });
  shadow.innerHTML = `<link rel="stylesheet" href="${HERE}lab.css"><div class="lab"><div id="boot" role="status">Loading the chemistry engine…</div></div>`;
  addViewerStyles(shadow);
  setRoot(shadow);
  await stylesheetsLoaded(shadow);
  // OpenChemLib is needed to go on; 3Dmol only for the 3D views, so the Lab still opens without it
  const [OCL] = await Promise.all([ocl(), mol3d().catch((e) => console.warn(e))]);
  await resources(OCL);
  // the Lab's parts go in only now, so "#boot is gone" means the buttons work (a click before this would do nothing)
  first('.lab').innerHTML = MARKUP;
  const state = { mol: null, smiles: '', style: 'ballstick', seed: 1, nameFor: null, busyToken: 0 };
  // Newman tab (newman-ui.js); defined early because refresh() calls it
  const newman = mountNewman({ OCL, getMol: () => state.mol, nameMolecule });


  // ---------- engine ----------
  // The structure editors draw on a canvas, so CSS can't reach their R/S/E/Z labels. OpenChemLib sets that one dark
  // red (#a00000) as fillStyle; swap it for the lavender token and outline each such label in white, like the SVGs.
  function patchStereoColour(){
    const P = CanvasRenderingContext2D.prototype;
    if (P.fillText.patchedByLab) return;   // once per page, however many times the Lab is opened
    const STEREO = '#8f6ad8';
    const fill = Object.getOwnPropertyDescriptor(P, 'fillStyle'), stroke = Object.getOwnPropertyDescriptor(P, 'strokeStyle');
    const swap = (v) => typeof v === 'string' && v.toLowerCase() === '#a00000' ? STEREO : v;
    Object.defineProperty(P, 'fillStyle', { ...fill, set(v){ fill.set.call(this, swap(v)); } });
    Object.defineProperty(P, 'strokeStyle', { ...stroke, set(v){ stroke.set.call(this, swap(v)); } });
    const fillText = P.fillText;
    P.fillText = function (t, x, y, ...rest){
      if (String(this.fillStyle).toLowerCase() !== STEREO.toLowerCase()) return fillText.call(this, t, x, y, ...rest);
      this.save();
      if (!/bold/.test(this.font)) this.font = 'bold ' + this.font;
      stroke.set.call(this, '#ffffff'); this.lineWidth = 3; this.lineJoin = 'round'; this.strokeText(t, x, y, ...rest);
      fillText.call(this, t, x, y, ...rest);
      this.restore();
    };
    P.fillText.patchedByLab = true;
  }
  patchStereoColour();
  const editor = new OCL.CanvasEditor($('editor'), { initialMode: 'molecule' });

  let viewer = null;
  function getViewer(){
    if (!viewer && window.$3Dmol) viewer = $3Dmol.createViewer($('viewer3d'), { backgroundColor: '#000000', antialias: true });
    return viewer;
  }

  // ---------- helpers ----------
  const formulaHTML = (f) => f.replace(/(\d+)/g, '<sub>$1</sub>');
  function setMsg(el, text, kind='bad'){ el.className = 'msg ' + kind; el.textContent = text || ''; }
  function currentMol(){
    const m = editor.getMolecule();
    return m && m.getAllAtoms() > 0 ? m.getCompactCopy() : null;
  }
  function idcode(m, mode){
    try { return mode ? OCL.CanonizerUtil.getIDCode(m, mode) : m.getIDCode(); } catch { return ''; }
  }


  function compareMols(a, b){
    if (!a || !b) return 'unknown';
    if (idcode(a) === idcode(b)) return 'same';
    if (idcode(a, OCL.CanonizerUtil.NOSTEREO) === idcode(b, OCL.CanonizerUtil.NOSTEREO)) return 'stereo';
    return 'different';
  }

  // CIP stereo labels, calculated by OpenChemLib
  function stereoInfo(m){
    const c = m.getCompactCopy();
    c.ensureHelperArrays(OCL.Molecule.cHelperCIP);
    const centres = [], dbl = [];
    for (let a = 0; a < c.getAtoms(); a++){
      const p = c.getAtomCIPParity(a);
      if (p === 1 || p === 2) centres.push({ atom: a + 1, el: c.getAtomLabel(a), cip: p === 1 ? 'R' : 'S' });
    }
    for (let b = 0; b < c.getBonds(); b++){
      const p = c.getBondCIPParity(b);
      if (p === 1 || p === 2) dbl.push({ a1: c.getBondAtom(0,b) + 1, a2: c.getBondAtom(1,b) + 1, cip: p === 1 ? 'E' : 'Z' });
    }
    return { c, centres, dbl };
  }
  // ---------- rendering ----------
  function render2D(m){
    const box = $('line2d');
    if (!m){ box.innerHTML = '<div class="placeholder">Your molecule’s skeletal (bond-line) drawing will appear here.</div>'; return; }
    const c = m.getCompactCopy();
    try { c.inventCoordinates(); } catch {}
    box.innerHTML = c.toSVG(560, 420, 'line2dsvg', { autoCrop: true, autoCropMargin: 14, strokeWidth: 1.4, factorTextSize: 1, suppressChiralText: true, suppressESR: true });
    const svg = box.querySelector('svg');
    if (svg){
      const vb = (svg.getAttribute('viewBox')||'').split(/\s+/).map(Number);
      svg.removeAttribute('width'); svg.removeAttribute('height');
      if (vb.length === 4 && vb[2] > 0) svg.style.width = Math.min(vb[2] * 1.7, 540) + 'px';
    }
  }

  // Reaction molecules shown beside the main one (Reactions tab quick-add): [{ key, label, mol, conf? }]
  // hideSubstrate: the substrate chip is switched off (Reactions tab); names: the labels under the molecules
  const scene = { extras: [], tags: [], hideSubstrate: false, names: true };
  function conformerOf(m, seed){
    let c = null;
    try {
      c = new OCL.ConformerGenerator(seed).getOneConformerAsMolecule(m.getCompactCopy());
      if (c){ try { new OCL.ForceFieldMMFF94(c, 'MMFF94s+').minimise({ maxIts: 4000 }); } catch {} }
    } catch (e) { console.warn(e); }
    return c;
  }
  const centre = (c, ax) => { let t = 0; const n = c.getAllAtoms(); for (let a = 0; a < n; a++) t += ax === 'y' ? c.getAtomY(a) : c.getAtomZ(a); return t / (n || 1); };
  const plain = (t) => t.replace(/[₀-₉]/g, (d) => '0123456789'['₀₁₂₃₄₅₆₇₈₉'.indexOf(d)]).replace(/⁻/g, '-').replace(/⁺/g, '+');
  function xyzOf(c){
    let t = `${c.getAllAtoms()}\n\n`;
    for (let i = 0; i < c.getAllAtoms(); i++) t += `${c.getAtomLabel(i)} ${c.getAtomX(i).toFixed(4)} ${c.getAtomY(i).toFixed(4)} ${c.getAtomZ(i).toFixed(4)}\n`;
    return t;
  }
  const xRange = (c) => { let lo = Infinity, hi = -Infinity; for (let a = 0; a < c.getAllAtoms(); a++){ lo = Math.min(lo, c.getAtomX(a)); hi = Math.max(hi, c.getAtomX(a)); } return [lo, hi]; };
  function set3DExtras(list, opts = {}){ scene.extras = list; scene.hideSubstrate = !!opts.hideSubstrate; scene.names = opts.names !== false; build3D(state.mol); }
  function build3D(m){
    const v = getViewer();
    if (!v) return;
    v.removeAllModels(); v.removeAllLabels(); scene.tags = [];
    if (!m){ $('overlay3d').style.display='flex'; $('overlay3d').textContent='Your molecule will appear here in 3D.'; v.render(); return; }
    let conf = null;
    try {
      conf = new OCL.ConformerGenerator(state.seed).getOneConformerAsMolecule(m.getCompactCopy());
      if (conf){ try { new OCL.ForceFieldMMFF94(conf, 'MMFF94s+').minimise({ maxIts: 4000 }); } catch {} }
    } catch (e) { console.warn(e); }
    if (!conf){ $('overlay3d').style.display='flex'; $('overlay3d').textContent='Couldn’t build a 3D shape for this structure. Check for impossible valences.'; v.render(); return; }
    if (scene.hideSubstrate && !scene.extras.length){ $('overlay3d').style.display='flex'; $('overlay3d').textContent='The substrate is switched off: tap “substrate” (or another molecule) above to show it.'; v.render(); return; }
    $('overlay3d').style.display='none';
    // with reaction molecules beside it, every model is written as XYZ (same raw coordinates for all;
    // toMolfile() rescales coordinates, which would misplace the row)
    if (!scene.hideSubstrate) v.addModel(scene.extras.length ? xyzOf(conf) : conf.toMolfile(), scene.extras.length ? 'xyz' : 'sdf');
    // extras go in a row to the right, 2.5 Å apart, each labelled underneath
    if (scene.extras.length){
      let [lo, right] = xRange(conf);
      // without the substrate, the row starts where the substrate would have been (same height and depth)
      if (scene.hideSubstrate) right = lo - 2.5;
      else scene.tags.push({ text: 'substrate', x: (lo + right) / 2, z: centre(conf, 'z') });
      for (const e of scene.extras){
        e.conf = e.conf || conformerOf(e.mol, 1);
        if (!e.conf) continue;
        // in a row to the right, at the substrate's height and depth
        const c = e.conf.getCompactCopy(), [a, b] = xRange(c), dx = right + 2.5 - a;
        const dy = centre(conf, 'y') - centre(c, 'y'), dz = centre(conf, 'z') - centre(c, 'z');
        for (let i = 0; i < c.getAllAtoms(); i++){ c.setAtomX(i, c.getAtomX(i) + dx); c.setAtomY(i, c.getAtomY(i) + dy); c.setAtomZ(i, c.getAtomZ(i) + dz); }
        v.addModel(xyzOf(c), 'xyz');
        scene.tags.push({ text: plain(e.label), x: right + 2.5 + (b - a) / 2, z: centre(conf, 'z') });
        right += 2.5 + (b - a);
      }
    }
    apply3DStyle();
    v.zoomTo(); v.zoom(0.9); v.render();
  }

  // for the browser tests: what the 3D scene holds (models, and the names drawn under them)
  window.ml3d = () => { const v = getViewer(); return { models: v ? v.getModelList().length : 0, names: scene.names ? scene.tags.map((t) => t.text) : [], overlay: $('overlay3d').style.display !== 'none' ? $('overlay3d').textContent : '' }; };
  function apply3DStyle(){
    const v = getViewer(); if (!v) return;
    const s = state.style;
    const styles = {
      ballstick: { stick: { radius: 0.13, colorscheme: 'Jmol' }, sphere: { scale: 0.27, colorscheme: 'Jmol' } },
      stick:     { stick: { radius: 0.2, colorscheme: 'Jmol' } },
      spacefill: { sphere: { scale: 1.0, colorscheme: 'Jmol' } },
      wire:      { line: { linewidth: 2, colorscheme: 'Jmol' } },
    };
    v.setStyle({}, styles[s]);
    if (!$('showH').checked) v.setStyle({ elem: 'H' }, {});
    v.removeAllLabels();
    if ($('labels').checked){
      const atoms = v.selectedAtoms({});
      for (const a of atoms){
        if (a.elem === 'H' && !$('showH').checked) continue;
        v.addLabel(a.elem, { position: { x:a.x, y:a.y, z:a.z }, font: 'Menlo, monospace', fontSize: 16, fontColor: 'white', backgroundOpacity: 0.35, backgroundColor: 'black', inFront: true, alignment: 'center' });
      }
    }
    if (scene.tags.length && scene.names){
      const ys = v.selectedAtoms({}).map((a) => a.y), low = Math.min(...ys) - 1.6;
      for (const t of scene.tags) v.addLabel(t.text, { position: { x: t.x, y: low, z: t.z }, font: 'Menlo, monospace', fontSize: 17, fontColor: '#f3e6c8', backgroundColor: 'black', backgroundOpacity: 0.6, alignment: 'center' });
    }
    v.spin($('spin').checked ? 'y' : false);
    v.render();
  }

  function renderFacts(m){
    if (!m){ $('facts').hidden = true; $('copyBtn').disabled = true; $('nameItBtn').disabled = true; return; }
    const f = m.getMolecularFormula();
    $('fFormula').innerHTML = formulaHTML(f.formula);
    $('fMass').textContent = f.relativeWeight.toFixed(2) + ' g/mol';
    $('fSmiles').textContent = state.smiles;
    const st = stereoInfo(m);
    const parts = st.centres.map(x => `${x.cip} at ${x.el}${x.atom}`).concat(st.dbl.map(d => `${d.cip} double bond`));
    $('fStereo').textContent = parts.length ? parts.join(', ') + ' (calculated)' : 'None specified';
    $('facts').hidden = false; $('copyBtn').disabled = false; $('nameItBtn').disabled = false;
  }

  function resetName(text){
    state.nameFor = null;
    const el = $('iupac');
    el.className = 'result-name empty';
    el.textContent = text;
    $('common').textContent = '';
    $('course').textContent = '';
    $('verify').innerHTML = '';
    hideExplain();
    setMsg($('nameItMsg'), '');
  }
  function hideExplain(){ $('explain').hidden = true; $('explainSteps').innerHTML = ''; }
  function showExplain(steps, warnings){
    const li = (t, cls) => { const x = document.createElement('li'); if (cls) x.className = cls; x.textContent = t; return x; };
    $('explainSteps').replaceChildren(...steps.map(t => li(t)), ...warnings.map(t => li(t, 'warn')));
    $('explain').hidden = !steps.length && !warnings.length;
  }

  function badge(kind, html, btnText, onBtn){
    $('verify').innerHTML = `<div class="badge ${kind}"><span>${html}</span></div>`;
    if (btnText){
      const b = document.createElement('button'); b.type = 'button'; b.textContent = btnText; b.onclick = onBtn;
      $('verify').firstElementChild.appendChild(b);
    }
  }

  // ---------- update cycle ----------
  let debounce = 0;
  function onMoleculeChanged(){
    clearTimeout(debounce);
    debounce = setTimeout(refresh, 350);
  }
  function refresh(){
    {
      const m = currentMol();
      state.mol = m;
      state.smiles = m ? m.toIsomericSmiles() : '';
      state.seed = 1;
      renderFacts(m);
      render2D(m);
      build3D(m);
      if (chairTabOpen()) updateChair();
      if (newman.isOpen()) newman.update();
      document.dispatchEvent(new CustomEvent('ml:molecule', { detail: m }));
      if (!m) resetName('Draw or build a molecule to start.');
      else if (state.nameFor !== idcode(m)) resetName('Press “Get IUPAC name” to name this structure.');
    }
  }
  editor.setOnChangeListener((e) => { if (!e || e.type === 'molecule') onMoleculeChanged(); });

  function loadMolecule(m){
    editor.setMolecule(m);
    editor.moleculeChanged();
    clearTimeout(debounce);
    refresh();
  }

  // ---------- name / SMILES -> structure ----------
  function looksLikeSmiles(s){
    return !/\s/.test(s) && /[A-Z0-9\[\]=#()@]/.test(s) && !/^[0-9,]+-[a-z]/i.test(s);
  }
  function trySmiles(s){
    try { const m = OCL.Molecule.fromSmiles(s); return m.getAllAtoms() > 0 ? m : null; } catch { return null; }
  }


  // ---------- name / SMILES -> structure ----------
  // A name can't be turned into a structure here: that is OPSIN's job, and an artifact can't reach it. A SMILES can.
  function buildFromInput(){
    const text = $('nameInput').value.trim();
    setMsg($('nameMsg'), '');
    if (!text) return;
    if (!looksLikeSmiles(text)){
      setMsg($('nameMsg'), 'That looks like a name. Turning a name into a structure needs PubChem or OPSIN, which can’t be reached from the Library. Type a SMILES or draw the structure.');
      return;
    }
    const m = trySmiles(text);
    if (m) loadMolecule(m);
    else setMsg($('nameMsg'), `I can’t read “${text}” as a SMILES. Check the brackets, ring numbers and element letters. (If it is a name: turning a name into a structure needs PubChem or OPSIN, which can’t be reached from the Library.)`);
  }
  $('nameForm').addEventListener('submit', (e) => { e.preventDefault(); buildFromInput(); });

  // ---------- structure -> name ----------
  function showName(iupac, common, forId){
    state.nameFor = forId;
    $('iupac').className = 'result-name';
    $('iupac').textContent = iupac || '(no name returned)';
    $('common').textContent = common && common.toLowerCase() !== (iupac||'').toLowerCase() ? 'Also known as ' + common : '';
  }
  // The built-in IUPAC namer only. It is the same namer Molecule Lab falls back on; Molecule Lab then has OPSIN read
  // the name back to check it, which isn't possible here, so the badge says the name is unchecked.
  function nameStructure(){
    const m = state.mol; if (!m) return;
    const id = idcode(m);
    setMsg($('nameItMsg'), '');
    const r = nameMolecule(OCL, m);
    if (!r.name){
      resetName('No name found.');
      setMsg($('nameItMsg'), `The built-in namer doesn’t handle ${r.error} yet, so there’s no name to give rather than a guess. Check the drawing (charges, hydrogens, stereo) or name it by hand using the rules.`, 'warn');
      return;
    }
    showName(r.name, '', id);
    showExplain(r.steps, r.warnings);
    badge('warn', 'Named by the built-in IUPAC rules. It couldn’t be double-checked (OPSIN can’t be reached from the Library), so compare it with the calculated stereo below.');
  }
  $('nameItBtn').onclick = () => nameStructure();

  // the services Molecule Lab's Reactions window asks for; here they are always unavailable, and it falls back to the namer
  const noLookup = () => Promise.reject(new Error('PubChem and OPSIN can’t be reached from the Library'));

  $('copyBtn').onclick = async () => {
    try { await navigator.clipboard.writeText(state.smiles); $('copyBtn').textContent = 'Copied'; }
    catch { $('copyBtn').textContent = 'Select & copy above'; }
    setTimeout(() => $('copyBtn').textContent = 'Copy SMILES', 1500);
  };
  $('clearBtn').onclick = () => { editor.clearAll(); onMoleculeChanged(); };

  // ---------- 3D controls ----------
  $('styleSeg').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    state.style = b.dataset.style;
    for (const x of $('styleSeg').querySelectorAll('button')) x.setAttribute('aria-pressed', String(x === b));
    apply3DStyle();
  });
  ['showH','spin','labels'].forEach(id => $(id).addEventListener('change', apply3DStyle));
  $('reconfBtn').onclick = () => { if (!state.mol) return; state.seed++; build3D(state.mol); };

  // ---------- chair conformations ----------
  const chair = { key: '', data: null, shown: 0, animating: false, viewer: null, ringIdx: 0, rings: [] };
  const chairTabOpen = () => first('#vchair').classList.contains('active');
  function chairViewer(){
    if (!chair.viewer && window.$3Dmol) chair.viewer = $3Dmol.createViewer($('viewerChair'), { backgroundColor: '#000000', antialias: true });
    return chair.viewer;
  }
  const AX = '#ff66ff', EQ = '#55ffff', RN = '#ffff55';
  const RT = 0.593; // kcal/mol at 25 °C

  function chairMessage(text){
    const v = chairViewer();
    if (v){ v.removeAllModels(); v.removeAllLabels(); v.render(); }
    $('overlayChair').style.display = 'flex'; $('overlayChair').textContent = text;
    $('chairTag').textContent = ''; $('chairKey').hidden = true; $('chairInfo').innerHTML = ''; $('flipBtn').disabled = true;
  }

  function updateChair(){
    const m = state.mol;
    if (!m){ chair.key = ''; chair.data = null; $('ringSel').hidden = true; chairMessage('Draw or build a cyclohexane-type ring (six-membered, no double bonds in the ring) to see its chairs.'); return; }
    const rings = findChairRings(OCL, m);
    const id = idcode(m);
    if (id !== chair.molId){ chair.molId = id; chair.ringIdx = 0; }
    chair.rings = rings;
    const sel = $('ringSel');
    sel.hidden = rings.length < 2;
    sel.innerHTML = rings.map((r, i) => {
      const els = {}; r.forEach(a => { const e = m.getAtomLabel(a); els[e] = (els[e] || 0) + 1; });
      return `<option value="${i}">Ring ${i + 1} (${Object.entries(els).map(([e, n]) => e + (n > 1 ? n : '')).join('')})</option>`;
    }).join('');
    sel.value = String(chair.ringIdx);
    if (!rings.length){ chair.key = ''; chair.data = null; chairMessage('No cyclohexane-type ring here. Chairs need a six-membered ring with only single bonds in the ring (benzene is flat, so it has no chair).'); return; }
    const key = id + '|' + chair.ringIdx;
    if (key === chair.key && chair.data){ chair.viewer && (chair.viewer.resize(), chair.viewer.render()); return; }
    chair.key = key; chair.data = null;
    chairMessage('Building both chairs…');
    setTimeout(() => {
      if (chair.key !== key) return;
      let d;
      try { d = buildChairs(OCL, m, rings[chair.ringIdx]); } catch (e) { console.warn(e); d = { error: 'Couldn’t build the chairs for this structure.' }; }
      if (chair.key !== key) return;
      if (d.error){ chairMessage(d.error); return; }
      // show the more stable chair first
      if (d.chairs.length === 2 && d.chairs[1].energy < d.chairs[0].energy - 0.05) d.chairs.reverse();
      // Number the ring like a textbook: an -OH/-NH2/-SH group gets 1, then lowest locants for the other groups.
      const groups = d.chairs[0].subs.filter(s => !s.isH);
      let bestMap = null, bestScore = null;
      for (let start = 0; start < 6; start++) for (const dir of [1, -1]){
        const map = Array.from({ length: 6 }, (_, k) => ((dir * (k - start) + 12) % 6) + 1);
        const suffix = groups.some(g => /^(OH|NH2|SH)$/.test(g.group) && map[g.ringPos - 1] === 1) ? 0 : 1;
        const hetero = d.ringLabels.some((e, k) => e !== 'C' && map[k] === 1) ? 0 : 1;
        const locs = groups.map(g => map[g.ringPos - 1]).sort((a, b) => a - b);
        const score = [hetero, suffix, ...locs];
        if (!bestScore || lexLess(score, bestScore)){ bestScore = score; bestMap = map; }
      }
      d.numMap = bestMap;
      chair.data = d; chair.shown = 0;
      $('overlayChair').style.display = 'none';
      drawChair();
      renderChairInfo();
    }, 30);
  }
  $('ringSel').addEventListener('change', () => { chair.ringIdx = Number($('ringSel').value); updateChair(); });

  const ringNo = (d, pos) => d.numMap[pos - 1];
  function lexLess(a, b){ for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i] < b[i]; return false; }

  function drawChair(coords){
    const v = chairViewer(); if (!v || !chair.data) return;
    const d = chair.data, c = d.chairs[chair.shown];
    v.removeAllModels(); v.removeAllLabels();
    v.addModel(toXYZ(c.elements, coords || c.coords), 'xyz');
    v.setStyle({}, { stick: { radius: 0.12, colorscheme: 'Jmol' }, sphere: { scale: 0.24, colorscheme: 'Jmol' } });
    // ring bonds a bit thicker and grey so the chair shape stands out
    v.setStyle({ index: d.ring }, { stick: { radius: 0.17, color: '#b0b0b0' }, sphere: { scale: 0.26, colorscheme: 'Jmol' } });
    for (const s of c.subs) if (s.isH) v.setStyle({ index: s.atom }, { stick: { radius: 0.12, color: s.axial ? AX : EQ }, sphere: { scale: 0.24, color: s.axial ? AX : EQ } });
    if (!coords){
      const P = (a) => ({ x: c.coords[a][0], y: c.coords[a][1], z: c.coords[a][2] });
      d.ring.forEach((a, k) => v.addLabel(String(ringNo(d, k + 1)), { position: P(a), fontSize: 13, fontColor: RN, backgroundOpacity: 0, inFront: true, alignment: 'center' }));
      for (const s of c.subs){
        if (s.isH && !$('chairHLabels').checked) continue;
        const txt = s.isH ? (s.axial ? 'ax' : 'eq') : `${s.group} ${s.axial ? 'ax' : 'eq'}`;
        v.addLabel(txt, { position: P(s.atom), fontSize: s.isH ? 11 : 13, fontColor: s.axial ? AX : EQ, backgroundColor: 'black', backgroundOpacity: 0.55, inFront: true, alignment: 'center' });
      }
    }
    if (!coords && !chair.keepView){ v.zoomTo(); v.zoom(1.2); }
    v.spin($('chairSpin').checked ? 'y' : false);
    v.render();
    $('chairTag').textContent = d.chairs.length === 2 ? `CHAIR ${chair.shown === 0 ? 'A' : 'B'}` : 'CHAIR';
    $('chairKey').hidden = false;
    $('flipBtn').disabled = !d.canFlip || chair.animating;
  }

  function renderChairInfo(){
    const d = chair.data; if (!d) return;
    const [A, B] = d.chairs, cur = d.chairs[chair.shown], other = d.chairs[1 - chair.shown];
    let energy = '';
    if (B){
      const dE = B.energy - A.energy;
      const pctA = 100 / (1 + Math.exp(-dE / RT));
      energy = Math.abs(dE) < 0.05
        ? `Both chairs have the same energy, so they are equally populated (50 : 50).`
        : `Chair A is more stable by ${dE.toFixed(1)} kcal/mol, about ${pctA.toFixed(pctA > 99.5 ? 1 : 0)} : ${(100 - pctA).toFixed(pctA > 99.5 ? 1 : 0)} A : B at 25 °C.`;
    }
    const rows = cur.subs.filter(s => !s.isH).sort((a, b) => ringNo(d, a.ringPos) - ringNo(d, b.ringPos)).map(s => {
      const o = other && other.subs.find(x => x.atom === s.atom);
      const pos = (x) => x ? `<span class="${x.axial ? 'ax' : 'eq'}">${x.axial ? 'axial' : 'equatorial'}</span>, ${x.up ? 'up' : 'down'}` : '–';
      // 1,3-diaxial partners: axial groups on the same face two ring atoms away
      let note = '';
      if (s.axial){
        const partners = cur.subs.filter(x => x.axial && x.up === s.up && x.atom !== s.atom && [2, 4].includes((x.ringPos - s.ringPos + 6) % 6));
        if (partners.length) note = `<div class="small">1,3-diaxial with ${partners.map(x => `${x.group} on ${ringNo(d, x.ringPos)}`).join(' and ')}</div>`;
      }
      return `<tr><td>${ringNo(d, s.ringPos)}</td><td class="g">${s.group === 'ring' ? 'ring bond' : s.group}</td><td>${pos(s)}${note}</td>${other ? `<td>${pos(o)}</td>` : ''}</tr>`;
    }).join('');
    const hAx = cur.subs.filter(s => s.isH && s.axial).length, hEq = cur.subs.filter(s => s.isH && !s.axial).length;
    $('chairInfo').innerHTML =
      (energy ? `<div class="energy">${energy}</div>` : '') +
      (rows ? `<table><thead><tr><th>Ring atom</th><th>Group</th><th>Chair ${B ? (chair.shown ? 'B' : 'A') : ''} (shown)</th>${other ? `<th>After flip</th>` : ''}</tr></thead><tbody>${rows}</tbody></table>` : '<div>No groups other than hydrogen on this ring.</div>') +
      `<div class="small">Hydrogens on the ring: ${hAx} axial (<span class="ax">pink</span>), ${hEq} equatorial (<span class="eq">cyan</span>). Ring atoms are numbered like a textbook (an OH, NH<sub>2</sub> or SH group, or a ring heteroatom, gets 1, then lowest numbers), but check them against your IUPAC name. “Up” and “down” are the two faces of the ring; a flip swaps axial and equatorial but never changes a group’s face, which is why cis/trans stays the same.</div>` +
      (d.fused ? `<div class="small">This ring is fused to another ring, so the flip isn’t shown here. (trans-Fused rings such as trans-decalin can’t flip at all; cis-fused ones can.)</div>` : '') +
      (B ? `<div class="small">Energies are MMFF94 force-field estimates calculated in the page, so they can differ from textbook A-values by a few tenths of a kcal/mol.</div>` : '');
  }

  $('flipBtn').onclick = () => {
    const d = chair.data; if (!d || !d.canFlip || chair.animating) return;
    const from = d.chairs[chair.shown].coords, to = d.chairs[1 - chair.shown].coords;
    const frames = flipFrames(from, to, 28);
    chair.animating = true; $('flipBtn').disabled = true; chair.keepView = true;
    let i = 0;
    const step = () => {
      if (!chair.data || chair.data !== d){ chair.animating = false; chair.keepView = false; return; }
      if (i < frames.length - 1){ drawChair(frames[i]); i++; setTimeout(step, 33); return; }
      chair.shown = 1 - chair.shown; chair.animating = false;
      drawChair(); chair.keepView = false;
      renderChairInfo();
    };
    step();
  };
  $('chairHLabels').addEventListener('change', () => drawChair());
  $('chairSpin').addEventListener('change', () => { const v = chairViewer(); if (v){ v.spin($('chairSpin').checked ? 'y' : false); v.render(); } });
  window.addEventListener('resize', () => { if (chair.viewer){ chair.viewer.resize(); chair.viewer.render(); } });

  // ---------- tabs ----------
  all('.tab').forEach(t => t.addEventListener('click', () => {
    all('.tab').forEach(x => x.setAttribute('aria-selected', String(x === t)));
    all('.view').forEach(v => v.classList.toggle('active', v.id === t.dataset.view));
    if (t.dataset.view === 'v3d' && viewer){ viewer.resize(); viewer.render(); }
    if (t.dataset.view === 'vchair') updateChair();
    if (t.dataset.view === 'vnewman') newman.update();
  }));
  window.addEventListener('resize', () => { if (viewer){ viewer.resize(); viewer.render(); } });

  // ---------- toolbar tooltips ----------
  // The editor's toolbar is drawn on a canvas (2 columns x 17 rows), so we map the pointer to a cell.
  const TOOLBAR = [
    [['Clear all','Erase the whole drawing.'], ['Undo','Undo the last change.']],
    [['Clean up','Tidy the drawing: even bond lengths and angles.'], ['Zoom','Drag up or down on the canvas to zoom in or out.']],
    [['Lasso select','Drag around atoms to select them, then drag to move or press Delete to remove.'], ['Atom mapping','For reactions only; not used here.']],
    [['Atom properties','Click an atom to set a custom label or advanced query features.'], ['Stereo group (abs / and / or)','Marks how stereocentres relate, e.g. racemic or relative stereo. Click the small arrow for options.']],
    [['Eraser','Click an atom or bond to delete it.'], ['Text','Add a text note (not part of the molecule).']],
    [['Bond','Drag from an atom to draw a bond. Click an existing bond to make it double; click again for triple.'], ['Chain','Drag to draw a zig-zag carbon chain of any length.']],
    [['Wedge bond','Bond pointing toward you (out of the page). Use for R/S stereo.'], ['Hashed bond','Bond pointing away from you (into the page). Use for R/S stereo.']],
    [['Cyclopropane ring','Click empty space, or click an atom or bond to fuse the ring onto it.'], ['Cyclobutane ring','Click empty space, or click an atom or bond to fuse the ring onto it.']],
    [['Cyclopentane ring','Click empty space, or click an atom or bond to fuse the ring onto it.'], ['Cyclohexane ring','Click empty space, or click an atom or bond to fuse the ring onto it.']],
    [['Cycloheptane ring','Click empty space, or click an atom or bond to fuse the ring onto it.'], ['Benzene ring','Aromatic six-membered ring. Click an atom or bond to fuse it on.']],
    [['Positive charge','Click an atom to add +1 charge.'], ['Negative charge','Click an atom to add −1 charge.']],
    [['Carbon (C)','Click an atom to change it to carbon, or empty space to add one.'], ['Silicon (Si)','Click an atom to change it to silicon.']],
    [['Nitrogen (N)','Click an atom to change it to nitrogen.'], ['Phosphorus (P)','Click an atom to change it to phosphorus.']],
    [['Oxygen (O)','Click an atom to change it to oxygen.'], ['Sulfur (S)','Click an atom to change it to sulfur.']],
    [['Fluorine (F)','Click an atom to change it to fluorine.'], ['Chlorine (Cl)','Click an atom to change it to chlorine.']],
    [['Bromine (Br)','Click an atom to change it to bromine.'], ['Iodine (I)','Click an atom to change it to iodine.']],
    [['Hydrogen (H)','Add an explicit hydrogen, e.g. to set stereo with a wedged H.'], ['Other element','Open the periodic table to pick any element.']],
  ];
  (function setupToolbarTips(){
    const tip = $('tip');
    let timer = 0, lastKey = '';
    const hide = () => { clearTimeout(timer); tip.classList.remove('show'); lastKey = ''; };
    const canvas = () => {
      const find = (root) => {
        const c = root.querySelector('canvas'); if (c) return c;
        for (const el of root.querySelectorAll('*')) if (el.shadowRoot){ const x = find(el.shadowRoot); if (x) return x; }
        return null;
      };
      return find($('editor'));
    };
    const onMove = (e) => {
      const c = canvas(); if (!c){ hide(); return; }
      const r = c.getBoundingClientRect();
      const x = e.clientX - r.left, y = e.clientY - r.top;
      if (x < 0 || y < 0 || x > r.width || y > r.height){ if (lastKey) hide(); return; }
      const col = x < r.width / 2 ? 0 : 1;
      const row = Math.floor(y / (r.height / TOOLBAR.length));
      const item = TOOLBAR[row] && TOOLBAR[row][col];
      if (!item){ hide(); return; }
      const key = row + ':' + col;
      const place = () => {
        const left = Math.min(r.right + 10, window.innerWidth - 270);
        tip.style.left = left + 'px';
        tip.style.top = Math.max(8, Math.min(e.clientY - 14, window.innerHeight - 80)) + 'px';
      };
      if (key === lastKey){ if (tip.classList.contains('show')) place(); return; }
      hide(); lastKey = key;
      timer = setTimeout(() => {
        tip.innerHTML = `<b>${item[0]}</b>${item[1]}`;
        place(); tip.classList.add('show');
      }, 700);
    };
    window.addEventListener('mousemove', onMove, true);
    window.addEventListener('mousedown', hide, true);
    window.addEventListener('scroll', hide, true);
  })();

  // ---------- circle gesture -> ring of any size ----------
  (function setupRingGesture(){
    const drawCanvas = () => {
      const find = (root) => {
        const cs = root.querySelectorAll('canvas'); if (cs.length) return cs[cs.length - 1];
        for (const el of root.querySelectorAll('*')) if (el.shadowRoot){ const x = find(el.shadowRoot); if (x) return x; }
        return null;
      };
      return find($('editor'));
    };
    let pts = null, snap = null, rect = null, pending = null;
    const pop = $('ringPop'), ghost = $('ringGhost');

    window.addEventListener('pointerdown', (e) => {
      if (pop.classList.contains('show')) return;
      const c = drawCanvas(); if (!c) return;
      const r = c.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom){ pts = null; return; }
      rect = r; pts = [[e.clientX, e.clientY]];
      snap = editor.getMolecule().getCompactCopy();
    }, true);
    window.addEventListener('pointermove', (e) => { if (pts && e.buttons) pts.push([e.clientX, e.clientY]); }, true);
    window.addEventListener('pointerup', (e) => {
      if (!pts) return;
      const p = pts; pts = null; p.push([e.clientX, e.clientY]);
      const circle = detectCircle(p);
      if (!circle) return;
      // let the editor finish handling this gesture, then decide
      setTimeout(() => {
        const live = editor.getMolecule();
        for (let i = 0; i < live.getAllAtoms(); i++) if (live.isSelectedAtom(i)) return; // it was a lasso selection
        // undo whatever the drag did to the drawing, keeping coordinates as they were
        live.clear(); snap.copyMolecule(live); editor.moleculeChanged();
        openPopup(circle);
      }, 0);
    }, true);

    function detectCircle(p){
      if (p.length < 12) return null;
      let cx = 0, cy = 0; for (const [x,y] of p){ cx += x; cy += y; } cx /= p.length; cy /= p.length;
      const rs = p.map(([x,y]) => Math.hypot(x - cx, y - cy));
      const mean = rs.reduce((a,b) => a + b, 0) / rs.length;
      if (mean < 14) return null;
      const sd = Math.sqrt(rs.reduce((a,b) => a + (b - mean) ** 2, 0) / rs.length);
      if (sd / mean > 0.35) return null;
      const close = Math.hypot(p[0][0] - p[p.length-1][0], p[0][1] - p[p.length-1][1]);
      if (close > mean * 0.9) return null;
      let swept = 0;
      for (let i = 1; i < p.length; i++){
        let d = Math.atan2(p[i][1]-cy, p[i][0]-cx) - Math.atan2(p[i-1][1]-cy, p[i-1][0]-cx);
        if (d > Math.PI) d -= 2*Math.PI; if (d < -Math.PI) d += 2*Math.PI;
        swept += d;
      }
      if (Math.abs(swept) < Math.PI * 1.6) return null;
      return { cx, cy, r: mean };
    }

    function openPopup(c){
      pending = c;
      ghost.setAttribute('width', c.r * 2 + 8); ghost.setAttribute('height', c.r * 2 + 8);
      ghost.style.left = (c.cx - c.r - 4) + 'px'; ghost.style.top = (c.cy - c.r - 4) + 'px';
      ghost.innerHTML = `<circle cx="${c.r+4}" cy="${c.r+4}" r="${c.r}" fill="rgba(47,91,211,.06)" stroke="#2f5bd3" stroke-dasharray="4 4" stroke-width="1.5"/>`;
      ghost.style.display = 'block';
      pop.classList.add('show');
      const pw = pop.offsetWidth, ph = pop.offsetHeight;
      pop.style.left = Math.max(8, Math.min(c.cx - pw / 2, window.innerWidth - pw - 8)) + 'px';
      pop.style.top = Math.max(8, Math.min(c.cy + c.r + 10, window.innerHeight - ph - 8)) + 'px';
      const inp = $('ringSize'); inp.focus(); inp.select();
    }
    function closePopup(){ pop.classList.remove('show'); ghost.style.display = 'none'; pending = null; }

    pop.addEventListener('submit', (e) => {
      e.preventDefault();
      const n = Math.round(Number($('ringSize').value));
      if (!pending || !(n >= 3 && n <= 40)){ $('ringSize').focus(); return; }
      const c = drawCanvas(); const r = c.getBoundingClientRect();
      addRing(n, pending.cx - r.left, pending.cy - r.top);
      closePopup();
    });
    $('ringCancel').onclick = closePopup;
    pop.addEventListener('keydown', (e) => { if (e.key === 'Escape') closePopup(); });
    document.addEventListener('pointerdown', (e) => { if (pending && !e.composedPath().includes(pop)) closePopup(); });

    function addRing(n, x, y){
      const m = editor.getMolecule();
      let b = 0;
      try { b = m.getAllBonds() ? m.getAverageBondLength(true) : 0; } catch {}
      if (!(b > 5)) b = 24;
      const R = b / (2 * Math.sin(Math.PI / n));
      const ids = [];
      for (let i = 0; i < n; i++){
        const a = m.addAtom(6);
        const t = -Math.PI / 2 + (2 * Math.PI * i) / n;
        m.setAtomX(a, x + R * Math.cos(t)); m.setAtomY(a, y + R * Math.sin(t));
        ids.push(a);
      }
      for (let i = 0; i < n; i++) m.addBond(ids[i], ids[(i + 1) % n]);
      editor.moleculeChanged();
      onMoleculeChanged();
    }
  })();

  // plain tooltips for the page's own controls
  const titles = { ballstick:'Atoms as small balls joined by sticks', stick:'Bonds only, as thick sticks', spacefill:'Atoms at their van der Waals size: the molecule\u2019s real \u201cfilled\u201d shape', wire:'Thin lines only' };
  all('#styleSeg button').forEach(b => b.title = titles[b.dataset.style]);
  $('nameItBtn').title = 'Name this structure with the built-in IUPAC namer';
  $('copyBtn').title = 'Copy the SMILES text for this structure';
  $('clearBtn').title = 'Erase the whole drawing';


  // ---------- examples ----------
  for (const [label, smiles] of EXAMPLES){
    const b = document.createElement('button'); b.type = 'button'; b.className = 'chip'; b.textContent = label;
    b.onclick = () => { $('nameInput').value = smiles; buildFromInput(); };
    $('chips').appendChild(b);
  }

  // start with a friendly example
  loadMolecule(OCL.Molecule.fromSmiles('CC(C)CCO'));

  // Reactions window + mechanism viewer (code lives in reactions-ui.js / mech-view.js)
  watchChemText(first('.lab'));
  window.reactions = mountReactions({ OCL, editor, loadMolecule, set3DExtras, getMol: () => state.mol, naming: { pubchemProps: noLookup, opsin: noLookup, compareMols, nameMolecule } })
    .catch((e) => { console.error(e); const m = $('rxMsg'); m.hidden = false; m.className = 'msg bad'; m.textContent = 'The Reactions window couldn’t load: ' + e.message; });
  const reactions = await window.reactions;
  const cat = await fetch(HERE + 'data/reagents.json').then((r) => r.json());

  // the Homework tab (homework.js): needs the Reactions engine's data, so it is built only when that loaded
  let homework = null;
  if (reactions){
    try { homework = mountHomework({ OCL, root: $('hwBody'), reactions, getMol: () => state.mol, nameMolecule: (O, m) => nameMolecule(O, m), store: opts.problems }); }
    catch (e) { console.error(e); $('hwBody').textContent = 'The Homework tab couldn’t load: ' + e.message; }
  }

  // ---------- what the Library can ask of the Lab ----------
  return {
    // a molecule from a lesson: the Molecule section, with the structure drawn
    openSmiles(smiles){
      const m = trySmiles(smiles); if (!m) return false;
      if (reactions) reactions.setApp('mol');
      loadMolecule(m);
      return true;
    },
    // a drawing as it is (coordinates, wedges and dashes kept), for the Draw window: used by tests and by lessons that show a drawn structure
    openMolfile(text){
      let m; try { m = OCL.Molecule.fromMolfile(String(text)); } catch { return false; }
      if (!m || !m.getAllAtoms()) return false;
      loadMolecule(m);
      return true;
    },
    // a reaction from a lesson: the Reactions section with the substrate and the reagent set and Predict already run
    openReaction(smiles, reagentText){
      const m = trySmiles(smiles); if (!m) return false;
      if (!reactions) return this.openSmiles(smiles);
      const seq = parseSequence(cat, reagentText);
      const steps = seq && seq.steps ? seq.steps : [parseStep(cat, reagentText)];
      if (steps.some((s) => s.error)){ this.openSmiles(smiles); return false; }
      reactions.setApp('rx');
      reactions.runSteps(smiles, steps);
      return true;
    },
    // the Library has a newer list of saved Homework problems (the account copy arrived after the Lab opened)
    problemsChanged(){ if (homework) homework.refresh(); },
    // the Lab came back onto the page: the editor and the 3D views size themselves again
    shown(){
      window.dispatchEvent(new Event('resize'));
      apply3DStyle();   // puts the spin back as the checkbox says
      if (chair.viewer){ chair.viewer.spin($('chairSpin').checked ? 'y' : false); chair.viewer.render(); }
    },
    // the Lab left the page: stop anything that moves
    pause(){
      if (viewer){ viewer.spin(false); viewer.render(); }
      if (chair.viewer){ chair.viewer.spin(false); chair.viewer.render(); }
    },
  };
}

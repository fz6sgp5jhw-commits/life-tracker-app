// Homework: the Lab's third tab. One problem, one screen at a time:
//   (a) the problem: a molecule, the reagent steps, and where to stop,
//   (b) my guess: free text, optional wedge/dash notes, "not sure", and how sure,
//   (c) the result: the engine's product, why, and the mechanism and 3D (closed until opened).
// "Show me" is always there. It is recorded as shown, not solved, and the student can't mark a shown problem.
//
// The rule for this file: nothing about the answer exists until the result screen is built. The engine is not
// run, no product is drawn, no name is made, and nothing is put in the hash, a tooltip or an aria-label before
// that. (The molecule the student typed, and the reagents, are theirs, so those are shown freely.)
// All chemistry comes from predict.js (the same engine as the Reactions tab); nothing here works out a product.

import { runSequence, stepOptions } from './predict.js';
import { parseStep, reagentById } from './reagents.js';
import { ADD_TEMPLATES } from './mech-templates.js';
import { svgOf, show3d, drawMechanism, addStereo } from './embed.js';
import { orientLike } from './orient.js';

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const MAX_STEPS = 3;       // the engine's sequence limit
const KEEP = 20;           // problems kept; the screen lists the newest few
const SHOW = 6;
const CONFIDENCE = [[1, 'Just guessing'], [2, 'Fairly sure'], [3, 'Certain']];
const MARKS = [['right', 'Right'], ['partly', 'Partly'], ['missed', 'Missed']];
const smooth = () => (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth');

// ---------- the rows the student typed -> the steps the engine runs (also used by the tests) ----------
// Only the first `stopAfter` rows run ('all' = every row). A two-part reagent whose second part is also among the rows
// ("BH3" then "H2O2, NaOH") becomes ONE step, exactly like a typed "1) BH3 2) H2O2, NaOH". Stopping after the first row
// leaves BH3 alone, so it gives the organoborane. → { steps, rows } or { error, at }.
export function planSteps(cat, rows, stopAfter){
  const n = stopAfter === 'all' ? rows.length : Math.min(Number(stopAfter) || rows.length, rows.length);
  const steps = [];
  for (let i = 0; i < n; i++){
    const step = parseStep(cat, rows[i].reagents || '');
    if (step.error) return { error: `Step ${i + 1}: ${step.error}`, at: i };
    const prev = steps[steps.length - 1];
    const partner = prev && prev.reagent.mergeNext && prev.reagent.pairs && prev.reagent.pairs[step.reagent.id];
    if (partner){
      const reagent = reagentById(cat, partner);
      steps[steps.length - 1] = { ...prev, text: `${prev.text}; ${step.text}`, reagent, solvent: reagent.solvent || null, heat: prev.heat || step.heat, rows: [...prev.rows, i] };
      continue;
    }
    steps.push({ ...step, rows: [i] });
  }
  return { steps };
}

// ---------- saved problems ----------
// `store` is { load(), save(list) }. The Library passes one that also writes the account copy when it has one;
// without it (a test page) the list lives in this browser only.
const localStore = {
  load(){ try { return JSON.parse(localStorage.getItem('learn:lab-problems')) || []; } catch { return []; } },
  save(list){ try { localStorage.setItem('learn:lab-problems', JSON.stringify(list)); } catch {} },
  remove(id){ this.save(this.load().filter((p) => p.id !== id)); },
};
// A close call in the Lab's own words says "One stereoisomer" for a single-enantiomer start; here the major and
// the minor product are told apart (the engine's wording is left as it is for the other tabs).
const HW_REASONS = {
  single_isomer_close: 'The starting material is a single enantiomer, so the major product is a single enantiomer. The minor product is a different stereoisomer of it (it comes from the other face).',
};
const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

export function mountHomework(ctx){
  const { OCL, root, reactions, getMol, nameMolecule } = ctx;
  const store = ctx.store || localStore;
  const { data, texts } = reactions;
  const cat = data.cat;
  const reason = (k) => HW_REASONS[k] || data.rules.reasons[k] || data.additions.reasons[k] || k;

  // the screen's state: which stage, and the problem being worked on (a draft until it is saved)
  let stage = 'enter';
  let rec = null;                         // the saved record being worked on, or null for a new one
  let draft = blank();
  let view = null;                        // the live result (engine objects) while the result screen is up
  let confirmDelete = null;               // id of the recent problem waiting for a second press

  function blank(){ return { smiles: '', drawing: null, drawnAs: null, rows: [{ reagents: '' }], stopAfter: 'all', guess: '', notes: '', notSure: false, confidence: null }; }
  const list = () => store.load().filter((p) => p && p.id);
  function put(record){
    const all = list().filter((p) => p.id !== record.id);
    record.edited = Date.now();           // the copy with the later edit wins when two devices are joined
    all.unshift(record);
    store.save(all.sort((a, b) => b.at - a.at).slice(0, KEEP));
  }

  // ---------- small helpers ----------
  const molOf = (smi) => { const m = OCL.Molecule.fromSmiles(smi); if (!m.getAllAtoms()) throw new Error('empty'); m.inventCoordinates(); return m; };
  // the starting material, as the student drew it when there is a drawing for exactly this molecule, else its one layout
  function drawnMol(smi, drawing){
    if (!drawing) return null;
    try {
      const m = OCL.Molecule.fromMolfile(drawing);
      m.ensureHelperArrays(OCL.Molecule.cHelperParities);
      return m.getAllAtoms() && m.getIDCode() === molOf(smi).getIDCode() ? m : null;
    } catch { return null; }
  }
  const startMol = (smi, drawing) => drawnMol(smi, drawing) || molOf(smi);
  const pic = (smi, w = 220, h = 140, drawing = null) => { try { return svgOf(OCL, startMol(smi, drawing), w, h, true); } catch { return ''; } };
  const rowsText = (rows) => rows.map((r, i) => `${i + 1}) ${r.reagents}`).join('  ');
  const stopText = (stopAfter, n) => (stopAfter === 'all' || Number(stopAfter) >= n ? (n > 1 ? 'all the steps' : 'the step') : `step ${stopAfter}`);
  const q = (sel) => root.querySelector(sel);
  const qa = (sel) => [...root.querySelectorAll(sel)];
  const seg = (items, current, attr) => items.map(([v, label]) => `<button type="button" class="chip" ${attr}="${esc(v)}" aria-pressed="${String(String(current) === String(v))}">${esc(label)}</button>`).join('');
  const progress = (n) => `<ol class="hw-progress" aria-label="Where you are">${['The problem', 'My guess', 'Result'].map((t, i) => `<li${i + 1 === n ? ' aria-current="step"' : ''}>${i + 1} ${t}</li>`).join('')}</ol>`;

  // ---------- screen (a): the problem ----------
  function renderEnter(){
    stage = 'enter';
    const rows = draft.rows;
    root.innerHTML = progress(1)
      + '<h3 class="hw-h">The molecule</h3>'
      + `<div class="hw-mol" id="hwMolPic">${draft.smiles ? pic(draft.smiles, 220, 140, draft.drawing) : '<span class="hint">None yet.</span>'}</div>`
      + `<form class="search" id="hwSmilesForm"><input id="hwSmiles" type="text" autocomplete="off" spellcheck="false" aria-label="The molecule as a SMILES" placeholder="A SMILES, e.g. CC1=CCCC[C@H]1C" value="${esc(draft.smiles)}"><button type="submit" id="hwSetSmiles">Use this</button></form>`
      + '<div class="row"><button type="button" id="hwUseLab">Use the Lab’s molecule</button><span class="hint">Or draw it in the Draw window, then press this.</span></div>'
      + '<h3 class="hw-h">The steps</h3>'
      + `<div id="hwRows">${rows.map((r, i) => `<div class="hw-row"><label for="hwRow${i}">Step ${i + 1}</label><input id="hwRow${i}" type="text" data-row="${i}" autocomplete="off" spellcheck="false" placeholder="${i === 0 ? 'e.g. BH3, or HBr, or NaOEt, EtOH, heat' : 'e.g. H2O2, NaOH'}" value="${esc(r.reagents)}"><span class="hint" data-hint="${i}"></span></div>`).join('')}</div>`
      + `<div class="row"><button type="button" id="hwAddStep" ${rows.length >= MAX_STEPS ? 'disabled' : ''}>+ Add a step</button><button type="button" id="hwDelStep" ${rows.length < 2 ? 'disabled' : ''}>Remove the last step</button></div>`
      + (rows.length > 1 ? `<h3 class="hw-h">Predict the product after</h3><div class="seg" id="hwStop">${seg([...rows.slice(0, -1).map((r, i) => [i + 1, `Step ${i + 1}`]), ['all', 'All the steps']], draft.stopAfter, 'data-stop')}</div>` : '')
      + '<div class="msg" id="hwMsg" role="status"></div>'
      + '<div class="row"><button type="button" class="primary" id="hwNext">Next: my guess</button><button type="button" id="hwShowMe1">Show me</button></div>'
      + '<p class="hint hw-note">Show me is always here. It is recorded as shown, not solved.</p>'
      + '<div id="hwRecent"></div>';
    renderRecent();
    refreshHints();
    q('#hwSmilesForm').onsubmit = (e) => { e.preventDefault(); setSmiles(q('#hwSmiles').value); };
    q('#hwSmiles').oninput = () => { draft.smiles = q('#hwSmiles').value.trim(); if (draft.smiles !== draft.drawnAs) draft.drawing = null; };
    q('#hwUseLab').onclick = useLab;
    for (const inp of qa('[data-row]')) inp.oninput = () => { draft.rows[Number(inp.dataset.row)].reagents = inp.value; refreshHints(); };
    q('#hwAddStep').onclick = () => { draft.rows.push({ reagents: '' }); renderEnter(); q(`#hwRow${draft.rows.length - 1}`).focus(); };
    q('#hwDelStep').onclick = () => { draft.rows.pop(); if (draft.stopAfter !== 'all' && draft.stopAfter >= draft.rows.length) draft.stopAfter = 'all'; renderEnter(); };
    for (const b of qa('[data-stop]')) b.onclick = () => { draft.stopAfter = b.dataset.stop === 'all' ? 'all' : Number(b.dataset.stop); renderEnter(); };
    q('#hwNext').onclick = () => { if (checkProblem()) goGuess(); };
    q('#hwShowMe1').onclick = () => { if (checkProblem()) showMe(); };
  }
  function setSmiles(text){
    const t = String(text || '').trim();
    if (!t){ say('Type a SMILES first.'); return; }
    try { molOf(t); } catch { say(`I can’t read “${t}” as a SMILES. (A name needs PubChem or OPSIN, which this page can’t reach; draw it instead.)`); return; }
    draft.smiles = t; draft.drawing = null; say('');       // typed: no drawing, one layout for every picture
    q('#hwMolPic').innerHTML = pic(t);
    q('#hwSmiles').value = t;
  }
  function useLab(){
    const m = getMol();
    if (!m || !m.getAllAtoms()){ say('The Draw window is empty. Draw a molecule first.'); return; }
    const smi = m.toIsomericSmiles();
    setSmiles(smi);
    // keep the drawing itself (coordinates and wedges), so every picture here can match the student's paper
    try { draft.drawing = m.toMolfile(); draft.drawnAs = smi; q('#hwMolPic').innerHTML = pic(smi, 220, 140, draft.drawing); } catch { draft.drawing = null; }
  }
  function say(text, kind = 'bad'){ const m = q('#hwMsg'); if (!m) return; m.textContent = text; m.className = 'msg ' + kind; }
  // the reagent each row was read as: only the reagent's own name, never anything about the answer
  function refreshHints(){
    draft.rows.forEach((r, i) => {
      const h = q(`[data-hint="${i}"]`); if (!h) return;
      if (!r.reagents.trim()){ h.textContent = ''; return; }
      const s = parseStep(cat, r.reagents);
      h.textContent = s.error ? s.error : 'read as ' + s.reagent.label;
      h.classList.toggle('hw-bad', !!s.error);
    });
  }
  // everything needed to go on: a readable molecule and steps the engine knows (nothing is predicted here)
  function checkProblem(){
    if (!draft.smiles){ say('Choose the molecule first: type a SMILES, or draw it and press “Use the Lab’s molecule”.'); return false; }
    try { molOf(draft.smiles); } catch { say(`I can’t read “${draft.smiles}” as a SMILES.`); return false; }
    if (draft.rows.some((r) => !r.reagents.trim())){ say('Fill in every step, or remove the empty one.'); return false; }
    const plan = planSteps(cat, draft.rows, draft.stopAfter);
    if (plan.error){ say(plan.error); return false; }
    return true;
  }
  // a new saved record from the draft's problem (a changed problem is a new record, so the old one stays in Recent)
  function saveProblem(){
    const same = rec && rec.smiles === draft.smiles && (rec.drawing || null) === (draft.drawing || null) && rowsText(rec.steps) === rowsText(draft.rows) && String(rec.stopAfter) === String(draft.stopAfter);
    if (!same) rec = { v: 1, id: newId(), at: Date.now(), source: 'engine', idea: null, guess: null, confidence: null, result: null, shown: false, selfMark: null };
    rec.smiles = draft.smiles;
    rec.drawing = draft.drawing || null;
    rec.stopAfter = draft.stopAfter;
    rec.steps = draft.rows.map((r) => { const s = parseStep(cat, r.reagents); return { reagents: r.reagents.trim(), solvent: s.solvent || null, heat: !!s.heat, light: !!s.light }; });
    rec.at = Date.now();
    put(rec);
  }

  // ---------- screen (b): my guess ----------
  function goGuess(){ saveProblem(); renderGuess(); }
  function renderGuess(){
    stage = 'guess';
    root.innerHTML = progress(2)
      + `<div class="hw-recap"><div class="hw-mol">${pic(rec.smiles, 200, 120, rec.drawing)}</div><p class="hw-steps">${esc(rowsText(rec.steps))}<br><span class="hint">Predict the product after ${esc(stopText(rec.stopAfter, rec.steps.length))}.</span></p></div>`
      + '<h3 class="hw-h">What do you think forms?</h3>'
      + `<textarea id="hwGuess" rows="3" spellcheck="false" aria-label="My guess" placeholder="Name it, give a SMILES, or describe it in words">${esc(draft.guess)}</textarea>`
      + `<label class="toggle"><input type="checkbox" id="hwNotSure" ${draft.notSure ? 'checked' : ''}> I’m not sure</label>`
      + `<details><summary>Add wedge and dash notes (optional)</summary><input id="hwNotes" type="text" autocomplete="off" aria-label="Wedge and dash notes" placeholder="e.g. OH on a wedge, CH3 on a dash" value="${esc(draft.notes)}"></details>`
      + '<h3 class="hw-h">How sure are you?</h3>'
      + `<div class="seg" id="hwConf">${seg(CONFIDENCE, draft.confidence, 'data-conf')}</div>`
      + '<div class="row"><button type="button" class="primary" id="hwSee">See the result</button><button type="button" id="hwShowMe2">Show me</button><button type="button" id="hwBack">Back</button></div>'
      + '<p class="hint hw-note">Show me is always here. It is recorded as shown, not solved.</p>';
    const gate = () => { q('#hwSee').disabled = !((draft.guess.trim() || draft.notSure) && (draft.notSure || draft.confidence)); };
    q('#hwGuess').oninput = () => { draft.guess = q('#hwGuess').value; gate(); saveGuess(); };
    q('#hwNotSure').onchange = () => { draft.notSure = q('#hwNotSure').checked; gate(); saveGuess(); };
    q('#hwNotes').oninput = () => { draft.notes = q('#hwNotes').value; saveGuess(); };
    for (const b of qa('[data-conf]')) b.onclick = () => { draft.confidence = Number(b.dataset.conf); for (const x of qa('[data-conf]')) x.setAttribute('aria-pressed', String(x === b)); gate(); saveGuess(); };
    q('#hwSee').onclick = () => { saveGuess(); goResult(false); };
    q('#hwShowMe2').onclick = () => { saveGuess(); showMe(); };
    q('#hwBack').onclick = renderEnter;
    gate();
  }
  // the guess is kept as it is typed, so a reload doesn't lose it
  function saveGuess(){
    if (!rec) return;
    rec.guess = { text: draft.guess, notes: draft.notes, notSure: draft.notSure };
    rec.confidence = draft.notSure ? null : draft.confidence;
    put(rec);
  }

  // ---------- screen (c): the result ----------
  function showMe(){ saveProblem(); goResult(true); }
  function goResult(shown){
    if (shown) rec.shown = true;
    compute();
    rec.result = {
      product: view.final ? view.final.product.smiles : null,
      name: view.final ? view.final.name : null,
      stepProducts: view.steps.filter((s) => s.product).map((s) => s.product.smiles),
      notCovered: view.stopKey || null,
      closeCall: !!(view.final && view.final.closeCall),
      rules: view.final ? view.final.rules : [],
    };
    put(rec);
    renderResult();
  }
  // run the engine on the saved problem. The only place the answer is made.
  function compute(){
    const mol = molOf(rec.smiles);
    const plan = planSteps(cat, rec.steps, rec.stopAfter);
    const run = runSequence(OCL, mol, plan.steps, data);
    const steps = run.steps.map((s, k) => {
      const spec = plan.steps[k];
      const out = { text: spec.text, input: s.input, res: s.res, stop: s.stop, product: s.chosen ? s.chosen.product : null, option: s.chosen };
      return out;
    });
    // the pictures: the starting material as drawn, and each product turned the way its starting material is drawn
    let ref = startMol(rec.smiles, rec.drawing);
    for (const s of steps){
      if (!s.product) break;
      s.picIn = ref;
      s.picOut = orientLike(OCL, ref, s.product.mol) || s.product.mol;
      ref = s.picOut;
    }
    const last = steps[steps.length - 1];
    view = { smiles: rec.smiles, plan, run, steps, final: null, stopKey: null };
    const stopped = steps.find((s) => s.stop);
    if (stopped){ view.stopKey = stopped.stop; view.stopStep = steps.indexOf(stopped); view.stopRes = stopped.res; return; }
    const res = last.res, opt = last.option, p = opt.product;
    const a = res.addition || null;
    const out = res.pathways[opt.pw];
    let name = null;
    try { const r = nameMolecule(OCL, p.mol); name = r && r.name ? String(r.name).replace(/\.$/, '') : null; } catch { name = null; }
    const close = !!(a && a.closeCall);
    const rules = (res.reasons || []).filter((k) => !(close && k === 'face_tier2')).map((k) => (close && k === 'single_isomer' ? 'single_isomer_close' : k));
    view.final = {
      step: last, pw: opt.pw, product: p, name, res, out, addition: a,
      closeCall: !!(a && a.closeCall),
      // the close-call sentence has its own badge, so the stereo note is asked for without it
      stereoNote: opt.pw === 'Addition' && a ? closeNote(addStereo(p, { ...a, closeCall: false }, out), close) : '',
      rules, warnings: res.warnings || [],
      others: otherProducts(res, opt, p),
      mechanism: opt.pw === 'Addition' && a && a.template && !!ADD_TEMPLATES[a.template],
    };
  }
  // the products that are NOT the answer shown, in plain words. (The answer itself, and a co-product like formaldehyde, are not listed.)
  function otherProducts(res, opt, p){
    const noStereo = (m) => OCL.CanonizerUtil.getIDCode(m, OCL.CanonizerUtil.NOSTEREO);
    const mine = noStereo(p.mol);
    return stepOptions(res).filter((o) => o.product !== p && o.product.smiles !== p.smiles && !o.product.coproduct).map((o) => {
      const rank = o.product.rank === 'minor' ? 'a minor product' : o.product.rank === 'competing' ? 'a competing product' : 'another product';
      if (o.pw !== opt.pw) return `${rank}, by ${o.pw}`;
      return noStereo(o.product.mol) === mine ? `${rank}: the other face (a different stereoisomer)` : `${rank}: the group on the other carbon of the C=C`;
    });
  }
  // on a close call "One stereoisomer" would sit beside "some of the other isomer is likely": the single-enantiomer
  // sentence is said once, in the Why list (major = one enantiomer, minor = a different stereoisomer)
  const closeNote = (text, close) => (close ? text.replace(/^One stereoisomer: the starting material was one enantiomer\.\s*/, '') : text);
  function productCard(p, name, big, mol = p.mol){
    return `<div class="hw-prod${big ? ' hw-big' : ''}"><div class="hw-mol">${svgOf(OCL, mol, big ? 260 : 170, big ? 170 : 110, ['racemic', 'mixture'].includes(p.stereo))}</div>`
      + `<p class="hw-name">${name ? esc(name) : '<span class="hint">No name offline.</span>'}<br><span class="hw-smiles">${esc(p.smiles)}</span></p></div>`;
  }
  function renderResult(){
    stage = 'result';
    const v = view, f = v.final;
    const stepLines = v.steps.map((s, k) => {
      if (!s.product) return '';
      const last = !v.stopKey && k === v.steps.length - 1;   // the last step's product is the answer: the big card
      return `<div class="hw-line"><div class="hw-mol">${svgOf(OCL, s.picIn, 150, 100, true)}</div><div class="hw-arrow"><span>${esc(s.text)}</span><i aria-hidden="true">→</i></div>${last ? productCard(s.product, f.name, true, s.picOut) : productCard(s.product, null, false, s.picOut)}</div>`;
    }).join('');
    let h = progress(3);
    if (rec.shown) h += '<div class="msg ok" role="status">You asked to be shown. This is recorded as shown, not solved.</div>';
    // the first line below already shows the starting material, so the recap has no picture when there is one
    const shownBelow = v.steps.some((s) => s.product);
    h += `<div class="hw-recap">${shownBelow ? '' : `<div class="hw-mol">${pic(rec.smiles, 200, 120, rec.drawing)}</div>`}<p class="hw-steps">${esc(rowsText(rec.steps))}<br><span class="hint">Product after ${esc(stopText(rec.stopAfter, rec.steps.length))}.</span></p></div>`;
    h += guessRecap();
    if (v.stopKey) h += notCoveredHtml();
    else {
      h += `<h3 class="hw-h">The product</h3>${stepLines}`;
      if (f.stereoNote) h += `<p class="hint">${esc(f.stereoNote)}</p>`;
      if (f.closeCall) h += `<div class="badge warn" id="hwClose"><b>Close call</b><span>${esc(reason('close_call'))}</span></div>`;
      if (f.others.length) h += `<p class="hint" id="hwOthers">Also formed: ${f.others.map(esc).join('; ')}. The Reactions tab shows each one.</p>`;
      h += '<h3 class="hw-h">Why</h3><ul class="hw-why">' + [...f.rules, ...f.warnings].map((k) => `<li>${esc(reason(k))}</li>`).join('') + '</ul>';
      h += '<div class="row"><button type="button" id="hwMechBtn" aria-expanded="false">Show the mechanism</button><button type="button" id="hw3dBtn" aria-expanded="false">Product in 3D</button></div>'
        + '<div class="hw-mech" id="hwMech" hidden></div><div class="lv hw-lv" id="hw3d" hidden><div class="lv-3d" id="hw3dBox" hidden></div></div>';
      h += selfMarkHtml();
    }
    h += '<div class="row"><button type="button" id="hwOpenRx">Open it in the Reactions tab</button><button type="button" id="hwAnother">Try another step</button><button type="button" id="hwNew">New problem</button></div>';
    root.innerHTML = h;
    wireResult();
    root.scrollIntoView?.({ block: 'start', behavior: smooth() });
  }
  function guessRecap(){
    const g = rec.guess;
    if (!g || (!g.text.trim() && !g.notSure)) return '<p class="hint">You did not write a guess.</p>';
    const conf = CONFIDENCE.find(([n]) => n === rec.confidence);
    return `<div class="hw-guess"><b>Your guess:</b> ${g.notSure && !g.text.trim() ? 'not sure' : esc(g.text)}${g.notes ? ` <span class="hint">(${esc(g.notes)})</span>` : ''}${conf ? ` <span class="hint">· ${esc(conf[1])}</span>` : ''}</div>`;
  }
  // exactly what is missing, in plain words, and the two ways on (no Claude here)
  function notCoveredHtml(){
    const key = view.stopKey, k = view.stopStep;
    const said = view.steps[k] && view.steps[k].text;
    const why = key === 'sequence_site' ? reason('sequence_site') : reason(key);
    const known = data.rules.reasons[key] || data.additions.reasons[key];
    const earlier = view.steps.slice(0, k).filter((s) => s.product).map((s) => s.text);
    return '<div class="msg bad" role="status"><b>The Lab can’t work this out yet.</b> '
      + `Step ${k + 1} (${esc(said || '')}) stops here.</div>`
      + `<p class="hw-missing"><b>What is missing:</b> ${esc(known ? why : 'The rules have no row for this combination, so nothing is guessed.')}</p>`
      + (earlier.length ? `<p class="hint">The steps before it did run (${esc(earlier.join('; '))}); only this one stops.</p>` : '')
      + '<p class="hint">You can try another step, or open it in the Reactions tab to look at the rules it does have.</p>';
  }
  function selfMarkHtml(){
    if (rec.shown) return '<p class="hint">A problem you were shown can’t be marked: there is nothing of yours to check.</p>';
    if (!rec.guess || (!rec.guess.text.trim() && !rec.guess.notSure)) return '';
    return `<h3 class="hw-h">How did your guess do? <span class="hint">(you decide)</span></h3><div class="seg" id="hwMarks">${seg(MARKS, rec.selfMark, 'data-mark')}</div>`;
  }
  function wireResult(){
    for (const b of qa('[data-mark]')) b.onclick = () => {
      rec.selfMark = rec.selfMark === b.dataset.mark ? null : b.dataset.mark;
      put(rec);
      for (const x of qa('[data-mark]')) x.setAttribute('aria-pressed', String(x.dataset.mark === rec.selfMark));
    };
    const f = view.final;
    if (f){
      const mb = q('#hwMechBtn');
      mb.onclick = () => {
        const box = q('#hwMech');
        const open = box.hidden;
        box.hidden = !open; mb.setAttribute('aria-expanded', String(open)); mb.textContent = open ? 'Hide the mechanism' : 'Show the mechanism';
        if (open && !box.dataset.built){
          box.dataset.built = '1';
          if (!f.mechanism){
            box.innerHTML = `<p class="hint">${f.addition && f.addition.oxidation ? 'No mechanism is drawn for this oxidation step.' : 'The step-by-step mechanism for this kind of step is in the Reactions tab.'}</p>`;
            return;
          }
          box.innerHTML = '<p class="hint">Drawing…</p>';
          drawMechanism(box, f.step.input.toIsomericSmiles(), f.step.text, f.name || 'the product');
        }
      };
      const tb = q('#hw3dBtn');
      tb.onclick = () => {
        const wrap = q('#hw3d'), box = q('#hw3dBox');
        const open = wrap.hidden;
        wrap.hidden = !open; tb.setAttribute('aria-expanded', String(open));
        if (open && !box.dataset.built){ box.dataset.built = '1'; show3d(OCL, f.product.mol, box, f.product.stereo === 'racemic' ? 'Drag to turn it. It forms racemic, so one of the two mirror images is shown.' : ''); }
        else if (open && box._v){ box.hidden = false; box._v.resize(); box._v.render(); }
      };
    }
    q('#hwOpenRx').onclick = openInReactions;
    q('#hwAnother').onclick = () => { draft = draftFrom(rec); rec = null; renderEnter(); q('#hwRow0').focus(); };
    q('#hwNew').onclick = () => { draft = blank(); rec = null; view = null; renderEnter(); };
  }
  // the problem's steps in the Reactions tab: the substrate is loaded and Predict has been run there
  function openInReactions(){
    const plan = planSteps(cat, rec.steps, rec.stopAfter);
    if (plan.error) return;
    reactions.setApp('rx');
    reactions.runSteps(rec.smiles, plan.steps);
  }

  // ---------- recent problems ----------
  function draftFrom(r){
    return { smiles: r.smiles, drawing: r.drawing || null, drawnAs: r.drawing ? r.smiles : null, rows: r.steps.map((s) => ({ reagents: s.reagents })), stopAfter: r.stopAfter,
      guess: r.guess ? r.guess.text : '', notes: r.guess ? r.guess.notes : '', notSure: !!(r.guess && r.guess.notSure), confidence: r.confidence || null };
  }
  function stateText(r){
    if (r.shown) return 'shown';
    if (!r.result) return r.guess && (r.guess.text.trim() || r.guess.notSure) ? 'guessed, no result yet' : 'no guess yet';
    return r.selfMark ? `result seen, marked ${r.selfMark}` : 'result seen';
  }
  function renderRecent(){
    const box = q('#hwRecent'); if (!box) return;
    const items = list().slice(0, SHOW);
    if (!items.length){ box.innerHTML = ''; return; }
    box.innerHTML = '<h3 class="hw-h">Recent problems</h3><ul class="hw-recent">'
      + items.map((r) => `<li><span class="hw-rline"><span class="mono">${esc(r.smiles.length > 24 ? r.smiles.slice(0, 23) + '…' : r.smiles)}</span> · ${esc(rowsText(r.steps))}<br><span class="hint">${esc(stateText(r))}</span></span>`
        + `<button type="button" data-open="${esc(r.id)}">Open</button><button type="button" data-del="${esc(r.id)}">${confirmDelete === r.id ? 'Delete it?' : 'Delete'}</button></li>`).join('') + '</ul>';
    for (const b of box.querySelectorAll('[data-open]')) b.onclick = () => reopen(b.dataset.open);
    for (const b of box.querySelectorAll('[data-del]')) b.onclick = () => {
      if (confirmDelete !== b.dataset.del){ confirmDelete = b.dataset.del; renderRecent(); return; }
      confirmDelete = null;
      if (store.remove) store.remove(b.dataset.del); else store.save(list().filter((p) => p.id !== b.dataset.del));
      if (rec && rec.id === b.dataset.del) rec = null;
      renderRecent();
    };
  }
  // a saved problem opens where it was left: no result yet means the guess screen (the answer is still unseen)
  function reopen(id){
    const r = list().find((p) => p.id === id);
    if (!r) return;
    rec = r; draft = draftFrom(r);
    if (r.result) goResult(false); else renderGuess();
  }

  // the Library can hand over a newer list (the account copy arrives after the Lab opened)
  function refresh(){ if (stage === 'enter') renderRecent(); }
  document.addEventListener('lab:tab', (e) => { if (e.detail === 'hw') refresh(); });
  renderEnter();
  return { refresh, planSteps: (rows, stop) => planSteps(cat, rows, stop), state: () => ({ stage, rec, draft }) };
}

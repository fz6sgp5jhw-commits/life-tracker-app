// Biology Lab: draws one molecule from structures/ with 3Dmol, the 3D viewer the chemistry lessons already use.
// What to draw and what to say about it is in content.js.
import { MOLECULES } from './content.js';

// Molecule Lab's own copy works offline; the same version from jsDelivr is the backup.
const VIEWERS = ['../molecule-lab/3Dmol-min.js', 'https://cdn.jsdelivr.net/npm/3dmol@2.5.5/build/3Dmol-min.js'];
let libraryP;
function loadScript(url) {
  return new Promise((ok, bad) => {
    const s = document.createElement('script');
    s.src = url;
    s.onload = () => (window.$3Dmol ? ok(window.$3Dmol) : bad(new Error('no viewer in ' + url)));
    s.onerror = () => bad(new Error('could not load ' + url));
    document.head.appendChild(s);
  });
}
const library = () => (libraryP ||= loadScript(VIEWERS[0]).catch(() => loadScript(VIEWERS[1])));

const files = {};   // each structure is downloaded once
function structure(name) {
  files[name] ||= fetch(`structures/${name}.txt`).then((r) => { if (!r.ok) throw new Error(name + ' ' + r.status); return r.text(); });
  files[name].catch(() => { delete files[name]; });   // so a failed download can be tried again
  return files[name];
}

// Radius of one ball per building block: a letter of RNA is bigger than an amino acid
const BEAD = { P: 3.6, C: 2.6 };

function styleFor(as, color, small, single) {
  if (as === 'ribbon') return { cartoon: { color, thickness: 0.5, arrows: true } };
  if (as === 'both' && single) return styleFor('sticks', color, true);
  if (as === 'both') return { cartoon: { color, thickness: 0.5 }, stick: { color, radius: 0.18 } };
  if (as === 'sticks') return { stick: { color, radius: small ? 0.16 : 0.28 }, sphere: { color, scale: small ? 0.3 : 0.28 } };
  if (as === 'balls') return { sphere: { color, scale: small ? 0.5 : 0.9 }, stick: { color, radius: 0.2 } };
  if (as === 'dot') return { sphere: { color, radius: 1.2 } };
}

export async function createMolecules(host) {
  // the same colour as the box behind it, light or dark
  const paper = () => { const [r, g, b] = getComputedStyle(host.parentElement).backgroundColor.match(/[\d.]+/g).map(Number); return '#' + [r, g, b].map((v) => Math.round(v).toString(16).padStart(2, '0')).join(''); };
  const $3Dmol = await library();
  const viewer = $3Dmol.createViewer(host, { backgroundColor: paper(), antialias: true });
  let mol = null, name = '', glide = 0, base = [0, 0, 0, 1], turned = false;

  // Parts out of focus turn pale, so they still show where you are
  const pale = () => (matchMedia('(prefers-color-scheme: dark)').matches ? '#54463a' : '#e6d9c8');

  // Turn the molecule so that the line from one group of atoms to another points up. Returns the turn as four numbers (a quaternion).
  function standUp([low, high]) {
    const middle = (sel) => { const a = viewer.selectedAtoms(sel), sum = (k) => a.reduce((t, x) => t + x[k], 0) / a.length; return [sum('x'), sum('y'), sum('z')]; };
    const a = middle(low), b = middle(high), d = b.map((v, i) => v - a[i]), long = Math.hypot(...d);
    const [x, y, z] = d.map((v) => v / long);
    const q = [-z, 0, x, 1 + y], size = Math.hypot(...q);   // the shortest turn from (x, y, z) to straight up
    return size < 0.001 ? [1, 0, 0, 0] : q.map((v) => v / size);
  }

  // Make the whole molecule fill the box, whatever its shape
  function fill() {
    for (let again = 0; again < 2; again++) {   // twice, because near atoms look bigger once you are closer
      viewer.render();
      const dots = viewer.modelToScreen(viewer.selectedAtoms({})), box = viewer.getCanvas().getBoundingClientRect();
      let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
      for (const d of dots) { x0 = Math.min(x0, d.x); x1 = Math.max(x1, d.x); y0 = Math.min(y0, d.y); y1 = Math.max(y1, d.y); }
      const midX = box.left + scrollX + box.width / 2, midY = box.top + scrollY + box.height / 2;
      viewer.translateScene(midX - (x0 + x1) / 2, midY - (y0 + y1) / 2);
      viewer.zoom((mol.fit || 0.88) * Math.min(box.width / (x1 - x0 + 1), box.height / (y1 - y0 + 1)));
    }
  }

  function paint(step) {
    viewer.setBackgroundColor(paper());
    viewer.removeAllShapes();
    viewer.setStyle({}, {});
    const lit = (i) => !step.on || step.on.includes(i);
    // pale parts first, so a small part that sits on a pale chain keeps its own colour
    const order = mol.parts.map((p, i) => i).sort((a, b) => lit(a) - lit(b) || a - b);
    for (const i of order) {
      const part = mol.parts[i];
      if (!lit(i) && step.hide) continue;
      // a highlighted spot inside a chain is only drawn when its step is on
      if (!lit(i) && part.as !== 'ribbon' && part.as !== 'both' && part.as !== 'beads' && !mol.small) continue;
      const color = lit(i) ? part.c : pale();
      const where = step.only ? { and: [part.s, step.only] } : part.s;
      if (part.as === 'beads') for (const elem of ['P', 'C']) viewer.addStyle({ ...where, elem }, { sphere: { color, radius: BEAD[elem] } });
      else {
        const style = styleFor(part.as, color, mol.small, step.only);
        if (!lit(i) && style.cartoon) style.cartoon.opacity = 0.6;   // see-through, so pale chains don't hide what matters
        viewer.addStyle(where, style);
      }
    }
    // hydrogen bonds: a dashed line between two atoms
    for (const [a, b] of step.bonds || []) {
      const [start, end] = [a, b].map((sel) => viewer.selectedAtoms(sel)[0]);
      if (start && end) viewer.addCylinder({ start, end, radius: 0.07, dashed: true, color: pale() });
    }
  }

  return {
    async show(id, stepIndex) {
      const wanted = MOLECULES[id];
      name = id; glide++;
      const text = await structure(wanted.file);
      if (name !== id) return;   // another molecule was chosen while this one was loading
      mol = wanted;
      viewer.removeAllModels();
      viewer.addModel(text, mol.small ? 'sdf' : 'pdb', { keepH: true, noComputeSecondaryStructure: true });
      base = mol.up ? standUp(mol.up) : [0, 0, 0, 1];
      this.step(stepIndex, true);
    },
    step(i, first) {
      if (!mol) return;
      const step = mol.steps[i];
      paint(step);
      const from = viewer.getView();
      if (step.turn || turned || first) viewer.setView([...from.slice(0, 4), ...base]);
      if (step.turn) viewer.rotate(...step.turn);
      turned = !!step.turn;
      viewer.zoomTo(step.zoom || {});
      if (step.zoom) viewer.zoom(step.near || 0.55); else fill();
      const to = viewer.getView();
      if (first || matchMedia('(prefers-reduced-motion: reduce)').matches) return viewer.render();
      // Glide there: the first four numbers of a view are where it looks and how close. The rest is the turn.
      // Two sets of turn numbers with opposite signs mean the same turn, so pick the sign that is the short way round
      const same = from[4] * to[4] + from[5] * to[5] + from[6] * to[6] + from[7] * to[7] >= 0, way = (i) => (i < 4 || same ? 1 : -1);
      const start = performance.now(), mine = ++glide;
      const move = (now) => {
        if (mine !== glide) return;
        const p = Math.min(1, (now - start) / 600), e = p * p * (3 - 2 * p);
        viewer.setView(to.map((v, i) => from[i] * way(i) + (v - from[i] * way(i)) * e));
        if (p < 1) requestAnimationFrame(move);
      };
      viewer.setView(from);
      viewer.render();   // moving the view does not redraw the shapes, so draw the new step's colours before gliding
      requestAnimationFrame(move);
    },
    zoom(f) { viewer.zoom(f, 150); viewer.render(); },
    spin(on) { viewer.spin(on ? 'y' : false, 0.6); },
    reset(i) { if (mol) this.show(name, i); },
    resize() { viewer.resize(); viewer.render(); },
    viewer,
  };
}

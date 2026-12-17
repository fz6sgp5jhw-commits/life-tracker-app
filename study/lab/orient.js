// Draw a product the way the student drew the starting material.
// A drawn molecule keeps its coordinates and its wedges and dashes. A product is laid out by OpenChemLib on its own,
// so its ring can come out turned or flipped, and then a wedge on paper no longer matches a wedge here.
// orientLike(OCL, ref, mol) gives a copy of `mol` where every atom it shares with `ref` sits at `ref`'s coordinates,
// the new atoms are put in free space beside their neighbours, and the wedges are worked out again from the stereo.
// It checks its own work: the copy must be the same molecule as `mol`, stereo included. If it can't be sure it
// returns null, and the caller draws `mol` with its ordinary layout.

const BOND = 1.5;                       // fallback bond length when the reference has no bonds

export function orientLike(OCL, ref, mol){
  try { return orient(OCL, ref, mol); } catch { return null; }
}

function orient(OCL, ref, mol){
  const M = OCL.Molecule;
  const target = mol.getIDCode();
  const r = ref.getCompactCopy(); r.ensureHelperArrays(M.cHelperRings);
  const p = mol.getCompactCopy(); p.ensureHelperArrays(M.cHelperRings);
  if (!r.getAllAtoms() || !p.getAllAtoms()) return null;

  const len = avgBond(r) || BOND;
  const matches = skeletonMatches(OCL, r, p);
  // several placements can fit (a ring looks the same turned over): the right one changes the fewest atoms
  const cost = (match) => { let c = 0; match.forEach((pa, ra) => { if (pa >= 0) c += Math.abs(p.getConnAtoms(pa) - r.getConnAtoms(ra)) + Math.abs(p.getAllHydrogens(pa) - r.getAllHydrogens(ra)); }); return c; };
  matches.sort((u, v) => cost(u) - cost(v));
  for (const match of matches){            // match[i] = product atom for reference atom i
    const out = place(OCL, r, p, match, len);
    if (out && out.getIDCode() === target) return out;
  }
  return null;
}

// every way the reference's heavy-atom skeleton (any bond order) sits inside the product: a small search that
// tries each atom in turn next to one already placed. (A ring turned over fits in several ways; the caller picks.)
function skeletonMatches(OCL, r, p){
  const all = [];
  for (let a = 0; a < r.getAllAtoms(); a++) all.push(a);
  // the whole reference first; when it has atoms the product lost (a leaving group), the carbon skeleton alone
  const sets = [all];
  const carbons = all.filter((a) => r.getAtomicNo(a) === 6);
  if (carbons.length >= 3 && carbons.length < all.length) sets.push(carbons);
  for (const keep of sets){
    const found = search(r, p, keep);
    if (found.length) return found;
  }
  return [];
}
function search(r, p, keep){
  const inKeep = new Set(keep);
  // order: breadth-first inside `keep`, so each atom after the first of its piece has a placed neighbour
  const order = [], seen = new Set();
  for (const s of keep){
    if (seen.has(s)) continue;
    seen.add(s); const queue = [s];
    while (queue.length){
      const a = queue.shift(); order.push(a);
      for (const c of nbrs(r, a)) if (inKeep.has(c) && !seen.has(c)){ seen.add(c); queue.push(c); }
    }
  }
  const map = new Array(r.getAllAtoms()).fill(-1), used = new Set(), out = [];
  let budget = 200000;
  const dfs = (i) => {
    if (out.length >= 400 || budget-- < 0) return;
    if (i === order.length){ out.push(map.slice()); return; }
    const a = order[i];
    const before = nbrs(r, a).filter((c) => map[c] >= 0);
    const options = before.length ? nbrs(p, map[before[0]]) : Array.from({ length: p.getAllAtoms() }, (_, k) => k);
    for (const pa of options){
      if (used.has(pa) || p.getAtomicNo(pa) !== r.getAtomicNo(a)) continue;
      if (before.some((c) => p.getBond(pa, map[c]) < 0)) continue;
      map[a] = pa; used.add(pa);
      dfs(i + 1);
      map[a] = -1; used.delete(pa);
    }
  };
  dfs(0);
  return out;
}

function avgBond(m){
  let sum = 0, n = 0;
  for (let b = 0; b < m.getAllBonds(); b++){
    const a = m.getBondAtom(0, b), c = m.getBondAtom(1, b);
    sum += Math.hypot(m.getAtomX(a) - m.getAtomX(c), m.getAtomY(a) - m.getAtomY(c)); n++;
  }
  return n ? sum / n : 0;
}

function place(OCL, r, p, match, len){
  const M = OCL.Molecule;
  const n = p.getAllAtoms();
  const x = new Array(n).fill(null), y = new Array(n).fill(null);
  match.forEach((pa, ra) => { if (pa >= 0){ x[pa] = r.getAtomX(ra); y[pa] = r.getAtomY(ra); } });
  if (x.every((v) => v === null)) return null;

  // the new atoms: one at a time, next to the placed atoms they are bonded to
  for (let guard = 0; guard < n; guard++){
    const todo = [];
    for (let a = 0; a < n; a++) if (x[a] === null){
      const placed = nbrs(p, a).filter((b) => x[b] !== null);
      if (placed.length) todo.push([a, placed]);
    }
    if (!todo.length) break;
    todo.sort((u, v) => v[1].length - u[1].length);
    const [a, placed] = todo[0];
    if (placed.length >= 2){                    // bridging two placed atoms (an epoxide O): beside their midpoint, on the open side
      const mx = placed.reduce((s, b) => s + x[b], 0) / placed.length, my = placed.reduce((s, b) => s + y[b], 0) / placed.length;
      const [ox, oy] = openSide(p, x, y, placed[0], placed[1], mx, my);
      x[a] = mx + ox * len * 0.6; y[a] = my + oy * len * 0.6;
    } else {
      const b = placed[0];
      const [dx, dy] = freeDirection(p, x, y, b, a);
      x[a] = x[b] + dx * len; y[a] = y[b] + dy * len;
    }
  }
  if (x.some((v) => v === null)) return null;

  // rebuild the product with the new coordinates and read the wedges from the stereo parities
  const out = p.getCompactCopy();
  const parity = [];
  for (let a = 0; a < n; a++) parity.push(out.getAtomParity ? out.getAtomParity(a) : 0);
  for (let b = 0; b < out.getAllBonds(); b++){
    const t = out.getBondType(b);
    if (t === M.cBondTypeUp || t === M.cBondTypeDown) out.setBondType(b, M.cBondTypeSingle);
  }
  for (let a = 0; a < n; a++){ out.setAtomX(a, x[a]); out.setAtomY(a, y[a]); out.setAtomZ(a, 0); }
  for (let a = 0; a < n; a++) out.setAtomParity(a, parity[a], false);
  out.setStereoBondsFromParity();
  out.ensureHelperArrays(M.cHelperParities);
  return keepDrawnWedges(OCL, r, out, match);
}

// An old stereocentre should keep the wedge the student drew: when OpenChemLib put the wedge on another bond of the
// same atom, move it to the drawn one. Each move is checked (the molecule must stay the same); if it isn't, it is undone.
function keepDrawnWedges(OCL, r, first, match){
  let out = first;
  const M = OCL.Molecule;
  const target = out.getIDCode();
  const isWedge = (t) => t === M.cBondTypeUp || t === M.cBondTypeDown;
  for (let rb = 0; rb < r.getAllBonds(); rb++){
    const t = r.getBondType(rb);
    if (!isWedge(t)) continue;
    const pa = match[r.getBondAtom(0, rb)], pc = match[r.getBondAtom(1, rb)];
    if (pa < 0 || pc < 0) continue;
    const want = out.getBond(pa, pc);
    if (want < 0) continue;
    if (isWedge(out.getBondType(want)) && out.getBondAtom(0, want) === pa && out.getBondType(want) === t) continue;
    // the wedge OpenChemLib drew from this atom, if any
    let old = -1;
    for (let i = 0; i < out.getAllConnAtoms(pa); i++){ const b = out.getConnBond(pa, i); if (isWedge(out.getBondType(b)) && out.getBondAtom(0, b) === pa) old = b; }
    if (old < 0) continue;                                   // the atom is no longer drawn with a wedge: leave it
    const trial = out.getCompactCopy();
    trial.setBondType(old, M.cBondTypeSingle);
    if (trial.getBondAtom(0, want) !== pa){ trial.setBondAtom(0, want, pa); trial.setBondAtom(1, want, pc); }
    trial.setBondType(want, t);
    trial.ensureHelperArrays(M.cHelperParities);
    if (trial.getIDCode() === target) out = trial;
  }
  return out;
}

const nbrs = (m, a) => { const l = []; for (let i = 0; i < m.getAllConnAtoms(a); i++) l.push(m.getConnAtom(a, i)); return l; };

// a unit vector from atom b into the open space: the middle of the widest gap between b's placed neighbours (ties go
// to the gap that points away from the rest of the molecule). Several new atoms on the same b share the gap.
function freeDirection(p, x, y, b, self){
  const taken = nbrs(p, b).filter((c) => x[c] !== null);
  const waiting = nbrs(p, b).filter((c) => x[c] === null);          // includes `self`
  const k = waiting.indexOf(self), cnt = waiting.length;
  if (!taken.length) return [Math.cos(k * 2.1), Math.sin(k * 2.1)];
  const TAU = Math.PI * 2;
  const angles = taken.map((c) => Math.atan2(y[c] - y[b], x[c] - x[b])).sort((u, v) => u - v);
  let cx = 0, cy = 0, n = 0;
  for (let i = 0; i < x.length; i++) if (x[i] !== null){ cx += x[i]; cy += y[i]; n++; }
  cx /= n; cy /= n;
  let best = null;
  for (let i = 0; i < angles.length; i++){
    const from = angles[i], to = i + 1 < angles.length ? angles[i + 1] : angles[0] + TAU;
    const size = angles.length === 1 ? TAU : to - from;
    const mid = from + size / 2;
    const away = Math.cos(mid) * (x[b] - cx) + Math.sin(mid) * (y[b] - cy);      // > 0: points away from the molecule
    if (!best || size > best.size + 0.05 || (Math.abs(size - best.size) <= 0.05 && away > best.away)) best = { from, size, away };
  }
  const ang = best.from + best.size * (k + 1) / (cnt + 1);
  return [Math.cos(ang), Math.sin(ang)];
}
// the side of the a–c line away from the rest of the molecule's centre
function openSide(p, x, y, a, c, mx, my){
  let ex = -(y[c] - y[a]), ey = x[c] - x[a];
  const d = Math.hypot(ex, ey) || 1; ex /= d; ey /= d;
  let cx = 0, cy = 0, k = 0;
  for (let i = 0; i < x.length; i++) if (x[i] !== null){ cx += x[i]; cy += y[i]; k++; }
  cx /= k; cy /= k;
  return ((cx - mx) * ex + (cy - my) * ey) > 0 ? [-ex, -ey] : [ex, ey];
}

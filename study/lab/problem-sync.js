// The saved Homework problems: where they live and how two copies are joined.
//
// This device keeps the list in localStorage ('learn:lab-problems') and, beside it, a short list of deleted problems
// ('learn:lab-problems-gone': { id, t }). With an account the same two lists are also kept in a document of their own,
// data/users/<id>/lab-problems ({ json, updated }), and nothing else of the account is touched.
//
// Rules for joining the device copy and the account copy:
//  - a problem exists once (by id); the copy with the later `edited` time wins (older records use `at`);
//  - a problem deleted on either side stays deleted (the "gone" list), unless it was edited after it was deleted;
//  - the account document is never written unless it was read: no answer in time, or a document that exists but
//    cannot be read, leaves it alone and the device copy carries on by itself.
//
// No page code in here, so it is tested in Node with a fake database (lab-tests/problem-sync.test.mjs).

export const KEEP = 20;          // problems kept
export const KEEP_GONE = 50;     // deleted ids remembered

const stamp = (p) => Number(p.edited || p.at || 0);

// problems: [record]; gone: [{ id, t }] → { problems (newest first, capped), gone (newest first, capped) }
export function mergeLists(localProblems, remoteProblems, localGone, remoteGone){
  const gone = new Map();
  for (const g of [...(localGone || []), ...(remoteGone || [])]){
    if (g && g.id && (!gone.has(g.id) || Number(g.t || 0) > gone.get(g.id))) gone.set(g.id, Number(g.t || 0));
  }
  const byId = new Map();
  for (const p of [...(localProblems || []), ...(remoteProblems || [])]){
    if (!p || !p.id) continue;
    if (gone.has(p.id) && gone.get(p.id) >= stamp(p)) continue;             // deleted, and not edited since
    if (!byId.has(p.id) || stamp(p) > stamp(byId.get(p.id))) byId.set(p.id, p);
  }
  for (const id of byId.keys()) if (gone.has(id) && gone.get(id) < stamp(byId.get(id))) gone.delete(id);   // brought back by a later edit
  const problems = [...byId.values()].sort((a, b) => Number(b.at || 0) - Number(a.at || 0)).slice(0, KEEP);
  const kept = new Set(problems.map((p) => p.id));
  const goneList = [...gone].map(([id, t]) => ({ id, t })).filter((g) => !kept.has(g.id)).sort((a, b) => b.t - a.t).slice(0, KEEP_GONE);
  return { problems, gone: goneList };
}

// the account document → { state: 'missing' | 'ok' | 'unreadable', problems, gone }
export function readDoc(snap){
  if (!snap.exists) return { state: 'missing', problems: [], gone: [] };
  try {
    const data = typeof snap.data === 'function' ? snap.data() : snap.data;
    const d = JSON.parse(data.json);
    if (!d || !Array.isArray(d.problems)) return { state: 'unreadable', problems: [], gone: [] };
    return { state: 'ok', problems: d.problems, gone: Array.isArray(d.gone) ? d.gone : [] };
  } catch { return { state: 'unreadable', problems: [], gone: [] }; }
}

// get/set: the page's own small store (localStorage under 'learn:'); withTimeout(promise, ms) gives null when it is late
export function createProblemStore({ get, set, withTimeout, wait = 10000 }){
  let doc = null, docExists = false, writes = Promise.resolve();
  const loadList = () => { const l = get('lab-problems'); return Array.isArray(l) ? l : []; };
  const loadGone = () => { const l = get('lab-problems-gone'); return Array.isArray(l) ? l : []; };
  function writeDoc(){
    if (!doc) return;
    const fields = { json: JSON.stringify({ v: 1, problems: loadList(), gone: loadGone() }), updated: Date.now() };
    writes = writes
      .then(() => (docExists ? doc.update(fields) : doc.set(fields)))
      .then(() => { docExists = true; })
      .catch(() => {});                       // the device copy is already saved
  }
  const api = {
    load: loadList,
    gone: loadGone,
    save(list){ set('lab-problems', list); writeDoc(); },
    // a delete is remembered, so the other copy can't bring the problem back
    remove(id){
      const t = Date.now();
      const gone = [{ id, t }, ...loadGone().filter((g) => g.id !== id)].slice(0, KEEP_GONE);
      set('lab-problems-gone', gone);
      api.save(loadList().filter((p) => p.id !== id));
    },
    // join with the account copy; resolves to true when the device list changed. Never throws.
    async connect(db, id){
      try {
        const d = db.doc('data/users/' + id + '/lab-problems');
        const snap = await withTimeout(d.get(), wait);
        if (!snap) return false;              // no answer: never write blind
        const remote = readDoc(snap);
        if (remote.state === 'unreadable') return false;   // exists but can't be read: leave it exactly as it is
        const same = (l) => JSON.stringify([...l].sort((a, b) => (a.id < b.id ? -1 : 1)));   // order alone is not a change
        const before = same(loadList());
        const merged = mergeLists(loadList(), remote.problems, loadGone(), remote.gone);
        set('lab-problems', merged.problems);
        set('lab-problems-gone', merged.gone);
        doc = d; docExists = remote.state === 'ok';
        writeDoc();
        return same(merged.problems) !== before;
      } catch { doc = null; return false; }   // no account copy; the device copy keeps working
    },
    done(){ return writes; },                 // for tests: every write finished
  };
  return api;
}

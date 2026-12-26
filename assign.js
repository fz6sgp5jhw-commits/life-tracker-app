// Assignments (T4): pure helpers for the records page, tested in tests/assign.test.js.
// Assignments come from Canvas through the Sheet and the bridge. A tick is saved on the phone first, marked
// "sync" until the bridge confirms it, so it shows done at once and works offline.
(function (root) {
  "use strict";
  const FIELDS = ["title", "cls", "due", "time", "akind", "hideUntil", "done"];
  // Merge the bridge's list into the local records. A local tick still waiting to sync wins over the Sheet.
  // Returns the records to save and the ones to remove (gone from the Sheet and nothing waiting to send).
  function merge(local, remote) {
    const byAid = new Map(local.map(r => [r.aid, r])), seen = new Set(), put = [], drop = [];
    (remote || []).forEach(a => {
      if (!a || typeof a.id !== "string" || !a.id) return;
      seen.add(a.id);
      const r = byAid.get(a.id), waiting = !!(r && r.sync);
      const next = { kind: "assignment", aid: a.id, title: String(a.title || "").slice(0, 300), topic: String(a.cls || "").slice(0, 80),
        cls: String(a.cls || "").slice(0, 80), due: a.due || null, time: String(a.time || ""), akind: a.kind === "exam" ? "exam" : "task",
        hideUntil: a.hideUntil || "", done: waiting ? !!r.done : !!a.done };
      if (!r) put.push(Object.assign(next, { sync: null }));
      else if (FIELDS.some(k => (r[k] == null ? "" : r[k]) !== (next[k] == null ? "" : next[k]))) put.push(Object.assign({}, r, next));
    });
    local.forEach(r => { if (!seen.has(r.aid) && !r.sync) drop.push(r); });
    return { put, drop };
  }
  // Tasks still to do, due on or before `until` (yyyy-mm-dd, overdue included), not snoozed. Soonest first.
  function due(list, today, until) {
    return list.filter(r => r.akind === "task" && !r.done && r.due && r.due <= until && !(r.hideUntil && r.hideUntil > today))
      .sort((a, b) => (a.due + " " + (a.time || "99")).localeCompare(b.due + " " + (b.time || "99")));
  }
  // To-dos from the Sheet (C1): kept as kind "todo" records with tid = the Sheet's key. To-dos made in the app
  // (no tid) are not touched. Same rules as assignments: a tick still waiting to sync wins.
  const TFIELDS = ["title", "due", "done", "isNote"];
  function mergeTodos(local, remote) {
    const mine = local.filter(r => r.tid), byKey = new Map(mine.map(r => [r.tid, r])), seen = new Set(), put = [], drop = [];
    (remote || []).forEach(t => {
      if (!t || typeof t.key !== "string" || !t.key) return;
      seen.add(t.key);
      const r = byKey.get(t.key), waiting = !!(r && r.sync);
      const next = { kind: "todo", tid: t.key, title: String(t.task || "").slice(0, 500), topic: "", due: t.date || null, isNote: !!t.note, done: waiting ? !!r.done : !!t.done };
      if (!r) put.push(Object.assign(next, { sync: null }));
      else if (TFIELDS.some(k => (r[k] == null ? "" : r[k]) !== (next[k] == null ? "" : next[k]))) put.push(Object.assign({}, r, next));
    });
    mine.forEach(r => { if (!seen.has(r.tid) && !r.sync) drop.push(r); });
    return { put, drop };
  }
  // Sheet to-dos still to do, due between from and until (yyyy-mm-dd, from = "" includes overdue). Notes left out.
  function todosDue(list, from, until) {
    return list.filter(r => r.tid && !r.done && !r.isNote && r.due && r.due <= until && (!from || r.due >= from))
      .sort((a, b) => a.due.localeCompare(b.due));
  }
  const api = { merge, due, mergeTodos, todosDue };
  if (typeof module === "object" && module.exports) module.exports = api; else root.LTAssign = api;
})(this);

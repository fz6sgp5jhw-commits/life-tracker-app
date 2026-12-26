// Moving the old Life Tracker data into the one store (merger phase M3). Read-only: the Sheet is never changed.
// Each old row becomes one record with a `src` (tab + row key), so running the import again skips what's already in.
// Money tabs are not brought in: money left this app on 2026-12-12.
(function (root) {
  "use strict";
  const TABS = {
    "To-dos":      { label: "To-dos and sticky notes (Journal folders)" },
    "Groceries":   { label: "Grocery list" },
    "Lifts":       { label: "Gym history" },
    "Habits list": { label: "Habits" },
    "Game notes":  { label: "Field Notebook notes" }
  };
  // Google gives dates as day numbers counted from 30 Dec 1899.
  function ymd(v) {
    if (typeof v === "number" && v > 20000 && v < 80000) {
      const d = new Date(Date.UTC(1899, 11, 30) + Math.round(v) * 86400000);
      return d.toISOString().slice(0, 10);
    }
    if (typeof v === "string" && /^\d{4}-\d{2}-\d{2}/.test(v)) return v.slice(0, 10);
    return null;
  }
  const yes = (v) => v === true || /^(true|y|yes|x|✓)$/i.test(String(v).trim());
  const str = (v) => (v == null ? "" : String(v)).trim();
  function table(rows) {
    if (!rows || !rows.length) return [];
    const head = rows[0].map(str);
    return rows.slice(1).map((r, i) => { const o = { _row: i + 2 }; head.forEach((h, j) => { if (h) o[h] = r[j]; }); return o; });
  }
  // "School › CHEM 1210" -> "CHEM 1210": the last part of a place is the topic.
  const topicOf = (place) => str(place).split(/\s*[›>/]\s*/).filter(Boolean).pop() || "";

  const MAP = {
    "To-dos": (o, opt) => {
      const task = str(o.Task); if (!task) return null;
      const done = yes(o.Done); if (done && !opt.includeDone) return null;
      const place = str(o.Place);
      return { kind: place ? "note" : "todo", title: task, topic: topicOf(place), next: ymd(o.Date), done,
        body: [place ? "Was filed in: " + place : "", str(o["On event"]) ? "Stuck to an event" : ""].filter(Boolean).join("\n"),
        src: "To-dos:" + (str(o.Id) || o._row) };
    },
    "Groceries": (o, opt) => {
      const item = str(o.Item); if (!item) return null;
      if (yes(o.Got) && !opt.includeDone) return null;
      return { kind: "grocery", title: item, topic: str(o.Section),
        body: [str(o.Packages) && "Packages: " + str(o.Packages), str(o["Store unit"]) && "Unit: " + str(o["Store unit"]), str(o["Est. cost"]) && "Est. cost: " + str(o["Est. cost"])].filter(Boolean).join("\n"),
        src: "Groceries:" + item.toLowerCase() };
    },
    "Lifts": (o) => {
      const name = str(o["Machine / exercise"]); if (!name) return null;
      const date = ymd(o.Date);
      return { kind: "lift", title: name, topic: str(o["Muscle group"]), weight: o["Max (lb)"] === "" ? null : o["Max (lb)"], reps: o.Reps === "" ? null : o.Reps, date,
        body: [o["Max (lb)"] !== "" && o["Max (lb)"] != null ? o["Max (lb)"] + " lb" : "", o.Reps ? "× " + o.Reps : "", date ? "on " + date : "", str(o.Note)].filter(Boolean).join(" "),
        src: "Lifts:" + name.toLowerCase() + ":" + (date || o._row) };
    },
    "Habits list": (o) => {
      const h = str(o.Habit); if (!h) return null;
      if (o.Active !== undefined && o.Active !== "" && !yes(o.Active)) return null;
      return { kind: "habit", title: h, topic: str(o["Linked kind (gym/prep/groceries)"]), goal: o["Goal/week"] || null,
        body: o["Goal/week"] ? o["Goal/week"] + " times a week" : "", src: "Habits:" + h.toLowerCase() };
    },
    "Game notes": (o, opt) => {
      const t = str(o.Note); if (!t) return null;
      const done = /done/i.test(str(o["Status (open / done)"])); if (done && !opt.includeDone) return null;
      return { kind: "note", title: t.length > 70 ? t.slice(0, 67) + "…" : t, body: t, topic: "Life Tracker " + (str(o["Type (bug / idea / fix)"]) || "note"),
        next: null, done, src: "Game notes:" + (str(o.Id) || o._row) };
    }
  };

  // tabs: { name: rows } from LTGoogle.sheetTabs. Returns { name: [records] }.
  function toRecords(tabs, opt = {}) {
    const out = {};
    Object.keys(MAP).forEach((name) => {
      out[name] = tabs[name] ? table(tabs[name]).map((o) => MAP[name](o, opt)).filter(Boolean) : null;
    });
    return out;
  }
  // Puts records into the store, skipping any whose src is already there. Returns how many were added.
  async function importInto(store, recs) {
    const have = new Set((await store.all()).map((r) => r.src).filter(Boolean));
    let n = 0;
    for (const r of recs) if (!have.has(r.src)) { await store.put(r); have.add(r.src); n++; }
    return n;
  }
  // A Sheet link or a bare id -> the id.
  function sheetId(text) { const m = str(text).match(/\/d\/([A-Za-z0-9_-]{20,})/) || str(text).match(/^([A-Za-z0-9_-]{20,})$/); return m ? m[1] : null; }

  const api = { TABS, toRecords, importInto, sheetId, ymd };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.LTImport = api;
})(typeof window !== "undefined" ? window : globalThis);

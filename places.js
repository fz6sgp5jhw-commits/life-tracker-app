// Which places you open (T12: a week of real use). Tested in tests/places.test.js.
// The count is kept only in this browser, under one localStorage key. It is never sent anywhere.
//   { from: "2026-12-22", days: { "2026-12-22": { "school-study": 2 } } }
// app.js adds to it; Town Hall › Settings shows it.
(function (root) {
  "use strict";
  const KEY = "lt-places";
  const KEEP_DAYS = 90;    // older days are dropped, so the count can't grow forever
  const WEEK = 7;

  // Every place you can open: its key, the name you see, and what brings the shell there.
  //   view: a screen in app.js VIEWS    study: a part of Study    town: something on the map
  const LIST = [
    { key: "school-plan", name: "School › Plan", view: "assignments" },
    { key: "school-study", name: "School › Study", view: "study" },
    { key: "study-chapters", name: "Study › Chapters", study: "chapters" },
    { key: "study-practice", name: "Study › Practice questions", study: "practice" },
    { key: "study-molecule-lab", name: "Study › Molecule Lab", study: "molecule-lab" },
    { key: "study-physics-lens", name: "Study › Physics Lens", study: "physics-lens" },
    { key: "study-mode-lab", name: "Study › Mode Lab", study: "mode-lab" },
    { key: "study-cognition-lab", name: "Study › Cognition Lab", study: "cognition-lab" },
    { key: "study-biology-lab", name: "Study › Biology Lab", study: "biology-lab" },
    { key: "home-plan", name: "Home › Plan", view: "plan" },
    { key: "home-chores", name: "Home › Chores", view: "home" },
    { key: "gym-plan", name: "Gym › Plan", view: "gymplan" },
    { key: "gym-lifts", name: "Gym › Lifts", view: "health" },
    { key: "work-plan", name: "Restaurant › Plan", view: "work" },
    { key: "hall-plan", name: "Town Hall › Plan", view: "hallplan" },
    { key: "hall-records", name: "Town Hall › Records", view: "records" },
    { key: "hall-settings", name: "Town Hall › Settings", view: "settings" },
    { key: "town-lake", name: "The lake", town: "lake" },
    { key: "town-peak", name: "The Summit", town: "peak" },
    { key: "town-notebook", name: "Catches, at the lake", town: "notebook" }
  ];
  const keyFor = (how, value) => { const p = LIST.find(x => x[how] === value); return p ? p.key : ""; };

  // Which part of Study an address like "#/organic-chemistry/practice" is. "" = a list of subjects or chapters.
  function studyPart(hash) {
    const parts = String(hash || "").replace(/^#\/?/, "").split("?")[0].split("/");
    if (parts[0] === "tool") return keyFor("study", parts[1]);
    if (!parts[1]) return "";
    return keyFor("study", parts[1] === "practice" ? "practice" : "chapters");
  }

  const pad = n => String(n).padStart(2, "0");
  const ymd = d => d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
  const addDays = (day, n) => { const d = new Date(day + "T12:00"); d.setDate(d.getDate() + n); return ymd(d); };
  // The day turns over at 4 AM, as in the planner, so a late night still counts as "today".
  function dayOf(now) { const d = new Date(now); d.setHours(d.getHours() - 4); return ymd(d); }
  const isObject = x => !!x && typeof x === "object" && !Array.isArray(x);

  // Saved text -> a count that is safe to use. Anything damaged starts a fresh count.
  function parse(text, today) {
    let saved = null;
    try { saved = JSON.parse(text); } catch (e) {}
    if (!isObject(saved) || !isObject(saved.days)) return { from: today, days: {} };
    return { from: saved.from || today, days: saved.days };
  }

  // Add one opening of each key to today.
  function add(use, keys, today) {
    const days = {}, oldest = addDays(today, 1 - KEEP_DAYS);
    Object.keys(use.days).forEach(d => { if (d >= oldest) days[d] = use.days[d]; });
    const now = Object.assign({}, days[today]);
    keys.forEach(k => { now[k] = (now[k] || 0) + 1; });
    days[today] = now;
    return { from: use.from, days };
  }

  // The last seven days, one row per place: how many times, on how many days, and the last day it was opened.
  function week(use, today) {
    const first = addDays(today, 1 - WEEK), start = use.from > first ? use.from : first;
    const daysBack = Object.keys(use.days).filter(d => d <= today).sort();
    const rows = LIST.map(p => {
      const opened = daysBack.filter(d => use.days[d][p.key] > 0), inWeek = opened.filter(d => d >= start);
      const times = inWeek.reduce((sum, d) => sum + use.days[d][p.key], 0);
      return { key: p.key, name: p.name, times, days: inWeek.length, last: opened[opened.length - 1] || "" };
    });
    const used = rows.filter(r => r.times).sort((a, b) => b.days - a.days || b.times - a.times);
    const unused = rows.filter(r => !r.times);
    return { start, full: addDays(use.from, WEEK) <= today, ready: addDays(use.from, WEEK), used, unused };
  }

  const plural = (n, word) => n + " " + word + (n === 1 ? "" : "s");
  const amount = r => plural(r.times, "time") + " on " + plural(r.days, "day");
  // The same list as plain text, to paste next to the one from your other device.
  function asText(w, device, today) {
    return ["Life Tracker places opened on " + device + ", " + w.start + " to " + today + (w.full ? "" : " (not a full week yet)"),
      ...w.used.map(r => "- " + r.name + ": " + amount(r)),
      "Not opened: " + (w.unused.map(r => r.name).join(", ") || "none")].join("\n");
  }
  // iPads can call themselves a Mac, so a "Mac" with a touch screen is an iPad.
  function deviceName(agent, touches) {
    if (/iPhone/.test(agent)) return "iPhone";
    if (/iPad/.test(agent) || (/Macintosh/.test(agent) && touches > 1)) return "iPad";
    return /Macintosh/.test(agent) ? "Mac" : "device";
  }

  function load(today) { let text = ""; try { text = localStorage.getItem(KEY); } catch (e) {} return parse(text, today); }
  function save(use) { try { localStorage.setItem(KEY, JSON.stringify(use)); } catch (e) {} }

  const api = { KEY, LIST, dayOf, keyFor, studyPart, parse, add, week, amount, asText, deviceName, load, save };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.LTPlaces = api;
})(typeof window !== "undefined" ? window : globalThis);

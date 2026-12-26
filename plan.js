// The planner's rules: pure helpers, tested in tests/plan.test.js. Nothing here touches the screen or the store.
// The idea: you pick a few things for a day. A pick is one field on the record, plan: "yyyy-mm-dd".
//   plan is today          -> it's in Today
//   plan is a later day    -> it waits under "Has a day" and is in Today when that day comes
//   plan is a day gone by  -> it's simply back on the list. Nothing is ever marked "missed", and nothing has to be cleaned up.
// Tasks with steps show one step at a time; ticking a step brings up the next one.
(function (root) {
  "use strict";
  const pad = n => String(n).padStart(2, "0");
  const ymd = d => d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
  const addDays = (day, n) => { const d = new Date(day + "T12:00"); d.setDate(d.getDate() + n); return ymd(d); };
  // The day turns over at 4 AM, as in the Week view, so a late night still counts as "today".
  function planDay(now) { const d = new Date(now); d.setHours(d.getHours() - 4); return ymd(d); }

  const isChore = r => r.kind === "todo" && !!r.every;
  function isTask(r) {
    if (r.kind === "todo" || r.kind === "work") return !r.isNote;   // work: what you add at the Restaurant
    return r.kind === "assignment" && r.akind === "task";
  }
  const comesBack = r => r.kind !== "assignment" && !r.every;     // may still carry an older "bring it back on" day
  const steps = r => Array.isArray(r.steps) ? r.steps : [];
  const titleOf = r => steps(r)[0] || r.title || "(untitled)";
  const parseSteps = text => String(text || "").split("\n").map(x => x.trim().slice(0, 300)).filter(Boolean).slice(0, 100);

  // The day a task is waiting for: the day you picked, or an older to-do's "bring it back on" day. "" = any day.
  function dayFor(r, t) {
    if (r.plan && r.plan >= t) return r.plan;
    if (comesBack(r) && r.next && r.next > t) return r.next;
    return "";
  }

  // Sort every task into the lists the screen shows.
  function split(recs, t) {
    const out = { today: [], done: [], hasDay: [], any: [], far: [], old: [], later: [] };
    recs.filter(isTask).forEach(r => {
      if (r.done) { if (r.finished === t) out.done.push(r); return; }
      const day = dayFor(r, t);
      if (day === t) return out.today.push(r);
      if (day) return out.hasDay.push(r);
      if (isChore(r) && r.next && r.next > t) return out.later.push(r);   // a chore that isn't due again yet
      if (r.hideUntil && r.hideUntil > t) return out.later.push(r);     // snoozed in the Sheet
      if (r.due && r.due < addDays(t, -14)) return out.old.push(r);
      if (r.due && r.due > addDays(t, 21)) return out.far.push(r);
      out.any.push(r);
    });
    const byDue = (a, b) => (a.due || "9999").localeCompare(b.due || "9999") || String(a.created || "").localeCompare(String(b.created || ""));
    out.any.sort(byDue); out.far.sort(byDue); out.old.sort(byDue); out.today.sort(byDue);
    const backOn = r => isChore(r) ? r.next : r.hideUntil;
    out.later.sort((a, b) => backOn(a).localeCompare(backOn(b)));
    out.hasDay.sort((a, b) => dayFor(a, t).localeCompare(dayFor(b, t)) || byDue(a, b));
    return out;
  }

  // Which workout of the split is next: one step on for every gym session before today, then round again.
  // picked = { day, from }: the workout you chose and the date you chose it, so the count starts there.
  function gymDay(howMany, sessions, t, picked) {
    const ok = picked && picked.day >= 0 && picked.day < howMany && picked.from <= t;
    const start = ok ? picked.day : 0, from = ok ? picked.from : "";
    const since = sessions.filter(d => d >= from && d < t).length;
    return (start + since) % howMany;
  }

  // What you finished before today, newest first, so a wrong tick can always be taken back.
  function finished(recs, t) {
    const when = r => r.finished || r.due || "";
    return recs.filter(r => isTask(r) && r.done && r.finished !== t).sort((a, b) => when(b).localeCompare(when(a))).slice(0, 15);
  }
  // A tick can also arrive from the Sheet (made on your other device). Give it a finish day too, so it shows under Today like any other.
  function noticed(before, now, t) {
    if (!before || !!before.done === !!now.done) return now;
    return Object.assign({}, now, { finished: now.done ? t : null });
  }

  // What the calendar shows for one day: tasks you put on it, tasks due that day that aren't on another day, and what you finished.
  function onDay(recs, day, t) {
    const tasks = recs.filter(isTask), open = tasks.filter(r => !r.done && !(isChore(r) && r.next && r.next > t));
    return {
      planned: open.filter(r => dayFor(r, t) === day),
      due: open.filter(r => r.due === day && !dayFor(r, t)),
      done: tasks.filter(r => r.done && r.finished === day)
    };
  }
  // The dates in a month's grid, Sunday first, in whole weeks. shift = months from the one that holds this day.
  function monthGrid(day, shift) {
    const d = new Date(day.slice(0, 7) + "-01T12:00"); d.setMonth(d.getMonth() + (shift || 0));
    const month = ymd(d).slice(0, 7), out = [];
    let x = addDays(month + "-01", -d.getDay());
    while (x.slice(0, 7) <= month) { for (let i = 0; i < 7; i++) { out.push(x); x = addDays(x, 1); } }
    return { month, days: out };
  }

  // Which building a task belongs to. The place you chose wins; otherwise it's a guess from the words.
  // Every task has exactly one place, so every building's Plan agrees.
  function placeOf(r) {
    if (r.area) return r.area;
    if (r.kind === "assignment") return "study";
    if (r.kind === "work") return "work";
    if (isChore(r)) return "home";
    const words = [r.title, r.topic].concat(steps(r)).join(" ");
    if (/\b(FE|coding|textbooks?|chapter|course|homework|exam|final|midterm|quiz|lecture|class|classes|study|studying|seminar|lab|physics|diff|calc|school)\b|chem/i.test(words)) return "study";
    if (/\b(gym|workout|work out|lift|lifting)\b/i.test(words)) return "health";
    return /^\s*(work|shift)\b/i.test(words) ? "work" : "home";
  }

  // Put a task on a day ("" = any day). An older "bring it back on" day is replaced, so there is only one day to look at.
  function setDay(r, day) {
    const out = Object.assign({}, r, { plan: day || "" });
    if (comesBack(r)) out.next = null;
    return out;
  }

  // What a tick does. now = a number that marks "still to send to the Sheet".
  function tick(r, t, now) {
    if (steps(r).length > 1) return Object.assign({}, r, { steps: steps(r).slice(1), plan: "", sentTo: null });   // on to the next step
    if (isChore(r)) return Object.assign({}, r, { last: t, next: addDays(t, r.every), snoozed: 0, plan: "", sentTo: null });
    const out = Object.assign({}, r, { done: true, finished: t });
    if (r.tid || r.aid) out.sync = now; else out.next = null;
    return out;
  }
  function untick(r, now) {
    const out = Object.assign({}, r, { done: false, finished: null });
    if (r.tid || r.aid) out.sync = now;
    return out;
  }
  // Undo puts the old record back. If the tick may already have reached the Sheet, the change back has to be sent too.
  function undo(before, after, now) {
    const out = Object.assign({}, before);
    if ((before.tid || before.aid) && !!before.done !== !!after.done) out.sync = now;
    return out;
  }

  // "Remind me" and "Add to calendar" (2026-12-22): a web app can't set iPhone reminders itself, so it hands the task
  // to one iPhone Shortcut named "Life Tracker". The dates are written out in words because Shortcuts reads those reliably.
  const SHORTCUT = "Life Tracker";
  const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  function inWords(d) {
    const h = d.getHours();
    return MONTHS[d.getMonth()] + " " + d.getDate() + ", " + d.getFullYear() + " at " + (h % 12 || 12) + ":" + pad(d.getMinutes()) + (h < 12 ? " AM" : " PM");
  }
  function shortcutLink(kind, title, start) {   // kind: "reminder" or "calendar"; an event lasts one hour
    const end = new Date(start.getTime() + 60 * 60e3);
    const text = JSON.stringify({ kind: kind, title: title, start: inWords(start), end: inWords(end) });
    return "shortcuts://run-shortcut?name=" + encodeURIComponent(SHORTCUT) + "&input=text&text=" + encodeURIComponent(text);
  }
  // Something that repeats on set weekdays, like gym (2026-12-22). The app can only read your calendar, so this makes a link
  // that opens Google Calendar with everything filled in. You press Save there, and it shows on all your devices.
  // o: { title, days: [0 = Sunday ... 6], time: "14:00", minutes, from: "yyyy-mm-dd", until: "" or "yyyy-mm-dd", tz }
  function repeatLink(o) {
    const CODE = ["SU", "MO", "TU", "WE", "TH", "FR", "SA"], days = o.days.slice().sort();
    let first = o.from;   // the first chosen weekday on or after the start day
    while (!days.includes(new Date(first + "T12:00").getDay())) first = addDays(first, 1);
    if (o.until && o.until < first) return null;   // it would end before it starts
    const start = new Date(first + "T" + o.time), end = new Date(start.getTime() + o.minutes * 60e3);
    const stamp = d => ymd(d).replace(/-/g, "") + "T" + pad(d.getHours()) + pad(d.getMinutes()) + "00";
    const last = o.until ? ";UNTIL=" + new Date(o.until + "T23:59:59").toISOString().replace(/[-:]|\.\d+/g, "") : "";
    const rule = "RRULE:FREQ=WEEKLY;BYDAY=" + days.map(d => CODE[d]).join(",") + last;
    return "https://calendar.google.com/calendar/render?" + new URLSearchParams({ action: "TEMPLATE", text: o.title, dates: stamp(start) + "/" + stamp(end), ctz: o.tz, recur: rule });
  }
  // The next full hour, as a starting suggestion
  function nextHour(now) { const d = new Date(now); d.setHours(d.getHours() + 1, 0, 0, 0); return d; }

  const api = { ymd, addDays, planDay, isTask, isChore, steps, titleOf, parseSteps, dayFor, split, finished, noticed, gymDay, onDay, monthGrid, placeOf, setDay, tick, untick, undo, SHORTCUT, inWords, shortcutLink, repeatLink, nextHour };
  if (typeof module === "object" && module.exports) module.exports = api; else root.LTPlan = api;
})(this);

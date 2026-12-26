// Learn app core. Shared by every subject app (see Learn \u203a 00 App standard).
// An app provides window.APP = { key, name, lang, units, ideas, sources, ui?, ... }.
// Each idea is a ladder of typed steps:
//   cards \u00b7 reading \u00b7 worked \u00b7 partial \u00b7 quiz \u00b7 write \u00b7 apply
// Content text can be a string, or { t: "main text", en: "English help" }.
// English help shows only while the EN button is on.
// Plain style: one idea per line, named middle steps.
(function () {
  "use strict";

  const APP = window.APP;
  const GAPS = [1, 3, 7, 14, 30];
  const main = document.getElementById("main");

  // ---------- interface words (an app may replace any of them) ----------
  const UI = Object.assign({
    today: "Today", course: "Course", practice: "Practice", mistakes: "Mistakes",
    install: "Install as app", help: "EN", helpTitle: "Show English help",
    syncLocal: "Saved on this device", syncAccount: "Synced to your Claude account",
    syncFail: "Couldn't save to your account. Saved on this device.",
    errOff: "Claude help is turned off for this page. The built-in help still works.",
    errBusy: "Claude is busy right now. Try again in a minute.",
    errNet: "Couldn't reach Claude. Try again, or use the built-in help.",
    thinking: "Thinking\u2026", stop: "Stop", micStart: "Speak instead", micStop: "Stop speaking",
    statusNew: "New", reviewDue: "Review due", doneIn: "Done \u00b7 review in {n}d",
    pickup: "Pick up here", reviewN: "Review {n} due today.", startReview: "Start review",
    startPrefix: "Start: ", contPrefix: "Continue: ", start: "Start", cont: "Continue",
    unitDone: "This unit is done. Try mixed practice while the next unit is being built.",
    mixed: "Mixed practice", ideasDone: "{d} of {n} done.", howWorks: "How each one works",
    thenReview: "Then it comes back for review: 1 \u2192 3 \u2192 7 \u2192 14 \u2192 30 days", principles: "Principles",
    search: "Search", comingNext: "coming next", sources: "Sources",
    principle: "Principle", nextPrefix: "Next: ", finish: "Finish",
    listen: "Listen", tapHint: "Tap an underlined word to see what it means.",
    thinkFirst: "Think about it first. Then reveal the solution one step at a time.",
    showStep: "Show step {n}", showAnswer: "Show the answer",
    showHint: "Show hint", right: "Right.", notQuite: "Not quite. Try again.", hintMay: "The hint may help.",
    questionOf: "Question {k} of {n}", nextQ: "Next question", seeHow: "See how you did",
    rightOf: "{r} of {n} right.", clean: "Clean run.", missedSaved: "Missed ones are saved in Mistakes.", tryAgain: "Try these again",
    words: "{n} words", aimFor: " \u00b7 aim for {n}+", checkWriting: "Check my writing", compareModel: "Compare with a model",
    checkedSelf: "I checked it myself", writeFirst: "Write a few sentences first.", readingWriting: "Reading your writing\u2026",
    oddShape: "The answer came back in an odd shape. Try again.", modelAnswer: "A model answer",
    fixesN: "Fixes ({n})", noFixes: "No fixes needed.", corrected: "Corrected", natural: "Another natural way to say it", keepGoing: "Keep going",
    noteDefault: "What happened? (optional)",
    askHint: "Ask Claude for a hint", answerIs: "The answer is: ",
    review: "Review", reviewDone: "Review done", nextIn: "next in {n} days", nextIn1: "next in 1 day",
    mixedDone: "Mixed practice done", drill: "Mistake drill", drillDone: "Drill done", cleared: "Right answers were cleared from Mistakes.",
    nothing: "Nothing to practise yet.", backToday: "Back to Today",
    due: "Due: ", nothingDue: "Nothing due today. Finished ones come back after 1, 3, 7, 14 and 30 days.",
    mixedDesc: "Six questions shuffled across what you've started.", startMixed: "Start mixed practice",
    unlockMixed: "Unlocks once two are under way.",
    mistakesLead: "A quick correction is remembered better than getting it right the first time.",
    patterns: "Patterns in my writing", patternsEmpty: "Writing fixes from Claude collect here, grouped by kind.",
    fixit: "Make fix-it sentences for my top pattern", making: "Making sentences\u2026", showFix: "Show the fix",
    nothingBack: "Nothing came back. Try again.", missed: "Missed questions", drillAll: "Drill all {n}", noMissed: "No missed questions saved.",
    pSpacing: "spacing + retrieval", pInterleave: "interleaving", pCorrected: "corrected mistakes",
    whichLead: "Which idea explains this?", glossLead: "What does this mean?",
    writePH: "Your answer, in your own words\u2026", checkAnswer: "Check with Claude", pickInstead: "Show the options instead",
    alwaysPick: "Answer by picking from now on", alwaysWrite: "Answer by writing from now on",
    vRight: "Right.", vPartly: "Partly right.", vWrong: "Not quite.", theAnswer: "The answer: ",
    overrule: "Claude misjudged this: count it as right", counted: "Counted as right.",
    writeAnswerFirst: "Write an answer first, even a guess.", checking: "Claude is reading your answer\u2026",
    partlySaved: "Saved to Mistakes so it comes back.", choicesLead: "Write which one, and why:"
  }, APP.ui || {});
  function u(key, vars) {
    let s = UI[key] || key;
    if (vars) Object.keys(vars).forEach(function (k) { s = s.split("{" + k + "}").join(vars[k]); });
    return s;
  }

  // ---------- helpers ----------
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  // Content text \u2192 HTML. Content is ours (trusted markup). English help sits in a hidden span.
  function H(v) {
    if (v === undefined || v === null) return "";
    if (typeof v === "string") return v;
    return (v.t || "") + (v.en ? '<span class="en">' + v.en + '</span>' : "");
  }
  // Content text \u2192 plain main text (for prompts and speech).
  function P(v) {
    if (v === undefined || v === null) return "";
    return (typeof v === "string" ? v : v.t || "").replace(/<[^>]+>/g, "");
  }
  function iso(dt) {
    return dt.getFullYear() + "-" + String(dt.getMonth() + 1).padStart(2, "0") + "-" + String(dt.getDate()).padStart(2, "0");
  }
  function today() { return iso(new Date()); }
  function addDays(day, n) {
    const p = day.split("-").map(Number);
    return iso(new Date(p[0], p[1] - 1, p[2] + n));
  }
  function daysBetween(a, b) {
    const pa = a.split("-").map(Number), pb = b.split("-").map(Number);
    return Math.round((new Date(pb[0], pb[1] - 1, pb[2]) - new Date(pa[0], pa[1] - 1, pa[2])) / 86400000);
  }
  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  function words(text) { return text.trim().split(/\s+/).filter(Boolean).length; }
  function ideaById(id) { return APP.ideas.find(function (x) { return x.id === id; }); }
  function ideaNumber(id) { return APP.ideas.findIndex(function (x) { return x.id === id; }) + 1; }
  function unitOf(idea) { return APP.units.find(function (x) { return x.id === idea.unit; }); }
  function unitIndex(id) { return APP.units.findIndex(function (x) { return x.id === id; }) + 1; }

  // Glossary: [[word|meaning]] or [[word|meaning|English help]]
  const GLOSS = /\[\[([^|\]]+)\|([^|\]]+)(?:\|([^\]]+))?\]\]/g;
  function glossHtml(text) {
    return text.replace(GLOSS, function (_, w, m, en) {
      return '<button class="g" data-m="' + esc(m) + '"' + (en ? ' data-en="' + esc(en) + '"' : "") + '>' + esc(w) + "</button>";
    });
  }
  function plain(text) { return text.replace(GLOSS, "$1").replace(/<[^>]+>/g, ""); }
  function glossOf(idea) {
    const out = [];
    idea.steps.forEach(function (st) {
      if (st.type !== "reading") return;
      st.paras.forEach(function (p) {
        p.replace(GLOSS, function (_, w, m) { out.push({ w: w, m: m }); return ""; });
      });
    });
    return out;
  }

  // ---------- state ----------
  const LS_KEY = APP.key + "-progress";
  const HELP_KEY = APP.key + "-help";
  let state = { v: 1, updated: 0, ideas: {}, mistakes: [], patterns: [], log: [] };
  let docRef = null;
  let saveTimer = null;
  let syncText = u("syncLocal");

  function ideaState(id) {
    if (!state.ideas[id]) state.ideas[id] = { step: 0, reached: 0, ok: {}, quiz: {}, writing: {}, apply: {}, done: false, rStep: 0, due: null };
    const s = state.ideas[id];
    s.ok = s.ok || {}; s.quiz = s.quiz || {}; s.writing = s.writing || {}; s.apply = s.apply || {};
    return s;
  }
  try {
    const raw = localStorage.getItem(LS_KEY);
    const local = raw ? JSON.parse(raw) : null;
    if (local && local.v === 1) state = Object.assign(state, local);
    tidy();
  } catch (e) { /* storage blocked */ }

  // Saved progress can point past the end if an idea loses a step later. Keep it inside each ladder.
  function tidy() {
    Object.keys(state.ideas || {}).forEach(function (id) {
      const idea = ideaById(id);
      const s = state.ideas[id];
      if (!idea || !s) return;
      const last = idea.steps.length - 1;
      if (!(s.step >= 0) || s.step > last) s.step = Math.max(0, Math.min(Number(s.step) || 0, last));
      if (!(s.reached >= 0) || s.reached > last) s.reached = Math.max(0, Math.min(Number(s.reached) || 0, last));
    });
  }

  function save() {
    state.updated = Date.now();
    try { localStorage.setItem(LS_KEY, JSON.stringify(state)); } catch (e) {}
    if (docRef) {
      clearTimeout(saveTimer);
      saveTimer = setTimeout(function () {
        docRef.set({ json: JSON.stringify(state), updated: state.updated }).catch(function () { setSync(u("syncFail")); });
      }, 800);
    }
    updateBadge();
    // Module contract (hub, Phase 4): inside the hub, report progress after each save
    if (window.parent !== window) {
      try {
        const done = Object.keys(state.ideas).filter(function (id) { return state.ideas[id] && state.ideas[id].done; }).length;
        window.parent.postMessage({ from: APP.key, verdict: "progress", done: done, total: APP.ideas.length, mistakes: state.mistakes.length }, "*");
      } catch (e) {}
    }
  }
  function setSync(text) {
    syncText = text;
    const el = document.getElementById("sync");
    if (el) el.textContent = text;
  }

  // ---------- English help toggle ----------
  function setHelp(on) {
    document.body.classList.toggle("show-en", on);
    const b = document.getElementById("helpBtn");
    if (b) b.setAttribute("aria-pressed", on ? "true" : "false");
    try { localStorage.setItem(HELP_KEY, on ? "1" : "0"); } catch (e) {}
  }

  // ---------- Claude capabilities (all optional) ----------
  const cap = { sample: null, tts: null, dictation: null };

  // Answer mode for questions: "write" (write your own answer, Claude checks it) or "pick" (choose an option).
  // Writing is the default: free recall beats recognizing. It needs Claude, so without Claude the options show.
  const MODE_KEY = APP.key + "-answer";
  let answerMode = "write";
  try { answerMode = localStorage.getItem(MODE_KEY) || "write"; } catch (e) {}
  document.body.classList.toggle("mode-write", answerMode === "write");
  function setAnswerMode(m) {
    answerMode = m;
    document.body.classList.toggle("mode-write", m === "write");
    try { localStorage.setItem(MODE_KEY, m); } catch (e) {}
  }

  function withTimeout(p, ms) {
    return Promise.race([p, new Promise(function (r) { setTimeout(function () { r(null); }, ms); })]);
  }

  async function connect() {
    const C = window.claude;
    if (!C || !C.use) return;
    C.use("sample").then(function (s) { cap.sample = s || null; document.body.classList.toggle("has-sample", !!s); });
    if (APP.lang) {
      C.use("tts").then(function (t) { cap.tts = t || null; document.body.classList.toggle("has-tts", !!t); });
      C.use("dictation").then(function (d) { cap.dictation = d || null; document.body.classList.toggle("has-dictation", !!d); });
    }
    C.use("desktop").then(async function (d) {
      if (d && d.app && d.app.dock && APP.drawIcon) d.app.dock.setIcon(APP.drawIcon()).catch(function () {});
      try { if (d && d.install && (await d.install.state()) === "available") showInstall(d); } catch (e) {}
    });
    try {
      const both = await withTimeout(Promise.all([C.use("db"), C.use("user")]), 10000);
      if (!both || !both[0] || !both[1]) return;
      const id = await both[1].id();
      if (!id) return;
      docRef = both[0].doc("data/users/" + id + "/progress");
      const snap = await withTimeout(docRef.get(), 10000);
      if (snap && snap.exists) {
        const d = snap.data();
        const remote = d && typeof d.json === "string" ? JSON.parse(d.json) : null;
        if (remote && remote.v === 1 && (remote.updated || 0) > (state.updated || 0)) {
          state = Object.assign({ v: 1, updated: 0, ideas: {}, mistakes: [], patterns: [], log: [] }, remote);
          tidy();
          try { localStorage.setItem(LS_KEY, JSON.stringify(state)); } catch (e) {}
          route();
        } else if (state.updated > (remote ? remote.updated || 0 : 0)) {
          save();
        }
      } else if (snap && state.updated) {
        save();
      }
      setSync(u("syncAccount"));
    } catch (e) {
      docRef = null;
      setSync(u("syncLocal"));
    }
  }

  function showInstall(d) {
    if (document.getElementById("installBtn")) return;
    const b = document.createElement("button");
    b.id = "installBtn";
    b.className = "btn ghost small";
    b.textContent = u("install");
    b.onclick = function () { d.install.request().catch(function () {}); };
    document.querySelector(".top-in").appendChild(b);
  }

  function claudeError(e) {
    const code = e && e.code;
    if (code === "not_granted") {
      cap.sample = null;
      document.body.classList.remove("has-sample");
      return u("errOff");
    }
    if (code === "rate_limited") return u("errBusy");
    return u("errNet");
  }

  async function askText(prompt, out, btn) {
    if (!cap.sample) return;
    btn.disabled = true;
    out.hidden = false;
    out.textContent = u("thinking");
    try {
      const r = await cap.sample(prompt, { modelTier: "quick", onText: function (p) { out.textContent = p.text; } });
      out.textContent = r.text;
    } catch (e) {
      out.textContent = claudeError(e);
    } finally {
      btn.disabled = false;
    }
  }

  function speak(text, btn) {
    if (!cap.tts) return;
    if (btn.dataset.on === "1") { cap.tts.stop(); return; }
    btn.dataset.on = "1";
    btn.classList.add("live");
    const label = btn.textContent;
    btn.textContent = u("stop");
    cap.tts.speak(text, { language: APP.lang, rate: 0.95 }).catch(function () {}).finally(function () {
      btn.dataset.on = "0";
      btn.classList.remove("live");
      btn.textContent = label;
    });
  }

  function wireMic(btn, textarea) {
    if (!btn) return;
    const d = cap.dictation;
    if (!d) return;
    let offs = [];
    btn.onclick = function () {
      if (d.active()) { d.stop().catch(function () {}); return; }
      offs.forEach(function (f) { f(); });
      offs = [
        d.onFinal(function (e) {
          const t = textarea.value.length ? e.text : e.text.replace(/^\s+/, "");
          textarea.value += t;
          textarea.dispatchEvent(new Event("input"));
        }),
        d.onState(function (e) {
          const on = e.state !== "idle";
          btn.classList.toggle("live", on);
          btn.textContent = on ? u("micStop") : u("micStart");
        })
      ];
      d.start(APP.lang ? { language: APP.lang } : undefined).catch(function (e) {
        if (e && e.code === "not_granted") btn.hidden = true;
      });
    };
  }

  // ---------- status ----------
  function dueIdeas() {
    const t = today();
    return APP.ideas.filter(function (x) {
      const s = state.ideas[x.id];
      return s && s.done && s.due && s.due <= t;
    });
  }
  function updateBadge() {
    const n = dueIdeas().length;
    const b = document.getElementById("dueBadge");
    if (!b) return;
    b.hidden = n === 0;
    b.textContent = String(n);
  }
  function openUnits() { return APP.units.filter(function (x) { return x.status === "open"; }); }
  function openIdeas() {
    const open = openUnits().map(function (x) { return x.id; });
    return APP.ideas.filter(function (x) { return open.indexOf(x.unit) !== -1; });
  }
  function started(s) { return s && (s.done || s.reached > 0 || s.step > 0); }
  function nextIdea() {
    return openIdeas().find(function (x) { return !(state.ideas[x.id] && state.ideas[x.id].done); });
  }
  function statusChip(idea) {
    const s = state.ideas[idea.id];
    if (!started(s)) return '<span class="chip">' + esc(u("statusNew")) + '</span>';
    if (!s.done) return '<span class="chip go">' + esc(idea.steps[s.step].label) + " \u00b7 " + (s.step + 1) + "/" + idea.steps.length + "</span>";
    const left = daysBetween(today(), s.due);
    if (left <= 0) return '<span class="chip due">' + esc(u("reviewDue")) + '</span>';
    return '<span class="chip ok">' + esc(u("doneIn", { n: left })) + "</span>";
  }
  function pickupLine() {
    const due = dueIdeas();
    if (due.length) return { text: u("reviewN", { n: due.length }), href: "#practice", cta: u("startReview") };
    const n = nextIdea();
    if (n) {
      const s = state.ideas[n.id];
      const going = started(s);
      return { text: (going ? u("contPrefix") : u("startPrefix")) + n.title + (going ? " \u00b7 " + n.steps[s.step].label : "") + ".", href: "#idea-" + n.id, cta: going ? u("cont") : u("start") };
    }
    return { text: u("unitDone"), href: "#practice", cta: u("mixed") };
  }

  // ---------- views ----------
  function viewToday() {
    const p = pickupLine();
    const ideas = openIdeas();
    const done = ideas.filter(function (x) { return state.ideas[x.id] && state.ideas[x.id].done; }).length;
    const dots = ideas.map(function (x) {
      const s = state.ideas[x.id];
      return '<span class="dot ' + (s && s.done ? "done" : started(s) ? "started" : "") + '" title="' + esc(x.title) + '"></span>';
    }).join("");
    const ladder = APP.ladder.map(function (l) {
      return '<div class="lad"><b>' + esc(l[0]) + '</b><span>' + H(l[1]) + '</span></div>';
    }).join("");
    main.innerHTML =
      '<section class="fade"><p class="eyebrow">' + esc(u("pickup")) + '</p><div class="pickup"><p class="line">' + esc(p.text) + '</p>' +
      '<div class="row"><a class="btn primary" href="' + p.href + '">' + esc(p.cta) + '</a></div></div></section>' +
      '<section><p class="eyebrow">' + esc(openUnits().map(function (x) { return APP.unitWord + " " + unitIndex(x.id) + " \u00b7 " + x.title; }).join(" + ")) + '</p>' +
      '<div class="dots">' + dots + '</div><p class="muted">' + esc(u("ideasDone", { d: done, n: ideas.length })) + '</p></section>' +
      '<section><h2 class="h2">' + esc(u("howWorks")) + '</h2><div class="ladder">' + ladder +
      '<p class="lad-foot">' + esc(u("thenReview")) + '</p></div>' +
      '<p class="principle">' + esc(u("principles")) + ': <b>' + H(APP.principles) + '</b></p></section>' +
      '<p class="sync" id="sync">' + esc(syncText) + '</p>';
  }

  function viewCourse(filter) {
    const f = (filter || "").trim().toLowerCase();
    let html = '<section class="fade"><p class="eyebrow">' + esc(u("course")) + '</p><h1 class="h1">' + esc(APP.courseTitle) + '</h1>' +
      '<p class="lead">' + H(APP.tagline) + '</p>' +
      '<input class="search" id="search" type="search" placeholder="' + esc(u("search")) + '" value="' + esc(filter || "") + '" aria-label="' + esc(u("search")) + '"></section>';
    APP.units.forEach(function (un, ui) {
      const ideas = APP.ideas.filter(function (x) {
        if (x.unit !== un.id) return false;
        if (!f) return true;
        return JSON.stringify(x).toLowerCase().indexOf(f) !== -1;
      });
      if (f && !ideas.length) return;
      html += '<section class="' + (un.status === "soon" ? "unit-soon" : "") + '"><p class="eyebrow">' + esc(APP.unitWord) + " " + (ui + 1) +
        (un.status === "soon" ? " \u00b7 " + esc(u("comingNext")) : "") + '</p><h2 class="h2">' + esc(un.title) + '</h2><p class="muted">' + H(un.blurb) + '</p>';
      if (ideas.length) {
        html += '<div class="list">' + ideas.map(function (x) {
          return '<a class="item" href="#idea-' + x.id + '"><span class="item-n">' + String(ideaNumber(x.id)).padStart(2, "0") + '</span>' +
            '<span class="item-t"><b>' + esc(x.title) + '</b>' + (x.subtitle ? '<span>' + H(x.subtitle) + '</span>' : "") + '</span>' + statusChip(x) + '</a>';
        }).join("") + '</div>';
      }
      html += '</section>';
    });
    html += '<section><p class="eyebrow">' + esc(u("sources")) + '</p><ul class="sources">' + APP.sources.map(function (s) {
      return '<li>' + (s.u ? '<a href="' + esc(s.u) + '" target="_blank" rel="noopener">' + esc(s.t) + '</a>' : esc(s.t)) + '</li>';
    }).join("") + '</ul></section>';
    main.innerHTML = html;
    const input = document.getElementById("search");
    input.addEventListener("input", function () {
      const pos = input.selectionStart;
      viewCourse(input.value);
      const again = document.getElementById("search");
      again.focus();
      try { again.setSelectionRange(pos, pos); } catch (e) {}
    });
  }

  // ----- one idea: its ladder of steps -----
  function viewIdea(id, wantStep) {
    const idea = ideaById(id);
    if (!idea) { location.hash = "#course"; return; }
    const s = ideaState(id);
    let step = typeof wantStep === "number" ? wantStep : (s.done ? 0 : s.step);
    if (step > s.reached && !s.done) step = s.reached;
    // Saved progress can point past the end if an idea loses a step later. Stay inside the ladder.
    const last = idea.steps.length - 1;
    if (!(step >= 0)) step = 0;
    if (step > last) step = last;
    if (s.step > last) s.step = last;
    if (s.reached > last) s.reached = last;
    const st = idea.steps[step];
    const unit = unitOf(idea);
    const stepper = idea.steps.map(function (x, i) {
      const can = s.done || i <= s.reached;
      const cls = i === step ? "on" : (s.done || i < s.reached) ? "past" : "";
      return '<button class="step ' + cls + '" data-step="' + i + '"' + (can ? "" : " disabled") + '>' + (i + 1) + " " + esc(x.label) + '</button>';
    }).join("");
    main.innerHTML =
      '<section><p class="eyebrow"><a href="#course">' + esc(APP.unitWord + " " + unitIndex(unit.id) + " \u00b7 " + unit.title) + '</a> \u00b7 ' + ideaNumber(id) + '</p>' +
      '<h1 class="h1">' + esc(idea.title) + '</h1>' +
      (idea.subtitle ? '<p class="muted">' + H(idea.subtitle) + '</p>' : "") +
      '<div class="stepper">' + stepper + '</div>' +
      (st.principle ? '<p class="principle">' + esc(u("principle")) + ': <b>' + H(st.principle) + '</b></p>' : "") +
      '</section><div id="stage" class="stage fade"></div>';
    main.querySelectorAll(".step").forEach(function (b) { b.onclick = function () { viewIdea(id, Number(b.dataset.step)); }; });
    RENDER[st.type](idea, s, step, st, document.getElementById("stage"));
  }

  function nextLabel(idea, step) {
    const nxt = idea.steps[step + 1];
    return nxt ? u("nextPrefix") + nxt.label : u("finish");
  }

  function advance(idea, s, step) {
    if (step === idea.steps.length - 1) {
      if (!s.done) {
        s.done = true;
        s.rStep = 0;
        s.due = addDays(today(), GAPS[0]);
        state.log.unshift({ d: today(), what: "Finished " + idea.title });
      }
      save();
      location.hash = "#today";
      return;
    }
    if (step + 1 > s.reached) s.reached = step + 1;
    if (!s.done) s.step = step + 1;
    save();
    viewIdea(idea.id, step + 1);
    window.scrollTo({ top: 0 });
  }

  function nextButton(idea, step, hidden) {
    return '<div class="row"><button class="btn primary" id="next"' + (hidden ? " hidden" : "") + '>' + esc(nextLabel(idea, step)) + '</button></div>';
  }
  function wireNext(idea, s, step) {
    document.getElementById("next").onclick = function () { advance(idea, s, step); };
  }
  function connectionHtml(st) {
    return st.connection ? '<div class="connection">' + H(st.connection) + '</div>' : "";
  }

  const RENDER = {};

  RENDER.cards = function (idea, s, step, st, stage) {
    stage.innerHTML =
      (st.hook ? '<div class="screen"><span class="tag">' + esc(st.hookTag || "+ HOOK") + '</span><p>' + H(st.hook) + '</p></div>' : "") +
      (st.intro ? '<div class="lead">' + H(st.intro) + '</div>' : "") +
      '<div class="cards">' + st.cards.map(function (c) {
        return '<div class="card"><h3>' + esc(c.h) + '</h3><div class="card-t">' + H(c.t) + '</div>' + (c.ex ? '<p class="ex">' + c.ex + '</p>' : "") + '</div>';
      }).join("") + '</div>' + connectionHtml(st) +
      (st.check ? '<div id="check" class="stage" style="gap:18px"></div>' : "") +
      nextButton(idea, step, !!st.check && !s.ok[step]);
    if (st.check) partialInto(document.getElementById("check"), st.check, s, step);
    wireNext(idea, s, step);
  };

  RENDER.reading = function (idea, s, step, st, stage) {
    stage.innerHTML =
      '<article class="reading"><h2>' + esc(st.title) + '</h2>' +
      st.paras.map(function (p, i) { return '<p data-p="' + i + '">' + glossHtml(p) + '</p>'; }).join("") + '</article>' +
      '<div class="row"><button class="btn cap cap-tts" id="listen">' + esc(u("listen")) + '</button>' +
      '<span class="muted small">' + esc(u("tapHint")) + '</span></div>' +
      connectionHtml(st) + nextButton(idea, step, false);
    stage.querySelectorAll(".g").forEach(function (g) {
      g.onclick = function () {
        const para = g.closest("p");
        let box = para.nextElementSibling;
        if (!box || !box.classList.contains("gloss")) {
          box = document.createElement("div");
          box.className = "gloss";
          para.after(box);
        }
        stage.querySelectorAll(".g.on").forEach(function (x) { x.classList.remove("on"); });
        g.classList.add("on");
        box.textContent = g.textContent + " \u00b7 " + g.dataset.m;
        if (g.dataset.en) {
          const en = document.createElement("span");
          en.className = "en";
          en.textContent = g.dataset.en;
          box.appendChild(en);
        }
      };
    });
    const listen = document.getElementById("listen");
    listen.onclick = function () { speak(st.paras.map(plain).join("\n\n"), listen); };
    wireNext(idea, s, step);
  };

  RENDER.worked = function (idea, s, step, st, stage) {
    let shown = 0;
    stage.innerHTML =
      '<div class="q">' + H(st.q) + '</div>' +
      '<p class="muted small">' + esc(u("thinkFirst")) + '</p>' +
      '<ol class="worked-steps" id="ws"></ol>' +
      '<div id="wanswer" hidden class="feedback good"><strong>' + esc(st.answer) + '</strong><div>' + H(st.why) + '</div></div>' +
      '<div class="row"><button class="btn" id="reveal">' + esc(u("showStep", { n: 1 })) + '</button></div>' + nextButton(idea, step, true);
    const ws = document.getElementById("ws");
    const reveal = document.getElementById("reveal");
    reveal.onclick = function () {
      if (shown < st.steps.length) {
        const li = document.createElement("li");
        li.className = "fade";
        li.innerHTML = "<div>" + H(st.steps[shown]) + "</div>";
        ws.appendChild(li);
        shown++;
        reveal.textContent = shown < st.steps.length ? u("showStep", { n: shown + 1 }) : u("showAnswer");
      } else {
        document.getElementById("wanswer").hidden = false;
        reveal.hidden = true;
        document.getElementById("next").hidden = false;
      }
    };
    wireNext(idea, s, step);
  };

  function partialInto(root, p, s, step) {
    // Meet checks and Predict guesses are always pick-one (there is no write box here),
    // so keep their options visible even when the app is in write-first mode.
    root.classList.add("picked");
    root.innerHTML =
      '<div class="q">' + H(p.q) + '</div>' +
      (p.hint ? '<div class="row"><button class="btn ghost" data-act="hint">' + esc(u("showHint")) + '</button></div><div class="hintbox" data-box="hint" hidden>' + H(p.hint) + '</div>' : "") +
      '<div class="opts">' + p.options.map(function (o, i) { return '<button class="opt" data-i="' + i + '">' + esc(o) + '</button>'; }).join("") + '</div>' +
      '<div data-box="fb"></div>';
    const hb = root.querySelector('[data-act="hint"]');
    if (hb) hb.onclick = function () { root.querySelector('[data-box="hint"]').hidden = false; };
    const fb = root.querySelector('[data-box="fb"]');
    root.querySelectorAll(".opt").forEach(function (b) {
      b.onclick = function () {
        if (Number(b.dataset.i) === p.answer) {
          root.querySelectorAll(".opt").forEach(function (x) { x.disabled = true; });
          b.classList.add("right");
          fb.innerHTML = '<div class="feedback good"><strong>' + esc(u("right")) + '</strong><div>' + H(p.why) + '</div></div>';
          s.ok[step] = true;
          save();
          const n = document.getElementById("next");
          if (n) n.hidden = false;
        } else {
          b.classList.add("wrong");
          b.disabled = true;
          fb.innerHTML = '<div class="feedback bad"><strong>' + esc(u("notQuite")) + '</strong>' + (p.hint ? '<p>' + esc(u("hintMay")) + '</p>' : "") + '</div>';
        }
      };
    });
  }

  RENDER.partial = function (idea, s, step, st, stage) {
    stage.innerHTML = '<div id="pp" class="stage" style="gap:18px"></div>' + nextButton(idea, step, !s.ok[step]);
    partialInto(document.getElementById("pp"), st, s, step);
    wireNext(idea, s, step);
  };

  RENDER.quiz = function (idea, s, step, st, stage) {
    const res = s.quiz[step] = s.quiz[step] || {};
    const total = st.items.length;
    let k = 0;
    while (k < total && res[k] !== undefined) k++;
    if (k >= total) {
      const right = Object.keys(res).filter(function (key) { return res[key]; }).length;
      stage.innerHTML =
        '<div class="pickup"><p class="line">' + esc(u("rightOf", { r: right, n: total })) + '</p>' +
        '<p class="muted">' + esc(right === total ? u("clean") : u("missedSaved")) + '</p></div>' +
        '<div class="row"><button class="btn" id="redo">' + esc(u("tryAgain")) + '</button></div>' + nextButton(idea, step, false);
      document.getElementById("redo").onclick = function () { s.quiz[step] = {}; save(); RENDER.quiz(idea, s, step, st, stage); };
      wireNext(idea, s, step);
      return;
    }
    const q = shuffledQuestion(st.items[k]);
    stage.innerHTML = '<p class="counter">' + esc(u("questionOf", { k: k + 1, n: total })) + '</p>' + questionHtml(q) +
      '<div class="row"><button class="btn primary" id="qn" hidden>' + esc(k + 1 < total ? u("nextQ") : u("seeHow")) + '</button></div>';
    wireQuestion(stage, q, function (ok, overruled) {
      res[k] = ok;
      if (!ok) addMistake(idea.id, step, k);
      if (overruled) state.mistakes = state.mistakes.filter(function (m) { return !(m.idea === idea.id && m.step === step && m.item === k); });
      save();
      document.getElementById("qn").hidden = false;
    });
    document.getElementById("qn").onclick = function () { RENDER.quiz(idea, s, step, st, stage); };
  };

  RENDER.write = function (idea, s, step, st, stage) {
    const saved = s.writing[step] || {};
    stage.innerHTML =
      '<div class="q">' + H(st.prompt) + '</div>' +
      (st.help ? '<ul class="muted helps">' + st.help.map(function (h) { return '<li>' + H(h) + '</li>'; }).join("") + '</ul>' : "") +
      '<textarea id="txt" placeholder="' + esc(st.placeholder || "") + '" lang="' + esc(APP.writeLang || APP.lang || "en") + '" spellcheck="false"></textarea>' +
      '<div class="row"><span class="counter" id="wc"></span>' +
      '<button class="btn ghost cap cap-dictation" id="mic">' + esc(u("micStart")) + '</button></div>' +
      '<div class="row"><button class="btn primary cap cap-sample" id="checkW">' + esc(u("checkWriting")) + '</button>' +
      '<button class="btn" id="model">' + esc(st.model ? u("compareModel") : u("checkedSelf")) + '</button></div>' +
      '<div id="result" class="stage" style="gap:18px"></div>' +
      nextButton(idea, step, !saved.text);
    const ta = document.getElementById("txt");
    ta.value = saved.text || "";
    const wc = document.getElementById("wc");
    function count() {
      wc.textContent = u("words", { n: words(ta.value) }) + (st.min ? u("aimFor", { n: st.min }) : "");
    }
    ta.addEventListener("input", count);
    count();
    wireMic(document.getElementById("mic"), ta);
    const result = document.getElementById("result");
    if (saved.feedback) showFeedback(result, saved.feedback);

    function keep(feedback) {
      s.writing[step] = { text: ta.value.trim(), feedback: feedback || saved.feedback || null, d: today() };
      save();
      document.getElementById("next").hidden = false;
    }
    function tooShort() {
      result.innerHTML = '<p class="muted"></p>';
      result.firstChild.textContent = u("writeFirst");
    }
    document.getElementById("model").onclick = function () {
      if (words(ta.value) < 3) { tooShort(); return; }
      result.innerHTML = st.model
        ? '<div class="feedback good"><strong>' + esc(u("modelAnswer")) + '</strong><div class="model">' + H(st.model) + '</div></div>' +
          (st.selfCheck ? '<ul class="helps">' + st.selfCheck.map(function (c) { return '<li>' + H(c) + '</li>'; }).join("") + '</ul>' : "")
        : "";
      keep(null);
    };
    document.getElementById("checkW").onclick = async function () {
      const text = ta.value.trim();
      if (words(text) < 3) { tooShort(); return; }
      const btn = this;
      btn.disabled = true;
      result.innerHTML = '<p class="muted"></p>';
      result.firstChild.textContent = u("readingWriting");
      try {
        const fb = await cap.sample.json(APP.writePrompt(st, text, P), { modelTier: "default" });
        const clean = cleanFeedback(fb);
        if (!clean) throw { code: "shape" };
        clean.fixes.forEach(function (f) { addPattern(idea.id, f); });
        showFeedback(result, clean);
        keep(clean);
      } catch (e) {
        result.innerHTML = '<p class="muted"></p>';
        result.firstChild.textContent = e && e.code === "shape" ? u("oddShape") : claudeError(e);
      } finally {
        btn.disabled = false;
      }
    };
    wireNext(idea, s, step);
  };

  function cleanFeedback(fb) {
    if (!fb || typeof fb !== "object") return null;
    const kinds = APP.mistakeKinds || ["Other"];
    const fixes = Array.isArray(fb.fixes) ? fb.fixes.filter(function (f) {
      return f && typeof f.from === "string" && typeof f.to === "string";
    }).slice(0, 10).map(function (f) {
      return { from: f.from, to: f.to, kind: kinds.indexOf(f.kind) !== -1 ? f.kind : kinds[kinds.length - 1], why: String(f.why || ""), why_en: String(f.why_en || "") };
    }) : [];
    return {
      corrected: String(fb.corrected || ""),
      fixes: fixes,
      natural: String(fb.natural || ""),
      praise: String(fb.praise || ""),
      question: String(fb.question || "")
    };
  }

  function showFeedback(root, fb) {
    root.innerHTML = "";
    function add(tag, cls, text) {
      const el = document.createElement(tag);
      if (cls) el.className = cls;
      if (text !== undefined) el.textContent = text;
      root.appendChild(el);
      return el;
    }
    if (fb.praise) add("p", "", "\u2713 " + fb.praise);
    if (fb.fixes.length) {
      add("p", "eyebrow", u("fixesN", { n: fb.fixes.length }));
      const ul = add("ul", "fixes");
      fb.fixes.forEach(function (f) {
        const li = document.createElement("li");
        li.className = "fix";
        const pair = document.createElement("span");
        pair.className = "pair";
        const del = document.createElement("del"); del.textContent = f.from;
        const ins = document.createElement("ins"); ins.textContent = f.to;
        pair.append(del, " \u2192 ", ins);
        const kind = document.createElement("span"); kind.className = "kind"; kind.textContent = f.kind;
        const why = document.createElement("span"); why.className = "small"; why.textContent = f.why;
        li.append(kind, pair, why);
        if (f.why_en) { const en = document.createElement("span"); en.className = "en"; en.textContent = f.why_en; li.appendChild(en); }
        ul.appendChild(li);
      });
    } else {
      add("p", "", u("noFixes"));
    }
    if (fb.corrected) { add("p", "eyebrow", u("corrected")); add("div", "corrected", fb.corrected); }
    if (fb.natural) { add("p", "eyebrow", u("natural")); add("div", "hintbox", fb.natural); }
    if (fb.question) { add("p", "eyebrow", u("keepGoing")); add("p", "q", fb.question); }
  }

  RENDER.apply = function (idea, s, step, st, stage) {
    const a = s.apply[step] = s.apply[step] || { done: {}, note: "" };
    stage.innerHTML =
      (st.intro ? '<div class="lead">' + H(st.intro) + '</div>' : "") +
      '<div class="tasks">' + st.tasks.map(function (t, i) {
        return '<label class="task"><input type="checkbox" data-i="' + i + '"' + (a.done[i] ? " checked" : "") + '><span>' + H(t) + '</span></label>';
      }).join("") + '</div>' +
      '<label class="muted small" for="note">' + H(st.noteLabel || u("noteDefault")) + '</label>' +
      '<textarea id="note" style="min-height:90px"></textarea>' +
      connectionHtml(st) + nextButton(idea, step, false);
    const note = document.getElementById("note");
    note.value = a.note || "";
    note.addEventListener("change", function () { a.note = note.value; save(); });
    stage.querySelectorAll('input[type="checkbox"]').forEach(function (c) {
      c.onchange = function () { a.done[c.dataset.i] = c.checked; save(); };
    });
    wireNext(idea, s, step);
  };

  // ----- shared question rendering -----
  function shuffledQuestion(raw, extra) {
    const order = shuffle(raw.options.map(function (_, i) { return i; }));
    return Object.assign({
      q: raw.q,
      options: order.map(function (i) { return raw.options[i]; }),
      answer: order.indexOf(raw.answer),
      why: raw.why,
      showChoices: !!raw.pick
    }, extra || {});
  }
  function questionHtml(q) {
    return (q.lead ? '<p class="eyebrow">' + esc(q.lead) + '</p>' : "") +
      '<div class="q">' + H(q.q) + '</div>' +
      '<div class="row"><button class="btn ghost cap cap-sample qhint">' + esc(u("askHint")) + '</button></div>' +
      '<div class="hintbox qhintout" hidden></div>' +
      '<div class="wfirst">' +
        (q.showChoices ? '<p class="small muted">' + esc(u("choicesLead")) + '</p><ol class="wchoices">' + q.options.map(function (o) { return '<li>' + esc(o) + '</li>'; }).join("") + '</ol>' : "") +
        '<textarea class="wans" rows="3" placeholder="' + esc(u("writePH")) + '" lang="' + esc(APP.writeLang || APP.lang || "en") + '"></textarea>' +
        '<div class="row"><button class="btn primary wcheck">' + esc(u("checkAnswer")) + '</button>' +
        '<button class="btn ghost wpick">' + esc(u("pickInstead")) + '</button></div>' +
        '<div class="wfb"></div>' +
      '</div>' +
      '<div class="opts">' + q.options.map(function (o, i) { return '<button class="opt" data-i="' + i + '">' + esc(o) + '</button>'; }).join("") + '</div>' +
      '<div class="qfb"></div>' +
      '<div class="row modes"><button class="linkbtn to-pick">' + esc(u("alwaysPick")) + '</button>' +
      '<button class="linkbtn to-write">' + esc(u("alwaysWrite")) + '</button></div>';
  }
  function checkPrompt(q, text) {
    return "You are checking a learner's written answer to a practice question. " + (APP.tutorNote || "") + "\n" +
      "Judge the MEANING, not the wording, spelling or grammar. A different but correct way of saying the answer is right. " +
      "If they give the right answer plus a small inaccuracy, it is partly right. If they guess the right option but explain it wrongly, it is partly right.\n" +
      "Write your feedback" + (APP.hintLang ? " in " + APP.hintLang : " in plain, friendly words") + ", talking to the learner as 'you'.\n\n" +
      "Question: " + P(q.q) + "\n" +
      "Correct answer: " + q.options[q.answer] + "\n" +
      "Why it's correct: " + P(q.why || "") + "\n" +
      "Tempting wrong answers: " + q.options.filter(function (_, i) { return i !== q.answer; }).join(" | ") + "\n\n" +
      "Learner's answer (between the markers):\n<<<\n" + text + "\n>>>\n\n" +
      'Return JSON only: {"verdict": "right" | "partly" | "wrong", "got": "one short sentence on what they got right, or empty", ' +
      '"missing": "one or two short sentences on what is missing or wrong, or empty if right"}';
  }
  function hintPrompt(q) {
    return "You are a patient tutor. " + (APP.tutorNote || "") + "\n" +
      "Give ONE hint, at most 2 short sentences" + (APP.hintLang ? ", written in " + APP.hintLang : "") + ", that helps the learner think toward the answer.\n" +
      "Do not name, quote, or rule out any option, and do not reveal the answer.\n\n" +
      "Question: " + P(q.q) + "\nOptions: " + q.options.join(" | ");
  }
  function wireQuestion(root, q, onAnswer) {
    const hb = root.querySelector(".qhint");
    if (hb) hb.onclick = function () { askText(hintPrompt(q), root.querySelector(".qhintout"), hb); };
    const buttons = root.querySelectorAll(".opt");
    let answered = false;

    // Write-first: the learner writes, Claude judges the meaning, then the full answer shows.
    const wf = root.querySelector(".wfirst");
    if (wf) {
      const ta = wf.querySelector(".wans"), wfb = wf.querySelector(".wfb"), wc = wf.querySelector(".wcheck");
      function showOptions() { root.classList.add("picked"); }
      wf.querySelector(".wpick").onclick = showOptions;
      ta.addEventListener("keydown", function (e) { if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) { e.preventDefault(); wc.click(); } });
      wc.onclick = async function () {
        const text = ta.value.trim();
        if (!text) { wfb.innerHTML = '<p class="muted"></p>'; wfb.firstChild.textContent = u("writeAnswerFirst"); return; }
        if (!cap.sample) { showOptions(); return; }
        wc.disabled = true;
        wfb.innerHTML = '<p class="muted"></p>'; wfb.firstChild.textContent = u("checking");
        try {
          const r = await cap.sample.json(checkPrompt(q, text), { modelTier: "quick" });
          const verdict = r && ["right", "partly", "wrong"].indexOf(r.verdict) !== -1 ? r.verdict : null;
          if (!verdict) throw { code: "shape" };
          if (answered) return;
          answered = true;
          ta.readOnly = true;
          wf.querySelector(".wpick").hidden = true;
          wc.hidden = true;
          buttons.forEach(function (x) { x.disabled = true; });
          const ok = verdict === "right";
          const box = document.createElement("div");
          box.className = "feedback " + (ok ? "good" : "bad");
          const head = document.createElement("strong");
          head.textContent = u(ok ? "vRight" : verdict === "partly" ? "vPartly" : "vWrong");
          box.appendChild(head);
          [r.got, r.missing].forEach(function (t) { if (t) { const pEl = document.createElement("p"); pEl.textContent = String(t); box.appendChild(pEl); } });
          const full = document.createElement("div");
          full.innerHTML = '<p><b>' + esc(u("theAnswer")) + '</b>' + esc(q.options[q.answer]) + '</p><div>' + H(q.why) + '</div>';
          box.appendChild(full);
          if (!ok) {
            const note = document.createElement("p"); note.className = "small muted"; note.textContent = u("partlySaved"); box.appendChild(note);
            const ov = document.createElement("button"); ov.className = "linkbtn"; ov.textContent = u("overrule");
            ov.onclick = function () { ov.replaceWith(document.createTextNode(u("counted"))); note.remove(); onAnswer(true, true); };
            box.appendChild(ov);
          }
          wfb.innerHTML = ""; wfb.appendChild(box);
          onAnswer(ok);
        } catch (e) {
          wfb.innerHTML = '<p class="muted"></p>';
          wfb.firstChild.textContent = e && e.code === "shape" ? u("oddShape") : claudeError(e);
          showOptions();
        } finally { wc.disabled = false; }
      };
    }
    const tp = root.querySelector(".to-pick"), tw = root.querySelector(".to-write");
    if (tp) tp.onclick = function () { setAnswerMode("pick"); };
    if (tw) tw.onclick = function () { setAnswerMode("write"); root.classList.remove("picked"); };

    buttons.forEach(function (b) {
      b.onclick = function () {
        if (answered) return;
        answered = true;
        if (wf) wf.querySelectorAll("button, textarea").forEach(function (x) { x.disabled = true; });
        const ok = Number(b.dataset.i) === q.answer;
        buttons.forEach(function (x) { x.disabled = true; });
        buttons[q.answer].classList.add("right");
        if (!ok) b.classList.add("wrong");
        root.querySelector(".qfb").innerHTML =
          '<div class="feedback ' + (ok ? "good" : "bad") + '"><strong>' + (ok ? esc(u("right")) : esc(u("answerIs") + q.options[q.answer])) +
          '</strong><div>' + H(q.why) + '</div></div>';
        onAnswer(ok);
      };
    });
  }

  // ----- mistakes -----
  function addMistake(ideaId, step, item) {
    const exists = state.mistakes.some(function (m) { return m.idea === ideaId && m.step === step && m.item === item; });
    if (!exists) state.mistakes.push({ idea: ideaId, step: step, item: item, d: today() });
  }
  function addPattern(ideaId, f) {
    state.patterns.unshift({ idea: ideaId, kind: f.kind, from: f.from, to: f.to, why: f.why, d: today() });
    state.patterns = state.patterns.slice(0, 300);
  }
  function itemFor(m) {
    const idea = ideaById(m.idea);
    const st = idea && idea.steps[m.step];
    return st && st.items && st.items[m.item] ? { idea: idea, raw: st.items[m.item] } : null;
  }

  // ----- review, mixed, drill -----
  function quizItems(idea) {
    const out = [];
    idea.steps.forEach(function (st, si) {
      if (st.type === "quiz") st.items.forEach(function (it, k) { out.push({ step: si, item: k, raw: it }); });
    });
    return out;
  }
  function ownQuestion(idea, it) {
    return shuffledQuestion(it.raw, { idea: idea.id, step: it.step, item: it.item, kind: "own", lead: idea.title });
  }
  function glossQuestion(idea) {
    const g = glossOf(idea);
    if (g.length < 4) return null;
    const pick = shuffle(g);
    const target = pick[0];
    const opts = shuffle(pick.slice(0, 4));
    return { idea: idea.id, kind: "gloss", lead: u("glossLead"), q: target.w,
      options: opts.map(function (x) { return x.m; }), answer: opts.indexOf(target), why: target.w + " \u00b7 " + target.m };
  }
  function whichQuestion(idea, it, pool) {
    const others = shuffle(pool.filter(function (x) { return x.id !== idea.id; })).slice(0, 3);
    const opts = shuffle([idea].concat(others));
    return { idea: idea.id, step: it.step, item: it.item, kind: "which", lead: u("whichLead"), q: it.raw.q,
      options: opts.map(function (x) { return x.title; }), answer: opts.indexOf(idea), why: it.raw.why, showChoices: true };
  }
  function mixQuestion(idea, it, pool) {
    const r = Math.random();
    if (APP.which && r < 0.4 && pool.length >= 4) return whichQuestion(idea, it, pool);
    if (r > 0.65) { const g = glossQuestion(idea); if (g) return g; }
    return ownQuestion(idea, it);
  }

  function runQuiz(title, principle, questions, onDone) {
    let i = 0;
    const results = [];
    if (!questions.length) { summary(title, results, [u("nothing")]); return; }
    function show() {
      if (i >= questions.length) { onDone(results); return; }
      const q = questions[i];
      main.innerHTML =
        '<section><p class="eyebrow">' + esc(title) + '</p><p class="principle">' + esc(u("principle")) + ': <b>' + esc(principle) + '</b></p>' +
        '<p class="counter">' + esc(u("questionOf", { k: i + 1, n: questions.length })) + '</p></section>' +
        '<section class="fade" id="qroot">' + questionHtml(q) +
        '<div class="row"><button class="btn primary" id="qnext" hidden>' + esc(i + 1 < questions.length ? u("nextQ") : u("finish")) + '</button></div></section>';
      const root = document.getElementById("qroot");
      wireQuestion(root, q, function (ok, overruled) {
        if (overruled) { const last = results[results.length - 1]; if (last && last.q === q) { last.ok = true; return; } }
        results.push({ q: q, ok: ok }); document.getElementById("qnext").hidden = false;
      });
      document.getElementById("qnext").onclick = function () { i++; show(); window.scrollTo({ top: 0 }); };
    }
    show();
  }

  function startReview() {
    const due = dueIdeas();
    const pool = openIdeas();
    let qs = [];
    due.forEach(function (idea) {
      const items = shuffle(quizItems(idea));
      if (items[0]) qs.push(ownQuestion(idea, items[0]));
      if (items[1]) qs.push(mixQuestion(idea, items[1], pool));
    });
    qs = shuffle(qs);
    runQuiz(u("review"), u("pSpacing"), qs, function (results) {
      const t = today();
      const lines = [];
      due.forEach(function (idea) {
        const mine = results.filter(function (r) { return r.q.idea === idea.id; });
        const allOk = mine.every(function (r) { return r.ok; });
        const s = ideaState(idea.id);
        s.rStep = allOk ? Math.min(s.rStep + 1, GAPS.length - 1) : 0;
        s.due = addDays(t, GAPS[s.rStep]);
        mine.forEach(function (r) { if (!r.ok && r.q.step !== undefined) addMistake(idea.id, r.q.step, r.q.item); });
        lines.push((allOk ? "\u2713 " : "\u21ba ") + idea.title + " \u00b7 " + (GAPS[s.rStep] === 1 ? u("nextIn1") : u("nextIn", { n: GAPS[s.rStep] })));
      });
      state.log.unshift({ d: t, what: "Review " + results.filter(function (r) { return r.ok; }).length + "/" + results.length });
      save();
      summary(u("reviewDone"), results, lines);
    });
  }

  function readyIdeas() {
    return openIdeas().filter(function (x) {
      const s = state.ideas[x.id];
      return s && (s.done || s.reached >= 2);
    });
  }

  function startMixed() {
    const pool = openIdeas();
    let qs = [];
    readyIdeas().forEach(function (idea) {
      quizItems(idea).forEach(function (it) { qs.push(mixQuestion(idea, it, pool)); });
    });
    qs = shuffle(qs).slice(0, 6);
    runQuiz(u("mixed"), u("pInterleave"), qs, function (results) {
      results.forEach(function (r) { if (!r.ok && r.q.step !== undefined) addMistake(r.q.idea, r.q.step, r.q.item); });
      state.log.unshift({ d: today(), what: "Mixed " + results.filter(function (r) { return r.ok; }).length + "/" + results.length });
      save();
      summary(u("mixedDone"), results, []);
    });
  }

  function startDrill() {
    const qs = shuffle(state.mistakes.map(function (m) {
      const f = itemFor(m);
      return f ? shuffledQuestion(f.raw, { idea: m.idea, step: m.step, item: m.item, lead: f.idea.title }) : null;
    }).filter(Boolean));
    runQuiz(u("drill"), u("pCorrected"), qs, function (results) {
      results.forEach(function (r) {
        if (r.ok) state.mistakes = state.mistakes.filter(function (m) { return !(m.idea === r.q.idea && m.step === r.q.step && m.item === r.q.item); });
      });
      save();
      summary(u("drillDone"), results, [u("cleared")]);
    });
  }

  function summary(title, results, lines) {
    const right = results.filter(function (r) { return r.ok; }).length;
    main.innerHTML =
      '<section class="fade"><p class="eyebrow">' + esc(title) + '</p><div class="pickup"><p class="line">' + esc(u("rightOf", { r: right, n: results.length })) + '</p>' +
      (lines.length ? '<div>' + lines.map(function (l) { return '<p>' + esc(l) + '</p>'; }).join("") + '</div>' : "") +
      '</div><div class="row"><a class="btn primary" href="#today">' + esc(u("backToday")) + '</a></div></section>';
  }

  function viewPractice() {
    const due = dueIdeas();
    main.innerHTML =
      '<section class="fade"><p class="eyebrow">' + esc(u("practice")) + '</p><h1 class="h1">' + esc(u("practice")) + '</h1></section>' +
      '<section><h2 class="h2">' + esc(u("review")) + '</h2>' +
      (due.length
        ? '<p>' + esc(u("due") + due.map(function (x) { return x.title; }).join(", ")) + '.</p><div class="row"><button class="btn primary" id="rev">' + esc(u("startReview")) + '</button></div>'
        : '<p class="muted">' + esc(u("nothingDue")) + '</p>') +
      '<p class="principle">' + esc(u("principle")) + ': <b>' + esc(u("pSpacing")) + '</b></p></section>' +
      '<section><h2 class="h2">' + esc(u("mixed")) + '</h2><p>' + esc(u("mixedDesc")) + '</p>' +
      (readyIdeas().length >= 2 ? '<div class="row"><button class="btn" id="mix">' + esc(u("startMixed")) + '</button></div>'
        : '<p class="muted">' + esc(u("unlockMixed")) + '</p>') +
      '<p class="principle">' + esc(u("principle")) + ': <b>' + esc(u("pInterleave")) + '</b></p></section>';
    const rev = document.getElementById("rev");
    if (rev) rev.onclick = startReview;
    const mix = document.getElementById("mix");
    if (mix) mix.onclick = startMixed;
  }

  function viewMistakes() {
    const byKind = {};
    state.patterns.forEach(function (p) { (byKind[p.kind] = byKind[p.kind] || []).push(p); });
    const kinds = Object.keys(byKind).sort(function (a, b) { return byKind[b].length - byKind[a].length; });
    let html =
      '<section class="fade"><p class="eyebrow">' + esc(u("mistakes")) + '</p><h1 class="h1">' + esc(u("mistakes")) + '</h1>' +
      '<p class="lead">' + esc(u("mistakesLead")) + '</p></section>';
    if (APP.mistakeKinds) {
      html += '<section><h2 class="h2">' + esc(u("patterns")) + '</h2>' + (kinds.length
        ? kinds.map(function (k) {
            return '<div class="mist"><b>' + esc(k) + ' \u00b7 ' + byKind[k].length + '</b><ul>' + byKind[k].slice(0, 4).map(function (p) {
              return '<li>' + esc(p.from) + ' \u2192 ' + esc(p.to) + '</li>';
            }).join("") + '</ul></div>';
          }).join("") +
          '<div class="row"><button class="btn cap cap-sample" id="fixit">' + esc(u("fixit")) + '</button></div><div id="fixout" class="stage" style="gap:14px"></div>'
        : '<p class="muted">' + esc(u("patternsEmpty")) + '</p>') + '</section>';
    }
    html += '<section><h2 class="h2">' + esc(u("missed")) + '</h2>' + (state.mistakes.length
      ? '<div class="row"><button class="btn primary" id="drill">' + esc(u("drillAll", { n: state.mistakes.length })) + '</button></div>' +
        state.mistakes.map(function (m) { const f = itemFor(m); return f ? '<div class="mist"><b>' + esc(f.idea.title) + '</b><span class="muted">' + esc(P(f.raw.q)) + '</span></div>' : ""; }).join("")
      : '<p class="muted">' + esc(u("noMissed")) + '</p>') + '<p class="principle">' + esc(u("principle")) + ': <b>' + esc(u("pCorrected")) + '</b></p></section>';
    main.innerHTML = html;
    const d = document.getElementById("drill");
    if (d) d.onclick = startDrill;
    const fx = document.getElementById("fixit");
    if (fx) fx.onclick = function () { fixIt(kinds[0], byKind[kinds[0]], fx); };
  }

  async function fixIt(kind, examples, btn) {
    const out = document.getElementById("fixout");
    btn.disabled = true;
    out.textContent = u("making");
    try {
      const data = await cap.sample.json(APP.fixItPrompt(kind, examples.slice(0, 5)), { modelTier: "quick" });
      const items = (Array.isArray(data) ? data : data && data.items || []).filter(function (x) { return x && x.wrong && x.right; }).slice(0, 5);
      out.innerHTML = "";
      items.forEach(function (x, i) {
        const wrap = document.createElement("div");
        wrap.className = "fix";
        const p = document.createElement("p"); p.className = "pair"; p.textContent = (i + 1) + ". " + x.wrong;
        const b = document.createElement("button"); b.className = "btn ghost small"; b.textContent = u("showFix");
        const a = document.createElement("p"); a.className = "small"; a.hidden = true;
        a.textContent = "\u2192 " + x.right + (x.why ? " \u00b7 " + x.why : "");
        b.onclick = function () { a.hidden = false; b.hidden = true; };
        wrap.append(p, b, a);
        out.appendChild(wrap);
      });
      if (!items.length) out.textContent = u("nothingBack");
    } catch (e) {
      out.textContent = claudeError(e);
    } finally {
      btn.disabled = false;
    }
  }

  // ---------- subject tools ----------
  // An app can add its own step types: APP.steps = { code: function (ctx) { \u2026 } }.
  // ctx gives the step, its saved state, the stage element, and the core's helpers.
  const TOOLS = {
    H: H, P: P, esc: esc, u: u, save: save, cap: cap,
    nextButton: nextButton, wireNext: wireNext, claudeError: claudeError, askText: askText, addPattern: addPattern
  };
  if (APP.steps) {
    Object.keys(APP.steps).forEach(function (type) {
      RENDER[type] = function (idea, s, step, st, stage) {
        APP.steps[type]({ idea: idea, s: s, step: step, st: st, stage: stage, tools: TOOLS });
      };
    });
  }

  // ---------- shell + router ----------
  function shell() {
    document.body.insertAdjacentHTML("afterbegin",
      '<header class="top"><div class="top-in"><a class="brand" href="#today"><span class="mark" aria-hidden="true"></span><b>' + esc(APP.name) + '</b></a>' +
      '<nav id="nav"><a href="#today" data-v="today">' + esc(u("today")) + '</a><a href="#course" data-v="course">' + esc(u("course")) + '</a>' +
      '<a href="#practice" data-v="practice">' + esc(u("practice")) + ' <span id="dueBadge" class="badge" hidden></span></a>' +
      '<a href="#mistakes" data-v="mistakes">' + esc(u("mistakes")) + '</a></nav>' +
      (APP.englishHelp ? '<button class="btn ghost small helpbtn" id="helpBtn" aria-pressed="false" title="' + esc(u("helpTitle")) + '">' + esc(u("help")) + '</button>' : "") +
      '</div></header>');
    const hb = document.getElementById("helpBtn");
    if (hb) {
      let on = false;
      try { on = localStorage.getItem(HELP_KEY) === "1"; } catch (e) {}
      setHelp(on);
      hb.onclick = function () { setHelp(!document.body.classList.contains("show-en")); };
    }
  }
  function route() {
    const h = (location.hash || "#today").slice(1);
    const isIdea = h.indexOf("idea-") === 0;
    document.querySelectorAll("#nav a").forEach(function (a) { a.classList.toggle("on", a.dataset.v === (isIdea ? "course" : h)); });
    if (isIdea) viewIdea(h.slice(5));
    else if (h === "course") viewCourse("");
    else if (h === "practice") viewPractice();
    else if (h === "mistakes") viewMistakes();
    else viewToday();
    updateBadge();
  }

  shell();
  window.addEventListener("hashchange", function () { route(); window.scrollTo({ top: 0 }); });
  route();
  connect();
})();

// Learning hub: one front page for every subject and tool.
// Data comes from data.js (built from the Learn Markdown by tools/build_hub.py).
// Modules (Molecule Lab, Physics Lens, labs) load only when opened.
// Questions are write-first: options appear only after an attempt, and a pick counts half.
// Phase 5: records sync to the Claude store when the hub runs as a Claude artifact,
// S2: no scheduled reviews. Answers are still saved with their 1-3-7-14-30 schedule data, unused for now; questions rotate their wording.
(function () {
  "use strict";
  // T3: inside the app the hub replaces its address instead of adding history, so the phone's back button
  // (and Out) leave the building in one step. On its own, it adds history as before.
  var IN_APP = (function () { try { return window.parent !== window && window.parent.LT_APP === true; } catch (e) { return false; } })();
  window.hubGo = function (h) { if (IN_APP) location.replace(h); else location.hash = h; };
  if (IN_APP) document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest("a[href^='#']"); if (!a || e.defaultPrevented) return;
    e.preventDefault(); location.replace(a.getAttribute("href"));
  }, true);
  var H = window.HUB, main = document.getElementById("main"), crumb = document.getElementById("crumb");
  var GAPS = [1, 3, 7, 14, 30], KEY = "hub-progress", LOG_MAX = 300;

  // ---------- records: this browser always, the Claude store when available ----------
  var rec = load(), docRef = null, saveTimer = null, syncNote = "Saved in this browser";
  function load() {
    var r = {};
    try { r = JSON.parse(localStorage.getItem(KEY) || "{}"); } catch (e) {}
    if (!r.q) { var q = {}; Object.keys(r).forEach(function (k) { if (k.indexOf("/") > 0) q[k] = r[k]; }); r = { v: 2, updated: 0, q: q, toolLog: r.toolLog || [] }; }
    return r;
  }
  function save() {
    rec.updated = Date.now();
    if (rec.toolLog.length > LOG_MAX) rec.toolLog = rec.toolLog.slice(-LOG_MAX);
    try { localStorage.setItem(KEY, JSON.stringify(rec)); } catch (e) {}
    if (docRef) {
      clearTimeout(saveTimer);
      saveTimer = setTimeout(function () {
        docRef.set({ json: JSON.stringify(rec), updated: rec.updated }).then(function () { note("Synced to your Claude account"); })
          .catch(function () { note("Couldn't reach your account; saved in this browser"); });
      }, 800);
    }
  }
  function note(t) { syncNote = t; var el = document.getElementById("sync"); if (el) el.textContent = t; }
  function connect() {
    var C = window.claude; if (!C || !C.use) return;
    Promise.all([C.use("db"), C.use("user")]).then(function (x) {
      var db = x[0], user = x[1]; if (!db || !user) return null;
      return user.id().then(function (id) {
        docRef = db.doc("data/users/" + id + "/progress");
        return docRef.get();
      });
    }).then(function (snap) {
      if (!snap) return;
      var d = snap.exists ? snap.data() : null, remote = d && typeof d.json === "string" ? JSON.parse(d.json) : null;
      if (remote && remote.updated > rec.updated) { rec = remote; try { localStorage.setItem(KEY, JSON.stringify(rec)); } catch (e) {} route(); }
      else if (!snap.metadata || !snap.metadata.fromCache) save();
      note("Synced to your Claude account");
    }).catch(function () { note("Couldn't reach your account; saved in this browser"); });
  }

  // ---------- schedule ----------
  function today() { return new Date().toISOString().slice(0, 10); }
  function addDays(d, n) { var t = new Date(d + "T12:00:00Z"); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0, 10); }
  function grade(id, score, by) {
    var r = rec.q[id] = rec.q[id] || {};
    r.score = score; r.by = by; r.day = today(); r.seen = (r.seen || 0) + 1;
    var step = r.step || 0;
    step = score >= 0.75 ? Math.min(step + 1, GAPS.length - 1) : score >= 0.5 ? step : 0;
    r.step = step; r.due = addDays(today(), GAPS[step]); r.missed = score < 0.5;
    save();
  }
  function allQuestions() {
    var out = [];
    H.subjects.forEach(function (s) { s.chapters.forEach(function (c) { c.cards.forEach(function (k, i) { if (k.question) out.push({ s: s, c: c, k: k, id: cardKey(s, c, k, i) }); }); }); });
    return out;
  }

  // S5: "Save my study notes" writes a Markdown file the /learn skill files into each library's Mistakes.md and Notebook.md.
  // It lists what is missed now and what was answered since the last export; every line carries the question id, so filing twice is harmless.
  function studyNotes() {
    var since = rec.exported || "", t = today(), out = ["# Study notes \u00b7 " + t, "",
      "*Made by the Study page for /learn. Each line ends with the question id; a line already filed is skipped.*", ""];
    if (since) out.push("*Answers since " + since + ".*", "");
    var oneLine = function (s) { return String(s).replace(/\s+/g, " ").replace(/[*`]/g, "").trim().slice(0, 150); };
    H.subjects.forEach(function (s) {
      var missed = [], right = 0, wrong = 0, bits = {};
      allQuestions().filter(function (x) { return x.s === s; }).forEach(function (x) {
        var r = rec.q[x.id]; if (!r) return;
        var where = x.c.practice ? "Practice \u00b7 " + x.c.topic : x.c.title;
        if (r.missed) missed.push("- **" + oneLine(x.k.title || "Question") + "** (" + oneLine(where) + ", " + (r.day || "") + ", tried " + (r.seen || 1) + "x): " + oneLine(x.k.question) + " `" + x.id + "`");
        if (r.day && r.day >= since) { if (r.missed) wrong++; else right++; }
      });
      var tools = (rec.toolLog || []).filter(function (l) { return l.verdict === "miss" && l.day >= since && (s.modules || []).indexOf(l.from) >= 0; });
      if (!missed.length && !right && !wrong && !tools.length) return;
      out.push("## " + s.name, "", "Answered " + (right + wrong) + " (" + right + " right, " + wrong + " missed).", "");
      if (missed.length) out.push("### Missed now", "", missed.join("\n"), "");
      if (tools.length) out.push("### Missed in a tool", "", tools.map(function (l) { return "- " + l.day + " \u00b7 " + oneLine(l.from) + " \u00b7 " + oneLine(l.ref) + (l.labels.length ? ": " + oneLine(l.labels.join(", ")) : ""); }).join("\n"), "");
    });
    return out.join("\n") + "\n";
  }
  function saveNotes() {
    var blob = new Blob([studyNotes()], { type: "text/markdown" }), a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = "study-notes-" + today() + ".md";
    document.body.appendChild(a); a.click(); a.remove();
    rec.exported = today(); save();
  }

  // ---------- text ----------
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function inline(s) {
    return esc(s)
      .replace(/\[\[([^|\]]+)\|([^\]]+)\]\]/g, '<span class="gloss" title="$2">$1</span>')
      .replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>")
      .replace(/\*([^*]+)\*/g, "<i>$1</i>")
      .replace(/`([^`]+)`/g, "<code>$1</code>")
      .replace(/\[([^\]]+)\]\((#[^)]+|https:[^)]+)\)/g, '<a href="$2">$1</a>');
  }
  // A "*Molecule:* SMILES | name" line becomes a button that opens Molecule Lab with it.
  // Viewer lines (Learn's syntax, rules section 3) become the Library page's own viewers (lab/embed.js):
  //   *Molecule:* SMILES | label · *Reaction:* / *Mechanism:* SMILES >> reagent | name
  //   *Scheme:* SMILES >> reagent >> SMILES | name · *Arrows:* frame => frame | name
  // Molecule, Reaction and Mechanism also get a button that opens Molecule Lab with them.
  //   *Lab:* see=membrane&step=3 | caption shows that 3D view of Biology Lab in the lesson, with a button for the big one.
  var LV = { Molecule: "mol", Reaction: "rx", Mechanism: "mech", Scheme: "scheme", Arrows: "arrows", Setup: "setup", Lab: "lab" };
  function viewers(text) {
    return text.replace(/^\*(Molecule|Reaction|Mechanism|Scheme|Arrows|Setup|Lab):\*\s+(.+)$/gm, function (_, kind, value) {
      var cut = value.indexOf(" | "), main = cut < 0 ? value : value.slice(0, cut), cap = cut < 0 ? "" : value.slice(cut + 3);
      var smi = main, rx = "";
      if (kind !== "Scheme" && kind !== "Arrows" && kind !== "Setup" && main.indexOf(">>") >= 0) { smi = main.slice(0, main.indexOf(">>")); rx = main.slice(main.indexOf(">>") + 2); }
      return "\u0000LV" + [kind, smi.trim(), rx.trim(), cap.trim()].map(encodeURIComponent).join("\u0003") + "\u0002";
    });
  }
  function md(text) {
    if (!text) return "";
    var fences = [];      // S6: ``` blocks (the Coding library) are set aside, drawn as <pre>, and put back after the paragraph pass
    text = text.replace(/```[^\n]*\n([\s\S]*?)```/g, function (_, code) { fences.push(code.replace(/\n$/, "")); return "\n\n\u0004" + (fences.length - 1) + "\u0005\n\n"; });
    return mdRaw(viewers(text)).replace(/<p>\u0004(\d+)\u0005<\/p>/g, function (_, i) { return "<pre><code>" + esc(fences[+i]) + "</code></pre>"; }).replace(/\u0000LV([^\u0002]*)\u0002/g, function (_, packed) {
      var p = packed.split("\u0003").map(decodeURIComponent), kind = p[0], smi = p[1], rx = p[2], cap = p[3];
      var attrs = "data-k='" + LV[kind] + "' data-smi='" + esc(smi) + "'" + (rx ? " data-rx='" + esc(rx) + "'" : "") + (cap ? " data-cap='" + esc(cap) + "'" : "");
      var html = "<div class='lv' " + attrs + "><p class='lv-wait'>" + esc(kind + ": " + (cap || smi + (rx ? " + " + rx : ""))) + "</p></div>";
      if (kind === "Molecule") html += "<a class='molbtn' href='#/tool/molecule-lab?smiles=" + encodeURIComponent(smi) + "'>&#9879; Open " + esc(cap || "it") + " in Molecule Lab</a>";
      if (kind === "Reaction" || kind === "Mechanism") html += "<a class='molbtn' href='#/tool/molecule-lab?smiles=" + encodeURIComponent(smi) + "&reagent=" + encodeURIComponent(rx) +
        (kind === "Mechanism" ? "&view=mech" : "") + "'>" + (kind === "Mechanism" ? "&#9654; Watch it in Molecule Lab" : "&#8594; Explore in Molecule Lab") + "</a>";
      if (kind === "Lab") html += "<a class='molbtn' href='#/tool/biology-lab?" + esc(smi) + "'>Open it bigger in Biology Lab</a>";
      return html;
    });
  }
  // Draw the viewers that are on screen (hidden answers are drawn once they're shown). The drawing code
  // and its chemistry libraries load only the first time a lesson needs them.
  var embed = null;
  function mountViewers(root) {
    var els = Array.prototype.filter.call((root || main).querySelectorAll(".lv:not(.lv-live)"), function (x) { return x.offsetParent !== null || x.getClientRects().length; });
    if (!els.length) return;
    (embed = embed || import("./lab/embed.js")).then(function (m) { els.forEach(function (x) { try { m.mount(x); } catch (e) { console.warn(e); } }); })
      .catch(function () { els.forEach(function (x) { var w = x.querySelector(".lv-wait"); if (w) w.textContent += " (the drawing couldn't load here)"; }); });
  }
  function mdRaw(text) {
    return text.split(/\n\s*\n/).map(function (block) {
      var lines = block.split("\n");
      if (lines.every(function (l) { return /^\s*[-*] /.test(l) || !l.trim(); }))
        return "<ul>" + lines.filter(function (l) { return l.trim(); }).map(function (l) { return "<li>" + inline(l.replace(/^\s*[-*] /, "")) + "</li>"; }).join("") + "</ul>";
      if (/^>/.test(block)) return "<blockquote>" + inline(block.replace(/^>\s?/gm, "")) + "</blockquote>";
      if (/^---+$/.test(block.trim())) return "";
      return "<p>" + lines.map(inline).join("<br>") + "</p>";
    }).join("");
  }
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }

  function subject(slug) { return H.subjects.filter(function (s) { return s.slug === slug; })[0]; }
  // S1: a card's saved id is "subject/chapter/original position". A card that moved (signposts removed) carries "n".
  function cardKey(s, c, k, i) { return s.slug + "/" + c.id + "/" + (k.n != null ? k.n : i); }
  function find(id) {
    var p = id.split("/"), s = subject(p[0]), c = s && s.chapters.filter(function (x) { return x.id === p[1]; })[0], hit = null;
    if (c) c.cards.forEach(function (k, i) { if (String(k.n != null ? k.n : i) === p[2]) hit = k; });
    return hit && { s: s, c: c, k: hit };
  }

  // ---------- getting around: the path at the top, Back, the map, recent pages ----------
  // Inside the app the phone's back button leaves the School, so Study keeps its own trail for the Back button.
  var trail = [], backing = false, backBtn = document.getElementById("hback"), mapBtn = document.getElementById("hmap"), mapBox = document.getElementById("hmapbox");
  // S1: worksheet-style chapters are the topics of one Practice bank per subject, not a list of tests.
  function isLesson(c) { return !c.practice && c.title !== "Sources"; }   // Sources: a book's reading list, not a chapter
  function bankOf(s) {
    var out = [];
    s.chapters.forEach(function (c) { if (c.practice) c.cards.forEach(function (k, i) { if (k.question) out.push({ s: s, c: c, k: k, id: cardKey(s, c, k, i), topic: c.topic }); }); });
    return out;
  }
  function topicSlug(t) { return String(t).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""); }
  function setCrumb(parts) {   // [[label, hash?], ...]; the last part is where you are
    var html = parts.length ? "<a href='#/'>Study</a>" : "<b>Study</b>";   // C1 step 7: the School's Study, one name
    parts.forEach(function (p, i) { html += " <span aria-hidden='true'>›</span> " + (p[1] && i < parts.length - 1 ? "<a href='" + p[1] + "'>" + esc(p[0]) + "</a>" : "<b aria-current='page'>" + esc(p[0]) + "</b>"); });
    crumb.innerHTML = html;
  }
  function remember(h, title) {   // recent pages, newest first, kept with your progress
    if (rec.recent && rec.recent[0] && rec.recent[0].h === h) return;
    rec.recent = [{ h: h, t: title }].concat((rec.recent || []).filter(function (x) { return x.h !== h; })).slice(0, 8); save();
  }
  backBtn.addEventListener("click", function () {
    if (trail.length < 2) return;
    trail.pop(); var prev = trail[trail.length - 1]; backing = true;
    if (prev === (location.hash || "#/")) { route(); } else hubGo(prev);
  });
  function closeMap() { mapBox.hidden = true; mapBtn.setAttribute("aria-expanded", "false"); }
  function openMap() {
    var here = (location.hash || "#/").split("?")[0], cur = here.replace(/^#\/?/, "").split("/")[0];
    var link = function (h, label, small) { return "<a href='" + h + "'" + (h === here ? " aria-current='page'" : "") + ">" + esc(label) + (small ? "<small>" + esc(small) + "</small>" : "") + "</a>"; };
    var html = "";
    var recent = (rec.recent || []).filter(function (x) { return x.h !== here; });
    if (recent.length) html += "<h3>Recent</h3><div class='mlist'>" + recent.map(function (x) { return link(x.h, x.t); }).join("") + "</div>";
    html += "<h3>Subjects</h3>";
    H.subjects.forEach(function (s) {
      var chaps = s.chapters.filter(isLesson), nb = bankOf(s).length;
      html += "<details" + (s.slug === cur ? " open" : "") + "><summary>" + esc(s.name) + "</summary><div class='mlist'>" + link("#/" + s.slug, "Subject page");
      if (nb) html += "<p class='mgroup'>Practice</p>" + link("#/" + s.slug + "/practice", "Practice questions", nb + " in one bank");
      html += "<p class='mgroup'>Chapters</p>" + chaps.map(function (c) { return link("#/" + s.slug + "/" + c.id, c.title); }).join("");
      if (s.modules.length) html += "<p class='mgroup'>Tools</p>" + s.modules.map(function (id) { return link("#/tool/" + id, H.modules[id].name); }).join("");
      html += "</div></details>";
    });
    mapBox.innerHTML = html; mapBox.hidden = false; mapBtn.setAttribute("aria-expanded", "true");
    var on = mapBox.querySelector("[aria-current]"); if (on) on.scrollIntoView({ block: "center" });
  }
  mapBtn.addEventListener("click", function () { mapBox.hidden ? openMap() : closeMap(); });
  mapBox.addEventListener("click", function (e) { if (e.target.closest("a")) setTimeout(closeMap, 0); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !mapBox.hidden) { closeMap(); mapBtn.focus(); } });

  // ---------- pages ----------
  function home() {
    setCrumb([]);
    var html = "";   // C1 step 9: no title or build line; the path at the top already says Study
    var last = rec.last && find(rec.last + "/0");
    if (last) html += "<div class='card'><h3>Continue</h3><p>" + esc(last.s.name) + " \u00b7 " + esc(last.c.title) + "</p><button class='main' onclick=\"hubGo('#/" + rec.last + "')\">Pick up here</button></div>";
    html += "<h2>Subjects</h2><div class='list'>";
    H.subjects.forEach(function (s) {
      var qs = 0, done = 0;
      s.chapters.forEach(function (c) { c.cards.forEach(function (k, i) { if (k.question) { qs++; if (rec.q[cardKey(s, c, k, i)]) done++; } }); });
      var nb = bankOf(s).length, nc = s.chapters.filter(isLesson).length;
      html += "<a href='#/" + s.slug + "'>" + esc(s.name) + "<small>" + nc + " chapter" + (nc === 1 ? "" : "s") + (nb ? " · " + nb + " practice questions" : "") + " · " + done + " of " + qs + " questions tried</small></a>";
    });
    // C1 step 9: each tool lives on its own subject's page (and in Map), not in a second list here
    html += "</div><p class='muted'><span id='sync'>" + esc(syncNote) + "</span></p>";
    if (!/claude\.ai|claudeusercontent/.test(location.hostname)) html += "<p><button data-notes='1'>Save my study notes</button> <span class='muted'>A file for /learn: what you missed and how many you answered" + (rec.exported ? " since " + esc(rec.exported) : "") + ".</span></p>";
    main.innerHTML = html;
  }

  function subjectPage(s) {
    setCrumb([[s.name]]);
    var html = "<h1>" + esc(s.name) + "</h1><div class='mods'>";
    s.modules.forEach(function (id) { html += "<button onclick=\"hubGo('#/tool/" + id + "')\">Open " + esc(H.modules[id].name) + "</button>"; });
    html += "</div>";
    var row = function (c) { var n = c.cards.filter(function (k) { return k.question; }).length;
      return "<a href='#/" + s.slug + "/" + c.id + "'>" + esc(c.title) + "<small>" + c.cards.length + " cards" + (n ? " · " + n + " questions" : "") + "</small></a>"; };
    var chaps = s.chapters.filter(isLesson), bank = bankOf(s);
    if (bank.length) {
      var missed = bank.filter(function (x) { var r = rec.q[x.id]; return r && r.missed; }).length;
      html += "<h2>Practice</h2><div class='list'><a href='#/" + s.slug + "/practice'>Practice questions<small>" + bank.length + " questions on every topic" + (missed ? " · " + missed + " you missed" : "") + "</small></a></div><h2>Chapters</h2>";
    }
    html += "<div class='list'>" + chaps.map(row).join("");
    main.innerHTML = html + "</div>";
  }

  // S1: the Practice bank. One list per subject; chips narrow it by topic or to what you missed. No dates, no timer.
  var bankView = { key: "", shown: 10 };
  function practicePage(s, which) {
    which = which || "all";
    var all = bankOf(s), topics = [], here = "#/" + s.slug + "/practice" + (which === "all" ? "" : "/" + which);
    setCrumb([[s.name, "#/" + s.slug], ["Practice"]]); remember(here, s.name + " \u203a Practice");
    all.forEach(function (x) { if (topics.indexOf(x.topic) < 0) topics.push(x.topic); });
    var missed = all.filter(function (x) { var r = rec.q[x.id]; return r && r.missed; });
    var list = which === "all" ? all : which === "missed" ? missed : all.filter(function (x) { return topicSlug(x.topic) === which; });
    var key = s.slug + "/practice/" + which;
    if (bankView.key !== key) bankView = { key: key, start: 0 };   // one page of 10 at a time: a page of 286 cards made blank patches while scrolling
    if (bankView.start >= list.length) bankView.start = Math.max(0, list.length - 10);
    var chip = function (slug, label, n) {
      return "<button data-bank='" + slug + "'" + (slug === which ? " class='main' aria-pressed='true'" : " aria-pressed='false'") + ">" + esc(label) + " (" + n + ")</button>";
    };
    var html = "<h1>Practice</h1><p class='muted'>" + all.length + " questions. Tap the answer. Where there are no choices, write it, then check. Nothing here is timed or scheduled.</p><div class='chips' role='group' aria-label='Topic'>" +
      chip("all", "All", all.length) + topics.map(function (t) { return chip(topicSlug(t), t, all.filter(function (x) { return x.topic === t; }).length); }).join("") +
      (missed.length ? chip("missed", "What I missed", missed.length) : "") + "</div>";
    if (which !== "all" && which !== "missed") {   // the topic's overview card(s) sit above its questions
      s.chapters.forEach(function (c) { if (c.practice && topicSlug(c.topic) === which) c.cards.forEach(function (k, i) { if (!k.question) html += cardHtml(s, c, k, i); }); });
    }
    if (!list.length) html += "<p>Nothing here yet.</p>";
    var from = bankView.start, to = Math.min(list.length, from + 10);
    if (list.length > 10) html += "<p class='muted pagehead'>Questions " + (from + 1) + "\u2013" + to + " of " + list.length + "</p>";
    list.slice(from, to).forEach(function (x) { html += questionCard(x.k, x.id, which === "all" ? x.topic : ""); });
    if (list.length > 10) html += "<div class='pager'><button data-page='-1'" + (from <= 0 ? " disabled" : "") + ">\u2190 Previous 10</button><button class='main' data-page='1'" + (to >= list.length ? " disabled" : "") + ">Next 10 \u2192</button></div>";
    main.innerHTML = html;
    mountViewers();
  }
  main.addEventListener("click", function (e) {
    var b = e.target.closest("button[data-bank], button[data-page]"); if (!b) return;
    if (b.dataset.page) { bankView.start = Math.max(0, bankView.start + 10 * parseInt(b.dataset.page, 10)); route(); window.scrollTo(0, 0); return; }
    var s = subject(location.hash.replace(/^#\/?/, "").split("/")[0]);
    if (s) hubGo("#/" + s.slug + "/practice" + (b.dataset.bank === "all" ? "" : "/" + b.dataset.bank));
  });

  // Rotating wording: the base question plus any "*Also ask:*" lines; each viewing shows the next one.
  function wording(k, id) {
    var all = [k.question].concat(k.variants || []), r = rec.q[id];
    return all[(r && r.seen || 0) % all.length];
  }
  // Slice 1 (2026-12-13): where a practice question comes from. First choice: the chapter a practice
  // chapter's own overview card links to ("Learn it first"). Otherwise a reading chapter whose title
  // starts with the topic, else the one sharing the most topic words. Mixed practice has no single source.
  var srcCache = {};
  function words(t) {
    return String(t || "").toLowerCase().replace(/^chapter \d+\s*\u00b7\s*/, "").split(/[^a-z0-9]+/)
      .filter(function (w) { return w.length > 2 && ["and", "the", "for", "with"].indexOf(w) < 0; })
      .map(function (w) { return w.replace(/s$/, ""); });
  }
  function readingOf(s, c) {
    var key = s.slug + "/" + c.id; if (key in srcCache) return srcCache[key];
    var byId = {}, hit = null;
    s.chapters.forEach(function (x) { byId[x.id] = x; });
    function explicit(ch) {   // the chapter this practice chapter's own overview card links to
      var found = null;
      ch.cards.forEach(function (k) {
        if (found || k.question || !k.body) return;
        var re = /\[[^\]]+\]\(#\/([^\/)]+)\/([^)]+)\)/g, m;
        while (!found && (m = re.exec(k.body))) { var t = byId[m[2]]; if (m[1] === s.slug && t && !t.practice && t !== ch) found = t; }
      });
      return found;
    }
    hit = explicit(c);
    // Another practice chapter on the same topic (a later Book adds more questions to the same topic) may carry the link.
    if (!hit && c.topic) s.chapters.forEach(function (x) { if (!hit && x !== c && x.practice && x.topic === c.topic) hit = explicit(x); });
    if (!hit && c.topic && !/mixed|review across/i.test(c.topic)) {
      var tw = words(c.topic), best = 0;
      s.chapters.forEach(function (x) {
        if (x.practice || x.title === "Sources") return;
        var plain = x.title.replace(/^Chapter \d+\s*\u00b7\s*/, "").toLowerCase();
        if (plain.indexOf(String(c.topic).toLowerCase()) === 0) { if (best < 2) { best = 2; hit = x; } return; }
        var xw = words(x.title), n = tw.filter(function (w) { return xw.indexOf(w) >= 0; }).length, score = tw.length ? n / tw.length : 0;
        if (score === 1 && best < 1) { best = 1; hit = x; }
      });
    }
    return (srcCache[key] = hit);
  }
  // Slice 3 (2026-12-13): one or two low-stakes bank questions at the end of a reading chapter.
  // They are the bank's own questions (same ids), picked from the practice chapters whose reading is this chapter.
  // Unseen ones first, then ones you missed; never more than two; answered the same way as in Practice.
  function inReadingQuestions(s, c) {
    var out = [];
    s.chapters.forEach(function (p) {
      if (!p.practice || readingOf(s, p) !== c) return;
      p.cards.forEach(function (k, i) { if (k.question) out.push({ k: k, id: cardKey(s, p, k, i) }); });
    });
    var rank = function (x) { var r = rec.q[x.id]; return !r ? 0 : r.missed ? 1 : 2; };
    return out.map(function (x, i) { return { x: x, i: i }; })
      .sort(function (a, b) { return (b.x.k.options.length >= 2) - (a.x.k.options.length >= 2) || rank(a.x) - rank(b.x) || a.i - b.i; }).slice(0, 2).map(function (y) { return y.x; });
  }
  function tryBlock(s, c) {
    var qs = inReadingQuestions(s, c);
    if (!qs.length) return "";
    return "<h2>Try one or two</h2><p class='muted'>Low stakes. Tap an answer; a miss is saved under What I missed.</p>" +
      qs.map(function (x) { return questionCard(x.k, x.id, "", true); }).join("");
  }
  function sourceLink(x, cls) {
    var r = x && readingOf(x.s, x.c);
    return r ? "<a class='" + (cls || "src") + "' href='#/" + x.s.slug + "/" + r.id + "'>" + esc(r.title.replace(/^Chapter \d+\s*\u00b7\s*/, "")) + "</a>" : "";
  }
  function questionCard(k, id, label, noFrom) {
    var html = "<div class='card' data-id='" + esc(id) + "'>" + (label ? "<p class='muted'>" + esc(label) + "</p>" : "") + "<h3>" + inline(k.title) + "</h3>" + md(wording(k, id));
    if (k.hint) html += "<button data-act='hint'>Show hint</button><div class='hint' hidden>" + md(k.hint) + "</div>";
    var optBtns = function () {
      return shuffle(k.options.map(function (o, i) { return { o: o, i: i }; })).map(function (x) { return "<button class='opt' data-act='pick' data-i='" + x.i + "'>" + inline(x.o.text) + "</button>"; }).join("");
    };
    if (k.options.length >= 2) {
      // 2026-12-13: a question with choices is multiple choice: tap the answer. Nothing to type.
      html = html.replace("<div class='card'", "<div class='card' data-mc='1'");
      html += "<div class='opts'>" + optBtns() + "</div>";
      html += "<div class='after' hidden><div class='reveal'><b>Answer</b>" + md(k.answer) + "<p class='muted next' hidden></p></div></div>";
    } else {   // no choices (mostly numeric): write it, check, then mark yourself
      html += "<textarea placeholder='Write your answer first, from memory.'></textarea>";
      html += "<button class='main' data-act='check'>Check</button>";
      html += "<div class='after' hidden>";
      html += "<div class='reveal'><b>Answer</b>" + md(k.answer) +
        "<button data-act='self' data-v='1'>I had it</button><button data-act='self' data-v='0.5'>Partly</button><button data-act='self' data-v='0'>Missed it</button>" +
        "<p class='muted next' hidden></p></div></div>";
    }
    var from = noFrom ? "" : sourceLink(find(id));
    if (!noFrom) html += "<p class='muted from'>" + (from ? "See what chapter this is from: " + from : "Mixed practice: it draws on several chapters.") + "</p>";
    html += "</div>";
    return html;
  }

  // Three ways to read a chapter: the whole page, one step at a time (the stepper), or Teach
  // (one step at a time, large type, for explaining it to someone). Arrow keys move between steps.
  var view = { mode: "steps", at: 0, key: "" };   // C1 step 9: a chapter opens on its first card
  function cardHtml(s, c, k, i) {
    var id = cardKey(s, c, k, i);
    return k.question ? questionCard(k, id) : "<div class='card'><h3>" + inline(k.title) + "</h3>" + md(k.body) + "</div>";
  }
  function stepKind(k) { var w = k.title.split(/[\s·]/)[0]; return /^(Meet|Check|Predict|Try|Write|Use|Connection)$/.test(w) ? w : "Read"; }
  function chapterPage(s, c) {
    setCrumb([[s.name, "#/" + s.slug], [c.title]]); remember("#/" + s.slug + "/" + c.id, s.name + " \u203a " + c.title);
    var key = s.slug + "/" + c.id;
    if (rec.last !== key) { rec.last = key; save(); }
    if (view.key !== key) view = { mode: view.mode === "teach" ? "steps" : view.mode, at: 0, key: key };
    document.body.classList.toggle("teach", view.mode === "teach");
    var n = c.cards.length, modes = [["page", "Whole page"], ["steps", "One step at a time"], ["teach", "Teach"]];
    var html = "<h1>" + esc(c.title) + "</h1><div class='modes' role='group' aria-label='How to read'>" +
      modes.map(function (m) { return "<button data-mode='" + m[0] + "'" + (view.mode === m[0] ? " class='main' aria-pressed='true'" : " aria-pressed='false'") + ">" + m[1] + "</button>"; }).join("") + "</div>";
    if (view.mode === "page") {
      html += md(c.intro);
      c.cards.forEach(function (k, i) { html += cardHtml(s, c, k, i); });
      if (!c.practice) html += tryBlock(s, c);
    } else {
      var at = Math.max(0, Math.min(view.at, n - 1)); view.at = at;
      html += "<div class='chips'>" + c.cards.map(function (k, i) {
        return "<button data-go='" + i + "'" + (i === at ? " class='main'" : "") + " title='" + esc(k.title) + "'>" + (i + 1) + " " + esc(stepKind(k)) + "</button>";
      }).join("") + "</div>";
      if (at === 0) html += md(c.intro);
      html += "<p class='muted'>Step " + (at + 1) + " of " + n + "</p>" + cardHtml(s, c, c.cards[at], at);
      if (!c.practice && at === n - 1) html += tryBlock(s, c);
      html += "<div class='stepnav'><button data-go='" + (at - 1) + "'" + (at ? "" : " disabled") + ">&larr; Back</button>" +
        "<button class='main' data-go='" + (at + 1) + "'" + (at < n - 1 ? "" : " disabled") + ">Next &rarr;</button></div>";
    }
    main.innerHTML = html;
    window.scrollTo(0, 0);
    mountViewers();
  }
  main.addEventListener("click", function (e) {
    var b = e.target.closest("button[data-mode], button[data-go]"); if (!b) return;
    if (b.dataset.mode) { view.mode = b.dataset.mode; view.at = 0; } else view.at = +b.dataset.go;
    route();
  });
  document.addEventListener("keydown", function (e) {
    if (view.mode === "page" || /TEXTAREA|INPUT/.test(e.target.tagName)) return;
    if (e.key === "ArrowRight") { view.at++; route(); }
    if (e.key === "ArrowLeft" && view.at > 0) { view.at--; route(); }
    if (e.key === "Escape" && view.mode === "teach") { view.mode = "steps"; route(); }
  });

  // Search: chapter titles and every card's words, across all subjects.
  // 2026-12-14: one spelling for search. Students type sp2, beta, CH3; the lessons write sp², β, CH₃.
  function norm(t) {
    return String(t).toLowerCase().replace(/[\u2070-\u2079\u00b2\u00b3\u00b9\u2080-\u2089]/g, function (ch) {
      return "0123456789".charAt("\u2070\u00b9\u00b2\u00b3\u2074\u2075\u2076\u2077\u2078\u2079".indexOf(ch) >= 0 ? "\u2070\u00b9\u00b2\u00b3\u2074\u2075\u2076\u2077\u2078\u2079".indexOf(ch) : ch.charCodeAt(0) - 0x2080);
    }).replace(/\u03b2/g, "beta ").replace(/\u03b1/g, "alpha ");
  }
  function teaches(c, k) { return !c.practice && !k.question; }   // a lesson card, not a question
  function lessonHits(q, max) {   // for the app's search: the best few cards, chapter titles first, lessons before questions
    var words = norm(q).split(/\s+/).filter(Boolean), hits = [];
    if (!words.length) return [];
    H.subjects.forEach(function (s) { s.chapters.forEach(function (c) {
      if (c.title === "Sources") return;
      c.cards.forEach(function (k, i) {
        var text = norm(c.title + " " + k.title + " " + (k.body || "") + " " + (k.question || "") + " " + (k.answer || ""));
        // 2026-12-14: a word of 5+ letters also matches inside a longer word ("cyclohexane" finds dimethylcyclohexane); short ones still match word starts only
        if (words.every(function (w) { return new RegExp((w.length >= 5 ? "" : "(^|[^a-z0-9])") + w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).test(text); })) hits.push({ t: String(k.title).replace(/[*`_]/g, "").replace(/\[\[([^|\]]+)\|[^\]]+\]\]/g, "$1"), sub: s.name + " \u00b7 " + c.title,
          route: "#/" + s.slug + "/" + c.id, step: i, score: (words.every(function (w) { return norm(c.title + " " + k.title).indexOf(w) >= 0; }) ? 0 : 2) + (teaches(c, k) ? 0 : 1) });
      });
    }); });
    hits.sort(function (a, b) { return a.score - b.score; });
    return hits.slice(0, max);
  }
  function searchPage(q) {
    setCrumb([["Search"]]);
    var words = norm(q).split(/\s+/).filter(Boolean), hits = [];
    H.subjects.forEach(function (s) { s.chapters.forEach(function (c) {
      c.cards.forEach(function (k, i) {
        var text = norm(c.title + " " + k.title + " " + (k.body || "") + " " + (k.question || "") + " " + (k.answer || ""));
        if (words.length && words.every(function (w) { return text.indexOf(w) >= 0; })) hits.push({ s: s, c: c, k: k, i: i, title: c.title.indexOf(q) >= 0,
          rank: (words.every(function (w) { return norm(c.title + " " + k.title).indexOf(w) >= 0; }) ? 0 : 2) + (teaches(c, k) ? 0 : 1), n: hits.length });
      });
    }); });
    hits.sort(function (a, b) { return a.rank - b.rank || a.n - b.n; });   // same rule as lessonHits; stable within a rank
    var html = "<h1>Search</h1><form id='sform'><input id='sq' type='search' value='" + esc(q) + "' placeholder='e.g. Zaitsev, resonance, Laplace' aria-label='Search'></form>";
    html += "<p class='muted'>" + hits.length + " match" + (hits.length === 1 ? "" : "es") + (hits.length > 60 ? " (first 60 shown)" : "") + "</p><div class='list'>";
    hits.slice(0, 60).forEach(function (h) {
      html += "<a href='#/" + h.s.slug + "/" + h.c.id + "' data-step='" + h.i + "'>" + inline(h.k.title) + "<small>" + esc(h.s.name) + " · " + esc(h.c.title) + "</small></a>";
    });
    main.innerHTML = html + "</div>";
    var input = document.getElementById("sq"); input.focus(); input.setSelectionRange(input.value.length, input.value.length);
    document.getElementById("sform").addEventListener("submit", function (e) { e.preventDefault(); hubGo("#/search?" + encodeURIComponent(input.value)); });
  }
  main.addEventListener("click", function (e) {
    var a = e.target.closest("a[data-step]"); if (!a) return;
    view = { mode: "steps", at: +a.dataset.step, key: a.getAttribute("href").slice(2) };
  });


  // Inside a Claude artifact, local paths don't exist: tools with a web address open in a new tab.
  var inArtifact = /claude\.ai|claudeusercontent/.test(location.hostname);
  function toolPage(id, query) {
    var m = H.modules[id];
    if (!m) return home();
    setCrumb([[m.name]]); remember("#/tool/" + id, m.name);
    var idea = query && /(?:^|&)idea=([^&]+)/.exec(query);
    var tail = idea ? "#idea-" + idea[1] : query ? "?" + query : "";
    var head = "";   // C1 step 10: no title or "loaded only when opened" line; the path at the top names the tool
    if (inArtifact) {
      main.innerHTML = head + (m.web ? "<p><a class='molbtn' target='_blank' rel='noopener' href='" + esc(m.web + tail) + "'>Open " + esc(m.name) + " in a new tab</a></p>" : "<p>This tool only runs on your Mac for now: open hub/index.html there.</p>");
      return;
    }
    main.innerHTML = head + "<p class='muted' id='modOut'></p><iframe src='" + encodeURI(m.url) + tail + "' title='" + esc(m.name) + "'></iframe>";
  }
  // The module contract's output: a module posts {from, ...} to the hub.
  window.addEventListener("message", function (e) {
    var d = e.data, out = document.getElementById("modOut");
    if (e.origin === location.origin && d && typeof d.search === "string") {   // C1: the app's one search asks for lessons
      e.source.postMessage({ lessonHits: lessonHits(d.search, 8), q: d.search }, location.origin); return;
    }
    if (e.origin === location.origin && d && typeof d.route === "string" && /^#\/[\w\-\/?=.%]*$/.test(d.route)) {   // T3: the Journal opens the reviews; C1: search opens a card
      if (typeof d.step === "number") view = { mode: "steps", at: d.step, key: d.route.slice(2) };
      hubGo(d.route); return;
    }
    if (!d || !d.from || !out) return;
    // C1 step 10: the drawn molecule's code (SMILES) is no longer echoed here; progress and saved misses still are
    if (d.verdict === "progress") out.textContent = d.done + " of " + d.total + " ideas done · " + d.mistakes + " saved mistake" + (d.mistakes === 1 ? "" : "s");
    if (d.verdict === "miss") {
      out.textContent = "Missed on " + (d.ref || "this problem") + (d.labels && d.labels.length ? ": " + d.labels.join(", ") : "") + " (saved for review)";
      rec.toolLog.push({ day: today(), from: String(d.from), ref: String(d.ref || ""), verdict: "miss", labels: (d.labels || []).map(String) }); save();
    }
  });

  main.addEventListener("click", function (e) {
    if (e.target.closest("button[data-notes]")) { saveNotes(); return home(); }
    var b = e.target.closest("button[data-act]"); if (!b) return;
    var card = b.closest(".card"), id = card.getAttribute("data-id"), x = find(id); if (!x) return;
    var k = x.k, act = b.getAttribute("data-act"), ta = card.querySelector("textarea"), text = ta ? ta.value.trim() : "";
    if (act === "hint") { card.querySelector(".hint").hidden = false; mountViewers(card); }
    if (act === "check") {
      if (!text) { card.querySelector("textarea").placeholder = "Write something first, even a guess. A wrong guess still helps."; return; }
      card.querySelector(".after").hidden = false; mountViewers(card);
      rec.q[id] = Object.assign(rec.q[id] || {}, { text: text }); save();
      if (k.numeric) numberCheck(card, id, x, k, text);
    }
    if (act === "opts") card.querySelector(".opts").hidden = false;
    if (act === "pick") {
      if (card.dataset.graded) return;
      var o = k.options[+b.getAttribute("data-i")];
      b.classList.add(o.right ? "right" : "wrong");
      if (o.why && !o.right) b.innerHTML += "<br><small>" + inline(o.why) + "</small>";
      card.dataset.graded = "1";
      if (card.dataset.mc) {   // multiple choice: right = full marks, wrong = missed; the answer and the right choice show at once
        grade(id, o.right ? 1 : 0, "pick");
        k.options.forEach(function (op, i) { if (op.right) { var rb = card.querySelector("button.opt[data-i='" + i + "']"); if (rb) rb.classList.add("right"); } });
        card.querySelector(".after").hidden = false; mountViewers(card);
      } else grade(id, o.right ? 0.5 : 0, "pick");
      after(card, id, x);
    }
    if (act === "self") {
      if (card.dataset.graded) return;
      card.dataset.graded = "1"; b.classList.add("right"); grade(id, +b.getAttribute("data-v"), "self"); after(card, id, x);
    }
  });
  // S3: a question with "**Numeric:** 33.3 m/s ± 2%" is checked by code, never by a guess. The first number
  // in the key is the value; the number after ± is the allowed percent (2 if none). Any number you wrote that
  // falls inside counts. Not a match leaves the self-mark buttons for you; it never marks you wrong by itself.
  function numberOf(str) { var m = /-?\d+(?:\.\d+)?(?:e[+-]?\d+)?/i.exec(String(str).replace(/[\u2212\u2013]/g, "-")); return m ? parseFloat(m[0]) : NaN; }
  function numberCheck(card, id, x, k, text) {
    var want = numberOf(k.numeric), tolM = /\u00b1\s*([\d.]+)\s*%/.exec(k.numeric), tol = tolM ? parseFloat(tolM[1]) : 2;
    var found = String(text).replace(/[\u2212\u2013]/g, "-").match(/-?\d+(?:\.\d+)?(?:e[+-]?\d+)?/gi) || [];
    var ok = isFinite(want) && found.some(function (f) { var v = parseFloat(f); return want === 0 ? Math.abs(v) < 1e-9 : Math.abs(v - want) <= Math.abs(want) * tol / 100; });
    var box = card.querySelector(".numcheck");
    if (!box) { box = document.createElement("p"); box.className = "numcheck"; card.querySelector(".after").insertBefore(box, card.querySelector(".after").firstChild); }
    if (ok) {
      box.innerHTML = "<b>Matches the key</b> (" + esc(k.numeric) + ").";
      if (!card.dataset.graded) { card.dataset.graded = "1"; grade(id, 1, "number"); after(card, id, x); }
    } else {
      box.innerHTML = "No number in your answer is within " + tol + "% of the key (" + esc(k.numeric) + "). Compare with the working below, then mark yourself.";
    }
  }
  function after(card, id, x) {
    var r = rec.q[id], p = card.querySelector(".next"), k = x.k;
    p.hidden = false;
    // S2: no due date shown. The result is still saved (with its schedule data) so scheduling could return later.
    if (!r.missed) { p.innerHTML = "Saved."; return; }
    // Slice 1: a miss shows the three things together: the right answer (already above), why, and where to reread.
    var right = (k.options || []).filter(function (o) { return o.right && o.why; })[0], from = sourceLink(x, "src");
    p.innerHTML = "<b>Missed.</b> Saved under What I missed." + (right ? "<br><b>Why:</b> " + inline(right.why) : "") +
      "<br><b>Reread:</b> " + (from || "<a href='#/" + x.s.slug + "/" + x.c.id + "'>" + esc(x.c.title) + "</a>");
  }

  function route() {
    var here = location.hash || "#/";
    if (backing) backing = false; else if (trail[trail.length - 1] !== here) { trail.push(here); if (trail.length > 60) trail.shift(); }
    backBtn.hidden = trail.length < 2; closeMap();
    document.body.classList.remove("teach");
    var hq = location.hash.replace(/^#\/?/, "").split("?");
    var p = hq[0].split("/");
    if (!p[0]) return home();
    if (p[0] === "review") return home();   // S2: no scheduled reviews; old links land on the home page
    if (p[0] === "search") return searchPage(decodeURIComponent(hq[1] || ""));
    if (p[0] === "tool") return toolPage(p[1], hq[1]);
    var s = subject(p[0]); if (!s) return home();
    if (p[1] === "practice") return practicePage(s, p[2]);
    var c = p[1] && s.chapters.filter(function (x) { return x.id === p[1]; })[0];
    return c ? chapterPage(s, c) : subjectPage(s);
  }
  window.addEventListener("hashchange", route);
  route();
  connect();
})();

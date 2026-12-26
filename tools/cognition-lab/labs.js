// Cognition Lab subject tool: the Lab step.
// You are the participant. Each lab runs a classic experiment on you, keeps your results,
// and draws them next to what the original studies found.
//
// A Lab step looks like: { type: "lab", label: "Lab", principle, lab: "memory" | "forgetting", intro }
//   memory     \u2192 digit span + chunking round, and the serial position curve (idea 2)
//   forgetting \u2192 a forgetting-curve simulator with review schedules (idea 3)
//   flicker    \u2192 change blindness, Rensink's flicker test (Attention idea 2)
//   stroop     \u2192 the Stroop task in English and Spanish (Attention idea 3)
//   switch     \u2192 task switching, AABB design (Attention idea 4)
//   tot        \u2192 tip-of-the-tongue states, English and Spanish (Language idea 1)
//   jumble     \u2192 reading speed with swapped letters (Language idea 2)
//   garden     \u2192 self-paced reading of garden-path sentences (Language idea 3)
//   cognate    \u2192 lexical decision with Spanish-English cognates (Language idea 4)
(function () {
  "use strict";
  const APP = window.APP;

  // ---------- small helpers ----------
  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function pick(list, n) {
    const a = list.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; }
    return a.slice(0, n);
  }
  function pct(x) { return Math.round(x * 100) + "%"; }
  // Allows one typo in longer words, so "elephnt" still counts.
  function close(a, b) {
    if (a === b) return true;
    if (Math.min(a.length, b.length) < 5 || Math.abs(a.length - b.length) > 1) return false;
    let i = 0, j = 0, edits = 0;
    while (i < a.length && j < b.length) {
      if (a[i] === b[j]) { i++; j++; continue; }
      if (++edits > 1) return false;
      if (a.length > b.length) i++; else if (b.length > a.length) j++; else { i++; j++; }
    }
    return edits + (a.length - i) + (b.length - j) <= 1;
  }

  // A line chart drawn as SVG. Colors come from the page's theme variables.
  // series: [{ name, color, points: [[x, y]], dash }]; y is 0..1.
  function lineChart(opts) {
    // Drawn at the real width of the page column, so text stays a readable size on a phone.
    const box = document.getElementById("labroot");
    const W = Math.max(300, Math.min(700, (box && box.clientWidth) || 640)), Hh = W < 480 ? 240 : 300, L = 44, R = 12, T = 14, B = 42;
    const x = function (v) { return L + (v - opts.x0) / (opts.x1 - opts.x0) * (W - L - R); };
    const y = function (v) { return T + (1 - v) * (Hh - T - B); };
    let g = "";
    [0, 0.25, 0.5, 0.75, 1].forEach(function (v) {
      g += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + y(v) + '" y2="' + y(v) + '" stroke="var(--line)" stroke-width="1"/>' +
        '<text x="' + (L - 8) + '" y="' + (y(v) + 4) + '" text-anchor="end" font-size="12" fill="var(--muted)">' + Math.round(v * 100) + '%</text>';
    });
    opts.xticks.filter(function (v, i) { return W >= 480 || opts.xticks.length < 8 || i % 2 === 0 || i === opts.xticks.length - 1; }).forEach(function (v) {
      g += '<text x="' + x(v) + '" y="' + (Hh - B + 18) + '" text-anchor="middle" font-size="12" fill="var(--muted)">' + v + '</text>';
    });
    g += '<text x="' + ((L + W - R) / 2) + '" y="' + (Hh - 4) + '" text-anchor="middle" font-size="12" fill="var(--muted)">' + opts.xlabel + '</text>';
    opts.series.forEach(function (s) {
      if (!s.points.length) return;
      const d = s.points.map(function (p, i) { return (i ? "L" : "M") + x(p[0]).toFixed(1) + " " + y(p[1]).toFixed(1); }).join(" ");
      g += '<path d="' + d + '" fill="none" stroke="' + s.color + '" stroke-width="2.5" stroke-linejoin="round"' + (s.dash ? ' stroke-dasharray="6 5"' : "") + '/>';
      if (s.dots) s.points.forEach(function (p) { g += '<circle cx="' + x(p[0]) + '" cy="' + y(p[1]) + '" r="4" fill="' + s.color + '"/>'; });
    });
    const legend = '<div class="legend">' + opts.series.map(function (s) {
      return '<span><i style="background:' + s.color + '"></i>' + s.name + '</span>';
    }).join("") + '</div>';
    return '<figure class="chart"><svg viewBox="0 0 ' + W + ' ' + Hh + '" role="img" aria-label="' + opts.label + '">' + g + '</svg>' + legend + '</figure>';
  }

  // ---------- Lab 1a: digit span, then a chunking round ----------
  const ACRONYMS = ["FBI", "CIA", "USA", "NBA", "DNA", "UFO", "CEO", "ATM", "PDF", "VIP", "DIY", "NFL", "BMW", "SOS", "TNT", "LOL"];

  function spanLab(root, s, T, done) {
    const lab = s.lab;
    function intro() {
      root.innerHTML =
        '<p>Digits appear one at a time, one per second. When they stop, type them in order. Each time you get it right, the list grows by one. Two misses at the same length ends the test.</p>' +
        (lab.span ? '<div class="hintbox">Your last span: <b>' + lab.span + ' digits</b>' + (lab.chunk != null ? ' \u00b7 chunk round: <b>' + lab.chunk + ' of 12</b> letters' : "") + '.</div>' : "") +
        '<div class="row"><button class="btn primary" id="go">Start the span test</button></div>';
      root.querySelector("#go").onclick = function () { run(3, 0, 0); };
    }
    async function show(items, gap) {
      root.innerHTML = '<div class="screen lab-screen" aria-live="off"><span class="tag">+ WATCH</span><p class="big" id="stim">+</p></div>';
      const stim = root.querySelector("#stim");
      await wait(900);
      for (const it of items) {
        stim.textContent = it; await wait(gap * 0.8);
        stim.textContent = ""; await wait(gap * 0.2);
      }
    }
    function ask(label, check) {
      return new Promise(function (resolve) {
        root.innerHTML = '<label class="stage" style="gap:10px"><span>' + label + '</span>' +
          '<input id="ans" class="lab-input" autocomplete="off" autocapitalize="characters" spellcheck="false"></label>' +
          '<div class="row"><button class="btn primary" id="ok">Check</button></div>';
        const inp = root.querySelector("#ans");
        inp.focus();
        function go() { resolve(check(inp.value)); }
        root.querySelector("#ok").onclick = go;
        inp.addEventListener("keydown", function (e) { if (e.key === "Enter") go(); });
      });
    }
    async function run(len, misses, best) {
      const digits = [];
      while (digits.length < len) { const d = Math.floor(Math.random() * 10); if (d !== digits[digits.length - 1]) digits.push(d); }
      await show(digits, 1000);
      const right = await ask("Type the " + len + " digits in order:", function (v) { return v.replace(/\D/g, "") === digits.join(""); });
      if (right) {
        best = len;
        if (len >= 12) return finish(best);
        return run(len + 1, 0, best);
      }
      if (misses + 1 >= 2) return finish(best);
      root.innerHTML = '<div class="feedback bad"><strong>Not quite.</strong><p>It was ' + digits.join(" ") + '. One more try at ' + len + '.</p></div><div class="row"><button class="btn primary" id="again">Next list</button></div>';
      root.querySelector("#again").onclick = function () { run(len, misses + 1, best); };
    }
    function finish(best) {
      lab.span = best; lab.spanRuns = (lab.spanRuns || 0) + 1; T.save();
      root.innerHTML =
        '<div class="pickup"><p class="line">Your digit span: ' + best + '</p>' +
        '<p class="muted">Most adults land between 5 and 8 on this test. That\'s more than Cowan\'s 4, because you can rehearse digits in your head and group them into pairs as they come.</p></div>' +
        '<p>Now a twist: <b>12 letters</b>, more than almost anyone\'s span. Same speed.</p>' +
        '<div class="row"><button class="btn primary" id="chunk">Try 12 letters</button></div>';
      root.querySelector("#chunk").onclick = chunkRound;
      done();
    }
    async function chunkRound() {
      const groups = pick(ACRONYMS, 4);
      const letters = groups.join("").split("");
      await show(letters, 900);
      const got = await ask("Type the 12 letters in order:", function (v) {
        const t = v.toUpperCase().replace(/[^A-Z]/g, "");
        let n = 0; letters.forEach(function (c, i) { if (t[i] === c) n++; });
        return n;
      });
      lab.chunk = got; T.save();
      const span = lab.span || 0;
      root.innerHTML =
        '<div class="pickup"><p class="line">' + got + ' of 12 in the right place</p>' +
        '<p>The letters were <b>' + groups.join(" \u00b7 ") + '</b>. ' +
        (got >= 10 ? 'You held 12 letters with a span of ' + span + ' digits, because 12 letters became 4 chunks.' :
          'Did you spot the groups while they were coming? Most people who notice them hold all 12, because 12 letters become 4 chunks.') + '</p>' +
        '<p class="muted">Your workbench didn\'t grow between the two tests. What changed is that you already knew those groups. That\'s Chase & Simon\'s chess result, run on you.</p></div>' +
        '<div class="row"><button class="btn" id="redo">Run the span test again</button></div>';
      root.querySelector("#redo").onclick = function () { run(3, 0, 0); };
    }
    intro();
  }

  // ---------- Lab 1b: the serial position curve ----------
  const WORDS = ("apple river candle tiger window hammer pillow garden rocket violin bottle jacket mirror orange pencil castle carpet button " +
    "dragon forest guitar island ladder monkey napkin ocean parrot rabbit saddle tunnel wallet anchor basket camera doctor engine feather " +
    "helmet kettle lemon magnet needle onion pepper puppet ribbon spider tomato turtle wagon zebra blanket cactus donkey ferry goose jelly").split(" ");

  function serialLab(root, s, T, done) {
    const lab = s.lab;
    lab.serial = lab.serial || { imm: { n: 0, hits: new Array(12).fill(0) }, del: { n: 0, hits: new Array(12).fill(0) } };
    const data = lab.serial;
    function chart() {
      const series = [];
      [["imm", "Recall right away", "var(--accent)"], ["del", "After 30 s of counting", "var(--stim)"]].forEach(function (c) {
        const d = data[c[0]];
        if (d.n) series.push({ name: c[1] + " (" + d.n + (d.n === 1 ? " list" : " lists") + ")", color: c[2], dots: true,
          points: d.hits.map(function (h, i) { return [i + 1, h / d.n]; }) });
      });
      if (!series.length) return "";
      return lineChart({ x0: 1, x1: 12, xticks: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], xlabel: "Position in the list", series: series,
        label: "Your recall by position in the list" }) +
        '<p class="muted small">One person\'s curve is bumpy. Look at the ends: the classic result is high at the start, high at the end when recall is immediate, and a flat end after counting.</p>';
    }
    function intro() {
      root.innerHTML =
        '<p>You\'ll see 12 words, one at a time. Then type every word you remember, in any order. Run a few lists of each kind and watch your curve build up.</p>' +
        chart() +
        '<div class="row"><button class="btn primary" id="imm">List: recall right away</button>' +
        '<button class="btn" id="del">List: 30 s of counting first</button></div>';
      root.querySelector("#imm").onclick = function () { run("imm"); };
      root.querySelector("#del").onclick = function () { run("del"); };
    }
    async function run(kind) {
      const list = pick(WORDS, 12);
      root.innerHTML = '<div class="screen lab-screen"><span class="tag">+ WATCH</span><p class="big" id="stim">+</p></div>';
      const stim = root.querySelector("#stim");
      await wait(900);
      for (const w of list) { stim.textContent = w; await wait(1100); stim.textContent = ""; await wait(250); }
      if (kind === "del") {
        const start = 300 + Math.floor(Math.random() * 600);
        root.innerHTML = '<div class="screen lab-screen"><span class="tag">+ COUNT</span><p>Count backward <b>by 3s</b>, out loud, from <b>' + start + '</b>.</p><p class="big" id="left">30</p></div>';
        const left = root.querySelector("#left");
        for (let k = 30; k > 0; k--) { left.textContent = k; await wait(1000); }
      }
      root.innerHTML = '<label class="stage" style="gap:10px"><span>Type every word you remember, any order, separated by spaces:</span>' +
        '<textarea id="ans" rows="4" autocomplete="off" autocapitalize="off" spellcheck="false"></textarea></label>' +
        '<div class="row"><button class="btn primary" id="ok">Score it</button></div>';
      const ta = root.querySelector("#ans");
      ta.focus();
      root.querySelector("#ok").onclick = function () {
        const typed = ta.value.toLowerCase().split(/[^a-z]+/).filter(Boolean);
        const got = list.map(function (w) { return typed.some(function (t) { return close(t, w); }); });
        const d = data[kind];
        d.n++; got.forEach(function (g, i) { if (g) d.hits[i]++; });
        lab.serialRuns = (lab.serialRuns || 0) + 1;
        T.save();
        root.innerHTML =
          '<div class="feedback good"><strong>' + got.filter(Boolean).length + ' of 12</strong>' +
          '<p class="words">' + list.map(function (w, i) { return '<span class="' + (got[i] ? "hit" : "miss") + '">' + (i + 1) + '. ' + w + '</span>'; }).join(" ") + '</p></div>';
        const back = document.createElement("div");
        root.appendChild(back);
        back.innerHTML = chart() + '<div class="row"><button class="btn primary" id="more">Run another list</button></div>';
        root.querySelector("#more").onclick = intro;
        done();
      };
    }
    intro();
  }

  // ---------- Lab 2: forgetting-curve simulator ----------
  // A toy model: retention R = e^(-days since last review / S).
  // A successful review (R >= 0.2) multiplies S by 1 + boost * (1 - R): the closer you were to forgetting,
  // the bigger the gain (desirable difficulty). A failed review (R < 0.2) is relearning: S only grows a little (savings).
  function simulate(days, S0, boost, horizon) {
    let S = S0, last = 0;
    const reviews = days.slice().sort(function (a, b) { return a - b; });
    const pts = [];
    let ri = 0;
    for (let t = 0; t <= horizon + 1e-9; t += 0.25) {
      while (ri < reviews.length && reviews[ri] <= t) {
        const R = Math.exp(-(reviews[ri] - last) / S);
        S = R >= 0.2 ? S * (1 + boost * (1 - R)) : S * 1.5;
        last = reviews[ri]; ri++;
      }
      pts.push([t, Math.exp(-(t - last) / S)]);
    }
    return pts;
  }
  // Retention on a given day, measured just before any review scheduled that day.
  function at(reviews, S0, boost, day) {
    const pts = simulate(reviews.filter(function (d) { return d < day; }), S0, boost, day);
    return pts[pts.length - 1][1];
  }

  function forgettingLab(root, s, T, done) {
    const lab = s.lab;
    lab.fc = lab.fc || { S0: 1.5, boost: 6, custom: "2, 9, 25" };
    const fc = lab.fc;
    root.innerHTML =
      '<div class="lab-controls">' +
      '<label><span>Starting strength: <b id="s0v"></b></span><input type="range" id="s0" min="0.5" max="5" step="0.5"><span class="muted small">shallow (idea 1) \u2190 \u2192 deep</span></label>' +
      '<label><span>How much a review helps: <b id="bv"></b></span><input type="range" id="b" min="1" max="10" step="1"><span class="muted small">reread \u2190 \u2192 test yourself (idea 4)</span></label>' +
      '<label><span>Your schedule: review on days\u2026</span><input id="custom" class="lab-input" inputmode="numeric" autocomplete="off"><span class="muted small">Days after learning (1\u201345), separated by commas. Up to 6.</span></label>' +
      '</div><div id="fcout"></div>';
    const s0 = root.querySelector("#s0"), b = root.querySelector("#b"), cu = root.querySelector("#custom");
    s0.value = fc.S0; b.value = fc.boost; cu.value = fc.custom;
    function days(txt) {
      return txt.split(/[^0-9.]+/).filter(Boolean).map(Number).filter(function (d) { return d > 0 && d <= 45; }).slice(0, 6);
    }
    function draw() {
      fc.S0 = Number(s0.value); fc.boost = Number(b.value); fc.custom = cu.value;
      root.querySelector("#s0v").textContent = fc.S0 + (fc.S0 === 1 ? " day" : " days");
      root.querySelector("#bv").textContent = fc.boost + " \u00d7";
      const mine = days(fc.custom);
      const sets = [
        { name: "No review", color: "var(--muted)", d: [], dash: true },
        { name: "Cram: 4 reviews on day 0", color: "var(--bad)", d: [0.05, 0.1, 0.15, 0.2] },
        { name: "Learn folder: 1 \u00b7 3 \u00b7 7 \u00b7 14 \u00b7 30", color: "var(--accent)", d: [1, 3, 7, 14, 30] },
        { name: "Yours: " + (mine.length ? mine.join(" \u00b7 ") : "none"), color: "var(--stim)", d: mine }
      ];
      sets.forEach(function (x) { x.points = simulate(x.d, fc.S0, fc.boost, 60); });
      const rows = sets.map(function (x) {
        return '<tr><th scope="row"><i style="background:' + x.color + '"></i>' + x.name + '</th><td>' + x.d.length + '</td><td>' + pct(at(x.d, fc.S0, fc.boost, 1)) + '</td><td>' + pct(at(x.d, fc.S0, fc.boost, 10)) + '</td><td>' + pct(at(x.d, fc.S0, fc.boost, 60)) + '</td></tr>';
      }).join("");
      const mine60 = at(sets[3].d, fc.S0, fc.boost, 60);
      const plan60 = at(sets[2].d, fc.S0, fc.boost, 60);
      const goal = mine.length === 3 && mine60 > plan60;
      if (goal) lab.fcGoal = true;
      root.querySelector("#fcout").innerHTML =
        lineChart({ x0: 0, x1: 60, xticks: [0, 7, 14, 30, 45, 60], xlabel: "Days after learning", series: sets.map(function (x) { return { name: x.name, color: x.color, points: x.points, dash: x.dash }; }),
          label: "Simulated memory over 60 days for four review schedules" }) +
        '<div class="table-wrap"><table class="lab-table"><thead><tr><th>Schedule</th><th>Reviews</th><th>Day 1</th><th>Day 10</th><th>Day 60</th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
        '<div class="hintbox"><b>Challenge:</b> with only <b>3</b> reviews, beat the 5-review Learn folder plan at day 60 (' + pct(plan60) + '). ' +
        (goal ? '\u2713 Done: ' + pct(mine60) + '. Fewer reviews, better placed.' : (mine.length === 3 ? 'Yours: ' + pct(mine60) + '. Look at where your curve crashes.' : 'Enter 3 days to try.')) + '</div>';
    }
    [s0, b, cu].forEach(function (el) {
      el.addEventListener("input", draw);
      el.addEventListener("change", function () { T.save(); done(); });
    });
    draw();
    const note = document.createElement("p");
    note.className = "muted small";
    note.innerHTML = "This is a toy model, so read the <b>shapes</b>, not the exact numbers. Real forgetting curves bend more like a power curve, and real reviews can fail. Flashcard apps like Anki schedule with richer models built on the same two ideas: each memory has a strength, and reviews near the edge of forgetting raise it most.";
    root.appendChild(note);
  }

  // ================================================================ UNIT 2 LABS (attention)
  function median(list) {
    if (!list.length) return null;
    const a = list.slice().sort(function (x, y) { return x - y; });
    const m = Math.floor(a.length / 2);
    return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2;
  }
  function ms(x) { return x == null ? "—" : Math.round(x) + " ms"; }
  // Two bars side by side, drawn in plain HTML so they scale with the page.
  function bars(rows) {
    const top = Math.max.apply(null, rows.map(function (r) { return r.v || 0; })) || 1;
    return '<div class="bars">' + rows.map(function (r) {
      return '<div class="bar-row"><span class="bar-label">' + r.name + '</span><span class="bar-track"><span class="bar" style="width:' + Math.round((r.v || 0) / top * 100) + '%;background:' + r.color + '"></span></span><span class="bar-val">' + ms(r.v) + '</span></div>';
    }).join("") + '</div>';
  }
  // Waits for one tap on any element matching sel inside root (or a matching key). Resolves with {value, t}.
  function respond(root, sel, keys) {
    return new Promise(function (resolve) {
      function finish(value) {
        root.querySelectorAll(sel).forEach(function (b) { b.onclick = null; });
        document.removeEventListener("keydown", onKey);
        resolve({ value: value, t: performance.now() });
      }
      function onKey(e) { if (keys && keys[e.key] !== undefined) { e.preventDefault(); finish(keys[e.key]); } }
      root.querySelectorAll(sel).forEach(function (b) { b.onclick = function () { finish(b.dataset.v); }; });
      document.addEventListener("keydown", onKey);
    });
  }

  // ---------- Lab 2a: change blindness, the flicker test ----------
  const SHAPES = ["circle", "square", "triangle"];
  const HUES = ["#c0392b", "#2f45a8", "#2f7d4f", "#c28a12", "#7a3fa0"];
  function shapeSvg(it, size) {
    const c = size / 2, r = size * 0.34;
    if (it.gone) return "";
    if (it.shape === "circle") return '<circle cx="' + c + '" cy="' + c + '" r="' + r + '" fill="' + it.color + '"/>';
    if (it.shape === "square") return '<rect x="' + (c - r) + '" y="' + (c - r) + '" width="' + (2 * r) + '" height="' + (2 * r) + '" rx="3" fill="' + it.color + '"/>';
    return '<polygon points="' + c + ',' + (c - r) + ' ' + (c + r) + ',' + (c + r * 0.8) + ' ' + (c - r) + ',' + (c + r * 0.8) + '" fill="' + it.color + '"/>';
  }
  function flickerLab(root, s, T, done) {
    const lab = s.lab;
    const COLS = 6, ROWS = 5, N = COLS * ROWS, ROUNDS = 3;
    function makeScene() {
      const a = [];
      for (let i = 0; i < N; i++) a.push({ shape: SHAPES[Math.floor(Math.random() * 3)], color: HUES[Math.floor(Math.random() * HUES.length)] });
      const k = Math.floor(Math.random() * N);
      const b = a.map(function (x) { return Object.assign({}, x); });
      const kind = Math.random() < 0.5 ? "color" : "gone";
      if (kind === "color") { let h; do { h = HUES[Math.floor(Math.random() * HUES.length)]; } while (h === a[k].color); b[k].color = h; }
      else b[k].gone = true;
      return { a: a, b: b, k: k, kind: kind };
    }
    function gridHtml(items) {
      return '<div class="flick-grid" style="grid-template-columns:repeat(' + COLS + ',1fr)">' + items.map(function (it, i) {
        return '<button class="flick-cell" data-i="' + i + '" aria-label="item ' + (i + 1) + '"><svg viewBox="0 0 40 40">' + shapeSvg(it, 40) + '</svg></button>';
      }).join("") + '</div>';
    }
    function intro() {
      root.innerHTML =
        '<p>You\'ll see a grid of shapes. It flickers between two versions with a blank in between. <b>One item changes</b>: it switches color or disappears. Tap it as soon as you spot it. Up to 60 seconds per round.</p>' +
        (lab.flicker ? '<div class="hintbox">Last time: ' + lab.flicker.map(function (x) { return x == null ? "not found" : (x / 1000).toFixed(1) + " s"; }).join(" · ") + '</div>' : "") +
        '<div class="row"><button class="btn primary" id="go">Start round 1</button></div>';
      root.querySelector("#go").onclick = function () { round(0, []); };
    }
    function round(n, times) {
      const sc = makeScene();
      root.innerHTML = '<p class="muted small">Round ' + (n + 1) + ' of ' + ROUNDS + ' · tap the item that changes</p><div id="fbox"></div><p class="muted small" id="fmsg">&nbsp;</p>';
      const box = root.querySelector("#fbox");
      let phase = 0, timer = null, stopped = false;
      const t0 = performance.now();
      // A (240 ms) -> blank (80 ms) -> B (240 ms) -> blank (80 ms) -> ...
      function tick() {
        if (stopped) return;
        if (performance.now() - t0 > 60000) return end(null);
        const view = phase % 4;
        if (view === 1 || view === 3) box.querySelector(".flick-grid").classList.add("blank");
        else {
          const items = view === 0 ? sc.a : sc.b;
          box.querySelectorAll(".flick-cell").forEach(function (cell, i) { cell.querySelector("svg").innerHTML = shapeSvg(items[i], 40); });
          box.querySelector(".flick-grid").classList.remove("blank");
        }
        timer = setTimeout(tick, view === 1 || view === 3 ? 80 : 240);
        phase++;
      }
      box.innerHTML = gridHtml(sc.a);
      box.querySelectorAll(".flick-cell").forEach(function (cell) {
        cell.onclick = function () {
          if (stopped) return;
          if (+cell.dataset.i === sc.k) return end(performance.now() - t0);
          root.querySelector("#fmsg").textContent = "Not that one. Keep looking.";
        };
      });
      tick();
      function end(t) {
        stopped = true; clearTimeout(timer);
        box.innerHTML = '<div class="flick-pair"><div><p class="small muted">Version A</p>' + gridHtml(sc.a) + '</div><div><p class="small muted">Version B</p>' + gridHtml(sc.b) + '</div></div>';
        box.querySelectorAll('.flick-cell[data-i="' + sc.k + '"]').forEach(function (c) { c.classList.add("hit"); });
        times.push(t);
        const last = n + 1 >= ROUNDS;
        root.querySelector("#fmsg").innerHTML = (t == null ? "Time's up. " : "Found in <b>" + (t / 1000).toFixed(1) + " s</b>. ") +
          "The " + (sc.kind === "color" ? "item changed color" : "item disappeared") + " (circled). Side by side, it's obvious.";
        const nx = document.createElement("div");
        nx.className = "row";
        nx.innerHTML = '<button class="btn primary">' + (last ? "See results" : "Next round") + '</button>';
        root.appendChild(nx);
        nx.querySelector("button").onclick = function () { if (last) results(times); else round(n + 1, times); };
      }
    }
    function results(times) {
      lab.flicker = times; T.save();
      const found = times.filter(function (x) { return x != null; });
      root.innerHTML =
        '<div class="pickup"><p class="line">Average: ' + (found.length ? (found.reduce(function (a, b) { return a + b; }, 0) / found.length / 1000).toFixed(1) + " s" : "none found") + ' per change</p>' +
        '<p>' + times.map(function (x, i) { return "Round " + (i + 1) + ": " + (x == null ? "not found" : (x / 1000).toFixed(1) + " s"); }).join(" · ") + '</p>' +
        '<p class="muted">Without the blank, the change would pop out in well under a second: it would make a little flicker of motion that grabs attention automatically. The blank makes <i>everything</i> flicker, so you have to check items one by one. In Rensink\'s studies, finding a change in a real photo often took many seconds, even for large changes. Your picture of the grid was never as complete as it felt.</p></div>' +
        '<div class="row"><button class="btn" id="again">Play again</button></div>';
      root.querySelector("#again").onclick = function () { round(0, []); };
      done();
    }
    intro();
  }

  // ---------- Lab 2b: the Stroop task, in English and in Spanish ----------
  const INKS = [
    { key: "red", hex: "#d0312d", en: "RED", es: "ROJO" },
    { key: "blue", hex: "#1f4fd1", en: "BLUE", es: "AZUL" },
    { key: "green", hex: "#1e8a3c", en: "GREEN", es: "VERDE" },
    { key: "yellow", hex: "#d9a400", en: "YELLOW", es: "AMARILLO" }
  ];
  function stroopLab(root, s, T, done) {
    const lab = s.lab;
    lab.stroop = lab.stroop || {};
    function intro() {
      const r = lab.stroop;
      root.innerHTML =
        '<p>A word appears in colored ink. Tap the button for the <b>ink color</b>, ignoring what the word says. Keys 1–4 also work. 24 trials: half where the word matches the ink, half where it doesn\'t.</p>' +
        (r.en || r.es ? '<div class="hintbox">' + ["en", "es"].filter(function (l) { return r[l]; }).map(function (l) { return (l === "en" ? "English" : "Español") + ": interference " + ms(r[l].cost); }).join(" · ") + '</div>' : "") +
        '<div class="row"><button class="btn primary" data-l="en">Start in English</button><button class="btn" data-l="es">Empezar en español</button></div>';
      root.querySelectorAll("[data-l]").forEach(function (b) { b.onclick = function () { run(b.dataset.l); }; });
    }
    async function run(lang) {
      const trials = [];
      for (let i = 0; i < 12; i++) { const c = INKS[i % 4]; trials.push({ word: c, ink: c }); }
      for (let i = 0; i < 12; i++) { const w = INKS[i % 4]; let k; do { k = INKS[Math.floor(Math.random() * 4)]; } while (k === w); trials.push({ word: w, ink: k }); }
      const order = pick(trials, trials.length);
      const rt = { same: [], diff: [] };
      let errors = 0;
      root.innerHTML =
        '<div class="screen lab-screen light" aria-live="off"><span class="tag">+ INK COLOR</span><p class="big" id="stim">+</p></div>' +
        '<div class="ink-buttons">' + INKS.map(function (c, i) { return '<button class="btn ink" data-v="' + c.key + '"><i style="background:' + c.hex + '"></i>' + (i + 1) + '</button>'; }).join("") + '</div>' +
        '<p class="muted small" id="prog"></p>';
      const stim = root.querySelector("#stim");
      const keys = { "1": "red", "2": "blue", "3": "green", "4": "yellow" };
      await wait(800);
      for (let i = 0; i < order.length; i++) {
        const tr = order[i];
        stim.textContent = ""; await wait(350 + Math.random() * 300);
        stim.textContent = tr.word[lang];
        stim.style.color = tr.ink.hex;
        const t0 = performance.now();
        const r = await respond(root, ".ink", keys);
        stim.style.color = "";
        const ok = r.value === tr.ink.key;
        if (!ok) errors++;
        else (tr.word === tr.ink ? rt.same : rt.diff).push(r.t - t0);
        root.querySelector("#prog").textContent = (i + 1) + " / " + order.length + (ok ? "" : " · that was " + tr.ink.key);
      }
      const same = median(rt.same), diff = median(rt.diff);
      lab.stroop[lang] = { same: same, diff: diff, cost: diff != null && same != null ? diff - same : null, errors: errors };
      T.save();
      const other = lab.stroop[lang === "en" ? "es" : "en"];
      root.innerHTML =
        '<div class="pickup"><p class="line">Interference: ' + ms(lab.stroop[lang].cost) + '</p>' +
        bars([{ name: "Word matches ink", v: same, color: "var(--accent)" }, { name: "Word conflicts", v: diff, color: "var(--stim)" }]) +
        '<p class="muted">Medians of your correct answers · ' + errors + ' wrong. Most people are 50–150 ms slower on conflict trials with buttons (Stroop\'s spoken version showed a bigger gap). That extra time is control overriding automatic reading.</p>' +
        (other ? '<p><b>English vs Spanish:</b> ' + ms(lab.stroop.en.cost) + ' vs ' + ms(lab.stroop.es.cost) + '. The language that interferes more is the one your reading runs on more automatically. With only 12 trials per type, a gap under about 40 ms could be noise.</p>' :
          '<p>Now try the other language and compare.</p>') + '</div>' +
        '<div class="row"><button class="btn primary" data-l="' + (lang === "en" ? "es" : "en") + '">' + (lang === "en" ? "Now in Spanish" : "Now in English") + '</button><button class="btn" data-l="' + lang + '">Again</button></div>';
      root.querySelectorAll("[data-l]").forEach(function (b) { b.onclick = function () { run(b.dataset.l); }; });
      done();
    }
    intro();
  }

  // ---------- Lab 2c: task switching (Rogers & Monsell's AABB design) ----------
  function switchLab(root, s, T, done) {
    const lab = s.lab;
    const TASKS = {
      parity: { cue: "ODD or EVEN?", left: "odd", right: "even", answer: function (d) { return d % 2 ? "L" : "R"; } },
      size: { cue: "LOW or HIGH? (vs 5)", left: "low", right: "high", answer: function (d) { return d < 5 ? "L" : "R"; } }
    };
    function intro() {
      root.innerHTML =
        '<p>A digit appears under a task. Answer with the <b>left</b> or <b>right</b> button (or the F and J keys):</p>' +
        '<ul class="tight"><li><b>ODD or EVEN?</b> → left = odd, right = even</li><li><b>LOW or HIGH?</b> → left = below 5, right = above 5</li></ul>' +
        '<p>The task changes every two trials: odd/even, odd/even, low/high, low/high… 32 trials.</p>' +
        (lab.switchCost != null ? '<div class="hintbox">Last switch cost: ' + ms(lab.switchCost) + '</div>' : "") +
        '<div class="row"><button class="btn primary" id="go">Start</button></div>';
      root.querySelector("#go").onclick = run;
    }
    async function run() {
      const digits = [1, 2, 3, 4, 6, 7, 8, 9];
      const rt = { rep: [], sw: [] };
      let errors = 0;
      root.innerHTML =
        '<div class="screen lab-screen" aria-live="off"><span class="tag" id="cue">+</span><p class="big" id="stim"></p></div>' +
        '<div class="ink-buttons two"><button class="btn lr" data-v="L">Left <span class="muted small">odd · low</span></button><button class="btn lr" data-v="R">Right <span class="muted small">even · high</span></button></div>' +
        '<p class="muted small" id="prog"></p>';
      const stim = root.querySelector("#stim"), cue = root.querySelector("#cue");
      await wait(800);
      let prevDigit = null;
      for (let i = 0; i < 34; i++) {
        // Two warm-up trials, then 32 scored ones. Pattern AABB: i % 4 < 2 means parity.
        const task = (i % 4 < 2) ? "parity" : "size";
        const isSwitch = i % 2 === 0;
        let d; do { d = digits[Math.floor(Math.random() * digits.length)]; } while (d === prevDigit);
        prevDigit = d;
        cue.textContent = TASKS[task].cue;
        stim.textContent = "";
        await wait(500);
        stim.textContent = d;
        const t0 = performance.now();
        const r = await respond(root, ".lr", { f: "L", F: "L", j: "R", J: "R" });
        const ok = r.value === TASKS[task].answer(d);
        if (i >= 2) {
          if (!ok) errors++;
          else (isSwitch ? rt.sw : rt.rep).push(r.t - t0);
        }
        root.querySelector("#prog").textContent = (i < 2 ? "warm-up" : (i - 1) + " / 32") + (ok ? "" : " · missed one");
      }
      const rep = median(rt.rep), sw = median(rt.sw);
      lab.switchCost = rep != null && sw != null ? sw - rep : null;
      T.save();
      root.innerHTML =
        '<div class="pickup"><p class="line">Your switch cost: ' + ms(lab.switchCost) + '</p>' +
        bars([{ name: "Task repeats", v: rep, color: "var(--accent)" }, { name: "Task switches", v: sw, color: "var(--stim)" }]) +
        '<p class="muted">Medians of correct answers · ' + errors + ' wrong. You knew exactly when each switch was coming, and the digits were the same in both kinds of trial. The extra time is reconfiguring: loading the other rule. In Rogers & Monsell\'s studies, switch costs were often 100–200 ms, and preparation time shrank them but never to zero.</p></div>' +
        '<div class="row"><button class="btn" id="again">Run it again</button></div>';
      root.querySelector("#again").onclick = run;
      done();
    }
    intro();
  }

  // ================================================================ UNIT 5 LABS (language)
  function plain(x) { return String(x).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z]/g, ""); }
  function wpm(x) { return x == null ? "—" : Math.round(x) + " wpm"; }

  // ---------- Lab 5a: tip of the tongue (Brown & McNeill style), English and Spanish ----------
  const TOT_SETS = {
    en: [
      { w: "sextant", syl: 2, d: "A navigation instrument that measures the angle between a star and the horizon" },
      { w: "sampan", syl: 2, d: "A small flat-bottomed boat used in China and Southeast Asia" },
      { w: "ambergris", syl: 3, d: "A waxy substance from sperm whales, once prized in perfume" },
      { w: "metronome", syl: 3, d: "A device that clicks a steady beat to help musicians keep time" },
      { w: "sarcophagus", syl: 4, d: "A stone coffin, often carved, used in ancient Egypt and Rome" },
      { w: "stalactite", syl: 3, d: "An icicle-shaped rock formation hanging from a cave ceiling" },
      { w: "castanets", syl: 3, d: "A pair of hollow wooden shells clicked together in the hand in Spanish dance" },
      { w: "tourniquet", syl: 3, d: "A band tightened around a limb to stop heavy bleeding" },
      { w: "narwhal", syl: 2, d: "An Arctic whale with one long spiral tusk" },
      { w: "lectern", syl: 2, d: "A tall stand with a slanted top that a speaker reads notes from" },
      { w: "kiln", syl: 1, d: "An oven for firing pottery and bricks" },
      { w: "periscope", syl: 3, d: "A tube with mirrors that lets someone in a submarine see above the water" }
    ],
    es: [
      { w: "destornillador", syl: 5, d: "Herramienta para apretar o aflojar tornillos" },
      { w: "sacapuntas", syl: 4, d: "Objeto pequeño para afilar lápices" },
      { w: "alfiler", syl: 3, d: "Aguja pequeña con cabeza que se usa para sujetar tela" },
      { w: "columpio", syl: 3, d: "Asiento colgado de cadenas o cuerdas en el que uno se mece en el parque" },
      { w: "regadera", syl: 4, d: "Recipiente con un tubo y agujeros para echar agua a las plantas" },
      { w: "tobillo", syl: 3, d: "La parte del cuerpo que une la pierna con el pie" },
      { w: "buzón", syl: 2, d: "Caja donde se depositan las cartas" },
      { w: "ombligo", syl: 3, d: "La pequeña cicatriz en medio de la panza" },
      { w: "murciélago", syl: 4, d: "Mamífero que vuela de noche y se cuelga de cabeza" },
      { w: "cacahuate", syl: 4, d: "Semilla que se come tostada, de la que se hace una crema para untar" }
    ]
  };
  function totLab(root, s, T, done) {
    const lab = s.lab;
    lab.tot = lab.tot || {};
    function intro() {
      const r = lab.tot;
      root.innerHTML =
        '<p>For each definition, choose one: you <b>know it</b> (type it), it\'s <b>on the tip of your tongue</b>, or you <b>don\'t know</b>. When it\'s on the tip, guess the first letter and the number of syllables first. Then you see the answer.</p>' +
        (r.en || r.es ? '<div class="hintbox">' + ["en", "es"].filter(function (l) { return r[l]; }).map(function (l) { return (l === "en" ? "English" : "Español") + ": " + r[l].tot + " tip-of-the-tongue"; }).join(" · ") + '</div>' : "") +
        '<div class="row"><button class="btn primary" data-l="en">English set (12)</button><button class="btn" data-l="es">En español (10)</button></div>';
      root.querySelectorAll("[data-l]").forEach(function (b) { b.onclick = function () { run(b.dataset.l, 0, { know: 0, tot: 0, none: 0, letter: 0, syl: 0, wrong: 0 }); }; });
    }
    function run(lang, i, tally) {
      const set = TOT_SETS[lang];
      if (i >= set.length) return results(lang, tally);
      const it = set[i];
      root.innerHTML =
        '<p class="muted small">' + (i + 1) + ' / ' + set.length + '</p>' +
        '<div class="screen light"><p style="font-family:var(--f-read);font-size:19px;line-height:1.5;margin:0">' + T.esc(it.d) + '</p></div>' +
        '<div class="row"><button class="btn" data-c="know">' + (lang === "es" ? "Lo sé" : "I know it") + '</button><button class="btn primary" data-c="tot">' + (lang === "es" ? "En la punta de la lengua" : "Tip of my tongue") + '</button><button class="btn" data-c="none">' + (lang === "es" ? "No sé" : "Don't know") + '</button></div>' +
        '<div id="totmore"></div>';
      const more = root.querySelector("#totmore");
      root.querySelectorAll("[data-c]").forEach(function (b) {
        b.onclick = function () {
          root.querySelectorAll("[data-c]").forEach(function (x) { x.disabled = true; x.classList.toggle("primary", x === b); });
          const c = b.dataset.c;
          if (c === "none") { tally.none++; return reveal(""); }
          if (c === "know") {
            more.innerHTML = '<label class="lab-controls"><span>Type it</span><input type="text" class="lab-input" id="totw" autocomplete="off" autocapitalize="off" spellcheck="false"></label><div class="row"><button class="btn primary" id="totok">Check</button></div>';
            const inp = root.querySelector("#totw"); inp.focus();
            const go = function () {
              const ok = close(plain(inp.value), plain(it.w));
              if (ok) tally.know++; else tally.wrong++;
              reveal(ok ? "Right." : "Not quite.");
            };
            root.querySelector("#totok").onclick = go;
            inp.onkeydown = function (e) { if (e.key === "Enter") { e.preventDefault(); go(); } };
            return;
          }
          tally.tot++;
          more.innerHTML =
            '<div class="lab-controls"><label><span>First letter (a guess is fine)</span><input type="text" class="lab-input" id="totl" maxlength="1" autocomplete="off" autocapitalize="off" spellcheck="false" style="max-width:5em"></label>' +
            '<div><span>Syllables</span><div class="row" id="totsyl">' + [1, 2, 3, 4, 5].map(function (n) { return '<button class="btn" data-n="' + n + '">' + (n === 5 ? "5+" : n) + '</button>'; }).join("") + '</div></div></div>';
          root.querySelector("#totl").focus();
          root.querySelectorAll("#totsyl [data-n]").forEach(function (sb) {
            sb.onclick = function () {
              const L = plain(root.querySelector("#totl").value).charAt(0);
              const n = +sb.dataset.n;
              const letterOk = !!L && L === plain(it.w).charAt(0);
              const sylOk = n === Math.min(it.syl, 5);
              if (letterOk) tally.letter++;
              if (sylOk) tally.syl++;
              reveal("First letter " + (letterOk ? "right" : "not quite") + " · syllables " + (sylOk ? "right" : "not quite") + ".");
            };
          });
        };
      });
      function reveal(msg) {
        more.querySelectorAll("button, input").forEach(function (x) { x.disabled = true; });
        const d = document.createElement("div");
        d.className = "stage";
        d.style.gap = "10px";
        d.innerHTML = '<p>' + (msg ? T.esc(msg) + ' ' : '') + 'The word: <b>' + T.esc(it.w) + '</b> (' + it.syl + ' syllable' + (it.syl > 1 ? 's' : '') + ')</p><div class="row"><button class="btn primary">' + (i + 1 >= set.length ? "See results" : "Next word") + '</button></div>';
        root.appendChild(d);
        const nb = d.querySelector("button"); nb.focus();
        nb.onclick = function () { run(lang, i + 1, tally); };
      }
    }
    function results(lang, t) {
      lab.tot[lang] = t; T.save();
      const n = TOT_SETS[lang].length;
      const other = lab.tot[lang === "en" ? "es" : "en"];
      root.innerHTML =
        '<div class="pickup"><p class="line">' + t.tot + ' tip-of-the-tongue state' + (t.tot === 1 ? '' : 's') + ' out of ' + n + '</p>' +
        '<p>Knew it: ' + t.know + ' · Thought I knew it, but no: ' + t.wrong + ' · Didn\'t know: ' + t.none + '</p>' +
        (t.tot ? '<p>In those TOT states you got the <b>first letter</b> right ' + t.letter + ' of ' + t.tot + ' times and the <b>syllables</b> ' + t.syl + ' of ' + t.tot + ' times. Pure guessing would get the first letter about 1 time in 20. Brown & McNeill\'s students got it more than half the time.</p>' :
          '<p>No TOT states this round. They\'re more common with words you know but rarely use.</p>') +
        (other ? '<p><b>English vs Spanish:</b> ' + lab.tot.en.tot + ' of ' + TOT_SETS.en.length + ' vs ' + lab.tot.es.tot + ' of ' + TOT_SETS.es.length + ' TOT states. More TOTs in one language usually means you use those words less often in it, the frequency-lag idea in The debate.</p>' :
          '<p>Try the other set and compare.</p>') + '</div>' +
        '<div class="row"><button class="btn primary" data-l="' + (lang === "en" ? "es" : "en") + '">' + (lang === "en" ? "Ahora en español" : "Now in English") + '</button><button class="btn" data-l="' + lang + '">Again</button></div>';
      root.querySelectorAll("[data-l]").forEach(function (b) { b.onclick = function () { run(b.dataset.l, 0, { know: 0, tot: 0, none: 0, letter: 0, syl: 0, wrong: 0 }); }; });
      done();
    }
    intro();
  }

  // ---------- Lab 5b: jumbled letters (Rayner et al., 2006) ----------
  const PASSAGES = [
    { text: "Octopuses taste with their arms. Each sucker carries thousands of chemical sensors, so an arm can explore a crack in the rock and decide what it found before the brain gets involved. About two thirds of an octopus's neurons sit in its arms, which means each arm runs partly on its own, like a team that reports back only when something matters.",
      q: "Most of an octopus's neurons are in its head.", a: false },
    { text: "The volcano near Colima is one of the most active in Mexico. In 1913 it erupted so violently that it blew away the top of its summit. Scientists still watch it closely, using sensors that listen for small earthquakes deep inside the mountain, because the rumbling often grows stronger in the weeks before an eruption begins.",
      q: "Sensors listen for small earthquakes that often grow stronger before an eruption.", a: true },
    { text: "Bridges sway more than most people realize. Engineers design them to bend a little in wind and traffic, because a structure that cannot move at all will crack. The danger comes when a push repeats at just the right rhythm, so each small push adds to the last. That is why soldiers are told to break step on some bridges.",
      q: "Engineers design bridges so that they cannot move at all.", a: false }
  ];
  function swapAt(w, i) { return w.slice(0, i) + w[i + 1] + w[i] + w.slice(i + 2); }
  function jumbleWord(w, kind) {
    if (w.length < 4) return w;
    if (kind === "start") return w[0] === w[1] ? w : swapAt(w, 0);
    const spots = [];
    for (let i = 1; i < w.length - 2; i++) if (w[i] !== w[i + 1]) spots.push(i);
    return spots.length ? swapAt(w, spots[Math.floor(spots.length / 2)]) : w;
  }
  function jumble(text, kind) {
    if (kind === "normal") return text;
    return text.replace(/[A-Za-z]+/g, function (w) {
      const cap = w[0] !== w[0].toLowerCase();
      let j = jumbleWord(w.toLowerCase(), kind);
      return cap ? j[0].toUpperCase() + j.slice(1) : j;
    });
  }
  const JUMBLE_NAMES = { normal: "Normal", middle: "Middle swaps", start: "Start swaps" };
  function jumbleLab(root, s, T, done) {
    const lab = s.lab;
    function intro() {
      root.innerHTML =
        '<p>You\'ll read three short passages, one of each kind, in a random order. Read at your <b>normal pace</b> for understanding, not as fast as possible. Tap <b>Done</b> when you finish, then answer true or false.</p>' +
        (lab.jumble ? '<div class="hintbox">Last time: ' + ["normal", "middle", "start"].map(function (k) { return JUMBLE_NAMES[k] + " " + wpm(lab.jumble[k]); }).join(" · ") + '</div>' : "") +
        '<div class="row"><button class="btn primary" id="go">Start</button></div>';
      root.querySelector("#go").onclick = function () {
        const kinds = pick(["normal", "middle", "start"], 3), ps = pick(PASSAGES, 3);
        step(0, kinds, ps, {}, 0);
      };
    }
    function step(i, kinds, ps, speed, right) {
      if (i >= 3) return results(speed, right);
      const p = ps[i], kind = kinds[i];
      const words = p.text.split(/\s+/).length;
      root.innerHTML =
        '<p class="muted small">Passage ' + (i + 1) + ' of 3</p>' +
        '<div class="screen light"><p style="font-family:var(--f-read);font-size:18px;line-height:1.7;margin:0;max-width:none">' + T.esc(jumble(p.text, kind)) + '</p></div>' +
        '<div class="row"><button class="btn primary" id="jdone">Done reading</button></div>';
      const t0 = performance.now();
      root.querySelector("#jdone").onclick = function () {
        const t = performance.now() - t0;
        speed[kind] = words / (t / 60000);
        root.innerHTML =
          '<p class="muted small">Passage ' + (i + 1) + ' of 3 · true or false?</p>' +
          '<p class="q">' + T.esc(p.q) + '</p>' +
          '<div class="row"><button class="btn" data-v="1">True</button><button class="btn" data-v="0">False</button></div>';
        root.querySelectorAll("[data-v]").forEach(function (b) {
          b.onclick = function () { step(i + 1, kinds, ps, speed, right + ((b.dataset.v === "1") === p.a ? 1 : 0)); };
        });
      };
    }
    function results(speed, right) {
      lab.jumble = speed; T.save();
      const base = speed.normal;
      function slower(k) { return base && speed[k] ? Math.round((1 - speed[k] / base) * 100) : null; }
      const top = Math.max(speed.normal || 0, speed.middle || 0, speed.start || 0) || 1;
      root.innerHTML =
        '<div class="pickup"><p class="line">Normal text: ' + wpm(speed.normal) + '</p>' +
        '<div class="bars">' + [["normal", "var(--accent)"], ["middle", "var(--stim)"], ["start", "var(--bad)"]].map(function (r) {
          return '<div class="bar-row"><span class="bar-label">' + JUMBLE_NAMES[r[0]] + '</span><span class="bar-track"><span class="bar" style="width:' + Math.round((speed[r[0]] || 0) / top * 100) + '%;background:' + r[1] + '"></span></span><span class="bar-val">' + wpm(speed[r[0]]) + '</span></div>';
        }).join("") + '</div>' +
        '<p>Compared with normal text, you were ' + ["middle", "start"].map(function (k) { const x = slower(k); return x == null ? "" : '<b>' + Math.abs(x) + '% ' + (x >= 0 ? "slower" : "faster") + '</b> with ' + JUMBLE_NAMES[k].toLowerCase(); }).join(" and ") + '. True/false: ' + right + ' of 3 right.</p>' +
        '<p class="muted">Rayner\'s readers were about 11% slower with middle swaps and 36% slower with start swaps. Adults typically read non-fiction silently at about 240 words per minute (Brysbaert, 2019). One passage per kind is a small sample, and passages differ, so treat your numbers as a rough sketch.</p></div>' +
        '<div class="row"><button class="btn" id="again">Run it again</button></div>';
      root.querySelector("#again").onclick = intro;
      done();
    }
    intro();
  }

  // ---------- Lab 5c: garden paths, self-paced reading ----------
  // Each item: garden-path version and control. The critical word is marked with *.
  const GARDEN = [
    ["The horse raced past the barn *fell.", "The horse that was raced past the barn *fell."],
    ["While the man hunted the deer *ran into the woods.", "While the man hunted, the deer *ran into the woods."],
    ["The cotton clothing is made of *grows in Mississippi.", "The cotton that clothing is made of *grows in Mississippi."],
    ["When Fred eats food *gets thrown on the floor.", "When Fred eats, food *gets thrown on the floor."],
    ["The florist sent the flowers *was very pleased.", "The florist who was sent the flowers *was very pleased."],
    ["Mary gave the child the dog bit *a bandage.", "Mary gave the child that the dog bit *a bandage."],
    ["The government plans to raise taxes *were defeated.", "The government's plans to raise taxes *were defeated."],
    ["Since Jay always jogs a mile *seems like a short distance.", "Since Jay always jogs, a mile *seems like a short distance."]
  ];
  function gardenLab(root, s, T, done) {
    const lab = s.lab;
    function intro() {
      root.innerHTML =
        '<p>Each sentence starts as dashes. Tap <b>Next word</b> (or press Space) to show one word at a time; the last word disappears as the next appears. Read at a natural pace. After each sentence, say whether it made sense.</p>' +
        (lab.garden ? '<div class="hintbox">Last time: slowdown at the key word ' + ms(lab.garden.gp) + ' (garden paths) vs ' + ms(lab.garden.ctl) + ' (controls)</div>' : "") +
        '<div class="row"><button class="btn primary" id="go">Start</button></div>';
      root.querySelector("#go").onclick = function () {
        // Each item appears once, randomly as a garden path or a control, with exactly four of each.
        const types = pick([0, 0, 0, 0, 1, 1, 1, 1], 8);
        const order = pick(GARDEN.map(function (g, i) { return { text: g[types[i]], gp: types[i] === 0 }; }), 8);
        sentence(0, order, []);
      };
    }
    function sentence(n, order, log) {
      if (n >= order.length) return results(log);
      const raw = order[n].text.split(" ");
      const crit = raw.findIndex(function (w) { return w[0] === "*"; });
      const words = raw.map(function (w) { return w.replace("*", ""); });
      root.innerHTML =
        '<p class="muted small">Sentence ' + (n + 1) + ' of ' + order.length + '</p>' +
        '<div class="screen light"><p class="spr" aria-live="polite">' + words.map(function (w, i) { return '<span class="spr-w" data-i="' + i + '">' + T.esc(w) + '</span>'; }).join(" ") + '</p></div>' +
        '<div class="row"><button class="btn primary" id="nextw">Next word</button></div>';
      const spans = root.querySelectorAll(".spr-w");
      const times = [];
      let k = -1, last = performance.now();
      const btn = root.querySelector("#nextw");
      function advance() {
        const now = performance.now();
        if (k >= 0) { times.push(now - last); spans[k].classList.remove("on"); }
        last = now;
        k++;
        if (k < words.length) { spans[k].classList.add("on"); return; }
        document.removeEventListener("keydown", onKey);
        ask();
      }
      function onKey(e) { if (e.target === btn) return; if (e.key === " " || e.key === "Spacebar") { e.preventDefault(); advance(); } }
      btn.onclick = advance;
      document.addEventListener("keydown", onKey);
      function ask() {
        const before = times.slice(1, crit);
        const base = median(before.length ? before : times.slice(0, crit));
        const slow = times[crit] - base;
        root.innerHTML =
          '<p class="muted small">Sentence ' + (n + 1) + ' of ' + order.length + '</p>' +
          '<p class="q">Did that sentence make sense?</p>' +
          '<div class="row"><button class="btn" data-v="1">Yes</button><button class="btn" data-v="0">No</button></div>';
        root.querySelectorAll("[data-v]").forEach(function (b) {
          b.onclick = function () {
            log.push({ gp: order[n].gp, slow: slow, sense: b.dataset.v === "1", text: words.join(" "), crit: words[crit] });
            sentence(n + 1, order, log);
          };
        });
      }
    }
    function results(log) {
      const gp = log.filter(function (x) { return x.gp; }), ctl = log.filter(function (x) { return !x.gp; });
      const r = {
        gp: median(gp.map(function (x) { return x.slow; })), ctl: median(ctl.map(function (x) { return x.slow; })),
        gpSense: gp.filter(function (x) { return x.sense; }).length, ctlSense: ctl.filter(function (x) { return x.sense; }).length
      };
      lab.garden = r; T.save();
      root.innerHTML =
        '<div class="pickup"><p class="line">Extra time at the key word: ' + ms(r.gp) + ' vs ' + ms(r.ctl) + '</p>' +
        bars([{ name: "Controls", v: Math.max(0, r.ctl || 0), color: "var(--accent)" }, { name: "Garden paths", v: Math.max(0, r.gp || 0), color: "var(--stim)" }]) +
        '<p>"Made sense": garden paths ' + r.gpSense + ' of ' + gp.length + ', controls ' + r.ctlSense + ' of ' + ctl.length + '.</p>' +
        '<p class="muted">The bars show how much longer you spent on the word where the garden path breaks, compared with your usual time per word in that sentence (medians). In studies, readers slow down sharply right at that word and often the next one. With only four sentences of each kind, a difference under about 100 ms could be noise.</p>' +
        '<ul class="tight">' + gp.map(function (x) { return '<li>' + T.esc(x.text) + ' <span class="muted small">· breaks at "' + T.esc(x.crit) + '"</span></li>'; }).join("") + '</ul></div>' +
        '<div class="row"><button class="btn" id="again">Run it again</button></div>';
      root.querySelector("#again").onclick = intro;
      done();
    }
    intro();
  }

  // ---------- Lab 5d: cognates in English lexical decision ----------
  const LEX = {
    cognate: ["animal", "hospital", "chocolate", "doctor", "idea", "color", "piano", "radio", "hotel", "family", "music", "problem"],
    other: ["window", "money", "friend", "child", "morning", "street", "horse", "cheese", "knife", "cloud", "butter", "pillow"],
    nonword: ["flimp", "brask", "nolter", "stribe", "plome", "gendle", "trusk", "sorple", "clorn", "fesk", "prenk", "dobbet"]
  };
  function cognateLab(root, s, T, done) {
    const lab = s.lab;
    function intro() {
      root.innerHTML =
        '<p>A string of letters appears. Is it a real <b>English word</b>? Answer as fast as you can while staying accurate: <b>Not a word</b> (F) or <b>Word</b> (J). Two warm-up trials, then 36.</p>' +
        (lab.cognate ? '<div class="hintbox">Last time: cognates ' + ms(lab.cognate.cog) + ' · other words ' + ms(lab.cognate.oth) + '</div>' : "") +
        '<div class="row"><button class="btn primary" id="go">Start</button></div>';
      root.querySelector("#go").onclick = run;
    }
    async function run() {
      const trials = pick([].concat(
        LEX.cognate.map(function (w) { return { w: w, k: "cog" }; }),
        LEX.other.map(function (w) { return { w: w, k: "oth" }; }),
        LEX.nonword.map(function (w) { return { w: w, k: "non" }; })), 36);
      const all = [{ w: "table", k: "warm" }, { w: "plinder", k: "warmN" }].concat(trials);
      const rt = { cog: [], oth: [], non: [] };
      let errors = 0;
      root.innerHTML =
        '<div class="screen lab-screen" aria-live="off"><span class="tag">+ ENGLISH WORD?</span><p class="big" id="stim">+</p></div>' +
        '<div class="ink-buttons two"><button class="btn lr" data-v="N">Not a word <span class="muted small">F</span></button><button class="btn lr" data-v="W">Word <span class="muted small">J</span></button></div>' +
        '<p class="muted small" id="prog"></p>';
      const stim = root.querySelector("#stim");
      await wait(800);
      for (let i = 0; i < all.length; i++) {
        const tr = all[i];
        stim.textContent = "+"; await wait(400 + Math.random() * 300);
        stim.textContent = tr.w;
        const t0 = performance.now();
        const r = await respond(root, ".lr", { f: "N", F: "N", j: "W", J: "W" });
        const isWord = tr.k === "cog" || tr.k === "oth" || tr.k === "warm";
        const ok = (r.value === "W") === isWord;
        if (i >= 2) {
          if (!ok) errors++;
          else rt[tr.k].push(r.t - t0);
        }
        root.querySelector("#prog").textContent = (i < 2 ? "warm-up" : (i - 1) + " / 36") + (ok ? "" : " · that one was " + (isWord ? "a word" : "made up"));
      }
      const cog = median(rt.cog), oth = median(rt.oth), non = median(rt.non);
      lab.cognate = { cog: cog, oth: oth, non: non, errors: errors };
      T.save();
      const gap = cog != null && oth != null ? oth - cog : null;
      root.innerHTML =
        '<div class="pickup"><p class="line">Cognate advantage: ' + (gap == null ? "—" : (gap >= 0 ? "" : "−") + Math.abs(Math.round(gap)) + " ms") + '</p>' +
        bars([{ name: "Cognates", v: cog, color: "var(--accent)" }, { name: "Other words", v: oth, color: "var(--stim)" }, { name: "Made-up", v: non, color: "var(--muted)" }]) +
        '<p class="muted">Medians of correct answers · ' + errors + ' wrong. Cognates: ' + LEX.cognate.join(", ") + '. In studies, Spanish–English bilinguals usually recognize cognates faster, often by tens of milliseconds, while English monolinguals show little difference when the words are equally common. A faster time for cognates means your Spanish was helping, even in an English-only task. With 12 words per kind, word frequency differences add noise too.</p></div>' +
        '<div class="row"><button class="btn" id="again">Run it again</button></div>';
      root.querySelector("#again").onclick = run;
      done();
    }
    intro();
  }

  // ---------- the Lab step ----------
  function renderLab(ctx) {
    const st = ctx.st, s = ctx.s, step = ctx.step, T = ctx.tools;
    s.lab = s.lab || {};
    const finished = s.done || s.ok[step];
    ctx.stage.innerHTML =
      (st.intro ? '<p class="lead">' + T.H(st.intro) + '</p>' : "") +
      (st.lab === "memory" ? '<div class="row tabs" role="tablist"><button class="btn" role="tab" data-t="span">Span + chunks</button><button class="btn" role="tab" data-t="serial">Serial position</button></div>' : "") +
      '<div id="labroot" class="stage" style="gap:18px"></div>' +
      (st.after ? '<div class="connection">' + T.H(st.after) + '</div>' : "") +
      T.nextButton(ctx.idea, step, !finished);
    const root = document.getElementById("labroot");
    function done() {
      s.ok[step] = true;
      T.save();
      const n = document.getElementById("next");
      if (n) n.hidden = false;
    }
    if (st.lab === "memory") {
      const tabs = ctx.stage.querySelectorAll("[data-t]");
      function open(name) {
        tabs.forEach(function (t) { const on = t.dataset.t === name; t.classList.toggle("primary", on); t.setAttribute("aria-selected", on); });
        (name === "span" ? spanLab : serialLab)(root, s, T, done);
      }
      tabs.forEach(function (t) { t.onclick = function () { open(t.dataset.t); }; });
      open("span");
    } else if (st.lab === "flicker") {
      flickerLab(root, s, T, done);
    } else if (st.lab === "stroop") {
      stroopLab(root, s, T, done);
    } else if (st.lab === "switch") {
      switchLab(root, s, T, done);
    } else if (st.lab === "tot") {
      totLab(root, s, T, done);
    } else if (st.lab === "jumble") {
      jumbleLab(root, s, T, done);
    } else if (st.lab === "garden") {
      gardenLab(root, s, T, done);
    } else if (st.lab === "cognate") {
      cognateLab(root, s, T, done);
    } else {
      forgettingLab(root, s, T, done);
    }
    T.wireNext(ctx.idea, s, step);
  }

  APP.steps = Object.assign(APP.steps || {}, { lab: renderLab });
  APP.simulateForgetting = simulate; // for tests
})();

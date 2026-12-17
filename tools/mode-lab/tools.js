// Mode Lab subject tool: the Lab step.
// Every number on screen is computed here (roots, eigenvalues, areas, y(t)); nothing is typed in by hand.
//
// A Lab step looks like: { type: "lab", label: "Lab", principle, lab: "eigen" | "integral" | "poles", forcing, intro, after }
//   eigen    → turn an arrow v and watch Av; find the directions A only stretches (idea 1)
//   integral → the Laplace integral as a growing shaded area that settles or doesn't (idea 3)
//   poles    → y″ + by′ + cy = (push): roots = eigenvalues = poles, and the motion y(t) (ideas 2, 4, 5)
(function () {
  "use strict";
  const APP = window.APP;

  // ---------- small helpers ----------
  function fmt(x, d) {
    if (!isFinite(x)) return x > 0 ? "∞" : "−∞";
    const r = Number(x.toFixed(d === undefined ? 2 : d));
    const t = String(Object.is(r, -0) ? 0 : r);
    return t.replace("-", "−");
  }
  function el(tag, cls, html) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html !== undefined) e.innerHTML = html;
    return e;
  }
  function slider(label, id, min, max, step, value) {
    return '<label class="sl"><span>' + label + ' <b id="' + id + 'V"></b></span>' +
      '<input type="range" id="' + id + '" min="' + min + '" max="' + max + '" step="' + step + '" value="' + value + '"></label>';
  }
  function width(root) {
    return Math.max(280, Math.min(640, (root && root.clientWidth) || 600));
  }

  // A plot area that maps math coordinates to SVG pixels.
  function frame(W, Hh, x0, x1, y0, y1, pad) {
    const L = pad.L, R = pad.R, T = pad.T, B = pad.B;
    return {
      W: W, H: Hh,
      x: function (v) { return L + (v - x0) / (x1 - x0) * (W - L - R); },
      y: function (v) { return T + (1 - (v - y0) / (y1 - y0)) * (Hh - T - B); },
      L: L, R: R, T: T, B: B, x0: x0, x1: x1, y0: y0, y1: y1
    };
  }
  function line(x1, y1, x2, y2, color, w, dash) {
    return '<line x1="' + x1.toFixed(1) + '" y1="' + y1.toFixed(1) + '" x2="' + x2.toFixed(1) + '" y2="' + y2.toFixed(1) + '" stroke="' + color + '" stroke-width="' + (w || 1) + '"' + (dash ? ' stroke-dasharray="' + dash + '"' : "") + '/>';
  }
  function text(x, y, s, anchor, color, size) {
    return '<text x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" text-anchor="' + (anchor || "middle") + '" font-size="' + (size || 12) + '" fill="' + (color || "var(--muted)") + '">' + s + '</text>';
  }
  function arrow(f, ax, ay, bx, by, color, label) {
    const x1 = f.x(ax), y1 = f.y(ay), x2 = f.x(bx), y2 = f.y(by);
    const ang = Math.atan2(y2 - y1, x2 - x1), h = 11;
    const p1 = (x2 - h * Math.cos(ang - 0.4)).toFixed(1) + "," + (y2 - h * Math.sin(ang - 0.4)).toFixed(1);
    const p2 = (x2 - h * Math.cos(ang + 0.4)).toFixed(1) + "," + (y2 - h * Math.sin(ang + 0.4)).toFixed(1);
    return line(x1, y1, x2, y2, color, 3) +
      '<polygon points="' + x2.toFixed(1) + "," + y2.toFixed(1) + " " + p1 + " " + p2 + '" fill="' + color + '"/>' +
      (label ? text(x2 + 10 * Math.cos(ang), y2 + 10 * Math.sin(ang) + 4, label, "middle", color, 14) : "");
  }
  // A curve through sampled points [[x, y]]; points outside the y-range are clipped by the SVG clip path.
  function path(f, pts, color, w) {
    const d = pts.map(function (p, i) { return (i ? "L" : "M") + f.x(p[0]).toFixed(1) + " " + f.y(p[1]).toFixed(1); }).join(" ");
    return '<path d="' + d + '" fill="none" stroke="' + color + '" stroke-width="' + (w || 2.5) + '" stroke-linejoin="round"/>';
  }
  function svg(f, body, label, clipId) {
    return '<figure class="chart"><svg viewBox="0 0 ' + f.W + " " + f.H + '" role="img" aria-label="' + label + '">' +
      '<defs><clipPath id="' + clipId + '"><rect x="' + f.L + '" y="' + f.T + '" width="' + (f.W - f.L - f.R) + '" height="' + (f.H - f.T - f.B) + '"/></clipPath></defs>' +
      body + '</svg></figure>';
  }

  // ---------- math, done by code ----------
  // Roots of r² + b r + c = 0, as [{re, im}].
  function quadRoots(b, c) {
    const disc = b * b - 4 * c;
    if (disc >= 0) {
      const q = Math.sqrt(disc);
      return [{ re: (-b + q) / 2, im: 0 }, { re: (-b - q) / 2, im: 0 }];
    }
    const w = Math.sqrt(-disc) / 2;
    return [{ re: -b / 2, im: w }, { re: -b / 2, im: -w }];
  }
  // Eigenvalues of a 2×2 matrix from its own entries: λ² − (trace)λ + det = 0.
  function eig2(M) {
    const tr = M[0][0] + M[1][1];
    const det = M[0][0] * M[1][1] - M[0][1] * M[1][0];
    return quadRoots(-tr, det);
  }
  function cplx(z) {
    if (Math.abs(z.im) < 1e-9) return fmt(z.re);
    if (Math.abs(z.re) < 1e-9) return (z.im < 0 ? "−" : "") + fmt(Math.abs(z.im)) + "i";
    return fmt(z.re) + (z.im >= 0 ? " + " : " − ") + fmt(Math.abs(z.im)) + "i";
  }
  // Real eigen-directions of a 2x2 matrix, as angles in [0, 180) with their eigenvalues.
  function eigenDirs(M) {
    return eig2(M).filter(function (z) { return Math.abs(z.im) < 1e-9; }).map(function (z) {
      const lam = z.re;
      let v = [M[0][1], lam - M[0][0]];
      if (Math.hypot(v[0], v[1]) < 1e-9) v = [lam - M[1][1], M[1][0]];
      if (Math.hypot(v[0], v[1]) < 1e-9) v = [1, 0];
      let deg = Math.atan2(v[1], v[0]) * 180 / Math.PI;
      deg = ((deg % 180) + 180) % 180;
      return { lam: lam, deg: deg };
    });
  }
  // y″ + b y′ + c y = A cos(ωt), stepped with classic Runge–Kutta (RK4).
  function simulate(b, c, y0, v0, amp, w, tEnd, n) {
    const h = tEnd / n, out = [[0, y0]];
    let y = y0, v = v0, t = 0;
    function acc(t, y, v) { return amp * Math.cos(w * t) - b * v - c * y; }
    for (let i = 0; i < n; i++) {
      const k1y = v, k1v = acc(t, y, v);
      const k2y = v + h / 2 * k1v, k2v = acc(t + h / 2, y + h / 2 * k1y, v + h / 2 * k1v);
      const k3y = v + h / 2 * k2v, k3v = acc(t + h / 2, y + h / 2 * k2y, v + h / 2 * k2v);
      const k4y = v + h * k3v, k4v = acc(t + h, y + h * k3y, v + h * k3v);
      y += h / 6 * (k1y + 2 * k2y + 2 * k3y + k4y);
      v += h / 6 * (k1v + 2 * k2v + 2 * k3v + k4v);
      t += h;
      out.push([t, y]);
    }
    return out;
  }
  // Simpson's rule for ∫ₐᵇ g(t) dt.
  function simpson(g, a, b, n) {
    if (b <= a) return 0;
    n = n % 2 ? n + 1 : n;
    const h = (b - a) / n;
    let sum = g(a) + g(b);
    for (let i = 1; i < n; i++) sum += (i % 2 ? 4 : 2) * g(a + i * h);
    return sum * h / 3;
  }

  // ---------- Lab 1: eigenvectors ----------
  const MATRICES = [
    { name: "Guide Q2 A", M: [[0, 1], [-6, -5]] },
    { name: "Guide Q2 B", M: [[0, 1], [-8, -6]] },
    { name: "Guide Q2 C", M: [[0, 1], [-12, -7]] },
    { name: "A symmetric one", M: [[2, 1], [1, 2]] }
  ];
  function eigenLab(root, s, T, done) {
    const L = s.lab.eigen = s.lab.eigen || { m: 0, a: 30, found: {} };
    root.innerHTML =
      '<div class="row tabs">' + MATRICES.map(function (m, i) { return '<button class="btn small" data-m="' + i + '">' + m.name + '</button>'; }).join("") + '</div>' +
      '<div id="eM" class="mono"></div>' +
      '<div id="ePlot"></div>' +
      '<div class="lab-controls">' + slider("Angle of v:", "eA", 0, 180, 0.25, L.a) +
      '<div class="row"><button class="btn small" id="eMinus">− 0.25°</button><button class="btn small" id="ePlus">+ 0.25°</button></div></div>' +
      '<div id="eRead" class="note"></div><div id="eFound" class="muted small"></div>';
    const A = root.querySelector("#eA");
    function draw() {
      const M = MATRICES[L.m].M;
      root.querySelectorAll("[data-m]").forEach(function (b) { b.classList.toggle("primary", +b.dataset.m === L.m); });
      root.querySelector("#eM").innerHTML = "A = [[" + M[0].map(fmt).join(", ") + "], [" + M[1].map(fmt).join(", ") + "]]";
      const th = L.a * Math.PI / 180;
      const v = [Math.cos(th), Math.sin(th)];
      const Av = [M[0][0] * v[0] + M[0][1] * v[1], M[1][0] * v[0] + M[1][1] * v[1]];
      const len = Math.hypot(Av[0], Av[1]);
      const sinGap = len < 1e-9 ? 0 : (v[0] * Av[1] - v[1] * Av[0]) / len;
      // The true eigen-directions, computed from A itself. "Aligned" = within 0.2 degrees of one.
      const dirs = eigenDirs(M);
      let hitIdx = -1;
      dirs.forEach(function (d, i) { let gap = Math.abs(L.a - d.deg) % 180; gap = Math.min(gap, 180 - gap); if (gap <= 0.2) hitIdx = i; });
      const aligned = hitIdx >= 0;
      const lam = aligned ? dirs[hitIdx].lam : 0;
      // Drawn so both arrows stay visible: v at a fixed length, Av scaled against the longest Av this matrix can make.
      // The true length is in the reading below.
      let most = 0;
      for (let d = 0; d < 180; d += 2) { const c = Math.cos(d * Math.PI / 180), sn = Math.sin(d * Math.PI / 180); most = Math.max(most, Math.hypot(M[0][0] * c + M[0][1] * sn, M[1][0] * c + M[1][1] * sn)); }
      const Wd = Math.min(width(root), 420), R = 1;
      const show = len < 1e-9 ? 0 : (0.25 + 0.65 * len / Math.max(most, len)) / len;
      const vS = [v[0] * 0.5, v[1] * 0.5], AvS = [Av[0] * show, Av[1] * show];
      const f = frame(Wd, Wd, -R, R, -R, R, { L: 10, R: 10, T: 10, B: 10 });
      let g = line(f.x(-R), f.y(0), f.x(R), f.y(0), "var(--line)", 1) + line(f.x(0), f.y(-R), f.x(0), f.y(R), "var(--line)", 1);
      g += line(f.x(-R * v[0]), f.y(-R * v[1]), f.x(R * v[0]), f.y(R * v[1]), "var(--muted)", 1, "5 5");
      Object.keys(L.found).forEach(function (k) {
        const a = L.found[k].a * Math.PI / 180;
        g += line(f.x(-R * Math.cos(a)), f.y(-R * Math.sin(a)), f.x(R * Math.cos(a)), f.y(R * Math.sin(a)), "var(--good)", 2, "2 4");
      });
      g += arrow(f, 0, 0, AvS[0], AvS[1], aligned ? "var(--good)" : "var(--stim)", "Av");
      g += arrow(f, 0, 0, vS[0], vS[1], "var(--accent)", "v");
      root.querySelector("#ePlot").innerHTML = svg(f, g, "Arrow v and the arrow Av", "eclip");
      root.querySelector("#eAV").textContent = fmt(L.a) + "°";
      const read = root.querySelector("#eRead");
      if (aligned) {
        read.innerHTML = "<b>Av lands on v's line.</b> A only stretched v, by λ = " + fmt(lam) + (lam < 0 ? " (negative, so it also flipped)" : "") + ". So v ≈ (" + fmt(v[0]) + ", " + fmt(v[1]) + ") is an eigenvector, and e<sup>" + fmt(lam) + "t</sup>v is a mode.";
        const key = fmt(lam);
        if (!L.found[key]) { L.found[key] = { a: dirs[hitIdx].deg }; T.save(); }
      } else {
        const gap = Math.asin(Math.max(-1, Math.min(1, Math.abs(sinGap)))) * 180 / Math.PI;
        read.innerHTML = "A <b>turned</b> v by about " + fmt(gap, 0) + "° off its line (and stretched it to length " + fmt(len) + "). Not an eigenvector.";
      }
      const ev = eig2(M).map(cplx);
      const n = Object.keys(L.found).length;
      root.querySelector("#eFound").innerHTML = "Found " + n + " of 2 directions" + (n ? " (λ ≈ " + Object.keys(L.found).join(", ") + ")" : "") +
        ". " + (n >= 2 ? "Check with det(A − λI) = 0: λ = " + ev.join(" and ") + "." : "");
      if (n >= 2) done();
    }
    root.querySelectorAll("[data-m]").forEach(function (b) {
      b.onclick = function () { L.m = +b.dataset.m; L.found = {}; T.save(); draw(); };
    });
    A.oninput = function () { L.a = +A.value; draw(); };
    root.querySelector("#eMinus").onclick = function () { L.a = Math.max(0, L.a - 0.25); A.value = L.a; draw(); };
    root.querySelector("#ePlus").onclick = function () { L.a = Math.min(180, L.a + 0.25); A.value = L.a; draw(); };
    draw();
  }

  // ---------- Lab 2: the Laplace integral ----------
  const FUNCS = [
    { name: "f(t) = 3", f: function (t) { return 3; }, a: 0, exact: function (s) { return 3 / s; }, form: "3/s" },
    { name: "f(t) = 2t", f: function (t) { return 2 * t; }, a: 0, exact: function (s) { return 2 / (s * s); }, form: "2/s²" },
    { name: "f(t) = e^(t)", f: function (t) { return Math.exp(t); }, a: 1, exact: function (s) { return 1 / (s - 1); }, form: "1/(s − 1)" }
  ];
  function integralLab(root, s, T, done) {
    const L = s.lab.integral = s.lab.integral || { k: 0, s: 0.5, T: 6, conv: false, div: false };
    const tMax = 20;
    root.innerHTML =
      '<div class="row tabs">' + FUNCS.map(function (q, i) { return '<button class="btn small" data-k="' + i + '">' + q.name + '</button>'; }).join("") + '</div>' +
      '<div id="iPlot"></div>' +
      '<div class="lab-controls">' + slider("Rate s:", "iS", -0.5, 2.5, 0.05, L.s) + slider("Add up to T:", "iT", 0, tMax, 0.25, L.T) + '</div>' +
      '<div id="iRead" class="note"></div>';
    function draw() {
      const q = FUNCS[L.k];
      root.querySelectorAll("[data-k]").forEach(function (b) { b.classList.toggle("primary", +b.dataset.k === L.k); });
      const g = function (t) { return Math.exp(-L.s * t) * q.f(t); };
      const pts = [];
      for (let i = 0; i <= 400; i++) { const t = tMax * i / 400; pts.push([t, g(t)]); }
      const top = Math.min(12, Math.max(1, Math.max.apply(null, pts.map(function (p) { return p[1]; })) * 1.1));
      const Wd = width(root), Hh = Wd < 480 ? 220 : 260;
      const f = frame(Wd, Hh, 0, tMax, 0, top, { L: 40, R: 12, T: 12, B: 34 });
      let body = "";
      [0, top / 2, top].forEach(function (v) { body += line(f.L, f.y(v), Wd - f.R, f.y(v), "var(--line)", 1) + text(f.L - 6, f.y(v) + 4, fmt(v, 1), "end"); });
      [0, 5, 10, 15, 20].forEach(function (v) { body += text(f.x(v), Hh - f.B + 16, v); });
      body += text((f.L + Wd - f.R) / 2, Hh - 4, "time t");
      const shade = pts.filter(function (p) { return p[0] <= L.T; });
      if (shade.length > 1) {
        const d = "M" + f.x(0) + " " + f.y(0) + " " + shade.map(function (p) { return "L" + f.x(p[0]).toFixed(1) + " " + f.y(Math.min(p[1], top * 1.5)).toFixed(1); }).join(" ") + " L" + f.x(L.T).toFixed(1) + " " + f.y(0);
        body += '<g clip-path="url(#iclip)"><path d="' + d + '" fill="var(--accent-soft)" stroke="none"/></g>';
      }
      body += '<g clip-path="url(#iclip)">' + path(f, pts, "var(--accent)") + '</g>';
      body += line(f.x(L.T), f.T, f.x(L.T), Hh - f.B, "var(--stim)", 2, "4 4");
      root.querySelector("#iPlot").innerHTML = svg(f, body, "The discounted stream e^(-st) f(t) and the area under it up to T", "iclip");
      root.querySelector("#iSV").textContent = fmt(L.s);
      root.querySelector("#iTV").textContent = fmt(L.T);
      const area = simpson(g, 0, L.T, 600);
      const conv = L.s > q.a + 1e-9;
      if (conv) L.conv = true; else L.div = true;
      const read = root.querySelector("#iRead");
      read.innerHTML = "Area from 0 to T = <b>" + fmt(area, 3) + "</b>. " + (conv
        ? "Here s = " + fmt(L.s) + " beats the growth rate " + q.a + ", so the curve shrinks and the area <b>settles</b> as T grows, at " + q.form + " = <b>" + fmt(q.exact(L.s), 3) + "</b>."
        : "Here s = " + fmt(L.s) + " doesn't beat the growth rate " + q.a + ", so the curve never shrinks to 0 and the area <b>keeps growing</b>: the integral diverges. No transform at this s.");
      if (L.conv && L.div) done();
      T.save();
    }
    root.querySelectorAll("[data-k]").forEach(function (b) { b.onclick = function () { L.k = +b.dataset.k; draw(); }; });
    root.querySelector("#iS").oninput = function (e) { L.s = +e.target.value; draw(); };
    root.querySelector("#iT").oninput = function (e) { L.T = +e.target.value; draw(); };
    draw();
  }

  // ---------- Lab 3: roots = eigenvalues = poles ----------
  const PRESETS = [
    { name: "Guide Q6 A", b: -5, c: 6 },
    { name: "Guide Q2 A", b: 5, c: 6 },
    { name: "2 ± 3i", b: -4, c: 13 },
    { name: "Q8 resonance", b: 0, c: 9, push: true, w: 3 }
  ];
  function polesLab(root, s, T, done, forcing) {
    const L = s.lab.poles = s.lab.poles || { b: 2, c: 9, push: false, w: 2, moves: 0 };
    if (!forcing) L.push = false;
    root.innerHTML =
      '<div class="row tabs">' + PRESETS.filter(function (p) { return forcing || !p.push; }).map(function (p) { return '<button class="btn small" data-p="' + PRESETS.indexOf(p) + '">' + p.name + '</button>'; }).join("") + '</div>' +
      '<div id="pEq" class="eqline"></div>' +
      '<div class="lab-controls">' + slider("b (friction):", "pB", -6, 8, 0.1, L.b) + slider("c (stiffness):", "pC", -6, 30, 0.5, L.c) +
      (forcing ? '<label class="check"><input type="checkbox" id="pPush"' + (L.push ? " checked" : "") + '> Push with cos(ωt)</label>' + slider("ω (push rhythm):", "pW", 0.5, 6, 0.05, L.w) : "") +
      '</div>' +
      '<div class="lenses" id="pLens"></div>' +
      '<div class="labgrid"><div><p class="small muted">The s-plane: × = system poles' + (forcing ? ", ○ = push poles" : "") + '</p><div id="pS"></div></div>' +
      '<div><p class="small muted">The motion y(t), computed step by step</p><div id="pY"></div></div></div>' +
      '<div id="pRead" class="note"></div>';
    function draw() {
      const roots = quadRoots(L.b, L.c);
      const M = [[0, 1], [-L.c, -L.b]];
      const ev = eig2(M);
      const push = forcing && L.push;
      root.querySelector("#pBV").textContent = fmt(L.b, 1);
      root.querySelector("#pCV").textContent = fmt(L.c, 1);
      if (forcing) { root.querySelector("#pWV").textContent = fmt(L.w); root.querySelector("#pW").disabled = !push; }
      const sgn = function (x, name) { return Math.abs(x) < 1e-9 ? "" : (x < 0 ? " − " : " + ") + fmt(Math.abs(x), 1) + name; };
      root.querySelector("#pEq").innerHTML = "y″" + sgn(L.b, "y′") + sgn(L.c, "y") + " = " + (push ? "cos(" + fmt(L.w) + "t)" : "0") +
        '<span class="muted small"> · start: ' + (push ? "y(0) = 0, y′(0) = 0" : "y(0) = 1, y′(0) = 0") + "</span>";
      root.querySelector("#pLens").innerHTML =
        '<div><span class="small muted">Roots of r²' + sgn(L.b, "r") + sgn(L.c, "") + '</span><b>' + roots.map(cplx).join(", ") + '</b></div>' +
        '<div><span class="small muted">Eigenvalues of [[0, 1], [' + fmt(-L.c, 1) + ", " + fmt(-L.b, 1) + ']]</span><b>' + ev.map(cplx).join(", ") + '</b></div>' +
        '<div><span class="small muted">Poles of Y(s) = 1/(s²' + sgn(L.b, "s") + sgn(L.c, "") + ')</span><b>' + roots.map(cplx).join(", ") + '</b></div>';

      // s-plane
      const Wd = Math.min(width(root), 360), R = Math.max(5, Math.ceil(Math.max.apply(null, roots.map(function (z) { return Math.max(Math.abs(z.re), Math.abs(z.im)); }).concat([push ? L.w : 0])) + 1));
      const f = frame(Wd, Wd, -R, R, -R, R, { L: 10, R: 10, T: 10, B: 10 });
      let g = '<rect x="' + f.x(0) + '" y="' + f.T + '" width="' + (f.x(R) - f.x(0)) + '" height="' + (Wd - 20) + '" fill="var(--bad-soft)" opacity="0.6"/>';
      g += line(f.x(-R), f.y(0), f.x(R), f.y(0), "var(--muted)", 1) + line(f.x(0), f.y(-R), f.x(0), f.y(R), "var(--muted)", 1);
      g += text(f.x(R) - 4, f.y(0) - 6, "grow →", "end") + text(f.x(-R) + 4, f.y(0) - 6, "← fade", "start") + text(f.x(0) + 6, f.T + 14, "wiggle ↑", "start");
      roots.forEach(function (z) {
        const x = f.x(z.re), y = f.y(z.im), k = 8;
        g += line(x - k, y - k, x + k, y + k, "var(--stim)", 3) + line(x + k, y - k, x - k, y + k, "var(--stim)", 3);
      });
      if (push) [L.w, -L.w].forEach(function (w) { g += '<circle cx="' + f.x(0) + '" cy="' + f.y(w) + '" r="10" fill="none" stroke="var(--accent)" stroke-width="3"/>'; });
      root.querySelector("#pS").innerHTML = svg(f, g, "Poles on the s-plane", "sclip");

      // y(t)
      const tEnd = push ? 24 : 12;
      const pts = simulate(L.b, L.c, push ? 0 : 1, 0, push ? 1 : 0, L.w, tEnd, 2400);
      let top = Math.max.apply(null, pts.map(function (p) { return Math.abs(p[1]); }));
      top = isFinite(top) && top > 1e-9 ? Math.min(top, 1e6) * 1.1 : 1;
      const Wy = width(root) < 640 ? width(root) : Math.min(width(root), 360), Hy = Wy < 480 ? 220 : 260;
      const fy = frame(Wy, Hy, 0, tEnd, -top, top, { L: 46, R: 10, T: 10, B: 30 });
      let gy = line(fy.L, fy.y(0), Wy - fy.R, fy.y(0), "var(--muted)", 1);
      gy += text(fy.L - 6, fy.y(top / 1.1) + 4, fmt(top / 1.1, top > 100 ? 0 : 1), "end") + text(fy.L - 6, fy.y(-top / 1.1) + 4, fmt(-top / 1.1, top > 100 ? 0 : 1), "end");
      gy += text((fy.L + Wy - fy.R) / 2, Hy - 6, "time t (0 to " + tEnd + ")");
      if (push && Math.abs(L.b) < 0.05 && L.c > 0) {
        const env = pts.map(function (p) { return [p[0], p[0] / (2 * L.w)]; });
        if (Math.abs(L.w - Math.sqrt(L.c)) < 0.06) gy += '<g clip-path="url(#yclip)" opacity="0.6">' + path(fy, env, "var(--muted)", 1.5) + path(fy, env.map(function (p) { return [p[0], -p[1]]; }), "var(--muted)", 1.5) + '</g>';
      }
      gy += '<g clip-path="url(#yclip)">' + path(fy, pts.filter(function (p) { return isFinite(p[1]); }), "var(--accent)") + '</g>';
      root.querySelector("#pY").innerHTML = svg(fy, gy, "The motion y(t)", "yclip");

      // reading, from the numbers
      const re = Math.max(roots[0].re, roots[1].re), im = Math.abs(roots[0].im);
      let say = "";
      if (im > 1e-9) say = "Complex pair: it <b>wiggles</b> at frequency " + fmt(im) + " (the height), and " + (Math.abs(roots[0].re) < 1e-9 ? "the real part" : "the real part " + fmt(roots[0].re)) + (roots[0].re < -1e-9 ? " makes it <b>fade</b>." : roots[0].re > 1e-9 ? " makes it <b>grow</b>." : " is 0, so it <b>never fades or grows</b>.");
      else if (Math.abs(roots[0].re - roots[1].re) < 1e-6) say = "A repeated real root at " + fmt(roots[0].re) + ": modes e<sup>" + fmt(roots[0].re) + "t</sup> and t·e<sup>" + fmt(roots[0].re) + "t</sup>.";
      else say = "Two real roots: two exponential modes, no wiggle. " + (re > 1e-9 ? "One is in the right half, so it eventually <b>grows</b>." : re < -1e-9 ? "Both are on the left, so it <b>fades</b>; the root nearer 0 lasts longer." : "One sits at 0: a constant mode.");
      if (push) {
        const hit = Math.abs(L.b) < 0.05 && Math.abs(L.c - L.w * L.w) < 0.35;
        say += hit ? " <b>The push poles sit on the system poles: a double pole.</b> Resonance: the size grows like t/(2ω) (dashed lines)." :
          Math.abs(L.b) < 0.05 && L.c > 0 ? " The push poles are at ±" + fmt(L.w) + "i, apart from the system's ±" + fmt(Math.sqrt(L.c)) + "i, so the motion stays bounded (it may beat)." :
          " Damping keeps the poles apart, so the swings level off.";
      }
      root.querySelector("#pRead").innerHTML = say + ' <span class="muted small">All three lenses show the same numbers: they are one question asked three ways.</span>';
      L.moves++;
      if (L.moves >= 4) done();
      T.save();
    }
    root.querySelectorAll("[data-p]").forEach(function (btn) {
      btn.onclick = function () {
        const p = PRESETS[+btn.dataset.p];
        L.b = p.b; L.c = p.c;
        if (p.push) { L.push = true; L.w = p.w; }
        root.querySelector("#pB").value = L.b; root.querySelector("#pC").value = L.c;
        if (forcing) { root.querySelector("#pPush").checked = L.push; root.querySelector("#pW").value = L.w; }
        draw();
      };
    });
    root.querySelector("#pB").oninput = function (e) { L.b = +e.target.value; draw(); };
    root.querySelector("#pC").oninput = function (e) { L.c = +e.target.value; draw(); };
    if (forcing) {
      root.querySelector("#pPush").onchange = function (e) { L.push = e.target.checked; draw(); };
      root.querySelector("#pW").oninput = function (e) { L.w = +e.target.value; draw(); };
    }
    draw();
  }

  // ---------- the Lab step ----------
  function renderLab(ctx) {
    const st = ctx.st, s = ctx.s, step = ctx.step, T = ctx.tools;
    s.lab = s.lab || {};
    const finished = s.done || s.ok[step];
    ctx.stage.innerHTML =
      (st.intro ? '<p class="lead">' + T.H(st.intro) + '</p>' : "") +
      '<div id="labroot" class="stage" style="gap:18px"></div>' +
      (st.after ? '<div class="connection">' + T.H(st.after) + '</div>' : "") +
      T.nextButton(ctx.idea, step, !finished);
    const root = document.getElementById("labroot");
    function done() {
      if (s.ok[step]) return;
      s.ok[step] = true;
      T.save();
      const n = document.getElementById("next");
      if (n) n.hidden = false;
    }
    if (st.lab === "eigen") eigenLab(root, s, T, done);
    else if (st.lab === "integral") integralLab(root, s, T, done);
    else polesLab(root, s, T, done, !!st.forcing);
    T.wireNext(ctx.idea, s, step);
  }

  APP.steps = Object.assign(APP.steps || {}, { lab: renderLab });
  APP.modeMath = { quadRoots: quadRoots, eig2: eig2, simulate: simulate, simpson: simpson }; // for tests
})();

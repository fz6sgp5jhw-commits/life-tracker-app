// Life Tracker, one app. The Town is the interface (T2, T3).
// The shell keeps the Town on screen and slides each screen up over it as a sheet:
//   a building's door plays its room in the top third, then its screen slides up below;
//   the Journal and search open over the map without walking.
// A top bar (time, Journal / N due, search) replaces the old six-button bar.
// Each page loads the first time it is opened, then stays in memory. sw.js keeps a copy for offline use.
// Some screens share one page so they share one unlock or one Google sign-in:
//   Today + Plan share calendar.html; Home, Health, Work, Bank, Records and the Journal share records.html.
{
  window.LT_APP = true;   // lets the Town know it runs inside the app, so its doors open sheets here
  const PAGES = { town: "town.html", study: "study/index.html", calendar: "calendar.html", records: "records.html" };
  const VIEWS = {
    town:    { page: "town" },
    study:   { page: "study", full: true },   // Study opens full screen (look D)
    today:   { page: "calendar", msg: { view: "today" } },
    plan:    { page: "calendar", msg: { view: "week" } },
    records: { page: "records", msg: { lens: "all" } },
    home:    { page: "records", msg: { lens: "home" } },
    health:  { page: "records", msg: { lens: "health" } },
    work:    { page: "records", msg: { lens: "work" } },
    bank:    { page: "records", msg: { lens: "bank" } },
    journal: { page: "records", msg: { lens: "journal" } },
    assignments: { page: "records", msg: { lens: "assignments" }, full: true },   // C1 step 9: both School tabs full screen
    settings: { page: "records", msg: { lens: "settings" } }
  };
  // Each building's screens: the door opens the first; more than one show as tabs on the sheet.
  const BUILDINGS = {
    school: [["Study", "study"], ["Assignments", "assignments"]],
    home:   [["Week", "plan"], ["Chores", "home"]],   // C1: no Today tab; the Journal is today
    gym:    [["Gym", "health"]],          // C1 step 7: one name per place (a building with one screen shows its own name)
    work:   [["Restaurant", "work"]],
    bank:   [["Bank", "bank"]],
    hall:   [["Records", "records"], ["Settings", "settings"]]
  };
  const HOME_OF = {};
  Object.entries(BUILDINGS).forEach(([b, tabs]) => tabs.forEach(([, v]) => { HOME_OF[v] = b; }));
  // Search: places and screens. Results go straight in, without walking.
  const INDEX = [
    ["Journal: what's due now", "journal due now today list waiting notes bag pack", "journal"],
    ["Journal: today", "today schedule day now due", "journal"],
    ["Home › Week", "plan week calendar schedule home desk this", "plan"],
    ["Home › Chores", "home chores groceries grocery car todo", "home"],
    ["School › Study", "school study lessons practice molecule lab physics lens chemistry", "study"],
    ["School › Study › Practice questions", "practice questions bank missed organic chemistry", "study", { route: "#/organic-chemistry/practice" }],
    ["School › Assignments", "assignments assignment homework canvas due tick", "assignments"],
    ["Gym: lifts and habits", "gym health lifts lift workout habits", "health"],
    ["Restaurant: shifts and work notes", "work restaurant shift shifts job", "work"],
    ["Town Hall › Records", "records hall archive everything", "records"],
    ["Town Hall › Settings", "settings backup restore bridge connect import old data sheet", "settings"]
  ];

  const box = document.getElementById("views"), made = {}, ready = {}, queued = {};
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const topbar = document.getElementById("topbar"), pill = document.getElementById("pill");
  let sheet = null, pending = null, pendingMsg = null, freeze = 0, dueCount = null, calCache = null;
  let lake = false, walking = false;   // lake: the top bar steps aside while you fish; walking: the room fills the screen and the sheet is tucked away
  const PLACE_NAME = { school: "School", home: "Home", gym: "Gym", work: "Restaurant", bank: "Bank", hall: "Town Hall" };
  const walkBtn = document.getElementById("walk"), walkOut = document.getElementById("walkout");
  // the walk buttons show only over a building's room (not over the full-screen School pages)
  function drawWalk() {
    const can = !!(sheet && sheet.building && !VIEWS[sheet.view].full);
    walkBtn.hidden = !can; walkOut.hidden = !(can && walking);
    walkBtn.textContent = walking ? "▲ Open " + (PLACE_NAME[sheet && sheet.building] || "screen") : "🎮 Walk around";
  }
  function setWalk(on) {
    walking = on && !!(sheet && sheet.building);
    if (sheet) made[sheet.key].classList.toggle("tuck", walking);
    document.documentElement.classList.toggle("walking", walking);
    clearTimeout(freeze);
    if (walking) tell("town", { town: "show" }); else if (sheet) freeze = setTimeout(() => { if (sheet && !walking) tell("town", { town: "hide" }); }, 400);
    tell("town", { roomFull: walking });
    drawWalk();
  }
  walkBtn.onclick = () => setWalk(!walking);
  walkOut.onclick = () => leave();

  function make(key) {
    const el = document.createElement("section");
    el.className = "view"; el.id = "v-" + key;
    if (key !== "town") {
      const h = document.createElement("div"); h.className = "shead";
      const out = document.createElement("button"); out.type = "button"; out.className = "out"; out.textContent = "◀ Out"; out.onclick = leave;
      const t = document.createElement("div"); t.className = "stabs";
      const sb = document.createElement("button"); sb.type = "button"; sb.className = "ib"; sb.setAttribute("aria-label", "Search");   // C1: search from inside buildings too
      sb.innerHTML = '<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#3A2214" stroke-width="2.4"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5 21 21"/></svg>';
      sb.onclick = openSearch;
      h.append(out, t, sb); el.appendChild(h); swipe(h, el);
    }
    const f = document.createElement("iframe");
    f.src = PAGES[key]; f.title = key; f.loading = "eager";
    f.onload = () => { ready[key] = true; (queued[key] || []).forEach(m => f.contentWindow.postMessage(m, location.origin)); queued[key] = []; };
    el.appendChild(f); box.appendChild(el);
    return (made[key] = el);
  }
  function tell(key, msg) {
    if (!msg) return;
    const f = made[key] && made[key].querySelector("iframe");
    if (f && ready[key]) f.contentWindow.postMessage(msg, location.origin); else (queued[key] = queued[key] || []).push(msg);
  }

  // ---- sheets ----
  function head(el, view, building) {
    const t = el.querySelector(".stabs"); t.replaceChildren();
    el.querySelector(".out").textContent = building ? "◀ Out" : "Close";   // C1 step 12: the Journal closes; a building you walk out of
    const tabs = building ? BUILDINGS[building] : [["Journal", "journal"]];
    if (tabs.length < 2) { const b = document.createElement("b"); b.textContent = tabs[0][0]; t.append(b); return; }
    t.setAttribute("role", "tablist");
    tabs.forEach(([label, v]) => {
      const b = document.createElement("button"); b.type = "button"; b.textContent = label; b.setAttribute("role", "tab");
      b.setAttribute("aria-selected", String(v === view));
      b.onclick = () => { if (v !== view) openSheet(v, building, { replace: true }); };
      t.append(b);
    });
  }
  function openSheet(view, building, o = {}) {
    const key = VIEWS[view].page, el = made[key] || make(key);
    if (sheet && sheet.key !== key) { const old = made[sheet.key]; old.classList.remove("on", "sheet", "low", "flat", "full", "tuck"); }
    const fresh = !sheet || o.replace !== true;
    sheet = { view, key, building };
    head(el, view, building);
    el.classList.toggle("flat", !building);
    el.classList.toggle("full", !!VIEWS[view].full);
    el.classList.add("on", "sheet");
    if (fresh && !o.still) { el.classList.add("low"); void el.offsetHeight; el.classList.remove("low"); }
    topbar.hidden = !!building || lake;
    if (walking) tell("town", { roomFull: false });
    walking = false; el.classList.remove("tuck"); document.documentElement.classList.remove("walking"); drawWalk();
    tell(key, VIEWS[view].msg);
    if (pendingMsg) { tell(key, pendingMsg); pendingMsg = null; }
    if (o.replace) history.replaceState({ sheet: view }, "", "#" + view);
    else history.pushState({ sheet: view }, "", "#" + view);
    clearTimeout(freeze);
    freeze = setTimeout(() => { if (sheet) tell("town", { town: "hide" }); }, 400);   // the Town holds its last frame while you read
  }
  function closeSheet() {
    if (!sheet) return;
    const s = sheet, el = made[s.key]; sheet = null; clearTimeout(freeze);
    tell("town", { town: "show" });
    if (s.building) tell("town", { room: "exit" });   // walk back out to the door
    topbar.hidden = lake;
    walking = false; document.documentElement.classList.remove("walking"); el.classList.remove("tuck"); drawWalk();
    if (!calm.matches) { el.classList.add("low"); setTimeout(() => { if (!sheet || sheet.key !== s.key) el.classList.remove("on", "sheet", "low", "flat", "full"); }, 260); }
    else el.classList.remove("on", "sheet", "low", "flat", "full");
  }
  // Out, a swipe down on the sheet's top edge, or the phone's back button all close the sheet
  function leave() { if (history.state && history.state.sheet) history.back(); else { closeSheet(); history.replaceState(null, "", location.pathname); } }
  function swipe(h, el) {
    let y0 = null, dy = 0;
    h.addEventListener("pointerdown", e => { if (e.target.closest("button")) return; y0 = e.clientY; dy = 0; el.style.transition = "none"; h.setPointerCapture(e.pointerId); });
    h.addEventListener("pointermove", e => { if (y0 === null) return; dy = Math.max(0, e.clientY - y0); el.style.transform = "translateY(" + dy + "px)"; });
    const end = () => { if (y0 === null) return; y0 = null; el.style.transition = ""; el.style.transform = ""; if (dy > 90) leave(); };
    h.addEventListener("pointerup", end); h.addEventListener("pointercancel", end);
  }
  // Go straight to a screen: the Journal opens over the map; a building's screen plays its room first
  function goIn(view, msg) {
    if (view === "today") view = "journal";   // old links to Today open the Journal (C1)
    if (!VIEWS[view] || view === "town") return;
    pendingMsg = msg || null;
    if (view === "journal") return openSheet("journal", null);
    const b = HOME_OF[view];
    if (sheet && sheet.building === b) return openSheet(view, b, { replace: true });   // another tab of the same building
    if (sheet) { closeSheet(); history.replaceState(null, "", location.pathname); }   // the Town walks out of the old building first
    pending = view;
    tell("town", { town: "show" }); tell("town", { enter: b });
  }

  // ---- messages from the Town and the screens ----
  window.addEventListener("message", e => {
    if (e.origin !== location.origin || !e.data) return;
    const d = e.data;
    if (d.closeSheet && sheet) { leave(); return; }
    if (d.walkBack && walking) { setWalk(false); return; }   // walked up to the counter: the screen comes back
    if ("lake" in d) { lake = !!d.lake; topbar.hidden = lake || !!(sheet && sheet.building); return; }   // the lake hides the top bar so the Back button and the notes are clear   // C1 step 8: the room's door, tapped above the screen
    if (d.welcome) { if (sheet) leave(); setTimeout(showWelcome, 300); return; }   // C1 step 11: Settings › Show the welcome again
    if (typeof d.roomBottom === "number") document.documentElement.style.setProperty("--sheet-top", Math.max(120, d.roomBottom - 14) + "px");
    if (d.sheet && BUILDINGS[d.sheet]) {   // a Town door: open this building's screen over its room
      const want = pending && HOME_OF[pending] === d.sheet ? pending : BUILDINGS[d.sheet][0][1];
      pending = null; openSheet(want, d.sheet); return;
    }
    if (typeof d.open === "string" && VIEWS[d.open]) goIn(d.open, d.route ? { route: d.route } : null);
    if ("due" in d) { dueCount = typeof d.due === "number" ? d.due : null; drawPill(); }
    if (d.calendar && Array.isArray(d.calendar.evs)) { calCache = d.calendar; if (made.records) tell("records", { calendar: calCache }); }
    if (d.needCalendar && calCache) tell("records", { calendar: calCache });
    if ("recordHits" in d && d.q === sq.value.trim()) { found.records = d.recordHits || []; found.locked = !!d.locked; if (!srch.hidden) drawSearch(); }
    if (d.lessonHits && d.q === sq.value.trim()) { found.lessons = d.lessonHits; if (!srch.hidden) drawSearch(); }
  });
  // The phone's back button closes the sheet. It never reopens one: going back should only ever take you out.
  addEventListener("popstate", () => { if (sheet && location.hash.slice(1) !== sheet.view) closeSheet(); });

  // ---- top bar ----
  const clock = document.getElementById("clock"), dow = document.getElementById("dow");
  function tick() { const d = new Date(); clock.textContent = d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }).replace(/\s?[AP]M$/i, ""); dow.textContent = d.toLocaleDateString([], { weekday: "short" }); }
  tick(); setInterval(tick, 30000);
  function drawPill() { pill.textContent = dueCount == null ? "Journal" : dueCount === 0 ? "All clear" : dueCount + " due"; pill.classList.toggle("hot", !!dueCount); }
  drawPill();
  pill.onclick = () => { if (sheet && sheet.view === "journal") leave(); else goIn("journal"); };
  const srch = document.getElementById("search"), sq = document.getElementById("sq"), sres = document.getElementById("sres");
  // One search for everything (C1 step 6): places and screens here; your records and lessons are asked from their pages.
  function openSearch() { srch.hidden = false; sq.value = ""; found = { records: null, locked: false, lessons: null }; drawSearch(); sq.focus(); }
  document.getElementById("sbtn").onclick = openSearch;
  document.getElementById("sclose").onclick = () => { srch.hidden = true; };
  srch.addEventListener("keydown", e => { if (e.key === "Escape") srch.hidden = true; });
  let found = { records: null, locked: false, lessons: null }, askT = 0;
  sq.oninput = () => { found = { records: null, locked: false, lessons: null }; drawSearch(); clearTimeout(askT); askT = setTimeout(ask, 180); };
  function ask() {
    const q = sq.value.trim(); if (q.length < 2) return;
    tell("records", { search: q });
    if (!made.study) make("study");   // lessons need Study's page; it loads the first time you search
    tell("study", { search: q });
  }
  const btn = (title, sub, go) => { const b = document.createElement("button"); b.type = "button"; b.append(title);
    if (sub) { const s = document.createElement("small"); s.textContent = sub; b.append(s); } b.onclick = () => { srch.hidden = true; go(); }; return b; };
  const secHead = t => { const h = document.createElement("h3"); h.textContent = t; return h; };
  function drawSearch() {
    const q = sq.value.trim().toLowerCase(), out = [];
    const places = INDEX.filter(([l, k]) => !q || (l.toLowerCase() + " " + k).split(/\s+/).some(w => w.startsWith(q)) || l.toLowerCase().includes(q));
    if (places.length) out.push(secHead("Places and screens"), ...places.map(([l, , v, m]) => btn(l, "", () => goIn(v, m))));
    if (q.length >= 2) {
      if (found.locked) out.push(secHead("Your records"), btn("Unlock to search your records", "Opens the Journal", () => goIn("journal")));
      else if (found.records && found.records.length) out.push(secHead("Your records"), ...found.records.map(r => btn(r.t, r.sub, () => goIn(r.view, { openRecord: r.id }))));
      if (found.lessons && found.lessons.length) out.push(secHead("Lessons"), ...found.lessons.map(r => btn(r.t, r.sub, () => goIn("study", { route: r.route, step: r.step }))));
      if (!out.length && found.records && found.lessons) out.push(Object.assign(document.createElement("p"), { textContent: "Nothing found." }));
    }
    if (!q) out.push(Object.assign(document.createElement("p"), { textContent: "Type a place, a record or a lesson topic." }));
    sres.replaceChildren(...out);
  }
  function toast(t) { const el = document.getElementById("toast"); el.textContent = t; el.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => { el.hidden = true; }, 2200); }

  const off = document.getElementById("offline");
  const net = () => { off.style.display = navigator.onLine ? "none" : "block"; };
  addEventListener("online", net); addEventListener("offline", net); net();

  // Start on the Town. A link to a screen (an old bookmark, or the old app's "Moved" note) goes straight in.
  make("town").classList.add("on");
  make("records");   // loads in the background so the Journal count is ready once you unlock

  // First-run welcome (C1 step 11): once per device; Town Hall › Settings can show it again.
  // (guarded: during an update an older index.html may briefly load with this file; it must not stop the app)
  const welcome = document.getElementById("welcome");
  function showWelcome() { if (!welcome) return; welcome.hidden = false; document.getElementById("wgo").focus(); }
  function doneWelcome() { if (welcome) welcome.hidden = true; try { localStorage.setItem("lt-welcomed", "1"); } catch (e) {} }
  if (welcome) {
    document.getElementById("wgo").onclick = () => { doneWelcome(); goIn("journal"); };
    document.getElementById("wlater").onclick = doneWelcome;
    welcome.addEventListener("keydown", e => { if (e.key === "Escape") doneWelcome(); });
    let seen = false; try { seen = localStorage.getItem("lt-welcomed") === "1"; } catch (e) {}
    if (!seen && (!location.hash || location.hash === "#town")) showWelcome();   // the home-screen icon opens ./#town (manifest)
  }
  const first = location.hash.slice(1);
  history.replaceState(null, "", location.pathname);
  if (VIEWS[first] && first !== "town") made.town.querySelector("iframe").addEventListener("load", () => setTimeout(() => goIn(first), 300), { once: true });

  if ("serviceWorker" in navigator && location.protocol === "https:") {
    navigator.serviceWorker.register("sw.js").catch(() => {});
    // One open is enough to update (12-12): when a new version takes over in the first seconds after opening,
    // before you've done anything, reload into it straight away. Later than that, it waits for the next open.
    const hadOne = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.addEventListener("controllerchange", () => {
      if (hadOne && performance.now() < 10000 && !sheet && (!welcome || welcome.hidden) && document.getElementById("search").hidden) location.reload();
    });
  }
}

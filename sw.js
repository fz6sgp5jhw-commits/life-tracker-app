// Offline copy of the app shell (merger phase M1).
// The app's own files: served from the phone first, refreshed in the background (fast, works offline).
// Anything from another site (Google sign-in and data, later): always from the network, never stored here,
// so no personal data ends up in this cache.
const CACHE = "lt-shell-v107";
const SHELL = ["./", "index.html", "app.js", "manifest.webmanifest", "town.html",
  "study/index.html", "study/hub.js", "study/data.js", "store.js", "records.html", "google.js", "calendar.html", "import.js", "assign.js", "theme.css"];

// Updates (fixed 12-12): GitHub lets the browser keep its own copy of each file for 10 minutes, so a plain fetch here
// could fill a new version's cache with the old files. "reload" and "no-cache" always ask the site (a cheap check when
// nothing changed), so every version's cache holds that version's files and nothing older.
self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: "reload" })))).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin) return;   // other sites: straight to the network
  e.respondWith(caches.open(CACHE).then(async c => {
    const hit = await c.match(e.request);
    const fresh = fetch(e.request, { cache: "no-cache" }).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; }).catch(() => hit);
    return hit || fresh;
  }));
});

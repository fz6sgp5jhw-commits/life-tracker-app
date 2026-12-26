// Offline copy of the app shell (merger phase M1).
// The app's own files: served from the phone first, refreshed in the background (fast, works offline).
// Anything from another site (Google sign-in and data, later): always from the network, never stored here,
// so no personal data ends up in this cache.
const CACHE = "lt-shell-v125";
// T10: every file the app needs offline, with a short fingerprint of what is inside it.
// `python3 tools/stamp.py` writes this list and raises the number above. Don't edit either by hand.
const FILES = {
  "index.html": "f67d4ef1ae37",
  "app.js": "ec753c30b3df",
  "manifest.webmanifest": "2eb3a19af8bc",
  "town.html": "cdc287bcd582",
  "study/index.html": "d32ddff9fbad",
  "study/hub.js": "3172c42048ae",
  "study/data.js": "fe500b86d2a2",
  "study/lab/embed.js": "d69f19d31888",
  "study/lab/load.js": "2dd8f1af9bb7",
  "study/lab/viewers.css": "f02d4ebb68e0",
  "store.js": "4c88ea067972",
  "records.html": "69ed82a0fb65",
  "google.js": "89c44bee5e87",
  "import.js": "b32815775fdd",
  "assign.js": "50eeb73017ed",
  "plan.js": "25729bc5a4ec",
  "places.js": "142c265bea9b",
  "bridge.js": "f6f5e7c9fbd0",
  "theme.css": "56a98c8bf76a",
  "fonts/pixelify-sans-400.woff2": "d830612ac913",
  "fonts/pixelify-sans-500.woff2": "d17198a8057c",
  "fonts/pixelify-sans-700.woff2": "c836cfa5c0e9"
};
const SHELL = ["./", ...Object.keys(FILES)];   // "./" is index.html by its other name

async function fingerprint(response) {
  const bytes = await response.arrayBuffer();
  const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
  return Array.from(digest, b => b.toString(16).padStart(2, "0")).join("").slice(0, 12);
}
// T10: an update downloads only the files that changed. A file whose saved copy still has the right
// fingerprint is carried over from the old version's cache.
async function fill(cache, oldCaches, name) {
  const wanted = FILES[name === "./" ? "index.html" : name];
  for (const old of oldCaches) {
    const saved = await old.match(name);
    if (saved && await fingerprint(saved.clone()) === wanted) return cache.put(name, saved);
  }
  // Updates (fixed 12-12): GitHub lets the browser keep its own copy of each file for 10 minutes, so a plain fetch
  // could fill a new version's cache with old files. "no-cache" always asks the site first; for most
  // files the page downloaded a moment ago the answer is "nothing changed", which costs almost nothing.
  const fresh = await fetch(new Request(name, { cache: "no-cache" }));
  if (!fresh.ok) throw new Error("Could not save " + name);
  return cache.put(name, fresh);
}
const isOurs = key => key.startsWith("lt-shell-");   // the lab tools keep their own offline copies on this site: leave those alone

self.addEventListener("install", e => {
  e.waitUntil((async () => {
    const oldNames = (await caches.keys()).filter(k => isOurs(k) && k !== CACHE);
    const oldCaches = await Promise.all(oldNames.map(k => caches.open(k)));
    const cache = await caches.open(CACHE);
    await Promise.all(SHELL.map(name => fill(cache, oldCaches, name)));
    await self.skipWaiting();
  })());
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => isOurs(k) && k !== CACHE).map(k => caches.delete(k))))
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

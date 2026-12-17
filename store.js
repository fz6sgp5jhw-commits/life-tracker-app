// The one store of records (merger phase M3). The screens now use createPlainStore (no passphrase, 2026-12-13);
// createStore below is the older encrypted version, kept as it was and still tested.
//
// Every record (note, bill, lift, to-do, journal entry...) is one object:
//   { id, kind, topic, title, body, next, created, updated, ...anything else }
//   kind:  what it is ("note", "bill", "lift", "todo"...)
//   topic: what it's about ("O-Chem", "Car", "Rent"...): buildings and search are views over kind + topic
//   next:  the date it next matters (YYYY-MM-DD), so records resurface instead of going stale
//
// How it is protected:
// - A random 256-bit data key encrypts every record with AES-GCM (a fresh random IV per save;
//   the record's id is bound in as associated data, so a ciphertext can't be swapped onto another id).
// - The data key is never stored in the clear. It is stored twice, each copy encrypted ("wrapped"):
//   once with a key made from your passphrase, once with a key made from a one-time recovery code.
//   Keys from text are made with PBKDF2-SHA256, 600,000 rounds, and a random salt, so guessing is slow.
// - While unlocked, the data key lives only in memory as a non-extractable CryptoKey. lock() drops it;
//   the app locks itself after 10 idle minutes.
// - Everything saved (records, wrapped keys, salts) is ciphertext or random. kind/topic/title are inside
//   the encryption too, so the saved file reveals only how many records there are and their ids.
// - A backup is the same saved data as JSON: safe to keep in Drive or iCloud.
//
// What it does not protect: someone using the phone while it is unlocked, or changed app code.

(function (root) {
  "use strict";
  const subtle = (root.crypto || globalThis.crypto).subtle;
  const ROUNDS = 600000, VERSION = 1, IDLE_MS = 10 * 60 * 1000;
  const enc = new TextEncoder(), dec = new TextDecoder();
  const b64 = (buf) => { let s = ""; new Uint8Array(buf).forEach((b) => (s += String.fromCharCode(b))); return btoa(s); };
  const unb64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
  const rand = (n) => (root.crypto || globalThis.crypto).getRandomValues(new Uint8Array(n));

  async function keyFromText(text, salt) {
    const base = await subtle.importKey("raw", enc.encode(text.normalize("NFKC")), "PBKDF2", false, ["deriveKey"]);
    return subtle.deriveKey({ name: "PBKDF2", hash: "SHA-256", salt, iterations: ROUNDS }, base,
      { name: "AES-KW", length: 256 }, false, ["wrapKey", "unwrapKey"]);
  }
  async function wrap(dataKey, text) {
    const salt = rand(16), kek = await keyFromText(text, salt);
    return { salt: b64(salt), key: b64(await subtle.wrapKey("raw", dataKey, kek, "AES-KW")) };
  }
  async function unwrap(w, text) {
    const kek = await keyFromText(text, unb64(w.salt));
    // extractable: false once unwrapped, so page code can never read the key's bytes
    return subtle.unwrapKey("raw", unb64(w.key), kek, "AES-KW", { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
  }
  // A recovery code: 25 letters and digits in groups of 5 (about 128 bits), with no look-alikes (0/O, 1/I/L).
  function recoveryCode() {
    const A = "ABCDEFGHJKMNPQRSTUVWXYZ23456789", r = rand(25);
    return Array.from(r, (x) => A[x % A.length]).join("").match(/.{5}/g).join("-");
  }

  // ---------- where the saved data goes: IndexedDB in a browser, memory in tests ----------
  function memoryBackend() {
    const m = new Map();
    return { get: async (k) => m.get(k), set: async (k, v) => { m.set(k, v); }, del: async (k) => { m.delete(k); },
      keys: async () => [...m.keys()], clear: async () => m.clear() };
  }
  function idbBackend(name) {
    const open = () => new Promise((ok, no) => {
      const r = indexedDB.open(name || "lt-store", 1);
      r.onupgradeneeded = () => r.result.createObjectStore("kv");
      r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error);
    });
    const run = (mode, fn) => open().then((db) => new Promise((ok, no) => {
      const t = db.transaction("kv", mode), s = t.objectStore("kv"), q = fn(s);
      t.oncomplete = () => ok(q && q.result); t.onerror = () => no(t.error);
    }));
    return { get: (k) => run("readonly", (s) => s.get(k)), set: (k, v) => run("readwrite", (s) => s.put(v, k)),
      del: (k) => run("readwrite", (s) => s.delete(k)), keys: () => run("readonly", (s) => s.getAllKeys()),
      clear: () => run("readwrite", (s) => s.clear()) };
  }

  function createStore(backend) {
    const B = backend || idbBackend();
    let key = null, cache = null, idle = null;
    const touch = () => { if (typeof setTimeout === "function") { clearTimeout(idle); idle = setTimeout(lock, IDLE_MS); if (idle && idle.unref) idle.unref(); } };
    function need() { if (!key) throw new Error("locked"); touch(); }

    async function isSetUp() { return !!(await B.get("meta")); }

    // First run: makes the data key, saves it wrapped twice, returns the recovery code to show once.
    async function setUp(passphrase) {
      if (await isSetUp()) throw new Error("already set up");
      if (!passphrase || passphrase.length < 10) throw new Error("passphrase too short (10+ characters)");
      const dataKey = await subtle.generateKey({ name: "AES-GCM", length: 256 }, true, ["encrypt", "decrypt"]);
      const code = recoveryCode();
      await B.set("meta", { v: VERSION, rounds: ROUNDS, pass: await wrap(dataKey, passphrase), recovery: await wrap(dataKey, code.replace(/-/g, "")) });
      await unlock(passphrase);
      return code;
    }
    async function unlock(secret, { recovery = false } = {}) {
      const meta = await B.get("meta"); if (!meta) throw new Error("not set up");
      try { key = await unwrap(recovery ? meta.recovery : meta.pass, recovery ? secret.replace(/[-\s]/g, "").toUpperCase() : secret); }
      catch (e) { key = null; throw new Error("wrong passphrase"); }
      cache = null; touch(); return true;
    }
    function lock() { key = null; cache = null; clearTimeout(idle); }
    // New passphrase: unwrap the data key once with the old one (or the recovery code), wrap it again.
    async function rewrap(oldPass, newPass, { recovery = false } = {}) {
      const meta = await B.get("meta");
      if (!newPass || newPass.length < 10) throw new Error("passphrase too short (10+ characters)");
      const kek = await keyFromText(recovery ? oldPass.replace(/[-\s]/g, "").toUpperCase() : oldPass, unb64((recovery ? meta.recovery : meta.pass).salt));
      const w = recovery ? meta.recovery : meta.pass;
      // unwrap as extractable only inside this function, to wrap it again under the new passphrase
      const k = await subtle.unwrapKey("raw", unb64(w.key), kek, "AES-KW", { name: "AES-GCM", length: 256 }, true, ["encrypt", "decrypt"]);
      meta.pass = await wrap(k, newPass);
      await B.set("meta", meta);
      await unlock(newPass);
    }

    async function seal(rec) {
      const iv = rand(12);
      const ct = await subtle.encrypt({ name: "AES-GCM", iv, additionalData: enc.encode(rec.id) }, key, enc.encode(JSON.stringify(rec)));
      return { iv: b64(iv), ct: b64(ct) };
    }
    async function open(id, box) {
      const pt = await subtle.decrypt({ name: "AES-GCM", iv: unb64(box.iv), additionalData: enc.encode(id) }, key, unb64(box.ct));
      return JSON.parse(dec.decode(pt));
    }
    function newId() { return Date.now().toString(36) + "-" + b64(rand(6)).replace(/[+/=]/g, ""); }
    const today = () => { const d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };

    async function loadAll() {
      need(); if (cache) return cache;
      const out = new Map();
      for (const k of await B.keys()) if (k.startsWith("r:")) out.set(k.slice(2), await open(k.slice(2), await B.get(k)));
      return (cache = out);
    }
    async function put(rec) {
      need();
      const now = new Date().toISOString();
      const r = Object.assign({ kind: "note", topic: "", title: "", body: "", next: null }, rec);
      if (!r.id) { r.id = newId(); r.created = now; }
      r.updated = now;
      await B.set("r:" + r.id, await seal(r));
      if (cache) cache.set(r.id, r);
      return r;
    }
    async function get(id) { return (await loadAll()).get(id) || null; }
    async function remove(id) { need(); await B.del("r:" + id); if (cache) cache.delete(id); }
    // all({ kind, topic, text, due }) : due = records whose next date is today or earlier
    async function all(f = {}) {
      const words = (f.text || "").toLowerCase().split(/\s+/).filter(Boolean), t = today();
      return [...(await loadAll()).values()].filter((r) =>
        (!f.kind || r.kind === f.kind) && (!f.topic || r.topic === f.topic) &&
        (!f.due || (r.next && r.next <= t)) &&
        words.every((w) => (r.title + " " + r.body + " " + r.topic + " " + r.kind).toLowerCase().includes(w)))
        .sort((a, b) => (b.updated || "").localeCompare(a.updated || ""));
    }
    async function exportBackup() {
      const data = {};
      for (const k of await B.keys()) data[k] = await B.get(k);
      return JSON.stringify({ app: "life-tracker", v: VERSION, saved: new Date().toISOString(), data });
    }
    async function importBackup(json) {
      const b = JSON.parse(json);
      if (b.app !== "life-tracker" || !b.data || !b.data.meta) throw new Error("not a Life Tracker backup");
      lock(); await B.clear();
      for (const [k, v] of Object.entries(b.data)) await B.set(k, v);
    }
    return { isSetUp, setUp, unlock, lock, rewrap, put, get, remove, all, exportBackup, importBackup,
      get unlocked() { return !!key; } };
  }


  // ---------- 2026-12-13: the plain store (no passphrase, no lock) ----------
  // Records are kept as ordinary objects in this browser's own database ("lt-plain"). The older encrypted
  // store ("lt-store") is not read or changed, so nothing in it is lost. Same calls as createStore, so the
  // screens do not change; unlock, lock and the passphrase calls simply do nothing.
  function createPlainStore(backend) {
    const B = backend || idbBackend("lt-plain");
    const newId = () => Date.now().toString(36) + "-" + b64(rand(6)).replace(/[+/=]/g, "");
    const today = () => { const d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };
    async function loadAll() {
      const out = new Map();
      for (const k of await B.keys()) if (String(k).startsWith("r:")) out.set(String(k).slice(2), await B.get(k));
      return out;
    }
    async function put(rec) {
      const now = new Date().toISOString();
      const r = Object.assign({ kind: "note", topic: "", title: "", body: "", next: null }, rec);
      if (!r.id) { r.id = newId(); r.created = now; }
      r.updated = now;
      await B.set("r:" + r.id, r);
      return r;
    }
    async function get(id) { return (await B.get("r:" + id)) || null; }
    async function remove(id) { await B.del("r:" + id); }
    async function all(f = {}) {
      const words = (f.text || "").toLowerCase().split(/\s+/).filter(Boolean), t = today();
      return [...(await loadAll()).values()].filter((r) =>
        (!f.kind || r.kind === f.kind) && (!f.topic || r.topic === f.topic) &&
        (!f.due || (r.next && r.next <= t)) &&
        words.every((w) => (r.title + " " + r.body + " " + r.topic + " " + r.kind).toLowerCase().includes(w)))
        .sort((a, b) => (b.updated || "").localeCompare(a.updated || ""));
    }
    async function exportBackup() {
      const data = {};
      for (const k of await B.keys()) data[k] = await B.get(k);
      return JSON.stringify({ app: "life-tracker", plain: true, v: VERSION, saved: new Date().toISOString(), data });
    }
    async function importBackup(json) {
      const b = JSON.parse(json);
      if (b.app !== "life-tracker" || !b.data) throw new Error("not a Life Tracker backup");
      if (!b.plain) throw new Error("this backup is from the old passphrase version, which this version cannot open");
      await B.clear();
      for (const [k, v] of Object.entries(b.data)) await B.set(k, v);
    }
    const none = async () => true;
    return { isSetUp: none, setUp: none, unlock: none, lock() {}, rewrap: none, put, get, remove, all, exportBackup, importBackup,
      get unlocked() { return true; } };
  }

  const api = { createStore, createPlainStore, memoryBackend, idbBackend, ROUNDS };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.LTStore = api;
})(typeof window !== "undefined" ? window : globalThis);

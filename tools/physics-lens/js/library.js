// Phase K1: the My files shelf. A Library pack (a .zip of one subject folder with contents.json at the top, made on the
// Mac by make-pack.py) is read here, checked, kept in IndexedDB on this device (database pl-library, one pack per subject)
// and listed at the foot of the contents: Subject › Topic › sub-topic › files. A file opens over the app as a blob URL.
// No dependencies; nothing from a pack goes to the network or to the service worker's cache.

// ---------- reading a zip: the central directory, then each entry (stored, or deflated via DecompressionStream) ----------
const u16 = (v, o) => v.getUint16(o, true), u32 = (v, o) => v.getUint32(o, true);
const utf8 = new TextDecoder('utf-8');

let CRC_TABLE;
function crc32(bytes){
  if (!CRC_TABLE){
    CRC_TABLE = new Uint32Array(256);
    for (let n = 0; n < 256; n++){ let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; CRC_TABLE[n] = c >>> 0; }
  }
  let c = 0xFFFFFFFF;
  for (let i = 0; i < bytes.length; i++) c = CRC_TABLE[(c ^ bytes[i]) & 0xFF] ^ (c >>> 8);
  return (c ^ 0xFFFFFFFF) >>> 0;
}

// the entries of a zip: Map name → { method, crc, csize, size, at (local header offset) }
export function zipEntries(buf){
  const v = new DataView(buf), n = buf.byteLength;
  let end = -1;
  for (let i = n - 22; i >= Math.max(0, n - 22 - 0xFFFF); i--) if (u32(v, i) === 0x06054b50){ end = i; break; }
  if (end < 0) throw new Error('This file isn’t a zip (no table of contents at its end).');
  const count = u16(v, end + 10), cdOff = u32(v, end + 16);
  if (count === 0xFFFF || cdOff === 0xFFFFFFFF) throw new Error('This zip is too big for the app (zip64).');
  const out = new Map();
  let p = cdOff;
  for (let k = 0; k < count; k++){
    if (p + 46 > n || u32(v, p) !== 0x02014b50) throw new Error('This zip’s table of contents is damaged.');
    const flags = u16(v, p + 8), nl = u16(v, p + 28), xl = u16(v, p + 30), cl = u16(v, p + 32);
    const name = utf8.decode(new Uint8Array(buf, p + 46, nl));
    out.set(name, { method: u16(v, p + 10), crc: u32(v, p + 16), csize: u32(v, p + 20), size: u32(v, p + 24), at: u32(v, p + 42), locked: !!(flags & 1) });
    p += 46 + nl + xl + cl;
  }
  return out;
}

// one entry's bytes, checked against its CRC
export async function zipRead(buf, e){
  if (e.locked) throw new Error('A file in this zip is password-protected.');
  const v = new DataView(buf);
  if (u32(v, e.at) !== 0x04034b50) throw new Error('A file in this zip is damaged.');
  const start = e.at + 30 + u16(v, e.at + 26) + u16(v, e.at + 28);
  const raw = new Uint8Array(buf, start, e.csize);
  let bytes;
  if (e.method === 0) bytes = raw.slice();
  else if (e.method === 8){
    const stream = new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
    bytes = new Uint8Array(await new Response(stream).arrayBuffer());
  } else throw new Error('A file in this zip is packed in a way the app can’t read.');
  if (bytes.length !== e.size || crc32(bytes) !== e.crc) throw new Error('A file in this zip is damaged (its check sum is wrong).');
  return bytes;
}

// ---------- contents.json, format 1 (see ~/Desktop/Library/CLAUDE.md) ----------
export const KINDS = ['notes', 'worksheet', 'homework', 'exam', 'study-guide', 'lab', 'slides', 'textbook', 'summary', 'reference', 'project', 'other'];
const text = (x, max = 200) => typeof x === 'string' && x.trim() ? x.trim().slice(0, max) : null;
// a path inside the zip: relative, forward slashes, no '..' or '.' parts, no control characters
export const safePath = (p) => typeof p === 'string' && p.length > 0 && p.length < 1024 && !/[\\\u0000-\u001f]/.test(p)
  && !p.startsWith('/') && p.split('/').every(s => s && s !== '.' && s !== '..');

// a checked pack: { subject, made, topics: [{ name, subtopics }], items: [{ file, topic, subtopic, kind, title, bytes }], left: [why…] }
export function checkContents(json, entries){
  if (!json || typeof json !== 'object' || Array.isArray(json)) throw new Error('contents.json isn’t a list of the pack’s files.');
  if (json.format !== 1) throw new Error(`This pack is format ${String(json.format).slice(0, 10)}; the app reads format 1. Make the pack again on the Mac.`);
  const subject = text(json.subject, 80);
  if (!subject) throw new Error('contents.json doesn’t say which subject the pack is.');
  if (!Array.isArray(json.topics) || !Array.isArray(json.items)) throw new Error('contents.json has no topics or no items.');
  const topics = json.topics.slice(0, 200).map(t => ({ name: text(t?.name), subtopics: Array.isArray(t?.subtopics) ? t.subtopics.map(s => text(s)).filter(Boolean).slice(0, 200) : [] }))
    .filter(t => t.name);
  const items = [], left = [], seen = new Set();
  for (const it of json.items.slice(0, 5000)){
    const file = it?.file, e = safePath(file) && entries.get(file);
    if (!safePath(file)){ left.push(`${String(file).slice(0, 120)}: its path points outside the pack`); continue; }
    if (!e || file.endsWith('/')){ left.push(`${file}: not in the zip`); continue; }
    if (seen.has(file)) continue;
    seen.add(file);
    const name = file.split('/').pop();
    items.push({ file, topic: text(it.topic), subtopic: text(it.subtopic), kind: KINDS.includes(it.kind) ? it.kind : 'other',
      title: text(it.title) || name, bytes: e.size });
  }
  return { subject, made: text(json.made, 20), topics, items, left };
}

// read a pack from a zip's bytes: the checked contents and each listed file's bytes
export async function readPack(buf){
  const entries = zipEntries(buf), c = entries.get('contents.json');
  if (!c) throw new Error('This zip has no contents.json at its top, so it isn’t a Library pack.');
  let json;
  try { json = JSON.parse(utf8.decode(await zipRead(buf, c))); } catch (err){ throw new Error(err instanceof SyntaxError ? 'contents.json isn’t valid JSON.' : err.message); }
  const pack = checkContents(json, entries), files = new Map();
  for (const it of pack.items) files.set(it.file, (await zipRead(buf, entries.get(it.file))).buffer);
  return { pack, files };
}

// ---------- IndexedDB: pl-library, stores packs (by subject) and files (by [subject, path]) ----------
const DB = 'pl-library';
function db(){
  return new Promise((ok, bad) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => { const d = r.result; d.createObjectStore('packs', { keyPath: 'subject' }); d.createObjectStore('files', { keyPath: ['subject', 'path'] }); };
    r.onsuccess = () => ok(r.result);
    r.onerror = () => bad(r.error);
  });
}
async function tx(stores, mode, fn){
  const d = await db();
  try {
    return await new Promise((ok, bad) => {
      const t = d.transaction(stores, mode), res = fn(t);
      t.oncomplete = () => ok(res?.result ?? res);
      t.onerror = t.onabort = () => bad(t.error);
    });
  } finally { d.close(); }
}
const ofSubject = (s) => IDBKeyRange.bound([s, ''], [s, '￿']);

// keep a read pack (Load pack replaces that subject's old one)
export function storePack({ pack, files }, name){
  return tx(['packs', 'files'], 'readwrite', (t) => {
    const fs = t.objectStore('files');
    fs.delete(ofSubject(pack.subject));
    for (const [path, data] of files) fs.put({ subject: pack.subject, path, data });
    t.objectStore('packs').put({ ...pack, name: String(name || '').slice(0, 200), loaded: new Date().toISOString().slice(0, 10) });
  });
}
// every kept pack, checked again on read (only what the shelf shows: strings stay strings, kinds from the list)
export async function listPacks(){
  try {
    const all = await tx(['packs'], 'readonly', t => t.objectStore('packs').getAll());
    return (all || []).filter(p => p && text(p.subject) && Array.isArray(p.topics) && Array.isArray(p.items)).map(p => ({
      subject: text(p.subject, 80), made: text(p.made, 20), loaded: text(p.loaded, 20), name: text(p.name),
      topics: p.topics.filter(t => text(t?.name)).map(t => ({ name: text(t.name), subtopics: (Array.isArray(t.subtopics) ? t.subtopics : []).map(s => text(s)).filter(Boolean) })),
      items: p.items.filter(i => safePath(i?.file)).map(i => ({ file: i.file, topic: text(i.topic), subtopic: text(i.subtopic),
        kind: KINDS.includes(i.kind) ? i.kind : 'other', title: text(i.title) || i.file.split('/').pop(), bytes: Number.isFinite(i.bytes) ? i.bytes : 0 })),
    })).sort((a, b) => a.subject.localeCompare(b.subject));
  } catch { return []; }
}
export async function readFile(subject, path){
  const rec = await tx(['files'], 'readonly', t => t.objectStore('files').get([subject, path]));
  return rec?.data instanceof ArrayBuffer ? rec.data : null;
}
export const removePack = (subject) => tx(['packs', 'files'], 'readwrite', (t) => { t.objectStore('files').delete(ofSubject(subject)); t.objectStore('packs').delete(subject); });

// ---------- the shelf ----------
// only these open inside the app; anything else (html, svg, docs) is offered as a download, never rendered
const VIEW = { pdf: 'application/pdf', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp', txt: 'text/plain' };
export const sizeText = (b) => b >= 1e6 ? `${(b / 1e6).toFixed(1)} MB` : b >= 1e3 ? `${Math.round(b / 1e3)} KB` : `${b} B`;
const KIND_NAME = { 'study-guide': 'study guide' };

// el: the shelf's section. Builds its own contents; call refresh() after the page is shown.
export function createShelf(el){
  const mk = (tag, props = {}, kids = []) => { const e = document.createElement(tag); Object.assign(e, props); for (const k of kids) e.append(k); return e; };
  const pick = mk('input', { type: 'file', accept: '.zip,application/zip', id: 'libFile', hidden: true });
  const load = mk('button', { id: 'libLoad', className: 'go', textContent: 'Load pack', title: 'Pick a pack (.zip) made on your Mac. It replaces the old pack for that subject.' });
  const search = mk('input', { type: 'search', id: 'libSearch', placeholder: 'Search my files', autocomplete: 'off' });
  search.setAttribute('aria-label', 'Search my files');
  const say = mk('p', { id: 'libSay', className: 'libsay' }), list = mk('div', { id: 'libList' });
  say.setAttribute('aria-live', 'polite');
  let packs = [];
  el.replaceChildren(mk('h2', { textContent: 'My files' }),
    mk('p', { className: 'habout', textContent: 'Your own notes, homework and exams from your Library, kept on this device only. Make a pack on your Mac, move it here, then load it.' }),
    mk('div', { className: 'libbar' }, [load, search, pick]), say, list);
  load.onclick = () => pick.click();
  search.oninput = () => draw();
  pick.onchange = async () => {
    const f = pick.files?.[0]; pick.value = '';
    if (f) await loadFile(f);
  };

  async function loadFile(f){
    say.textContent = `Reading ${f.name}…`;
    try {
      const read = await readPack(await f.arrayBuffer());
      await storePack(read, f.name);
      const { pack } = read;
      say.textContent = `Loaded the ${pack.subject} pack: ${pack.items.length} file${pack.items.length === 1 ? '' : 's'}.`
        + (pack.left.length ? ` Left out ${pack.left.length}: ${pack.left.join('; ')}.` : '');
      await refresh(false);
    } catch (err){ say.textContent = `That pack didn’t load. ${err.message || err}`; }
  }

  // Subject › Topic › (sub-topic) › files; topics in the pack's learning order, files with no topic last
  function groups(p, q){
    const match = (i) => !q || [i.title, i.file, i.kind, i.topic, i.subtopic].some(s => s && s.toLowerCase().includes(q));
    const names = [...p.topics.map(t => t.name), ...new Set(p.items.map(i => i.topic).filter(t => t && !p.topics.some(x => x.name === t)))];
    const out = [...names, null].map(name => {
      const its = p.items.filter(i => i.topic === name && match(i)), subs = p.topics.find(t => t.name === name)?.subtopics || [];
      const order = [null, ...subs, ...new Set(its.map(i => i.subtopic).filter(s => s && !subs.includes(s)))];
      return { name, subs: order.map(s => ({ name: s, items: its.filter(i => i.subtopic === s) })).filter(s => s.items.length) };
    });
    return out.filter(g => g.subs.length);
  }
  function fileRow(p, i){
    const b = mk('button', { className: 'libfile', title: i.file.split('/').pop() }, [mk('span', { className: 'libttl', textContent: i.title }),
      mk('span', { className: 'htag libkind', textContent: KIND_NAME[i.kind] || i.kind }), mk('span', { className: 'libsize', textContent: sizeText(i.bytes) })]);
    b.dataset.file = i.file;
    b.onclick = () => open(p.subject, i);
    return mk('li', {}, [b]);
  }
  function draw(){
    const q = search.value.trim().toLowerCase();
    search.hidden = !packs.length;
    if (!packs.length){ list.replaceChildren(mk('p', { className: 'hsoon', textContent: 'No pack loaded on this device yet.' })); return; }
    list.replaceChildren(...packs.map(p => {
      const rm = mk('button', { className: 'librm', textContent: 'Remove pack', title: `Delete the ${p.subject} pack from this device (the Library on your Mac keeps it)` });
      // asked on the page, not with window.confirm: some browsers (the app's pane, home-screen apps) block that pop-up
      const yes = mk('button', { className: 'go librmyes', textContent: 'Yes, remove' }), no = mk('button', { className: 'librmno', textContent: 'No' });
      const ask = mk('div', { className: 'librmask', hidden: true }, [mk('span', { textContent: `Remove the ${p.subject} pack from this device? Your Library on the Mac keeps every file.` }), yes, no]);
      rm.onclick = () => { ask.hidden = false; no.focus(); };
      no.onclick = () => { ask.hidden = true; rm.focus(); };
      yes.onclick = async () => {
        yes.disabled = true;
        try { await removePack(p.subject); say.textContent = `Removed the ${p.subject} pack from this device.`; } catch (err){ say.textContent = `Couldn’t remove it. ${err.message || err}`; }
        await refresh(false);
      };
      const gs = groups(p, q);
      const sec = mk('section', { className: 'libsub' }, [mk('div', { className: 'libhead' }, [mk('h3', { textContent: p.subject }),
        mk('span', { className: 'hcount', textContent: `${p.items.length} file${p.items.length === 1 ? '' : 's'}${p.made ? ` · made ${p.made}` : ''}` }), rm]), ask,
        ...(gs.length ? gs.map(g => mk('details', { className: 'libtopic', open: true }, [mk('summary', { textContent: g.name || 'No topic' }),
          ...g.subs.map(s => s.name ? mk('div', { className: 'libsubtopic' }, [mk('h4', { textContent: s.name }), mk('ul', {}, s.items.map(i => fileRow(p, i)))])
            : mk('ul', {}, s.items.map(i => fileRow(p, i))))]))
          : [mk('p', { className: 'hsoon', textContent: 'No file matches your search.' })])]);
      sec.dataset.subject = p.subject;
      return sec;
    }));
  }
  async function refresh(clear = true){
    if (clear) say.textContent = '';
    packs = await listPacks();
    draw();
  }

  // the viewer: the file as a blob URL over the app, with Close (and Escape); the URL is freed on close
  let viewer = null, url = null;
  function close(){
    if (!viewer) return;
    viewer.remove(); viewer = null;
    if (url) URL.revokeObjectURL(url); url = null;
  }
  async function open(subject, i){
    close();
    const data = await readFile(subject, i.file).catch(() => null);
    if (!data){ say.textContent = `Couldn’t find ${i.title} on this device. Load the pack again.`; return; }
    const name = i.file.split('/').pop(), ext = (name.match(/\.([a-z0-9]+)$/i)?.[1] || '').toLowerCase(), type = VIEW[ext];
    url = URL.createObjectURL(new Blob([data], { type: type || 'application/octet-stream' }));
    const x = mk('button', { id: 'libViewClose', className: 'go', textContent: 'Close' });
    x.onclick = close;
    let body;
    if (type?.startsWith('image/')) body = mk('img', { src: url, alt: i.title, className: 'libframe' });
    else if (type) body = mk('iframe', { src: url, title: i.title, className: 'libframe' });
    else body = mk('p', { className: 'libnoview' }, ['The app can’t show this kind of file. ', mk('a', { href: url, download: name, textContent: `Save ${name}` })]);
    viewer = mk('div', { id: 'libViewer', className: 'libviewer' }, [mk('div', { className: 'libvbar' }, [mk('span', { className: 'libvttl', textContent: i.title }), x]), body]);
    viewer.setAttribute('role', 'dialog'); viewer.setAttribute('aria-label', i.title);
    document.body.append(viewer);
    x.focus();
  }
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && viewer){ close(); e.stopPropagation(); } });

  draw();
  return { refresh, load: loadFile, close, get packs(){ return packs; } };
}

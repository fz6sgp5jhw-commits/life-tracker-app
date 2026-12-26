// The app's one saved connection (2026-12-22): assignments, to-dos and calendar events all come through your bridge.
// Its address and secret code are kept in this device's own store, never in the app's public code. Setup: bridge/SETUP.md.
(function (root) {
  "use strict";
  const URL_OK = /^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/;
  const NAME = "Assignments bridge";   // the record's old name, kept so devices that are already connected stay connected
  function create(store) {
    const setting = async () => (await store.all({ kind: "setting" })).find(x => x.title === NAME) || null;
    async function call(set, body) {
      let j;
      try { const r = await fetch(set.url, { method: "POST", body: JSON.stringify(Object.assign({ code: set.code }, body)) }); j = await r.json(); }   // sent as plain text: no extra preflight request
      catch (e) { throw new Error(body.op === "events" ? "Couldn't reach your calendar just now." : "Couldn't reach the bridge. Your ticks are saved here and will sync next time."); }
      if (!j || !j.ok) throw new Error(j && j.error === "not allowed" ? "The bridge didn't accept the code. Run connectCode in the bridge and paste it again."
        : j && j.error === "unknown request" ? "OLD_BRIDGE" : ((j && j.error) || "The bridge didn't answer."));
      return j;
    }
    // This month and the next. null = this device isn't connected yet.
    async function calendar() {
      const set = await setting();
      if (!set) return null;
      const j = await call(set, { op: "events", months: true });
      const evs = (Array.isArray(j.events) ? j.events : []).filter(e => e && typeof e.start === "string" && typeof e.end === "string")
        .map(e => ({ id: String(e.id || ""), title: String(e.title || "(no title)"), where: String(e.where || ""), allDay: !!e.allDay, start: e.start, end: e.end }));
      return { at: Date.now(), evs };
    }
    return { NAME, setting, call, calendar };
  }
  root.LTBridge = { create, URL_OK };
})(window);

// Google sign-in for the app (merger phase M3).
// Uses Google Identity Services: you approve access in Google's own window; the app gets a short-lived
// access token (about 1 hour) that is kept in memory only, never saved. When it runs out, the app asks
// Google again quietly; if Google needs you, it shows its window again.
// Scope: your calendar's events (read now; moving study blocks later). Nothing else.
(function (root) {
  "use strict";
  const CLIENT_ID = "289273027632-6b6c2t1cq55uuhr84b3fgsqgorkv7roh.apps.googleusercontent.com";   // public, not a secret
  const SCOPE = "https://www.googleapis.com/auth/calendar.events";
  let token = null, expires = 0, client = null, waiting = null;

  function loadGis() {
    if (root.google && root.google.accounts) return Promise.resolve();
    return new Promise((ok, no) => {
      const s = document.createElement("script");
      s.src = "https://accounts.google.com/gsi/client"; s.async = true;
      s.onload = ok; s.onerror = () => no(new Error("Couldn't reach Google. Check your connection."));
      document.head.appendChild(s);
    });
  }
  async function getToken(interactive) {
    if (token && Date.now() < expires - 60000) return token;
    await loadGis();
    if (!client) client = root.google.accounts.oauth2.initTokenClient({
      client_id: CLIENT_ID, scope: SCOPE,
      callback: (r) => { const w = waiting; waiting = null; if (!w) return;
        if (r.error) return w.no(new Error(r.error === "access_denied" ? "Access wasn't allowed." : "Google sign-in failed: " + r.error));
        token = r.access_token; expires = Date.now() + (r.expires_in || 3600) * 1000; w.ok(token); },
      error_callback: (e) => { const w = waiting; waiting = null; if (w) w.no(new Error(e && e.type === "popup_closed" ? "The Google window was closed." : "Google sign-in was blocked.")); }
    });
    return new Promise((ok, no) => { waiting = { ok, no }; client.requestAccessToken({ prompt: interactive ? "" : "none" }); });
  }
  async function api(path, params, interactive) {
    const t = await getToken(interactive);
    const url = "https://www.googleapis.com/calendar/v3/" + path + (params ? "?" + new URLSearchParams(params) : "");
    const r = await fetch(url, { headers: { Authorization: "Bearer " + t } });
    if (r.status === 401) { token = null; return api(path, params, true); }
    if (!r.ok) throw new Error("Google Calendar answered " + r.status);
    return r.json();
  }
  // Events between two Dates on your main calendar, in time order, repeating events expanded.
  async function events(from, to, interactive) {
    const out = []; let pageToken;
    do {
      const r = await api("calendars/primary/events", Object.assign({ timeMin: from.toISOString(), timeMax: to.toISOString(),
        singleEvents: "true", orderBy: "startTime", maxResults: "250" }, pageToken ? { pageToken } : {}), interactive);
      (r.items || []).forEach((e) => out.push({ id: e.id, title: e.summary || "(no title)", where: e.location || "",
        start: e.start.dateTime || e.start.date, end: e.end.dateTime || e.end.date, allDay: !e.start.dateTime, link: e.htmlLink }));
      pageToken = r.nextPageToken;
    } while (pageToken);
    return out;
  }
  // Read-only access to one spreadsheet, asked for separately and only when you import (M3).
  const SHEETS_SCOPE = "https://www.googleapis.com/auth/spreadsheets.readonly";
  let sheetsToken = null, sheetsExp = 0, sheetsClient = null, sheetsWait = null;
  async function sheetsTok() {
    if (sheetsToken && Date.now() < sheetsExp - 60000) return sheetsToken;
    await loadGis();
    if (!sheetsClient) sheetsClient = root.google.accounts.oauth2.initTokenClient({ client_id: CLIENT_ID, scope: SHEETS_SCOPE,
      callback: (r) => { const w = sheetsWait; sheetsWait = null; if (!w) return; if (r.error) return w.no(new Error("Access to the Sheet wasn't allowed."));
        sheetsToken = r.access_token; sheetsExp = Date.now() + (r.expires_in || 3600) * 1000; w.ok(sheetsToken); },
      error_callback: () => { const w = sheetsWait; sheetsWait = null; if (w) w.no(new Error("The Google window was closed or blocked.")); } });
    return new Promise((ok, no) => { sheetsWait = { ok, no }; sheetsClient.requestAccessToken({ prompt: "" }); });
  }
  // The values of several tabs: { "To-dos": [[header...], [row...]], ... }. Dates come as day numbers.
  async function sheetTabs(sheetId, tabs) {
    const t = await sheetsTok(), q = new URLSearchParams({ valueRenderOption: "UNFORMATTED_VALUE", dateTimeRenderOption: "SERIAL_NUMBER" });
    tabs.forEach((name) => q.append("ranges", "'" + name.replace(/'/g, "''") + "'"));
    const r = await fetch("https://sheets.googleapis.com/v4/spreadsheets/" + encodeURIComponent(sheetId) + "/values:batchGet?" + q, { headers: { Authorization: "Bearer " + t } });
    if (r.status === 404) throw new Error("That Sheet wasn't found. Check the link.");
    if (r.status === 403) throw new Error("This Google account can't open that Sheet.");
    if (r.status === 400) {   // a missing tab fails the whole request: retry one tab at a time
      const out = {};
      for (const name of tabs) { try { Object.assign(out, await sheetTabs(sheetId, [name])); } catch (e) { out[name] = null; } }
      return out;
    }
    if (!r.ok) throw new Error("Google Sheets answered " + r.status);
    const j = await r.json(), out = {};
    tabs.forEach((name, i) => { out[name] = (j.valueRanges && j.valueRanges[i] && j.valueRanges[i].values) || []; });
    return out;
  }
  function signOut() {
    if (token && root.google && root.google.accounts) root.google.accounts.oauth2.revoke(token, () => {});
    if (sheetsToken && root.google && root.google.accounts) root.google.accounts.oauth2.revoke(sheetsToken, () => {});
    token = null; expires = 0; sheetsToken = null; sheetsExp = 0;
  }
  root.LTGoogle = { events, sheetTabs, signOut, get signedIn() { return !!token && Date.now() < expires; } };
})(window);

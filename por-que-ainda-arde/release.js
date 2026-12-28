/* The database enforces the release. The device clock is used only for display. */
(() => {
  "use strict";
  const RELEASE = Date.parse("2026-12-27T21:57:49-03:00");
  const API = "https://qunugdtpztdeipipcqvo.supabase.co/rest/v1/arde_release_pages";
  const KEY = "sb_publishable_noBSEVSZEb6SSNVTeFnkaQ_PqsdsK0J";
  async function query(params) {
    const res = await fetch(API + "?" + params, { headers: { apikey: KEY, Accept: "application/json" }, cache: "no-store", credentials: "omit" });
    if (!res.ok) throw new Error("A leitura ainda não pôde ser consultada.");
    const data = await res.json();
    if (!Array.isArray(data)) throw new Error("Resposta inválida.");
    return data;
  }
  async function available() {
    return (await query("select=page_number&page_number=eq.1&limit=1")).length === 1;
  }
  async function pages() {
    return query("select=page_number,body,summary&order=page_number.asc&limit=40");
  }
  function watch(callback) {
    let finished = false, running = false, timer;
    async function check() {
      if (finished || running) return;
      clearTimeout(timer);
      running = true;
      try { const released = await available(); callback(released, null); finished = released; }
      catch (error) { callback(false, error); }
      finally {
        running = false;
        if (!finished) timer = setTimeout(check, Math.max(1000, Math.min(30000, RELEASE - Date.now())));
      }
    }
    check();
    window.addEventListener("online", check);
    document.addEventListener("visibilitychange", () => { if (!document.hidden) check(); });
    return () => { finished = true; clearTimeout(timer); };
  }
  window.ArdeRelease = { RELEASE, available, pages, watch };
})();

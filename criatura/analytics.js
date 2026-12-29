/* Criatura: measurement starts only after a valid GA4 ID and reader consent. */
(() => {
  'use strict';
  if(new URLSearchParams(location.search).get('preview')==='1')return;
  const id = 'G-K19K4N6V0E';
  if (!/^G-[A-Z0-9]+$/.test(id)) return;
  const choiceKey = 'criatura-analytics-consent';
  const readKey = 'criatura-analytics-session-events';
  const getChoice = () => { try { return localStorage.getItem(choiceKey); } catch { return null; } };
  let allowed = false, loaded = false, state = null, timer, choice;
  const seen = new Set();
  function gtag(){ window.dataLayer.push(arguments); }
  function event(name, params = {}) {
    if (allowed && loaded) gtag('event', name, {book_title: 'Criatura', ...params});
  }
  function once(name, params = {}) {
    if (!allowed || !loaded || seen.has(name)) return;
    seen.add(name);
    try { sessionStorage.setItem(readKey, JSON.stringify([...seen])); } catch {}
    event(name, params);
  }
  // One chapter access per tab session, independently of the progress milestones.
  function recordChapter() {
    if (!allowed || !state || document.visibilityState !== 'visible') return;
    const n = state.chapter;
    if (!Number.isInteger(n) || n < 0 || n > 12) return;
    const title = document.getElementById('chapter')?.options[n]?.textContent?.trim() || (n === 0 ? 'Prólogo' : 'Capítulo ' + n);
    once('criatura_capitulo_' + String(n).padStart(2, '0'), {chapter_number: n, chapter_title: title});
  }
  function schedule() {
    clearTimeout(timer);
    if (!allowed || !state || document.visibilityState !== 'visible') return;
    recordChapter();
    const s = state;
    timer = setTimeout(() => {
      if (!allowed || state !== s || document.visibilityState !== 'visible') return;
      once('criatura_leitura_iniciada');
      // These are reached positions, not a claim that every earlier page was read.
      if (s.percent >= 25) once('criatura_chegou_25');
      if (s.percent >= 50) once('criatura_chegou_50');
      if (s.percent >= 75) once('criatura_chegou_75');
      if (s.lastPage) once('criatura_chegou_ao_final');
    }, 12000);
  }
  window.addEventListener('criatura:reading-position', e => {
    const s = e.detail;
    if (!s || !Number.isFinite(s.percent)) return;
    if (state && state.chapter === s.chapter && state.page === s.page && state.count === s.count) return;
    state = s;
    schedule();
  });
  document.addEventListener('visibilitychange', schedule);
  document.addEventListener('click', e => {
    const a = e.target.closest?.('a[href]');
    if (!a || !allowed) return;
    const ext = new URL(a.href, location.href).pathname.match(/\.(pdf|epub)$/i);
    if (ext) {
      const format = ext[1].toLowerCase();
      // Count clicks, not completed transfers. Keep distinct event names so the
      // author can compare both formats in standard reports without custom dimensions.
      event('criatura_download_' + format, {file_format: format});
    }
  });
  window.addEventListener('criatura:quote-shared', e => { const n=e.detail?.chapter; event('criatura_trecho_compartilhado', Number.isInteger(n)?{chapter_number:n}:{}); });
  function start() {
    allowed = true;
    window['ga-disable-' + id] = false;
    if (!loaded) {
      try { for (const v of JSON.parse(sessionStorage.getItem(readKey) || '[]')) seen.add(v); } catch {}
      window.dataLayer = window.dataLayer || [];
      window.gtag = gtag;
      gtag('js', new Date());
      gtag('config', id, {allow_google_signals: false, allow_ad_personalization_signals: false});
      const s = document.createElement('script');
      s.async = true;
      s.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(id);
      document.head.append(s);
      loaded = true;
    }
    schedule();
  }
  function choose(value) {
    choice = value;
    try { localStorage.setItem(choiceKey, value); } catch {}
    if (value === 'yes') start();
    else {
      allowed = false;
      window['ga-disable-' + id] = true;
      clearTimeout(timer);
      seen.clear();
      try { sessionStorage.removeItem(readKey); } catch {}
    }
    panel.hidden = true;
    settings.setAttribute('aria-expanded', 'false');
  }
  // A small optional preference control only appears after the ID is configured.
  const css = document.createElement('style');
  css.textContent = ".criatura-privacy{position:relative;inset:auto;z-index:auto;width:min(100%,720px);box-sizing:border-box;margin:8px auto 28px;padding:0 16px;display:flex;flex-direction:column;align-items:center;gap:5px;font:14px/1.45 system-ui,sans-serif;color:#222}.criatura-privacy button{font:inherit;cursor:pointer;color:#222;background:#f6f1e8;border:1px solid #aaa;border-radius:5px;padding:6px 10px;min-height:40px}.criatura-privacy-panel{width:min(100%,310px);box-sizing:border-box;padding:14px;background:#f6f1e8;border:1px solid #aaa;border-radius:8px;margin-bottom:5px;text-align:left}.criatura-privacy-panel p{margin:0 0 10px}.criatura-privacy-panel button+button{margin-left:6px}.criatura-privacy [hidden]{display:none!important}";
  // Keep the preference button outside the reader's page-turn controls.
  css.textContent += "body.reader .criatura-privacy{position:relative;inset:auto;z-index:auto;text-align:center;padding:0 12px 12px;flex:none;align-self:center;margin:8px auto 0}body.reader .criatura-privacy-panel{position:static;text-align:left}body.reader.dark .criatura-privacy button,body.reader.dark .criatura-privacy-panel{background:#27241e;color:#ece5d8;border-color:#8b7c67}";
  document.head.append(css);
  const wrap = document.createElement('aside');
  wrap.className = 'criatura-privacy';
  wrap.setAttribute('aria-label','Preferências de estatísticas');
  const panel = document.createElement('div');
  panel.className = 'criatura-privacy-panel';
  panel.id = 'criatura-privacy-panel';
  panel.innerHTML = '<p>Você permite o uso de cookies do Google Analytics para contar visitas, downloads e progresso de leitura? Recusar não impede a leitura nem o download.</p>';
  for (const [v,label] of [['yes','Permitir'],['no','Recusar']]) {
    const b = document.createElement('button'); b.type = 'button'; b.textContent = label; b.onclick = () => choose(v); panel.append(b);
  }
  const settings = document.createElement('button');
  settings.type = 'button'; settings.textContent = 'Estatísticas';
  settings.setAttribute('aria-controls',panel.id);
  settings.onclick = () => { panel.hidden = !panel.hidden; settings.setAttribute('aria-expanded', String(!panel.hidden)); };
  wrap.append(panel,settings); const footer=document.querySelector('footer');if(footer&&!document.body.classList.contains('reader'))footer.after(wrap);else document.body.append(wrap);
  choice = getChoice();
  panel.hidden = choice === 'yes' || choice === 'no';
  settings.setAttribute('aria-expanded', String(!panel.hidden));
  if (choice === 'yes') start();
})();

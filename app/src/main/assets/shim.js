// ======================================================================
//  Camada de compatibilidade.
//  Os arquivos da extensão (background.js, content.js, japanese.js, overlay.css)
//  rodam aqui SEM alterações. Este arquivo finge o ambiente que eles esperam:
//    • chrome.storage.local  → localStorage
//    • chrome.runtime        → mensagens entre content.js e background.js
//    • fetch (LRCLIB/Google) → requisições feitas pelo Kotlin (sem CORS)
//    • navigator.mediaSession + <video> → título/capa/posição vindos do player nativo
//  O Kotlin chama window.__lsyt.onNative / onArt / show / hide / insets.
// ======================================================================
(() => {
  'use strict';
  const now = () => performance.now();

  // ---------- chrome.storage.local ----------
  // Usa localStorage; se ele não estiver disponível, guarda só na memória (some ao fechar).
  const PFX = 'cs:';
  const mem = new Map();
  let useLs = true;
  try { localStorage.setItem('__t', '1'); localStorage.removeItem('__t'); } catch (e) { useLs = false; }
  const asList = k => (Array.isArray(k) ? k : [k]);
  const allKeys = () => (useLs ? Object.keys(localStorage).filter(x => x.startsWith(PFX)).map(x => x.slice(PFX.length)) : [...mem.keys()]);
  const rawGet = k => (useLs ? localStorage.getItem(PFX + k) : mem.get(k));
  const rawSet = (k, s) => { if (useLs) localStorage.setItem(PFX + k, s); else mem.set(k, s); };
  const rawDel = k => { if (useLs) localStorage.removeItem(PFX + k); else mem.delete(k); };
  const lsGet = k => {
    try { const v = rawGet(k); return v == null ? undefined : JSON.parse(v); } catch (e) { return undefined; }
  };
  function lsSet(k, v) {
    const s = JSON.stringify(v);
    try { rawSet(k, s); return; } catch (e) { /* cheio */ }
    try { // libera o cache de letras e traduções e tenta de novo
      allKeys().filter(x => x.startsWith('lc|') || x === 'lc-index' || x.startsWith('tr|') || x === 'tr-index').forEach(rawDel);
      rawSet(k, s);
    } catch (e2) { /* sem espaço */ }
  }
  const local = {
    get(keys) {
      const out = {};
      if (keys == null) {
        allKeys().forEach(k => { out[k] = lsGet(k); });
      } else if (typeof keys === 'object' && !Array.isArray(keys)) {
        Object.keys(keys).forEach(k => { const v = lsGet(k); out[k] = v === undefined ? keys[k] : v; });
      } else {
        asList(keys).forEach(k => { const v = lsGet(k); if (v !== undefined) out[k] = v; });
      }
      return Promise.resolve(out);
    },
    set(obj) { Object.entries(obj).forEach(([k, v]) => lsSet(k, v)); return Promise.resolve(); },
    remove(keys) {
      asList(keys).forEach(k => { try { rawDel(k); } catch (e) { /* ok */ } });
      return Promise.resolve();
    }
  };

  // ---------- chrome.runtime (content.js ⇄ background.js) ----------
  const listeners = [];
  const runtime = {
    onMessage: { addListener: fn => listeners.push(fn) },
    sendMessage(msg) {
      // a capa já chega do Kotlin como data URL; devolve ela mesma para extrair as cores
      if (msg && msg.type === 'image') return Promise.resolve(msg.url && String(msg.url).startsWith('data:') ? msg.url : null);
      return new Promise(resolve => {
        let answered = false;
        const respond = v => { if (!answered) { answered = true; resolve(v); } };
        let waiting = false;
        for (const fn of listeners) {
          let r;
          try { r = fn(JSON.parse(JSON.stringify(msg)), {}, respond); } catch (e) { r = undefined; }
          if (r === true) { waiting = true; break; }
        }
        if (!waiting) respond(undefined);
      });
    }
  };
  const fakeChrome = {
    runtime,
    storage: { local },
    action: { onClicked: { addListener() {} } },
    tabs: { sendMessage: () => Promise.resolve() }
  };
  try { Object.defineProperty(window, 'chrome', { value: fakeChrome, configurable: true, writable: true }); } catch (e) { window.chrome = fakeChrome; }

  // ---------- fetch: LRCLIB, Google Tradutor, MyMemory e ichi.moe passam pelo Kotlin ----------
  const realFetch = window.fetch ? window.fetch.bind(window) : null;
  const HOSTS = /^https:\/\/(lrclib\.net|translate\.googleapis\.com|api\.mymemory\.translated\.net|ichi\.moe)\//;
  let httpId = 0;
  const pend = new Map();
  window.__http = (id, status, body) => {
    const done = pend.get(id);
    if (done) { pend.delete(id); done(status, body); }
  };
  window.fetch = function (input, opts) {
    const url = typeof input === 'string' ? input : (input && input.url) || '';
    if (!HOSTS.test(url)) return realFetch ? realFetch(input, opts) : Promise.reject(new TypeError('bloqueado'));
    return new Promise((resolve, reject) => {
      const id = ++httpId;
      const sig = opts && opts.signal;
      const abort = () => { pend.delete(id); reject(new DOMException('cancelado', 'AbortError')); };
      if (sig) {
        if (sig.aborted) return abort();
        sig.addEventListener('abort', abort, { once: true });
      }
      const method = (opts && opts.method ? String(opts.method) : 'GET').toUpperCase();
      const body = (opts && opts.body != null) ? String(opts.body) : '';
      let contentType = '';
      if (opts && opts.headers) {
        if (typeof opts.headers.get === 'function') contentType = opts.headers.get('Content-Type') || '';
        else contentType = opts.headers['Content-Type'] || opts.headers['content-type'] || '';
      }
      const followRedirects = !(opts && opts.redirect === 'manual');
      pend.set(id, (status, resBody) => {
        if (!status) return reject(new TypeError('sem conexão'));
        resolve({
          ok: status >= 200 && status < 300,
          status,
          type: (!followRedirects && status >= 300 && status < 400) ? 'opaqueredirect' : 'basic',
          headers: { get: () => null },
          json: () => Promise.resolve().then(() => JSON.parse(resBody)),
          text: () => Promise.resolve(resBody)
        });
      });
      if (typeof Android.httpReq === 'function') {
        Android.httpReq(id, url, method, body, contentType, followRedirects);
      } else {
        Android.http(id, url);
      }
    });
  };

  // ---------- Relógio do player (posição enviada pelo Android ~1x/s) ----------
  const clk = { base: 0, wall: 0, playing: false, speed: 1, dur: 0 };
  const cur = () => (clk.playing ? clk.base + ((now() - clk.wall) / 1000) * clk.speed : clk.base);

  // <video> de mentira: o content.js só lê currentTime/duration/paused e escreve currentTime (pular)
  const vid = document.createElement('div');
  vid.id = 'lsyt-fakevideo';
  vid.hidden = true;
  document.body.appendChild(vid);
  Object.defineProperties(vid, {
    currentTime: {
      get: cur,
      set(v) { clk.base = Math.max(0, +v || 0); clk.wall = now(); Android.seekTo(clk.base * 1000); }
    },
    duration: { get: () => clk.dur },
    paused: { get: () => !clk.playing },
    ended: { get: () => false },
    seeking: { get: () => false },
    playbackRate: { get: () => clk.speed }
  });
  const qs0 = document.querySelector.bind(document);
  document.querySelector = sel => (sel === 'video' ? vid : qs0(sel));

  // navigator.mediaSession de mentira
  const meta = { title: '', artist: '', album: '', artwork: [] };
  let track = { key: '', since: 0, artReady: false, artKey: '' };
  let art = null;
  const session = {
    get metadata() {
      if (!meta.title) return null;
      // dá um tempinho para a capa chegar antes da letra começar a carregar
      if (!track.artReady && now() - track.since < 1800) return null;
      return meta;
    },
    set metadata(v) { /* ignorado */ },
    playbackState: 'none'
  };
  try { Object.defineProperty(navigator, 'mediaSession', { configurable: true, get: () => session }); } catch (e) { /* ok */ }

  function applyArt() {
    if (!art || art.key !== track.artKey) return;
    meta.artwork = [{ src: art.data }];
    track.artReady = true;
    if (window.__lsyt && typeof window.__lsyt.onArtUpdate === 'function') {
      try { window.__lsyt.onArtUpdate(art.data); } catch (e) { /* ok */ }
    }
  }

  // ---------- API chamada pelo Kotlin ----------
  window.__lsyt = {
    onNative(s) {
      if (!s || s.none) { meta.title = ''; clk.playing = false; return; }
      const t = now();
      const drift = s.pos - cur();
      // pequenas diferenças são corrigidas aos poucos; saltos grandes (busca na barra) valem direto
      clk.base = (s.playing && clk.playing && Math.abs(drift) < 0.3) ? cur() + drift * 0.5 : s.pos;
      clk.wall = t;
      clk.playing = !!s.playing;
      clk.speed = s.speed || 1;
      clk.dur = s.duration || 0;
      const key = s.title + '|' + s.artist + '|' + Math.round(s.duration || 0);
      if (key !== track.key) {
        track = { key, since: t, artReady: false, artKey: s.artKey };
        meta.title = s.title; meta.artist = s.artist; meta.album = s.album; meta.artwork = [];
      }
      track.artKey = s.artKey;
      if (!track.artReady) applyArt();
    },
    onArt(key, data) {
      art = { key, data };
      if (track.artKey === key) applyArt();
    },
    // o content.js responde a {type:'toggle'} mostrando/ocultando o painel
    dispatch(msg) {
      listeners.forEach(fn => { try { fn(msg, {}, () => {}); } catch (e) { /* ok */ } });
    }
  };
})();

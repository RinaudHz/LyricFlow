// ======================================================================
//  Depois que o content.js montou o painel: liga o painel ao Android
//  (abrir/fechar, tela cheia/janela, margens do sistema, controles de mídia),
//  acrescenta ao menu ⚙ as seções "Tela e janela" e "Desempenho" e vigia a fluidez.
// ======================================================================
(() => {
  'use strict';
  const panel = document.querySelector('.lsyt-panel');
  if (!panel) { console.error('painel não encontrado'); return; }
  const L = window.__lsyt;
  const root = document.documentElement;
  const h = (tag, cls, text) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  };

  // ---------- Abrir / fechar / miniatura (PiP) / Modo TV (Samsung DeX) ----------
  let lastBig = null;
  let isMini = false;
  let isTv = false;
  let cinemaLocked = false;
  let cinemaTimer = 0;
  let hudTimer = 0;
  const hideMiniHud = () => { clearTimeout(hudTimer); panel.classList.remove('is-mini-hud'); };
  const showMiniHud = () => {
    panel.classList.add('is-mini-hud');
    clearTimeout(hudTimer);
    hudTimer = setTimeout(hideMiniHud, 3000);
  };
  const anyPopOpen = () => {
    const p = panel.querySelector('.lsyt-pop');
    const sb = panel.querySelector('.lsyt-search');
    return panel.dataset.menu === 'open' || (p && !p.hidden) || (sb && !sb.hidden);
  };
  const pokeTvControls = () => {
    if (!isTv || isMini) return;
    if (!cinemaLocked) panel.classList.remove('is-cinema');
    clearTimeout(cinemaTimer);
    if (!cinemaLocked && !anyPopOpen()) {
      cinemaTimer = setTimeout(() => {
        if (isTv && !isMini && !anyPopOpen()) panel.classList.add('is-cinema');
      }, 3500);
    }
  };
  const applyTvClass = on => {
    isTv = !!on;
    root.classList.toggle('is-tv', isTv);
    panel.classList.toggle('is-tv', isTv);
    if (!isTv) {
      cinemaLocked = false;
      clearTimeout(cinemaTimer);
      panel.classList.remove('is-cinema');
    } else {
      pokeTvControls();
    }
  };
  L.setTv = on => applyTvClass(on);

  ['pointermove', 'pointerdown', 'wheel'].forEach(ev => {
    panel.addEventListener(ev, () => pokeTvControls(), { passive: true });
  });

  // Atalhos de teclado / controle remoto no Samsung DeX / TV
  document.addEventListener('keydown', e => {
    if (!isTv || panel.hidden) return;
    const tag = e.target && e.target.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    pokeTvControls();
    if (e.code === 'Space') { e.preventDefault(); Android.playPause(); }
    else if (e.code === 'ArrowRight') {
      e.preventDefault();
      if (e.shiftKey) { const b = panel.querySelector('[aria-label^="Adiantar"]'); if (b) b.click(); }
      else Android.next();
    } else if (e.code === 'ArrowLeft') {
      e.preventDefault();
      if (e.shiftKey) { const b = panel.querySelector('[aria-label^="Atrasar"]'); if (b) b.click(); }
      else Android.previous();
    } else if (e.code === 'KeyT') { const b = panel.querySelector('.lsyt-toolbar .lsyt-pill'); if (b) b.click(); }
    else if (e.code === 'KeyP') { const bs = panel.querySelectorAll('.lsyt-toolbar .lsyt-pill'); if (bs[1]) bs[1].click(); }
    else if (e.code === 'KeyF') { const bs = panel.querySelectorAll('.lsyt-toolbar .lsyt-pill'); if (bs[2] && !bs[2].hidden) bs[2].click(); }
    else if (e.code === 'KeyC') {
      cinemaLocked = !cinemaLocked;
      panel.classList.toggle('is-cinema', cinemaLocked);
    }
  });
  const applyMiniClass = on => {
    isMini = !!on;
    LAY.mini = isMini;
    panel.classList.toggle('is-mini', isMini);
    if (isMini) {
      panel.dataset.menu = 'closed';
      const p = panel.querySelector('.lsyt-pop');
      if (p) p.hidden = true;
      const g = panel.querySelector('.lsyt-gear');
      if (g) g.setAttribute('aria-expanded', 'false');
    }
    hideMiniHud();
    refreshAll();
  };
  const toggleMini = on => {
    const next = on == null ? !isMini : !!on;
    if (next === isMini) return;
    applyMiniClass(next);
    try { Android.setMini(next); } catch (e) { /* ok */ }
  };

  const toggle = () => L.dispatch({ type: 'toggle' });
  L.show = (big, mini) => {
    lastBig = !!big;
    panel.classList.toggle('is-big', !!big);
    applyMiniClass(!!mini);
    if (panel.hidden) toggle();
  };
  L.hide = () => {
    applyMiniClass(false);
    if (!panel.hidden) toggle();
  };
  L.setMini = on => applyMiniClass(!!on);

  // o "×" do painel recolhe a janela flutuante (volta a ser só o botão)
  panel.addEventListener('click', e => {
    if (e.target.closest && e.target.closest('[aria-label^="Fechar"]')) setTimeout(() => Android.collapse(), 0);
  }, true);

  // o "⤢" alterna entre tela cheia e janela: avisa o Android para redimensionar
  new MutationObserver(() => {
    const big = panel.classList.contains('is-big');
    if (big !== lastBig) { lastBig = big; LAY.big = big; Android.setBig(big); refreshAll(); }
  }).observe(panel, { attributes: true, attributeFilter: ['class'] });

  // ---------- Margens do sistema ----------
  L.insets = (t, r, b, l) => {
    root.style.setProperty('--it', t + 'px'); root.style.setProperty('--ir', r + 'px');
    root.style.setProperty('--ib', b + 'px'); root.style.setProperty('--il', l + 'px');
  };

  // ---------- Controles de mídia + Miniatura (PiP) ----------
  const ICON = {
    prev: '<svg viewBox="0 0 24 24"><path d="M6 6h2v12H6zM9.5 12 18 18V6z"/></svg>',
    next: '<svg viewBox="0 0 24 24"><path d="M16 6h2v12h-2zM6 18l8.5-6L6 6z"/></svg>',
    play: '<svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>',
    pause: '<svg viewBox="0 0 24 24"><path d="M6 5h4v14H6zM14 5h4v14h-4z"/></svg>',
    pip: '<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2"/><rect x="12" y="11" width="6" height="5" rx="1" fill="currentColor" stroke="none"/></svg>',
    expand: '<svg viewBox="0 0 24 24"><path d="M7 14H5v5h5v-2H7v-3zm-2-4h2V7h3V5H5v5zm12 7h-3v2h5v-5h-2v3zM14 5v2h3v3h2V5h-5z"/></svg>',
    close: '<svg viewBox="0 0 24 24"><path d="M19 6.41 17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/></svg>'
  };

  // botão de Miniatura (PiP) no cabeçalho do painel, antes do Fechar
  const headControls = panel.querySelector('.lsyt-head .lsyt-controls');
  if (headControls) {
    const pipBtn = h('button', 'lsyt-btn lsyt-pip-btn');
    pipBtn.type = 'button';
    pipBtn.title = 'Modo miniatura (permanece na tela fora do YouTube)';
    pipBtn.setAttribute('aria-label', 'Miniatura');
    pipBtn.innerHTML = ICON.pip;
    pipBtn.addEventListener('click', () => toggleMini(true));
    const closeBtn = headControls.querySelector('[aria-label^="Fechar"]');
    headControls.insertBefore(pipBtn, closeBtn || null);
  }

  const dock = h('div', 'lsyt-dock');
  const mk = (label, svg, fn, cls) => {
    const b = h('button', 'lsyt-dock-btn' + (cls ? ' ' + cls : ''));
    b.type = 'button';
    b.setAttribute('aria-label', label);
    b.innerHTML = svg;
    b.addEventListener('click', fn);
    return b;
  };
  const playBtn = mk('Tocar ou pausar', ICON.play, () => Android.playPause(), 'main');
  dock.append(mk('Anterior', ICON.prev, () => Android.previous()), playBtn, mk('Próxima', ICON.next, () => Android.next()));
  const ctlWrap = panel.querySelector('.lsyt-ctl');
  (ctlWrap || panel).append(dock);

  // Em tela cheia (TV/DeX), tocar na letra quando a gaveta está fechada alterna controles
  const vpEl = panel.querySelector('.lsyt-viewport');
  if (vpEl) {
    vpEl.addEventListener('click', () => {
      if (!isTv || isMini || anyPopOpen()) return;
      if (panel.classList.contains('is-cinema')) {
        cinemaLocked = false;
        pokeTvControls();
      } else {
        clearTimeout(cinemaTimer);
        panel.classList.add('is-cinema');
      }
    });
  }

  // HUD da Miniatura (aparece ao tocar na janelinha, igual ao YouTube Premium)
  const miniHud = h('div', 'lsyt-mini-hud');
  const mkMini = (label, svg, fn, cls) => {
    const b = h('button', 'lsyt-mini-btn' + (cls ? ' ' + cls : ''));
    b.type = 'button';
    b.setAttribute('aria-label', label);
    b.innerHTML = svg;
    b.addEventListener('click', e => { e.stopPropagation(); fn(); });
    return b;
  };
  const miniPlayBtn = mkMini('Tocar ou pausar', ICON.play, () => { Android.playPause(); showMiniHud(); }, 'main');
  miniHud.append(
    mkMini('Expandir painel', ICON.expand, () => toggleMini(false)),
    miniPlayBtn,
    mkMini('Recolher miniatura', ICON.close, () => Android.collapse())
  );
  panel.append(miniHud);

  // tocar na miniatura alterna o HUD (sem clicar nos versos)
  panel.addEventListener('click', e => {
    if (!isMini) return;
    if (e.target.closest && e.target.closest('.lsyt-mini-btn')) return;
    e.stopPropagation();
    if (panel.classList.contains('is-mini-hud')) hideMiniHud(); else showMiniHud();
  }, true);

  const baseOnNative = L.onNative;
  let wasPlaying = null;
  L.onNative = s => {
    baseOnNative(s);
    const p = !!(s && s.playing);
    if (p !== wasPlaying) {
      wasPlaying = p;
      const ic = p ? ICON.pause : ICON.play;
      playBtn.innerHTML = ic;
      miniPlayBtn.innerHTML = ic;
    }
  };

  // ---------- Textos que mencionavam o computador ----------
  const close = panel.querySelector('[aria-label^="Fechar"]');
  if (close) { close.title = 'Fechar (volta para o botão flutuante)'; close.setAttribute('aria-label', 'Fechar'); }
  panel.querySelectorAll('.lsyt-pop-hint').forEach(el => {
    el.textContent = el.textContent.replace('no seu computador', 'neste celular').replace('computador', 'celular');
  });

  // ======================================================================
  //  Desempenho
  //  auto = começa em "equilibrado" e cai para "leve" se a animação engasgar
  // ======================================================================
  const store = chrome.storage.local;
  let perfSetting = 'auto';
  let perfLevel = 'balanced';
  const applyPerf = () => { root.dataset.perf = perfSetting === 'auto' ? perfLevel : perfSetting; };
  applyPerf();
  store.get('lsyt-perf').then(r => {
    if (r && r['lsyt-perf']) perfSetting = r['lsyt-perf'];
    applyPerf(); refreshAll();
  });

  // mede os quadros enquanto o painel está visível (janelas de 2,5 s)
  let lastT = 0, t0 = 0, frames = 0, jank = 0, strikes = 0;
  function watch(t) {
    requestAnimationFrame(watch);
    if (panel.hidden || document.hidden) { lastT = 0; t0 = 0; frames = jank = strikes = 0; return; }
    if (lastT) {
      const dt = t - lastT;
      if (dt < 250) { frames++; if (dt > 26) jank++; } // >26 ms = perdeu pelo menos um quadro a 60 Hz
    }
    lastT = t;
    if (!t0) t0 = t;
    if (t - t0 >= 2500) {
      strikes = (frames > 40 && jank / frames > 0.22) ? strikes + 1 : 0;
      if (strikes >= 2 && perfSetting === 'auto' && perfLevel === 'balanced') {
        perfLevel = 'light'; applyPerf(); refreshAll(); strikes = 0;
      }
      frames = jank = 0; t0 = t;
    }
  }
  requestAnimationFrame(watch);

  // ======================================================================
  //  Tela e janela (valores guardados no Android; largura/altura/posição valem por orientação)
  // ======================================================================
  let LAY = {};
  try { LAY = JSON.parse(Android.getLayout()); } catch (e) { LAY = {}; }
  const send = o => { Object.assign(LAY, o); try { Android.setLayout(JSON.stringify(o)); } catch (e) { /* ok */ } };
  const applyVars = () => {
    root.style.setProperty('--ui', String((LAY.ui || 100) / 100));
    root.style.setProperty('--bgo', String((LAY.bg == null ? 100 : LAY.bg) / 100));
  };
  applyVars();

  const refreshers = [];
  const refreshAll = () => refreshers.forEach(fn => fn());

  function rangeRow(name, key, min, max, step, unit, instant, onlyWindow) {
    const row = h('label', 'lsyt-size-row');
    const rng = h('input', 'lsyt-range');
    rng.type = 'range'; rng.min = min; rng.max = max; rng.step = step;
    const val = h('span', 'lsyt-size-val');
    rng.addEventListener('input', () => {
      val.textContent = rng.value + unit;
      if (instant) { LAY[key] = +rng.value; applyVars(); }
    });
    rng.addEventListener('change', () => send({ [key]: +rng.value }));
    row.append(h('span', 'lsyt-size-name', name), rng, val);
    refreshers.push(() => {
      const v = LAY[key] == null ? min : LAY[key];
      rng.value = v; val.textContent = v + unit;
      if (onlyWindow) row.style.opacity = LAY.big ? '0.4' : '1';
    });
    return row;
  }

  function chipRow(options, get, set) {
    const row = h('div', 'lsyt-chips');
    const chips = options.map(([label, value]) => {
      const c = h('button', 'lsyt-chip', label);
      c.type = 'button';
      c.addEventListener('click', () => { set(value); refreshAll(); });
      row.append(c);
      return [c, value];
    });
    refreshers.push(() => chips.forEach(([c, v]) => c.setAttribute('aria-pressed', String(get() === v))));
    return row;
  }

  const secScreen = h('div', 'lsyt-pop-sec lsyt-screen-sec');
  const screenTitle = h('div', 'lsyt-pop-label');
  let orientMode = 'auto';
  const applyOrient = m => {
    orientMode = (m === 'landscape' || m === 'portrait') ? m : 'auto';
    try { if (typeof Android.setOrientation === 'function') Android.setOrientation(orientMode); } catch (e) { /* ok */ }
  };
  store.get('lsyt-orient').then(r => {
    if (r && r['lsyt-orient']) { applyOrient(r['lsyt-orient']); refreshAll(); }
  });
  refreshers.push(() => { screenTitle.textContent = 'Tela e modo · ' + (LAY.orient === 'landscape' ? 'deitado' : 'em pé'); });
  secScreen.append(
    screenTitle,
    chipRow(
      [['Tela cheia', 'big'], ['Miniatura (PiP)', 'mini']],
      () => (isMini ? 'mini' : 'big'),
      v => {
        if (v === 'mini') { toggleMini(true); return; }
        if (isMini) toggleMini(false);
        panel.classList.add('is-big');
      }
    ),
    h('div', 'lsyt-pop-label lsyt-pop-gap', 'Orientação (Tela deitada)'),
    chipRow(
      [['Automática', 'auto'], ['Tela deitada', 'landscape'], ['Em pé', 'portrait']],
      () => orientMode,
      v => { applyOrient(v); store.set({ 'lsyt-orient': v }); }
    ),
    h('div', 'lsyt-pop-label lsyt-pop-gap', 'Tamanhos'),
    rangeRow('Interface', 'ui', 70, 160, 5, '%', true),
    rangeRow('Fundo', 'bg', 20, 100, 5, '%', true),
    rangeRow('Miniatura', 'mw', 40, 92, 2, '%'),
    rangeRow('Botão', 'bubble', 40, 90, 2, 'dp'),
    h('div', 'lsyt-pop-hint', 'No modo Miniatura (PiP), a janela fica em 16:9 por cima de outros apps, pode ser arrastada livremente e mostra controles ao tocar.')
  );
  const reset = h('button', 'lsyt-chip', 'Restaurar tela');
  reset.type = 'button';
  reset.addEventListener('click', () => { send({ reset: true }); });
  secScreen.append(reset);

  const secPerf = h('div', 'lsyt-pop-sec lsyt-screen-sec');
  secPerf.append(
    h('div', 'lsyt-pop-label', 'Desempenho'),
    chipRow([['Automático', 'auto'], ['Máximo', 'max'], ['Equilibrado', 'balanced'], ['Leve', 'light']],
      () => perfSetting,
      v => { perfSetting = v; if (v === 'auto') perfLevel = 'balanced'; store.set({ 'lsyt-perf': v }); applyPerf(); }),
    h('div', 'lsyt-pop-hint', 'Automático começa equilibrado e passa para Leve sozinho se a animação engasgar. Máximo mantém todos os efeitos originais da extensão (desfoque, manchas animadas).'),
    h('div', 'lsyt-pop-label lsyt-pop-gap', 'Taxa de atualização da tela'),
    chipRow([['Máxima', 'max'], ['Automática', 'auto'], ['60 Hz', '60']], () => LAY.hz, v => send({ hz: v }))
  );
  const hzHint = h('div', 'lsyt-pop-hint');
  refreshers.push(() => { hzHint.textContent = LAY.hzInfo || ''; });
  secPerf.append(hzHint);

  const pop = panel.querySelector('.lsyt-pop');
  if (pop) {
    const slotScreen = pop.querySelector('.lsyt-boot-screen');
    const slotPerf = pop.querySelector('.lsyt-boot-perf');
    if (slotScreen) slotScreen.append(secScreen);
    else pop.insertBefore(secScreen, pop.children[5] || null);
    if (slotPerf) slotPerf.append(secPerf);
    else pop.insertBefore(secPerf, secScreen.nextSibling);
    new MutationObserver(() => {
      if (!pop.hidden || panel.dataset.menu === 'open') {
        refreshAll();
        clearTimeout(cinemaTimer);
        panel.classList.remove('is-cinema');
      } else if (isTv && !isMini) {
        pokeTvControls();
      }
    }).observe(panel, { attributes: true, attributeFilter: ['data-menu'] });
  }

  // o Android avisa quando algo muda (girou a tela, restaurou, conectou DeX/TV, etc.)
  L.layout = obj => {
    LAY = obj || {};
    if (typeof LAY.tv === 'boolean' && LAY.tv !== isTv) applyTvClass(LAY.tv);
    if (typeof LAY.mini === 'boolean' && LAY.mini !== isMini) {
      isMini = LAY.mini;
      panel.classList.toggle('is-mini', isMini);
      if (!isMini) hideMiniHud();
    }
    applyVars();
    refreshAll();
  };
  if (LAY.tv) applyTvClass(true);
  refreshAll();

  // começa recolhido: o Android abre o painel quando a pessoa toca no botão flutuante
  L.hide();
})();

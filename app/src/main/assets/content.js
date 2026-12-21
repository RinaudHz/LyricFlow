// LyricFlow — Copyright (c) 2026 RinaudHz (https://github.com/RinaudHz/LyricFlow) — MIT License
(() => {
  'use strict';
  if (window.__lsytLoaded) return;
  window.__lsytLoaded = true;
  Object.defineProperty(window, '__LYRICFLOW_META__', {
    value: Object.freeze({ app: 'LyricFlow', author: 'RinaudHz', repo: 'https://github.com/RinaudHz/LyricFlow', license: 'MIT' }),
    writable: false, configurable: false
  });

  const UI_I18N = {
    pt: {
      tabs: { tema: 'Tema', letra: 'Letra', texto: 'Texto', idioma: 'Idioma', tempo: 'Tempo' },
      tr: 'Tradução', rm: 'Pronúncia', tempo: 'Tempo',
      subAnim: 'Animações', subEdit: 'Edit', subKin: 'Cinética',
      secColors: 'Cores', secBg: 'Fundo', secAuto: 'Modo automático', secFont: 'Fonte', secSize: 'Tamanho',
      secAppLang: 'Idioma do app', secRuby: 'Furigana e Ruby (japonês)', secTrTo: 'Traduzir para',
      resetSizes: 'Restaurar tamanhos', useAuto: 'Usar auto', zero: 'Zerar',
      filterPh: 'Filtrar estilos…', adapt: 'Adaptativo', rand: 'Aleatório'
    },
    en: {
      tabs: { tema: 'Theme', letra: 'Lyrics', texto: 'Text', idioma: 'Language', tempo: 'Sync' },
      tr: 'Translate', rm: 'Pronounce', tempo: 'Sync',
      subAnim: 'Animations', subEdit: 'Edit', subKin: 'Kinetic',
      secColors: 'Colors', secBg: 'Background', secAuto: 'Auto mode', secFont: 'Font', secSize: 'Size',
      secAppLang: 'App language', secRuby: 'Furigana & Ruby (Japanese)', secTrTo: 'Translate to',
      resetSizes: 'Reset sizes', useAuto: 'Use auto', zero: 'Reset',
      filterPh: 'Filter styles…', adapt: 'Adaptive', rand: 'Random'
    },
    es: {
      tabs: { tema: 'Tema', letra: 'Letra', texto: 'Texto', idioma: 'Idioma', tempo: 'Tiempo' },
      tr: 'Traducción', rm: 'Pronunciación', tempo: 'Tiempo',
      subAnim: 'Animaciones', subEdit: 'Edit', subKin: 'Cinética',
      secColors: 'Colores', secBg: 'Fondo', secAuto: 'Modo automático', secFont: 'Fuente', secSize: 'Tamaño',
      secAppLang: 'Idioma de la app', secRuby: 'Furigana y Ruby (japonés)', secTrTo: 'Traducir a',
      resetSizes: 'Restaurar tamaños', useAuto: 'Usar auto', zero: 'Cero',
      filterPh: 'Filtrar estilos…', adapt: 'Adaptativo', rand: 'Aleatorio'
    }
  };
  const defUiLang = () => {
    const l = (navigator.language || 'pt').slice(0, 2).toLowerCase();
    return l === 'en' ? 'en' : l === 'es' ? 'es' : 'pt';
  };

  const LEAD = 0.18; // antecipa a linha um pouco, compensando a animação (segundos)
  const STEP = 0.1;  // passo do ajuste fino (Shift = 0,5 s)
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp01 = x => Math.min(1, Math.max(0, x));
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const NON_LATIN = /[\u0370-\u1FFF\u2E80-\uFFEF]/; // grego, cirílico, árabe, índico, tailandês, CJK, hangul...

  const THEMES = [
    ['capa', 'Capa'], ['aurora', 'Aurora'], ['neon', 'Neon'], ['sunset', 'Pôr do sol'],
    ['oceano', 'Oceano'], ['sakura', 'Sakura'], ['floresta', 'Floresta'], ['mono', 'Mono'],
    ['lavanda', 'Lavanda'], ['carmesim', 'Carmesim'], ['dourado', 'Dourado'], ['random', 'Aleatório']
  ];
  const ANIMS = [
    ['shuffle', 'Aleatório'],
    ['adaptive', 'Adaptativo'],
    ['karaoke', 'Karaokê'], ['zoom', 'Zoom'], ['wave', 'Onda'],
    ['bounce', 'Saltitante'], ['pop', 'Pop-in'], ['glow', 'Brilho'], ['slide', 'Deslize'],
    ['neon', 'Neon'], ['glitch', 'Glitch'], ['rainbow', 'Arco-íris'], ['typewriter', 'Digitação'],
    ['minimal', 'Simples'],
    // v1.6: 20 novas
    ['fade', 'Esmaecer'], ['blurfocus', 'Foco'], ['flip', 'Virada 3D'], ['slideup', 'Subida'],
    ['dropin', 'Queda'], ['underline', 'Sublinhado'], ['highlighter', 'Marca-texto'], ['shadow3d', 'Sombra 3D'],
    ['soft', 'Suave'], ['spotlight', 'Holofote'], ['float', 'Flutuar'], ['breathe', 'Respirar'],
    ['shimmer', 'Reflexo'], ['scatter', 'Reunir'], ['swing', 'Giro 3D'], ['blurin', 'Desfoque'],
    ['tilt', 'Inclinar'], ['colorshift', 'Troca de cor'], ['gradient', 'Gradiente'], ['ripple', 'Ondulação']
  ];
  // Estilos de "edit" (vídeos curtos, legendas virais, CapCut etc.) com emojis simples
  const EDITS = [
    ['tiktok', '⚡ TikTok'], ['hormozi', '🎬 Legenda viral'], ['box', '◻ Caixa'],
    ['flash', '✦ Flash'], ['zoomcut', '🔍 Zoom batida'], ['vhs', '📼 VHS'],
    ['stroke', '🔤 Contorno'], ['reveal', '✨ Revelar'], ['sticker', '🏷 Adesivo'],
    // v1.6: 20 novos
    ['neonpulse', '💡 Neon pulso'], ['shake', '〰 Tremida'], ['comic', '💬 Quadrinhos'],
    ['fire', '🔥 Fogo'], ['ice', '❄ Gelo'], ['gold', '★ Ouro'], ['retro', '🕹 Retrô 80s'],
    ['pixel', '👾 Pixel'], ['bubble', '○ Balões'], ['cinema', '🎞 Cinema'], ['spin', '🌀 Giro'],
    ['slam', '🔨 Impacto'], ['rgbsplit', '🌈 RGB'], ['strobe', '🚨 Pisca'], ['squash', '● Elástico'],
    ['wiggle', '🌊 Balanço'], ['matrix', '■ Matrix'], ['love', '♥ Corações'], ['anime', '🌸 Anime'],
    ['jpkara', '🎤 Karaokê TV']
  ];
  const KIN = globalThis.LSYT_KINETIC || null;
  const KINETICS = KIN ? KIN.PRESETS.map(p => [p.id, p.name]) : [];
  const ALL_ANIMS = ANIMS.concat(EDITS, KINETICS);
  const AUTO_ANIMS = new Set(['shuffle', 'adaptive']);
  const KICK = new Set([
    'tiktok', 'flash', 'zoomcut', 'vhs',
    'neonpulse', 'shake', 'comic', 'fire', 'ice', 'slam', 'rgbsplit', 'strobe', 'matrix', 'love', 'anime'
  ]);
  const NEW_EDITS = new Set(EDITS.slice(9).map(a => a[0]));
  const REVEAL = new Set([
    'slideup', 'dropin', 'blurin', 'scatter', 'swing', 'colorshift',
    'neonpulse', 'comic', 'fire', 'ice', 'retro', 'pixel', 'bubble', 'spin', 'rgbsplit', 'squash',
    'wiggle', 'matrix', 'love', 'anime'
  ]);
  const SOLID = new Set(['shake', 'slam', 'strobe', 'cinema']);
  const RUBY_MODES = [
    ['off', 'Desligado'], ['furi', 'Furigana (ひらがな)'], ['romaji', 'Romaji sobre a palavra']
  ];
  const PHONETIC_LANGS = [
    ['auto', 'Automático'], ['de', 'Alemão'], ['en', 'Inglês'],
    ['fr', 'Francês'], ['it', 'Italiano'], ['es', 'Espanhol']
  ];
  const FONT_DEFAULT = '"Bricolage Grotesque", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
  // Só fontes que já existem no computador (a página do YouTube Music não carrega fontes externas)
  const FONTS = [
    ['padrao', 'Padrão', FONT_DEFAULT],
    ['impacto', 'Impacto (estilo TikTok)', 'Impact, Haettenschweiler, "Arial Narrow Bold", "Franklin Gothic Medium", sans-serif'],
    ['negrito', 'Negrito moderno', '"Arial Black", "Segoe UI Black", "Helvetica Neue", Arial, sans-serif'],
    ['arredondada', 'Arredondada', 'ui-rounded, "SF Pro Rounded", Nunito, "Varela Round", "Trebuchet MS", system-ui, sans-serif'],
    ['serifada', 'Serifada', 'Georgia, "Times New Roman", Times, serif'],
    ['elegante', 'Elegante', '"Palatino Linotype", Palatino, "Book Antiqua", "Iowan Old Style", Georgia, serif'],
    ['manuscrita', 'Manuscrita', '"Segoe Script", "Bradley Hand", "Snell Roundhand", "Comic Sans MS", "Brush Script MT", cursive'],
    ['mono', 'Monoespaçada', 'ui-monospace, "SF Mono", "Cascadia Mono", Consolas, "Courier New", monospace'],
    ['jp-gothic', '日本語 · Gothic', '"Hiragino Sans", "Hiragino Kaku Gothic ProN", "Yu Gothic UI", "Yu Gothic", Meiryo, "Noto Sans JP", "Noto Sans CJK JP", sans-serif'],
    ['jp-maru', '日本語 · Arredondada', '"Hiragino Maru Gothic ProN", "BIZ UDPGothic", "Yu Gothic UI", "Meiryo UI", "Noto Sans JP", sans-serif'],
    ['jp-mincho', '日本語 · Mincho (serifada)', '"Hiragino Mincho ProN", "Yu Mincho", "MS PMincho", "Noto Serif JP", "Noto Serif CJK JP", serif'],
    ['jp-brush', '日本語 · Caligrafia', '"HGSeikaishotaiPRO", "HGGyoshotai", "Yu Kyokasho", "UD Digi Kyokasho NK-R", "Klee", "Hiragino Mincho ProN", "Yu Mincho", serif'],
    ['custom', 'Outra (digitar o nome)', '']
  ];
  const SIZES = [
    ['sizeLyric', 'Letra', 60, 160],
    ['sizeTr', 'Tradução', 50, 170],
    ['sizeRm', 'Pronúncia', 50, 170]
  ];
  const LANGS = [
    ['pt', 'Português'], ['en', 'English'], ['es', 'Español'],
    ['fr', 'Français'], ['de', 'Deutsch'], ['it', 'Italiano'],
    ['ja', '日本語'], ['ko', '한국어'], ['zh-CN', '中文'], ['ru', 'Русский']
  ];

  const navLang = (navigator.language || 'pt').slice(0, 2);
  const settings = {
    theme: 'capa', anim: 'karaoke', uiLang: defUiLang(),
    lang: LANGS.some(l => l[0] === navLang) ? navLang : 'pt',
    tr: false, rm: false, big: false, autoSync: true,
    bgMotion: true, phoneticRm: false, phoneticLang: 'auto',
    kinBlur: 100, kinScale: 100, kinSpeed: 100, kinGap: 125, kinBg: 'mesh', kinMetaPos: 'under',
    sizeLyric: 100, sizeTr: 100, sizeRm: 100, font: 'padrao', customFont: '', ruby: 'off'
  };
  const state = {
    lines: [], items: [], synced: false, active: -2, offset: 0, autoOffset: 0, token: 0, key: '',
    palette: null, randomTheme: '', trJob: '', syncMsg: '', trMsg: '', hasTr: false, hasRm: false,
    cands: [], candId: null, track: null, duration: 0, retry: false, trRetry: false, songJa: false,
    randomAnim: '', adaptiveAnim: '', songLangHint: ''
  };
  const cache = new Map(); // traduções já feitas nesta sessão
  const swatches = {};
  const chips = {};
  const rubyChips = {};
  const langChips = {};
  const fontChips = {};
  const phoneticChips = {};
  const JA = globalThis.LSYT_JA;
  let panel, pop, syncPop, syncInput, syncRange, syncAutoBtn, syncHintEl, syncBigEl, langSel, bgs, bgIdx = 0;
  let coverSlot, coverEl, metaEl, titleEl, artistEl, offsetBtn, statusEl, gearBtn;
  let viewport, track, barFill, timeCurEl, timeDurEl, video, trBtn, rmBtn;
  let searchBtn, searchBox, searchInput, resultsEl;
  let fontSel, customFont, fx, layoutSig = '', rubyBtn;
  let capaTg, bgMotionTg, trTg, trSubEl, rmTg, phoneticTg, phoneticWrap, animModeHintEl;
  let activeTab = 'tema', tabBtns = {}, tabPanels = {};
  let kineticEngine = null, kineticStage = null, kinBgChips = {}, kinMetaChips = {}, kinInputs = {};
  let uiLangChips = {}, i18nNodes = {};
  const sizeInputs = {};

  const UI_ICON = {
    search: '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg>',
    tune: '<svg viewBox="0 0 24 24"><path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/></svg>',
    expand: '<svg viewBox="0 0 24 24"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>',
    close: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>'
  };

  // ---------- Utilidades de DOM ----------
  function el(tag, cls, text) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  function button(label, aria, onClick, cls, svgHtml) {
    const b = el('button', 'lsyt-btn' + (cls ? ' ' + cls : ''), svgHtml ? null : label);
    b.type = 'button';
    b.setAttribute('aria-label', aria);
    b.title = aria;
    if (svgHtml) b.innerHTML = svgHtml;
    b.addEventListener('click', onClick);
    return b;
  }

  function makeSwitchRow(title, sub, aria, onToggle) {
    const row = el('div', 'lsyt-row');
    const info = el('div');
    const b = el('b', null, title);
    const sm = el('small', null, sub || '');
    info.append(b, sm);
    const tg = el('button', 'lsyt-tg');
    tg.type = 'button';
    tg.setAttribute('role', 'switch');
    tg.setAttribute('aria-checked', 'false');
    tg.setAttribute('aria-label', aria || title);
    tg.addEventListener('click', onToggle);
    row.append(info, tg);
    return { row, tg, subEl: sm };
  }

  // ---------- Painel ----------
  function buildPanel() {
    panel = el('section', 'lsyt-panel');
    panel.setAttribute('aria-label', 'Letra da música');
    panel.dataset.theme = 'capa';
    panel.dataset.anim = 'karaoke';
    panel.dataset.menu = 'closed';
    panel.dataset.bgMotion = 'on';

    bgs = [el('div', 'lsyt-bg'), el('div', 'lsyt-bg')];
    const blobs = el('div', 'lsyt-blobs');
    blobs.append(el('div', 'lsyt-blob'), el('div', 'lsyt-blob'), el('div', 'lsyt-blob'));
    const shade = el('div', 'lsyt-shade');
    fx = el('div', 'lsyt-fx');

    const head = el('div', 'lsyt-head');
    coverSlot = el('div', 'lsyt-cover-slot');
    coverEl = el('img', 'lsyt-cover');
    coverEl.alt = '';
    coverEl.hidden = true;
    coverSlot.append(coverEl);
    metaEl = el('div', 'lsyt-meta');
    titleEl = el('div', 'lsyt-title', 'LyricFlow');
    artistEl = el('div', 'lsyt-artist', 'Toque uma música para ver a letra');
    metaEl.append(titleEl, artistEl);
    const headBtns = el('div', 'lsyt-controls');
    searchBtn = button('', 'Buscar ou trocar versão da letra', () => toggleSearch(), 'lsyt-find', UI_ICON.search);
    gearBtn = button('', 'Ajustes', () => openMenu(panel.dataset.menu !== 'open'), 'lsyt-gear', UI_ICON.tune);
    gearBtn.setAttribute('aria-expanded', 'false');
    headBtns.append(
      searchBtn,
      gearBtn,
      button('', 'Fechar (Alt+L reabre)', () => setHidden(true), 'lsyt-close-btn', UI_ICON.close)
    );
    head.append(coverSlot, metaEl, headBtns);

    const ctl = el('div', 'lsyt-ctl');
    const bar2 = el('div', 'lsyt-toolbar');
    trBtn = el('button', 'lsyt-pill', 'Tradução');
    rmBtn = el('button', 'lsyt-pill', 'Pronúncia');
    trBtn.type = rmBtn.type = 'button';
    rubyBtn = el('button', 'lsyt-pill', 'Furigana');
    rubyBtn.type = 'button';
    rubyBtn.hidden = true; // só aparece em músicas japonesas
    rubyBtn.title = 'Furigana (leitura sobre os kanji) → romaji sobre a palavra → desligado';
    rubyBtn.addEventListener('click', () => setRuby(nextRuby()));
    trBtn.title = 'Mostrar a letra traduzida';
    rmBtn.title = 'Mostrar pronúncia da letra';
    trBtn.addEventListener('click', () => toggleSetting('tr'));
    rmBtn.addEventListener('click', () => toggleSetting('rm'));

    offsetBtn = el('button', 'lsyt-pill lsyt-sync-chip', 'Tempo +0,00 s');
    offsetBtn.type = 'button';
    offsetBtn.title = 'Abrir ajuste de tempo';
    offsetBtn.setAttribute('aria-pressed', 'false');
    offsetBtn.addEventListener('click', () => {
      if (panel.dataset.menu === 'open' && activeTab === 'tempo') openMenu(false);
      else openMenu(true, 'tempo');
    });
    bar2.append(trBtn, rmBtn, rubyBtn, offsetBtn);

    const scrub = el('div', 'lsyt-scrub');
    timeCurEl = el('span', 'lsyt-t-cur', '0:00');
    const bar = el('div', 'lsyt-bar');
    bar.title = 'Clique para avançar ou voltar na música';
    bar.style.cursor = 'pointer';
    bar.addEventListener('click', e => {
      const v = getVideo();
      if (!v || !isFinite(v.duration) || v.duration <= 0) return;
      const r = bar.getBoundingClientRect();
      if (r.width <= 0) return;
      v.currentTime = clamp01((e.clientX - r.left) / r.width) * v.duration;
    });
    barFill = el('div', 'lsyt-bar-fill');
    bar.append(barFill);
    timeDurEl = el('span', 'lsyt-t-dur', '0:00');
    scrub.append(timeCurEl, bar, timeDurEl);
    ctl.append(bar2, scrub);

    statusEl = el('div', 'lsyt-status');
    statusEl.addEventListener('click', () => {
      if (state.retry && state.track) load(state.track, state.duration, true);
      else if (state.trRetry) { state.trRetry = false; state.trJob = ''; maybeTranslate(); }
    });
    buildSearch();
    viewport = el('div', 'lsyt-viewport');
    track = el('div', 'lsyt-track');
    viewport.append(track);
    if (KIN) {
      kineticEngine = new KIN.KineticEngine();
      kineticStage = new KIN.KineticStage(viewport);
    }
    viewport.addEventListener('click', e => {
      if (panel.dataset.menu === 'open') {
        e.stopPropagation();
        openMenu(false);
      }
    }, true);

    buildPopover();
    buildSyncPop();
    panel.append(...bgs, blobs, shade, head, searchBox, statusEl, viewport, ctl, fx, pop, syncPop);
    document.body.appendChild(panel);

    makeDraggable(head);
    new ResizeObserver(() => { if (state.synced) place(true); }).observe(viewport);
    new ResizeObserver(() => { if (state.synced) place(true); }).observe(track);
  }

  // ---------- Troca de versão e busca manual ----------
  function buildSearch() {
    searchBox = el('div', 'lsyt-search');
    searchBox.hidden = true;
    const row = el('div', 'lsyt-search-row');
    searchInput = el('input', 'lsyt-input');
    searchInput.type = 'text';
    searchInput.placeholder = 'Título - Artista';
    searchInput.autocomplete = 'off';
    searchInput.spellcheck = false;
    searchInput.setAttribute('aria-label', 'Buscar letra');
    // os atalhos do YouTube Music não devem reagir ao que se digita aqui
    ['keydown', 'keyup', 'keypress'].forEach(ev => searchInput.addEventListener(ev, e => e.stopPropagation()));
    searchInput.addEventListener('keydown', e => {
      if (e.key === 'Enter') { e.preventDefault(); doSearch(); }
      else if (e.key === 'Escape') { e.preventDefault(); toggleSearch(false); }
    });
    const go = el('button', 'lsyt-pill', 'Buscar');
    go.type = 'button';
    go.addEventListener('click', doSearch);
    const auto = el('button', 'lsyt-pill', 'Automático');
    auto.type = 'button';
    auto.title = 'Voltar à escolha automática da letra';
    auto.addEventListener('click', resetPick);
    row.append(searchInput, go, auto);
    resultsEl = el('div', 'lsyt-results');
    searchBox.append(row, resultsEl);
  }

  function toggleSearch(show) {
    const on = show == null ? searchBox.hidden : show;
    searchBox.hidden = !on;
    searchBtn.setAttribute('aria-pressed', String(on));
    if (!on) return;
    if (searchInput.dataset.key !== state.key) {
      searchInput.value = state.track ? state.track.title : '';
      searchInput.dataset.key = state.key;
    }
    renderResults();
    searchInput.focus();
    searchInput.select();
  }

  function fmtTime(s) {
    s = Math.round(s || 0);
    return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
  }

  function renderResults() {
    if (!resultsEl) return;
    resultsEl.replaceChildren(...state.cands.map((c, i) => {
      const b = el('button', 'lsyt-res');
      b.type = 'button';
      b.setAttribute('aria-pressed', String(c.id === state.candId));
      const diff = c.duration && state.duration ? Math.round(c.duration - state.duration) : 0;
      const meta = [
        fmtTime(c.duration),
        diff ? (diff > 0 ? '+' : '−') + Math.abs(diff) + ' s' : '',
        c.synced ? 'sincronizada' : 'sem sincronização'
      ].filter(Boolean).join(' · ');
      b.append(el('span', 'lsyt-res-n', c.name + ' — ' + c.artist), el('span', 'lsyt-res-m', meta));
      b.addEventListener('click', () => pickCand(i));
      return b;
    }));
  }

  function note(text) { resultsEl.replaceChildren(el('div', 'lsyt-note', text)); }

  async function doSearch() {
    const query = searchInput.value.trim();
    if (!query) return;
    const token = state.token;
    note('Buscando…');
    let res = null;
    try {
      res = await chrome.runtime.sendMessage({ type: 'searchLyrics', query, duration: state.duration });
    } catch (e) { /* extensão recarregada */ }
    if (token !== state.token) return;
    if (!res || res.error) { note('Não foi possível buscar agora. Tente de novo.'); return; }
    if (!res.cands.length) { note('Nada encontrado. Tente só o nome da música.'); return; }
    state.cands = res.cands;
    renderResults();
  }

  async function pickCand(i) {
    const c = state.cands[i];
    if (!c || c.id === state.candId) return;
    const token = state.token;
    try { chrome.storage.local.set({ ['pick|' + state.key]: c.id }); } catch (e) { /* extensão recarregada */ }
    await showCand(i, token);
    if (token !== state.token) return;
    renderResults();
    maybeTranslate();
  }

  function resetPick() {
    try { chrome.storage.local.remove('pick|' + state.key); } catch (e) { /* extensão recarregada */ }
    if (state.track) load(state.track, state.duration, true);
  }

  function switchTab(id) {
    activeTab = id;
    Object.entries(tabBtns).forEach(([k, b]) => b.setAttribute('aria-selected', String(k === id)));
    Object.entries(tabPanels).forEach(([k, p]) => p.classList.toggle('is-on', k === id));
    if (offsetBtn) offsetBtn.setAttribute('aria-pressed', String(panel.dataset.menu === 'open' && id === 'tempo'));
    if (id === 'tempo') updateSyncPopUi(true);
  }

  function openMenu(open, tabId) {
    const next = open == null ? panel.dataset.menu !== 'open' : !!open;
    panel.dataset.menu = next ? 'open' : 'closed';
    pop.hidden = !next;
    if (gearBtn) gearBtn.setAttribute('aria-expanded', String(next));
    if (next && tabId) switchTab(tabId);
    if (offsetBtn) offsetBtn.setAttribute('aria-pressed', String(next && activeTab === 'tempo'));
    if (next && activeTab === 'tempo') updateSyncPopUi(true);
  }

  function buildPopover() {
    pop = el('aside', 'lsyt-pop');
    pop.setAttribute('aria-label', 'Ajustes');
    pop.hidden = true;

    const grab = el('div', 'lsyt-grab');
    grab.title = 'Arraste para expandir ou minimizar';
    let grabY0 = 0, grabMoved = false;
    grab.addEventListener('pointerdown', e => {
      grabY0 = e.clientY;
      grabMoved = false;
      grab.setPointerCapture(e.pointerId);
    });
    grab.addEventListener('pointermove', e => {
      if (!grab.hasPointerCapture(e.pointerId)) return;
      const dy = e.clientY - grabY0;
      if (Math.abs(dy) > 22) grabMoved = true;
    });
    grab.addEventListener('pointerup', e => {
      const dy = e.clientY - grabY0;
      if (grab.hasPointerCapture(e.pointerId)) grab.releasePointerCapture(e.pointerId);
      if (!grabMoved) {
        pop.classList.toggle('is-expanded');
      } else if (dy < -32) {
        pop.classList.add('is-expanded');
      } else if (dy > 40) {
        if (pop.classList.contains('is-expanded')) pop.classList.remove('is-expanded');
        else openMenu(false);
      }
    });
    const tabsBar = el('div', 'lsyt-tabs');
    tabsBar.setAttribute('role', 'tablist');
    const TAB_DEFS = [
      ['tema', 'Tema'],
      ['letra', 'Letra'],
      ['texto', 'Texto'],
      ['idioma', 'Idioma'],
      ['tempo', 'Tempo']
    ];
    TAB_DEFS.forEach(([id, label]) => {
      const b = el('button', 'lsyt-tab', label);
      b.type = 'button';
      b.setAttribute('role', 'tab');
      b.setAttribute('aria-selected', String(id === activeTab));
      b.dataset.tab = id;
      b.addEventListener('click', () => switchTab(id));
      tabBtns[id] = b;
      tabsBar.append(b);
    });

    // ---------- Aba 1: Tema ----------
    const pTema = el('div', 'lsyt-tab-panel is-on');
    pTema.dataset.panel = 'tema';
    pTema.append(el('h3', 'lsyt-sec-title', 'Cores'));
    const grid = el('div', 'lsyt-swatches');
    THEMES.forEach(([id, name]) => {
      const b = el('button', 'lsyt-swatch');
      b.type = 'button';
      b.dataset.theme = id;
      b.title = name;
      b.setAttribute('aria-label', 'Tema ' + name);
      const dot = el('span', 'lsyt-swatch-dot');
      if (id === 'capa') dot.textContent = '♫';
      if (id === 'random') dot.textContent = '✦';
      const lbl = el('span', 'lsyt-swatch-name', name);
      b.append(dot, lbl);
      b.addEventListener('click', () => {
        settings.theme = id;
        state.randomTheme = id === 'random' ? pickRandomTheme() : '';
        saveSettings();
        applySettings();
      });
      swatches[id] = b;
      grid.append(b);
    });
    pTema.append(grid, el('h3', 'lsyt-sec-title', 'Fundo'));

    const capaRow = makeSwitchRow('Cores da capa', 'Muda a cada música', 'Cores da capa', () => {
      settings.theme = settings.theme === 'capa' ? 'aurora' : 'capa';
      saveSettings();
      applySettings();
    });
    capaTg = capaRow.tg;
    const bgMotRow = makeSwitchRow('Fundo em movimento', 'Gasta mais bateria', 'Fundo em movimento', () => {
      settings.bgMotion = !settings.bgMotion;
      saveSettings();
      applySettings();
    });
    bgMotionTg = bgMotRow.tg;
    pTema.append(capaRow.row, bgMotRow.row);

    // Slots onde o boot.js injeta "Tela e janela" e "Desempenho"
    const slotScreen = el('div', 'lsyt-boot-slot lsyt-boot-screen');
    const slotPerf = el('div', 'lsyt-boot-slot lsyt-boot-perf');
    const credit = el('div', 'lsyt-credit');
    credit.innerHTML = 'LyricFlow · por <b>@RinaudHz</b> · github.com/RinaudHz/LyricFlow';
    pTema.append(slotScreen, slotPerf, credit);

    // ---------- Aba 2: Letra ----------
    const pLetra = el('div', 'lsyt-tab-panel');
    pLetra.dataset.panel = 'letra';
    pLetra.append(el('h3', 'lsyt-sec-title', 'Modo automático'));
    const autoRow = el('div', 'lsyt-chips');
    [['adaptive', 'Adaptativo'], ['shuffle', 'Aleatório']].forEach(([id, name]) => {
      const b = el('button', 'lsyt-chip', name);
      b.type = 'button';
      b.addEventListener('click', () => {
        settings.anim = id;
        if (id === 'shuffle') state.randomAnim = pickRandomAnim();
        if (id === 'adaptive') state.adaptiveAnim = pickAdaptiveAnim();
        saveSettings();
        applySettings();
      });
      chips[id] = b;
      autoRow.append(b);
    });
    animModeHintEl = el('div', 'lsyt-pop-hint', '');
    pLetra.append(autoRow, animModeHintEl);

    const styleFilter = el('input', 'lsyt-input lsyt-style-search');
    styleFilter.type = 'text';
    styleFilter.placeholder = 'Filtrar estilos…';
    styleFilter.autocomplete = 'off';
    styleFilter.spellcheck = false;
    styleFilter.setAttribute('aria-label', 'Filtrar estilos de letra');

    const subTabs = el('div', 'lsyt-subtabs');
    subTabs.setAttribute('role', 'tablist');
    let activeStyleGroup = 'anims';
    const animOnly = ANIMS.filter(([id]) => !AUTO_ANIMS.has(id));
    const subAnimBtn = el('button', 'lsyt-subtab', 'Animações');
    subAnimBtn.type = 'button';
    subAnimBtn.setAttribute('role', 'tab');
    subAnimBtn.setAttribute('aria-selected', 'true');
    const subEditBtn = el('button', 'lsyt-subtab', 'Edit');
    subEditBtn.type = 'button';
    subEditBtn.setAttribute('role', 'tab');
    subEditBtn.setAttribute('aria-selected', 'false');
    const subKinBtn = el('button', 'lsyt-subtab', 'Cinética');
    i18nNodes.subAnim = subAnimBtn;
    i18nNodes.subEdit = subEditBtn;
    i18nNodes.subKin = subKinBtn;
    i18nNodes.styleFilter = styleFilter;
    subKinBtn.type = 'button';
    subKinBtn.setAttribute('role', 'tab');
    subKinBtn.setAttribute('aria-selected', 'false');
    subTabs.append(subAnimBtn, subEditBtn, subKinBtn);

    const grpAnims = el('div', 'lsyt-style-group');
    const rowAnims = el('div', 'lsyt-chips');
    animOnly.forEach(([id, name]) => {
      const b = el('button', 'lsyt-chip', name);
      b.type = 'button';
      b.dataset.name = name.toLowerCase();
      b.addEventListener('click', () => { settings.anim = id; saveSettings(); applySettings(); });
      chips[id] = b;
      rowAnims.append(b);
    });
    grpAnims.append(rowAnims);

    const grpEdits = el('div', 'lsyt-style-group');
    grpEdits.hidden = true;
    const rowEdits = el('div', 'lsyt-chips');
    EDITS.forEach(([id, name]) => {
      const b = el('button', 'lsyt-chip', name);
      b.type = 'button';
      b.dataset.name = name.toLowerCase();
      b.addEventListener('click', () => { settings.anim = id; saveSettings(); applySettings(); });
      chips[id] = b;
      rowEdits.append(b);
    });
    grpEdits.append(rowEdits);

    // Sub-aba Cinética: filtros por categoria + 32 cards + controles rápidos
    const grpKin = el('div', 'lsyt-style-group');
    grpKin.hidden = true;
    let activeKinCat = 'all';
    const kinCatRow = el('div', 'lsyt-kcat-row');
    const kinCardsGrid = el('div', 'lsyt-kcards');
    const kinCatBtns = {};

    const syncKinCards = () => {
      const q = styleFilter.value.trim().toLowerCase();
      [...kinCardsGrid.children].forEach(c => {
        const matchQ = !q || c.dataset.search.includes(q);
        const matchCat = q ? true : (activeKinCat === 'all' || c.dataset.cat === activeKinCat);
        c.hidden = !(matchQ && matchCat);
      });
      Object.entries(kinCatBtns).forEach(([cid, btn]) => btn.setAttribute('aria-pressed', String(cid === activeKinCat)));
    };

    if (KIN) {
      KIN.CATEGORIES.forEach(([cid, label]) => {
        const b = el('button', 'lsyt-chip', label);
        b.type = 'button';
        b.setAttribute('aria-pressed', String(cid === 'all'));
        b.addEventListener('click', () => { activeKinCat = cid; syncKinCards(); });
        kinCatBtns[cid] = b;
        kinCatRow.append(b);
      });

      KIN.PRESETS.forEach(p => {
        const card = el('button', 'lsyt-kcard');
        card.type = 'button';
        card.dataset.cat = p.cat;
        card.dataset.search = (p.name + ' ' + p.desc + ' ' + p.badge).toLowerCase();
        const prev = el('div', 'lsyt-kcard-prev', p.badge);
        prev.dataset.cat = p.cat;
        const nm = el('div', 'lsyt-kcard-name', p.name);
        const ds = el('div', 'lsyt-kcard-desc', p.desc);
        card.append(prev, nm, ds);
        card.addEventListener('click', () => {
          settings.anim = p.id;
          saveSettings();
          applySettings();
        });
        chips[p.id] = card;
        kinCardsGrid.append(card);
      });

      const kinCtrl = el('div', 'lsyt-kctrl');
      kinCtrl.append(el('h3', 'lsyt-sec-title', 'Ajustes cinéticos'));
      const mkKinRange = (key, label, min, max, step, fmt) => {
        const row = el('label', 'lsyt-size-row');
        const rng = el('input', 'lsyt-range');
        rng.type = 'range';
        rng.min = min;
        rng.max = max;
        rng.step = step;
        const val = el('span', 'lsyt-size-val', fmt(settings[key]));
        rng.addEventListener('input', () => {
          settings[key] = +rng.value;
          val.textContent = fmt(settings[key]);
        });
        rng.addEventListener('change', saveSettings);
        kinInputs[key] = { rng, val, fmt };
        row.append(el('span', 'lsyt-size-name', label), rng, val);
        return row;
      };
      kinCtrl.append(
        mkKinRange('kinBlur', 'Blur', 0, 150, 10, v => v + '%'),
        mkKinRange('kinScale', 'Fonte', 70, 150, 5, v => v + '%'),
        mkKinRange('kinGap', 'Espaço', 70, 200, 5, v => v + '%'),
        mkKinRange('kinSpeed', 'Velocidade', 50, 180, 10, v => (v / 100).toFixed(1).replace('.', ',') + 'x')
      );
      const bgRow = el('div', 'lsyt-chips');
      bgRow.style.marginTop = '8px';
      [['mesh', 'Fundo: Mesh da capa'], ['amoled', 'Fundo: AMOLED puro']].forEach(([id, label]) => {
        const b = el('button', 'lsyt-chip', label);
        b.type = 'button';
        b.addEventListener('click', () => {
          settings.kinBg = id;
          saveSettings();
          applySettings();
        });
        kinBgChips[id] = b;
        bgRow.append(b);
      });
      kinCtrl.append(bgRow);
      const posRow = el('div', 'lsyt-chips');
      posRow.style.marginTop = '6px';
      [['under', 'Tradução: Abaixo da letra'], ['bottom', 'Tradução: Na base']].forEach(([id, label]) => {
        const b = el('button', 'lsyt-chip', label);
        b.type = 'button';
        b.addEventListener('click', () => {
          settings.kinMetaPos = id;
          saveSettings();
          applySettings();
        });
        kinMetaChips[id] = b;
        posRow.append(b);
      });
      kinCtrl.append(posRow);
      grpKin.append(kinCatRow, kinCardsGrid, kinCtrl);
    }

    const syncStyleGroups = () => {
      const q = styleFilter.value.trim().toLowerCase();
      if (q) {
        grpAnims.hidden = false;
        grpEdits.hidden = false;
        grpKin.hidden = false;
        [rowAnims, rowEdits].forEach(r => {
          [...r.children].forEach(c => { c.hidden = !c.dataset.name.includes(q); });
        });
        syncKinCards();
      } else {
        [rowAnims, rowEdits].forEach(r => {
          [...r.children].forEach(c => { c.hidden = false; });
        });
        grpAnims.hidden = activeStyleGroup !== 'anims';
        grpEdits.hidden = activeStyleGroup !== 'edits';
        grpKin.hidden = activeStyleGroup !== 'kinetic';
        syncKinCards();
      }
      subAnimBtn.setAttribute('aria-selected', String(activeStyleGroup === 'anims'));
      subEditBtn.setAttribute('aria-selected', String(activeStyleGroup === 'edits'));
      subKinBtn.setAttribute('aria-selected', String(activeStyleGroup === 'kinetic'));
    };
    subAnimBtn.addEventListener('click', () => { activeStyleGroup = 'anims'; styleFilter.value = ''; syncStyleGroups(); });
    subEditBtn.addEventListener('click', () => { activeStyleGroup = 'edits'; styleFilter.value = ''; syncStyleGroups(); });
    subKinBtn.addEventListener('click', () => { activeStyleGroup = 'kinetic'; styleFilter.value = ''; syncStyleGroups(); });
    styleFilter.addEventListener('input', syncStyleGroups);

    pLetra.append(styleFilter, subTabs, grpAnims, grpEdits, grpKin);

    // ---------- Aba 3: Texto ----------
    const pTexto = el('div', 'lsyt-tab-panel');
    pTexto.dataset.panel = 'texto';
    pTexto.append(el('h3', 'lsyt-sec-title', 'Fonte'));
    const fontRow = el('div', 'lsyt-chips');
    FONTS.forEach(([id, name]) => {
      const b = el('button', 'lsyt-chip', name);
      b.type = 'button';
      b.addEventListener('click', () => {
        settings.font = id;
        saveSettings();
        applyLook();
        if (settings.font === 'custom') customFont.focus();
      });
      fontChips[id] = b;
      fontRow.append(b);
    });
    fontSel = el('select', 'lsyt-select');
    fontSel.hidden = true;
    FONTS.forEach(([id, name]) => {
      const o = el('option', null, name);
      o.value = id;
      fontSel.append(o);
    });
    fontSel.addEventListener('change', () => {
      settings.font = fontSel.value;
      saveSettings();
      applyLook();
    });
    customFont = el('input', 'lsyt-input lsyt-custom');
    customFont.type = 'text';
    customFont.placeholder = 'Nome da fonte (ex.: Poppins)';
    customFont.autocomplete = 'off';
    customFont.spellcheck = false;
    customFont.setAttribute('aria-label', 'Nome da fonte instalada');
    customFont.addEventListener('input', () => {
      settings.customFont = cleanFont(customFont.value);
      applyLook();
    });
    customFont.addEventListener('change', saveSettings);
    pTexto.append(fontRow, fontSel, customFont);

    pTexto.append(el('h3', 'lsyt-sec-title', 'Tamanho'));
    SIZES.forEach(([key, label, min, max]) => {
      const row = el('label', 'lsyt-size-row');
      const rng = el('input', 'lsyt-range');
      rng.type = 'range';
      rng.min = min;
      rng.max = max;
      rng.step = 5;
      const val = el('span', 'lsyt-size-val', '100%');
      rng.addEventListener('input', () => { settings[key] = +rng.value; applyLook(); });
      rng.addEventListener('change', saveSettings);
      sizeInputs[key] = { rng, val };
      row.append(el('span', 'lsyt-size-name', label), rng, val);
      pTexto.append(row);
    });
    const resetSizes = el('button', 'lsyt-chip', 'Restaurar tamanhos');
    resetSizes.type = 'button';
    resetSizes.addEventListener('click', () => {
      SIZES.forEach(([key]) => { settings[key] = 100; });
      saveSettings();
      applyLook();
    });
    pTexto.append(resetSizes);

    // ---------- Aba 4: Idioma ----------
    const pIdioma = el('div', 'lsyt-tab-panel');
    pIdioma.dataset.panel = 'idioma';
    const appLangTitle = el('h3', 'lsyt-sec-title', 'Idioma do app');
    i18nNodes.secAppLang = appLangTitle;
    const uiLangRow = el('div', 'lsyt-chips');
    [['pt', 'Português'], ['en', 'English'], ['es', 'Español']].forEach(([code, label]) => {
      const b = el('button', 'lsyt-chip', label);
      b.type = 'button';
      b.addEventListener('click', () => {
        settings.uiLang = code;
        saveSettings();
        applyUiLang();
      });
      uiLangChips[code] = b;
      uiLangRow.append(b);
    });
    pIdioma.append(appLangTitle, uiLangRow);
    const trRow = makeSwitchRow('Tradução', 'Português', 'Tradução', () => toggleSetting('tr'));
    trTg = trRow.tg;
    trSubEl = trRow.subEl;
    const rmRow = makeSwitchRow('Pronúncia', 'Alfabeto latino e leitura', 'Pronúncia', () => toggleSetting('rm'));
    rmTg = rmRow.tg;
    const phRow = makeSwitchRow('Pronúncia fonética (opcional)', 'Alemão, inglês, francês, italiano e espanhol', 'Pronúncia fonética para idiomas latinos', () => {
      settings.phoneticRm = !settings.phoneticRm;
      if (settings.phoneticRm && !settings.rm) settings.rm = true;
      state.trJob = '';
      state.items.forEach(i => { i.rmEl.textContent = ''; });
      saveSettings();
      applySettings();
      applyPhoneticFallback();
    });
    phoneticTg = phRow.tg;
    pIdioma.append(trRow.row, rmRow.row, phRow.row);

    phoneticWrap = el('div');
    phoneticWrap.append(el('h3', 'lsyt-sec-title', 'Idioma da pronúncia fonética'));
    const phChipsRow = el('div', 'lsyt-chips');
    PHONETIC_LANGS.forEach(([id, name]) => {
      const b = el('button', 'lsyt-chip', name);
      b.type = 'button';
      b.addEventListener('click', () => {
        settings.phoneticLang = id;
        state.items.forEach(i => { i.rmEl.textContent = ''; });
        saveSettings();
        applySettings();
        applyPhoneticFallback();
      });
      phoneticChips[id] = b;
      phChipsRow.append(b);
    });
    phoneticWrap.append(phChipsRow, el('div', 'lsyt-pop-hint', 'Mostra como cantar palavras em alemão e outras línguas com leitura aproximada em português.'));
    pIdioma.append(phoneticWrap);

    pIdioma.append(el('h3', 'lsyt-sec-title', 'Furigana e Ruby (japonês)'));
    const rubyRow = el('div', 'lsyt-chips');
    RUBY_MODES.forEach(([id, name]) => {
      const b = el('button', 'lsyt-chip', name);
      b.type = 'button';
      b.addEventListener('click', () => setRuby(id));
      rubyChips[id] = b;
      rubyRow.append(b);
    });
    pIdioma.append(rubyRow, el('div', 'lsyt-pop-hint', 'Leitura sobre os kanji em músicas japonesas.'));

    pIdioma.append(el('h3', 'lsyt-sec-title', 'Traduzir para'));
    const langRow = el('div', 'lsyt-chips');
    LANGS.forEach(([v, n]) => {
      const b = el('button', 'lsyt-chip', n);
      b.type = 'button';
      b.addEventListener('click', () => {
        settings.lang = v;
        langSel.value = v;
        state.trJob = '';
        state.hasTr = state.hasRm = false;
        state.items.forEach(i => { i.rmEl.textContent = ''; i.trEl.textContent = ''; });
        saveSettings();
        applySettings();
      });
      langChips[v] = b;
      langRow.append(b);
    });
    langSel = el('select', 'lsyt-select');
    langSel.hidden = true;
    LANGS.forEach(([v, n]) => {
      const o = el('option', null, n);
      o.value = v;
      langSel.append(o);
    });
    pIdioma.append(langRow, langSel);

    // ---------- Aba 5: Tempo ----------
    const pTempo = el('div', 'lsyt-tab-panel');
    pTempo.dataset.panel = 'tempo';
    syncBigEl = el('div', 'lsyt-sync-big', '+0,00 s');

    const numRow = el('div', 'lsyt-sync-numrow');
    syncInput = el('input', 'lsyt-input lsyt-sync-input');
    syncInput.type = 'text';
    syncInput.inputMode = 'decimal';
    syncInput.autocomplete = 'off';
    syncInput.spellcheck = false;
    syncInput.setAttribute('aria-label', 'Deslocamento em segundos (ex.: -0,25 ou +1,50)');
    const applyTyped = () => {
      const raw = syncInput.value.trim().replace(',', '.');
      if (raw === '' || raw === '-' || raw === '+' || raw === '.' || raw === '-.' || raw === '+.') return;
      const v = parseFloat(raw);
      if (isFinite(v)) setOffset(Math.max(-60, Math.min(60, v)), true);
    };
    syncInput.addEventListener('input', applyTyped);
    syncInput.addEventListener('blur', () => updateSyncPopUi(true));
    syncInput.addEventListener('keydown', e => {
      if (e.key === 'Enter') { applyTyped(); updateSyncPopUi(true); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); changeOffset(e.shiftKey ? 0.1 : 0.01); }
      else if (e.key === 'ArrowDown') { e.preventDefault(); changeOffset(e.shiftKey ? -0.1 : -0.01); }
    });
    numRow.append(syncInput, el('span', 'lsyt-sync-unit', 'seg'));

    syncRange = el('input', 'lsyt-range lsyt-sync-range');
    syncRange.type = 'range';
    syncRange.min = -10;
    syncRange.max = 10;
    syncRange.step = 0.05;
    syncRange.setAttribute('aria-label', 'Ajuste fino de tempo');
    syncRange.addEventListener('input', () => setOffset(parseFloat(syncRange.value) || 0, true));

    const stepsRow = el('div', 'lsyt-sync-steps');
    [-1, -0.5, -0.25, -0.05, 0.05, 0.25, 0.5, 1].forEach(d => {
      const lbl = (d > 0 ? '+' : '−') + Math.abs(d).toFixed(Math.abs(d) < 0.1 || Math.abs(d) === 0.25 ? 2 : 1).replace(/\.0$/, '').replace('.', ',') + ' s';
      const b = el('button', 'lsyt-chip lsyt-sync-step', lbl);
      b.type = 'button';
      b.addEventListener('click', () => changeOffset(d));
      stepsRow.append(b);
    });

    const actRow = el('div', 'lsyt-sync-actions');
    const applyAutoBtn = el('button', 'lsyt-chip', 'Usar auto');
    applyAutoBtn.type = 'button';
    applyAutoBtn.title = 'Aplicar o tempo estimado automaticamente para esta música';
    applyAutoBtn.addEventListener('click', () => {
      setOffset(state.autoOffset, false);
      try { chrome.storage.local.remove(offsetKey()); } catch (e) { /* extensão recarregada */ }
    });
    const zeroBtn = el('button', 'lsyt-chip', 'Zerar');
    zeroBtn.type = 'button';
    zeroBtn.addEventListener('click', () => setOffset(0, true));
    actRow.append(applyAutoBtn, zeroBtn);

    const autoRowSync = makeSwitchRow('Ajuste automático', 'Detecta atraso ao carregar a música', 'Ajuste automático', () => {
      settings.autoSync = !settings.autoSync;
      saveSettings();
      if (settings.autoSync && state.autoOffset !== 0 && state.offset === 0) {
        setOffset(state.autoOffset, false);
        state.syncMsg = `Sincronia automática (${fmtOffset(state.autoOffset)}).`;
        renderStatus();
      }
      updateSyncPopUi();
    });
    syncAutoBtn = autoRowSync.tg;
    syncHintEl = el('div', 'lsyt-pop-hint', 'Positivo (+) adianta a letra · Negativo (−) atrasa a letra.');

    pTempo.append(syncBigEl, stepsRow, numRow, syncRange, actRow, autoRowSync.row, syncHintEl);

    tabPanels = { tema: pTema, letra: pLetra, texto: pTexto, idioma: pIdioma, tempo: pTempo };
    pop.append(grab, tabsBar, pTema, pLetra, pTexto, pIdioma, pTempo);

    ['keydown', 'keyup', 'keypress'].forEach(ev => pop.addEventListener(ev, e => e.stopPropagation()));
    pop.addEventListener('keydown', e => { if (e.key === 'Escape') openMenu(false); });
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && panel.dataset.menu === 'open') openMenu(false);
    });
    document.addEventListener('pointerdown', e => {
      if (panel.dataset.menu === 'open' && !pop.contains(e.target) && !e.target.closest('.lsyt-gear') && !e.target.closest('.lsyt-sync-chip')) {
        openMenu(false);
      }
    });
  }

  // ---------- Compatibilidade: syncPop agora vive na aba Tempo da gaveta ----------
  function buildSyncPop() {
    syncPop = el('div', 'lsyt-sync-pop');
    syncPop.hidden = true;
  }

  function toggleSyncPop(show) {
    const on = show == null ? !(panel.dataset.menu === 'open' && activeTab === 'tempo') : !!show;
    openMenu(on, on ? 'tempo' : undefined);
  }

  function updateSyncPopUi(forceInput) {
    if (!syncInput) return;
    if (syncAutoBtn) syncAutoBtn.setAttribute('aria-checked', String(settings.autoSync));
    const v = state.offset;
    const lim = Math.max(10, Math.ceil(Math.abs(v) + 2));
    syncRange.min = -lim;
    syncRange.max = lim;
    syncRange.value = String(v);
    const bigStr = (v >= 0 ? '+' : '−') + Math.abs(v).toFixed(2).replace('.', ',') + ' s';
    if (syncBigEl) syncBigEl.textContent = bigStr;
    if (forceInput || document.activeElement !== syncInput) {
      syncInput.value = (v > 0 ? '+' : '') + v.toFixed(2).replace('.', ',');
    }
    if (state.autoOffset !== 0) {
      syncHintEl.textContent = `Automático detectado: ${fmtOffset(state.autoOffset)} · (+) adianta, (−) atrasa.`;
    } else {
      syncHintEl.textContent = 'Positivo (+) adianta a letra · Negativo (−) atrasa a letra.';
    }
  }

  function makeDraggable(handle) {
    handle.addEventListener('pointerdown', e => {
      if (e.target.closest('button')) return;
      const r = panel.getBoundingClientRect();
      const dx = e.clientX - r.left;
      const dy = e.clientY - r.top;
      let moved = false;
      handle.setPointerCapture(e.pointerId);
      const move = ev => {
        moved = true;
        panel.style.left = Math.max(0, Math.min(innerWidth - r.width, ev.clientX - dx)) + 'px';
        panel.style.top = Math.max(0, Math.min(innerHeight - 60, ev.clientY - dy)) + 'px';
        panel.style.right = 'auto';
        panel.style.bottom = 'auto';
      };
      const up = () => {
        handle.removeEventListener('pointermove', move);
        handle.removeEventListener('pointerup', up);
        if (moved) {
          const left = parseFloat(panel.style.left);
          const top = parseFloat(panel.style.top);
          if (isFinite(left) && isFinite(top)) {
            try { chrome.storage.local.set({ 'lsyt-pos': { left, top } }); } catch (err) { /* extensão recarregada */ }
          }
        }
      };
      handle.addEventListener('pointermove', move);
      handle.addEventListener('pointerup', up);
    });
  }

  function applySavedPos(pos) {
    if (!pos || !isFinite(pos.left) || !isFinite(pos.top)) return;
    const w = panel.offsetWidth || 400;
    panel.style.left = Math.max(0, Math.min(innerWidth - Math.min(w, innerWidth), pos.left)) + 'px';
    panel.style.top = Math.max(0, Math.min(innerHeight - 60, pos.top)) + 'px';
    panel.style.right = 'auto';
    panel.style.bottom = 'auto';
  }

  function setHidden(h) {
    panel.hidden = h;
    if (!h && state.synced) requestAnimationFrame(() => place(true));
  }

  function renderStatus() {
    statusEl.textContent = [state.syncMsg, state.trMsg].filter(Boolean).join(' · ');
    statusEl.classList.toggle('is-click', !!(state.retry || state.trRetry));
  }

  function swapHeader() {
    metaEl.classList.remove('swap');
    void metaEl.offsetWidth;
    metaEl.classList.add('swap');
  }

  // ---------- Configurações (salvas) ----------
  function saveSettings() {
    try { chrome.storage.local.set({ 'lsyt-settings': settings }); } catch (e) { /* extensão recarregada */ }
  }

  async function loadSettings() {
    try {
      const r = await chrome.storage.local.get(['lsyt-settings', 'lsyt-pos']);
      Object.assign(settings, r['lsyt-settings'] || {});
      normalizeSettings();
      if (!window.__lsyt && r['lsyt-pos']) applySavedPos(r['lsyt-pos']);
    } catch (e) { /* usa os padrões */ }
    applySettings();
  }

  function toggleSetting(key) {
    settings[key] = !settings[key];
    saveSettings();
    applySettings();
  }

  function pickRandomTheme() {
    const ids = THEMES.map(t => t[0]).filter(id => id !== 'capa' && id !== 'random');
    return ids[Math.floor(Math.random() * ids.length)];
  }

  function applyTheme() {
    let th = settings.theme;
    if (th === 'random') {
      if (!state.randomTheme) state.randomTheme = pickRandomTheme();
      th = state.randomTheme;
    }
    panel.dataset.theme = th;
    const p = state.palette;
    if (th === 'capa' && p) {
      panel.style.setProperty('--c1', p.c[0]);
      panel.style.setProperty('--c2', p.c[1]);
      panel.style.setProperty('--c3', p.c[2]);
      panel.style.setProperty('--base', p.base);
    } else {
      ['--c1', '--c2', '--c3', '--base'].forEach(v => panel.style.removeProperty(v));
    }
  }

  const cleanFont = n => (n || '').replace(/[^\p{L}\p{N} _.-]/gu, '').slice(0, 60);

  function normalizeSettings() {
    if (!ALL_ANIMS.some(a => a[0] === settings.anim)) settings.anim = 'karaoke';
    if (!RUBY_MODES.some(r => r[0] === settings.ruby)) settings.ruby = 'off';
    if (!FONTS.some(f => f[0] === settings.font)) settings.font = 'padrao';
    if (!PHONETIC_LANGS.some(p => p[0] === settings.phoneticLang)) settings.phoneticLang = 'auto';
    if (typeof settings.bgMotion !== 'boolean') settings.bgMotion = true;
    if (typeof settings.phoneticRm !== 'boolean') settings.phoneticRm = false;
    settings.kinBlur = Math.min(150, Math.max(0, Math.round(settings.kinBlur != null && isFinite(+settings.kinBlur) ? +settings.kinBlur : 100)));
    settings.kinScale = Math.min(150, Math.max(70, Math.round(settings.kinScale != null && isFinite(+settings.kinScale) ? +settings.kinScale : 100)));
    settings.kinSpeed = Math.min(180, Math.max(50, Math.round(settings.kinSpeed != null && isFinite(+settings.kinSpeed) ? +settings.kinSpeed : 100)));
    settings.kinGap = Math.min(200, Math.max(70, Math.round(settings.kinGap != null && isFinite(+settings.kinGap) ? +settings.kinGap : 125)));
    if (settings.kinBg !== 'amoled') settings.kinBg = 'mesh';
    if (settings.kinMetaPos !== 'bottom') settings.kinMetaPos = 'under';
    settings.customFont = cleanFont(settings.customFont);
    SIZES.forEach(([key, , min, max]) => {
      settings[key] = Math.min(max, Math.max(min, Math.round(+settings[key] || 100)));
    });
  }

  function fontStack() {
    if (settings.font === 'custom') {
      return settings.customFont ? `"${settings.customFont}", ${FONT_DEFAULT}` : FONT_DEFAULT;
    }
    const f = FONTS.find(x => x[0] === settings.font);
    return f && f[2] ? f[2] : FONT_DEFAULT;
  }

  // Japonês: as fontes japonesas entram ANTES da fonte genérica (senão o navegador escolhe qualquer uma)
  const JP_FALLBACK = '"Hiragino Sans", "Hiragino Kaku Gothic ProN", "Yu Gothic UI", "Yu Gothic", Meiryo, "Noto Sans CJK JP", "Noto Sans JP", sans-serif';
  const jaStack = stack => stack.replace(/,\s*(?:sans-serif|serif|cursive|monospace)\s*$/i, '') + ', ' + JP_FALLBACK;

  // Animação em uso ("Aleatório" sorteia por música; "Adaptativo" combina com ritmo e idioma)
  function pickRandomAnim() {
    const ids = ALL_ANIMS.map(a => a[0]).filter(id => !AUTO_ANIMS.has(id));
    return ids[Math.floor(Math.random() * ids.length)];
  }
  function hashStr(s) {
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return (h >>> 0);
  }
  function pickAdaptiveAnim() {
    const seed = hashStr((state.key || '') + '|' + (state.duration || 0));
    const lines = state.lines || [];
    const vocal = lines.filter(l => !l.instr && l.text);
    const hasJa = state.songJa || vocal.some(l => l.lang === 'ja');
    const hasKo = vocal.some(l => l.lang === 'ko');
    let pool;
    if (hasJa) {
      pool = ['anime', 'jpkara', 'karaoke', 'glow', 'wave'];
    } else if (hasKo) {
      pool = ['neonpulse', 'pop', 'karaoke', 'gradient', 'wave'];
    } else if (vocal.length >= 4) {
      let gaps = 0, gapCount = 0, words = 0, durSum = 0;
      for (let i = 0; i < vocal.length; i++) {
        words += (vocal[i].words ? vocal[i].words.length : 1);
        durSum += vocal[i].dur || 2.5;
        if (vocal[i + 1]) {
          const g = vocal[i + 1].t - vocal[i].t;
          if (g > 0.3 && g < 12) { gaps += g; gapCount++; }
        }
      }
      const avgGap = gapCount ? gaps / gapCount : 3.2;
      const wps = durSum > 0 ? words / durSum : 2.2;
      if (avgGap < 2.25 || wps > 3.1) {
        pool = ['tiktok', 'zoomcut', 'bounce', 'pop', 'neonpulse', 'flash', 'rgbsplit'];
      } else if (avgGap > 4.1 || wps < 1.65) {
        pool = ['soft', 'breathe', 'fade', 'blurfocus', 'float', 'glow', 'cinema'];
      } else {
        pool = ['karaoke', 'wave', 'slide', 'gradient', 'shimmer', 'ripple', 'zoom'];
      }
    } else {
      pool = ['karaoke', 'glow', 'wave', 'soft', 'gradient'];
    }
    return pool[seed % pool.length];
  }
  function curAnim() {
    if (settings.anim === 'shuffle') {
      if (!state.randomAnim) state.randomAnim = pickRandomAnim();
      return state.randomAnim;
    }
    if (settings.anim === 'adaptive') {
      if (!state.adaptiveAnim) state.adaptiveAnim = pickAdaptiveAnim();
      return state.adaptiveAnim;
    }
    return settings.anim;
  }
  function animLabel(id) {
    const f = ALL_ANIMS.find(a => a[0] === id);
    return f ? f[1] : id;
  }
  function applyAnimAttrs() {
    const a = curAnim();
    const isKin = !!(KIN && KIN.isKineticId(a));
    panel.dataset.anim = a;
    panel.dataset.kind = NEW_EDITS.has(a) ? 'edit2' : '';
    panel.classList.toggle('is-kinetic', isKin);
    if (!isKin) panel.classList.remove('is-kinetic-amoled');
    panel.classList.toggle('g-reveal', REVEAL.has(a));
    panel.classList.toggle('g-solid', SOLID.has(a));
    if (animModeHintEl) {
      if (settings.anim === 'adaptive') animModeHintEl.textContent = `Adaptativo ativo · estilo atual: ${animLabel(a)}`;
      else if (settings.anim === 'shuffle') animModeHintEl.textContent = `Aleatório ativo · estilo atual: ${animLabel(a)}`;
      else animModeHintEl.textContent = '';
    }
  }

  // Tamanhos e fonte do texto (ajustam variáveis CSS do painel)
  function applyLook() {
    const stack = fontStack();
    panel.style.setProperty('--ls', settings.sizeLyric / 100);
    panel.style.setProperty('--ts', settings.sizeTr / 100);
    panel.style.setProperty('--rs', settings.sizeRm / 100);
    panel.style.setProperty('--lfont', stack);
    panel.style.setProperty('--lfont-ja', jaStack(stack));
    if (fontSel.value !== settings.font) fontSel.value = settings.font;
    Object.entries(fontChips).forEach(([id, b]) => b.setAttribute('aria-pressed', String(id === settings.font)));
    customFont.hidden = settings.font !== 'custom';
    if (customFont.value !== settings.customFont && document.activeElement !== customFont) customFont.value = settings.customFont;
    SIZES.forEach(([key]) => {
      const o = sizeInputs[key];
      if (String(o.rng.value) !== String(settings[key])) o.rng.value = settings[key];
      o.val.textContent = settings[key] + '%';
    });
    const sig = [settings.sizeLyric, settings.sizeTr, settings.sizeRm, stack].join('|');
    if (sig !== layoutSig) {
      layoutSig = sig;
      requestAnimationFrame(() => { if (state.synced) place(true); }); // a linha atual muda de posição
    }
  }

  // Efeito de "corte" dos estilos de edit: reinicia flash e tremida a cada linha nova.
  // No máximo ~2 cortes por segundo (evita piscar rápido demais).
  let lastKick = 0;
  function kick() {
    if (reduceMotion) return;
    const now = performance.now();
    if (now - lastKick < 450) return;
    lastKick = now;
    panel.classList.remove('lsyt-hit');
    void panel.offsetWidth;
    panel.classList.add('lsyt-hit');
  }

  function applyUiLang() {
    const code = UI_I18N[settings.uiLang] ? settings.uiLang : 'pt';
    const t = UI_I18N[code];
    Object.entries(tabBtns).forEach(([id, b]) => { if (t.tabs[id]) b.textContent = t.tabs[id]; });
    Object.entries(uiLangChips).forEach(([c, b]) => b.setAttribute('aria-pressed', String(c === code)));
    if (trBtn) trBtn.textContent = t.tr;
    if (rmBtn) rmBtn.textContent = t.rm;
    if (i18nNodes.subAnim) i18nNodes.subAnim.textContent = t.subAnim;
    if (i18nNodes.subEdit) i18nNodes.subEdit.textContent = t.subEdit;
    if (i18nNodes.subKin) i18nNodes.subKin.textContent = t.subKin;
    if (i18nNodes.styleFilter) i18nNodes.styleFilter.placeholder = t.filterPh;
    if (i18nNodes.secAppLang) i18nNodes.secAppLang.textContent = t.secAppLang;
    if (chips.adaptive) chips.adaptive.textContent = t.adapt;
    if (chips.shuffle) chips.shuffle.textContent = t.rand;
    if (offsetBtn) {
      const s = (state.offset >= 0 ? '+' : '−') + Math.abs(state.offset).toFixed(2).replace('.', ',') + ' s';
      offsetBtn.textContent = t.tempo + ' ' + s;
    }
  }

  function applySettings() {
    applyUiLang();
    applyAnimAttrs();
    rubyUi();
    if (!window.__lsyt) panel.classList.toggle('is-big', !!settings.big);
    panel.dataset.bgMotion = settings.bgMotion ? 'on' : 'off';
    panel.classList.toggle('show-tr', settings.tr);
    panel.classList.toggle('show-rm', settings.rm);
    trBtn.setAttribute('aria-pressed', String(settings.tr));
    rmBtn.setAttribute('aria-pressed', String(settings.rm));
    if (capaTg) capaTg.setAttribute('aria-checked', String(settings.theme === 'capa'));
    if (bgMotionTg) bgMotionTg.setAttribute('aria-checked', String(settings.bgMotion));
    if (trTg) trTg.setAttribute('aria-checked', String(settings.tr));
    if (rmTg) rmTg.setAttribute('aria-checked', String(settings.rm));
    if (phoneticTg) phoneticTg.setAttribute('aria-checked', String(settings.phoneticRm));
    if (phoneticWrap) phoneticWrap.hidden = !settings.phoneticRm;
    const langObj = LANGS.find(l => l[0] === settings.lang);
    if (trSubEl && langObj) trSubEl.textContent = langObj[1];
    Object.entries(chips).forEach(([id, b]) => b.setAttribute('aria-pressed', String(id === settings.anim)));
    Object.entries(swatches).forEach(([id, b]) => b.setAttribute('aria-pressed', String(id === settings.theme)));
    Object.entries(langChips).forEach(([id, b]) => b.setAttribute('aria-pressed', String(id === settings.lang)));
    Object.entries(phoneticChips).forEach(([id, b]) => b.setAttribute('aria-pressed', String(id === settings.phoneticLang)));
    Object.entries(kinBgChips).forEach(([id, b]) => b.setAttribute('aria-pressed', String(id === settings.kinBg)));
    Object.entries(kinMetaChips).forEach(([id, b]) => b.setAttribute('aria-pressed', String(id === settings.kinMetaPos)));
    Object.entries(kinInputs).forEach(([k, o]) => {
      if (String(o.rng.value) !== String(settings[k])) o.rng.value = settings[k];
      o.val.textContent = o.fmt(settings[k]);
    });
    langSel.value = settings.lang;
    if (syncAutoBtn) syncAutoBtn.setAttribute('aria-checked', String(settings.autoSync));
    applyLook();
    applyTheme();
    maybeTranslate();
    if (settings.rm && settings.phoneticRm) applyPhoneticFallback();
  }

  // ---------- Capa do álbum: fundo e cores ----------
  function setArt(url) {
    if (!url) {
      coverEl.hidden = true;
      if (coverSlot) coverSlot.classList.remove('has-art');
      bgs.forEach(b => b.classList.remove('is-on'));
      return;
    }
    const img = new Image();
    img.onload = () => {
      coverEl.src = url;
      coverEl.hidden = false;
      if (coverSlot) coverSlot.classList.add('has-art');
      const next = bgs[bgIdx ^ 1];
      next.style.backgroundImage = `url("${url}")`;
      next.classList.add('is-on');
      bgs[bgIdx].classList.remove('is-on');
      bgIdx ^= 1;
    };
    img.src = url;
  }

  function rgbToHsl(r, g, b) {
    r /= 255; g /= 255; b /= 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b);
    const l = (max + min) / 2;
    let h = 0, s = 0;
    if (max !== min) {
      const d = max - min;
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
      else if (max === g) h = (b - r) / d + 2;
      else h = (r - g) / d + 4;
      h *= 60;
    }
    return [h, s, l];
  }

  function paletteFrom(img) {
    const S = 24;
    const c = document.createElement('canvas');
    c.width = c.height = S;
    const ctx = c.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(img, 0, 0, S, S);
    const px = ctx.getImageData(0, 0, S, S).data;
    const buckets = Array.from({ length: 12 }, () => ({ w: 0, h: 0 }));
    for (let i = 0; i < px.length; i += 4) {
      const [h, s, l] = rgbToHsl(px[i], px[i + 1], px[i + 2]);
      if (s < 0.25 || l < 0.15 || l > 0.9) continue;
      const k = Math.round(h / 30) % 12;
      const w = s * (1 - Math.abs(l - 0.5));
      buckets[k].w += w;
      buckets[k].h += (k === 0 && h > 180 ? h - 360 : h) * w;
    }
    const top = buckets.filter(b => b.w > 0).map(b => ({ w: b.w, h: b.h / b.w })).sort((a, b) => b.w - a.w).slice(0, 3);
    if (!top.length) return null;
    const hues = top.map(b => (b.h + 360) % 360);
    while (hues.length < 3) hues.push((hues[0] + hues.length * 40) % 360);
    return {
      c: hues.map((h, i) => `hsl(${Math.round(h)} ${i === 0 ? 80 : 70}% ${i === 0 ? 58 : 62}%)`),
      base: `hsl(${Math.round(hues[0])} 40% 9%)`
    };
  }

  async function loadPalette(url) {
    if (!url) return null;
    try {
      const dataUrl = await chrome.runtime.sendMessage({ type: 'image', url });
      if (!dataUrl) return null;
      const img = new Image();
      await new Promise((ok, no) => { img.onload = ok; img.onerror = no; img.src = dataUrl; });
      return paletteFrom(img);
    } catch (e) {
      return null;
    }
  }

  // ---------- Ajuste de tempo (salvo por música + detecção automática) ----------
  // O ajuste vale para a letra escolhida (cada versão tem o seu tempo)
  function offsetKey() { return 'off|' + state.key + (state.candId != null ? '|' + state.candId : ''); }

  function saveOffset() {
    try { chrome.storage.local.set({ [offsetKey()]: state.offset }); } catch (e) { /* extensão recarregada */ }
  }

  async function readOffset() {
    try {
      const k = offsetKey();
      const legacy = 'off|' + state.key; // ajustes salvos por versões antigas da extensão
      const r = await chrome.storage.local.get([k, legacy]);
      if (r[k] !== undefined && isFinite(r[k])) return r[k];
      if (r[legacy] !== undefined && isFinite(r[legacy])) return r[legacy];
      return null;
    } catch (e) {
      return null;
    }
  }

  function fmtOffset(v, alwaysTwo) {
    v = Math.round((v || 0) * 100) / 100;
    const dec = alwaysTwo || Math.round(Math.abs(v) * 100) % 10 !== 0 ? 2 : 1;
    const s = v.toFixed(dec).replace('.', ',');
    return (v > 0 ? '+' : '') + s + 's';
  }

  function setOffset(v, save) {
    state.offset = Math.round((v || 0) * 100) / 100;
    if (Object.is(state.offset, -0)) state.offset = 0;
    const s = (state.offset >= 0 ? '+' : '−') + Math.abs(state.offset).toFixed(2).replace('.', ',') + ' s';
    offsetBtn.textContent = 'Tempo ' + s;
    updateSyncPopUi(false);
    if (save) saveOffset();
  }

  function changeOffset(delta) { setOffset(state.offset + delta, true); }

  // Lê a tag [offset:ms] dentro do arquivo LRC (em milissegundos; positivo adianta a letra)
  function parseLrcOffset(raw) {
    const m = (raw || '').match(/\[offset\s*:\s*([+-]?\d+(?:\.\d+)?)\s*\]/i);
    if (!m) return 0;
    const sec = parseFloat(m[1]) / 1000;
    return isFinite(sec) && Math.abs(sec) <= 30 ? Math.round(sec * 100) / 100 : 0;
  }

  // Detecta automaticamente atraso ou avanço da letra (tag [offset] do LRC + diferença de duração entre áudio e letra)
  function estimateAutoOffset(c, lines, videoDuration) {
    if (!c || !lines || !lines.length) return 0;
    let off = parseLrcOffset(c.synced);

    if (c.duration && videoDuration) {
      const delta = c.duration - videoDuration; // > 0: letra mais longa (atrasada -> adiantar); < 0: vídeo mais longo (adiantada -> atrasar)
      const absD = Math.abs(delta);
      if (absD >= 1.5 && absD <= 25) {
        const vocal = lines.filter(l => !l.instr);
        const firstT = vocal.length ? vocal[0].t : lines[0].t;
        const lastT = vocal.length ? vocal[vocal.length - 1].t : lines[lines.length - 1].t;
        if (delta > 0) {
          // Letra atrasada: adianta sem empurrar a primeira linha para antes de 0s
          const maxSafe = lastT > videoDuration - 1 ? delta : Math.max(0, firstT - 0.5);
          off += Math.min(delta, maxSafe);
        } else {
          // Vídeo mais longo (intro maior): atrasa a letra só se as linhas ainda couberem na duração do vídeo
          const shiftedLast = lastT - delta; // -delta é positivo
          if (shiftedLast <= videoDuration + 3) {
            off += Math.max(delta, -20);
          }
        }
      }
    }
    off = Math.round(off * 100) / 100;
    return Math.abs(off) >= 0.1 ? off : 0;
  }

  // ---------- Dados da música ----------
  function getVideo() {
    if (!video || !video.isConnected) video = document.querySelector('video');
    return video;
  }

  function getTrack() {
    const md = navigator.mediaSession && navigator.mediaSession.metadata;
    let title = md && md.title;
    let artist = md && md.artist;
    let album = md && md.album;
    let art = '';
    if (md && md.artwork && md.artwork.length) art = md.artwork[md.artwork.length - 1].src;

    if (!title) {
      const t = document.querySelector('ytmusic-player-bar .title');
      title = t && t.textContent.trim();
      const by = document.querySelector('ytmusic-player-bar .byline');
      if (by) {
        const parts = by.textContent.split('•').map(s => s.trim());
        artist = parts[0];
        album = parts[1];
      }
    }
    if (!art) {
      const im = document.querySelector('ytmusic-player-bar img');
      art = (im && im.src) || '';
    }
    return title ? { title, artist: artist || '', album: album || '', art } : null;
  }

  function getDuration() {
    const v = getVideo();
    return v && isFinite(v.duration) && v.duration > 0 ? Math.round(v.duration) : 0;
  }

  // ---------- Letra ----------
  function parseLrc(raw) {
    const out = [];
    const re = /\[(\d+):(\d+(?:[.,]\d+)?)\]/g;
    for (const row of raw.split(/\r?\n/)) {
      const stamps = [...row.matchAll(re)];
      if (!stamps.length) continue;
      const rawLine = row.replace(re, '').trim();
      const text = rawLine.replace(/<\d+:\d+(?:[.,]\d+)?>/g, '').replace(/<[^>]+>/g, '').trim();
      for (const m of stamps) {
        out.push({ t: parseInt(m[1], 10) * 60 + parseFloat(m[2].replace(',', '.')), text: text || '♪', rawText: rawLine });
      }
    }
    return out.sort((a, b) => a.t - b.t);
  }

  function stripLrc(raw) {
    return raw.split(/\r?\n/).map(l => l.replace(/\[[^\]]*\]|<\d+:\d+(?:[.,]\d+)?>/g, '').trim()).join('\n').trim();
  }

  // ---------- Idiomas e escritas ----------
  // Português/inglês/espanhol... separam palavras por espaço. Japonês, chinês e tailandês não:
  // por isso a linha é segmentada com o dicionário do navegador (Intl.Segmenter) e o tempo
  // de cada pedaço é estimado em sílabas/moras, não em letras.
  const RE = {
    kana: /[\u3040-\u30ff\u31f0-\u31ff\uff66-\uff9f]/,
    han: /[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]/,
    hangul: /[\u1100-\u11ff\u3130-\u318f\uac00-\ud7af]/,
    thai: /[\u0e00-\u0e7f]/,
    arabic: /[\u0600-\u06ff\u0750-\u077f]/,
    hebrew: /[\u0590-\u05ff]/
  };
  const SMALL_KANA = /[ぁぃぅぇぉゃゅょゎァィゥェォャュョヮ]/;
  const VOWELS = /[aeiouyàáâãäåæèéêëìíîïòóôõöøùúûüýÿœаеёиоуыэюяіїєαεηιουωάέήίόύώ]+/g;
  const PAUSE = /[,;:.!?…—–、。！？，；：]+$/;

  function detectLang(text, songJa) {
    if (RE.kana.test(text)) return 'ja';
    if (RE.han.test(text)) return songJa ? 'ja' : 'zh'; // só kanji: segue o idioma do resto da música
    if (RE.hangul.test(text)) return 'ko';
    if (RE.thai.test(text)) return 'th';
    if (RE.arabic.test(text)) return 'ar';
    if (RE.hebrew.test(text)) return 'he';
    return '';
  }

  // Duração relativa de uma palavra ≈ número de sílabas (moras no japonês)
  function sylWeight(word, ja) {
    let n = 0, latin = '';
    for (const ch of word) {
      if (RE.kana.test(ch)) {
        if (!SMALL_KANA.test(ch)) n += (ch === 'っ' || ch === 'ッ') ? 0.6 : 1;
      } else if (RE.han.test(ch)) n += ja ? 1.8 : 1;
      else if (RE.hangul.test(ch)) n += 1;
      else if (RE.thai.test(ch)) n += /[\u0e01-\u0e2e]/.test(ch) ? 0.45 : 0;
      else if (RE.arabic.test(ch) || RE.hebrew.test(ch)) n += 0.4;
      else if (/\p{L}/u.test(ch)) latin += ch;
      else if (/\p{N}/u.test(ch)) n += 0.8;
    }
    if (latin) {
      const w = latin.toLowerCase();
      let v = (w.match(VOWELS) || []).length;
      if (v > 1 && /[^aeiou]e$/.test(w) && !/le$/.test(w)) v--; // "love", "time": e final mudo
      n += Math.max(1, v);
    }
    return Math.max(0.5, n);
  }

  const segs = {};
  function segmenter(lang) {
    if (!('Segmenter' in Intl)) return null;
    try { return segs[lang] || (segs[lang] = new Intl.Segmenter(lang, { granularity: 'word' })); } catch (e) { return null; }
  }

  // Quebra a linha em unidades do karaokê. sp = há espaço depois da unidade.
  function tokenize(text, lang) {
    if (lang !== 'ja' && lang !== 'zh' && lang !== 'th') {
      return text.split(/\s+/).filter(Boolean).map(t => ({ text: t, sp: true }));
    }
    let parts = [];
    const sg = segmenter(lang);
    if (sg) for (const x of sg.segment(text)) parts.push(x.segment);
    if (parts.length < 2 && Array.from(text.replace(/\s+/g, '')).length > 3) parts = Array.from(text); // sem segmentador
    const ja = lang === 'ja';
    const out = [];
    let cur = '';
    const flush = sp => { if (cur) { out.push({ text: cur, sp }); cur = ''; } };
    for (const p of parts) {
      if (/^\s+$/.test(p)) {
        if (cur) flush(true); else if (out.length) out[out.length - 1].sp = true;
        continue;
      }
      if (/^[\p{P}\p{S}]+$/u.test(p)) { // pontuação gruda na unidade anterior
        if (cur) cur += p; else if (out.length) out[out.length - 1].text += p; else cur = p;
        if (cur && PAUSE.test(cur)) flush(false);
        continue;
      }
      cur += p;
      // junta partículas pequenas até formar um bloco de ~2-3 moras (evita "piscar" a cada kana)
      if (sylWeight(cur, ja) >= 2.4) flush(false);
    }
    flush(false);
    // sobra pequena no fim (ex.: "に", "た") vira parte do bloco anterior
    const n = out.length;
    if (n > 1 && !out[n - 2].sp && sylWeight(out[n - 1].text, ja) < 1.5) {
      out[n - 2].text += out[n - 1].text;
      out[n - 2].sp = out[n - 1].sp;
      out.pop();
    }
    return out.length ? out : [{ text, sp: true }];
  }

  // Segundos por "unidade" (sílaba) nesta música, aprendido com o intervalo entre as linhas
  function secPerUnit(lines) {
    const xs = [];
    lines.forEach((l, i) => {
      const next = lines[i + 1];
      if (!next || l.instr || l.units < 3) return;
      const gap = next.t - l.t;
      if (gap > 0.8 && gap < 9) xs.push(gap / l.units);
    });
    if (xs.length < 4) return 0.26;
    xs.sort((a, b) => a - b);
    return Math.min(0.6, Math.max(0.1, xs[xs.length >> 1] * 0.8));
  }

  // Cada linha vira palavras; o preenchimento "karaokê" segue o tempo entre uma linha e a próxima.
  function buildLines(all) {
    // pausas curtas e o fim da música não viram "bolinhas" (evita piscar entre as linhas)
    const parsed = all.filter((l, i) => l.text !== '♪' || (all[i + 1] && all[i + 1].t - l.t >= 3));
    // introdução longa: mostra as bolinhas até a primeira linha
    if (parsed.length && parsed[0].t >= 5 && parsed[0].text !== '♪') parsed.unshift({ t: 0, text: '♪' });

    const songJa = parsed.some(l => RE.kana.test(l.text));
    const prep = parsed.map(l => {
      if (l.text === '♪') return { t: l.t, instr: true, text: '', lang: '', toks: [], wts: [], units: 0 };
      const lang = detectLang(l.text, songJa);
      const toks = tokenize(l.text, lang);
      const wts = toks.map(t => sylWeight(t.text, lang === 'ja') + (PAUSE.test(t.text) ? 0.8 : 0));
      return { t: l.t, instr: false, text: l.text, rawText: l.rawText || '', lang, toks, wts, units: wts.reduce((a, b) => a + b, 0) };
    });

    const spu = secPerUnit(prep);
    return prep.map((l, i) => {
      const next = prep[i + 1];
      const gap = next ? next.t - l.t : Infinity;
      const toks = l.instr ? [{ text: '●', sp: true }, { text: '●', sp: true }, { text: '●', sp: true }] : l.toks;
      const wts = l.instr ? [1, 1, 1] : l.wts;
      const total = wts.reduce((a, b) => a + b, 0) || 1;
      let cum = 0;
      const ws = toks.map((t, k) => {
        const start = cum / total;
        cum += wts[k];
        return { text: t.text, sp: t.sp, start, end: cum / total, fill: -1, el: null, ja: l.lang === 'ja', sig: '' };
      });
      let dur;
      if (l.instr) {
        dur = gap * 0.95; // as bolinhas acendem durante todo o trecho instrumental
      } else {
        const est = Math.max(0.9, l.units * spu);
        dur = gap <= est * 1.35 ? gap * 0.95 : est; // linha colada na próxima: ocupa o intervalo todo
      }
      dur = Math.max(0.3, dur);
      return { t: l.t, text: l.text, rawText: l.rawText || '', instr: l.instr, lang: l.lang, words: ws, dur, el: null, d: -1, rmEl: null, trEl: null };
    });
  }

  function renderSynced() {
    panel.classList.remove('is-plain');
    state.items = state.lines;
    track.replaceChildren(...state.lines.map(line => {
      const d = el('div', 'lsyt-line' + (line.instr ? ' is-instr' : ''));
      const orig = el('div', 'lsyt-orig');
      if (line.lang) { // glifos, fonte e quebra de linha corretos para cada idioma
        orig.lang = line.lang;
        if (line.lang === 'ar' || line.lang === 'he') orig.dir = 'rtl';
      }
      d.style.setProperty('--n', line.words.length);
      line.words.forEach((w, k) => {
        w.el = el('span', 'lsyt-word', w.text);
        w.el.style.setProperty('--i', k); // posição da palavra (animações escalonadas)
        orig.append(w.el);
        if (w.sp) orig.append(' ');
      });
      line.rmEl = el('div', 'lsyt-rm');
      line.trEl = el('div', 'lsyt-tr');
      d.append(orig, line.rmEl, line.trEl);
      d.addEventListener('click', () => seekTo(line));
      line.el = d;
      return d;
    }));
    viewport.scrollTop = 0;
    if (kineticEngine) kineticEngine.setLines(state.lines);
    requestAnimationFrame(() => {
      place(true);
      track.classList.add('is-ready');
    });
  }

  function renderPlain(text) {
    panel.classList.add('is-plain');
    const songJa = RE.kana.test(text);
    state.items = text.split(/\r?\n/).map(l => {
      const d = el('div', 'lsyt-line');
      const rmEl = el('div', 'lsyt-rm');
      const trEl = el('div', 'lsyt-tr');
      const o = el('div', 'lsyt-orig', l || '\u00a0');
      const lg = detectLang(l, songJa);
      if (lg) { o.lang = lg; if (lg === 'ar' || lg === 'he') o.dir = 'rtl'; }
      d.append(o, rmEl, trEl);
      return { text: l.trim(), lang: lg, el: d, rmEl, trEl };
    });
    track.replaceChildren(...state.items.map(i => i.el));
    viewport.scrollTop = 0;
    track.classList.add('is-ready');
  }

  function seekTo(line) {
    const v = getVideo();
    if (v) v.currentTime = Math.max(0, line.t - state.offset - LEAD + 0.05);
  }

  function indexAt(t) {
    let lo = 0, hi = state.lines.length - 1, ans = -1;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      if (state.lines[mid].t <= t) { ans = mid; lo = mid + 1; } else { hi = mid - 1; }
    }
    return ans;
  }

  function place(instant) {
    const line = state.lines[Math.max(state.active, 0)];
    if (!line || !line.el || !viewport.clientHeight) return;
    const y = viewport.clientHeight * 0.4 - (line.el.offsetTop + line.el.offsetHeight / 2);
    if (instant || reduceMotion) {
      track.classList.add('no-anim');
      track.style.transform = `translateY(${y}px)`;
      void track.offsetWidth;
      track.classList.remove('no-anim');
    } else {
      track.style.transform = `translateY(${y}px)`;
    }
  }

  function applyActive(idx, instant) {
    const prev = state.lines[state.active];
    if (prev) {
      prev.el.classList.remove('is-active');
      prev.words.forEach(w => { w.fill = -1; w.el.classList.remove('on', 'cur'); });
    }
    state.active = idx;
    const cur = state.lines[idx];
    if (cur) cur.el.classList.add('is-active');

    const ref = idx < 0 ? -1 : idx;
    state.lines.forEach((line, i) => {
      const d = Math.min(4, Math.abs(i - ref));
      if (d !== line.d) { line.d = d; line.el.dataset.d = d; }
    });
    if (KICK.has(panel.dataset.anim) && idx >= 0 && !instant) kick();
    place(instant);
  }

  // ---------- Relógio suavizado ----------
  // Alguns navegadores atualizam currentTime em saltos; entre um salto e outro estimamos
  // o tempo com o relógio do sistema (e corrigimos aos poucos, sem "puxões").
  const clk = { base: 0, wall: 0, ct: -1 };
  function playTime(v) {
    const now = performance.now();
    const ct = v.currentTime;
    if (v.paused || v.ended || v.seeking) {
      clk.base = clk.ct = ct;
      clk.wall = now;
      return ct;
    }
    const rate = v.playbackRate || 1;
    if (ct !== clk.ct) {
      const est = clk.base + ((now - clk.wall) / 1000) * rate;
      const drift = ct - est;
      clk.base = Math.abs(drift) > 0.3 ? ct : est + drift * 0.5; // salto grande = busca na barra
      clk.wall = now;
      clk.ct = ct;
    }
    const est = clk.base + ((now - clk.wall) / 1000) * rate;
    return Math.min(est, ct + 0.25); // se o áudio travar, o relógio não corre sozinho
  }

  // ---------- Loop de sincronização (a cada quadro) ----------
  let lastSecCur = -1, lastSecDur = -1;
  function frame() {
    requestAnimationFrame(frame);
    const v = getVideo();
    if (!v || panel.hidden) return;

    if (v.duration > 0) {
      const ct = Math.max(0, v.currentTime || 0);
      barFill.style.transform = `scaleX(${clamp01(ct / v.duration).toFixed(4)})`;
      const sCur = Math.floor(ct);
      const sDur = Math.floor(v.duration);
      if (sCur !== lastSecCur && timeCurEl) { lastSecCur = sCur; timeCurEl.textContent = fmtTime(sCur); }
      if (sDur !== lastSecDur && timeDurEl) { lastSecDur = sDur; timeDurEl.textContent = fmtTime(sDur); }
    }
    if (!state.synced) return;

    const t = playTime(v) + state.offset + LEAD;
    const idx = indexAt(t);
    if (idx !== state.active) applyActive(idx, Math.abs(idx - state.active) > 3);

    const activeAnim = panel.dataset.anim;
    if (KIN && kineticEngine && kineticStage && KIN.isKineticId(activeAnim)) {
      try {
        if (state.lines.length && (kineticEngine.sourceRef !== state.lines || !kineticEngine.words.length)) {
          kineticEngine.setLines(state.lines);
        }
        const preset = KIN.PRESET_MAP.get(activeAnim);
        const fs = kineticEngine.step(t, performance.now(), settings.kinSpeed / 100);
        kineticStage.render(fs, preset, {
          blur: settings.kinBlur / 100,
          scale: settings.kinScale / 100,
          speed: settings.kinSpeed / 100,
          gap: settings.kinGap / 100,
          bg: settings.kinBg,
          metaPos: settings.kinMetaPos
        }, panel);
      } catch (err) { /* protege o loop de animação contra congelamento */ }
      return;
    }

    const line = state.lines[idx];
    if (!line) return;
    const p = clamp01((t - line.t) / line.dur);
    for (const w of line.words) {
      const f = Math.round(clamp01((p - w.start) / (w.end - w.start)) * 200) / 200;
      if (f !== w.fill) {
        w.fill = f;
        w.el.style.setProperty('--w', f);
        w.el.classList.toggle('on', f > 0);
        w.el.classList.toggle('cur', f > 0 && f < 1); // palavra sendo cantada agora
      }
    }
  }

  // ---------- Tradução e pronúncia (em lote + cache persistente) ----------
  const norm = s => s.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');

  // Idioma de origem conhecido = tradução melhor (o "automático" confunde japonês curto com chinês)
  const slFor = l => ({ ja: 'ja', ko: 'ko', th: 'th', ar: 'ar', he: 'he', zh: 'zh-CN' }[l] || 'auto');

  const TR_CACHE_MAX = 80;
  const TR_CACHE_TTL = 30 * 864e5; // 30 dias
  let trCacheLock = Promise.resolve();

  function trStoreKey() { return 'tr|' + state.key + '|' + settings.lang; }

  async function loadTrStore() {
    try {
      const k = trStoreKey();
      const r = await chrome.storage.local.get(k);
      const e = r[k];
      if (e && Date.now() - e.t < TR_CACHE_TTL && e.v) return e.v;
    } catch (e) { /* sem cache */ }
    return null;
  }

  function saveTrStore(k, mapObj) {
    trCacheLock = trCacheLock.then(async () => {
      try {
        const got = await chrome.storage.local.get('tr-index');
        const next = (got['tr-index'] || []).filter(x => x !== k);
        next.push(k);
        const drop = next.splice(0, Math.max(0, next.length - TR_CACHE_MAX));
        if (drop.length) await chrome.storage.local.remove(drop);
        await chrome.storage.local.set({ [k]: { t: Date.now(), v: mapObj }, 'tr-index': next });
      } catch (e) { /* cheio ou extensão recarregada */ }
    });
  }

  // Romanização offline para coreano (Hangul) e fallback local de kana japonês
  const KO_L = ['g','kk','n','d','tt','r','m','b','pp','s','ss','','j','jj','ch','k','t','p','h'];
  const KO_V = ['a','ae','ya','yae','eo','e','yeo','ye','o','wa','wae','oe','yo','u','wo','we','wi','yu','eu','ui','i'];
  const KO_T = ['','k','k','k','n','n','n','t','l','l','l','l','l','l','l','l','m','p','p','t','t','ng','t','t','k','t','p','t'];
  function hangulToRomaji(str) {
    let out = '';
    for (const ch of str) {
      const code = ch.charCodeAt(0) - 0xAC00;
      if (code >= 0 && code <= 11171) {
        const l = Math.floor(code / 588);
        const v = Math.floor((code % 588) / 28);
        const t = code % 28;
        out += KO_L[l] + KO_V[v] + KO_T[t];
      } else {
        out += ch;
      }
    }
    return out.trim();
  }

  // Transliteração offline de cirílico (russo) e guia fonético opcional (alemão, francês, inglês, italiano, espanhol)
  const CYR = {
    а:'a',б:'b',в:'v',г:'g',д:'d',е:'ye',ё:'yo',ж:'zh',з:'z',и:'i',й:'y',к:'k',л:'l',м:'m',н:'n',
    о:'o',п:'p',р:'r',с:'s',т:'t',у:'u',ф:'f',х:'kh',ц:'ts',ч:'ch',ш:'sh',щ:'shch',ъ:'',ы:'y',ь:'',
    э:'e',ю:'yu',я:'ya'
  };
  function cyrillicToLatin(str) {
    let out = '';
    for (const ch of str) {
      const lo = ch.toLowerCase();
      if (lo in CYR) {
        const rep = CYR[lo];
        out += ch !== lo && rep ? rep[0].toUpperCase() + rep.slice(1) : rep;
      } else out += ch;
    }
    return out.trim();
  }

  function detectLatinLang(sample) {
    const s = ' ' + (sample || '').toLowerCase() + ' ';
    if (/[ßäöü]/.test(s) || /\b(ich|nicht|und|der|die|das|mein|dein|wir|ihr|ist|bin|ein|eine|auf|mit|für|über|dich|mich|noch|auch|schon)\b/.test(s)) return 'de';
    if (/[œàù]|(?:\b(?:je|tu|nous|vous|mais|avec|dans|pour|une|les|des|est|sont|pas|tout|c'est|j'ai|mon|ton|rien)\b)/.test(s)) return 'fr';
    if (/[ñ¿¡]|\b(que|para|los|las|pero|como|todo|eres|estoy|quiero|cuando|donde|siempre|noche|vida|corazón)\b/.test(s)) return 'es';
    if (/\b(che|non|sono|sei|mio|mia|tuo|tua|gli|della|delle|nel|più|così|perché|sempre|amore|notte|cuore)\b/.test(s)) return 'it';
    if (/\b(você|não|que|com|para|uma|isso|tudo|aqui|agora|meu|minha|está|estou|quero|coração|saudade)\b/.test(s)) return 'pt';
    return 'en';
  }

  function phoneticWordDe(w) {
    let s = w.toLowerCase();
    s = s
      .replace(/tsch/g, 'tch')
      .replace(/sch/g, 'ch')
      .replace(/dch/g, 'tch')
      .replace(/^sp/g, 'chp')
      .replace(/^st/g, 'cht')
      .replace(/qu/g, 'kv')
      .replace(/äu|eu/g, 'ói')
      .replace(/ei|ai/g, 'ai')
      .replace(/ie/g, 'ii')
      .replace(/ck/g, 'k')
      .replace(/ph/g, 'f')
      .replace(/ß/g, 'ss')
      .replace(/ä/g, 'é')
      .replace(/ö/g, 'êu')
      .replace(/ü/g, 'iu')
      .replace(/([aou])ch/g, '$1rr')
      .replace(/ch/g, 'ch')
      .replace(/ig$/g, 'ich')
      .replace(/er$/g, 'a')
      .replace(/tion$/g, 'tsion')
      .replace(/w/g, 'v')
      .replace(/^v/g, 'f')
      .replace(/v/g, 'f')
      .replace(/j/g, 'i')
      .replace(/z/g, 'ts')
      .replace(/^s([aeiouéê])/g, 'z$1')
      .replace(/([aeiouéê])h/g, '$1')
      .replace(/^h/g, 'rr');
    return s;
  }

  function phoneticWordFr(w) {
    let s = w.toLowerCase();
    s = s
      .replace(/eaux?$/g, 'ô')
      .replace(/eau/g, 'ô')
      .replace(/au/g, 'ô')
      .replace(/ou/g, 'u')
      .replace(/oi/g, 'uá')
      .replace(/ai|ei/g, 'é')
      .replace(/ch/g, 'sh')
      .replace(/gn/g, 'nh')
      .replace(/qu/g, 'k')
      .replace(/ph/g, 'f')
      .replace(/tion$/g, 'ssion')
      .replace(/ç/g, 's')
      .replace(/j/g, 'j')
      .replace(/u/g, 'iu')
      .replace(/([a-zàâéèêîôû])e$/g, '$1')
      .replace(/[stxdpz]$/g, '');
    return s || w.toLowerCase();
  }

  function phoneticWordEn(w) {
    let s = w.toLowerCase();
    const MAP = {
      the:'dâ', you:'iú', your:'iór', are:'ár', is:'iz', to:'tu', of:'óv', and:'énd',
      i:'ai', my:'mai', me:'mii', we:'uii', they:'dei', their:'dér', this:'dis', that:'dét',
      with:'uid', what:'uót', when:'uén', where:'uér', why:'uai', who:'rruu', how:'rráu',
      love:'lâv', heart:'rrárt', night:'nait', light:'lait', right:'rait', time:'taim',
      know:'nôu', now:'náu', down:'dáun', out:'áut', about:'abáut', could:'kúd', would:'uúd',
      should:'shúd', through:'fruu', thought:'fót', never:'néva', ever:'éva', world:'uôrld'
    };
    if (MAP[s]) return MAP[s];
    s = s
      .replace(/tion$/g, 'shân')
      .replace(/sion$/g, 'jân')
      .replace(/igh/g, 'ai')
      .replace(/ough/g, 'ôu')
      .replace(/^kn/g, 'n')
      .replace(/^wr/g, 'r')
      .replace(/ph/g, 'f')
      .replace(/sh/g, 'ch')
      .replace(/ch/g, 'tch')
      .replace(/th/g, 'd')
      .replace(/ee|ea/g, 'ii')
      .replace(/oo/g, 'uu')
      .replace(/ow$/g, 'ôu')
      .replace(/ck/g, 'k')
      .replace(/qu/g, 'ku')
      .replace(/([bcdfghjklmnpqrstvwxz])e$/g, '$1')
      .replace(/^h/g, 'rr')
      .replace(/w/g, 'u')
      .replace(/y$/g, 'i');
    return s;
  }

  function phoneticWordIt(w) {
    let s = w.toLowerCase();
    s = s
      .replace(/gli/g, 'lhi')
      .replace(/gn/g, 'nh')
      .replace(/sc([eiéè])/g, 'ch$1')
      .replace(/ch/g, 'k')
      .replace(/gh/g, 'g')
      .replace(/c([eiéè])/g, 'tch$1')
      .replace(/g([eiéè])/g, 'dj$1')
      .replace(/qu/g, 'ku')
      .replace(/z/g, 'ts');
    return s;
  }

  function phoneticWordEs(w) {
    let s = w.toLowerCase();
    s = s
      .replace(/ll/g, 'lh')
      .replace(/ñ/g, 'nh')
      .replace(/ch/g, 'tch')
      .replace(/g([eiéí])/g, 'rr$1')
      .replace(/j/g, 'rr')
      .replace(/qu/g, 'k')
      .replace(/z/g, 's');
    return s;
  }

  function phoneticLine(text, lang) {
    const fn = { de: phoneticWordDe, fr: phoneticWordFr, en: phoneticWordEn, it: phoneticWordIt, es: phoneticWordEs }[lang];
    if (!fn) return '';
    return text.replace(/[\p{L}’']+/gu, m => fn(m));
  }

  function resolvePhoneticLang(text, slHint) {
    if (settings.phoneticLang && settings.phoneticLang !== 'auto') return settings.phoneticLang;
    if (slHint && ['de', 'fr', 'en', 'it', 'es', 'pt'].includes(slHint.slice(0, 2))) return slHint.slice(0, 2);
    const lineLang = detectLatinLang(text);
    if (lineLang) return lineLang;
    if (!state.songLangHint && state.items.length) {
      const sample = state.items.slice(0, 12).map(x => x.text).join(' ');
      state.songLangHint = detectLatinLang(sample);
    }
    return state.songLangHint || 'en';
  }

  function localPronunciation(text, sl) {
    if (!text) return '';
    if (sl === 'ko' || RE.hangul.test(text)) return hangulToRomaji(text);
    if ((sl === 'ja' || RE.kana.test(text)) && JA && !JA.KANJI.test(text)) {
      return JA.kanaToRomaji(text).trim();
    }
    if (/[\u0400-\u04ff]/.test(text)) return cyrillicToLatin(text);
    if (settings.phoneticRm && !NON_LATIN.test(text)) {
      const pl = resolvePhoneticLang(text, sl);
      if (pl === 'pt' && settings.phoneticLang === 'auto') return '';
      return phoneticLine(text, pl);
    }
    return '';
  }

  function applyPhoneticFallback() {
    if (!settings.rm || !settings.phoneticRm || !state.items.length) return;
    let any = false;
    state.items.forEach(i => {
      if (!i.text || NON_LATIN.test(i.text) || i.rmEl.textContent) return;
      const rmText = localPronunciation(i.text, state.songLangHint);
      if (rmText && norm(rmText) !== norm(i.text)) {
        i.rmEl.textContent = rmText;
        any = true;
      }
    });
    if (any) {
      state.hasRm = true;
      rmBtn.classList.remove('is-na');
    }
  }

  function showResult(text, res) {
    if (res.sl && !state.songLangHint) state.songLangHint = res.sl.slice(0, 2);
    const sameLang = res.sl && res.sl.slice(0, 2) === settings.lang.slice(0, 2);
    const trOk = res.tr && !sameLang && norm(res.tr) !== norm(text);
    const rmText = res.rm || localPronunciation(text, res.sl);
    const isLatinPhonetic = settings.phoneticRm && !NON_LATIN.test(text);
    const rmOk = rmText && (NON_LATIN.test(text) || isLatinPhonetic) && norm(rmText) !== norm(text);
    state.items.forEach(i => {
      if (i.text !== text) return;
      if (trOk) i.trEl.textContent = res.tr;
      if (rmOk) i.rmEl.textContent = rmText;
    });
    if (trOk) state.hasTr = true;
    if (rmOk) state.hasRm = true;
  }

  function maybeTranslate() {
    if (!(settings.tr || settings.rm) || !state.items.length) return;
    // inclui se pronúncia está ligada para buscar transliteração caso antes só houvesse tradução
    const needRm = settings.rm && state.items.some(i => i.text && NON_LATIN.test(i.text));
    const job = state.key + '|' + (state.candId || '') + '|' + settings.lang + '|' + (needRm ? 'rm' : 'tr');
    if (state.trJob === job) return;
    state.trJob = job;
    state.trRetry = false;
    translateAll(job, state.token, needRm);
  }

  async function translateAll(job, token, wantRm) {
    const alive = () => token === state.token && job === state.trJob;
    const storeKey = trStoreKey();
    const persisted = (await loadTrStore()) || {};
    if (!alive()) return;

    const unique = [];
    const seen = new Set();
    state.items.forEach((it, i) => {
      if (it.text && !seen.has(it.text)) {
        seen.add(it.text);
        unique.push({ text: it.text, i, sl: slFor(it.lang) });
      }
    });
    if (!unique.length) return;

    const total = unique.length;
    let done = 0, fail = 0, ok = 0, reloaded = false;
    state.hasTr = state.hasRm = false;
    state.trRetry = false;

    const need = [];
    const mergedStore = { ...persisted };

    // 1) Aplica imediatamente o que já está em memória ou no cache persistente
    for (const item of unique) {
      const mk = settings.lang + '|' + item.sl + '|' + item.text;
      const hit = cache.get(mk) || persisted[item.text] || null;
      const hasNeededRm = !wantRm || !NON_LATIN.test(item.text) || !!(hit && hit.rm);
      if (hit && hasNeededRm) {
        cache.set(mk, hit);
        showResult(item.text, hit);
        done++;
        ok++;
      } else {
        need.push(item);
      }
    }

    const progress = () => {
      state.trMsg = done < total ? `Traduzindo… ${done}/${total}` : '';
      renderStatus();
    };
    progress();

    // 2) Ordena o restante priorizando as linhas a partir da que está tocando
    if (need.length) {
      const a = Math.max(state.active, 0);
      need.sort((x, y) => {
        const dx = x.i >= a ? x.i - a : 1e6 + (a - x.i);
        const dy = y.i >= a ? y.i - a : 1e6 + (a - y.i);
        return dx - dy;
      });

      // Agrupa em lotes por idioma de origem (1º lote menor para aparecer rápido na tela)
      const batches = [];
      const bySl = new Map();
      for (const item of need) {
        if (!bySl.has(item.sl)) bySl.set(item.sl, []);
        bySl.get(item.sl).push(item);
      }
      for (const [sl, list] of bySl) {
        let idx = 0;
        let first = true;
        while (idx < list.length) {
          const maxLines = first ? 8 : 16;
          const maxChars = first ? 550 : 1200;
          const chunk = [];
          let chars = 0;
          while (idx < list.length && chunk.length < maxLines) {
            const t = list[idx].text;
            if (chunk.length && chars + t.length > maxChars) break;
            chunk.push(list[idx]);
            chars += t.length + 5;
            idx++;
          }
          batches.push({ sl, items: chunk });
          first = false;
        }
      }

      let bIdx = 0;
      let dirtyStore = false;
      const worker = async () => {
        while (bIdx < batches.length && alive()) {
          if (reloaded || (ok === 0 && fail >= 2)) return;
          const batch = batches[bIdx++];
          const texts = batch.items.map(x => x.text);
          const batchWantRm = wantRm && batch.sl !== 'ko' && texts.some(t => NON_LATIN.test(t));
          let res = null;
          try {
            res = await chrome.runtime.sendMessage({
              type: 'translateBatch',
              texts,
              tl: settings.lang,
              sl: batch.sl,
              wantRm: batchWantRm
            });
          } catch (e) {
            reloaded = true;
            return;
          }
          if (!alive()) return;
          if (res && !res.error && Array.isArray(res.items) && res.items.length === batch.items.length) {
            batch.items.forEach((item, k) => {
              const r = res.items[k];
              if (!r) { fail++; done++; return; }
              const mk = settings.lang + '|' + item.sl + '|' + item.text;
              const prev = cache.get(mk) || mergedStore[item.text] || {};
              const merged = {
                tr: r.tr || prev.tr || '',
                rm: r.rm || prev.rm || '',
                sl: r.sl || prev.sl || ''
              };
              cache.set(mk, merged);
              mergedStore[item.text] = merged;
              dirtyStore = true;
              ok++;
              done++;
              showResult(item.text, merged);
            });
          } else {
            fail += batch.items.length;
            done += batch.items.length;
          }
          progress();
        }
      };
      // Concorrência suave (2 workers em lote) evita 429 e termina em ~1-2 segundos
      await Promise.all([worker(), worker()]);
      if (!alive()) return;
      if (dirtyStore) saveTrStore(storeKey, mergedStore);
    }

    if (reloaded) {
      state.trMsg = 'A extensão foi atualizada: recarregue esta aba do YouTube Music.';
      state.trJob = '';
    } else if (ok === 0 && fail > 0) {
      state.trMsg = 'Não foi possível traduzir agora. Toque aqui para tentar de novo.';
      state.trRetry = true;
      state.trJob = ''; // permite tentar de novo
    } else if (!state.hasTr && !state.hasRm) {
      state.trMsg = 'A letra já está no seu idioma.';
    } else {
      state.trMsg = '';
    }
    rmBtn.classList.toggle('is-na', ok > 0 && !state.hasRm);
    trBtn.classList.toggle('is-na', ok > 0 && !state.hasTr);
    renderStatus();
  }

  // ---------- Japonês: furigana e romaji ----------
  // Analisa cada linha japonesa completa em contexto (ichi.moe / Ichiran), evitando cortar
  // verbos e kanjis no meio (ex.: "帰らないで | と | 泣いた" em vez de "と泣 | いた").
  const yomi = new Map(); // fallback por palavra -> romaji
  const jaLines = new Map(); // linha completa -> [{ t, r }, ...]
  const PARTICLE = { 'は': 'wa', 'へ': 'e', 'を': 'o' };
  let yomiLoaded = false, yomiJob = 0, yomiTimer = 0;

  async function loadYomiStore() {
    if (yomiLoaded) return;
    yomiLoaded = true;
    try {
      const r = await chrome.storage.local.get(['lsyt-yomi', 'lsyt-ja-lines']);
      Object.entries(r['lsyt-yomi'] || {}).forEach(([k, v]) => { if (!yomi.has(k)) yomi.set(k, v); });
      Object.entries(r['lsyt-ja-lines'] || {}).forEach(([k, v]) => { if (!jaLines.has(k) && Array.isArray(v)) jaLines.set(k, v); });
    } catch (e) { /* sem cache */ }
  }

  function saveYomi() {
    clearTimeout(yomiTimer);
    yomiTimer = setTimeout(() => {
      try {
        chrome.storage.local.set({
          'lsyt-yomi': Object.fromEntries([...yomi].slice(-4000)),
          'lsyt-ja-lines': Object.fromEntries([...jaLines].slice(-1200))
        });
      } catch (e) { /* extensão recarregada */ }
    }, 1500);
  }

  function nextRuby() { return settings.ruby === 'off' ? 'furi' : settings.ruby === 'furi' ? 'romaji' : 'off'; }

  function rubyUi() {
    const m = settings.ruby;
    panel.classList.toggle('ruby-on', m !== 'off');
    Object.entries(rubyChips).forEach(([id, b]) => b.setAttribute('aria-pressed', String(id === m)));
    rubyBtn.setAttribute('aria-pressed', String(m !== 'off'));
    rubyBtn.textContent = m === 'romaji' ? 'Romaji' : 'Furigana';
  }

  function setRuby(m) {
    settings.ruby = m;
    saveSettings();
    applySettings();
    applyRuby();
  }

  // Desenha (ou remove) o ruby de uma palavra, conforme o modo e as leituras que já temos
  function paintWord(w) {
    const mode = settings.ruby;
    let parts = null;
    if (w.ja && mode !== 'off') {
      const kanji = JA.KANJI.test(w.text);
      const rawRm = w.rm || (kanji ? yomi.get(w.text) : '');
      const safeRm = rawRm && !JA.KANJI.test(rawRm) ? rawRm : '';
      if (mode === 'furi') {
        if (kanji && safeRm) parts = JA.furiParts(w.text, safeRm);
      } else if (kanji || RE.kana.test(w.text)) {
        const rm = safeRm || (!kanji ? (PARTICLE[w.text] || JA.kanaToRomaji(w.text).replace(/[、。！？，．…・「」『』（）\s]/g, '')) : '');
        if (rm) parts = [{ t: w.text, r: rm }];
      }
    }
    const sig = parts ? parts.map(p => p.t + '|' + p.r).join('/') : '';
    if (sig === w.sig) return;
    w.sig = sig;
    if (!parts) { w.el.textContent = w.text; return; }
    w.el.replaceChildren(...parts.map(p => {
      if (!p.r) return document.createTextNode(p.t);
      const rb = document.createElement('ruby');
      rb.append(p.t, el('rt', null, p.r));
      return rb;
    }));
  }

  // Reconstrói os spans de palavras de uma linha japonesa usando os limites reais do Ichiran
  function applyJaLineAnalysis(line, tokens) {
    if (!line || !line.el || line.instr || !Array.isArray(tokens) || !tokens.length || line.jaAnalyzed) return;
    const orig = line.el.querySelector('.lsyt-orig');
    if (!orig) return;
    // Junta pontuação isolada na palavra anterior para não criar spans soltos
    const merged = [];
    for (const tok of tokens) {
      if (!tok || !tok.t) continue;
      if (/^\s+$/.test(tok.t)) {
        if (merged.length) merged[merged.length - 1].sp = true;
        continue;
      }
      if (!tok.r && /^[\p{P}\p{S}]+$/u.test(tok.t) && merged.length) {
        merged[merged.length - 1].t += tok.t;
        continue;
      }
      const sp = /\s$/.test(tok.t);
      const cleanT = tok.t.trim();
      if (!cleanT) { if (merged.length) merged[merged.length - 1].sp = true; continue; }
      merged.push({ t: cleanT, r: tok.r || '', sp });
    }
    if (!merged.length) return;

    const wts = merged.map(tok => {
      const hira = tok.r ? JA.romajiToHira(tok.r) : null;
      return (hira ? JA.moraWeight(hira) : sylWeight(tok.t, true)) + (PAUSE.test(tok.t) ? 0.8 : 0);
    });
    const total = wts.reduce((a, b) => a + b, 0) || 1;
    let cum = 0;
    const frag = document.createDocumentFragment();
    line.words = merged.map((tok, k) => {
      const start = cum / total;
      cum += wts[k];
      const spEl = el('span', 'lsyt-word', tok.t);
      spEl.style.setProperty('--i', k);
      frag.append(spEl);
      if (tok.sp) frag.append(' ');
      return { text: tok.t, sp: tok.sp, start, end: cum / total, fill: -1, el: spEl, ja: true, rm: tok.r, sig: '' };
    });
    orig.replaceChildren(frag);
    line.el.style.setProperty('--n', line.words.length);
    line.jaAnalyzed = true;
    line.words.forEach(w => paintWord(w));
    if (kineticEngine) kineticEngine.setLines(state.lines);
  }

  // Com a leitura em mãos o tempo de cada palavra fica mais certo (kanji = várias moras)
  function reweigh(line) {
    if (line.instr || !line.words.length || line === state.lines[state.active]) return;
    const wts = line.words.map(w => {
      const rm = w.rm || (w.ja && JA.KANJI.test(w.text) ? yomi.get(w.text) : '');
      const hira = rm ? JA.romajiToHira(rm) : null;
      return (hira ? JA.moraWeight(hira) : sylWeight(w.text, w.ja)) + (PAUSE.test(w.text) ? 0.8 : 0);
    });
    const total = wts.reduce((a, b) => a + b, 0) || 1;
    let cum = 0;
    line.words.forEach((w, k) => { w.start = cum / total; cum += wts[k]; w.end = cum / total; });
  }

  function repaintAll() {
    state.lines.forEach(l => {
      if (l.lang === 'ja' && !l.jaAnalyzed && jaLines.has(l.text)) {
        applyJaLineAnalysis(l, jaLines.get(l.text));
      } else {
        l.words.forEach(w => { if (w.ja) paintWord(w); });
        if (l.lang === 'ja') reweigh(l);
      }
    });
  }

  function repaintToken(t) {
    state.lines.forEach(l => {
      let hit = false;
      l.words.forEach(w => { if (w.ja && w.text === t) { paintWord(w); hit = true; } });
      if (hit) reweigh(l);
    });
  }

  function applyRuby() {
    const job = ++yomiJob;
    repaintAll();
    if (settings.ruby !== 'off' && state.songJa) loadReadings(job);
    if (state.synced) requestAnimationFrame(() => place(true));
  }

  async function loadReadings(job) {
    await loadYomiStore();
    const token = state.token;
    if (token !== state.token || job !== yomiJob) return;
    repaintAll();
    const alive = () => token === state.token && job === yomiJob && settings.ruby !== 'off';

    // 1) Analisa linhas japonesas completas em contexto (ichi.moe / Ichiran)
    const needLines = [];
    const seenLines = new Set();
    state.lines.forEach((l, i) => {
      if (l.lang === 'ja' && !l.instr && l.text && !jaLines.has(l.text) && !seenLines.has(l.text)) {
        seenLines.add(l.text);
        needLines.push({ text: l.text, i });
      }
    });
    if (needLines.length) {
      const a = Math.max(state.active, 0);
      needLines.sort((x, y) => {
        const dx = x.i >= a ? x.i - a : 1e6 + (a - x.i);
        const dy = y.i >= a ? y.i - a : 1e6 + (a - y.i);
        return dx - dy;
      });
      const lineBatches = [];
      for (let i = 0; i < needLines.length; i += 8) {
        lineBatches.push(needLines.slice(i, i + 8).map(x => x.text));
      }
      let okL = 0, failL = 0, bIdx = 0;
      const lineWorker = async () => {
        while (bIdx < lineBatches.length && alive()) {
          if (okL === 0 && failL >= 2) return;
          const lines = lineBatches[bIdx++];
          let res = null;
          try { res = await chrome.runtime.sendMessage({ type: 'jaAnalyzeBatch', lines }); } catch (e) { return; }
          if (!alive()) return;
          if (res && !res.error && Array.isArray(res.items) && res.items.length === lines.length) {
            lines.forEach((txt, k) => {
              const toks = res.items[k];
              if (!Array.isArray(toks) || !toks.length) return;
              okL++;
              jaLines.set(txt, toks);
              state.lines.forEach(l => { if (l.text === txt) applyJaLineAnalysis(l, toks); });
            });
          } else {
            failL++;
          }
        }
      };
      await Promise.all([lineWorker(), lineWorker()]);
      if (!alive()) return;
      if (okL) {
        saveYomi();
        if (state.synced) requestAnimationFrame(() => place(true));
        return; // todas as linhas analisadas em contexto!
      }
    } else {
      return; // todas já estavam no cache
    }

    // 2) Fallback por palavra caso a análise de linha completa não esteja disponível
    const need = [];
    const seen = new Set();
    state.lines.forEach((l, i) => l.words.forEach(w => {
      if (w.ja && JA.KANJI.test(w.text) && !w.rm && !yomi.get(w.text) && !seen.has(w.text)) { seen.add(w.text); need.push({ text: w.text, i }); }
    }));
    if (!need.length) return;
    const a = Math.max(state.active, 0);
    need.sort((x, y) => {
      const dx = x.i >= a ? x.i - a : 1e6 + (a - x.i);
      const dy = y.i >= a ? y.i - a : 1e6 + (a - y.i);
      return dx - dy;
    });
    const batches = [];
    for (let i = 0; i < need.length; i += 12) {
      batches.push(need.slice(i, i + 12).map(x => x.text));
    }
    let ok = 0, fail = 0, bIdx = 0;
    const worker = async () => {
      while (bIdx < batches.length && alive()) {
        if (ok === 0 && fail >= 2) return;
        const texts = batches[bIdx++];
        let res = null;
        try { res = await chrome.runtime.sendMessage({ type: 'readingBatch', texts }); } catch (e) { return; }
        if (!alive()) return;
        if (res && !res.error && Array.isArray(res.items) && res.items.length === texts.length) {
          texts.forEach((text, k) => {
            const rm = res.items[k] || '';
            ok++;
            yomi.set(text, rm && !JA.KANJI.test(rm) && rm.toLowerCase() !== text.toLowerCase() ? rm : '');
            repaintToken(text);
          });
        } else {
          fail++;
        }
      }
    };
    await Promise.all([worker(), worker()]);
    if (alive() && ok) saveYomi();
  }

  // ---------- Carregar uma música ----------
  async function ask(trk, duration, force) {
    try {
      const res = await chrome.runtime.sendMessage({ type: 'fetchLyrics', ...trk, duration, force: !!force });
      return res || { error: true };
    } catch (e) {
      return { error: true, reloaded: true }; // extensão recarregada: atualize a aba do YouTube Music
    }
  }

  async function askById(id) {
    try { return await chrome.runtime.sendMessage({ type: 'lyricsById', id }); } catch (e) { return null; }
  }

  async function savedPick() {
    try {
      const k = 'pick|' + state.key;
      const r = await chrome.storage.local.get(k);
      return r[k] != null ? r[k] : null;
    } catch (e) {
      return null;
    }
  }

  // Mostra uma das letras encontradas (a primeira, ou a que o usuário escolheu)
  async function showCand(i, token) {
    const c = state.cands[i];
    state.candId = c ? c.id : null;
    state.lines = [];
    state.items = [];
    state.synced = false;
    state.active = -2;
    state.autoOffset = 0;
    state.trJob = '';
    state.trMsg = '';
    state.trRetry = false;
    state.hasTr = state.hasRm = false;
    rmBtn.classList.remove('is-na');
    trBtn.classList.remove('is-na');
    track.classList.remove('is-ready');
    track.replaceChildren();
    track.style.transform = 'translateY(0)';
    if (kineticEngine) kineticEngine.setLines([]);
    panel.classList.remove('is-plain');
    state.songJa = false;
    rubyBtn.hidden = true;

    const saved = await readOffset();
    if (token !== state.token) return;
    state.autoOffset = 0;

    if (c && c.synced) {
      state.lines = buildLines(parseLrc(c.synced));
      state.synced = state.lines.length > 0;
    }
    if (state.synced) {
      state.autoOffset = estimateAutoOffset(c, state.lines, state.duration);
      const diff = c.duration && state.duration ? Math.abs(c.duration - state.duration) : 0;
      if (saved !== null) {
        setOffset(saved, false);
        state.syncMsg = diff >= 3 && saved === 0
          ? `Versão com ${Math.round(diff)} s de diferença: clique no tempo para ajustar ou troque em 🔍.`
          : '';
      } else if (settings.autoSync && state.autoOffset !== 0) {
        setOffset(state.autoOffset, false);
        state.syncMsg = `Sincronia automática (${fmtOffset(state.autoOffset)}) · clique no tempo para ajuste fino.`;
      } else {
        setOffset(0, false);
        state.syncMsg = diff >= 3
          ? `Versão com ${Math.round(diff)} s de diferença: clique no tempo para ajustar ou troque em 🔍.`
          : '';
      }
      renderSynced();
      state.songJa = state.lines.some(l => l.lang === 'ja');
      if (settings.anim === 'adaptive') {
        state.adaptiveAnim = pickAdaptiveAnim();
        applyAnimAttrs();
      }
      if (settings.rm && settings.phoneticRm) applyPhoneticFallback();
      rubyBtn.hidden = !state.songJa;
      if (state.songJa) {
        loadYomiStore().then(() => { if (token === state.token) repaintAll(); }); // usa leituras já guardadas
        applyRuby();
      }
    } else if (c && (c.plain || c.synced)) {
      setOffset(saved || 0, false);
      state.syncMsg = state.cands.some(x => x.synced)
        ? 'Letra sem sincronização. Há versões sincronizadas em 🔍.'
        : 'Letra sem sincronização.';
      renderPlain(c.plain || stripLrc(c.synced));
      if (settings.rm && settings.phoneticRm) applyPhoneticFallback();
    } else {
      setOffset(0, false);
      state.syncMsg = 'Letra não encontrada para esta música.';
    }
    renderStatus();
  }

  async function load(tr, duration, force) {
    const token = ++state.token;
    state.key = tr.title + '|' + tr.artist;
    state.track = tr;
    state.duration = duration;
    state.cands = [];
    state.candId = null;
    state.retry = false;
    state.trRetry = false;
    state.lines = [];
    state.items = [];
    state.synced = false;
    state.active = -2;
    state.autoOffset = 0;
    state.trJob = '';
    state.palette = null;
    state.randomTheme = settings.theme === 'random' ? pickRandomTheme() : '';
    state.randomAnim = settings.anim === 'shuffle' ? pickRandomAnim() : '';
    state.adaptiveAnim = settings.anim === 'adaptive' ? pickAdaptiveAnim() : '';
    state.songLangHint = '';
    lastSecCur = -1;
    lastSecDur = -1;
    if (timeCurEl) timeCurEl.textContent = '0:00';
    if (timeDurEl) timeDurEl.textContent = fmtTime(duration || 0);
    applyAnimAttrs();
    state.songJa = false;
    rubyBtn.hidden = true;
    state.syncMsg = 'Buscando letra…';
    state.trMsg = '';
    rmBtn.classList.remove('is-na');
    trBtn.classList.remove('is-na');
    track.classList.remove('is-ready');
    track.replaceChildren();
    track.style.transform = 'translateY(0)';
    if (kineticEngine) kineticEngine.setLines([]);
    panel.classList.remove('is-plain');

    titleEl.textContent = tr.title;
    artistEl.textContent = tr.artist;
    swapHeader();
    setArt(tr.art);
    applyTheme();
    renderStatus();
    renderResults();
    setOffset(0, false);

    loadPalette(tr.art).then(p => {
      if (token !== state.token) return;
      state.palette = p;
      applyTheme();
    });

    let res = await ask(tr, duration, force);
    // sem conexão com o servidor de letras: tenta mais algumas vezes
    for (let n = 0; n < 3 && res.error && !res.reloaded; n++) {
      state.syncMsg = 'Sem conexão com o servidor de letras. Tentando de novo…';
      renderStatus();
      await sleep([2000, 5000, 10000][n]);
      if (token !== state.token) return; // outra música já começou
      res = await ask(tr, duration, true);
    }
    if (token !== state.token) return;
    if (res.error) {
      state.retry = !res.reloaded;
      state.syncMsg = res.reloaded
        ? 'A extensão foi atualizada: recarregue esta aba do YouTube Music.'
        : 'Não foi possível buscar a letra. Toque aqui para tentar de novo.';
      renderStatus();
      return;
    }

    state.cands = res.cands || [];
    let idx = 0;
    const pick = await savedPick(); // versão que o usuário escolheu antes para esta música
    if (token !== state.token) return;
    if (pick != null) {
      idx = state.cands.findIndex(c => c.id === pick);
      if (idx < 0) {
        const extra = await askById(pick);
        if (token !== state.token) return;
        if (extra) state.cands.unshift(extra);
        idx = 0;
      }
    }

    if (!state.cands.length) {
      state.syncMsg = res.instrumental
        ? 'Música instrumental.'
        : 'Letra não encontrada. Toque em 🔍 para buscar manualmente.';
      renderStatus();
      return;
    }
    await showCand(idx, token);
    if (token !== state.token) return;
    renderResults();
    maybeTranslate();
  }

  // ---------- Detecção de troca de música ----------
  let lastSeen = '';
  let loadedKey = '';
  function watchTrack() {
    const tr = getTrack();
    if (!tr) return;
    const key = tr.title + '|' + tr.artist;
    // exige a mesma música em duas leituras seguidas (evita duração antiga do player)
    if (key !== lastSeen) { lastSeen = key; return; }
    if (key === loadedKey) return;
    const duration = getDuration();
    if (!duration) return;
    loadedKey = key;
    load(tr, duration);
  }

  // ---------- Início ----------
  buildPanel();
  applySettings();
  loadSettings();
  requestAnimationFrame(frame);
  setInterval(watchTrack, 700);

  // Atualiza a capa e as cores assim que o Android enviar a imagem (mesmo se chegar após load())
  if (window.__lsyt) {
    window.__lsyt.onArtUpdate = url => {
      if (!url) return;
      const token = state.token;
      setArt(url);
      loadPalette(url).then(p => {
        if (token !== state.token || !p) return;
        state.palette = p;
        applyTheme();
      });
    };
  }

  chrome.runtime.onMessage.addListener(msg => {
    if (msg && msg.type === 'toggle') setHidden(!panel.hidden);
  });

  document.addEventListener('keydown', e => {
    if (e.altKey && !e.ctrlKey && !e.metaKey && e.code === 'KeyL') setHidden(!panel.hidden);
  });
})();

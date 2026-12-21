// ======================================================================
//  LyricFlow — Motor Cinético Compartilhado v2 (KineticEngine + KineticStage)
//  32 presets repaginados com movimento orgânico 60/120fps, espaçamento
//  responsivo para Modo Cinema, proteção anti-congelamento e tradução/romaji
//  fluidos no estilo clássico.
// ======================================================================
(() => {
  'use strict';

  const clamp01 = x => (x < 0 ? 0 : x > 1 ? 1 : x);
  const lerp = (a, b, t) => a + (b - a) * t;
  const easeOutExpo = t => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t));
  const easeOutBack = t => {
    const c1 = 1.70158, c3 = c1 + 1;
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
  };
  const springEase = t => {
    if (t <= 0) return 0;
    if (t >= 1) return 1;
    return 1 - Math.exp(-6.8 * t) * Math.cos(11.2 * t);
  };

  // ---------- Categorias ----------
  const KINETIC_CATEGORIES = [
    ['all', 'Todas'],
    ['depth', 'Profundidade'],
    ['motion', 'Movimento'],
    ['mask', 'Máscaras'],
    ['optics', '3D & Óptica'],
    ['amoled', 'AMOLED'],
    ['atmo', 'Atmosfera']
  ];

  // ---------- Registro declarativo dos 32 Presets Cinéticos (repaginados) ----------
  const KINETIC_PRESETS = [
    // [Profundidade & Foco]
    { id: 'k-needle-depth', name: 'Needle Depth', cat: 'depth', badge: 'DEPTH', desc: 'Ativa gigante e sólida na base; próximas empilhadas acima com blur',
      layout: 'needle', range: [-1, 3], durMs: 300, curve: 'expo', blurBase: 2.6, yStep: 86 },
    { id: 'k-aperture-focus', name: 'Aperture Focus', cat: 'depth', badge: 'DOF', desc: 'Ativa fixa no centro; vizinhas recuam no eixo Z com depth of field',
      layout: 'aperture', range: [-3, 3], durMs: 280, curve: 'expo', blurBase: 3.4, yStep: 82 },
    { id: 'k-tilt-shift', name: 'Tilt-Shift Stage', cat: 'depth', badge: 'TILT', desc: 'Mesa inclinada em 3D com foco seletivo e flutuação suave',
      layout: 'tiltshift', range: [-3, 3], durMs: 300, curve: 'expo', blurBase: 2.8, tiltX: 30, yStep: 86 },
    { id: 'k-tunnel-zoom', name: 'Tunnel Zoom', cat: 'depth', badge: 'ZOOM', desc: 'Palavras nascem pequenas no fundo e aceleram até a câmera',
      layout: 'tunnel', range: [-1, 3], durMs: 290, curve: 'expo', blurBase: 2.4 },
    { id: 'k-echo-stack', name: 'Echo Stack', cat: 'depth', badge: 'ECHO', desc: 'Ativa projeta 3 ecos luminosos atrás com delay dinâmico',
      layout: 'echo', range: [-1, 1], durMs: 260, curve: 'expo', blurBase: 1.4, echoes: 3, yStep: 94 },
    { id: 'k-glass-slab', name: 'Glass Slab', cat: 'depth', badge: 'GLASS', desc: 'Cápsulas de vidro fosco em deslize vertical com spring',
      layout: 'glass', range: [-2, 2], durMs: 300, curve: 'spring', blurBase: 1.3, yStep: 102 },

    // [Eixo & Movimento]
    { id: 'k-horizontal-ticker', name: 'Horizontal Ticker', cat: 'motion', badge: 'TICKER', desc: 'Faixa horizontal cinematográfica atravessando a tela',
      layout: 'ticker', range: [-3, 3], durMs: 270, curve: 'expo', blurBase: 1.1 },
    { id: 'k-ping-pong', name: 'Ping-Pong Alternating', cat: 'motion', badge: 'PING', desc: 'Pares entram da esquerda e ímpares da direita com spring elástico',
      layout: 'pingpong', range: [-2, 2], durMs: 320, curve: 'spring', blurBase: 1.5, yStep: 84 },
    { id: 'k-diagonal-slash', name: 'Diagonal Slash', cat: 'motion', badge: '-12°', desc: 'Fluxo diagonal energético a −12° cruzando o palco',
      layout: 'diagonal', range: [-3, 3], durMs: 270, curve: 'expo', blurBase: 1.5, angle: -12, yStep: 86 },
    { id: 'k-vertical-cascade', name: 'Cascata Vertical', cat: 'motion', badge: 'DROP', desc: 'Palavras caem com gravidade suave e empilham até o próximo verso',
      layout: 'cascade', range: [-4, 1], durMs: 290, curve: 'spring', blurBase: 0.8, yStep: 70 },
    { id: 'k-elastic-squeeze', name: 'Elastic Squeeze', cat: 'motion', badge: 'SQUASH', desc: 'Entrada squash & stretch elástica no pulso da música',
      layout: 'elastic', range: [-2, 2], durMs: 330, curve: 'spring', blurBase: 1.3, yStep: 86 },
    { id: 'k-split-curtain', name: 'Split Curtain', cat: 'motion', badge: 'SPLIT', desc: 'Duas metades horizontais deslizam de lados opostos e se fundem',
      layout: 'split', range: [-1, 1], durMs: 280, curve: 'expo', blurBase: 1.1, yStep: 94 },

    // [Máscaras & Preenchimento]
    { id: 'k-liquid-fill', name: 'Liquid Fill', cat: 'mask', badge: 'FILL', desc: 'Contorno vazado preenchido fluidamente da esquerda à direita',
      layout: 'liquid', range: [-2, 2], durMs: 260, curve: 'expo', blurBase: 0.9, yStep: 88 },
    { id: 'k-mask-reveal', name: 'Mask Reveal Slide', cat: 'mask', badge: 'CLIP', desc: 'Revelação seca saindo de baixo de linha invisível sem fade',
      layout: 'maskreveal', range: [-2, 2], durMs: 240, curve: 'expo', blurBase: 0, yStep: 86 },
    { id: 'k-spotlight-beam', name: 'Spotlight Beam', cat: 'mask', badge: 'SPOT', desc: 'Feixe circular de holofote iluminando só a palavra ativa',
      layout: 'spotlight', range: [-3, 3], durMs: 280, curve: 'expo', blurBase: 1.2, yStep: 82, spotlight: true },
    { id: 'k-invert-bar', name: 'Invert Bar', cat: 'mask', badge: 'INV', desc: 'Barra sólida de destaque desliza atrás invertendo o texto',
      layout: 'invertbar', range: [-2, 2], durMs: 260, curve: 'expo', blurBase: 0.8, yStep: 90 },
    { id: 'k-highlighter-swipe', name: 'Highlighter Swipe', cat: 'mask', badge: 'MARK', desc: 'Marca-texto colorido animado riscando atrás da palavra',
      layout: 'highlighter', range: [-2, 2], durMs: 260, curve: 'expo', blurBase: 0.9, yStep: 88 },
    { id: 'k-erase-trail', name: 'Erase Trail', cat: 'mask', badge: 'ERASE', desc: 'Palavras acumuladas apagadas por máscara ao sair de foco',
      layout: 'erasetrail', range: [-4, 1], durMs: 270, curve: 'expo', blurBase: 1.1, yStep: 74 },

    // [3D, Geometria & Óptica]
    { id: 'k-cylindrical-drum', name: 'Cylindrical Drum', cat: 'optics', badge: 'DRUM', desc: 'Roleta 3D vertical em cilindro girando com profundidade real',
      layout: 'drum', range: [-3, 3], durMs: 290, curve: 'expo', blurBase: 1.5, radius: 210 },
    { id: 'k-card-flip', name: 'Card Flip', cat: 'optics', badge: 'FLIP', desc: 'Giro rápido no eixo X (90° → 0°) estilo placar mecânico',
      layout: 'cardflip', range: [-1, 1], durMs: 260, curve: 'back', blurBase: 0.8, yStep: 92 },
    { id: 'k-orbit-ring', name: 'Orbit Ring', cat: 'optics', badge: 'NODE', desc: 'Constelação ampla conectada com nós pulsantes e mira na ativa',
      layout: 'orbit', range: [-3, 3], durMs: 320, curve: 'expo', blurBase: 0.8, constellation: true },
    { id: 'k-kinetic-skew', name: 'Kinetic Skew', cat: 'optics', badge: 'SKEW', desc: 'Inclinação aerodinâmica proporcional à velocidade da troca',
      layout: 'skew', range: [-2, 2], durMs: 270, curve: 'expo', blurBase: 1.1, yStep: 86 },
    { id: 'k-chromatic-glitch', name: 'Chromatic Glitch', cat: 'optics', badge: 'RGB', desc: 'Separação RGB (+5px vermelho / −5px ciano) com realinhamento rápido',
      layout: 'chromatic', range: [-2, 2], durMs: 240, curve: 'expo', blurBase: 0.8, yStep: 84 },
    { id: 'k-wave-baseline', name: 'Wave Baseline', cat: 'optics', badge: 'WAVE', desc: 'Letras da palavra ativa ondulando em senoide viva e fluida',
      layout: 'wave', range: [-2, 2], durMs: 270, curve: 'expo', blurBase: 0.9, yStep: 90 },

    // [Minimalismo AMOLED]
    { id: 'k-brutalist-impact', name: 'Brutalist Impact', cat: 'amoled', badge: 'PURE', desc: 'Fonte gigante ocupando a largura, impacto seco em #000000',
      layout: 'brutalist', range: [0, 0], durMs: 130, curve: 'hard', blurBase: 0, forceAmoled: true },
    { id: 'k-swiss-grid', name: 'Swiss Grid', cat: 'amoled', badge: 'GRID', desc: 'Alinhamento editorial à esquerda com timestamp monoespaçado',
      layout: 'swiss', range: [-2, 2], durMs: 250, curve: 'expo', blurBase: 0.7, yStep: 84, showTimestamp: true },
    { id: 'k-single-word-flash', name: 'Single Word Flash', cat: 'amoled', badge: '1-WORD', desc: '1 palavra por vez com scale pop energético e respiração',
      layout: 'single', range: [0, 0], durMs: 240, curve: 'spring', blurBase: 0 },
    { id: 'k-mono-typewriter', name: 'Mono Typewriter', cat: 'amoled', badge: 'MONO', desc: 'Monoespaçada revelando caracteres com cursor piscando',
      layout: 'typewriter', range: [-1, 1], durMs: 230, curve: 'expo', blurBase: 0, yStep: 82 },
    { id: 'k-outline-whisper', name: 'Outline Whisper', cat: 'amoled', badge: 'LINE', desc: 'Ativa sólida e brilhante; vizinhas em contorno fino elegante',
      layout: 'outline', range: [-3, 3], durMs: 270, curve: 'expo', blurBase: 0.5, yStep: 86 },

    // [Atmosfera & Experimental]
    { id: 'k-glow-neon-pulse', name: 'Glow Neon Pulse', cat: 'atmo', badge: 'GLOW', desc: 'Borda e brilho neon da paleta da capa pulsando no ritmo',
      layout: 'neonpulse', range: [-2, 2], durMs: 270, curve: 'expo', blurBase: 1.4, yStep: 88 },
    { id: 'k-rain-drop-drift', name: 'Rain Drop Drift', cat: 'atmo', badge: 'RAIN', desc: 'Ao sair de foco, desce devagar, gira e dissolve com blur',
      layout: 'raindrop', range: [-3, 2], durMs: 340, curve: 'expo', blurBase: 2.6, yStep: 84 },
    { id: 'k-vhs-scanline', name: 'VHS Scanline', cat: 'atmo', badge: 'VHS', desc: 'Distorção analógica sutil em linhas com brilho quente retrô',
      layout: 'vhs', range: [-2, 2], durMs: 260, curve: 'expo', blurBase: 1.1, yStep: 84, scanlines: true },

    // [Novos estilos inspirados em Orbit Ring / Verci — nós, constelações e curvas]
    { id: 'k-constellation-web', name: 'Constellation Web', cat: 'optics', badge: 'WEB', desc: 'Rede estelar conectando palavras vizinhas com vértices luminosos',
      layout: 'web', range: [-3, 3], durMs: 310, curve: 'expo', blurBase: 0.7, constellation: true },
    { id: 'k-dna-helix', name: 'DNA Helix', cat: 'optics', badge: 'HELIX', desc: 'Dupla hélice 3D senoidal com pontes luminosas entre palavras',
      layout: 'helix', range: [-3, 3], durMs: 300, curve: 'expo', blurBase: 0.9, constellation: true },
    { id: 'k-solar-orbit', name: 'Solar Orbit', cat: 'optics', badge: 'SOLAR', desc: 'Ativa brilhando no centro com vizinhas em órbita elíptica 3D',
      layout: 'solar', range: [-3, 3], durMs: 320, curve: 'expo', blurBase: 0.9, constellation: true },
    { id: 'k-silk-thread', name: 'Silk Thread', cat: 'optics', badge: 'SILK', desc: 'Fio contínuo de seda ondulando horizontalmente entre palavras',
      layout: 'silk', range: [-3, 3], durMs: 290, curve: 'expo', blurBase: 0.8, constellation: true },
    { id: 'k-radar-sweep', name: 'Radar Sweep', cat: 'optics', badge: 'RADAR', desc: 'Arco polar com mira geométrica acompanhando a palavra ativa',
      layout: 'radar', range: [-3, 3], durMs: 280, curve: 'expo', blurBase: 0.8, constellation: true },
    { id: 'k-pendulum-arc', name: 'Pendulum Arc', cat: 'motion', badge: 'ARC', desc: 'Leque largo em pêndulo físico conectado por linha curva',
      layout: 'pendulum', range: [-3, 3], durMs: 320, curve: 'spring', blurBase: 0.8, constellation: true },
    { id: 'k-neural-pulse', name: 'Neural Pulse', cat: 'atmo', badge: 'NEURAL', desc: 'Sinapses luminosas disparando pulsos até a palavra ativa',
      layout: 'neural', range: [-3, 3], durMs: 300, curve: 'expo', blurBase: 1.0, constellation: true },
    { id: 'k-magnetic-field', name: 'Magnetic Field', cat: 'atmo', badge: 'MAG', desc: 'Fluxo magnético curvando as palavras em torno da ativa',
      layout: 'magnetic', range: [-3, 3], durMs: 310, curve: 'expo', blurBase: 1.0, constellation: true }
  ];

  const PRESET_MAP = new Map(KINETIC_PRESETS.map(p => [p.id, p]));
  const isKineticId = id => PRESET_MAP.has(id);

  // ---------- Suporte a eLRC (<mm:ss.xx>) e TTML (<span begin="..." end="...">) ----------
  function parseTimecode(raw) {
    if (!raw) return NaN;
    const s = String(raw).trim();
    if (/^\d+(?:\.\d+)?s$/i.test(s)) return parseFloat(s);
    const parts = s.split(':').map(x => parseFloat(x.replace(',', '.')));
    if (parts.some(n => !isFinite(n))) return NaN;
    if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
    if (parts.length === 2) return parts[0] * 60 + parts[1];
    return parts[0];
  }

  function parseWordTimings(rawLine, lineStart, lineDur) {
    if (!rawLine) return null;
    const elrcRe = /<(\d+:\d+(?:[.,]\d+)?)>\s*([^<]+)/g;
    const elrc = [];
    let m;
    while ((m = elrcRe.exec(rawLine)) !== null) {
      const t = parseTimecode(m[1]);
      const txt = m[2].trim();
      if (isFinite(t) && txt) {
        txt.split(/\s+/).filter(Boolean).forEach(tok => elrc.push({ t, text: tok }));
      }
    }
    if (elrc.length >= 2) {
      return elrc.map((cur, i) => {
        const nextT = elrc[i + 1] ? elrc[i + 1].t : lineStart + lineDur;
        const startT = Math.max(0, cur.t);
        return { text: cur.text, startT, endT: Math.max(startT + 0.08, nextT) };
      });
    }
    const ttmlRe = /<span[^>]*begin=["']([^"']+)["'][^>]*end=["']([^"']+)["'][^>]*>([^<]+)<\/span>/gi;
    const ttml = [];
    while ((m = ttmlRe.exec(rawLine)) !== null) {
      const st = parseTimecode(m[1]);
      const en = parseTimecode(m[2]);
      const txt = m[3].trim();
      if (isFinite(st) && isFinite(en) && txt) {
        ttml.push({ text: txt, startT: st, endT: Math.max(st + 0.08, en) });
      }
    }
    return ttml.length >= 2 ? ttml : null;
  }

  // ---------- KineticEngine ----------
  class KineticEngine {
    constructor() {
      this.words = [];
      this.lines = [];
      this.sourceRef = null;
      this.lastWordIdx = -1;
      this.wordEnterMs = 0;
      this.beatPulse = 0;
      this.lastFrameMs = 0;
      this.velocity = 0;
    }

    setLines(lines) {
      this.sourceRef = lines || null;
      this.lines = lines || [];
      this.words = [];
      this.lastWordIdx = -1;
      this.beatPulse = 0;
      this.velocity = 0;

      for (let li = 0; li < this.lines.length; li++) {
        const line = this.lines[li];
        if (!line || line.instr || !line.words || !line.words.length) continue;

        const exact = line.rawText ? parseWordTimings(line.rawText, line.t, line.dur) : null;
        if (exact && exact.length) {
          for (let wi = 0; wi < exact.length; wi++) {
            const ew = exact[wi];
            const srcW = line.words[wi] || null;
            this.words.push({
              idx: this.words.length,
              lineIdx: li,
              wordInLine: wi,
              lineWordCount: exact.length,
              text: ew.text,
              wordRef: srcW,
              startT: ew.startT,
              endT: ew.endT
            });
          }
        } else {
          const n = line.words.length;
          for (let wi = 0; wi < n; wi++) {
            const w = line.words[wi];
            const startT = line.t + w.start * line.dur;
            const endT = line.t + Math.max(w.end, w.start + 0.04) * line.dur;
            this.words.push({
              idx: this.words.length,
              lineIdx: li,
              wordInLine: wi,
              lineWordCount: n,
              text: w.text,
              wordRef: w,
              startT,
              endT
            });
          }
        }
      }
    }

    findWordIndex(t) {
      const ws = this.words;
      if (!ws.length) return -1;
      let lo = 0, hi = ws.length - 1, ans = 0;
      while (lo <= hi) {
        const mid = (lo + hi) >> 1;
        if (ws[mid].startT <= t) { ans = mid; lo = mid + 1; } else { hi = mid - 1; }
      }
      return ans;
    }

    step(t, nowMs, speed) {
      const safeT = isFinite(t) ? t : 0;
      const safeNow = isFinite(nowMs) ? nowMs : performance.now();
      const spd = Math.max(0.4, Math.min(2.2, speed || 1));
      let dt = this.lastFrameMs ? (safeNow - this.lastFrameMs) / 1000 : 0.016;
      if (!isFinite(dt) || dt <= 0 || dt > 0.25) dt = 0.016;
      this.lastFrameMs = safeNow;

      if (!this.words.length) {
        return { empty: true, activeWordIndex: -1, wordProgress: 0, lineProgress: 0, beatPulse: 0, elapsedMs: 999, velocity: 0, window: [], line: null, lineIdx: -1, currentTime: safeT, nowMs: safeNow };
      }

      const idx = this.findWordIndex(safeT);
      const cur = this.words[idx];
      if (idx !== this.lastWordIdx) {
        const jump = this.lastWordIdx < 0 ? 1 : Math.min(3, Math.abs(idx - this.lastWordIdx));
        this.lastWordIdx = idx;
        this.wordEnterMs = safeNow;
        this.beatPulse = 1;
        this.velocity = Math.min(1.6, 0.9 * jump);
      } else {
        const decay = Math.exp(-8.8 * spd * dt);
        this.beatPulse *= decay;
        this.velocity *= Math.exp(-10.5 * spd * dt);
        if (this.beatPulse < 0.002) this.beatPulse = 0;
        if (this.velocity < 0.002) this.velocity = 0;
      }

      const wDur = Math.max(0.08, cur.endT - cur.startT);
      const wordProgress = clamp01((safeT - cur.startT) / wDur);
      const line = this.lines[cur.lineIdx] || null;
      const lineProgress = line ? clamp01((safeT - line.t) / Math.max(0.2, line.dur)) : wordProgress;
      const elapsedMs = Math.max(0, safeNow - this.wordEnterMs);

      const win = [];
      for (let rel = -4; rel <= 4; rel++) {
        const wi = idx + rel;
        if (wi < 0 || wi >= this.words.length) continue;
        const item = this.words[wi];
        win.push({
          rel,
          idx: wi,
          text: item.text,
          rm: item.wordRef && item.wordRef.rm ? item.wordRef.rm : '',
          lineIdx: item.lineIdx,
          wordInLine: item.wordInLine,
          sameLine: item.lineIdx === cur.lineIdx,
          isActive: rel === 0,
          isPast: rel < 0,
          isFuture: rel > 0,
          wordProgress: rel < 0 ? 1 : rel > 0 ? 0 : wordProgress
        });
      }

      return {
        empty: false,
        activeWordIndex: idx,
        wordProgress,
        lineProgress,
        beatPulse: this.beatPulse,
        elapsedMs,
        dt,
        velocity: this.velocity,
        window: win,
        line,
        lineIdx: cur.lineIdx,
        currentTime: Math.max(0, safeT),
        nowMs: safeNow
      };
    }
  }

  // ---------- KineticStage (único renderizador GPU) ----------
  class KineticStage {
    constructor(viewport) {
      this.viewport = viewport;
      this.root = document.createElement('div');
      this.root.className = 'lsyt-kstage';
      this.root.setAttribute('aria-hidden', 'true');

      this.spotEl = document.createElement('div');
      this.spotEl.className = 'lsyt-kspot';
      this.vhsEl = document.createElement('div');
      this.vhsEl.className = 'lsyt-kvhs';
      this.tsEl = document.createElement('div');
      this.tsEl.className = 'lsyt-kts';

      const ns = 'http://www.w3.org/2000/svg';
      this.svg = document.createElementNS(ns, 'svg');
      this.svg.setAttribute('class', 'lsyt-kconst');
      this.svg.setAttribute('viewBox', '0 0 100 100');
      this.svg.setAttribute('preserveAspectRatio', 'none');
      this.constLine = document.createElementNS(ns, 'polyline');
      this.constLine.setAttribute('fill', 'none');
      this.svg.appendChild(this.constLine);

      this.layer = document.createElement('div');
      this.layer.className = 'lsyt-klayer';

      this.slots = [];
      for (let i = 0; i < 9; i++) {
        const s = document.createElement('div');
        s.className = 'lsyt-kw';
        const rt = document.createElement('span');
        rt.className = 'lsyt-krt';
        const inner = document.createElement('span');
        inner.className = 'lsyt-kw-txt';
        s.append(rt, inner);
        this.layer.append(s);
        this.slots.push({ el: s, rt, txt: inner, sig: '', lastAlpha: '', lastFilter: '', lastClip: '', lastShadow: '' });
      }

      this.echoes = [];
      for (let i = 0; i < 3; i++) {
        const e = document.createElement('div');
        e.className = 'lsyt-kecho';
        this.layer.append(e);
        this.echoes.push(e);
      }

      this.metaEl = document.createElement('div');
      this.metaEl.className = 'lsyt-kmeta';
      this.rmEl = document.createElement('div');
      this.rmEl.className = 'lsyt-krm';
      this.trEl = document.createElement('div');
      this.trEl.className = 'lsyt-ktr';
      this.metaEl.append(this.rmEl, this.trEl);

      this.root.append(this.spotEl, this.vhsEl, this.svg, this.tsEl, this.layer, this.metaEl);
      this.viewport.append(this.root);
      this.lastPresetId = '';
      this.lastMetaSig = '';
      this.stageW = viewport.clientWidth || 360;
      this.stageH = viewport.clientHeight || 420;
      this.smoothMetaY = 0;
      // Cache de dimensões via ResizeObserver (zero layout thrashing em 1–120 Hz!)
      if (typeof ResizeObserver !== 'undefined') {
        new ResizeObserver(() => {
          this.stageW = this.root.clientWidth || this.viewport.clientWidth || 360;
          this.stageH = this.root.clientHeight || this.viewport.clientHeight || 420;
        }).observe(this.root);
      }
    }

    formatTs(sec) {
      const m = Math.floor(sec / 60);
      const s = Math.floor(sec % 60);
      const cs = Math.floor((sec % 1) * 100);
      return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}.${String(cs).padStart(2, '0')}`;
    }

    applyCurve(u, curve) {
      const t = clamp01(u);
      if (curve === 'hard') return 1;
      if (curve === 'spring') return springEase(t);
      if (curve === 'back') return easeOutBack(t);
      return easeOutExpo(t);
    }

    setSlotContent(slot, text, layout, wordProgress, beatPulse) {
      if (layout === 'split') {
        const key = 'split|' + text;
        if (slot.sig !== key) {
          slot.sig = key;
          slot.txt.innerHTML = '';
          const top = document.createElement('span');
          top.className = 'lsyt-ksplit-top';
          top.textContent = text;
          const bot = document.createElement('span');
          bot.className = 'lsyt-ksplit-bot';
          bot.textContent = text;
          slot.txt.append(top, bot);
        }
        return;
      }
      if (layout === 'wave') {
        const key = 'wave|' + text;
        if (slot.sig !== key) {
          slot.sig = key;
          slot.txt.innerHTML = '';
          [...text].forEach(ch => {
            const sp = document.createElement('span');
            sp.className = 'lsyt-kch';
            sp.textContent = ch === ' ' ? '\u00a0' : ch;
            slot.txt.append(sp);
          });
        }
        const chars = slot.txt.children;
        for (let i = 0; i < chars.length; i++) {
          const phase = wordProgress * Math.PI * 2.8 - i * 0.65;
          const dy = Math.sin(phase) * (12 + beatPulse * 6);
          chars[i].style.transform = `translate3d(0,${dy.toFixed(1)}px,0)`;
        }
        return;
      }
      if (layout === 'typewriter') {
        const chars = [...text];
        const count = Math.max(1, Math.ceil(chars.length * clamp01(wordProgress * 1.15)));
        const shown = chars.slice(0, count).join('');
        const key = 'tw|' + shown;
        if (slot.sig !== key) {
          slot.sig = key;
          slot.txt.textContent = shown;
        }
        return;
      }
      const key = 'plain|' + text;
      if (slot.sig !== key) {
        slot.sig = key;
        slot.txt.textContent = text;
      }
    }

    render(fs, preset, opts, panel) {
      if (!preset) return;
      const perfLight = document.documentElement.dataset.perf === 'light';
      const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const blurMult = (perfLight || reduceMotion) ? 0 : (opts.blur != null ? opts.blur : 1);
      const fontScale = opts.scale != null ? opts.scale : 1;
      const speed = opts.speed != null ? opts.speed : 1;
      const gapMult = opts.gap != null ? opts.gap : 1.25;
      const isAmoled = opts.bg === 'amoled' || !!preset.forceAmoled;

      panel.classList.toggle('is-kinetic-amoled', isAmoled);
      panel.style.setProperty('--kbeat', fs.beatPulse.toFixed(3));
      this.root.dataset.kmeta = opts.metaPos || 'bottom';
      if (this.lastPresetId !== preset.id) {
        this.lastPresetId = preset.id;
        this.root.dataset.kpreset = preset.id;
        this.root.dataset.klayout = preset.layout;
      }
      this.root.style.setProperty('--kscale', String(fontScale));
      this.root.style.setProperty('--kgap', String(gapMult));
      this.root.style.setProperty('--kbeat', fs.beatPulse.toFixed(3));
      this.root.style.setProperty('--kwp', fs.wordProgress.toFixed(3));

      this.spotEl.hidden = !preset.spotlight;
      this.vhsEl.hidden = !preset.scanlines;
      this.svg.style.display = preset.constellation ? 'block' : 'none';
      this.tsEl.hidden = !preset.showTimestamp;
      if (preset.showTimestamp) {
        this.tsEl.textContent = `${this.formatTs(fs.currentTime)}  //  W${String(Math.max(0, fs.activeWordIndex + 1)).padStart(3, '0')}`;
      }

      // Tradução e pronúncia fluidas (estilo clássico limpo)
      const trText = fs.line && fs.line.trEl ? fs.line.trEl.textContent.trim() : '';
      const rmText = fs.line && fs.line.rmEl ? fs.line.rmEl.textContent.trim() : '';
      const metaSig = trText + '|' + rmText;
      if (metaSig !== this.lastMetaSig) {
        this.lastMetaSig = metaSig;
        this.trEl.textContent = trText;
        this.rmEl.textContent = rmText;
        this.metaEl.classList.toggle('has-content', !!(trText || rmText));
        if (!reduceMotion && (trText || rmText)) {
          this.metaEl.classList.remove('is-swap');
          void this.metaEl.offsetWidth;
          this.metaEl.classList.add('is-swap');
        }
      }

      if (fs.empty) {
        for (const s of this.slots) { s.el.style.opacity = '0'; s.el.style.visibility = 'hidden'; }
        for (const e of this.echoes) e.style.opacity = '0';
        return;
      }

      const dur = Math.max(80, (preset.durMs || 270) / speed);
      const rawU = clamp01(fs.elapsedMs / dur);
      const u = reduceMotion ? 1 : this.applyCurve(rawU, preset.curve);
      const invU = 1 - u;
      const [minRel, maxRel] = preset.range || [-3, 3];
      const byRel = new Map(fs.window.map(w => [w.rel, w]));

      for (let i = 0; i < this.echoes.length; i++) this.echoes[i].style.opacity = '0';

      const wStage = this.stageW || 360;
      const hStage = this.stageH || 420;
      const dt = fs.dt || 0.016;
      const isMini = panel.classList.contains('is-mini');
      const isCinema = panel.classList.contains('is-cinema-mode') || document.documentElement.classList.contains('is-tv');
      const isWide = isCinema || wStage >= 720;
      const baseCompact = isMini ? 0.56 : (Math.min(wStage, hStage) < 320 ? 0.72 : 1);
      const spreadY = baseCompact * gapMult * (isCinema ? Math.min(1.85, hStage / 470) : (isWide ? Math.min(1.45, hStage / 540) : 1));
      const spreadX = baseCompact * gapMult * (isCinema ? Math.min(2.45, wStage / 440) : (isWide ? Math.min(1.85, wStage / 520) : 1));
      const fullW = isCinema ? wStage * 0.43 : (isWide ? wStage * 0.37 : Math.min(wStage * 0.35, 340));
      const fullH = isCinema ? hStage * 0.34 : (isWide ? hStage * 0.28 : Math.min(hStage * 0.25, 185));
      const showRuby = panel.classList.contains('ruby-on');
      const breath = reduceMotion ? 0 : Math.sin(fs.nowMs * 0.0032);
      const constPts = [];
      let activeTy = 0;

      for (let si = 0; si < 9; si++) {
        const rel = si - 4;
        const slot = this.slots[si];
        const item = byRel.get(rel);

        if (!item || rel < minRel || rel > maxRel) {
          slot.el.style.opacity = '0';
          slot.el.style.visibility = 'hidden';
          continue;
        }
        if ((preset.layout === 'cascade' || preset.layout === 'erasetrail') && !item.sameLine && rel < 0) {
          slot.el.style.opacity = '0';
          slot.el.style.visibility = 'hidden';
          continue;
        }

        slot.el.style.visibility = 'visible';
        slot.el.classList.toggle('is-active', item.isActive);
        slot.el.classList.toggle('is-past', item.isPast);
        slot.el.classList.toggle('is-future', item.isFuture);
        slot.el.style.setProperty('--wp', item.wordProgress.toFixed(3));
        slot.el.style.setProperty('--kshift', invU.toFixed(3));

        const rtVal = (showRuby && item.isActive && item.rm) ? item.rm : '';
        if (slot.rt.textContent !== rtVal) slot.rt.textContent = rtVal;

        this.setSlotContent(
          slot,
          item.text,
          item.isActive ? preset.layout : (preset.layout === 'split' ? 'split' : 'plain'),
          item.wordProgress,
          fs.beatPulse
        );

        const sRel = rel + invU;
        const absR = Math.abs(sRel);
        const floatY = reduceMotion ? 0 : Math.sin(fs.nowMs * 0.0026 + item.idx * 0.9) * (item.isActive ? 2.2 : 4.2);
        const pulseSc = item.isActive ? (1 + fs.beatPulse * 0.065 + breath * 0.015) : 1;
        let tx = 0, ty = 0, tz = 0, scX = 1, scY = 1, rx = 0, ry = 0, rz = 0, skX = 0;
        let alpha = item.isActive ? 1 : Math.max(0.14, 0.62 - absR * 0.16);
        let blur = item.isActive ? 0 : (preset.blurBase || 0) * absR * blurMult;
        let clip = '';
        let shadow = '';

        switch (preset.layout) {
          case 'needle': {
            const step = (preset.yStep || 86) * spreadY;
            const baseY = hStage * (isMini ? 0.02 : 0.06);
            if (rel < 0) {
              ty = baseY + (1 - invU) * step * 1.2;
              scX = scY = lerp(1.14, 1.28, 1 - invU);
              alpha = Math.max(0, 0.34 * invU);
              blur = (2 + (1 - invU) * 6) * blurMult;
            } else {
              ty = baseY - sRel * step * (1 - sRel * 0.04) + floatY * 0.4;
              const sc = Math.max(0.38, 1.16 - sRel * 0.25) * (item.isActive ? pulseSc : 1);
              scX = scY = sc;
              alpha = sRel < 0.06 ? 1 : Math.max(0.14, 0.72 - sRel * 0.19);
              blur = sRel < 0.08 ? 0 : Math.max(0, (sRel - 0.08) * 2.4 * blurMult);
              if (item.isActive && !perfLight) {
                shadow = `0 0 ${Math.round(18 + fs.beatPulse * 18)}px color-mix(in srgb, var(--c1) 68%, rgba(255,255,255,0.45))`;
              }
            }
            break;
          }
          case 'aperture': {
            const step = (preset.yStep || 82) * spreadY;
            ty = sRel * step * (1 + absR * 0.07) + floatY * 0.35;
            tz = -absR * 175 * spreadY;
            scX = scY = Math.max(0.46, 1.1 - absR * 0.2) * (item.isActive ? pulseSc : 1);
            alpha = item.isActive ? 1 : Math.max(0.08, 0.52 - absR * 0.14);
            blur = item.isActive ? 0 : (1.1 + absR * 3.2) * blurMult;
            if (item.isActive && !perfLight) shadow = `0 0 ${Math.round(20 + fs.beatPulse * 14)}px rgba(255,255,255,0.32)`;
            break;
          }
          case 'tiltshift': {
            const step = (preset.yStep || 86) * spreadY;
            ty = sRel * step + floatY * 0.4;
            rx = (preset.tiltX || 30) + breath * 2.5;
            scX = scY = Math.max(0.6, 1.08 - absR * 0.14) * (item.isActive ? pulseSc : 1);
            blur = item.isActive ? 0 : absR * 2.6 * blurMult;
            break;
          }
          case 'tunnel': {
            const sc = sRel >= 0 ? Math.max(0.24, 1.14 - sRel * 0.25) : 1.2 + Math.abs(sRel) * 0.48;
            scX = scY = (sc + (item.isActive ? fs.wordProgress * 0.14 : 0)) * (item.isActive ? pulseSc : 1);
            ty = sRel * 22 * spreadY + floatY * 0.3;
            tz = -sRel * 210;
            alpha = item.isActive ? 1 : (sRel > 0 ? Math.max(0.12, 0.64 - sRel * 0.18) : Math.max(0, 0.36 * invU));
            blur = item.isActive ? 0 : absR * 2.4 * blurMult;
            break;
          }
          case 'echo': {
            ty = sRel * (preset.yStep || 94) * spreadY;
            scX = scY = item.isActive ? lerp(0.94, 1.1, u) * pulseSc : 0.72;
            alpha = item.isActive ? 1 : 0.2;
            if (item.isActive) {
              for (let ei = 0; ei < 3; ei++) {
                const echo = this.echoes[ei];
                echo.textContent = item.text;
                const d = ei + 1;
                const eSc = 1.1 - d * 0.08 - invU * 0.06;
                const eY = -d * (18 + invU * 16) * spreadY;
                echo.style.opacity = String(Math.max(0, 0.45 - ei * 0.12));
                echo.style.transform = `translate3d(-50%, calc(-50% + ${eY.toFixed(1)}px), 0) scale(${eSc.toFixed(3)})`;
                echo.style.filter = blurMult > 0 ? `blur(${(d * 1.4 * blurMult).toFixed(1)}px)` : 'none';
              }
            }
            break;
          }
          case 'glass': {
            const step = (preset.yStep || 102) * spreadY;
            ty = sRel * step + floatY * 0.35;
            scX = scY = item.isActive ? 1.05 * pulseSc : 0.84;
            alpha = item.isActive ? 1 : Math.max(0.22, 0.64 - absR * 0.18);
            break;
          }
          case 'ticker': {
            const step = Math.max(210, wStage * (isCinema ? 0.46 : 0.4)) * gapMult;
            tx = (sRel - fs.wordProgress * 0.14) * step;
            ty = floatY * 0.5;
            scX = scY = item.isActive ? 1.12 * pulseSc : 0.76;
            alpha = item.isActive ? 1 : Math.max(0.16, 0.58 - absR * 0.16);
            break;
          }
          case 'pingpong': {
            const side = (item.idx % 2 === 0) ? -1 : 1;
            const step = (preset.yStep || 84) * spreadY;
            ty = sRel * step;
            tx = item.isActive ? side * invU * (wStage * (isCinema ? 0.44 : 0.38)) : side * absR * (isCinema ? 110 : 54) * spreadX;
            scX = scY = item.isActive ? lerp(0.94, 1.08, u) * pulseSc : 0.78;
            break;
          }
          case 'diagonal': {
            const step = (preset.yStep || 86) * spreadY;
            ty = sRel * step;
            tx = sRel * step * (isCinema ? 1.25 : (isWide ? 0.88 : 0.52));
            rz = preset.angle || -12;
            scX = scY = item.isActive ? 1.1 * pulseSc : 0.78;
            break;
          }
          case 'cascade': {
            const step = (preset.yStep || 70) * spreadY;
            ty = rel * step - (item.isActive ? invU * 76 * spreadY : 0);
            scX = scY = item.isActive ? lerp(0.94, 1.06, u) * pulseSc : 0.86;
            alpha = item.isActive ? 1 : (rel < 0 ? Math.max(0.26, 0.8 - absR * 0.15) : 0.18);
            break;
          }
          case 'elastic': {
            const step = (preset.yStep || 86) * spreadY;
            ty = sRel * step;
            if (item.isActive) {
              const sq = Math.sin(rawU * Math.PI) * 0.28 + fs.beatPulse * 0.08;
              scX = 1.04 + sq;
              scY = 1.04 - sq * 0.72;
            } else {
              scX = scY = 0.78;
            }
            break;
          }
          case 'split': {
            ty = sRel * (preset.yStep || 94) * spreadY;
            scX = scY = item.isActive ? 1.08 * pulseSc : 0.76;
            alpha = item.isActive ? 1 : 0.18;
            if (item.isActive && slot.txt.children.length === 2) {
              const dx = invU * (isWide ? 96 : 62);
              slot.txt.children[0].style.transform = `translate3d(${(-dx).toFixed(1)}px,0,0)`;
              slot.txt.children[1].style.transform = `translate3d(${dx.toFixed(1)}px,0,0)`;
            }
            break;
          }
          case 'liquid':
          case 'invertbar':
          case 'highlighter': {
            const step = (preset.yStep || 88) * spreadY;
            ty = sRel * step + floatY * 0.3;
            scX = scY = item.isActive ? 1.06 * pulseSc : 0.8;
            alpha = item.isActive ? 1 : Math.max(0.2, 0.56 - absR * 0.14);
            break;
          }
          case 'maskreveal': {
            const step = (preset.yStep || 86) * spreadY;
            ty = rel * step;
            scX = scY = item.isActive ? 1.06 * pulseSc : 0.8;
            alpha = item.isActive ? 1 : 0.24;
            if (item.isActive) {
              clip = `inset(${Math.round(invU * 100)}% 0 0 0)`;
              ty += invU * 30;
            }
            break;
          }
          case 'spotlight': {
            const step = (preset.yStep || 82) * spreadY;
            ty = sRel * step;
            scX = scY = item.isActive ? 1.1 * pulseSc : 0.84;
            alpha = item.isActive ? 1 : Math.max(0.07, 0.24 - absR * 0.05);
            break;
          }
          case 'erasetrail': {
            const step = (preset.yStep || 74) * spreadY;
            ty = rel * step;
            scX = scY = item.isActive ? 1.06 * pulseSc : 0.88;
            alpha = item.isActive ? 1 : (rel < 0 ? Math.max(0.08, 0.74 - absR * 0.22) : 0.14);
            if (rel < 0) clip = `inset(0 0 0 ${Math.min(100, Math.round(absR * 28))}%)`;
            break;
          }
          case 'drum': {
            const ang = sRel * 28;
            const rad = (preset.radius || 210) * spreadY;
            const rRad = (ang * Math.PI) / 180;
            ty = Math.sin(rRad) * rad;
            tz = (Math.cos(rRad) - 1) * rad;
            rx = -ang;
            scX = scY = item.isActive ? 1.06 * pulseSc : 0.86;
            alpha = item.isActive ? 1 : Math.max(0.12, Math.cos(rRad) * 0.65);
            break;
          }
          case 'cardflip': {
            ty = rel * (preset.yStep || 92) * spreadY;
            rx = item.isActive ? invU * 92 : (rel < 0 ? -75 : 75);
            scX = scY = item.isActive ? 1.06 * pulseSc : 0.78;
            alpha = item.isActive ? 1 : 0.16;
            break;
          }
          case 'orbit': {
            const ampX = fullW * Math.max(0.85, gapMult);
            const stepY = Math.min(hStage * 0.17, 118) * spreadY;
            const theta = sRel * 0.85;
            tx = Math.sin(theta) * ampX;
            ty = sRel * stepY + floatY;
            tz = (Math.cos(theta) - 1) * 160;
            rz = Math.sin(theta) * 4;
            scX = scY = item.isActive ? 1.14 * pulseSc : Math.max(0.54, 0.82 - absR * 0.11);
            alpha = item.isActive ? 1 : Math.max(0.24, 0.62 - absR * 0.14);
            const px = 50 + (tx / Math.max(1, wStage)) * 100;
            const py = 44 + (ty / Math.max(1, hStage)) * 100;
            constPts.push(`${px.toFixed(1)},${py.toFixed(1)}`);
            break;
          }
          case 'skew': {
            const step = (preset.yStep || 86) * spreadY;
            ty = sRel * step;
            skX = item.isActive ? -fs.velocity * 22 : -fs.velocity * 9;
            scX = scY = item.isActive ? 1.06 * pulseSc : 0.8;
            break;
          }
          case 'chromatic': {
            const step = (preset.yStep || 84) * spreadY;
            ty = sRel * step;
            scX = scY = item.isActive ? 1.06 * pulseSc : 0.8;
            if (item.isActive) {
              const g = clamp01(1 - fs.elapsedMs / 150);
              const off = (5 * g).toFixed(2);
              if (g > 0.02) shadow = `${off}px 0 0 rgba(255,30,70,0.92), ${-off}px 0 0 rgba(0,240,255,0.92)`;
            }
            break;
          }
          case 'wave': {
            const step = (preset.yStep || 90) * spreadY;
            ty = sRel * step;
            scX = scY = item.isActive ? 1.06 * pulseSc : 0.78;
            break;
          }
          case 'brutalist': {
            scX = scY = 1.28 * pulseSc;
            alpha = 1;
            break;
          }
          case 'swiss': {
            const step = (preset.yStep || 84) * spreadY;
            ty = sRel * step;
            scX = scY = item.isActive ? 1.04 * pulseSc : 0.82;
            alpha = item.isActive ? 1 : Math.max(0.16, 0.45 - absR * 0.12);
            break;
          }
          case 'single': {
            scX = scY = lerp(0.92, 1.06, u) * pulseSc;
            ty = floatY * 0.6;
            alpha = 1;
            break;
          }
          case 'typewriter': {
            const step = (preset.yStep || 82) * spreadY;
            ty = sRel * step;
            scX = scY = item.isActive ? 1.03 : 0.82;
            alpha = item.isActive ? 1 : 0.24;
            break;
          }
          case 'outline': {
            const step = (preset.yStep || 86) * spreadY;
            ty = sRel * step + floatY * 0.35;
            scX = scY = item.isActive ? 1.08 * pulseSc : 0.86;
            alpha = item.isActive ? 1 : Math.max(0.26, 0.72 - absR * 0.16);
            break;
          }
          case 'neonpulse': {
            const step = (preset.yStep || 88) * spreadY;
            ty = sRel * step + floatY * 0.4;
            scX = scY = item.isActive ? 1.06 + fs.beatPulse * 0.1 : 0.78;
            if (item.isActive && !perfLight) {
              const rad = Math.round(16 + fs.beatPulse * 28);
              shadow = `0 0 ${rad}px var(--c1), 0 0 ${Math.round(rad * 1.8)}px var(--c2)`;
            }
            break;
          }
          case 'raindrop': {
            const step = (preset.yStep || 84) * spreadY;
            if (rel < 0) {
              ty = absR * step * 1.18 + fs.wordProgress * 18;
              rz = (item.idx % 2 === 0 ? 1 : -1) * absR * 5;
              alpha = Math.max(0.06, 0.52 - absR * 0.18);
              blur = absR * 2.8 * blurMult;
              scX = scY = Math.max(0.68, 1 - absR * 0.1);
            } else {
              ty = -sRel * step * 0.92;
              scX = scY = item.isActive ? lerp(0.94, 1.06, u) * pulseSc : 0.8;
            }
            break;
          }
          case 'vhs': {
            const step = (preset.yStep || 84) * spreadY;
            const jitter = item.isActive ? Math.sin(fs.elapsedMs * 0.09) * fs.beatPulse * 6 : 0;
            tx = jitter;
            ty = sRel * step;
            scX = scY = item.isActive ? 1.06 * pulseSc : 0.82;
            if (item.isActive && !perfLight) {
              shadow = '2.5px 0 0 rgba(255,70,110,0.7), -2.5px 0 0 rgba(60,235,255,0.7), 0 0 20px rgba(255,190,110,0.48)';
            }
            break;
          }
          case 'web': {
            const ang = sRel * 1.15 + Math.sin(fs.nowMs * 0.0007) * 0.25;
            const radX = fullW * Math.max(0.85, gapMult);
            const radY = fullH * Math.max(0.85, gapMult);
            tx = item.isActive ? 0 : Math.sin(ang) * radX * (0.58 + absR * 0.2);
            ty = item.isActive ? floatY * 0.4 : Math.cos(ang) * radY * (sRel > 0 ? 0.88 : -0.88) + floatY;
            scX = scY = item.isActive ? 1.14 * pulseSc : Math.max(0.5, 0.82 - absR * 0.11);
            alpha = item.isActive ? 1 : Math.max(0.24, 0.65 - absR * 0.14);
            constPts.push(`${(50 + (tx / Math.max(1, wStage)) * 100).toFixed(1)},${(44 + (ty / Math.max(1, hStage)) * 100).toFixed(1)}`);
            break;
          }
          case 'helix': {
            const phase = sRel * 1.1 + fs.nowMs * 0.0012;
            const ampX = fullW * 0.92 * Math.max(0.85, gapMult);
            const stepY = Math.min(hStage * 0.16, 104) * spreadY;
            const strand = (item.idx % 2 === 0) ? 1 : -1;
            tx = item.isActive ? 0 : Math.sin(phase) * ampX * strand;
            ty = sRel * stepY + floatY * 0.5;
            tz = item.isActive ? 30 : Math.cos(phase) * 160 * strand;
            ry = item.isActive ? 0 : Math.sin(phase) * 16 * strand;
            scX = scY = item.isActive ? 1.14 * pulseSc : Math.max(0.52, 0.82 - absR * 0.09);
            alpha = item.isActive ? 1 : Math.max(0.22, 0.66 - absR * 0.14);
            constPts.push(`${(50 + (tx / Math.max(1, wStage)) * 100).toFixed(1)},${(44 + (ty / Math.max(1, hStage)) * 100).toFixed(1)}`);
            break;
          }
          case 'solar': {
            const theta = sRel * 0.92 + fs.nowMs * 0.00055;
            const rxOrb = fullW * 1.05 * Math.max(0.85, gapMult);
            const ryOrb = fullH * 0.82 * Math.max(0.85, gapMult);
            tx = item.isActive ? 0 : Math.sin(theta) * rxOrb;
            ty = item.isActive ? floatY * 0.35 : Math.cos(theta) * ryOrb * (sRel > 0 ? 1 : -1);
            tz = item.isActive ? 40 : (Math.cos(theta) - 1) * 180;
            scX = scY = item.isActive ? 1.16 * pulseSc : Math.max(0.48, 0.78 - absR * 0.1);
            alpha = item.isActive ? 1 : Math.max(0.2, 0.6 - absR * 0.13);
            if (item.isActive && !perfLight) shadow = `0 0 ${Math.round(22 + fs.beatPulse * 20)}px color-mix(in srgb, var(--c1) 70%, #fff)`;
            constPts.push(`${(50 + (tx / Math.max(1, wStage)) * 100).toFixed(1)},${(44 + (ty / Math.max(1, hStage)) * 100).toFixed(1)}`);
            break;
          }
          case 'silk': {
            const stepX = Math.max(210, wStage * (isCinema ? 0.38 : 0.32)) * Math.max(0.85, gapMult);
            tx = sRel * stepX;
            ty = Math.sin(sRel * 1.15 + fs.nowMs * 0.0022) * (isCinema ? 92 : 58) * spreadY;
            rz = Math.cos(sRel * 1.15 + fs.nowMs * 0.0022) * 6;
            scX = scY = item.isActive ? 1.14 * pulseSc : Math.max(0.56, 0.84 - absR * 0.1);
            alpha = item.isActive ? 1 : Math.max(0.22, 0.64 - absR * 0.14);
            constPts.push(`${(50 + (tx / Math.max(1, wStage)) * 100).toFixed(1)},${(44 + (ty / Math.max(1, hStage)) * 100).toFixed(1)}`);
            break;
          }
          case 'radar': {
            const ang = sRel * 0.58;
            const rad = fullW * 1.02 * Math.max(0.85, gapMult);
            tx = Math.sin(ang) * rad;
            ty = (1 - Math.cos(ang)) * rad * 0.62 * (sRel > 0 ? 1 : -1) + floatY * 0.4;
            rz = ang * 18;
            scX = scY = item.isActive ? 1.14 * pulseSc : Math.max(0.54, 0.82 - absR * 0.1);
            alpha = item.isActive ? 1 : Math.max(0.22, 0.62 - absR * 0.14);
            constPts.push(`${(50 + (tx / Math.max(1, wStage)) * 100).toFixed(1)},${(44 + (ty / Math.max(1, hStage)) * 100).toFixed(1)}`);
            break;
          }
          case 'pendulum': {
            const swing = Math.sin(fs.nowMs * 0.002) * 0.12;
            const ang = sRel * 0.42 + swing;
            const arm = fullW * 1.12 * Math.max(0.85, gapMult);
            tx = Math.sin(ang) * arm;
            ty = (Math.cos(ang) - 1) * -210 * spreadY + sRel * 28 * spreadY;
            rz = -ang * 24;
            scX = scY = item.isActive ? 1.14 * pulseSc : Math.max(0.55, 0.84 - absR * 0.1);
            alpha = item.isActive ? 1 : Math.max(0.22, 0.62 - absR * 0.14);
            constPts.push(`${(50 + (tx / Math.max(1, wStage)) * 100).toFixed(1)},${(44 + (ty / Math.max(1, hStage)) * 100).toFixed(1)}`);
            break;
          }
          case 'neural': {
            const seedA = ((item.idx * 73) % 360) * Math.PI / 180;
            const radX = fullW * Math.max(0.85, gapMult);
            const radY = fullH * Math.max(0.85, gapMult);
            tx = item.isActive ? 0 : Math.cos(seedA) * radX * (0.48 + absR * 0.2);
            ty = item.isActive ? floatY * 0.4 : Math.sin(seedA) * radY * (0.48 + absR * 0.2) + floatY;
            scX = scY = item.isActive ? 1.14 * pulseSc : Math.max(0.5, 0.8 - absR * 0.1);
            alpha = item.isActive ? 1 : Math.max(0.2, 0.6 - absR * 0.14);
            if (item.isActive && !perfLight) shadow = `0 0 ${Math.round(18 + fs.beatPulse * 24)}px var(--c1)`;
            constPts.push(`${(50 + (tx / Math.max(1, wStage)) * 100).toFixed(1)},${(44 + (ty / Math.max(1, hStage)) * 100).toFixed(1)}`);
            break;
          }
          case 'magnetic': {
            const field = sRel * 0.7;
            const rxMag = fullW * Math.max(0.85, gapMult);
            const ryMag = Math.min(hStage * 0.17, 108) * spreadY;
            tx = Math.sin(field * 1.4) * rxMag * (0.72 + fs.beatPulse * 0.12);
            ty = sRel * ryMag + Math.cos(field) * 20 * spreadY;
            skX = -Math.sin(field) * 10;
            scX = scY = item.isActive ? 1.14 * pulseSc : Math.max(0.54, 0.84 - absR * 0.1);
            alpha = item.isActive ? 1 : Math.max(0.22, 0.64 - absR * 0.14);
            constPts.push(`${(50 + (tx / Math.max(1, wStage)) * 100).toFixed(1)},${(44 + (ty / Math.max(1, hStage)) * 100).toFixed(1)}`);
            break;
          }
        }

        if (item.isActive) activeTy = ty;

        const anchorX = preset.layout === 'swiss' ? '0%' : '-50%';
        slot.el.style.transform = `translate3d(calc(${anchorX} + ${tx.toFixed(1)}px), calc(-50% + ${ty.toFixed(1)}px), ${tz.toFixed(1)}px) rotateX(${rx.toFixed(1)}deg) rotateY(${ry.toFixed(1)}deg) rotateZ(${rz.toFixed(1)}deg) skewX(${skX.toFixed(1)}deg) scale3d(${scX.toFixed(3)},${scY.toFixed(3)},1)`;
        // Cache GPU: evita re-rasterizar filter/clip/shadow/opacity quando o valor não mudou!
        const aStr = alpha.toFixed(2);
        if (slot.lastAlpha !== aStr) { slot.lastAlpha = aStr; slot.el.style.opacity = aStr; }
        const qBlur = blur > 0.25 ? (Math.round(blur * 2.5) / 2.5).toFixed(1) : '';
        const fStr = qBlur ? `blur(${qBlur}px)` : 'none';
        if (slot.lastFilter !== fStr) { slot.lastFilter = fStr; slot.el.style.filter = fStr; }
        const cStr = clip || 'none';
        if (slot.lastClip !== cStr) { slot.lastClip = cStr; slot.el.style.clipPath = cStr; }
        const sStr = shadow || '';
        if (slot.lastShadow !== sStr) { slot.lastShadow = sStr; slot.el.style.textShadow = sStr; }
      }

      if (preset.constellation) {
        this.constLine.setAttribute('points', constPts.join(' '));
      }

      // Rastreamento suave (1-120Hz) da tradução/romaji acompanhando a palavra ativa sem invadir os botões
      if ((opts.metaPos || 'under') === 'under' && !isMini) {
        const baseAnchor = hStage * 0.38;
        const desiredY = Math.min(hStage - 96, Math.max(hStage * 0.44, baseAnchor + activeTy + 46 * baseCompact));
        const alphaSmooth = reduceMotion ? 1 : (1 - Math.exp(-14 * dt));
        this.smoothMetaY = this.smoothMetaY ? lerp(this.smoothMetaY, desiredY, alphaSmooth) : desiredY;
        this.metaEl.style.top = '0px';
        this.metaEl.style.bottom = 'auto';
        this.metaEl.style.transform = `translate3d(0, ${this.smoothMetaY.toFixed(1)}px, 0)`;
      } else {
        this.metaEl.style.top = '';
        this.metaEl.style.bottom = '';
        this.metaEl.style.transform = '';
      }
    }
  }

  window.LSYT_KINETIC = {
    CATEGORIES: KINETIC_CATEGORIES,
    PRESETS: KINETIC_PRESETS,
    PRESET_MAP,
    isKineticId,
    parseWordTimings,
    KineticEngine,
    KineticStage
  };
})();

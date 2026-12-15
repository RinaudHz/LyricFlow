// ======================================================================
//  Busca de letras (LRCLIB: API aberta e gratuita)
//  - várias variações de título/artista, em paralelo
//  - pontuação por semelhança de título, artista e duração
//  - devolve as melhores versões (para o usuário poder trocar)
//  - cache local, tempo limite e novas tentativas
// ======================================================================
const API = 'https://lrclib.net/api';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const qs = o => new URLSearchParams(o).toString();

// Faz a requisição com tempo limite e nova tentativa.
// reached = false só quando o servidor não respondeu (sem rede, tempo esgotado, 5xx).
async function request(path, tries = 2) {
  for (let i = 0; i < tries; i++) {
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), 9000);
    try {
      const r = await fetch(`${API}/${path}`, { signal: ctl.signal });
      if (r.ok) return { reached: true, data: await r.json() };
      if (r.status < 500 && r.status !== 429) return { reached: true, data: null };
    } catch (e) { /* tempo esgotado ou sem rede */ }
    finally { clearTimeout(timer); }
    if (i < tries - 1) await sleep(600 * (i + 1));
  }
  return { reached: false, data: null };
}

// ---------- Texto ----------
const fold = s => (s || '').normalize('NFKC').normalize('NFD').replace(/[\u0300-\u036f]/g, '').normalize('NFC').toLowerCase();
const norm = s => fold(s).replace(/&/g, ' and ').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

// Japonês, chinês e coreano não separam palavras com espaço: compara por pares de caracteres
const CJK = /[\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff\uac00-\ud7af]/;
function dice(a, b) {
  const A = [...a.replace(/\s+/g, '')];
  const B = [...b.replace(/\s+/g, '')];
  if (A.length < 2 || B.length < 2) return A.join('') === B.join('') ? 1 : 0;
  const grams = c => {
    const m = new Map();
    for (let i = 0; i < c.length - 1; i++) { const g = c[i] + c[i + 1]; m.set(g, (m.get(g) || 0) + 1); }
    return m;
  };
  const ga = grams(A), gb = grams(B);
  let inter = 0;
  ga.forEach((n, g) => { inter += Math.min(n, gb.get(g) || 0); });
  return (2 * inter) / ((A.length - 1) + (B.length - 1));
}

// Semelhança entre dois textos (0 a 1)
function sim(a, b) {
  const na = norm(a), nb = norm(b);
  if (!na || !nb) return 0;
  if (na === nb) return 1;
  if (CJK.test(na) || CJK.test(nb)) {
    const d = dice(na, nb);
    const sh = na.length <= nb.length ? na : nb;
    const lg = sh === na ? nb : na;
    // "contém" só vale se for uma palavra inteira ("Título (Live)") ou ocupar a maior parte do texto
    const whole = (' ' + lg + ' ').includes(' ' + sh + ' ');
    const most = sh.length >= 3 && lg.includes(sh) && sh.length / lg.length >= 0.6;
    return sh.length >= 2 && (whole || most) ? Math.max(d, 0.75) : d;
  }
  const A = new Set(na.split(' ')), B = new Set(nb.split(' '));
  let inter = 0;
  A.forEach(t => { if (B.has(t)) inter++; });
  const jac = inter / (A.size + B.size - inter);
  const shorter = A.size <= B.size ? A : B;
  const contained = shorter.size >= 2 && (` ${na} `.includes(` ${nb} `) || ` ${nb} `.includes(` ${na} `));
  return contained ? Math.max(jac, 0.75) : jac;
}

const VERSION_TAG = /(remaster|remasteriz|\blive\b|ao vivo|version|vers[aã]o|\bedit\b|\bmono\b|stereo|radio|single|album|deluxe|bonus|explicit|official|video|audio|lyric|letra|acoustic|ac[uú]stic|sped|slowed|from |soundtrack|\bost\b|\bmix\b|remix|instrumental|cover)/i;

function cleanArtist(a) {
  return (a || '')
    .replace(/\s*-\s*topic$/i, '')
    .replace(/\s+(vevo|official|oficial)$/i, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

// [artista principal, nome completo, 2º e 3º artistas]
function artistVariants(a) {
  const full = cleanArtist(a);
  const parts = full.split(/\s*(?:,|、|&|•|·|;|\sx\s|\sfeat\.?\s|\sft\.?\s|\sfeaturing\s|\scom\s)\s*/i).map(s => s.trim()).filter(Boolean);
  return [...new Set([parts[0], full, ...parts.slice(1, 3)].filter(Boolean))];
}

// Do mais limpo para o mais parecido com o original
function titleVariants(title, artist) {
  const out = [];
  const add = t => {
    t = (t || '').replace(/\s{2,}/g, ' ').trim();
    if (t && !out.some(o => norm(o) === norm(t))) out.push(t);
  };
  let t = (title || '').trim();
  const art = cleanArtist(artist);

  // Vídeos fora do canal oficial: "Artista - Título" ou "Título - Artista"
  const m = t.match(/^(.+?)\s+[-–—]\s+(.+)$/);
  if (m && art) {
    if (sim(m[1], art) >= 0.6) t = m[2];
    else if (sim(m[2], art) >= 0.6) t = m[1];
  }

  const noBr = t.replace(/\s*[\(\[（【][^\)\]）】]*[\)\]）】]/g, '');                       // (Official Video), [Remix]...
  const noFeat = noBr.replace(/\s+(feat\.?|ft\.?|featuring|com|with)\s+.*$/i, '');         // "feat. fulano"
  const noDash = noFeat.replace(/\s+[-–—]\s+(.*)$/, (all, rest) => (VERSION_TAG.test(rest) ? '' : all)); // " - Remastered 2011"
  const anyDash = noFeat.replace(/\s+[-–—]\s+.*$/, '');

  add(noDash); add(t); add(noFeat); add(anyDash); add(noBr);
  return out.length ? out : [title];
}

// ---------- Pontuação das candidatas ----------
const VERSION_WORDS = ['live', 'ao vivo', 'remix', 'karaoke', 'instrumental', 'acoustic', 'acustico', 'cover', 'sped up', 'slowed', 'nightcore'];

function scoreCandidate(d, ctx) {
  const rawName = d.trackName || '';
  const cleanName = titleVariants(rawName, d.artistName)[0] || rawName;
  let titleSim = 0;
  for (const t of ctx.titles) titleSim = Math.max(titleSim, sim(rawName, t), sim(cleanName, t));

  let artistSim = 1;
  if (ctx.artists.length) {
    artistSim = Math.max(sim(d.artistName, ctx.artistFull), ...ctx.artists.map(a => sim(d.artistName, a)));
  }

  const dd = ctx.duration ? (d.duration ? Math.abs(d.duration - ctx.duration) : 6) : 0;
  let ok = titleSim >= 0.6 && (artistSim >= 0.3 || (titleSim >= 0.9 && dd <= 3));
  // Fase C (japonês/coreano/chinês): título ou artista cadastrados em outra escrita (romaji x kanji).
  // Aceita pela duração quase igual + qualquer sinal de parentesco (título, artista ou álbum).
  if (!ok && ctx.relaxed && d.duration && dd <= 2) {
    ok = titleSim >= 0.3 || artistSim >= 0.3 || !!(ctx.album && d.albumName && sim(d.albumName, ctx.album) >= 0.6);
  }

  let s = titleSim * 50 + artistSim * 30;
  s += Math.max(-10, 20 - dd * 2.5);
  if (d.syncedLyrics) s += 12;
  if (d.syncedLyrics && dd > 20) s -= 15;
  if (ctx.album && d.albumName && norm(d.albumName) === norm(ctx.album)) s += 4;
  if (d.__exact) s += 6;

  const nCand = norm(rawName), nOrig = norm(ctx.title);
  for (const w of VERSION_WORDS) {
    const inCand = ` ${nCand} `.includes(` ${w} `);
    const inOrig = ` ${nOrig} `.includes(` ${w} `);
    if (inCand && !inOrig) s -= 8;
    else if (inOrig && !inCand) s -= 4;
  }
  return { d, titleSim, artistSim, dd, ok, score: s };
}

const hasLyrics = d => !!(d && (d.syncedLyrics || d.plainLyrics));

function toCand(d) {
  return {
    id: d.id,
    name: d.trackName || '',
    artist: d.artistName || '',
    album: d.albumName || '',
    duration: d.duration || 0,
    synced: d.syncedLyrics || null,
    plain: d.syncedLyrics ? null : (d.plainLyrics || null) // a letra "simples" sai do texto sincronizado quando precisar
  };
}

// ---------- Busca principal ----------
async function findLyrics({ title, artist, album, duration }) {
  const titles = titleVariants(title, artist);
  const artists = artistVariants(artist);
  const ctx = { title, titles, artists, artistFull: cleanArtist(artist), duration, album };
  const main = artists[0] || '';
  const pool = new Map();
  let reached = false;

  const run = async paths => {
    const rs = await Promise.all(paths.map(p => request(p)));
    rs.forEach((r, i) => {
      if (!r.reached) return;
      reached = true;
      const exact = paths[i].startsWith('get?');
      const arr = Array.isArray(r.data) ? r.data : (r.data ? [r.data] : []);
      for (const d of arr) {
        if (!d || d.id == null) continue;
        if (exact) d.__exact = true;
        if (exact || !pool.has(d.id)) pool.set(d.id, d);
      }
    });
  };

  const rank = () => [...pool.values()].filter(hasLyrics).map(d => scoreCandidate(d, ctx)).filter(r => r.ok).sort((a, b) => b.score - a.score);

  // Fase A: busca exata + buscas aproximadas, todas ao mesmo tempo
  const A = [];
  if (duration) {
    const mk = (t) => {
      const p = { track_name: t, artist_name: main, duration: String(duration) };
      if (album) p.album_name = album;
      return `get?${qs(p)}`;
    };
    A.push(mk(titles[0]));
    const raw = (title || '').trim();
    if (raw && norm(raw) !== norm(titles[0])) A.push(mk(raw));
  }
  A.push(`search?${qs({ track_name: titles[0], artist_name: main })}`);
  A.push(`search?${qs({ q: `${titles[0]} ${main}`.trim() })}`);
  await run(A);

  let ranked = rank();
  const good = r => r && r.titleSim >= 0.9 && r.d.syncedLyrics && r.dd <= 3;

  // Fase B: só se a primeira não trouxe nada realmente bom
  if (!good(ranked[0])) {
    const B = [`search?${qs({ track_name: titles[0] })}`];
    titles.slice(1, 3).forEach(t => B.push(`search?${qs({ q: `${t} ${main}`.trim() })}`));
    artists.slice(1, 3).forEach(a => B.push(`search?${qs({ track_name: titles[0], artist_name: a })}`));
    B.push(`search?${qs({ q: `${title} ${ctx.artistFull}`.trim() })}`);
    await run([...new Set(B)].filter(p => !A.includes(p)).slice(0, 6));
    ranked = rank();
  }

  // Fase C: música em escrita não latina que não bateu com nada
  if (!ranked.length && duration && CJK.test(`${title} ${artist}`)) {
    const C = [`search?${qs({ q: titles[0] })}`];
    if (album) C.push(`search?${qs({ q: album })}`);
    await run(C);
    ctx.relaxed = true;
    ranked = rank();
  }

  if (!ranked.length) {
    if (!reached) return { error: true };
    const instrumental = [...pool.values()].some(d => d.instrumental && scoreCandidate(d, ctx).ok);
    return { cands: [], instrumental };
  }
  return { cands: ranked.slice(0, 5).map(r => toCand(r.d)) };
}

// ---------- Busca manual (o usuário digita) ----------
async function manualSearch({ query, duration }) {
  const text = (query || '').trim();
  if (!text) return { cands: [] };
  const paths = [`search?${qs({ q: text })}`];
  const parts = text.split(/\s+[-–—]\s+/);
  if (parts.length === 2) {
    paths.push(`search?${qs({ track_name: parts[0], artist_name: parts[1] })}`);
    paths.push(`search?${qs({ track_name: parts[1], artist_name: parts[0] })}`);
  }
  const rs = await Promise.all(paths.map(p => request(p)));
  if (!rs.some(r => r.reached)) return { error: true };
  const seen = new Map();
  rs.forEach(r => (Array.isArray(r.data) ? r.data : []).forEach(d => {
    if (d && d.id != null && hasLyrics(d) && !seen.has(d.id)) seen.set(d.id, d);
  }));
  const rankOf = d => (d.syncedLyrics ? 0 : 30) + (duration && d.duration ? Math.abs(d.duration - duration) : 0);
  const list = [...seen.values()].sort((a, b) => rankOf(a) - rankOf(b)).slice(0, 10);
  return { cands: list.map(toCand) };
}

async function lyricsById(id) {
  const r = await request(`get/${encodeURIComponent(id)}`);
  return r.data && hasLyrics(r.data) ? toCand(r.data) : null;
}

// ---------- Cache local (evita buscar a mesma música de novo) ----------
const CACHE_MAX = 100;
const missCache = new Map(); // "não encontrada" só vale por alguns minutos
let cacheLock = Promise.resolve();

async function cacheGet(key) {
  try {
    const r = await chrome.storage.local.get(key);
    const e = r[key];
    if (e && Date.now() - e.t < e.ttl) return e.v;
  } catch (e) { /* sem cache */ }
  return null;
}

function cacheSet(key, v) {
  const ttl = (v.cands.some(c => c.synced) ? 30 : 1) * 864e5; // só com texto simples: confere de novo em 1 dia
  cacheLock = cacheLock.then(async () => {
    try {
      const got = await chrome.storage.local.get('lc-index');
      const next = (got['lc-index'] || []).filter(k => k !== key);
      next.push(key);
      const drop = next.splice(0, Math.max(0, next.length - CACHE_MAX));
      if (drop.length) await chrome.storage.local.remove(drop);
      await chrome.storage.local.set({ [key]: { t: Date.now(), ttl, v }, 'lc-index': next });
    } catch (e) { /* cheio ou indisponível */ }
  });
  return cacheLock;
}

async function lookup(msg) {
  const key = 'lc|' + norm(msg.title) + '|' + norm(msg.artist) + '|' + (msg.duration || 0);
  if (!msg.force) {
    const hit = await cacheGet(key);
    if (hit) return hit;
    const miss = missCache.get(key);
    if (miss && Date.now() - miss < 5 * 60e3) return { cands: [] };
  }
  const res = await findLyrics(msg);
  if (res.cands && res.cands.length) cacheSet(key, res);
  else if (!res.error) missCache.set(key, Date.now());
  return res;
}

// ---------- Tradução e pronúncia (em lote, com fallback automático) ----------
// Estratégia anti-429:
//  1. Tradução em lote via Google /translate_a/t (POST com múltiplos q=, 1-para-1, sem rate-limit do /single?client=gtx)
//  2. Tradução + pronúncia (romaji/pinyin/romanização) em lote via Google /translate_a/single (client=it, fallback gtx)
//  3. Fallback independente via MyMemory (caso o Google esteja temporariamente bloqueado)
//  4. Cooldown por provedor ao receber 429/403 e timeout em todas as requisições
const TR_SINGLE = 'https://translate.googleapis.com/translate_a/single';
const TR_T = 'https://translate.googleapis.com/translate_a/t';
const MYMEMORY = 'https://api.mymemory.translated.net/get';
const ICHI = 'https://ichi.moe/cl/qr/';

let running = 0;
const waiting = [];
const cooldowns = new Map(); // provider -> timestamp até quando pular

function limited(fn, max = 3) {
  return new Promise((resolve, reject) => {
    const run = () => {
      running++;
      fn().then(resolve, reject).finally(() => {
        running--;
        const next = waiting.shift();
        if (next) next();
      });
    };
    running < max ? run() : waiting.push(run);
  });
}

function isCooling(provider) {
  const until = cooldowns.get(provider) || 0;
  if (until > Date.now()) return true;
  if (until) cooldowns.delete(provider);
  return false;
}

function markCooldown(provider, ms = 300000) {
  cooldowns.set(provider, Date.now() + ms);
}

async function fetchWithTimeout(url, opts = {}, timeoutMs = 9000) {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), timeoutMs);
  try {
    return await fetch(url, { ...opts, signal: ctl.signal });
  } finally {
    clearTimeout(timer);
  }
}

function isBlockedResponse(r) {
  return r.type === 'opaqueredirect' || (r.status >= 300 && r.status < 400) || r.status === 429 || r.status === 403;
}

function decodeHtml(s) {
  return (s || '')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&#x27;/g, "'")
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(parseInt(n, 10)));
}

// Analisa linhas japonesas COMPLETAS em contexto via ichi.moe (Ichiran) e devolve
// para cada linha uma lista de palavras [{ t: textoOriginal, r: romaji }] sem cortar kanjis/verbos.
const JA_KANJI_RE = /[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]/;

async function ichiAnalyzeChunk(lines) {
  if (isCooling('ichi')) throw new Error('cooldown ichi');
  const cleanLines = lines.map(t => (t || '').replace(/\r?\n/g, ' '));
  const q = cleanLines.join('\n');
  const url = `${ICHI}?q=${encodeURIComponent(q)}&r=htr`;
  const r = await fetchWithTimeout(url, { redirect: 'follow' }, 11000);
  if (r.status === 429 || r.status === 403) { markCooldown('ichi', 120000); throw new Error('http ' + r.status); }
  if (!r.ok) throw new Error('http ' + r.status);
  const html = await r.text();
  const em = html.match(/<p><em>([\s\S]*?)<\/em><\/p>/);
  if (!em) throw new Error('ichi parse');

  const clean = em[1].replace(/<span class="ds-text hidden"[\s\S]*?<\/span><\/span>/g, '');
  const outLines = [[]];
  let cursor = 0;
  const re = /<span class="(ds-text|normal-text)"[^>]*>([\s\S]*?)(?=<span class="(?:ds-text|normal-text)"|$)/g;
  let m;
  while ((m = re.exec(clean)) !== null) {
    if (m[1] === 'normal-text') {
      const txt = decodeHtml(m[2].replace(/<\/span>\s*$/, ''));
      const segs = txt.split(/\r?\n/);
      segs.forEach((seg, idx) => {
        if (idx > 0) outLines.push([]);
        if (seg) outLines[outLines.length - 1].push({ t: seg, r: '' });
      });
      cursor += txt.length;
    } else {
      const words = [...m[2].matchAll(/<span class="ds-word"[^>]*data-start="(\d+)"[^>]*data-end="(\d+)"[^>]*>([\s\S]*?)<\/span>/g)];
      let maxEnd = 0;
      let prevEnd = 0;
      for (const w of words) {
        const s = Number(w[1]), e = Number(w[2]);
        if (s > prevEnd) {
          const gap = q.slice(cursor + prevEnd, cursor + s);
          if (gap) outLines[outLines.length - 1].push({ t: gap, r: '' });
        }
        if (e > maxEnd) maxEnd = e;
        prevEnd = e;
        const orig = q.slice(cursor + s, cursor + e);
        let rm = decodeHtml(w[3]).trim().split('/')[0].trim();
        // Nunca devolve kanji cru dentro do romaji
        if (JA_KANJI_RE.test(rm)) rm = '';
        if (orig) outLines[outLines.length - 1].push({ t: orig, r: rm });
      }
      cursor += maxEnd;
    }
  }
  if (outLines.length !== cleanLines.length) throw new Error(`ichi analyze count ${outLines.length}!=${cleanLines.length}`);
  return outLines;
}

async function ichiAnalyzeBatch(lines) {
  const out = [];
  let buf = [];
  let chars = 0;
  const flush = async () => {
    if (!buf.length) return;
    const res = await ichiAnalyzeChunk(buf);
    out.push(...res);
    buf = [];
    chars = 0;
  };
  for (const l of lines) {
    if (buf.length && (buf.length >= 10 || chars + l.length + 1 > 300)) await flush();
    buf.push(l);
    chars += l.length + 1;
  }
  await flush();
  return out;
}

// ---------- Romaji japonês de alta precisão via ichi.moe (Ichiran) ----------
// Muito mais preciso que o Google Tradutor (respeita partículas は->wa, へ->e, を->o e conjugações)
// e não sofre o bloqueio/redirecionamento /sorry do Google.
async function ichiRomajiChunk(texts) {
  if (isCooling('ichi')) throw new Error('cooldown ichi');
  const q = texts.map(t => (t || '').replace(/\r?\n/g, ' ')).join('\n');
  const url = `${ICHI}?q=${encodeURIComponent(q)}&r=htr`;
  const r = await fetchWithTimeout(url, { redirect: 'follow' }, 11000);
  if (r.status === 429 || r.status === 403) { markCooldown('ichi', 120000); throw new Error('http ' + r.status); }
  if (!r.ok) throw new Error('http ' + r.status);
  const html = await r.text();
  const em = html.match(/<p><em>([\s\S]*?)<\/em><\/p>/);
  if (!em) throw new Error('ichi parse');

  // Remove alternativas ocultas (ds-text hidden) e reconstrói exatamente na ordem original
  const clean = em[1].replace(/<span class="ds-text hidden"[\s\S]*?<\/span><\/span>/g, '');
  let out = '';
  const re = /<span class="(ds-text|normal-text)"[^>]*>([\s\S]*?)(?=<span class="(?:ds-text|normal-text)"|$)/g;
  let m;
  while ((m = re.exec(clean)) !== null) {
    if (m[1] === 'ds-text') {
      const words = [...m[2].matchAll(/<span class="ds-word"[^>]*>([\s\S]*?)<\/span>/g)]
        .map(w => decodeHtml(w[1]).trim().split('/')[0].trim())
        .filter(Boolean);
      out += words.join(' ');
    } else {
      const txt = decodeHtml(m[2].replace(/<\/span>\s*$/, ''));
      out += txt;
    }
  }
  const lines = out.split(/\r?\n/).map(s => s.replace(/[ \t]{2,}/g, ' ').trim());
  if (lines.length !== texts.length) throw new Error(`ichi count ${lines.length}!=${texts.length}`);
  return lines;
}

async function ichiRomajiBatch(texts) {
  const out = [];
  let buf = [];
  let chars = 0;
  const flush = async () => {
    if (!buf.length) return;
    const res = await ichiRomajiChunk(buf);
    out.push(...res);
    buf = [];
    chars = 0;
  };
  for (const t of texts) {
    if (buf.length && (buf.length >= 12 || chars + t.length + 1 > 320)) await flush();
    buf.push(t);
    chars += t.length + 1;
  }
  await flush();
  return out;
}

// 1) Google /translate_a/t: POST com múltiplos "q=" (lote nativo 1-para-1, sem precisar de separador)
async function googleTBatch(texts, tl, sl = 'auto') {
  if (isCooling('g-t')) throw new Error('cooldown g-t');
  const p = new URLSearchParams({ client: 'gtx', sl, tl, ie: 'UTF-8', oe: 'UTF-8' });
  const body = texts.map(t => 'q=' + encodeURIComponent(t)).join('&');
  const r = await fetchWithTimeout(`${TR_T}?${p}`, {
    method: 'POST',
    redirect: 'manual',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' },
    body
  });
  if (isBlockedResponse(r)) { markCooldown('g-t'); throw new Error('blocked g-t ' + r.status); }
  if (!r.ok) throw new Error('http ' + r.status);
  const d = await r.json();
  if (!Array.isArray(d) || d.length !== texts.length) throw new Error('bad shape g-t');
  return d.map(item => {
    if (Array.isArray(item)) return { tr: String(item[0] || '').trim(), rm: '', sl: String(item[1] || '') };
    return { tr: String(item || '').trim(), rm: '', sl: sl === 'auto' ? '' : sl };
  });
}

// 2) Google /translate_a/single (client=it ou gtx): devolve tradução E pronúncia (rm)
// redirect:'manual' impede que o Chrome siga 302 para google.com/sorry (evita erro de CORS)
async function googleSingleRaw(text, tl, sl = 'auto', client = 'it') {
  const key = 'g-' + client;
  if (isCooling(key)) throw new Error('cooldown ' + key);
  const p = new URLSearchParams({ client, sl, tl, ie: 'UTF-8', oe: 'UTF-8' });
  p.append('dt', 't');
  p.append('dt', 'rm');
  const r = await fetchWithTimeout(`${TR_SINGLE}?${p}`, {
    method: 'POST',
    redirect: 'manual',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' },
    body: 'q=' + encodeURIComponent(text)
  });
  if (isBlockedResponse(r)) { markCooldown(key); throw new Error('blocked ' + key + ' ' + r.status); }
  if (!r.ok) throw new Error('http ' + r.status);
  const d = await r.json();
  let tr = '';
  let rm = '';
  for (const seg of d[0] || []) {
    if (seg && seg[0] != null && seg[1] != null) tr += seg[0];
    else if (seg && seg[0] == null && seg[1] == null) rm = seg[3] || seg[2] || rm;
  }
  return { tr: tr.trim(), rm: (rm || '').trim(), sl: d[2] || '' };
}

function pickSep(texts) {
  for (const s of ['###', '¦¦¦', '§§§']) {
    if (!texts.some(t => t.includes(s))) return s;
  }
  return '###';
}

async function googleSingleBatch(texts, tl, sl = 'auto', client = 'it') {
  if (texts.length === 1) {
    return [await googleSingleRaw(texts[0], tl, sl, client)];
  }
  const tok = pickSep(texts);
  const res = await googleSingleRaw(texts.join(`\n${tok}\n`), tl, sl, client);
  const splitRe = new RegExp(`\\s*${tok}\\s*`);
  const trParts = res.tr ? res.tr.split(splitRe) : [];
  const rmParts = res.rm ? res.rm.split(splitRe) : [];
  const trOk = trParts.length === texts.length;
  const rmOk = !res.rm || rmParts.length === texts.length;
  if (trOk && rmOk) {
    return texts.map((_, i) => ({
      tr: (trParts[i] || '').trim(),
      rm: (rmParts[i] || '').trim(),
      sl: res.sl
    }));
  }
  // Se o tradutor alterou algum separador, cai para chamadas menores em pares ou individuais
  const out = [];
  for (const t of texts) {
    out.push(await googleSingleRaw(t, tl, sl, client));
  }
  return out;
}

// 3) MyMemory: fallback gratuito independente do Google (limite de ~450 chars por requisição)
async function myMemoryChunk(texts, tl, sl = 'auto') {
  if (isCooling('mymemory')) throw new Error('cooldown mymemory');
  const src = (!sl || sl === 'auto') ? 'autodetect' : sl;
  const q = texts.join('\n');
  const p = new URLSearchParams({ q, langpair: `${src}|${tl}` });
  const r = await fetchWithTimeout(`${MYMEMORY}?${p}`, {}, 10000);
  if (r.status === 429 || r.status === 403) { markCooldown('mymemory', 180000); throw new Error('http ' + r.status); }
  if (!r.ok) throw new Error('http ' + r.status);
  const d = await r.json();
  if (d.responseStatus && Number(d.responseStatus) >= 400) {
    if (Number(d.responseStatus) === 429) markCooldown('mymemory', 180000);
    throw new Error('mymemory ' + d.responseStatus);
  }
  const translated = (d.responseData && d.responseData.translatedText) || '';
  const detected = (d.responseData && d.responseData.detectedLanguage) || (sl === 'auto' ? '' : sl);
  const parts = translated.split(/\r?\n/);
  if (parts.length === texts.length) {
    return parts.map(tr => ({ tr: tr.trim(), rm: '', sl: detected }));
  }
  if (texts.length === 1) return [{ tr: translated.trim(), rm: '', sl: detected }];
  // Divergência de linhas: traduz individualmente
  const out = [];
  for (const t of texts) {
    const one = await myMemoryChunk([t], tl, sl);
    out.push(one[0]);
  }
  return out;
}

async function myMemoryBatch(texts, tl, sl = 'auto') {
  const out = [];
  let buf = [];
  let chars = 0;
  const flush = async () => {
    if (!buf.length) return;
    const res = await myMemoryChunk(buf, tl, sl);
    out.push(...res);
    buf = [];
    chars = 0;
  };
  for (const t of texts) {
    if (buf.length && chars + t.length + 1 > 420) await flush();
    buf.push(t);
    chars += t.length + 1;
  }
  await flush();
  return out;
}

// Orquestrador de lote: escolhe a melhor cadeia de provedores conforme a necessidade de pronúncia (rm)
async function translateBatch(texts, tl, sl = 'auto', wantRm = false) {
  if (!Array.isArray(texts) || !texts.length) return [];

  // Japonês com pronúncia: busca romaji via ichi.moe em paralelo com a tradução (zero dependência do /single bloqueado)
  const jaRmPromise = (wantRm && sl === 'ja')
    ? ichiRomajiBatch(texts).catch(() => null)
    : Promise.resolve(null);

  const providers = (wantRm && sl !== 'ja')
    ? [
        () => googleSingleBatch(texts, tl, sl, 'it'),
        () => googleSingleBatch(texts, tl, sl, 'gtx'),
        () => googleTBatch(texts, tl, sl),
        () => myMemoryBatch(texts, tl, sl)
      ]
    : [
        () => googleTBatch(texts, tl, sl),
        () => googleSingleBatch(texts, tl, sl, 'it'),
        () => googleSingleBatch(texts, tl, sl, 'gtx'),
        () => myMemoryBatch(texts, tl, sl)
      ];

  let out = null;
  let lastErr = null;
  for (const fn of providers) {
    try {
      const res = await fn();
      if (res && res.length === texts.length) { out = res; break; }
    } catch (e) {
      lastErr = e;
    }
  }
  const jaRm = await jaRmPromise;
  if (out) {
    if (jaRm && jaRm.length === out.length) {
      out.forEach((item, i) => { if (jaRm[i]) item.rm = jaRm[i]; });
    }
    return out;
  }
  // Mesmo se todos os tradutores falharem, devolve o romaji do ichi.moe se tivermos
  if (jaRm && jaRm.length === texts.length) {
    return jaRm.map(rm => ({ tr: '', rm, sl: 'ja' }));
  }
  // Última tentativa após pequeno backoff (sem limpar cooldowns de bloqueio 429/sorry)
  await sleep(600);
  for (const fn of [() => googleTBatch(texts, tl, sl), () => myMemoryBatch(texts, tl, sl)]) {
    try {
      const res = await fn();
      if (res && res.length === texts.length) return res;
    } catch (e) {
      lastErr = e;
    }
  }
  throw lastErr || new Error('translation failed');
}

async function translateLine(text, tl, sl, wantRm = false) {
  const res = await translateBatch([text], tl, sl, wantRm);
  return res[0];
}

// Leituras (romaji) de palavras japonesas em lote: converte para furigana/romaji.
// Usa ichi.moe (Ichiran) como motor principal e Google /single apenas como fallback.
async function readingBatchWithClient(texts, client) {
  const key = 'g-' + client;
  if (isCooling(key)) throw new Error('cooldown ' + key);
  const clipped = texts.map(t => t.slice(0, 40));
  if (clipped.length === 1) {
    const r = await googleSingleRaw(clipped[0], 'en', 'ja', client);
    return [r.rm];
  }
  const tok = pickSep(clipped);
  const r = await googleSingleRaw(clipped.join(`\n${tok}\n`), 'en', 'ja', client);
  const parts = r.rm ? r.rm.split(new RegExp(`\\s*${tok}\\s*`)) : [];
  if (parts.length === clipped.length) return parts.map(s => s.trim());
  // Fallback individual se o separador não bateu
  const out = [];
  for (const t of clipped) {
    const one = await googleSingleRaw(t, 'en', 'ja', client);
    out.push(one.rm);
  }
  return out;
}

async function readingBatch(texts) {
  if (!Array.isArray(texts) || !texts.length) return [];
  let lastErr = null;
  try {
    return await ichiRomajiBatch(texts.map(t => t.slice(0, 40)));
  } catch (e) {
    lastErr = e;
  }
  for (const client of ['it', 'gtx']) {
    try {
      return await readingBatchWithClient(texts, client);
    } catch (e) {
      lastErr = e;
    }
  }
  throw lastErr || new Error('reading failed');
}

async function readingLine(text) {
  const [rm] = await readingBatch([text]);
  return { rm: rm || '' };
}

// ---------- Capa do álbum (para extrair as cores do tema) ----------
async function fetchImage(url) {
  if (!/^https:\/\/([\w-]+\.)*(googleusercontent\.com|ggpht\.com|ytimg\.com)\//.test(url)) return null;
  const r = await fetchWithTimeout(url, {}, 8000);
  if (!r.ok) return null;
  const buf = new Uint8Array(await r.arrayBuffer());
  let bin = '';
  for (let i = 0; i < buf.length; i += 0x8000) {
    bin += String.fromCharCode.apply(null, buf.subarray(i, i + 0x8000));
  }
  return 'data:' + (r.headers.get('content-type') || 'image/jpeg') + ';base64,' + btoa(bin);
}

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (!msg) return;
  if (msg.type === 'fetchLyrics') {
    lookup(msg).then(sendResponse).catch(() => sendResponse({ error: true }));
    return true;
  }
  if (msg.type === 'searchLyrics') {
    manualSearch(msg).then(sendResponse).catch(() => sendResponse({ error: true }));
    return true;
  }
  if (msg.type === 'lyricsById') {
    lyricsById(msg.id).then(sendResponse).catch(() => sendResponse(null));
    return true;
  }
  if (msg.type === 'translate') {
    limited(() => translateLine(msg.text, msg.tl, msg.sl, !!msg.wantRm))
      .then(sendResponse)
      .catch(e => sendResponse({ error: String(e) }));
    return true;
  }
  if (msg.type === 'translateBatch') {
    limited(() => translateBatch(msg.texts, msg.tl, msg.sl, !!msg.wantRm))
      .then(items => sendResponse({ items }))
      .catch(e => sendResponse({ error: String(e) }));
    return true;
  }
  if (msg.type === 'reading') {
    limited(() => readingLine(msg.text))
      .then(sendResponse)
      .catch(e => sendResponse({ error: String(e) }));
    return true;
  }
  if (msg.type === 'readingBatch') {
    limited(() => readingBatch(msg.texts))
      .then(items => sendResponse({ items }))
      .catch(e => sendResponse({ error: String(e) }));
    return true;
  }
  if (msg.type === 'jaAnalyzeBatch') {
    limited(() => ichiAnalyzeBatch(msg.lines))
      .then(items => sendResponse({ items }))
      .catch(e => sendResponse({ error: String(e) }));
    return true;
  }
  if (msg.type === 'image') {
    fetchImage(msg.url).then(sendResponse).catch(() => sendResponse(null));
    return true;
  }
});

// Clique no ícone da extensão: mostra/oculta o painel
chrome.action.onClicked.addListener(tab => {
  if (tab && tab.id != null) {
    chrome.tabs.sendMessage(tab.id, { type: 'toggle' }).catch(() => {});
  }
});

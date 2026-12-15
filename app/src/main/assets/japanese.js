// ======================================================================
//  Japonês: conversões locais entre romaji, hiragana e katakana,
//  furigana (leitura sobre os kanji) e contagem de moras (tempo do karaokê).
//  Funciona sem internet; só a leitura dos kanji vem do Google Tradutor.
// ======================================================================
(() => {
  'use strict';

  const KJ = '\\u3400-\\u4dbf\\u4e00-\\u9fff\\uf900-\\ufaff\\u3005\\u3006'; // kanji, 々, 〆
  const KANJI = new RegExp('[' + KJ + ']');
  const RUNS = new RegExp('[' + KJ + ']+|[^' + KJ + ']+', 'g');
  const KANA_ONLY = /^[\u3040-\u30ffー]+$/;

  const toHira = s => (s || '').replace(/[\u30a1-\u30f6]/g, ch => String.fromCharCode(ch.charCodeAt(0) - 0x60));
  const escapeRe = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

  // ---------- Tabelas (geradas) ----------
  const ROWS = {
    '': 'あいうえお', k: 'かきくけこ', g: 'がぎぐげご', s: 'さしすせそ', z: 'ざじずぜぞ',
    t: 'たちつてと', d: 'だぢづでど', n: 'なにぬねの', h: 'はひふへほ', b: 'ばびぶべぼ',
    p: 'ぱぴぷぺぽ', m: 'まみむめも', r: 'らりるれろ'
  };
  const V = 'aiueo';
  const HEP = { si: 'shi', ti: 'chi', tu: 'tsu', hu: 'fu', zi: 'ji', di: 'ji', du: 'zu' };
  const SM = { a: 'ゃ', u: 'ゅ', o: 'ょ' };
  const R2K = {}; // romaji -> hiragana
  const K2R = {}; // hiragana -> romaji (Hepburn)
  const def = (r, k, rev) => {
    if (!(r in R2K)) R2K[r] = k;
    if (rev && !(k in K2R)) K2R[k] = r;
  };

  for (const c in ROWS) {
    for (let i = 0; i < 5; i++) {
      const plain = c + V[i];
      const k = ROWS[c][i];
      const hep = HEP[plain] || plain;
      def(hep, k, true);
      if (hep !== plain) def(plain, k, false);
    }
  }
  def('ya', 'や', true); def('yu', 'ゆ', true); def('yo', 'よ', true);
  def('wa', 'わ', true); def('wo', 'を', true); def('wi', 'うぃ'); def('we', 'うぇ');
  for (const v of 'aou') {
    const sm = SM[v];
    for (const c of 'kgnhbpmr') def(c + 'y' + v, ROWS[c][1] + sm, true);
    def('sh' + v, 'し' + sm, true); def('sy' + v, 'し' + sm);
    def('j' + v, 'じ' + sm, true); def('zy' + v, 'じ' + sm); def('jy' + v, 'じ' + sm);
    def('ch' + v, 'ち' + sm, true); def('ty' + v, 'ち' + sm); def('cy' + v, 'ち' + sm);
    def('dy' + v, 'ぢ' + sm);
  }
  [['she', 'しぇ'], ['je', 'じぇ'], ['che', 'ちぇ'], ['fa', 'ふぁ'], ['fi', 'ふぃ'], ['fe', 'ふぇ'], ['fo', 'ふぉ'],
    ['tsa', 'つぁ'], ['tsi', 'つぃ'], ['tse', 'つぇ'], ['tso', 'つぉ'], ['thi', 'てぃ'], ['dhi', 'でぃ'], ['vu', 'ゔ']]
    .forEach(([r, k]) => def(r, k, true));
  K2R['を'] = 'o';

  const MACRON = { a: 'ā', i: 'ī', u: 'ū', e: 'ē', o: 'ō' };

  // ---------- romaji -> hiragana ----------
  // Aceita o romaji do Google (com macron: ō, ū...). "ō" vira "ou" e "ē" vira "ei",
  // que é o caso mais comum (ex.: kyō = きょう); em palavras como 大きい (ōkii) a leitura pode sair おう.
  function romajiToHira(rm) {
    let s = (rm || '').toLowerCase().normalize('NFC')
      .replace(/ā/g, 'aa').replace(/ī/g, 'ii').replace(/ū/g, 'uu').replace(/ē/g, 'ei').replace(/ō/g, 'ou')
      .replace(/n['’]/g, 'N')
      .replace(/n\s+(?=[aiueoy])/g, 'N')
      .replace(/m(?=[bpm])/g, 'N')
      .replace(/[\s\-.,!?'"’‘、。！？，．…・「」『』（）()~〜]+/g, '');
    if (!s) return null;
    let out = '';
    let i = 0;
    while (i < s.length) {
      const c = s[i];
      if (c === 'N') { out += 'ん'; i++; continue; }
      const nx = s[i + 1];
      if (nx && ((c === nx && /[bcdfghjklmpqrstvwxyz]/.test(c)) || (c === 't' && nx === 'c'))) { out += 'っ'; i++; continue; }
      let m = '';
      for (const len of [3, 2, 1]) {
        const seg = s.substr(i, len);
        if (seg.length === len && R2K[seg]) { m = seg; break; }
      }
      if (m) { out += R2K[m]; i += m.length; continue; }
      if (c === 'n') { out += 'ん'; i++; continue; }
      return null; // letra que não é romaji japonês
    }
    return out;
  }

  // ---------- kana -> romaji ----------
  function kanaToRomaji(str) {
    const s = [...toHira(str)];
    let out = '';
    let gem = false;
    for (let i = 0; i < s.length;) {
      const c = s[i];
      if (c === 'っ') { gem = true; i++; continue; }
      if (c === 'ー') { out = out.replace(/[aiueo]$/, v => MACRON[v]); i++; continue; }
      if (c === 'ん') {
        out += s[i + 1] && /[あいうえおやゆよ]/.test(s[i + 1]) ? "n'" : 'n';
        i++;
        continue;
      }
      let r = null;
      let len = 1;
      if (s[i + 1] && /[ゃゅょぁぃぅぇぉ]/.test(s[i + 1])) {
        r = K2R[c + s[i + 1]];
        if (r) len = 2;
      }
      if (!r) r = K2R[c];
      if (!r) { out += c; i++; gem = false; continue; } // pontuação, letras latinas...
      if (gem) { out += r[0] === 'c' ? 't' : r[0]; gem = false; }
      out += r;
      i += len;
    }
    return out;
  }

  // ---------- furigana ----------
  // token: texto da palavra (ex.: "君の"); rm: romaji do token inteiro (ex.: "kimi no")
  // Devolve [{ t, r }]: r = furigana (vazio quando não precisa, como nas partes em kana).
  function furiParts(token, rm) {
    const reading = romajiToHira(rm);
    if (!reading || !KANJI.test(token)) return null;
    const m = token.match(/^([^\p{L}\p{N}]*)([\s\S]*?)([^\p{L}\p{N}]*)$/u);
    const lead = m[1];
    const core = m[2];
    const tail = m[3];
    const runs = core.match(RUNS) || [];
    let parts = null;
    if (runs.every(r => KANJI.test(r[0]) || KANA_ONLY.test(r))) {
      // alinha: os trechos em kana (okurigana) têm de aparecer iguais na leitura
      const pat = '^' + runs.map(r => (KANJI.test(r[0]) ? '(.+?)' : escapeRe(toHira(r)))).join('') + '$';
      const mm = reading.match(new RegExp(pat));
      if (mm) {
        let g = 1;
        parts = runs.map(r => (KANJI.test(r[0]) ? { t: r, r: mm[g++] } : { t: r, r: '' }));
      }
    }
    if (!parts) parts = [{ t: core, r: reading }];
    return [lead && { t: lead, r: '' }, ...parts, tail && { t: tail, r: '' }].filter(Boolean);
  }

  // Duração relativa de uma leitura em hiragana, em moras (っ pesa menos; ゃゅょ não contam)
  function moraWeight(hira) {
    let n = 0;
    for (const ch of hira) {
      if (/[ぁぃぅぇぉゃゅょゎ]/.test(ch)) continue;
      n += ch === 'っ' ? 0.6 : 1;
    }
    return Math.max(0.5, n);
  }

  const api = { KANJI, toHira, romajiToHira, kanaToRomaji, furiParts, moraWeight };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else globalThis.LSYT_JA = api;
})();

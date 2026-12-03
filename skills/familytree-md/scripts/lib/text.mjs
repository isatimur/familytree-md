// Text helpers: HTML escaping, text direction, dates and lifespans.
// Every piece of user text goes through esc() before it reaches the page.

const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

/** Escape a value for HTML or SVG text and attribute positions. Drops control characters. */
export function esc(value) {
  return String(value ?? '')
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '')
    .replace(/[&<>"']/g, (c) => ESC[c]);
}

const RTL_CHAR = /[\p{Script=Arabic}\p{Script=Hebrew}\p{Script=Syriac}\p{Script=Thaana}\p{Script=Nko}\p{Script=Adlam}]/u;
const LETTER = /\p{L}/u;

/** Direction of the first strong letter: 'rtl', 'ltr', or 'auto' when there is none. */
export function textDir(text) {
  for (const ch of String(text ?? '')) {
    if (RTL_CHAR.test(ch)) return 'rtl';
    if (LETTER.test(ch)) return 'ltr';
  }
  return 'auto';
}

/** True when the text holds any Arabic-script letter. */
export const hasArabic = (text) => /\p{Script=Arabic}/u.test(String(text ?? ''));
export const hasHebrew = (text) => /\p{Script=Hebrew}/u.test(String(text ?? ''));

const RTL_LANGS = new Set(['ar', 'he', 'fa', 'ur', 'ps', 'sd', 'ug', 'yi', 'dv', 'ckb']);

/** Page direction for a BCP 47 language tag. */
export function langDir(lang) {
  return RTL_LANGS.has(String(lang ?? '').toLowerCase().split('-')[0]) ? 'rtl' : 'ltr';
}

/** Length in characters (code points), the way JSON Schema maxLength counts. */
export function charCount(text) {
  return [...String(text ?? '')].length;
}

const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];

/** The year in a free-text date, with a short qualifier: "c. 1890", "bef. 1900", "1931". */
export function shortDate(date) {
  const s = String(date ?? '').trim();
  if (!s) return '';
  const year = s.match(/\d{3,4}/)?.[0];
  if (!year) return s.length <= 12 ? s : '';
  if (/^(abt|about|circa|ca\.?|c\.|est|cal|bet|between|~)/i.test(s)) return `c. ${year}`;
  if (/^(bef|before)/i.test(s)) return `bef. ${year}`;
  if (/^(aft|after)/i.test(s)) return `aft. ${year}`;
  return year;
}

/** A free-text date made readable: GEDCOM "ABT 12 MAY 1931" becomes "about 12 May 1931". */
export function longDate(date) {
  let s = String(date ?? '').trim();
  s = s.replace(/\b(JAN|FEB|MAR|APR|MAY|JUN|JUL|AUG|SEP|OCT|NOV|DEC)\b/g, (m) => m[0] + m.slice(1).toLowerCase());
  s = s
    .replace(/^ABT\b/, 'about')
    .replace(/^EST\b/, 'estimated')
    .replace(/^CAL\b/, 'calculated')
    .replace(/^BEF\b/, 'before')
    .replace(/^AFT\b/, 'after')
    .replace(/^BET\b(.*)\bAND\b/, 'between$1and')
    .replace(/^FROM\b(.*)\bTO\b/, 'from$1to');
  return s;
}

/** The year in a free-text date: "12 MAY 1931" gives 1931. Null when there is none. */
export function yearOf(date) {
  const m = String(date ?? '').match(/\b(\d{3,4})\b/);
  return m ? Number(m[1]) : null;
}

// Text measuring. The engine has no font files, so it estimates widths from
// the character class. The estimates run a little wide on purpose: text that
// fits the estimate fits the real font.
const NARROW = new Set([...'iljtfI.,;:\'!|()[]/ ’–-']);
const WIDE = new Set([...'mwMW@%&']);

/** Estimated advance of one character, in em. */
export function charEm(ch) {
  const c = ch.codePointAt(0);
  if (c <= 0x20) return 0.3;
  if (c >= 0x0300 && c <= 0x036f) return 0; // combining marks
  if (c >= 0x064b && c <= 0x065f) return 0; // Arabic marks
  if (c >= 0x2e80 && c <= 0x9fff) return 1; // CJK
  if (c >= 0xac00 && c <= 0xd7af) return 1; // Hangul
  if (c >= 0xff00 && c <= 0xffef) return 1; // full-width
  if (c >= 0x0600 && c <= 0x06ff) return 0.56; // Arabic
  if (c >= 0x0590 && c <= 0x05ff) return 0.56; // Hebrew
  if (c >= 0x0400 && c <= 0x04ff) return /\p{Lu}/u.test(ch) ? 0.74 : 0.58; // Cyrillic
  if (NARROW.has(ch)) return 0.3;
  if (WIDE.has(ch)) return 0.88;
  if (/\p{Lu}/u.test(ch)) return 0.7;
  if (/\d/.test(ch)) return 0.57;
  return 0.54;
}

/** Estimated width in mm of text at a font size in mm. k widens or narrows for a theme's fonts. */
export function textWidth(text, fs, k = 1) {
  let w = 0;
  for (const ch of String(text ?? '')) w += charEm(ch);
  return w * fs * k;
}

function ellipsize(text, maxW, fs, k) {
  const chars = [...text];
  while (chars.length > 1 && textWidth(chars.join('') + '…', fs, k) > maxW) chars.pop();
  return chars.join('').trimEnd() + '…';
}

/** Split words into n lines so the widest line is as narrow as it can be. */
function splitWords(words, n, fs, k) {
  if (n === 1 || words.length === 1) return [words.join(' ')];
  if (n === 2) {
    let best = null;
    for (let i = 1; i < words.length; i++) {
      const a = words.slice(0, i).join(' ');
      const b = words.slice(i).join(' ');
      const w = Math.max(textWidth(a, fs, k), textWidth(b, fs, k));
      if (!best || w < best.w) best = { w, lines: [a, b] };
    }
    return best.lines;
  }
  const target = textWidth(words.join(' '), fs, k) / n;
  const lines = [];
  let cur = '';
  for (const word of words) {
    const next = cur ? `${cur} ${word}` : word;
    if (cur && textWidth(next, fs, k) > target * 1.12 && lines.length < n - 1) {
      lines.push(cur);
      cur = word;
    } else cur = next;
  }
  lines.push(cur);
  return lines;
}

/**
 * Fit text into maxW with up to maxLines lines. Tries one line, then wraps, then
 * shrinks to minFs, then cuts with an ellipsis. Returns { lines, fs, cut }.
 */
export function fitText(text, { maxW, fs, minFs = fs * 0.72, maxLines = 1, k = 1 }) {
  const clean = String(text ?? '').replace(/\s+/g, ' ').trim();
  if (!clean) return { lines: [], fs, cut: false };
  const words = clean.split(' ');
  if (textWidth(clean, fs, k) <= maxW) return { lines: [clean], fs, cut: false };
  const fits = (lines, f) => lines.every((l) => textWidth(l, f, k) <= maxW);
  for (let n = 1; n <= Math.min(maxLines, words.length); n++) {
    for (let f = fs; f >= minFs - 1e-6; f -= fs * 0.04) {
      if (n === 1 && f < fs * 0.84) break;
      const lines = splitWords(words, n, f, k);
      if (fits(lines, f)) return { lines, fs: Math.round(f * 100) / 100, cut: false };
    }
  }
  const n = Math.min(maxLines, words.length);
  const lines = splitWords(words, n, minFs, k).map((l) => (textWidth(l, minFs, k) > maxW ? ellipsize(l, maxW, minFs, k) : l));
  return { lines, fs: minFs, cut: true };
}

export { MONTHS };

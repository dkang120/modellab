// ModelLab brand system (Dec 2026): one color + one neutral, wordmark, one serif counterpoint.
// Replaces the Investor's Journal skin step. Runs after build_pages.mjs, before cache_bust.mjs.
// The production app is reused as-is; this only changes its skin, on every page build_pages wrote:
//   1. style.css, index.html and tools.js: every color literal is mapped onto the two brand colors.
//      Text colors snap to KILN or OAT (whichever matches their lightness). Fills and strokes follow a
//      lightness ramp between KILN and OAT so charts with several series stay readable.
//   2. Corner radii 6-40px become 2px; pills stay pills.
//   3. brand.css (tokens + component styles) is added on top.
// /journal/ and /prologue/ (old Journal pages) now redirect home.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const OUT = 'dist', SRC = 'source';
export const KILN = '#8F3F24', OAT = '#F3ECE2';

/* ---------- color math (sRGB <-> OKLab) ---------- */
const lin = c => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const gam = c => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);
function toLab([r, g, b]) {
  [r, g, b] = [r, g, b].map(v => lin(v / 255));
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
}
function fromLab([L, A, B]) {
  const l = (L + 0.3963377774 * A + 0.2158037573 * B) ** 3, m = (L - 0.1055613458 * A - 0.0638541728 * B) ** 3, s = (L - 0.0894841775 * A - 1.291485548 * B) ** 3;
  return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s]
    .map(v => Math.round(Math.min(1, Math.max(0, gam(v))) * 255));
}
const parseHex = h => { h = h.replace('#', ''); if (h.length === 3) h = h.split('').map(c => c + c).join(''); return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)); };
const hex = rgb => '#' + rgb.map(v => v.toString(16).padStart(2, '0')).join('').toUpperCase();
const K = toLab(parseHex(KILN)), O = toLab(parseHex(OAT));
// fill/stroke ramp: anything as dark as KILN or darker -> KILN, near-white -> OAT, in between -> a mix of the two
function ramp(rgb) {
  const L = toLab(rgb)[0], t = Math.min(1, Math.max(0, (L - 0.45) / (0.95 - 0.45)));
  return hex(fromLab(K.map((k, i) => k + (O[i] - k) * t)));
}
const snap = rgb => (toLab(rgb)[0] > 0.72 ? OAT : KILN);   // text: only the two colors

const HEXRE = /(?<![\w&-])#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})(?![0-9a-zA-Z_-])/g;
function mapLiteral(text) {
  // text colors first (CSS "color:" and JS ".color=" / "color:'#...'"), then every other literal on the ramp
  text = text.replace(/((?<![\w-])color\s*[:=]\s*['"]?)#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})(?![0-9a-zA-Z_-])/g, (m, pre, h) => pre + snap(parseHex(h)));
  text = text.replace(HEXRE, (m, h, off, s) => {
    const prev = s[off - 1] || '', next = s[off + m.length] || '';
    const quoted = (prev === '"' || prev === "'") && next === prev;
    if (!(/[:\s,(=]/.test(prev) || quoted)) return m;            // URL fragments / ids stay
    if (m.toUpperCase() === KILN || m.toUpperCase() === OAT) return m;
    return ramp(parseHex(h));
  });
  text = text.replace(/rgba\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*,\s*([\d.]+)\s*\)/g, (m, r, g, b, a) => {
    const [R, G, B] = parseHex(toLab([+r, +g, +b])[0] > 0.72 ? OAT : KILN); return `rgba(${R},${G},${B},${a})`;
  });
  return text;
}
// no gradients: any gradient made only of solid color stops becomes one flat color (its darkest stop)
const noGrad = t => t.replace(/linear-gradient\(\s*(?:-?[\d.]+deg|to [a-z ]+)?(?:\s*in oklch)?\s*,?((?:\s*#[0-9A-Fa-f]{3,6}(?:\s+-?[\d.]+%)?\s*,?)+)\)/g, (m, stops) => {
  const cs = stops.match(/#[0-9A-Fa-f]{3,6}/g).map(h => parseHex(h)).sort((a, b) => toLab(a)[0] - toLab(b)[0]);
  const c = hex(cs[0]); return `linear-gradient(${c},${c})`;
});
const remapRadii = css => css.replace(/border-radius:\s*([^;}]+)/g, (m, v) =>
  'border-radius:' + v.replace(/(\d+(?:\.\d+)?)px/g, (x, n) => (+n >= 6 && +n <= 40 ? '2px' : x)));

const read = f => fs.readFileSync(f, 'utf8');

/* ---------- carry over component layout that only lived in the retired Journal skin ----------
   Some pages (text buddy page, quiz reveal, Lab Drop inline form) were laid out in journal.css. Keep
   those rules' structure, drop everything else, then put them through the same color/radius/font mapping. */
const CARRY = /\.(bd-calendar|bd-demo|bd-guides|bd-know|bd-memory|bd-plan-link|bd-qr|bd-start|bd-starters|bd-form-heading|itp|jr-center|jr-fine|jr-h2|jr-link|jr-page-intro|jr-plan|jr-price|jr-sec|jr-sub|ldin|ghost)\b/;
function blocks(css) {  // top-level blocks: [prelude, body]
  const out = []; let i = 0;
  while (i < css.length) {
    const o = css.indexOf('{', i); if (o < 0) break;
    let d = 1, j = o + 1; while (j < css.length && d) { if (css[j] === '{') d++; else if (css[j] === '}') d--; j++; }
    out.push([css.slice(i, o).replace(/\/\*[\s\S]*?\*\//g, '').trim(), css.slice(o + 1, j - 1)]); i = j;
  }
  return out;
}
function carry(css) {
  let keep = '';
  for (const [pre, body] of blocks(css)) {
    if (pre.startsWith('@media')) { const inner = carry(body); if (inner) keep += `${pre}{${inner}}\n`; continue; }
    if (pre.startsWith('@')) continue;
    const sels = pre.split(',').filter(x => CARRY.test(x) && !/jr-boot|\.jb|body\.jr|html\.jr/.test(x));
    if (sels.length) keep += `${sels.join(',')}{${body}}\n`;
  }
  return keep;
}
const carried = remapRadii(noGrad(mapLiteral(carry(read(path.join(SRC, 'journal', 'journal.css'))))))
  .replace(/font-family:[^;}]*/g, 'font-family:var(--k-sans)');
const css = remapRadii(noGrad(mapLiteral(read(path.join(SRC, 'style.css')))));
fs.writeFileSync(path.join(OUT, 'style.css'), css);
fs.writeFileSync(path.join(OUT, 'tools.js'), noGrad(mapLiteral(read(path.join(SRC, 'tools.js')))));
const brandCss = read(path.join(SRC, 'brand', 'brand.css'));
const at = brandCss.indexOf('/* ---------- global restraint');
fs.writeFileSync(path.join(OUT, 'brand.css'), brandCss.slice(0, at) + '/* ---------- carried from journal.css (layout only, recolored) ---------- */\n' + carried + '\n' + brandCss.slice(at));
const v = crypto.createHash('sha1').update(css).update(read(path.join(SRC, 'brand', 'brand.css'))).update(carried).digest('hex').slice(0, 8);

function skin(html) {
  html = noGrad(mapLiteral(html))
    .replace(/<meta name="theme-color" content="[^"]*">/, `<meta name="theme-color" content="${OAT}">`)
    .replace(/<link rel="stylesheet" href="style\.css">/, `<link rel="stylesheet" href="style.css">\n<link rel="stylesheet" href="brand.css?v=${v}">`);
  if (!html.includes('brand.css')) throw new Error('brand.css not injected');
  return html;
}
function htmlFiles(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap(e => {
    const f = path.join(dir, e.name);
    return e.isDirectory() ? htmlFiles(f) : (e.name === 'index.html' ? [f] : []);
  });
}
let n = 0;
for (const f of htmlFiles(OUT)) {
  const h = read(f);
  if (!h.includes('id="view"')) continue;          // standalone share-card / embed pages keep their own styles
  fs.writeFileSync(f, skin(h)); n++;
}
fs.writeFileSync(path.join(OUT, '404.html'), mapLiteral(read(path.join(OUT, '404.html'))).replace(/<meta name="theme-color" content="[^"]*">/, `<meta name="theme-color" content="${OAT}">`));

// Old Investor's Journal pages: send people home (the journal layer is retired)
const redirect = to => `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="robots" content="noindex"><link rel="canonical" href="https://modellab.hidanielkang.com/${to}"><meta http-equiv="refresh" content="0; url=/${to}"><title>ModelLab</title><script>location.replace('/${to}'+location.search+location.hash)</script></head><body style="background:${OAT}"></body></html>`;
for (const r of ['journal', 'prologue']) { fs.mkdirSync(path.join(OUT, r), { recursive: true }); fs.writeFileSync(path.join(OUT, r, 'index.html'), redirect('')); }
console.log(`Brand skin on ${n} pages; /journal/ + /prologue/ redirect home`);

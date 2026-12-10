// Makes the Calm skin the main ModelLab site (Dec 2026). Runs after build_pages.mjs, before cache_bust.mjs.
// Replaces build_journal.mjs (kept in the repo for rollback: swap the line in build.sh back).
// It reuses the production app as-is and only changes its skin, on every page build_pages wrote:
//   1. style.css, index.html and tools.js are copied with the brand purple family remapped to warm neutrals
//      (lightness kept, chroma dropped) so the app reads monochrome like the references. Reds/greens/data colors stay.
//   2. Corner radii 6-40px become 0 (Onibus is square everywhere); pills stay pills.
//   3. calm.css + calm.js are added on top; photos/ is copied.
// /journal/ and /prologue/ (journal-only pages) and the old /journal/<route>/ links redirect so no link breaks.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const OUT = 'dist';
const SRC = 'source';

/* ---------- color math (sRGB <-> OKLCH) ---------- */
const lin = c => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const gam = c => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);
function toOklch([r, g, b]) {
  [r, g, b] = [r, g, b].map(v => lin(v / 255));
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return [L, Math.hypot(A, B), Math.atan2(B, A)];
}
function fromOklch([L, C, H]) {
  const A = C * Math.cos(H), B = C * Math.sin(H);
  const l = (L + 0.3963377774 * A + 0.2158037573 * B) ** 3;
  const m = (L - 0.1055613458 * A - 0.0638541728 * B) ** 3;
  const s = (L - 0.0894841775 * A - 1.291485548 * B) ** 3;
  const rgb = [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s];
  return rgb.map(v => Math.round(Math.min(1, Math.max(0, gam(v))) * 255));
}
const WARM_H = toOklch([248, 246, 244])[2]; // the page's own warm cast (#F8F6F4)
// Purple/violet family (the old brand + buddy color) -> warm neutral of the same lightness. Saturated mid tones go near-black.
function calm(rgb) {
  const [L, C, H] = toOklch(rgb);
  const deg = ((H * 180 / Math.PI) + 360) % 360;
  if (C < 0.04 || deg < 255 || deg > 335) return rgb;            // only the purples move
  const L2 = L > 0.85 ? Math.max(L, 0.93) : L > 0.6 ? L : Math.min(L, 0.22);
  return fromOklch([L2, 0.006, WARM_H]);
}
const hex = rgb => '#' + rgb.map(v => v.toString(16).padStart(2, '0')).join('').toUpperCase();
const parseHex = h => { h = h.replace('#', ''); if (h.length === 3) h = h.split('').map(c => c + c).join(''); return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)); };
function remapColors(text) {
  text = text.replace(/(?<![\w&-])#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})(?![0-9a-zA-Z_-])/g, (m, h, off, s) => {
    const prev = s[off - 1] || '', next = s[off + m.length] || '';
    const quoted = (prev === '"' || prev === "'") && next === prev;
    if (!(/[:\s,(]/.test(prev) || quoted)) return m;                // leave URL fragments / ids alone
    const a = parseHex(h), b = calm(a);
    return a.join() === b.join() ? m : hex(b);
  });
  return text.replace(/rgba\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*,\s*([\d.]+)\s*\)/g, (m, r, g, b, a) => {
    const [R, G, B] = calm([+r, +g, +b]); return `rgba(${R},${G},${B},${a})`;
  });
}
const remapRadii = css => css.replace(/border-radius:\s*([^;}]+)/g, (m, v) =>
  'border-radius:' + v.replace(/(\d+(?:\.\d+)?)px/g, (x, n) => (+n >= 6 && +n <= 40 ? '0' : x)));

/* ---------- build ---------- */
const read = f => fs.readFileSync(f, 'utf8');
const css = remapRadii(remapColors(read(path.join(SRC, 'style.css'))));
fs.writeFileSync(path.join(OUT, 'style.css'), css);
fs.writeFileSync(path.join(OUT, 'tools.js'), remapColors(read(path.join(SRC, 'tools.js'))));
fs.copyFileSync(path.join(SRC, 'calm', 'calm.css'), path.join(OUT, 'calm.css'));
fs.copyFileSync(path.join(SRC, 'calm', 'calm.js'), path.join(OUT, 'calm.js'));
fs.cpSync(path.join(SRC, 'photos'), path.join(OUT, 'photos'), { recursive: true, filter: f => !f.endsWith('.md') });
const v = crypto.createHash('sha1').update(css).update(read(path.join(SRC, 'calm', 'calm.css'))).update(read(path.join(SRC, 'calm', 'calm.js'))).digest('hex').slice(0, 8);

function skin(html) {
  html = remapColors(html)
    .replace(/<meta name="theme-color" content="[^"]*">/, '<meta name="theme-color" content="#F8F6F4">')
    .replace(/<link rel="stylesheet" href="style\.css">/, `<link rel="stylesheet" href="style.css">\n<link rel="preload" href="fonts/instrument-sans-latin-400-normal.woff2" as="font" type="font/woff2" crossorigin>\n<link rel="stylesheet" href="calm.css?v=${v}">`)
    .replace('<body>', '<body class="cm">')
    .replace(/<script src="motion\.js" defer><\/script>/, m => `${m}\n<script src="calm.js?v=${v}"></script>`);
  if (!html.includes('calm.js')) throw new Error('calm.js not injected');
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
  if (!h.includes('id="view"')) continue;          // skip standalone share-card pages
  fs.writeFileSync(f, skin(h)); n++;
}
fs.writeFileSync(path.join(OUT, '404.html'), remapColors(read(path.join(OUT, '404.html'))).replace(/<meta name="theme-color" content="[^"]*">/, '<meta name="theme-color" content="#F8F6F4">'));

// Journal-only pages are gone with the journal skin: redirect them (and the old /journal/<route>/ preview links) so nothing 404s.
const redirect = to => `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="robots" content="noindex"><link rel="canonical" href="https://modellab.hidanielkang.com/${to}"><meta http-equiv="refresh" content="0; url=/${to}"><title>ModelLab</title><script>location.replace('/${to}'+location.search+location.hash)</script></head><body style="background:#F8F6F4"></body></html>`;
const srcIdx = read(path.join(SRC, 'index.html'));
const a = srcIdx.indexOf('var MODELS=[') + 'var MODELS='.length, b = srcIdx.indexOf('\n];', a) + 2;
const MODELS = new Function('return ' + srcIdx.slice(a, b))();
const TOOLS = ['match', 'pain', 'stress', 'implement', 'overlap', 'build', 'goal'];
const old = ['library/', 'compare/', 'tools/', 'about/', 'now/', 'text/', 'sms-terms/', 'privacy/', 'data/']
  .concat(TOOLS.map(t => `tools/${t}/`)).concat(MODELS.map(m => `models/${m.id}/`))
  .concat(MODELS.flatMap(m => ['pain', 'implement'].map(t => `tools/${t}/${m.id}/`)));
for (const p of ['journal', 'prologue']) { fs.rmSync(path.join(OUT, p), { recursive: true, force: true }); fs.mkdirSync(path.join(OUT, p), { recursive: true }); fs.writeFileSync(path.join(OUT, p, 'index.html'), redirect('')); }
for (const r of old) { fs.mkdirSync(path.join(OUT, 'journal', r), { recursive: true }); fs.writeFileSync(path.join(OUT, 'journal', r, 'index.html'), redirect(r)); }
console.log(`Calm skin on ${n} pages; /journal/ + /prologue/ redirect home; ${old.length} old preview links redirect`);

// Simplified site (Dec 2026): only Home, Library (+ model pages), Text Buddy and the legal pages remain.
// Every retired page redirects to the Library, and leaves the sitemap.
const GONE = ['compare/', 'about/', 'now/', 'tools/', 'tools/match/', 'tools/pain/', 'tools/stress/', 'tools/implement/', 'tools/overlap/', 'tools/build/', 'tools/goal/']
  .concat(MODELS.flatMap(m => ['pain', 'implement'].map(t => `tools/${t}/${m.id}/`)));
for (const r of GONE) { fs.mkdirSync(path.join(OUT, r), { recursive: true }); fs.writeFileSync(path.join(OUT, r, 'index.html'), redirect('library/')); }
for (const d of ['now']) { const dir = path.join(OUT, d); for (const sub of fs.existsSync(dir) ? fs.readdirSync(dir, { withFileTypes: true }) : []) if (sub.isDirectory()) fs.writeFileSync(path.join(dir, sub.name, 'index.html'), redirect('library/')); }
const sm = path.join(OUT, 'sitemap.xml');
if (fs.existsSync(sm)) fs.writeFileSync(sm, read(sm).split('\n').filter(l => !/<loc>[^<]*\/(compare|about|now|tools|journal|prologue)\//.test(l)).join('\n'));
console.log(`Retired ${GONE.length} pages (redirect to /library/)`);

// Builds the experimental "Investor's Journal" version into dist/journal/ (noindex, unlinked from production).
// It reuses the production app as-is and only changes its skin:
//   1. style.css, index.html and tools.js are copied with every color literal remapped to the night palette
//      (lightness flipped in OKLCH so contrast relationships are kept; card white -> "car" #161A22).
//   2. Corner radii 6-40px become 4px (Tokyo Metro + MTA sites both measure 4px); pills stay pills.
//   3. Fonts switch to the Helvetica stack both reference sites use.
//   4. journal.css + journal.js are added on top.
// Run after build_pages.mjs (it reads dist/index.html, which already has fresh prices embedded).
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const OUT = 'dist/journal';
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
const NIGHT_L = toOklch([14, 17, 23])[0];          // #0E1117, the page
const SIGNAL_L = toOklch([240, 242, 246])[0];      // #F0F2F6, text (cool, same temperature as night)
const NIGHT_H = toOklch([14, 17, 23])[2];
// Flip lightness into the night range. Saturated colors stay light enough to read on night (>= buddy purple L).
function night(rgb) {
  const [L, C, H] = toOklch(rgb);
  let L2 = NIGHT_L + (1 - L) * (SIGNAL_L - NIGHT_L);
  let C2 = C, H2 = H;
  if (C < 0.03) { C2 = 0.012; H2 = NIGHT_H; }        // neutrals pick up night's blue cast
  else if (C > 0.08 && L > 0.35 && L < 0.8) { L2 = Math.max(L2, 0.78); C2 = Math.min(C, 0.13); } // brand/tool colors: light enough for text on night (APCA Lc >= 60)
  else if (L > 0.85) { C2 = C * 0.6; }               // pastel tints become deep tints
  return fromOklch([L2, C2, H2]);
}
const hex = rgb => '#' + rgb.map(v => v.toString(16).padStart(2, '0')).join('').toUpperCase();
const parseHex = h => { h = h.replace('#', ''); if (h.length === 3) h = h.split('').map(c => c + c).join(''); return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)); };

function remapColors(text, { cssCard = false } = {}) {
  if (cssCard) text = text.replace(/(background(?:-color)?:\s*)#fff(?:fff)?\b/gi, '$1#161A22');  // cards = "car"
  text = text.replace(/(?<![\w&-])#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})(?![0-9a-zA-Z_-])/g, (m, h, off, s) => {
    // leave URL fragments / ids alone: a color is preceded by ':', space, ',', '(' or a quote that closes right after
    const prev = s[off - 1] || '', next = s[off + m.length] || '';
    const quoted = (prev === '"' || prev === "'") && next === prev;
    if (!(/[:\s,(]/.test(prev) || quoted)) return m;
    if (m.toUpperCase() === '#161A22') return m;
    return hex(night(parseHex(h)));
  });
  text = text.replace(/rgba\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*,\s*([\d.]+)\s*\)/g, (m, r, g, b, a) => {
    if (+r < 40 && +g < 40 && +b < 40) return m; // shadows stay black
    const [R, G, B] = night([+r, +g, +b]); return `rgba(${R},${G},${B},${a})`;
  });
  return text;
}
const remapRadii = css => css.replace(/border-radius:\s*([^;}]+)/g, (m, v) =>
  'border-radius:' + v.replace(/(\d+(?:\.\d+)?)px/g, (x, n) => (+n >= 6 && +n <= 40 ? '4px' : x)));

/* ---------- build ---------- */
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });

let css = fs.readFileSync(path.join(SRC, 'style.css'), 'utf8');
css = remapRadii(remapColors(css, { cssCard: true }));
fs.writeFileSync(path.join(OUT, 'style.css'), css);
fs.writeFileSync(path.join(OUT, 'tools.js'), remapColors(fs.readFileSync(path.join(SRC, 'tools.js'), 'utf8')));
for (const f of ['seo.js', 'motion.js']) fs.copyFileSync(path.join(SRC, f), path.join(OUT, f));
fs.cpSync(path.join(SRC, 'fonts'), path.join(OUT, 'fonts'), { recursive: true });
fs.copyFileSync(path.join(SRC, 'journal', 'journal.css'), path.join(OUT, 'journal.css'));
fs.copyFileSync(path.join(SRC, 'journal', 'journal.js'), path.join(OUT, 'journal.js'));

const v = crypto.createHash('sha1').update(css).update(fs.readFileSync(path.join(SRC, 'journal', 'journal.css'))).update(fs.readFileSync(path.join(SRC, 'journal', 'journal.js'))).digest('hex').slice(0, 8);
let html = fs.readFileSync('dist/index.html', 'utf8');
html = remapColors(html);
html = html
  .replace('<base href="./">', '<base href="/journal/">')
  .replace(/<link rel="canonical"[^>]*>\n?/, '')
  .replace('<meta charset="utf-8">', '<meta charset="utf-8">\n<meta name="robots" content="noindex,nofollow">')
  .replace(/<title>[^<]*<\/title>/, '<title>ModelLab · The Investor’s Journal (preview)</title>')
  .replace(/<meta name="theme-color" content="[^"]*">/, '<meta name="theme-color" content="#0E1117">')
  .replace(/<link rel="stylesheet" href="style\.css[^"]*">/, `<link rel="stylesheet" href="style.css?v=${v}">\n<link rel="stylesheet" href="journal.css?v=${v}">`)
  .replace(/<script src="motion\.js[^"]*" defer><\/script>/, m => `${m}\n<script src="journal.js?v=${v}"></script>`)
  .replace(/src="tools\.js[^"]*"/, `src="tools.js?v=${v}"`);
if (!html.includes('journal.js')) throw new Error('journal.js not injected');
if (!html.includes('<base href="/journal/">')) throw new Error('base not rewritten');

// One page per route (same routes as production, plus the two journal pages), so deep links work on GitHub Pages.
const src = fs.readFileSync(path.join(SRC, 'index.html'), 'utf8');
const a = src.indexOf('var MODELS=[') + 'var MODELS='.length, b = src.indexOf('\n];', a) + 2;
const MODELS = new Function('return ' + src.slice(a, b))();
const TOOLS = ['match', 'pain', 'stress', 'implement', 'overlap', 'build', 'goal'];
const routes = ['', 'library/', 'compare/', 'tools/', 'about/', 'now/', 'text/', 'sms-terms/', 'privacy/', 'data/', 'journal/', 'prologue/']
  .concat(TOOLS.map(n => `tools/${n}/`))
  .concat(MODELS.map(m => `models/${m.id}/`))
  .concat(MODELS.flatMap(m => ['pain', 'implement'].map(t => `tools/${t}/${m.id}/`)));
for (const r of routes) {
  fs.mkdirSync(path.join(OUT, r), { recursive: true });
  fs.writeFileSync(path.join(OUT, r, 'index.html'), html);
}
console.log(`Built ${OUT}/ (${routes.length} pages)`);

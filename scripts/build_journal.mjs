// Makes The Investor's Journal the main ModelLab site (Dec 1 2026). Runs after build_pages.mjs, before cache_bust.mjs.
// It reuses the production app as-is and only changes its skin, on every page build_pages wrote:
//   1. style.css, index.html and tools.js are copied with every color literal remapped to the night palette
//      (lightness flipped in OKLCH so contrast relationships are kept; card white -> "car" #161A22).
//   2. Corner radii 6-40px become 4px (Tokyo Metro + MTA sites both measure 4px); pills stay pills.
//   3. Fonts switch to the Helvetica stack both reference sites use.
//   4. journal.css + journal.js are added on top.
// Also writes /journal/ (My Journal) and /prologue/, and turns the old /journal/<route>/ preview links into redirects.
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
const read = f => fs.readFileSync(f, 'utf8');
let css = remapRadii(remapColors(read(path.join(SRC, 'style.css')), { cssCard: true }));
fs.writeFileSync(path.join(OUT, 'style.css'), css);
fs.writeFileSync(path.join(OUT, 'tools.js'), remapColors(read(path.join(SRC, 'tools.js'))));
fs.copyFileSync(path.join(SRC, 'journal', 'journal.css'), path.join(OUT, 'journal.css'));
fs.copyFileSync(path.join(SRC, 'journal', 'journal.js'), path.join(OUT, 'journal.js'));
fs.copyFileSync(path.join(SRC, 'journal', 'metro.js'), path.join(OUT, 'metro.js'));
const v = crypto.createHash('sha1').update(css).update(read(path.join(SRC, 'journal', 'journal.css')))
  .update(read(path.join(SRC, 'journal', 'journal.js'))).update(read(path.join(SRC, 'journal', 'metro.js'))).digest('hex').slice(0, 8);

// Boarding screen (first visit per session): a paper ticket (measured off a JR ticket) dispenses, gets stamped, then doors open.
const dd = (JSON.parse(read('data.json')).spyDrawdown) || {};
const pct = +dd.pct || 0, lvl = pct <= -20 ? 3 : pct <= -10 ? 2 : pct <= -5 ? 1 : 0;
const STATUS = ['NORMAL SERVICE', 'MINOR DELAYS', 'DELAYS', 'SEVERE DELAYS'][lvl];
// Status is real: S&P 500 distance from its high at the last close (data.json, refreshed weekdays).
const ASOF = dd.lastDate ? new Date(dd.lastDate + 'T12:00:00Z').toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' }).toLowerCase() : '';
const DDTXT = pct ? (pct > -0.5 ? 'AT ITS HIGH' : `${pct.toFixed(1).replace('-', '−')}% FROM HIGH`) : 'NO DATA';
// Printed like a real JR ticket: date + serial come from the same last-close date as the S&P row.
const LD = dd.lastDate ? dd.lastDate.split('-') : null;
const TDATE = LD ? `${+LD[1]}.${LD[2].replace(/^0/, '-')} ${LD[0]}` : '';
const TSER = LD ? `No. ${LD[1]}${LD[2]}-J00` : 'No. J00';
const TSTAMP = LD ? `${LD[1]}.${LD[2]}` : '';
const BOOT = `<div id="jr-boot" class="jb${lvl ? ' dip' : ''}">
<div class="jb-doors" aria-hidden="true"><i></i><i></i></div>
<div class="jb-glow" aria-hidden="true"></div>
<div class="jb-slot" aria-hidden="true"><div class="jb-ticket">
<div class="jb-pat">${'MODELLAB '.repeat(150)}</div>
<div class="jb-in">
<p class="jb-top"><b>NEXT TRAIN</b><span>MODELLAB LINE</span></p>
<p class="jb-dest"><small>DESTINATION</small><b>YOUR OWN LINE</b></p>
<p class="jb-row"><span>PLATFORM</span><span>J00</span></p>
<p class="jb-row"><span>STATUS</span><span class="jb-st">${STATUS}</span></p>
<p class="jb-row"><span>S&amp;P 500 · ${ASOF.toUpperCase()}</span><span>${DDTXT}</span></p>
<p class="jb-foot"><span>${TDATE}</span><span>${TSER}</span></p>
</div>
<p class="jb-stamp"><span>ALL</span><em>ABOARD</em><span>${TSTAMP}</span></p>
</div></div>
<button class="jb-skip" type="button">skip intro</button>
</div>
<script>try{var _h=location.hash.replace('#',''),_deep=(_h&&_h!=='home')||location.pathname.split('/').filter(Boolean).length>0;if(_deep||sessionStorage.getItem('ml_boarded')||matchMedia('(prefers-reduced-motion: reduce)').matches)document.getElementById('jr-boot').remove();}catch(e){}</script>`;

function skin(html) {
  html = remapColors(html)
    .replace(/<meta name="theme-color" content="[^"]*">/, '<meta name="theme-color" content="#0E1117">')
    .replace(/<link rel="stylesheet" href="style\.css">/, `<link rel="stylesheet" href="style.css">\n<link rel="stylesheet" href="journal.css?v=${v}">`)
    .replace('<body>', '<body>\n' + BOOT)
    .replace(/<script src="motion\.js" defer><\/script>/, m => `${m}\n<script src="metro.js?v=${v}"></script>\n<script src="journal.js?v=${v}"></script>`);
  if (!html.includes('journal.js')) throw new Error('journal.js not injected');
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
// 404 page is self-contained: night palette too
fs.writeFileSync(path.join(OUT, '404.html'), remapColors(read(path.join(OUT, '404.html')), { cssCard: true }).replace(/<meta name="theme-color" content="[^"]*">/, '<meta name="theme-color" content="#0E1117">'));

// New pages: /prologue/ (indexable) and /journal/ (My Journal, personal, noindex). Old preview links /journal/<route>/ redirect.
const root = read(path.join(OUT, 'index.html'));
const sub = (title, desc, robots) => root.replace('<base href="./">', '<base href="../">')
  .replace(/<title>[^<]*<\/title>/, `<title>${title}</title>`)
  .replace(/<meta name="description" content="[^"]*">/, `<meta name="description" content="${desc}">`)
  .replace(/<link rel="canonical" href="([^"]*)">/, (m, u) => robots ? `<meta name="robots" content="${robots}">` : m.replace(u, u + 'prologue/'));
fs.mkdirSync(path.join(OUT, 'prologue'), { recursive: true });
fs.writeFileSync(path.join(OUT, 'prologue', 'index.html'), sub('Before You Begin | ModelLab', 'There is no perfect portfolio. There is yours. How ModelLab works and why investing is personal.', ''));
fs.rmSync(path.join(OUT, 'journal'), { recursive: true, force: true });
fs.mkdirSync(path.join(OUT, 'journal'), { recursive: true });
fs.writeFileSync(path.join(OUT, 'journal', 'index.html'), sub('My Journal | ModelLab', 'Your investing journal: stops you have visited, your notes and your principles. Saved on your device.', 'noindex,follow'));
const srcIdx = read(path.join(SRC, 'index.html'));
const a = srcIdx.indexOf('var MODELS=[') + 'var MODELS='.length, b = srcIdx.indexOf('\n];', a) + 2;
const MODELS = new Function('return ' + srcIdx.slice(a, b))();
const TOOLS = ['match', 'pain', 'stress', 'implement', 'overlap', 'build', 'goal'];
const old = ['library/', 'compare/', 'tools/', 'about/', 'now/', 'text/', 'sms-terms/', 'privacy/', 'data/', 'prologue/']
  .concat(TOOLS.map(t => `tools/${t}/`)).concat(MODELS.map(m => `models/${m.id}/`))
  .concat(MODELS.flatMap(m => ['pain', 'implement'].map(t => `tools/${t}/${m.id}/`)));
const redirect = to => `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="robots" content="noindex"><link rel="canonical" href="https://modellab.hidanielkang.com/${to}"><meta http-equiv="refresh" content="0; url=/${to}"><title>ModelLab</title><script>location.replace('/${to}'+location.search+location.hash)</script></head><body style="background:#0E1117"></body></html>`;
for (const r of old) { fs.mkdirSync(path.join(OUT, 'journal', r), { recursive: true }); fs.writeFileSync(path.join(OUT, 'journal', r, 'index.html'), redirect(r)); }
// sitemap: add the prologue
const sm = path.join(OUT, 'sitemap.xml');
if (fs.existsSync(sm)) { const x = read(sm); if (!x.includes('/prologue/')) fs.writeFileSync(sm, x.replace('</urlset>', '<url><loc>https://modellab.hidanielkang.com/prologue/</loc></url></urlset>')); }
console.log(`Journal skin on ${n} pages; /journal/ + /prologue/ written; ${old.length} old preview links redirect`);

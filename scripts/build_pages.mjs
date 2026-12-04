// Writes a real page per route (dist/models/value/index.html etc.) with its own title, description,
// canonical URL and readable content, plus sitemap.xml and robots.txt. The app then takes over in the browser.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const SITE = 'https://modellab.hidanielkang.com/';
const template = fs.readFileSync('source/index.html', 'utf8');
const liveData = JSON.parse(fs.readFileSync('data.json', 'utf8'));
const dataLine = `var DATA=${JSON.stringify(liveData)};`;
const src = template.replace(/var DATA=.*?;\nfunction pc/, `${dataLine}\nfunction pc`);
if (src === template) throw new Error('embedded DATA marker not found');
const a = src.indexOf('var MODELS=[') + 'var MODELS='.length, b = src.indexOf('\n];', a) + 2;
const MODELS = new Function('return ' + src.slice(a, b))();
const { seoFor, faqFor } = require(path.resolve('source/seo.js'));
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const TOOLS = ['match', 'pain', 'stress', 'implement', 'overlap', 'build', 'goal'];
const routes = [{ path: '', h: '#home' }].concat([['library', ''], ['compare', ''], ['tools', ''], ['about', ''], ['now', ''], ['text', ''], ['sms-terms', ''], ['privacy', ''], ['data', '']]
  .map(([n]) => ({ path: n + '/', h: '#' + n })))
  .concat(TOOLS.map(n => ({ path: 'tools/' + n + '/', h: '#' + n })))
  .concat(MODELS.map(m => ({ path: 'models/' + m.id + '/', h: '#m-' + m.id })))
  .concat(MODELS.flatMap(m => ['pain', 'implement'].map(t => ({ path: 'tools/' + t + '/' + m.id + '/', h: '#' + t + '/' + m.id, noindex: true }))));
const nav = rel => ['library', 'compare', 'tools', 'about'].map(n => `<a href="${rel}${n}/">${n[0].toUpperCase() + n.slice(1)}</a>`).join(' · ');
function body(r, rel) {
  const s = seoFor(r.h, MODELS);
  const h1 = r.h === '#home' ? 'Your own line: a friend you text about investing' : s.title.replace(/ \| ModelLab$/, '');
  let h = `<div class="wrap page"><p>${nav(rel)}</p><h1>${esc(h1)}</h1><p>${esc(s.desc)}</p>`;
  const m = r.h.startsWith('#m-') && MODELS.find(x => x.id === r.h.slice(3));
  if (m) {
    h += `<h2>The belief</h2><p>${esc(m.belief)}</p><h2>How it works</h2><ol>${m.steps.map(x => `<li>${esc(x)}</li>`).join('')}</ol>`;
    h += `<h2>Example portfolio</h2><ul>${m.hold.map(x => `<li>${esc(x[0])} (${esc(x[1])}): ${x[2]}%</li>`).join('')}</ul>`;
    h += `<h2>Strengths</h2><ul>${m.pros.map(x => `<li>${esc(x)}</li>`).join('')}</ul><h2>Risks and criticisms</h2><ul>${m.cons.map(x => `<li>${esc(x)}</li>`).join('')}</ul>`;
    h += `<p>Works best when: ${esc(m.best)}. Struggles when: ${esc(m.worst)}.</p><p>${esc(m.origin)}</p>`;
    h += `<h2>FAQ</h2>${faqFor(m).map(q => `<h3>${esc(q[0])}</h3><p>${esc(q[1])}</p>`).join('')}`;
  } else if (r.h === '#home') {
    h += `<ul>${MODELS.map(x => `<li><a href="${rel}models/${x.id}/">${esc(x.name)}</a>: ${esc(x.tag)}</li>`).join('')}</ul>`;
    h += `<p>New here? Try <a href="${rel}tools/match/">the investing style quiz</a>, <a href="${rel}now/">Now what?</a>, or <a href="${rel}text/">Text Buddy</a>.</p>`;
  } else if (r.h === '#library') {
    h += `<ul>${MODELS.map(x => `<li><a href="${rel}models/${x.id}/">${esc(x.name)}</a>: ${esc(x.tag)}</li>`).join('')}</ul>`;
  } else if (r.h === '#tools') {
    h += `<ul>${TOOLS.map(n => `<li><a href="${rel}tools/${n}/">${esc(seoFor('#' + n).title.replace(/ \| ModelLab$/, ''))}</a></li>`).join('')}</ul>`;
  }
  return h + `<p>Educational only, not investment advice. Example portfolios are hypothetical.</p></div>`;
}
const TOOLD = { match: 'quiz', pain: 'simulator', stress: 'chart', implement: 'calculator', overlap: 'checker', build: 'backtester', goal: 'simulator' };
function schemaFor(r, url) {
  const ld = [];
  const id = r.h.slice(1).split('/')[0];
  if (r.h === '#home') ld.push({ '@context': 'https://schema.org', '@type': 'WebSite', name: 'ModelLab', url: SITE, description: seoFor('#home').desc, publisher: { '@type': 'Person', name: 'Daniel Kang' } });
  const m = r.h.startsWith('#m-') && MODELS.find(x => x.id === r.h.slice(3));
  if (m) ld.push({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faqFor(m).map(q => ({ '@type': 'Question', name: q[0], acceptedAnswer: { '@type': 'Answer', text: q[1] } })) });
  if (TOOLD[id] && !r.noindex) { const s = seoFor(r.h); ld.push({ '@context': 'https://schema.org', '@type': 'WebApplication', name: s.title.replace(/ \| ModelLab$/, ''), url, description: s.desc, applicationCategory: 'FinanceApplication', operatingSystem: 'Any', isAccessibleForFree: true, offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' } }); }
  return ld.map(o => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`).join('\n');
}
const rep = (html, re, to) => { if (!re.test(html)) throw new Error('template changed: ' + re); return html.replace(re, to); };
for (const r of routes) {
  const rel = '../'.repeat(r.path.split('/').filter(Boolean).length), s = seoFor(r.h, MODELS), url = SITE + r.path;
  let html = src;
  html = rep(html, /<title>[^<]*<\/title>/, `<title>${esc(s.title)}</title>`).replace('<base href="./">', `<base href="${rel || './'}">`);
  html = rep(html, /<meta name="description" content="[^"]*">/, `<meta name="description" content="${esc(s.desc)}">\n<link rel="canonical" href="${url}">\n<meta property="og:title" content="${esc(s.title)}">\n<meta property="og:description" content="${esc(s.desc)}">\n<meta property="og:url" content="${url}">\n<meta property="og:type" content="website">\n<meta property="og:image" content="${SITE}og.png?v=4">\n<meta property="og:image:width" content="1200">\n<meta property="og:image:height" content="630">\n<meta name="twitter:card" content="summary_large_image">\n<meta name="twitter:image" content="${SITE}og.png?v=4">`);
  html = html.replace('</head>', `${schemaFor(r, url)}\n</head>`);
  html = rep(html, /<main id="view"[^>]*><\/main>/, `<main id="view" tabindex="-1">${body(r, rel)}</main>`);
  if (r.noindex) html = html.replace('<link rel="canonical" href="' + url + '">', '<link rel="canonical" href="' + SITE + r.path.split('/').slice(0, 2).join('/') + '/">\n<meta name="robots" content="noindex,follow">');
  const out = path.join('dist', r.path, 'index.html');
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, html);
}

// Embeddable example-portfolio cards: /embed/<model>/ (small, no JS, links back)
const bar = ['#7c4def', '#6a35e0', '#a3a3a8', '#707070', '#d9cbfb', '#38383b', '#dedee2'];
for (const m of MODELS) {
  const rows = m.hold.map((x, i) => `<div class="r"><div class="t"><b>${esc(x[0])}</b><span>${esc(x[1])}</span></div><div class="b"><i style="width:${Math.min(100, x[2] * 1.4)}%;background:${bar[i % bar.length]}"></i></div><div class="w">${x[2]}%</div></div>`).join('');
  const html = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>${esc(m.name)} example portfolio | ModelLab</title>
<style>@font-face{font-family:Inter;src:url(../../fonts/inter-latin-400-normal.woff2) format("woff2");font-weight:400}@font-face{font-family:Inter;src:url(../../fonts/inter-latin-600-normal.woff2) format("woff2");font-weight:600}
*{box-sizing:border-box}body{margin:0;font:14px/1.4 Inter,system-ui,sans-serif;color:#0a0a0a;background:#fff}.c{padding:18px 18px 14px}.k{display:inline-block;background:#7c4def;color:#fff;border-radius:16px;padding:6px 12px;font-size:12px}h1{margin:12px 0 2px;font-size:24px;letter-spacing:-.04em;font-weight:600}.d{color:#666;margin:0 0 14px;font-size:13px}
.r{display:grid;grid-template-columns:96px 1fr 38px;gap:10px;align-items:center;padding:7px 0;border-top:1px solid #e9e9eb}.t b{display:block;font-weight:600}.t span{display:block;color:#666;font-size:11px;line-height:1.2}.b{height:8px;background:#dedee2;border-radius:4px;overflow:hidden}.b i{display:block;height:100%;border-radius:4px}.w{text-align:right;font-weight:600}
.f{display:flex;justify-content:space-between;gap:8px;margin-top:10px;color:#666;font-size:11px}.f a{color:#6a35e0;font-weight:600;text-decoration:none}</style></head>
<body><div class="c"><span class="k">${esc(m.cat)}</span><h1>${esc(m.name)}</h1><p class="d">${esc(m.tag)}</p>${rows}<div class="f"><span>Example only, not advice</span><a href="${SITE}models/${m.id}/" target="_top">View on ModelLab →</a></div></div></body></html>`;
  const out = path.join('dist', 'embed', m.id, 'index.html');
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, html);
}
// home is now generated in the route loop above (canonical, og and a crawlable body)
const urls = routes.filter(r => !r.noindex).map(r => SITE + r.path);
fs.writeFileSync('dist/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(u => `<url><loc>${u}</loc></url>`).join('\n')}\n</urlset>\n`);
fs.writeFileSync('dist/robots.txt', `User-agent: *\nAllow: /\nSitemap: ${SITE}sitemap.xml\n`);
console.log('pages:', routes.length);

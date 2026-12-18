/* ModelLab — "Calm" layer (Dec 2026). Replaces The Investor's Journal skin.
   Sits on top of the production app (index.html + tools.js). Signup, payments, data and analytics stay production code.
   This file rebuilds the homepage, the Library, the model pages and the Text Buddy layout, keeps the legal pages,
   and retires every other page (they redirect to the Library).
   References (measured live Dec 2026, see DESIGN-CALM.md):
   - Onibus Coffee (onibuscoffee.com): home, collection page (Library), product page (model), subscription page (Text Buddy),
     header, announcement bar and footer.
   - Higashiya (higashiya.com) + Koffee Mameya (koffee-mameya.com): the home first screen. */
(function(){
  'use strict';
  var ML = window.ML; if (!ML) return;
  var view = document.getElementById('view'); if (!view) return;
  var esc = ML.esc || function(s){ return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); };
  var BASEP = new URL('.', document.baseURI).pathname;
  try { window.posthog && posthog.register && posthog.register({experience:'calm'}); } catch(e){}

  /* ---------- the text button: opens a text with the LAB keyword when the device can text ---------- */
  function canText(){ return /iPhone|iPad|iPod|Android|Macintosh/i.test(navigator.userAgent || ''); }
  function textHref(){ var t = ML.textIn || {}; return (t.number && canText()) ? 'sms:' + t.number + '?&body=' + encodeURIComponent(t.keyword || 'LAB') : '#text'; }
  function textBtn(label){ var h = textHref(), sms = h.indexOf('sms:') === 0; return '<a class="cm-btn" href="' + h + '"' + (sms ? ' data-textin="1"' : '') + '>' + esc(label) + '<span aria-hidden="true">→</span></a>'; }

  /* ---------- the dated line (Higashiya prints the date + the season; ours prints the date + the market, from real data) ---------- */
  function dateLine(){
    var d = ML.data && ML.data(), dd = d && d.spyDrawdown, pct = dd ? +dd.pct : NaN, when = dd && dd.lastDate;
    var ds = when ? when.replace(/-/g, '.') : '';
    var mk = isNaN(pct) ? '' : (pct > -0.5 ? 's&p 500 at its high' : 's&p 500 ' + pct.toFixed(1).replace('-', '−') + '% from its high');
    return ds && mk ? '<p class="cm-date"><span>' + esc(ds) + '</span><span>' + esc(mk) + '</span></p>' : '';
  }

  /* =========================================================================================
     Home. Copy rule: every line is ModelLab's existing site copy or real data. No new marketing copy.
     ========================================================================================= */
  function first(){
    var still = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    return '<section class="cm-first" aria-label="ModelLab">' +
      '<video class="cm-first-v" ' + (still ? '' : 'autoplay ') + 'muted loop playsinline preload="metadata" poster="photos/hero-plaza.jpg" aria-hidden="true" tabindex="-1"><source src="photos/hero-plaza.mp4" type="video/mp4"></video><span class="cm-first-wash" aria-hidden="true"></span>' + snow() +
      '<div class="cm-first-in">' + dateLine() +
      '<h1 class="cm-quiet">your own investing buddy.<br>just text it.</h1>' +
      '<p class="cm-first-sub">it knows your investor type, remembers your payday, and keeps you calm when the market drops. free.</p>' +
      textBtn('text the buddy') +
      '<a class="cm-link" href="#library">or browse the library</a>' +
      '</div><p class="cm-first-fine">no app · no card · reply STOP anytime · educational only, not investment advice</p></section>';
  }
  // the three example days from the site, first text of each thread, word for word
  var DAY = [
    ['payday.jpg',   'A cup of coffee in morning sun',          '08:02', 'payday',            'payday 👀 still doing $50 this week?'],
    ['drop.jpg',     'Bare branches outside a window',          '12:40', 'the market drops',  'market’s down 6% from the top. pretty normal tbh. you good?'],
    ['question.jpg', 'A hand holding a glass in evening light', '21:15', 'the dumb question', 'not dumb. it’s one thing you buy that holds a bunch of companies at once']
  ];
  function photo(img, alt){ return '<span class="cm-ph"><img src="photos/' + img + '" alt="' + esc(alt) + '" width="900" height="900" loading="lazy" decoding="async"></span>'; }
  function day(){
    return '<section class="cm-sec" aria-labelledby="cm-day-h"><div class="cm-w"><h2 class="cm-h2" id="cm-day-h">one text away from staying invested.</h2>' +
      '<div class="cm-grid cm-grid3">' + DAY.map(function(d){
        return '<article class="cm-tile">' + photo(d[0], d[1]) + '<span class="cm-cap"><span class="cm-cap-t">' + esc(d[2]) + ' · ' + esc(d[3]) + '</span><span class="cm-cap-q">“' + esc(d[4]) + '”</span></span></article>';
      }).join('') + '</div>' +
      '<p class="cm-note">example texts. yours are about your type and your life</p></div></section>';
  }
  // the library row on home: the newest Lab Drop first, then the first models in library order (a rule, not a pick)
  function shelf(){
    var drop = (ML.labDrop || [])[0], picks = [], seen = {};
    if (drop && ML.byId[drop.id]) { picks.push(ML.byId[drop.id]); seen[drop.id] = 1; }
    ML.MODELS.forEach(function(m){ if (picks.length < 4 && !seen[m.id]) picks.push(m); });
    return '<section class="cm-sec" aria-labelledby="cm-lib-h"><div class="cm-w"><h2 class="cm-h2" id="cm-lib-h">the library.</h2>' +
      '<div class="cm-cards">' + picks.map(libCard).join('') + '</div>' +
      '<div class="cm-more"><a class="cm-btn" href="#library">library<span aria-hidden="true">→</span></a></div></div></section>';
  }
  function decorateHome(){
    var wrap = document.createElement('div'); wrap.setAttribute('data-cm', 'home');
    wrap.innerHTML = first() + day() + shelf() + '<div class="cm-price">' + ML.buddyPricing() + '</div>';
    // the questions moved to the bottom of the Text Buddy page (Dec 10), so home is only the screens above
    // pricing screen ends like the others: one action under the content
    var pr = wrap.querySelector('.cm-price .jr-price'); if (pr) pr.insertAdjacentHTML('beforeend', '<div class="cm-more">' + textBtn('text the buddy') + '</div>');
    Array.prototype.slice.call(view.children).forEach(function(el){ el.remove(); });
    view.insertBefore(wrap, view.firstChild);
  }
  // "questions people ask": the site's own FAQ, minus the investor-type question (the quiz is gone)
  function faqSec(){
    if (!ML.faqHtml) return '';
    var box = document.createElement('div'); box.innerHTML = ML.faqHtml();
    box.querySelectorAll('details').forEach(function(d){ var q = d.querySelector('summary'); if (q && /investor type/i.test(q.textContent)) d.remove(); else d.className = 'cm-acc'; });
    return '<section class="cm-sec cm-faq" aria-labelledby="cm-faq-h"><h2 class="cm-h2" id="cm-faq-h">questions people ask</h2><div class="faq">' + box.innerHTML + '</div></section>';
  }

  /* =========================================================================================
     Pages. Two sections left: the Library (Onibus collection page) with each model (Onibus product page),
     and the Text Buddy (Onibus subscription product page). Legal pages stay. Everything else redirects.
     ========================================================================================= */
  var GONE = ['compare','about','match','now','tools','pain','stress','implement','overlap','build','goal','journal','prologue'];
  function goneView(){ setTimeout(function(){ ML.go('#library', true); }, 0); return ''; }
  GONE.forEach(function(r){ ML.routes[r] = {view: goneView}; });

  // monochrome allocation ring (ink, gold, warm greys): the model's "product shot", from its real example weights
  var RING = ['#45413D', '#6E5E3A', '#8C857D', '#B0A89E', '#CFC8BE', '#2A2826', '#9C8A62', '#DDD6CC'];
  function ring(m, size){
    var R = 45, C = 2 * Math.PI * R, cum = 0, tot = m.hold.reduce(function(a, h){ return a + h[2]; }, 0);
    var s = '<svg class="cm-ring" viewBox="0 0 120 120" width="' + size + '" height="' + size + '" role="img" aria-label="Example allocation of ' + esc(m.name) + '"><circle cx="60" cy="60" r="' + R + '" fill="none" stroke="#E2DDD6" stroke-width="22"/>';
    m.hold.forEach(function(h, i){ var len = h[2] / tot * C, d = Math.max(0, len - 1.4); s += '<circle cx="60" cy="60" r="' + R + '" fill="none" stroke="' + RING[i % RING.length] + '" stroke-width="22" stroke-dasharray="' + d.toFixed(2) + ' ' + (C - d).toFixed(2) + '" stroke-dashoffset="' + (-cum).toFixed(2) + '" transform="rotate(-90 60 60)"/>'; cum += len; });
    return s + '</svg>';
  }
  /* the model's "logo": its real long-run line since 1992 (log scale), drawn in ink over a washed crop of the hero
     street, with a dot where it fell the furthest. Same scene as the hero so pages feel continuous. */
  function spark(m, w, h, big){
    var p = ML.histPath ? ML.histPath(m) : null, c = ML.crashStat ? ML.crashStat(m) : null;
    if (!p || p.length < 3) return '<svg class="cm-spark" viewBox="0 0 ' + w + ' ' + h + '" aria-hidden="true"><line x1="0" y1="' + (h - 1) + '" x2="' + w + '" y2="' + (h - 1) + '" stroke="#45413D" stroke-width=".8" opacity=".35"/></svg>';
    var step = Math.max(1, Math.floor(p.length / (big ? 220 : 110))), pts = [], lo = Infinity, hi = -Infinity, i;
    for (i = 0; i < p.length; i += step) pts.push([i, Math.log(p[i])]);
    if (pts[pts.length - 1][0] !== p.length - 1) pts.push([p.length - 1, Math.log(p[p.length - 1])]);
    pts.forEach(function(q){ lo = Math.min(lo, q[1]); hi = Math.max(hi, q[1]); });
    var pad = big ? 10 : 6, X = function(i){ return pad + i / (p.length - 1) * (w - 2 * pad); }, Y = function(v){ return h - pad - (v - lo) / ((hi - lo) || 1) * (h - 2 * pad); };
    var d = pts.map(function(q, k){ return (k ? 'L' : 'M') + X(q[0]).toFixed(1) + ' ' + Y(q[1]).toFixed(1); }).join('');
    var dot = '';
    if (c && c.troughK != null && p[c.troughK]) { var tx = X(c.troughK), ty = Y(Math.log(p[c.troughK])); dot = '<circle cx="' + tx.toFixed(1) + '" cy="' + ty.toFixed(1) + '" r="' + (big ? 3.5 : 2.6) + '" fill="#F8F6F4" stroke="#000" stroke-width="1"/>'; }
    return '<svg class="cm-spark" viewBox="0 0 ' + w + ' ' + h + '" preserveAspectRatio="none" role="img" aria-label="' + esc(m.name) + ', growth since 1992"><path d="' + d + '" fill="none" stroke="#fff" stroke-opacity=".75" stroke-width="' + (big ? 4.5 : 3.6) + '" vector-effect="non-scaling-stroke" stroke-linejoin="round"/><path d="' + d + '" fill="none" stroke="#000" stroke-width="' + (big ? 1.4 : 1.1) + '" vector-effect="non-scaling-stroke" stroke-linejoin="round"/>' + dot + '</svg>';
  }
  // each tile shows a different part of the same washed street scene (like frames on a contact sheet)
  var CROPS = ['0% 40%', '22% 60%', '45% 35%', '68% 55%', '90% 45%', '12% 80%', '58% 75%', '100% 70%', '35% 90%'];
  function crop(i){ return ' style="background-position:' + CROPS[i % CROPS.length] + '"'; }
  // Option A (Dec 10): one soft tint per model family, picked by the family's place in the Library tabs
  var TINTS = ['#DCE3D2', '#EADFCB', '#E6D3C7', '#D5DEE6', '#EFE6C6', '#E8D6D9', '#DAD7D0', '#DDD8E6', '#D3E2DE'];
  function tint(m){ var c = []; ML.MODELS.forEach(function(x){ if (c.indexOf(x.cat) < 0) c.push(x.cat); }); return ' style="background-color:' + TINTS[Math.max(0, c.indexOf(m.cat)) % TINTS.length] + '"'; }
  // washed moving street behind page titles: the hero, carried onto every inner page
  // a little holiday snow over the moving street, December only, off for reduced motion
  function snow(){ var d = new Date(); if (d.getMonth() !== 11 || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches)) return ''; var f = ''; for (var i = 0; i < 28; i++) f += '<i style="left:' + (Math.random() * 100).toFixed(1) + '%;animation-delay:-' + (Math.random() * 14).toFixed(1) + 's;animation-duration:' + (10 + Math.random() * 8).toFixed(1) + 's;--s:' + (2 + Math.random() * 3).toFixed(1) + 'px;--x:' + ((Math.random() - .5) * 60).toFixed(0) + 'px"></i>'; return '<span class="cm-snow" aria-hidden="true">' + f + '</span>'; }
  function band(inner){
    var still = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    return '<div class="cm-band"><video class="cm-first-v" ' + (still ? '' : 'autoplay ') + 'muted loop playsinline preload="metadata" poster="photos/hero-plaza.jpg" aria-hidden="true" tabindex="-1"><source src="photos/hero-plaza.mp4" type="video/mp4"></video><span class="cm-band-wash" aria-hidden="true"></span>' + snow() + '<div class="cm-band-in">' + inner + '</div></div>';
  }
  function isNewest(id){ var d = (ML.labDrop || [])[0]; return d && d.id === id ? d.n : 0; }
  function card(m){
    var n = isNewest(m.id);
    return '<a class="cm-card" href="#m-' + esc(m.id) + '"><span class="cm-card-ph">' + (n ? '<span class="cm-badge">lab drop #' + n + '</span>' : '') + ring(m, 150) +
      '<span class="cm-card-h">' + esc(ML.handle(m)) + '</span></span><span class="cm-card-n">' + esc(m.name) + '</span><span class="cm-card-p">risk ' + m.risk + '/5 · effort ' + m.effort + '/5</span></a>';
  }

  /* ---------- Library ----------
     Onibus collection layout, made investing-friendly: every tile carries what an investor checks first
     (family, horizon, top holdings, risk and effort, past-year change, worst fall since 1992) plus the
     its crash history as a text, in the same words the model pages use. */
  var LIB = {cat: 'All', sort: 'library', view: 'grid'};
  var SORTS = [['library', 'library order'], ['risk', 'lowest risk'], ['effort', 'least effort'], ['name', 'a to z']];
  function cats(){ var c = []; ML.MODELS.forEach(function(m){ if (c.indexOf(m.cat) < 0) c.push(m.cat); }); return c; }
  function pc(v, dp){ return v == null || isNaN(v) ? '—' : (v < 0 ? '−' : (v > 0.005 ? '+' : '')) + Math.abs(v).toFixed(dp == null ? 1 : dp) + '%'; }
  function meter(label, n){ var s = ''; for (var i = 1; i <= 5; i++) s += '<i' + (i <= n ? ' class="on"' : '') + '></i>'; return '<span class="cm-meter" aria-label="' + label + ' ' + n + ' of 5"><span>' + label + '</span><span class="cm-dots" aria-hidden="true">' + s + '</span></span>'; }
  function tops(m, k){ var h = m.hold.slice().sort(function(a, b){ return b[2] - a[2]; }); return h.slice(0, k).map(function(x){ return esc(x[0]) + ' ' + (+x[2]).toFixed(+x[2] % 1 ? 1 : 0); }).join(' · ') + (h.length > k ? ' · +' + (h.length - k) : ''); }
  function y1(m){ var st = ML.modelStats ? ML.modelStats(m) : null; return st ? st.y1 : null; }
  function crash(m){ return ML.crashStat ? ML.crashStat(m) : null; }
  // the crash-history line the site already uses on model pages, in buddy voice (lowercase, no end period)
  function take(c){ return !c ? '' : 'worst fall ' + pc(c.mdd * 100) + ' · ' + (c.recover != null ? 'back to its old high in ' + c.recover + ' months' : 'not back to its old high yet'); }
  function libCard(m, i){
    var n = isNewest(m.id), c = crash(m), idx = ML.MODELS.indexOf(m);
    return '<a class="cm-card cm-lcard" href="#m-' + esc(m.id) + '"><span class="cm-card-ph cm-shot cm-tint"' + tint(m) + '>' +
      '<span class="cm-shot-top"><span class="cm-shot-h">' + esc(ML.handle(m)) + '</span>' + (n ? '<span class="cm-badge">lab drop #' + n + '</span>' : '') + '</span>' +
      spark(m, 300, 150) +
      '<span class="cm-shot-bot"><span>1992</span>' + (c ? '<span>worst fall <b>' + pc(c.mdd * 100) + '</b>' + (c.recover != null ? ' · back in ' + c.recover + ' mo' : '') + '</span>' : '') + '<span>now</span></span></span>' +
      '<span class="cm-card-n">' + esc(m.name) + '</span>' +
      '<span class="cm-card-f">' + esc(m.cat.toLowerCase()) + ' · ' + esc(m.horizon) + '</span>' +
      '<span class="cm-card-t">' + tops(m, 3) + '</span>' +
      '<span class="cm-card-m">' + meter('risk', m.risk) + meter('effort', m.effort) + '</span>' +
      '<span class="cm-card-r"><span>past year <b>' + pc(y1(m)) + '</b></span><span>since 1992 <b>' + (c && c.cagr != null ? pc(c.cagr * 100) + '/yr' : '—') + '</b></span></span></a>';
  }
  function libRow(m){
    var c = crash(m), n = isNewest(m.id);
    return '<tr><th scope="row"><a href="#m-' + esc(m.id) + '">' + esc(m.name) + '</a>' + (n ? ' <span class="cm-new">lab drop #' + n + '</span>' : '') + '<small>' + esc(m.cat.toLowerCase()) + '</small></th>' +
      '<td class="cm-l-hold">' + tops(m, 3) + '</td><td>' + meter('risk', m.risk) + '</td><td>' + meter('effort', m.effort) + '</td><td>' + esc(m.horizon) + '</td>' +
      '<td class="cm-num">' + pc(y1(m)) + '</td><td class="cm-num">' + (c ? pc(c.mdd * 100) : '—') + '</td><td class="cm-num">' + (c && c.recover != null ? c.recover + ' mo' : (c ? 'not yet' : '—')) + '</td></tr>';
  }
  function viewLib(){
    var list = ML.MODELS.filter(function(m){ return LIB.cat === 'All' || m.cat === LIB.cat; }).slice();
    if (LIB.sort === 'risk') list.sort(function(a, b){ return a.risk - b.risk || a.effort - b.effort; });
    if (LIB.sort === 'effort') list.sort(function(a, b){ return a.effort - b.effort || a.risk - b.risk; });
    if (LIB.sort === 'name') list.sort(function(a, b){ return a.name.localeCompare(b.name); });
    var tabs = ['All'].concat(cats()).map(function(c){ return '<button type="button" class="cm-tab" data-cm-cat="' + esc(c) + '" aria-pressed="' + (LIB.cat === c) + '">' + esc(c === 'All' ? 'all' : c.toLowerCase()) + '</button>'; }).join('');
    var sort = '<label class="cm-sort"><span>sort</span><select data-cm-sort aria-label="Sort models">' + SORTS.map(function(o){ return '<option value="' + o[0] + '"' + (LIB.sort === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select></label>';
    var views = '<span class="cm-views" role="group" aria-label="View">' + [['grid', 'grid'], ['list', 'list']].map(function(v){ return '<button type="button" data-cm-view="' + v[0] + '" aria-pressed="' + (LIB.view === v[0]) + '">' + v[1] + '</button>'; }).join('') + '</span>';
    var body = LIB.view === 'list'
      ? '<div class="cm-screen-w"><table class="cm-screen"><thead><tr><th scope="col">model</th><th scope="col">top holdings (% weight)</th><th scope="col">risk</th><th scope="col">effort</th><th scope="col">horizon</th><th scope="col" class="cm-num">past year</th><th scope="col" class="cm-num">worst since 1992</th><th scope="col" class="cm-num">back to high</th></tr></thead><tbody>' + list.map(libRow).join('') + '</tbody></table></div>'
      : '<div class="cm-cards">' + list.map(libCard).join('') + '</div>';
    return band('<h1 class="cm-h1">Library</h1><p class="cm-lede">every investing model, built as an example portfolio. tap one to see what it owns</p>') + '<div class="cm-page" data-cm="library">' +
      '<div class="cm-tabs"><nav class="cm-tabs-l" aria-label="Filter by family">' + tabs + '</nav><div class="cm-tabs-r">' + views + sort + '</div></div>' + body +
      '<p class="cm-fine">Past year: price change of the example weights over the last 12 months. Since 1992 and worst fall: a long-run stand-in for the mix, rebalanced yearly (average yearly change, and its deepest fall from a high). Both are price only, exclude dividends and fees, and are not a backtest or a prediction. Risk and effort are editorial 1–5 scores. Educational only, not investment advice.</p></div>';
  }
  ML.routes.library = {view: viewLib, nav: 'library'};

  /* ---------- Model (product page) ---------- */
  function acc(title, body, open){ return '<details class="cm-acc"' + (open ? ' open' : '') + '><summary>' + esc(title) + '</summary><div class="cm-acc-b">' + body + '</div></details>'; }
  function related(m){
    var same = ML.MODELS.filter(function(x){ return x.id !== m.id && x.cat === m.cat; }), rest = ML.MODELS.filter(function(x){ return x.id !== m.id && x.cat !== m.cat; });
    return same.concat(rest).slice(0, 4);
  }
  function viewModel(id){
    var m = ML.byId[id]; if (!m) return viewLib();
    var n = isNewest(m.id), H = ML.handle(m);
    var specs = [['risk', m.risk + ' / 5'], ['effort', m.effort + ' / 5'], ['horizon', m.horizon]].map(function(s){ return '<div class="cm-spec"><span class="cm-spec-l">' + s[0] + '</span><span class="cm-spec-v">' + esc(s[1]) + '</span></div>'; }).join('');
    var lines = [['Family', m.cat], ['Turnover', m.turnover], ['Works best', m.best], ['Struggles', m.worst], ['Suits', m.suits]].filter(function(x){ return x[1]; })
      .map(function(x){ return esc(x[0]) + ': ' + esc(x[1]); }).join('<br>');
    var steps = '<ol class="cm-steps">' + m.steps.map(function(x){ return '<li>' + esc(x) + '</li>'; }).join('') + '</ol>';
    var take = '<p class="cm-acc-h">why people like it</p><ul>' + m.pros.map(function(x){ return '<li>' + esc(x) + '</li>'; }).join('') + '</ul><p class="cm-acc-h">what can go wrong</p><ul>' + m.cons.map(function(x){ return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>';
    var faqs = (window.faqFor ? window.faqFor(m) : []).map(function(q){ return acc(q[0], '<p>' + esc(q[1]) + '</p>'); }).join('');
    var rows = m.hold.map(function(h, i){ return '<tr><td><i style="background:' + RING[i % RING.length] + '"></i><b>' + esc(h[0]) + '</b><span>' + esc(h[1]) + (h[3] ? ' · ' + esc(h[3]) : '') + '</span></td><td>' + (+h[2]).toFixed(+h[2] % 1 ? 1 : 0) + '%</td></tr>'; }).join('');
    return '<div class="cm-page" data-cm="model"><div class="cm-pd">' +
      '<figure class="cm-pd-media cm-shot cm-tint"' + tint(m) + '><span class="cm-shot-top"><span class="cm-shot-h">' + esc(H) + '</span>' + (n ? '<span class="cm-badge">lab drop #' + n + '</span>' : '') + '</span>' + spark(m, 600, 380, true) +
      '<figcaption class="cm-shot-bot"><span>1992</span><span>growth of the example mix since 1992, log scale · ○ worst fall</span><span>now</span></figcaption></figure>' +
      '<div class="cm-pd-info"><p class="cm-kicker">' + esc(m.cat) + '</p>' + (n ? '<p class="cm-new">new</p>' : '') +
      '<h1 class="cm-pd-h">' + esc(m.name) + '</h1><p class="cm-pd-price">' + esc(H) + '</p>' +
      '<div class="cm-specs">' + specs + '</div>' +
      '<a class="cm-pri" href="#text">text me about ' + esc(H) + '</a>' +
      '<button class="cm-sec-btn" type="button" data-ep="open" data-ep-from="model_button">get the lab drop</button>' +
      '<p class="cm-pd-p">' + esc(m.tag) + ' ' + esc(m.belief) + '</p><p class="cm-pd-rule" aria-hidden="true"></p><p class="cm-pd-p">' + lines + '</p>' +
      '<div class="cm-accs">' + acc('how it works', steps) + acc('the honest take', take) + (m.origin ? acc('where it comes from', '<p>' + esc(m.origin) + '</p>') : '') + '</div></div></div>' +
      '<section class="cm-pd-more"><div class="cm-pd-media2"><div class="cm-hold-ring">' + ring(m, 140) + '</div><table class="cm-hold"><caption>example portfolio</caption><thead><tr><th scope="col">holding</th><th scope="col">weight</th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
      '<div class="cm-pd-text"><p>Hypothetical and for illustration only. Weights add to 100%.' + (m.note ? ' ' + esc(m.note) : '') + '</p><p>' + esc(ML.srcTxt ? ML.srcTxt() : '') + '</p>' + (faqs ? '<div class="cm-accs">' + faqs + '</div>' : '') + '</div></section>' +
      '<section class="cm-related" aria-labelledby="cm-rel-h"><h2 class="cm-h2" id="cm-rel-h">more from the library</h2><div class="cm-cards">' + related(m).map(libCard).join('') + '</div></section></div>';
  }
  ML.MODELS.forEach(function(m){ ML.routes['m-' + m.id] = {view: function(){ return viewModel(m.id); }, nav: 'library'}; });

  /* ---------- Text Buddy: production page and signup flow, laid out as the Onibus subscription page ---------- */
  // Pro opens the real Stripe checkout (same link the buddy texts). A number typed in the form above rides along so Pro lands on it.
  var PRO_LINK = 'https://buy.stripe.com/28E6oG8tq7caaez58Z7bW01';
  document.addEventListener('click', function(e){
    var a = e.target.closest && e.target.closest('[data-cm-pro]'); if (!a) return;
    var f = document.getElementById('bd-ph'), d = f ? f.value.replace(/\D/g, '') : '';
    if (d.length === 10) d = '1' + d;
    if (d.length === 11 && d[0] === '1') { e.preventDefault(); location.href = PRO_LINK + '?client_reference_id=' + d; }
  });
  var INTRO = ['hey! 👋', 'i’m modellab, your investing buddy, right in your texts', 'i learn your type, your payday and your goals, then text you about them 👀'];
  function decorateBuddy(){
    var hero = view.querySelector('.bd-hero'); if (!hero) return;
    var intro = hero.querySelector('.bd-intro'), chat = hero.querySelector('.bd-chat'), h1 = intro && intro.querySelector('h1'), lede = intro && intro.querySelector('p');
    var buddy = hero.querySelector('.buddy'), acts = buddy ? Array.prototype.slice.call(buddy.children).filter(function(el){ return el !== intro && el !== chat; }) : [];
    var start = hero.querySelector('.bd-start'), qr = hero.querySelector('.bd-qr');
    var ex = view.querySelector('.bx-sec'), price = view.querySelector('.jr-price'), know = view.querySelector('.bd-know');
    var page = document.createElement('div'); page.className = 'cm-page'; page.setAttribute('data-cm', 'text');
    var promo = ML.promoOn && ML.promoOn();
    var plans = '<div class="cm-plans"><p class="cm-plans-h">plans</p><ul>' +
      '<li class="cm-plan on"><span class="cm-plan-c" aria-hidden="true"></span><span class="cm-plan-t"><b>Free</b><small>' + (promo ? 'replies free through ' + esc(ML.PROMO_END) : 'up to 4 personal replies a month') + '</small></span><span class="cm-plan-p">$0</span></li>' +
      '<li><a class="cm-plan cm-plan-pro" href="' + PRO_LINK + '" data-cm-pro><span class="cm-plan-c" aria-hidden="true"></span><span class="cm-plan-t"><b>Pro</b><small>up to 100 personal replies a month</small></span><span class="cm-plan-p">$4.99<small>/mo</small></span></a></li></ul></div>';
    page.innerHTML = '<div class="cm-pd"><figure class="cm-pd-media cm-pd-chat"></figure><div class="cm-pd-info"><p class="cm-kicker">Text Buddy</p><h2 class="cm-pd-h"></h2><p class="cm-pd-price">$0 <small>free to start</small></p>' + plans + '<div class="cm-bd-acts"></div><div class="cm-accs cm-bd-know"></div></div></div>' +
      '<section class="cm-pd-more"><div class="cm-pd-media2 cm-bd-ex"></div><div class="cm-pd-text cm-bd-price"></div></section>' + faqSec();
    page.querySelector('.cm-pd-h').innerHTML = h1 ? h1.innerHTML : '';
    // a Messages-style phone screen everyone recognizes: contact header, timestamp, tailed bubbles, the text field
    var media = page.querySelector('.cm-pd-chat'); media.classList.add('cm-shot', 'cm-tint'); media.setAttribute('style', 'background-color:#D5DEE6');
    var now = new Date(), hh = now.getHours() % 12 || 12, mm = ('0' + now.getMinutes()).slice(-2);
    media.innerHTML = '<div class="cm-phone" role="img" aria-label="Example text conversation with the ModelLab buddy">' +
      '<div class="cm-phone-status" aria-hidden="true"><span>' + hh + ':' + mm + '</span><span class="cm-phone-isl"></span><span class="cm-phone-sig"><i></i><i></i><i></i><i></i><b></b></span></div>' +
      '<div class="cm-phone-head"><span class="cm-phone-back" aria-hidden="true">‹</span><span class="cm-phone-av">' + (ML.LOGO || '') + '</span><span class="cm-phone-name">ModelLab buddy <small>›</small></span></div>' +
      '<div class="cm-phone-body"><p class="cm-phone-time">Text Message<br>Today ' + hh + ':' + mm + ' ' + (now.getHours() < 12 ? 'AM' : 'PM') + '</p><div class="cm-phone-thread"></div></div>' +
      '<div class="cm-phone-input" aria-hidden="true"><span class="cm-phone-plus">+</span><span class="cm-phone-field">Text Message</span><span class="cm-phone-send">↑</span></div></div>';
    var thread = media.querySelector('.cm-phone-thread');
    if (chat) thread.appendChild(chat);
    else thread.innerHTML = INTRO.map(function(t){ return '<p class="cm-bub">' + esc(t) + '</p>'; }).join('');
    media.insertAdjacentHTML('beforeend', '<figcaption>your texts, in your messages app</figcaption>');
    var slot = page.querySelector('.cm-bd-acts');
    if (start) { var a = start.querySelector('.bd-start-actions'); if (a) slot.appendChild(a); if (qr) slot.appendChild(qr); }
    else acts.forEach(function(el){ slot.appendChild(el); });
    if (know) { var kn = page.querySelector('.cm-bd-know'); know.querySelectorAll('details').forEach(function(d){ d.className = 'cm-acc'; kn.appendChild(d); }); }
    if (ex) { var h2 = ex.querySelector('h2'); if (h2) h2.className = 'cm-h3'; page.querySelector('.cm-bd-ex').appendChild(ex); }
    if (price) page.querySelector('.cm-bd-price').appendChild(price);
    view.innerHTML = '';
    var b = document.createElement('div'); b.innerHTML = band('<h1 class="cm-h1">Text Buddy</h1><p class="cm-lede">' + esc(lede ? lede.textContent : '') + '</p>'); view.appendChild(b.firstChild);
    view.appendChild(page);
  }

  /* ---------- legal pages (SMS terms, privacy, your data): same page head as the Library ---------- */
  function decorateLegal(){
    var h = view.querySelector('h1'); if (!h || view.querySelector('[data-cm]')) return;
    var wrap = view.querySelector('.wrap') || view;
    var head = document.createElement('header'); head.className = 'cm-phead'; head.setAttribute('data-cm', 'legal');
    var nh = document.createElement('h1'); nh.className = 'cm-h1'; nh.textContent = h.textContent.replace(/\.\s*$/, ''); head.appendChild(nh);
    var sub = h.nextElementSibling && h.nextElementSibling.matches('.sub,p') ? h.nextElementSibling : null;
    if (sub) { var p = document.createElement('p'); p.className = 'cm-lede'; p.textContent = sub.textContent; head.appendChild(p); sub.remove(); }
    var ph = h.closest('.phead'); (ph || h).remove();
    var legal = wrap.querySelector('.legal');
    if (legal) { var body = document.createElement('div'); body.className = 'cm-legal-body'; while (legal.firstChild) body.appendChild(legal.firstChild); legal.appendChild(body); }
    head.innerHTML = ''; var bd = document.createElement('div'); bd.innerHTML = band('<h1 class="cm-h1">' + esc(nh.textContent) + '</h1>' + (sub ? '<p class="cm-lede">' + esc(sub.textContent) + '</p>' : ''));
    head.appendChild(bd.firstChild); head.className = 'cm-legal-head';
    view.insertBefore(head, view.firstChild);
    view.classList.add('cm-legal');
  }

  /* ---------- header, announcement bar, footer (identical on every page) ---------- */
  function header(){
    var top = document.querySelector('header.top'); if (!top || top.getAttribute('data-cm')) return;
    top.setAttribute('data-cm', '1');
    var logo = top.querySelector('.logo');
    top.innerHTML = '<div class="cm-top-in"></div>';
    var inn = top.firstChild; inn.appendChild(logo);
    if (logo.lastChild && logo.lastChild.nodeType === 3) logo.lastChild.textContent = 'ModelLab';
    inn.insertAdjacentHTML('beforeend', '<nav class="cm-nav" aria-label="Primary"><a href="' + BASEP + 'library/" data-nav="library">Library</a><a href="' + BASEP + 'text/" data-nav="text">Text Buddy</a></nav>');
    ownerNotes(inn);
    var msgs = [], d = (ML.labDrop || [])[0], dm = d && ML.byId[d.id];
    if (ML.promoOn && ML.promoOn()) msgs.push('replies are free through ' + esc(ML.PROMO_END) + ' · reply STOP anytime');
    if (dm) msgs.push('<a href="' + BASEP + 'models/' + esc(dm.id) + '/">lab drop #' + d.n + ': ' + esc(dm.name.toLowerCase()) + ' is out →</a>');
    if (!msgs.length) return;
    top.insertAdjacentHTML('beforebegin', '<div class="cm-bar" aria-live="off">' + msgs.map(function(m, i){ return '<p class="cm-bar-m' + (i ? '' : ' on') + '">' + m + '</p>'; }).join('') + '</div>');
    if (msgs.length > 1 && !(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches)) {
      var i = 0; setInterval(function(){ var ps = document.querySelectorAll('.cm-bar-m'); if (!ps.length || document.hidden) return; ps[i].classList.remove('on'); i = (i + 1) % ps.length; ps[i].classList.add('on'); }, 5000);
    }
  }
  /* ---------- owner's notes! (Dec 18, 2026): Daniel's real Robinhood holdings as a handwritten note, top right of the header.
     owner.json is rebuilt every weekday by a Claude scheduled task (scripts/owner_notes.py); percentages only, no dollar amounts. */
  function ownerNotes(inn){
    var box = document.createElement('div'); box.className = 'cm-own';
    box.innerHTML = '<button type="button" class="cm-own-b" aria-expanded="false" aria-controls="cm-own-n">owner\u2019s notes!</button><div class="cm-own-n" id="cm-own-n" role="region" aria-label="Owner\u2019s notes" hidden></div>';
    inn.appendChild(box);
    var btn = box.firstChild, note = box.lastChild;
    function set(open){ note.hidden = !open; btn.setAttribute('aria-expanded', open ? 'true' : 'false'); }
    btn.addEventListener('click', function(e){ e.stopPropagation(); set(note.hidden); });
    document.addEventListener('click', function(e){ if (!box.contains(e.target)) set(false); });
    document.addEventListener('keydown', function(e){ if (e.key === 'Escape' && !note.hidden){ set(false); btn.focus(); } });
    var pct = function(n, sign){ if (n == null || isNaN(n)) return '\u2013'; var a = Math.abs(n).toFixed(1); return sign ? (n > 0 ? '+' : n < 0 ? '\u2212' : '') + a + '%' : a + '%'; };
    var cls = function(n){ return n > 0 ? ' up' : n < 0 ? ' dn' : ''; };
    fetch(BASEP + 'owner.json', {cache: 'no-cache'}).then(function(r){ return r.ok ? r.json() : null; }).then(function(o){
      if (!o || !o.holdings || !o.holdings.length) { box.remove(); return; }
      var dt = new Date(o.asOf + 'T12:00:00'), ds = isNaN(dt) ? esc(o.asOf) : dt.toLocaleDateString('en-US', {month: 'short', day: 'numeric'}).toLowerCase();
      var rows = o.holdings.map(function(h){
        return '<tr><th scope="row">' + esc(h.t) + '</th><td>' + pct(h.w) + '</td><td class="' + cls(h.d).trim() + '">' + pct(h.d, 1) + '</td><td class="' + cls(h.r).trim() + '">' + pct(h.r, 1) + '</td></tr>';
      }).join('');
      if (o.cash != null) rows += '<tr class="cm-own-cash"><th scope="row">cash</th><td>' + pct(o.cash) + '</td><td></td><td></td></tr>';
      note.innerHTML = '<p class="cm-own-h">owner\u2019s notes! <span>' + ds + '</span></p>' +
        '<table class="cm-own-t"><thead><tr><th scope="col"></th><th scope="col">of acct</th><th scope="col">today</th><th scope="col">since buy</th></tr></thead><tbody>' + rows + '</tbody></table>' +
        (o.note ? '<p class="cm-own-x">' + esc(o.note) + '</p>' : '') +
        '<p class="cm-own-f">my real robinhood account, updated each market day. not investment advice.</p>';
    }).catch(function(){ box.remove(); });
  }
  function footer(){
    var f = document.getElementById('foot'); if (!f || f.querySelector('[data-cm]')) return;
    var L = function(h, t){ return '<li><a href="' + BASEP + h + '">' + t + '</a></li>'; };
    var c = cats().map(function(x){ return '<li><a href="' + BASEP + 'library/" data-cm-cat="' + esc(x) + '">' + esc(x.toLowerCase()) + '</a></li>'; }).join('');
    f.innerHTML = '<footer class="cm-foot" data-cm="1"><div class="cm-foot-top"><a class="cm-foot-logo" href="' + BASEP + '" aria-label="ModelLab home">' + (ML.LOGO || '') + '<span>ModelLab</span></a><div><p class="cm-foot-a">a friend you text about investing.</p><p class="cm-foot-b">find an approach that fits you, and stay calm when the market drops.</p></div></div>' +
      '<div class="cm-foot-cols"><div><p class="cm-foot-h">Library</p><ul>' + L('library/', 'all models') + c + '</ul></div>' +
      '<div><p class="cm-foot-h">Text Buddy</p><ul>' + L('text/', 'text the buddy') + L('sms-terms/', 'SMS terms') + '</ul></div>' +
      '<div><p class="cm-foot-h">ModelLab</p><ul><li><a href="https://hidanielkang.com" target="_blank" rel="noopener">made by daniel kang</a></li>' + L('privacy/', 'privacy') + L('data/', 'your data') + '</ul></div></div>' +
      '<div class="cm-foot-bot"><div class="cm-foot-news"><p class="cm-foot-nh">the lab drop</p><p class="cm-foot-nd">one new investing model, explained by email.</p><button type="button" class="cm-foot-in" data-ep="open" data-ep-from="footer"><span>your@email.address</span><span>sign up</span></button></div>' +
      '<p class="cm-foot-legal">' + esc(ML.srcTxt ? ML.srcTxt() : '') + ' Example portfolios are hypothetical. Educational only, not investment advice. Photos: Unsplash.<br>© 2026 ModelLab</p></div></footer>';
  }
  // tab titles: "Page | ModelLab", home "ModelLab | tagline" (the Onibus pattern: "COFFEE | ONIBUS COFFEE")
  var TITLES = {library: 'Library', text: 'Text Buddy', 'sms-terms': 'SMS Terms', privacy: 'Privacy', data: 'Your Data'};
  function title(k){
    if (!k || k === 'home') { document.title = 'ModelLab | your own investing buddy'; return; }
    if (k.indexOf('m-') === 0 && ML.byId[k.slice(2)]) { document.title = ML.byId[k.slice(2)].name + ' | ModelLab'; return; }
    if (TITLES[k]) document.title = TITLES[k] + ' | ModelLab';
  }
  // links into retired pages anywhere in kept content become plain text
  function unlinkGone(root){
    root.querySelectorAll('a[href]').forEach(function(a){
      var p = a.getAttribute('href'); if (/^(https?:|sms:|mailto:)/.test(p)) return;
      p = p.replace(BASEP, '').replace(/^#/, '').split(/[/?#]/)[0];
      if (GONE.indexOf(p) > -1) { var s = document.createElement('span'); s.textContent = a.textContent; a.replaceWith(s); }
    });
  }

  /* ---------- hook: the app replaces #view on every render; decorate right after ---------- */
  var TOOLN = ['match','pain','stress','implement','overlap','build','goal'];
  function toPath(h){ h = (h || '').replace(/^#/, ''); if (!h || h === 'home') return ''; if (h.indexOf('m-') === 0) return 'models/' + h.slice(2) + '/'; var n = h.split('/')[0]; return (TOOLN.indexOf(n) > -1 ? 'tools/' : '') + h.replace(/\/+$/, '') + '/'; }
  function key(){ return (ML.curH() || '').replace(/^#/, '').split('/')[0]; }
  var busy = false;
  function decorate(){
    if (busy) return;
    busy = true;
    try {
      var k = key();
      document.body.classList.add('cm'); header(); footer();
      document.body.setAttribute('data-cm-page', !k || k === 'home' ? 'home' : k.indexOf('m-') === 0 ? 'model' : k);
      document.querySelectorAll('.cm-nav a').forEach(function(a){ a.classList.toggle('on', a.getAttribute('data-nav') === (k.indexOf('m-') === 0 ? 'library' : k)); });
      if (!view.querySelector('[data-cm]')) {
        if (!k || k === 'home') decorateHome();
        else if (k === 'text') decorateBuddy();
        else if (k === 'sms-terms' || k === 'privacy' || k === 'data') decorateLegal();
      }
      unlinkGone(view);
      view.querySelectorAll('a[href^="#"]').forEach(function(a){ var x = a.getAttribute('href'); if (x.length > 1) a.setAttribute('href', BASEP + toPath(x)); });
      title(k);
    } finally { busy = false; }
  }
  // Library filters (tabs + sort, as on the Onibus collection page). Footer family links open the Library filtered.
  document.addEventListener('click', function(e){
    var t = e.target.closest && e.target.closest('[data-cm-cat]'); if (!t) return;
    LIB.cat = t.getAttribute('data-cm-cat');
    if (t.tagName === 'A') { e.preventDefault(); e.stopPropagation(); if (key() === 'library') ML.rerender(); else ML.go('#library'); window.scrollTo(0, 0); }
    else ML.rerender();
  }, true);
  document.addEventListener('change', function(e){ if (e.target.matches && e.target.matches('[data-cm-sort]')) { LIB.sort = e.target.value; ML.rerender(); } });
  document.addEventListener('click', function(e){ var v = e.target.closest && e.target.closest('[data-cm-view]'); if (v) { LIB.view = v.getAttribute('data-cm-view'); ML.rerender(); } });
  document.addEventListener('click', function(e){ var tr = e.target.closest && e.target.closest('.cm-screen tbody tr'); if (tr && !e.target.closest('a')) { var a = tr.querySelector('a'); if (a) a.click(); } });
  /* ---------- Lab Drop email pop-up, in the Calm look (Dec 10) ----------
     The production pop-up keeps doing the signup; this swaps its black ticket art for the newest drop's tinted tile
     and line, and uses copy that already lives on the site (footer + announcement bar) instead of the train wording. */
  function calmPop(){
    var w = document.getElementById('epop'), card = w && w.querySelector('.ep-card'); if (!card || card.__cm) return; card.__cm = 1;
    var d = (ML.labDrop || [])[0], m = d && ML.byId[d.id], c = m && crash(m);
    var art = card.querySelector('.ep-art');
    if (art && m) {
      art.className = 'ep-art cm-ep-art'; art.setAttribute('style', tint(m).replace(/^ style="|"$/g, ''));
      art.innerHTML = '<span class="cm-shot-top"><span class="cm-shot-h">' + esc(ML.handle(m)) + '</span><span class="cm-badge">lab drop #' + d.n + '</span></span>' + spark(m, 400, 300, true) +
        '<span class="cm-ep-cap"><b>' + esc(m.name) + '</b>' + (c ? '<span>worst fall ' + pc(c.mdd * 100) + (c.recover != null ? ' · back in ' + c.recover + ' mo' : '') + '</span>' : '') + '</span>';
    }
    var cp = card.querySelector('.ep-copy'); if (!cp) return;
    var eye = cp.querySelector('.ep-eye'), h = cp.querySelector('h2'), ps = cp.querySelectorAll(':scope>p:not(.ep-eye):not(.ep-note)'), go = cp.querySelector('.ep-go');
    if (cp.querySelector('.ep-f')) {
      if (eye && m) eye.textContent = 'lab drop #' + d.n + ': ' + m.name.toLowerCase() + ' is out';
      if (h) h.textContent = 'the lab drop';
      if (ps[0]) ps[0].textContent = 'one new investing model, explained by email.';
      if (go && !go.disabled) go.textContent = 'sign up';
    } else {
      if (eye) eye.remove();
      if (h) h.textContent = 'you’re on the list';
      if (ps[0]) ps[0].textContent = 'check your inbox for the welcome email.';
    }
    card.classList.add('cm-ep');
  }
  new MutationObserver(function(){ var w = document.getElementById('epop'); if (w && !w.__cmo) { w.__cmo = 1; new MutationObserver(calmPop).observe(w, {childList: true}); calmPop(); } }).observe(document.body, {childList: true});
  if (document.getElementById('epop')) { var w0 = document.getElementById('epop'); w0.__cmo = 1; new MutationObserver(calmPop).observe(w0, {childList: true}); calmPop(); }
  ML.afterRender = function(){ decorate(); };
  new MutationObserver(function(){ if (!view.querySelector('[data-cm]')) decorate(); }).observe(view, {childList: true});
  // the app rendered once before this file loaded: render again so the new routes take over
  if (GONE.indexOf(key()) > -1) ML.go('#library', true); else ML.rerender();
  decorate();
})();


/* ---------- quiet motion (Dec 10) ----------
   Content eases up as it scrolls in, each model's line plots itself left to right, the numbers settle into place,
   the allocation ring sweeps round once, and the Text Buddy phone types its first texts in. One easing, nothing loops.
   Everything is skipped under reduced motion, and nothing is hidden unless this script is running. */
(function(){
  var rm = window.matchMedia ? matchMedia('(prefers-reduced-motion: reduce)') : {matches: false};
  if (rm.matches || !('IntersectionObserver' in window)) return;
  document.documentElement.classList.add('cm-mo');
  var view = document.getElementById('view') || document.querySelector('main') || document.body;
  var SEL = '.cm-h2,.cm-tile,.cm-note,.cm-more,.cm-lcard,.cm-screen tr,.cm-tabs,.cm-pd-media,.cm-pd-info>*,.cm-pd-more>*,.cm-hold,.cm-related .cm-h3,.cm-acc,.cm-legal-body>*,.jr-price>*';
  var NUM = '.cm-card-r b,.cm-shot-bot b,.cm-spec-v,.cm-screen .cm-num,.cm-date span:last-child';
  var io = new IntersectionObserver(function(es){
    es.forEach(function(e){
      if (!e.isIntersecting) return;
      var el = e.target; io.unobserve(el);
      var sib = el.parentNode ? Array.prototype.indexOf.call(el.parentNode.children, el) : 0;
      el.style.transitionDelay = Math.min(sib % 4, 3) * 70 + 'ms';
      requestAnimationFrame(function(){ el.classList.add('cm-in'); });
      el.querySelectorAll(NUM).forEach(count);
      if (el.matches(NUM)) count(el);
      if (el.querySelector('.cm-phone')) typeIn(el.querySelector('.cm-phone'));
    });
  }, {rootMargin: '0px 0px -8% 0px', threshold: 0.08});
  // numbers: count from zero to the real figure, keeping its exact text (sign, decimals, %, /yr, mo)
  function count(el){
    if (el.__cmc) return; el.__cmc = 1;
    var src = el.textContent, m = src.match(/(\d[\d,]*(?:\.\d+)?)(?=%)/) || src.match(/(\d[\d,]*(?:\.\d+)?)/); if (!m) return;
    var target = parseFloat(m[1].replace(/,/g, '')), dec = (m[1].split('.')[1] || '').length, pre = src.slice(0, m.index), post = src.slice(m.index + m[1].length);
    var t0 = performance.now(), D = 900;
    el.style.fontVariantNumeric = 'tabular-nums';
    (function step(now){
      var p = Math.min(1, (now - t0) / D), e = 1 - Math.pow(1 - p, 3);
      el.textContent = pre + (target * e).toFixed(dec) + post;
      if (p < 1) requestAnimationFrame(step); else el.textContent = src;
    })(t0);
  }
  // Text Buddy phone: the first texts arrive one at a time, with the typing dots before each (once per visit)
  var typed = false;
  function typeIn(ph){
    var bubs = ph.querySelectorAll('.cm-bub,.im'); if (typed || !bubs.length) return; typed = true;
    var th = ph.querySelector('.cm-phone-thread');
    bubs.forEach(function(b){ b.classList.add('cm-wait'); });
    var dots = document.createElement('p'); dots.className = 'cm-typing'; dots.setAttribute('aria-hidden', 'true'); dots.innerHTML = '<i></i><i></i><i></i>';
    var i = 0;
    (function next(){
      if (i >= bubs.length) { dots.remove(); return; }
      var b = bubs[i], out = b.classList.contains('out');
      if (!out) { b.parentNode.insertBefore(dots, b); }
      setTimeout(function(){ dots.remove(); b.classList.remove('cm-wait'); b.classList.add('cm-pop'); i++; setTimeout(next, 260); }, out ? 350 : 900);
    })();
    if (th) th.scrollTop = th.scrollHeight;
  }
  function scan(){
    view.querySelectorAll(SEL).forEach(function(el){ if (el.__cmr) return; el.__cmr = 1; el.classList.add('cm-rv'); io.observe(el); });
    document.querySelectorAll('.cm-foot-cols>div').forEach(function(el){ if (el.__cmr) return; el.__cmr = 1; el.classList.add('cm-rv'); io.observe(el); });
    document.querySelectorAll('.cm-date').forEach(function(el){ if (el.__cmr) return; el.__cmr = 1; io.observe(el); });
  }
  // safety net: after any scroll settles, anything at or above the screen is shown, even if a big jump skipped past it
  var st = 0;
  addEventListener('scroll', function(){ clearTimeout(st); st = setTimeout(function(){
    document.querySelectorAll('.cm-rv:not(.cm-in)').forEach(function(el){ if (el.getBoundingClientRect().top < innerHeight) { io.unobserve(el); el.classList.add('cm-in'); el.querySelectorAll(NUM).forEach(count); } });
  }, 150); }, {passive: true});
  new MutationObserver(function(){ requestAnimationFrame(scan); }).observe(view, {childList: true, subtree: true});
  scan();
})();

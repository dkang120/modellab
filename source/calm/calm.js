/* ModelLab — "Calm" layer (Dec 2026). Replaces The Investor's Journal skin.
   Sits on top of the production app (index.html + tools.js) without changing it: every tool, model,
   calculation, signup and analytics call is the production code. This file only rebuilds the homepage.
   References (measured live Dec 9 2026, see DESIGN-CALM.md):
   - Onibus Coffee (onibuscoffee.com): layout. 120px side margins at 1440, tagline above one 1200x624 photo,
     small bold tracked section titles over a hairline, 4-up square tiles with centered captions, outline button.
   - Higashiya (higashiya.com) + Koffee Mameya (koffee-mameya.com): first screen. One full-screen real texture,
     a tiny mark, a dated line, one quiet serif sentence. */
(function(){
  'use strict';
  var ML = window.ML; if (!ML) return;
  var view = document.getElementById('view'); if (!view) return;
  var esc = ML.esc || function(s){ return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); };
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

  /* ---------- home ----------
     Copy rule: every line below is ModelLab's existing site copy (the journal home, the meta description,
     the buddy example texts) or real data (models, Lab Drop, market). No new marketing copy. */
  function first(){
    return '<section class="cm-first" aria-label="ModelLab">' +
      '<div class="cm-first-in">' + dateLine() +
      '<h1 class="cm-quiet">your own investing buddy.<br>just text it.</h1>' +
      '<p class="cm-first-sub">it knows your investor type, remembers your payday, and keeps you calm when the market drops. free.</p>' +
      textBtn('text the buddy') +
      '<a class="cm-link" href="#match">or find your investor type first</a>' +
      '</div><p class="cm-first-fine">no app · no card · reply STOP anytime · educational only, not investment advice</p></section>';
  }
  function lead(){
    return '<section class="cm-lead"><div class="cm-w">' +
      '<div class="cm-tag"><p class="cm-tag-a">a friend you text about investing.</p><p class="cm-tag-b">find an approach that fits you, and stay calm when the market drops.</p></div>' +
      '<figure class="cm-wide"><img src="photos/street.jpg" alt="People walking down a sunny Midtown Manhattan street, shot on film" width="1200" height="624" decoding="async"></figure>' +
      '</div></section>';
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
      '<p class="cm-note">example texts. yours are about your type and your life</p>' +
      '<div class="cm-more">' + textBtn('text the buddy') + '</div></div></section>';
  }
  // the library: the newest Lab Drop first, then the first models in library order (a rule, not a pick)
  function shelf(){
    var drop = (ML.labDrop || [])[0], picks = [], seen = {};
    if (drop && ML.byId[drop.id]) { picks.push({m: ML.byId[drop.id], n: drop.n}); seen[drop.id] = 1; }
    ML.MODELS.forEach(function(m){ if (picks.length < 4 && !seen[m.id]) picks.push({m: m}); });
    return '<section class="cm-sec" aria-labelledby="cm-lib-h"><div class="cm-w"><h2 class="cm-h2" id="cm-lib-h">the library.</h2>' +
      '<div class="cm-grid">' + picks.map(function(p){
        var m = p.m;
        return '<a class="cm-tile" href="#m-' + esc(m.id) + '"><span class="cm-ph cm-model">' + (p.n ? '<span class="cm-badge">lab drop #' + p.n + '</span>' : '') +
          '<span class="cm-model-av">' + ML.av(m, 'xl') + '</span><span class="cm-model-h">' + esc(ML.handle(m)) + '</span></span>' +
          '<span class="cm-cap"><span class="cm-cap-n">' + esc(m.name) + '</span><span class="cm-cap-s">' + esc(m.tag) + '</span><span class="cm-cap-t">' + m.risk + '/5 risk · ' + m.effort + '/5 effort</span></span></a>';
      }).join('') + '</div>' +
      '<div class="cm-more"><a class="cm-btn" href="#library">library<span aria-hidden="true">→</span></a></div></div></section>';
  }
  function credit(){
    return '<p class="cm-credit cm-w">built by <a href="https://hidanielkang.com" target="_blank" rel="noopener">daniel kang</a>, a business marketing student · <a href="#about">how modellab works</a> · photos: <a href="https://unsplash.com" target="_blank" rel="noopener">unsplash</a></p>';
  }
  function decorateHome(){
    var wrap = document.createElement('div'); wrap.setAttribute('data-cm', 'home');
    wrap.innerHTML = first() + lead() + day() + shelf() + '<div class="cm-price">' + ML.buddyPricing() + '</div>';
    var faqEl = view.querySelector('.faq'), faq = faqEl && faqEl.closest('section');
    // keep only the FAQ from the production home; everything else lives on its own page
    Array.prototype.slice.call(view.children).forEach(function(el){ if (el !== faq) el.remove(); });
    view.insertBefore(wrap, view.firstChild);
    if (faq) {
      faq.className = 'cm-sec cm-faq';
      var h = faq.querySelector('h2'); if (h) h.className = 'cm-h2';
      var inner = document.createElement('div'); inner.className = 'cm-w';
      while (faq.firstChild) inner.appendChild(faq.firstChild);
      faq.appendChild(inner); wrap.appendChild(faq);
    }
    var c = document.createElement('div'); c.innerHTML = credit(); wrap.appendChild(c.firstChild);
  }

  /* ---------- hook: the app replaces #view on every render; decorate right after ---------- */
  var BASEP = new URL('.', document.baseURI).pathname, TOOLN = ['match','pain','stress','implement','overlap','build','goal'];
  function toPath(h){ h = (h || '').replace(/^#/, ''); if (!h || h === 'home') return ''; if (h.indexOf('m-') === 0) return 'models/' + h.slice(2) + '/'; var n = h.split('/')[0]; return (TOOLN.indexOf(n) > -1 ? 'tools/' : '') + h.replace(/\/+$/, '') + '/'; }
  var busy = false;
  function decorate(){
    if (busy || view.querySelector('[data-cm]')) return;
    busy = true;
    try {
      document.body.classList.add('cm');
      var h = ML.curH();
      if (h === '#home' || h === '#' || !h) {
        decorateHome();
        view.querySelectorAll('[data-cm] a[href^="#"]').forEach(function(a){ var x = a.getAttribute('href'); if (x.length > 1) a.setAttribute('href', BASEP + toPath(x)); });
      }
    } finally { busy = false; }
  }
  ML.afterRender = function(){ decorate(); };
  new MutationObserver(function(){ decorate(); }).observe(view, {childList: true});
  decorate();
})();

/* ---------- gentle settle (a very slight snap, ported from the journal skin) ----------
   After you stop scrolling, if a section's top edge is within 64px of the top of the screen,
   the page glides that last bit so the section sits clean. Otherwise nothing happens. Off under reduced motion. */
(function(){
  var RANGE = 64, IDLE = 180, DUR = 340;
  var SEL = 'body.cm.home .cm-first, body.cm.home .cm-lead, body.cm.home .cm-sec, body.cm.home .cm-price .jr-price, body.cm.home .site-footer';
  var rm = window.matchMedia ? matchMedia('(prefers-reduced-motion: reduce)') : {matches: false};
  var timer = 0, raf = 0, gliding = false, touching = false;
  function to(y){ try { window.scrollTo({top: y, behavior: 'instant'}); } catch(e){ window.scrollTo(0, y); } }
  function stop(){ if (gliding) { cancelAnimationFrame(raf); gliding = false; } }
  function glide(dy){
    var y0 = window.scrollY, t0 = performance.now(); gliding = true;
    (function step(now){ if (!gliding) return; var p = Math.min(1, (now - t0) / DUR), e = 1 - Math.pow(1 - p, 3); to(y0 + dy * e); if (p < 1) raf = requestAnimationFrame(step); else gliding = false; })(t0);
  }
  function settle(){
    if (rm.matches || touching || gliding || !document.body.classList.contains('home')) return;
    var a = document.activeElement; if (a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) return;
    var y = window.scrollY, maxY = document.documentElement.scrollHeight - innerHeight;
    if (y >= maxY - 2) return;
    var best = Infinity, els = document.querySelectorAll(SEL);
    for (var i = 0; i < els.length; i++) { if (!els[i].offsetParent && els[i].tagName !== 'SECTION') continue; var d = els[i].getBoundingClientRect().top; if (Math.abs(d) < Math.abs(best)) best = d; }
    if (Math.abs(best) > RANGE || Math.abs(best) < 2) return;
    glide(Math.max(-y, Math.min(best, maxY - y)));
  }
  addEventListener('scroll', function(){ if (gliding) return; clearTimeout(timer); timer = setTimeout(settle, IDLE); }, {passive: true});
  addEventListener('wheel', stop, {passive: true});
  addEventListener('keydown', stop);
  addEventListener('touchstart', function(){ touching = true; stop(); clearTimeout(timer); }, {passive: true});
  addEventListener('touchend', function(){ touching = false; clearTimeout(timer); timer = setTimeout(settle, IDLE); }, {passive: true});
})();

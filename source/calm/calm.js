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

  /* ---------- home ---------- */
  function first(){
    return '<section class="cm-first" aria-label="ModelLab">' +
      '<div class="cm-first-in">' + dateLine() +
      '<h1 class="cm-quiet">your money,<br>as a quiet daily ritual.</h1>' +
      '<p class="cm-first-sub">an investing buddy you text. it knows your type, remembers your payday, and keeps you calm when the market drops. free to start.</p>' +
      textBtn('text the buddy') +
      '<a class="cm-link" href="#match">or find your investor type first</a>' +
      '</div><p class="cm-first-fine">no app · no card · reply STOP anytime · educational only, not investment advice</p></section>';
  }
  function lead(){
    return '<section class="cm-lead"><div class="cm-w">' +
      '<div class="cm-tag"><p class="cm-tag-a">investing that fits into your day.</p><p class="cm-tag-b">Connecting you to a plan you can keep.</p></div>' +
      '<figure class="cm-wide"><img src="photos/cafe-window.jpg" alt="A quiet café by the sea, morning light through tall windows" width="1200" height="624" decoding="async"></figure>' +
      '</div></section>';
  }
  // example texts (same three as before + a weekly check-in). all follow SMS_PLAYBOOK: lowercase, no end periods, short
  var DAY = [
    ['payday.jpg',   'A cup of coffee in morning sun',          '08:02', 'payday',              'payday 👀 still doing $50 this week?'],
    ['drop.jpg',     'Bare branches outside a window',          '12:40', 'the market drops',    'market’s down 6% from the top. pretty normal tbh. you good?'],
    ['question.jpg', 'A hand holding a glass in evening light', '21:15', 'the dumb question',   'not dumb. an etf is one thing you buy that holds a bunch of companies. like a playlist'],
    ['checkin.jpg',  'A mug and a book on a table',             'sun 19:30', 'weekly check-in', 'quick check. still on track for the trip fund?']
  ];
  var DOORS = [
    ['quiz.jpg',    'An open notebook and a pen on a desk', '#match',   'find your type',  '2 minutes · free'],
    ['library.jpg', 'A bright café with long tables',       '#library', 'the library',     'every way to invest, explained'],
    ['now.jpg',     'A plant and a coffee by a window',     '#now',     'now what?',       'the market dropped. read this first'],
    ['friends.jpg', 'Two friends talking in a café',        '#text',    'your buddy',      'texts like a friend would']
  ];
  function tile(img, alt, inner, href){
    var open = href ? '<a class="cm-tile" href="' + href + '">' : '<article class="cm-tile">', close = href ? '</a>' : '</article>';
    return open + '<span class="cm-ph"><img src="photos/' + img + '" alt="' + esc(alt) + '" width="900" height="900" loading="lazy" decoding="async"></span>' + inner + close;
  }
  function day(){
    return '<section class="cm-sec" aria-labelledby="cm-day-h"><div class="cm-w"><h2 class="cm-h2" id="cm-day-h">A day with your buddy</h2>' +
      '<div class="cm-grid">' + DAY.map(function(d){
        return tile(d[0], d[1], '<span class="cm-cap"><span class="cm-cap-t">' + esc(d[2]) + ' · ' + esc(d[3]) + '</span><span class="cm-cap-q">“' + esc(d[4]) + '”</span></span>');
      }).join('') + '</div>' +
      '<p class="cm-note">example texts. yours are about your type and your life</p>' +
      '<div class="cm-more">' + textBtn('text the buddy') + '</div></div></section>';
  }
  function doors(){
    return '<section class="cm-sec" aria-labelledby="cm-doors-h"><div class="cm-w"><h2 class="cm-h2" id="cm-doors-h">Start anywhere</h2>' +
      '<div class="cm-grid">' + DOORS.map(function(d){
        return tile(d[0], d[1], '<span class="cm-cap"><span class="cm-cap-n">' + esc(d[3]) + '</span><span class="cm-cap-s">' + esc(d[4]) + '</span></span>', d[2]);
      }).join('') + '</div>' +
      '<div class="cm-more"><a class="cm-btn" href="#match">find my type<span aria-hidden="true">→</span></a></div></div></section>';
  }
  function credit(){
    return '<p class="cm-credit cm-w">photos from <a href="https://unsplash.com" target="_blank" rel="noopener">unsplash</a> · built by <a href="https://hidanielkang.com" target="_blank" rel="noopener">daniel kang</a> · <a href="#about">how modellab works</a></p>';
  }
  function decorateHome(){
    var wrap = document.createElement('div'); wrap.setAttribute('data-cm', 'home');
    wrap.innerHTML = first() + lead() + day() + doors() + '<div class="cm-price">' + ML.buddyPricing() + '</div>';
    var ph = wrap.querySelector('.cm-price h2'); if (ph) ph.textContent = 'Free to start';
    var faqEl = view.querySelector('.faq'), faq = faqEl && faqEl.closest('section');
    // keep only the FAQ from the production home; everything else lives on its own page
    Array.prototype.slice.call(view.children).forEach(function(el){ if (el !== faq) el.remove(); });
    view.insertBefore(wrap, view.firstChild);
    if (faq) {
      faq.className = 'cm-sec cm-faq';
      var h = faq.querySelector('h2'); if (h) { h.className = 'cm-h2'; h.textContent = 'Questions'; }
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

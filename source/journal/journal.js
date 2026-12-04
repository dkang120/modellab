/* ModelLab — The Investor's Journal (experimental /journal/ layer).
   Sits on top of the production app (index.html + tools.js) without changing it:
   every tool, model, calculation, signup and analytics call is the production code.
   This file only adds: the line (chapters as stops), the journal (saved on this device),
   the buddy status bar, chapter bands, reflections, and motion.
   Reference system (measured, see DESIGN-JOURNAL.md):
   - Tokyo Metro station numbering: line letter + 2-digit number in a ring of the line color.
   - Line colors: Tokyo Metro's nine line colors (Wikipedia Module:Adjacent stations/Tokyo Metro).
   - Status grouping: MTA "Service Status" (grouped by status, bullets per group).
   - Status bar: Tokyo Metro "Service Information · Normal service" header strip. */
(function(){
  'use strict';
  var ML = window.ML; if (!ML) return;
  var view = document.getElementById('view'); if (!view) return;
  var KEY = 'ml_journal';
  var REDUCED = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  var esc = ML.esc || function(s){return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');};

  /* ---------- the line: one stop per chapter (colors = Tokyo Metro line colors) ---------- */
  var STOPS = [
    {n:'00', name:'before you begin',          tool:'why investing is personal',      color:'#B5B5AC', ref:'Hibiya',     to:'#prologue',  match:['prologue','about'],
      prompt:'what made you want to start investing?', buddy:'no rush. read this one first'},
    {n:'01', name:'know yourself',             tool:'investor type quiz',             color:'#FF9500', ref:'Ginza',      to:'#match',     match:['match'],
      prompt:'did your type call you out? how?', buddy:'be honest. your type is how i’ll text you'},
    {n:'02', name:'explore the possibilities', tool:'model library',                  color:'#00AC9B', ref:'Namboku',    to:'#library',   match:['library','m-'],
      prompt:'which belief made the most sense to you, and why?', buddy:'read the why before the returns'},
    {n:'03', name:'look beneath the surface',  tool:'compare · overlap checker',      color:'#009BBF', ref:'Tozai',      to:'#compare',   match:['compare','overlap'],
      prompt:'what do you actually own, and why?', buddy:'two funds can hold the same stuff. check it'},
    {n:'04', name:'when things go wrong',      tool:'pain simulator · stress test',   color:'#F62E36', ref:'Marunouchi', to:'#pain',      match:['pain','stress'],
      prompt:'what would you actually do on the worst day?', buddy:'this is the stop people skip. don’t'},
    {n:'05', name:'make it yours',             tool:'build your own · leaderboard',   color:'#C1A470', ref:'Yurakucho',  to:'#build',     match:['build'],
      prompt:'what’s one rule your portfolio has to follow?', buddy:'build it, then stress it at stop 04'},
    {n:'06', name:'take the first step',       tool:'now what? · implement it · goals',color:'#00BB85', ref:'Chiyoda',   to:'#now',       match:['now','implement','goal'],
      prompt:'what’s your first small step this week?', buddy:'small and boring beats big and never'},
    {n:'07', name:'an ongoing conversation',   tool:'text buddy',                     color:'#8F76D6', ref:'Hanzomon',   to:'#text',      match:['text'],
      prompt:'what do you want your buddy to keep you honest about?', buddy:'this is where the line keeps going'}
  ];
  var LETTER = 'J';

  /* ---------- journal storage (this device only) ---------- */
  function load(){ try { var j = JSON.parse(localStorage.getItem(KEY) || 'null'); if (j && typeof j === 'object') return norm(j); } catch(e){} return norm({}); }
  function norm(j){ j.stops = j.stops || {}; j.notes = j.notes || {}; j.principles = Array.isArray(j.principles) ? j.principles : []; return j; }
  function save(j){ try { localStorage.setItem(KEY, JSON.stringify(j)); } catch(e){} }
  function get(k){ try { return localStorage.getItem(k); } catch(e){ return null; } }
  function track(n,p){ try { window.mlTrack && mlTrack(n, p || {}); } catch(e){} }
  try { window.posthog && posthog.register && posthog.register({experience:'journal'}); } catch(e){}

  function stopFor(h){
    h = (h || '').replace(/^#/, '');
    for (var i = 0; i < STOPS.length; i++) {
      var m = STOPS[i].match;
      for (var k = 0; k < m.length; k++) {
        var p = m[k];
        if (p.slice(-1) === '-' ? h.indexOf(p) === 0 : (h === p || h.indexOf(p + '/') === 0)) return STOPS[i];
      }
    }
    return null;
  }
  function today(){ var d = new Date(); return ['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'][d.getMonth()] + ' ' + d.getDate(); }

  /* ---------- pieces ---------- */
  // Tokyo Metro station number: white disc, ring in the line color, letter over number.
  function badge(s, size, visited){
    return '<span class="jr-badge' + (visited ? ' on' : '') + (size ? ' ' + size : '') + '" style="--c:' + s.color + '" aria-hidden="true"><b>' + LETTER + '</b><i>' + s.n + '</i></span>';
  }
  function lineMap(j, cur, big){
    return '<ol class="jr-line' + (big ? ' big' : '') + '" aria-label="The line: chapters in any order">' + STOPS.map(function(s, i){
      var on = !!j.stops[s.n], done = on && !!j.notes[s.n], here = cur && cur.n === s.n, last = i === STOPS.length - 1;
      return '<li class="jr-stop' + (on ? ' on' : '') + (done ? ' done' : '') + (here ? ' here' : '') + (last ? ' end' : '') + '" style="--c:' + s.color + ';--i:' + i + ';--nx:' + (STOPS[i+1] ? STOPS[i+1].color : s.color) + '">' +
        '<a href="' + s.to + '">' + badge(s, big ? 'lg' : '', on) +
        '<span class="jr-sn"><b>' + esc(s.name) + '</b>' + (big ? '<small>' + esc(s.tool) + '</small>' : '') +
        (here ? '<em class="jr-here">you are here</em>' : (on ? '<em class="jr-date">' + esc(j.stops[s.n]) + (done ? ' · written' : '') + '</em>' : '')) + '</span></a></li>';
    }).join('') + '<li class="jr-train-car" aria-hidden="true"></li></ol>' + (big ? legend() : '');
  }
  // MTA live map: solid line = running, dashed = partial, faded = not running
  function legend(){
    return '<p class="jr-legend"><span><i class="lg-done"></i>visited + written</span><span><i class="lg-on"></i>visited</span><span><i class="lg-off"></i>not yet</span></p>';
  }
  // Live train (MTA live map: moving trains say "this is live"). Rides stop to stop and dwells at each.
  var trains = [];
  function runTrains(){
    trains.forEach(function(a){ try { a.cancel(); } catch(e){} }); trains = [];
    if (REDUCED || !Element.prototype.animate) return;
    view.querySelectorAll('.jr-line.big').forEach(function(ol){
      var car = ol.querySelector('.jr-train-car'), badges = ol.querySelectorAll('.jr-stop .jr-badge'); if (!car || badges.length < 2) return;
      var o = ol.getBoundingClientRect(), pts = Array.prototype.map.call(badges, function(b){ var r = b.getBoundingClientRect(); return [r.left + r.width / 2 - o.left, r.top + r.height / 2 - o.top]; });
      var DWELL = 700, MOVE = 900, total = pts.length * DWELL + (pts.length - 1) * MOVE, t = 0, kf = [];
      pts.forEach(function(p){
        var tf = 'translate(' + p[0].toFixed(1) + 'px,' + p[1].toFixed(1) + 'px) translate(-50%,-50%)';
        kf.push({transform: tf, offset: t / total, easing: 'linear'}); t += DWELL;
        kf.push({transform: tf, offset: Math.min(1, t / total), easing: 'cubic-bezier(.45,0,.55,1)'}); t += MOVE;
      });
      car.classList.add('on');
      trains.push(car.animate(kf, {duration: total, iterations: Infinity}));
    });
  }
  var rt; addEventListener('resize', function(){ clearTimeout(rt); rt = setTimeout(runTrains, 200); }, {passive: true});
  // Service notice (MTA "planned work" card): only when the S&P 500 is 5%+ off its high. Points at stop 04.
  function notice(){
    var mk = market(); if (!mk.lv) return '';
    return '<section class="wrap jr-notice-w"><a class="jr-notice" href="#pain" style="--c:#F62E36">' + badge(STOPS[4], 'lg', false) +
      '<span class="jr-notice-t"><span class="jr-eyebrow">service notice · ' + mk.word + '</span><strong>' + esc(mk.src) + '</strong><small>this is what stop 04 is for. feel a drop in the simulator before you decide anything</small></span><span class="jr-arr" aria-hidden="true">→</span></a></section>';
  }
  // Tokyo Metro "Service Information · Normal service" strip, voiced by the buddy.
  // departure-board letters: each character flips in 12ms after the last (decorative copy is aria-hidden; screen readers get plain text)
  function flap(t){
    return '<span class="sr">' + esc(t) + '</span><span class="jr-flap" aria-hidden="true">' + (function(){ var i = 0; return t.split(' ').map(function(w){ return '<span class="w">' + Array.from(w).map(function(ch){ return '<span style="--i:' + (i++) + '">' + esc(ch) + '</span>'; }).join('') + '</span>'; }).join(' '); })() + '</span>';
  }
  function statusBar(s){
    var mk = market();
    var msg = mk.lv ? mk.txt : s ? s.buddy : (buddyIn() ? 'you’re in. texts start soon' : 'quiz first. then i’ll know how to text you');
    return '<div class="jr-status lv' + mk.lv + '"><div class="wrap jr-status-in"><span class="jr-status-k"><span class="jr-dot" aria-hidden="true"></span>buddy status</span>' +
      '<span class="jr-status-v">' + mk.word + '</span><span class="jr-status-m">' + flap(msg) + '</span>' +
      '<a class="jr-status-j" href="#journal" aria-label="My journal, ' + count(load()) + ' of 8 stops"><span class="jr-lbl">my journal · </span>' + count(load()) + '/8</a></div></div>';
  }
  // Market state = the same signal the buddy's dip texts use (data.json spyDrawdown; levels 5/10/20 like scripts/dip_check.py).
  // Status words follow transit service status (MTA / Tokyo Metro): normal service, minor delays, delays, severe delays.
  function market(){
    var d = ML.data && ML.data(), dd = d && d.spyDrawdown, pct = dd ? +dd.pct : 0;
    try { var q = new URLSearchParams(location.search).get('market'); if (q) pct = q === 'calm' ? 0 : -Math.abs(+q); } catch(e){}
    var lv = pct <= -20 ? 20 : pct <= -10 ? 10 : pct <= -5 ? 5 : 0, n = Math.round(Math.abs(pct));
    var txt = {5: 'market’s down ' + n + '% from the top. pretty normal tbh, happens most years. you good?',
               10: 'down ' + n + '% now. this is where people start googling “should i sell” 😅 your plan > the headlines',
               20: 'down ' + n + '%. ngl that’s rough. every model in the library has been here before. still with me?'}[lv];
    return {lv: lv, pct: pct, txt: txt, word: ['normal service', 'minor delays', 'delays', 'severe delays'][[0, 5, 10, 20].indexOf(lv)],
            src: dd ? 'S&P 500 ' + pct.toFixed(1) + '% from its high · ' + (dd.lastDate || '') + ' close' : ''};
  }
  function count(j){ var c = 0; STOPS.forEach(function(s){ if (j.stops[s.n]) c++; }); return c; }
  function buddyIn(){ return get('ml_buddy') === '1'; }
  function band(s, j){
    return '<section class="jr-band" style="--c:' + s.color + '" aria-label="Chapter ' + s.n + '">' +
      '<div class="wrap jr-band-in">' + badge(s, 'lg', true) +
      '<div class="jr-band-t"><p class="jr-eyebrow">chapter ' + s.n + '</p><p class="jr-band-h">' + esc(s.name) + '</p></div>' +
      '<a class="jr-band-j" href="#journal">' + count(j) + '/8 stops</a></div>' +
      '<div class="wrap">' + lineMap(j, s, false) + '</div></section>';
  }
  function tail(s, j){
    var i = STOPS.indexOf(s), nx = STOPS.slice(i + 1).concat(STOPS.slice(0, i)).filter(function(x){ return !j.stops[x.n]; }).slice(0, 2);
    if (!nx.length) nx = [STOPS[(i + 1) % STOPS.length]];
    var note = j.notes[s.n] || '';
    return '<section class="jr-tail" style="--c:' + s.color + '"><div class="wrap jr-tail-in">' +
      '<div class="jr-entry"><p class="jr-eyebrow">journal entry · optional</p>' +
      '<label class="jr-q" for="jr-note-' + s.n + '">' + esc(s.prompt) + '</label>' +
      '<textarea id="jr-note-' + s.n + '" class="jr-ta" rows="3" data-jr-note="' + s.n + '" placeholder="write it down. it stays on this device">' + esc(note) + '</textarea>' +
      '<p class="jr-saved" data-jr-saved="' + s.n + '" aria-live="polite">' + (note ? 'saved to your journal' : '') + '</p></div>' +
      '<div class="jr-next"><p class="jr-eyebrow">next stop</p>' + nx.map(function(x){
        return '<a class="jr-nx" href="' + x.to + '" style="--c:' + x.color + '">' + badge(x, '', false) + '<span><b>' + esc(x.name) + '</b><small>' + esc(x.tool) + '</small></span><span class="jr-arr" aria-hidden="true">→</span></a>';
      }).join('') +
      (s.n !== '07' && !buddyIn() ? '<a class="jr-nx jr-nx-buddy" href="#text" style="--c:#8F76D6">' + badge(STOPS[7], '', false) + '<span><b>take this to your buddy</b><small>texts when it matters. free to start</small></span><span class="jr-arr" aria-hidden="true">→</span></a>' : '') +
      '</div></div></section>';
  }

  /* ---------- new pages ---------- */
  function viewPrologue(){
    var j = load();
    return '<div class="jr-page"><section class="jr-hero sm"><div class="wrap">' +
      '<p class="jr-eyebrow">chapter 00 · before you begin</p>' +
      '<h1 class="jr-h1">there is no perfect portfolio. there is yours.</h1>' +
      '<p class="jr-lede">modellab is an investing journal. you don’t come here to be told what to buy. you come here to figure out how you think about money, risk and waiting, then write it down.</p></div></section>' +
      '<section class="wrap jr-prin"><ol class="jr-rules">' +
      [['investing is personal','your money, your timeline, your stomach for drops. nobody else’s plan fits you by default'],
       ['understanding comes before action','read the why before the returns. a model you understand is one you can stick with'],
       ['there’s no perfect portfolio','every model has bad years. the question is which bad years you can live through'],
       ['curiosity over intimidation','no jargon walls. if something’s confusing, that’s on us, not you'],
       ['conviction comes from experience','try the drop in the simulator before the market tries it on you'],
       ['learning is a practice','come back, change your mind, write it down. the journal keeps up']].map(function(r, i){
        return '<li style="--c:' + STOPS[i + 1].color + '">' + badge(STOPS[i + 1], '', false) + '<div><h2>' + r[0] + '</h2><p>' + r[1] + '</p></div></li>';
      }).join('') + '</ol></section>' +
      '<section class="wrap jr-sec"><h2 class="jr-h2">the line</h2><p class="jr-sub">eight stops. hop on anywhere. every stop you visit is saved in your journal on this device</p>' + lineMap(j, STOPS[0], true) + '</section></div>';
  }
  function viewJournal(){
    var j = load(), mt = get('ml_match'), m = mt && ML.byId[mt], cmp = [], goals = [];
    try { cmp = (JSON.parse(get('ml_cmp') || '[]') || []).filter(function(id){ return ML.byId[id]; }); } catch(e){}
    try { goals = JSON.parse(get('ml_goals') || '[]') || []; } catch(e){}
    var on = STOPS.filter(function(s){ return j.stops[s.n]; }), off = STOPS.filter(function(s){ return !j.stops[s.n]; });
    var notes = STOPS.filter(function(s){ return j.notes[s.n]; });
    function group(t, xs){ return '<div class="jr-grp"><h3>' + t + '</h3>' + (xs.length ? '<ul>' + xs.map(function(s){ return '<li><a href="' + s.to + '" aria-label="Stop ' + s.n + ', ' + esc(s.name) + '">' + badge(s, '', !!j.stops[s.n]) + '</a></li>'; }).join('') + '</ul>' : '<p class="jr-mute">none yet</p>') + '</div>'; }
    return '<div class="jr-page"><section class="jr-hero sm"><div class="wrap">' +
      '<p class="jr-eyebrow">your journal · saved on this device</p><h1 class="jr-h1">' + (on.length ? 'you’ve ridden ' + on.length + ' of 8 stops.' : 'your line starts here.') + '</h1>' +
      '<p class="jr-lede">everything here stays in this browser. nothing is sent anywhere unless you send it.</p></div></section>' +
      '<section class="wrap jr-sec"><h2 class="jr-h2">stop status</h2><div class="jr-grps">' + group('visited', on) + group('not yet', off) + '</div>' + lineMap(j, null, true) + '</section>' +
      '<section class="wrap jr-sec jr-cards">' +
        card('your match', m ? '<a href="#m-' + m.id + '">' + esc(m.name) + '</a><small>' + esc(m.tag || '') + '</small>' : '<span class="jr-mute">take the quiz to fill this in</span>', '#match', STOPS[1]) +
        card('on your compare board', cmp.length ? cmp.map(function(id){ return '<a href="#m-' + id + '">' + esc(ML.byId[id].name) + '</a>'; }).join('') : '<span class="jr-mute">nothing yet</span>', '#compare', STOPS[3]) +
        card('goals you saved', goals.length ? '<b>' + goals.length + '</b><small>in the goal simulator</small>' : '<span class="jr-mute">none yet</span>', '#goal', STOPS[6]) +
        card('your buddy', buddyIn() ? '<b>texting you</b><small>reply STOP anytime</small>' : '<a href="#text">not on board yet</a><small>free to start</small>', '#text', STOPS[7]) +
      '</section>' +
      '<section class="wrap jr-sec"><h2 class="jr-h2">my investing principles</h2><p class="jr-sub">rules you write for yourself. keep them short</p>' +
        '<ol class="jr-pl">' + j.principles.map(function(p, i){ return '<li><span>' + esc(p) + '</span><button type="button" class="jr-x" data-jr-delp="' + i + '" aria-label="Remove principle ' + (i + 1) + '">remove</button></li>'; }).join('') + '</ol>' +
        '<form class="jr-addp" data-jr-addp="1"><label class="sr" for="jr-p">New principle</label><input id="jr-p" maxlength="140" placeholder="e.g. i don’t sell in a drop" autocomplete="off"><button type="submit">add</button></form></section>' +
      '<section class="wrap jr-sec"><h2 class="jr-h2">entries</h2>' + (notes.length ? notes.map(function(s){
        return '<div class="jr-note" style="--c:' + s.color + '">' + badge(s, '', true) + '<div><p class="jr-eyebrow">' + esc(s.name) + '</p><label class="jr-q" for="jr-note-' + s.n + '">' + esc(s.prompt) + '</label><textarea id="jr-note-' + s.n + '" class="jr-ta" rows="2" data-jr-note="' + s.n + '">' + esc(j.notes[s.n]) + '</textarea><p class="jr-saved" data-jr-saved="' + s.n + '" aria-live="polite"></p></div></div>';
      }).join('') : '<p class="jr-mute">every chapter ends with one question. answers land here</p>') + '</section>' +
      '<section class="wrap jr-sec jr-tools"><button type="button" class="jr-btn" data-jr-copy="1">copy my journal</button><button type="button" class="jr-btn" data-jr-dl="1">download as text</button><button type="button" class="jr-btn ghost" data-jr-clear="1">clear journal</button><p class="jr-saved" data-jr-msg="1" aria-live="polite"></p>' +
      '<p class="jr-mute">educational only, not investment advice.</p></section></div>';
  }
  function card(t, body, href, s){ return '<div class="jr-card" style="--c:' + s.color + '"><p class="jr-eyebrow">' + badge(s, 'sm', true) + t + '</p><div class="jr-cb">' + body + '</div><a class="jr-more" href="' + href + '">open stop ' + s.n + ' →</a></div>'; }
  function journalText(){
    var j = load(), out = ['MODELLAB — MY INVESTOR’S JOURNAL', ''];
    STOPS.forEach(function(s){ out.push(LETTER + s.n + ' ' + s.name.toUpperCase() + (j.stops[s.n] ? '  (visited ' + j.stops[s.n] + ')' : '')); if (j.notes[s.n]) out.push('  ' + s.prompt, '  > ' + j.notes[s.n]); });
    if (j.principles.length) { out.push('', 'MY PRINCIPLES'); j.principles.forEach(function(p, i){ out.push((i + 1) + '. ' + p); }); }
    out.push('', 'educational only, not investment advice');
    return out.join('\n');
  }
  ML.routes.prologue = {view: viewPrologue};
  ML.routes.journal = {view: viewJournal, nav: 'journal'};

  /* ---------- home: text-first, Pally-clear. hero -> a day of texts -> what it costs -> faq -> your move ---------- */
  // The main button opens a text to the buddy with the signup keyword typed in, when ML.textIn.number is set
  // (Klaviyo's LAB keyword handles consent + the confirmation text). Until then it goes to the #text signup page.
  function canText(){ return /iPhone|iPad|iPod|Android|Macintosh/i.test(navigator.userAgent || ''); } // Windows/Linux can't open a text: send them to the signup page
  function textHref(){ var t = ML.textIn || {}; return (t.number && canText()) ? 'sms:' + t.number + '?&body=' + encodeURIComponent(t.keyword || 'LAB') : '#text'; }
  function textBtn(label){ var h = textHref(), sms = h.indexOf('sms:') === 0; return '<a class="jr-btn pri jr-textbtn" href="' + h + '"' + (sms ? ' data-textin="1"' : '') + '>' + label + '</a>'; }
  function homeHero(){
    return '<section class="jr-hero jr-hero-ride jr-hero-c"><canvas class="jr-tunnel" aria-hidden="true"></canvas><div class="jr-scrim" aria-hidden="true"></div><div class="wrap jr-hc">' +
      '<h1 class="jr-h1 jr-mega">your own investing buddy. <span>just text it.</span></h1>' +
      '<p class="jr-lede">it knows your investor type, remembers your payday, and keeps you calm when the market drops. <b>free.</b></p>' +
      '<div class="jr-cta">' + textBtn('text the buddy') + '</div>' +
      '<a class="jr-link jr-alt" href="#match">or find your investor type first</a>' +
      '<p class="jr-fine">no app · no card · reply STOP anytime · educational only, not investment advice</p>' +
      '</div></section>';
  }
  var DAY = [
    ['08:02', 'payday', 'still doing $50?', [['in','payday 👀 still doing $50 this week?'],['out','ya just did it'],['in','that’s 6 paydays in a row. streak 🔥']]],
    ['12:40', 'the market drops', 'you good?', [['in','market’s down 6% from the top. pretty normal tbh. you good?'],['out','kinda want to sell everything'],['in','pause first. you said this money is for 5+ years out. your plan > the headlines'],['out','ok holding 🔒']]],
    ['21:15', 'the dumb question', 'what even is an etf', [['out','ok dumb q what even is an etf'],['in','not dumb. it’s one thing you buy that holds a bunch of companies at once'],['in','like a playlist instead of one song'],['out','ohhh ok']]]
  ];
  function dayHtml(){
    return '<section class="wrap jr-sec jr-day" aria-labelledby="jr-day-h"><h2 class="jr-h2 jr-center" id="jr-day-h">one text away from staying invested.</h2>' +
      '<div class="jr-day-g">' + DAY.map(function(d){
        return '<article class="jr-day-c"><p class="jr-eyebrow"><span class="jr-time">' + d[0] + '</span> · ' + esc(d[1]) + '</p><h3>' + esc(d[2]) + '</h3>' +
          '<div class="jr-phone" aria-label="Example texts">' + d[3].map(function(x, k){ return '<p class="jr-bub ' + x[0] + '" style="--d:' + k + '">' + esc(x[1]) + '</p>'; }).join('') + '</div></article>';
      }).join('') + '</div><p class="jr-fine jr-center">example texts. yours are about your type and your life</p></section>';
  }
  function receipt(){
    var promo = ML.promoOn && ML.promoOn(), end = ML.PROMO_END || 'dec 31, 2026', trial = ML.TRIAL_DAYS || 3;
    var rows = [
      ['texting it like a friend', 'incl.'], ['+ no app to install', ''],
      ['your investor type, built in', 'incl.'],
      ['remembers payday, goals, your last dip', 'incl.'],
      ['a calm check-in when the market drops', 'incl.'],
      ['a new lab drop every 2 weeks', 'incl.'],
      ['replies when you text back', promo ? 'unlimited' : 'incl.'],
      [promo ? '+ unlimited through ' + end + ', then 4 a month' : '+ ' + trial + ' days unlimited, then 4 a month', '']
    ];
    return '<section class="wrap jr-sec jr-price" aria-labelledby="jr-price-h"><h2 class="jr-h2 jr-center" id="jr-price-h">free to start.</h2><p class="jr-sub jr-center">no card, no waitlist, no app</p>' +
      '<div class="jr-rcpt" role="table" aria-label="What the free plan includes"><p class="jr-rcpt-t"><b>MODELLAB BUDDY</b><span>card on file: none</span></p>' +
      rows.map(function(r){ return '<p class="jr-rcpt-r' + (r[1] ? '' : ' sub') + '" role="row"><span role="cell">' + esc(r[0]) + '</span><span role="cell">' + esc(r[1]) + '</span></p>'; }).join('') +
      '<p class="jr-rcpt-r tot" role="row"><span role="cell">subtotal</span><span role="cell">$0.00</span></p><p class="jr-rcpt-r tot big" role="row"><span role="cell">TOTAL</span><span role="cell">$0.00</span></p>' +
      '<p class="jr-rcpt-thx">thank you for not panic-selling.</p></div>' +
      '<p class="jr-fine jr-center">want more replies later? pro is $4.99/mo for up to 100. cancel anytime. msg &amp; data rates may apply</p></section>';
  }
  function yourMove(){
    return '<section class="wrap jr-sec jr-move"><h2 class="jr-h1 jr-center">your move.</h2><p class="jr-lede jr-center">everything on this page starts with one text.</p>' +
      '<div class="jr-cta jr-center">' + textBtn('text the buddy') + '</div><a class="jr-link jr-alt" href="#match">or find your investor type first</a>' +
      '<p class="jr-fine jr-center">built by <a href="https://hidanielkang.com" target="_blank" rel="noopener">daniel kang</a>, a business marketing student · <a href="#about">how modellab works</a></p></section>';
  }
  function decorateHome(){
    var hero = view.querySelector('.mm-page');
    var wrap = document.createElement('div'); wrap.setAttribute('data-jr', 'home'); wrap.innerHTML = statusBar(null) + homeHero() + dayHtml() + receipt();
    var nav = view.querySelector('.home-nav');
    if (hero && hero.parentNode) { hero.parentNode.replaceChild(wrap, hero); } /* the app's hero ticker stops itself once #mmdeck is gone */ else view.insertBefore(wrap, nav ? nav.nextSibling : view.firstChild);
    // keep the home short: only the FAQ survives from production; the rest lives on its own pages
    ['.doors', 'section.ld', 'section.hb', '.ctaband'].forEach(function(q){ var el = view.querySelector(q); if (el) el.remove(); });
    var faqEl = view.querySelector('.faq'), faq = faqEl && faqEl.closest('section');
    if (faq) { tag(faq, 'info desk', true); wrap.appendChild(faq); }
    var mv = document.createElement('div'); mv.innerHTML = yourMove(); wrap.appendChild(mv.firstChild);
    var cv = wrap.querySelector('.jr-tunnel');
    if (cv && window.MLMetro) window.MLMetro.mount(cv, {stops: STOPS, level: market().lv, onNext: function(){}});
  }

  // returning riders: where you left off (only once at least one stop is saved)
  function resume(j){
    var c = count(j); if (!c) return '';
    var nx = STOPS.filter(function(x){ return !j.stops[x.n]; })[0];
    return '<section class="wrap jr-resume-w"><div class="jr-resume"><p class="jr-eyebrow">welcome back · ' + c + ' of 8 stops ridden</p>' +
      (nx ? '<a class="jr-nx" href="' + nx.to + '" style="--c:' + nx.color + '">' + badge(nx, '', false) + '<span><b>next stop: ' + esc(nx.name) + '</b><small>' + esc(nx.tool) + '</small></span><span class="jr-arr" aria-hidden="true">→</span></a>' : '<p class="jr-q">you’ve ridden the whole line 🔒</p>') +
      '<a class="jr-link" href="#journal">open my journal</a></div></section>';
  }
  // station-style labels on production sections (replaces their eyebrow, or adds one)
  function tag(sec, text, add){
    if (!sec) return;
    var e = !add && sec.querySelector('.eyebrow');
    if (e) { e.textContent = text; e.classList.add('jr-tag'); return; }
    var p = document.createElement('p'); p.className = 'jr-eyebrow jr-tag'; p.textContent = text;
    var h = sec.querySelector('h2'); (h ? h.parentNode : sec).insertBefore(p, h || sec.firstChild);
  }
  /* ---------- after every render: band on top, journal tail at the bottom ---------- */
  var busy = false, lastStop = null, firstRender = true;
  var inPlace = false; // true when the app re-renders the same page in place (a quiz pick, a chip): no page-change motion
  function decorate(){
    if (busy || view.querySelector('[data-jr]')) return;
    busy = true;
    try {
      var h = ML.curH(), s = stopFor(h), j = load();
      document.body.classList.add('jr');
      document.body.style.setProperty('--stop', s ? s.color : '#8F76D6');
      document.body.classList.toggle('jr-dip', market().lv > 0);
      if (h === '#home' || h === '#' || !h) { decorateHome(); }
      else {
        var top = document.createElement('div'); top.setAttribute('data-jr', 'top');
        var first = s && !j.stops[s.n];
        if (s && first) { j.stops[s.n] = today(); save(j); track('journal_stop', {stop: s.n}); }
        top.innerHTML = statusBar(s) + (s ? band(s, j) : '') + (h === '#journal' ? notice() : '');
        var nav = view.querySelector('.navrow'); var anchor = nav ? nav.closest('.wrap') || nav : null;
        if (anchor && anchor.parentNode === view) view.insertBefore(top, anchor.nextSibling); else view.insertBefore(top, view.firstChild);
        if (s && h !== '#journal') { var t = document.createElement('div'); t.setAttribute('data-jr', 'tail'); t.innerHTML = tail(s, j); view.appendChild(t); }
        if (s && first) { stamp(s); var bb = top.querySelector('.jr-band-in .jr-badge'); bb && bb.classList.add('pop'); }
        if (s && !firstRender && !inPlace && lastStop !== s.n) { if (window.MLMetro) window.MLMetro.doors(s.color); else train(s); }
      }
      if (!firstRender && !inPlace && !REDUCED) { view.classList.remove('jr-enter'); void view.offsetWidth; view.classList.add('jr-enter'); setTimeout(function(){ view.classList.remove('jr-enter'); }, 700); }
      firstRender = false;
      lastStop = s ? s.n : null;
      view.querySelectorAll('[data-jr] a[href^="#"]').forEach(function(a){ var x = a.getAttribute('href'); if (x.length > 1) a.setAttribute('href', BASEP + toPath(x)); });
      reveal(); setTimeout(runTrains, 80);
      if (window.MLMetro) requestAnimationFrame(function(){ window.MLMetro.boardDone(); });
    } finally { busy = false; }
  }
  // same path rules as the app (index.html toPath), so injected links are real URLs
  var BASEP = new URL('.', document.baseURI).pathname, TOOLN = ['match','pain','stress','implement','overlap','build','goal'];
  function toPath(h){ h = (h || '').replace(/^#/, ''); if (!h || h === 'home') return ''; if (h.indexOf('m-') === 0) return 'models/' + h.slice(2) + '/'; var n = h.split('/')[0]; return (TOOLN.indexOf(n) > -1 ? 'tools/' : '') + h.replace(/\/+$/, '') + '/'; }

  /* ---------- motion (all off under reduced motion) ---------- */
  // stamp: "stop saved" toast pops in like a ticket punch
  function stamp(s){
    var el = document.createElement('div'); el.className = 'jr-toast'; el.setAttribute('role', 'status'); el.style.setProperty('--c', s.color);
    el.innerHTML = badge(s, '', true) + '<span>stop ' + s.n + ' saved to your journal</span>';
    document.body.appendChild(el); setTimeout(function(){ el.classList.add('out'); }, 2600); setTimeout(function(){ el.remove(); }, 2850);
  }
  // train: a band in the new line color sweeps across when you change stops
  function train(s){
    if (REDUCED) return;
    var el = document.createElement('div'); el.className = 'jr-train'; el.style.setProperty('--c', s.color); el.setAttribute('aria-hidden', 'true');
    document.body.appendChild(el); setTimeout(function(){ el.remove(); }, 450);
  }
  // reveal: stops arrive left to right, sections rise in as they scroll into view
  var io = ('IntersectionObserver' in window && !REDUCED) ? new IntersectionObserver(function(es){ es.forEach(function(e){ if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }); }, {threshold: 0.12}) : null;
  // nothing already on screen at first paint plays an entrance; later stops (after navigating) arrive
  var firstPaint = true;
  function reveal(){
    view.querySelectorAll('.jr-line, .jr-sec, .jr-tail, .jr-rules li, .jr-card').forEach(function(el){
      if (!io || (firstPaint && el.getBoundingClientRect().top < innerHeight)) return;
      el.classList.add('rv'); io.observe(el);
    });
    firstPaint = false;
  }

  /* ---------- events ---------- */
  var tNote = {};
  document.addEventListener('input', function(e){
    var n = e.target.getAttribute && e.target.getAttribute('data-jr-note'); if (!n) return;
    clearTimeout(tNote[n]); tNote[n] = setTimeout(function(){
      var j = load(); var v = e.target.value.trim(); if (v) j.notes[n] = v.slice(0, 2000); else delete j.notes[n]; save(j);
      document.querySelectorAll('[data-jr-saved="' + n + '"]').forEach(function(p){ p.textContent = v ? 'saved to your journal' : ''; });
      if (v) track('journal_note', {stop: n});
    }, 500);
  });
  document.addEventListener('submit', function(e){
    if (!e.target.getAttribute || !e.target.getAttribute('data-jr-addp')) return;
    e.preventDefault(); var i = e.target.querySelector('input'), v = (i.value || '').trim(); if (!v) return;
    var j = load(); j.principles.push(v.slice(0, 140)); save(j); track('journal_principle'); ML.rerender();
    setTimeout(function(){ var x = document.getElementById('jr-p'); x && x.focus(); }, 30);
  });
  document.addEventListener('click', function(e){
    var t = e.target.closest && e.target.closest('[data-jr-delp],[data-jr-copy],[data-jr-dl],[data-jr-clear]'); if (!t) return;
    var msg = document.querySelector('[data-jr-msg]');
    if (t.hasAttribute('data-jr-delp')) { var j = load(); j.principles.splice(+t.getAttribute('data-jr-delp'), 1); save(j); ML.rerender(); return; }
    if (t.hasAttribute('data-jr-copy')) { var txt = journalText(); (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).then(function(){ msg && (msg.textContent = 'copied. paste it anywhere, or text it to your buddy'); }, function(){ msg && (msg.textContent = 'couldn’t copy. try download instead'); }); track('journal_copy'); return; }
    if (t.hasAttribute('data-jr-dl')) { var b = new Blob([journalText()], {type: 'text/plain'}), a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'modellab-journal.txt'; document.body.appendChild(a); a.click(); setTimeout(function(){ URL.revokeObjectURL(a.href); a.remove(); }, 500); track('journal_download'); return; }
    if (t.hasAttribute('data-jr-clear')) { if (t.getAttribute('data-armed')) { try { localStorage.removeItem(KEY); } catch(x){} ML.rerender(); } else { t.setAttribute('data-armed', '1'); t.textContent = 'tap again to clear everything'; } }
  });

  /* ---------- hook: the app replaces #view on every render; decorate right after ---------- */
  /* decorate synchronously inside the app's render, before it restores the scroll position.
     Before this, the scroll was restored against the undecorated page, so in-page clicks jumped. */
  ML.afterRender = function(keep){ inPlace = !!keep; try { decorate(); } finally { inPlace = false; } };
  new MutationObserver(function(){ decorate(); }).observe(view, {childList: true});
  if (/^#(journal|prologue)/.test(ML.curH())) ML.rerender(); else decorate();
})();

/* ---------- gentle settle: a very slight snap ----------
   Replaces CSS scroll-snap (which grabbed too hard and fought the scroll).
   After you stop scrolling, if a section edge (or the page top) is within RANGE px
   of the top of the screen, the page glides that last bit. Otherwise nothing happens. */
(function(){
  var RANGE = 64, IDLE = 200, DUR = 340;
  var SEL = 'body.jr.home .hb,body.jr.home .jr-home-line,body.jr.home .ctaband,body.jr.home .faq,body.jr .jr-band,body.jr .jr-tail';
  var rm = window.matchMedia ? matchMedia('(prefers-reduced-motion: reduce)') : {matches: false};
  var timer = 0, raf = 0, gliding = false, touching = false;

  function go(y){ try { window.scrollTo({top: y, behavior: 'instant'}); } catch(e){ window.scrollTo(0, y); } }
  function stop(){ if (gliding) { cancelAnimationFrame(raf); gliding = false; } }

  function glide(dy){
    var y0 = window.scrollY, t0 = performance.now(); gliding = true;
    (function step(now){
      if (!gliding) return;
      var p = Math.min(1, (now - t0) / DUR), e = 1 - Math.pow(1 - p, 3);
      go(y0 + dy * e);
      if (p < 1) raf = requestAnimationFrame(step); else gliding = false;
    })(t0);
  }

  function settle(){
    if (rm.matches || touching || gliding || !document.body.classList.contains('jr')) return;
    var a = document.activeElement; if (a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) return;
    var y = window.scrollY, maxY = document.documentElement.scrollHeight - innerHeight;
    if (y >= maxY - 2) return;                       // at the very bottom: leave it
    var best = y <= RANGE ? -y : Infinity;           // page top counts, so the header never gets clipped
    var els = document.querySelectorAll(SEL);
    for (var i = 0; i < els.length; i++) {
      if (!els[i].offsetParent) continue;
      var d = els[i].getBoundingClientRect().top;
      if (Math.abs(d) < Math.abs(best)) best = d;
    }
    if (Math.abs(best) > RANGE || Math.abs(best) < 2) return;
    best = Math.max(-y, Math.min(best, maxY - y));
    glide(best);
  }

  addEventListener('scroll', function(){ if (gliding) return; clearTimeout(timer); timer = setTimeout(settle, IDLE); }, {passive: true});
  addEventListener('wheel', stop, {passive: true});
  addEventListener('keydown', stop);
  addEventListener('touchstart', function(){ touching = true; stop(); clearTimeout(timer); }, {passive: true});
  addEventListener('touchend', function(){ touching = false; clearTimeout(timer); timer = setTimeout(settle, IDLE); }, {passive: true});
  addEventListener('hashchange', function(){ stop(); clearTimeout(timer); });
})();

/* ---------- away title: after 3s in another tab, the tab nudges you back ---------- */
(function(){
  var AWAY = '👀 your buddy’s waiting', real = document.title, t = 0, away = false;
  document.addEventListener('visibilitychange', function(){
    if (document.hidden) {
      real = document.title;
      t = setTimeout(function(){ away = true; document.title = AWAY; }, 3000);
    } else {
      clearTimeout(t);
      if (away) { away = false; document.title = real; }
    }
  });
})();

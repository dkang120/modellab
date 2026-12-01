/* ModelLab — The Investor's Journal: the night-train hero, the boarding screen and the doors.
   Canvas 2D in fake 3D (perspective projection), no library: about 6 KB instead of ~150 KB of three.js.
   - Tunnel: rings every 4 m, rails, ties, wall lights in the eight line colors, a station every 160 m
     with a hanging sign for the next chapter (J00 → J07).
   - Market weather: the same S&P 500 drawdown the buddy's dip texts use. Calm = cool light, full speed.
     5%+ off the high = amber light and slower; 10% slower again, light flicker; 20% red tint, slowest.
   - Scroll or wheel speeds the train up; it eases back to cruising speed.
   - Pauses off screen and in background tabs. Reduced motion or a low-memory phone: one still frame.
   Exposes window.MLMetro = {mount(canvas, opts), boardDone(), doors(color)}. */
(function(){
  'use strict';
  var REDUCED = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  var LOW = (navigator.deviceMemory && navigator.deviceMemory <= 2) || (navigator.connection && navigator.connection.saveData);

  function mount(canvas, o){
    var ctx = canvas.getContext('2d'); if (!ctx) return null;
    var stops = o.stops, lv = o.level || 0, onNext = o.onNext || function(){};
    var W = 0, H = 0, dpr = 1, f = 1, cx = 0, cy = 0;
    var s = 0, v = 0, boost = 0, t0 = 0, last = 0, raf = 0, visible = true, lastNext = -1;
    var mobile = innerWidth < 700;
    var STEP = mobile ? 6 : 4, FAR = mobile ? 96 : 132, STATION = 160;
    var CRUISE = [18, 12, 9, 6][[0, 5, 10, 20].indexOf(lv)] || 18;
    var amber = lv >= 5, red = lv >= 20;
    var TW = 3.0, FLOOR = 1.6, WALLTOP = -1.0, ARCH = -2.4;

    function size(){
      var r = canvas.getBoundingClientRect(); dpr = Math.min(devicePixelRatio || 1, mobile ? 1.5 : 2);
      W = r.width; H = r.height; canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      f = Math.max(W, H) * (mobile ? 0.5 : 0.62); cx = W * (mobile ? 0.5 : 0.6); cy = H * (mobile ? 0.42 : 0.46);
    }
    function P(x, y, d){ return [cx + x * f / d, cy + y * f / d]; }
    function fog(d){ return Math.max(0, Math.min(1, 1 - d / FAR)); }
    function hexA(hex, a){ var n = parseInt(hex.slice(1), 16); return 'rgba(' + (n >> 16) + ',' + (n >> 8 & 255) + ',' + (n & 255) + ',' + a.toFixed(3) + ')'; }

    function ring(d){
      var a = fog(d) * 0.5; if (a <= 0.01) return;
      ctx.strokeStyle = 'rgba(170,180,200,' + a.toFixed(3) + ')'; ctx.lineWidth = Math.max(0.5, 18 / d);
      ctx.beginPath();
      var p = P(-TW, FLOOR, d); ctx.moveTo(p[0], p[1]);
      p = P(-TW, WALLTOP, d); ctx.lineTo(p[0], p[1]);
      for (var k = 0; k <= 10; k++) { var ang = Math.PI + Math.PI * k / 10, q = P(Math.cos(ang) * TW, WALLTOP + Math.sin(ang) * (WALLTOP - ARCH), d); ctx.lineTo(q[0], q[1]); }
      p = P(TW, FLOOR, d); ctx.lineTo(p[0], p[1]);
      ctx.stroke();
    }
    function bar(x, y, d0, d1, color, wdt, a){
      if (d0 < 2.5) return; if (d1 <= d0) return;      // too close: would smear across the screen
      var p0 = P(x, y, d0), p1 = P(x, y, d1);
      ctx.strokeStyle = hexA(color, a * 0.22); ctx.lineWidth = Math.min(36, Math.max(1, wdt * 5 * f / d0 / 100));
      ctx.beginPath(); ctx.moveTo(p0[0], p0[1]); ctx.lineTo(p1[0], p1[1]); ctx.stroke();
      ctx.strokeStyle = hexA(color, a); ctx.lineWidth = Math.min(8, Math.max(0.8, wdt * f / d0 / 100));
      ctx.beginPath(); ctx.moveTo(p0[0], p0[1]); ctx.lineTo(p1[0], p1[1]); ctx.stroke();
    }
    function lightColor(i, t){
      if (red) return (i % 2) ? '#FF8A8F' : '#FFB54D';
      if (amber) return (i % 3 === 0) ? '#FFB54D' : stops[i % stops.length].color;
      return stops[i % stops.length].color;
    }
    function station(d, idx){
      var st = stops[idx % stops.length], a = fog(d); if (a <= 0.02 || d < 1.2) return;
      // platform edge (right side) and a band of the line color along it
      var p0 = P(1.3, 1.15, Math.max(d, 1.2)), p1 = P(1.3, 1.15, d + 40), q0 = P(TW, 1.15, Math.max(d, 1.2)), q1 = P(TW, 1.15, d + 40);
      ctx.fillStyle = 'rgba(38,43,54,' + (a * 0.9).toFixed(3) + ')';
      ctx.beginPath(); ctx.moveTo(p0[0], p0[1]); ctx.lineTo(p1[0], p1[1]); ctx.lineTo(q1[0], q1[1]); ctx.lineTo(q0[0], q0[1]); ctx.fill();
      ctx.strokeStyle = hexA(st.color, a); ctx.lineWidth = Math.max(1, 4 * f / Math.max(d, 1.2) / 100);
      ctx.beginPath(); ctx.moveTo(p0[0], p0[1]); ctx.lineTo(p1[0], p1[1]); ctx.stroke();
      // hanging sign: white panel, line-color stripe, station number ring + name (Tokyo Metro numbering)
      var c = P(1.9, -1.35, d), sw = 2.8 * f / d, sh = 0.62 * f / d; if (sw < 14) return;
      var x = c[0] - sw / 2, y = c[1] - sh / 2;
      ctx.globalAlpha = a;
      ctx.fillStyle = '#F0F2F6'; ctx.fillRect(x, y, sw, sh);
      ctx.fillStyle = st.color; ctx.fillRect(x, y + sh * 0.84, sw, sh * 0.16);
      var r = sh * 0.3, bx = x + sh * 0.42, by = y + sh * 0.42;
      ctx.beginPath(); ctx.arc(bx, by, r, 0, Math.PI * 2); ctx.fillStyle = '#fff'; ctx.fill(); ctx.lineWidth = r * 0.24; ctx.strokeStyle = st.color; ctx.stroke();
      if (sh > 16) {
        ctx.fillStyle = '#0E1117'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.font = '700 ' + (r * 0.62).toFixed(1) + 'px "Helvetica Neue",Helvetica,Arial,sans-serif'; ctx.fillText(st.n, bx, by + r * 0.08);
        ctx.textAlign = 'left'; ctx.font = '700 ' + (sh * 0.34).toFixed(1) + 'px "Helvetica Neue",Helvetica,Arial,sans-serif';
        ctx.fillText(st.name, x + sh * 0.84, y + sh * 0.43, sw - sh);
      }
      ctx.globalAlpha = 1;
    }
    function frame(now){
      var dt = Math.min(0.05, (now - (last || now)) / 1000); last = now;
      if (!REDUCED && !LOW) { boost *= Math.pow(0.12, dt); v += ((CRUISE + boost) - v) * Math.min(1, dt * 2.2); s += v * dt; }
      var t = (now - t0) / 1000;
      var sx = REDUCED ? 0 : Math.sin(t * 0.7) * 3, sy = REDUCED ? 0 : Math.sin(t * 1.9) * 1.6 + (amber && !REDUCED ? Math.sin(t * 23) * 0.6 : 0);
      ctx.clearRect(0, 0, W, H);
      ctx.save(); ctx.translate(sx, sy);
      // far glow (the tunnel mouth): cool when calm, amber in a dip
      var g = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(W, H) * 0.5);
      g.addColorStop(0, red ? 'rgba(255,138,143,.16)' : amber ? 'rgba(255,181,77,.14)' : 'rgba(143,118,214,.14)'); g.addColorStop(1, 'rgba(14,17,23,0)');
      ctx.fillStyle = g; ctx.fillRect(-10, -10, W + 20, H + 20);
      // rails
      ctx.strokeStyle = 'rgba(205,209,217,.35)'; ctx.lineWidth = 1.2;
      [-0.72, 0.72].forEach(function(x){ var a = P(x, FLOOR, 0.9), b = P(x, FLOOR, FAR); ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); });
      // rings and ties, far to near
      var first = Math.ceil(s / STEP) * STEP;
      for (var z = first + FAR - ((first + FAR) % STEP); z >= first; z -= STEP) { var d = z - s; if (d > 0.8) { ring(d); if (!mobile) { var a1 = P(-0.95, FLOOR, d), a2 = P(0.95, FLOOR, d); ctx.strokeStyle = 'rgba(120,128,140,' + (fog(d) * 0.35).toFixed(3) + ')'; ctx.lineWidth = Math.max(0.5, 10 / d); ctx.beginPath(); ctx.moveTo(a1[0], a1[1]); ctx.lineTo(a2[0], a2[1]); ctx.stroke(); } } }
      // wall lights, additive
      ctx.globalCompositeOperation = 'lighter';
      var LSTEP = 12, l0 = Math.floor(s / LSTEP);
      for (var i = l0 + Math.ceil(FAR / LSTEP); i >= l0; i--) {
        var dz = i * LSTEP - s; if (dz < 0.6) continue;
        var flick = (amber && !REDUCED && ((i * 7 + Math.floor(t * 9)) % 23 === 0)) ? 0.25 : 1;
        var a = fog(dz) * flick, col = lightColor(((i % 97) + 97) % 97, t);
        bar(-TW + 0.05, -0.55, dz, dz + 2.2, col, 9, a); bar(TW - 0.05, -0.55, dz + 6, dz + 8.2, col, 9, a);
      }
      ctx.globalCompositeOperation = 'source-over';
      // stations
      var k0 = Math.floor(s / STATION);
      for (var k = k0 + Math.ceil(FAR / STATION) + 1; k >= k0; k--) { var ds = k * STATION - s; if (ds > -40 && ds < FAR) station(ds, ((k % 8) + 8) % 8); }
      ctx.restore();
      // next station for the HUD
      var nx = ((Math.floor(s / STATION) + 1) % 8 + 8) % 8; if (nx !== lastNext) { lastNext = nx; onNext(stops[nx]); }
      if (!REDUCED && !LOW && visible && !document.hidden) raf = requestAnimationFrame(frame);
    }
    function start(){ cancelAnimationFrame(raf); last = 0; raf = requestAnimationFrame(frame); }
    size(); s = STATION * 0.62; v = CRUISE; t0 = performance.now();
    if (REDUCED || LOW) { frame(t0); }
    else {
      start();
      if ('IntersectionObserver' in window) new IntersectionObserver(function(es){ visible = es[0].isIntersecting; if (visible) start(); }).observe(canvas);
      document.addEventListener('visibilitychange', function(){ if (!document.hidden && visible) start(); });
      addEventListener('wheel', function(e){ if (visible) boost = Math.min(70, boost + Math.abs(e.deltaY) * 0.06); }, {passive: true});
      var ly = scrollY; addEventListener('scroll', function(){ var dy = Math.abs(scrollY - ly); ly = scrollY; if (visible) boost = Math.min(70, boost + dy * 0.05); }, {passive: true});
      var tt = 0; canvas.parentNode.addEventListener('touchmove', function(){ boost = Math.min(70, boost + 4); }, {passive: true}); void tt;
    }
    var rz; addEventListener('resize', function(){ clearTimeout(rz); rz = setTimeout(function(){ mobile = innerWidth < 700; size(); if (REDUCED || LOW) frame(performance.now()); }, 150); }, {passive: true});
    return {setLevel: function(n){ lv = n; amber = n >= 5; red = n >= 20; CRUISE = [18, 12, 9, 6][[0, 5, 10, 20].indexOf(n)] || 18; }};
  }

  /* Boarding screen: markup is in the page (so it paints first); this only decides when the doors open. */
  var bootAt = performance.now();
  function boardDone(){
    var b = document.getElementById('jr-boot'); if (!b || b.classList.contains('open')) return;
    var wait = Math.max(0, 1100 - (performance.now() - bootAt));      // at least ~1.1s so the board reads, never more than ~1.6s
    setTimeout(function(){
      b.classList.add('open');
      try { sessionStorage.setItem('ml_boarded', '1'); } catch(e){}
      setTimeout(function(){ b.remove(); }, 700);
    }, wait);
  }
  setTimeout(boardDone, 1600);                                        // hard cap
  document.addEventListener('click', function(e){ if (e.target.closest && e.target.closest('.jb-skip')) { bootAt = 0; boardDone(); } });

  /* Doors: on a stop change, two panels with a seam in the new line color open from the middle (380ms, ease-out). */
  function doors(color){
    if (REDUCED) return;
    var el = document.createElement('div'); el.className = 'jr-doors'; el.setAttribute('aria-hidden', 'true'); el.style.setProperty('--c', color);
    el.innerHTML = '<i></i><i></i>';
    document.body.appendChild(el);
    requestAnimationFrame(function(){ requestAnimationFrame(function(){ el.classList.add('open'); }); });
    setTimeout(function(){ el.remove(); }, 700);
  }

  window.MLMetro = {mount: mount, boardDone: boardDone, doors: doors};
})();

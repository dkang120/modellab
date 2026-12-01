/* ModelLab — The Investor's Journal: the live-map hero, the boarding screen and the doors.
   Canvas 2D, no library: a few KB instead of ~150 KB for a 3D engine.
   - Live map: the main line (buddy purple) through the 8 chapter stations, each chapter's line crossing it,
     cars running on every line, a lead car that stops at each chapter (drives the "next station" sign).
   - Market weather: the same S&P 500 drawdown the buddy's dip texts use. 5%+ off the high: crossing lines go
     dashed (MTA: partial service) and dim, and everything runs slower (62% / 45% / 30% speed at 5 / 10 / 20%).
   - Pauses off screen and in background tabs. Reduced motion or a low-memory phone: one still frame.
   Exposes window.MLMetro = {mount(canvas, opts), boardDone(), doors(color)}. */
(function(){
  'use strict';
  var REDUCED = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  var LOW = (navigator.deviceMemory && navigator.deviceMemory <= 2) || (navigator.connection && navigator.connection.saveData);

  /* Live map hero (replaces the tunnel). References: MTA Live Subway Map (trains move on the map, dashed = partial
     service), AP Transit (dark map, muted chrome), Mini Metro (flat octilinear lines, round caps, small car trains).
     Grid space is 32 x 18 units. The main line (buddy purple) runs through the 8 chapter stations J00-J07;
     each chapter's line color crosses it at that chapter's station, like a transfer. */
  var MAIN = [[2,13],[7,13],[10,10],[15,10],[18,7],[23,7],[26,10],[30,10]];
  var CROSS = [ // one line per chapter (0-6), each passes through its station on the main line
    [[-2,17],[2,13],[2,6],[6,2],[12,2],[14,0]],
    [[3,20],[7,16],[7,13],[4,10],[4,4],[1,1],[-2,1]],
    [[6,19],[10,15],[10,10],[13,7],[13,1],[15,-1]],
    [[11,20],[15,16],[15,10],[12,7],[12,4],[16,0]],
    [[14,20],[18,16],[18,7],[21,4],[27,4],[30,1],[34,1]],
    [[19,20],[19,13],[23,9],[23,7],[23,3],[26,0]],
    [[34,15],[29,15],[26,12],[26,10],[26,5],[29,2],[29,-2]]
  ];
  function pathLen(pts){ var L = 0; for (var i = 1; i < pts.length; i++) L += Math.hypot(pts[i][0] - pts[i-1][0], pts[i][1] - pts[i-1][1]); return L; }
  function at(pts, d){ // point + angle at distance d along a polyline
    for (var i = 1; i < pts.length; i++) { var a = pts[i-1], b = pts[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (d <= l || i === pts.length - 1) { var t = Math.max(0, Math.min(1, d / l)); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, Math.atan2(b[1] - a[1], b[0] - a[0])]; }
      d -= l; }
  }
  function mount(canvas, o){
    var ctx = canvas.getContext('2d'); if (!ctx) return null;
    var stops = o.stops, lv = o.level || 0, onNext = o.onNext || function(){};
    var W = 0, H = 0, dpr = 1, u = 1, ox = 0, oy = 0, mobile = false, raf = 0, visible = true, t0 = performance.now(), last = 0, lastNext = -1;
    var amber = lv >= 5, red = lv >= 20, SPEED = [1, 0.62, 0.45, 0.3][[0, 5, 10, 20].indexOf(lv)] || 1;
    var mainLen = pathLen(MAIN), segs = [], acc = 0;
    for (var i = 1; i < MAIN.length; i++) { var l = Math.hypot(MAIN[i][0] - MAIN[i-1][0], MAIN[i][1] - MAIN[i-1][1]); segs.push([acc, l]); acc += l; }
    var crossLen = CROSS.map(pathLen);
    var trains = CROSS.map(function(p, k){ return [((k * 0.37) % 1), ((k * 0.37 + 0.5) % 1)]; }); // two cars per line, spread out
    var lead = {seg: 0, phase: 'dwell', t: 0}, DWELL = 1.1, MOVE_U = 3.4; // lead car on the main line: dwells, then moves stop to stop
    var grid = document.createElement('canvas'), camX = 0;
    function size(){
      var r = canvas.getBoundingClientRect(); mobile = r.width < 700; dpr = Math.min(devicePixelRatio || 1, 2);
      W = r.width; H = r.height; canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      // mobile: zoomed window that follows the lead car; desktop: the map sits in the right ~70% so the headline stays clean
      u = mobile ? Math.max(W / 22, H / 12) : Math.min(W * 0.72 / 32, H / 15);
      ox = mobile ? (W - 32 * u) / 2 : W - 30.5 * u; oy = (H - 18 * u) / 2 + (mobile ? 0 : u * 0.8);
      grid.width = canvas.width; grid.height = canvas.height; var g = grid.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.fillStyle = '#1B2029'; var step = u;
      for (var x = ((ox % step) + step) % step; x < W; x += step) for (var y = ((oy % step) + step) % step; y < H; y += step) g.fillRect(x - 1, y - 1, 2, 2);
    }
    function X(p){ return ox - camX + p[0] * u; } function Y(p){ return oy + p[1] * u; }
    function stroke(pts, color, w, alpha, prog, dash){
      ctx.save(); ctx.globalAlpha = alpha; ctx.strokeStyle = color; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      var L = pathLen(pts) * u;
      if (prog < 1) ctx.setLineDash([L * prog, L]); else if (dash) ctx.setLineDash(dash);
      ctx.beginPath(); ctx.moveTo(X(pts[0]), Y(pts[0])); for (var i = 1; i < pts.length; i++) ctx.lineTo(X(pts[i]), Y(pts[i])); ctx.stroke(); ctx.restore();
    }
    function car(p, color, len, wid, edge){
      ctx.save(); ctx.translate(X(p), Y(p)); ctx.rotate(p[2]);
      var L = len * u, w = wid * u, r = w / 2;
      ctx.beginPath(); ctx.moveTo(-L/2 + r, -r); ctx.lineTo(L/2 - r, -r); ctx.arc(L/2 - r, 0, r, -Math.PI/2, Math.PI/2); ctx.lineTo(-L/2 + r, r); ctx.arc(-L/2 + r, 0, r, Math.PI/2, Math.PI*1.5); ctx.closePath();
      ctx.fillStyle = color; ctx.fill(); ctx.lineWidth = Math.max(1.5, u * 0.08); ctx.strokeStyle = edge; ctx.stroke(); ctx.restore();
    }
    function station(p, ring, n, big, pulse){
      var x = X(p), y = Y(p), r = (big ? 0.52 : 0.26) * u;
      if (pulse > 0) { ctx.beginPath(); ctx.arc(x, y, r + pulse * u * 0.6, 0, Math.PI * 2); ctx.strokeStyle = ring; ctx.globalAlpha = 1 - pulse; ctx.lineWidth = 2; ctx.stroke(); ctx.globalAlpha = 1; }
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fillStyle = '#FFFFFF'; ctx.fill();
      ctx.lineWidth = big ? Math.max(2.5, u * 0.13) : Math.max(1.5, u * 0.07); ctx.strokeStyle = big ? ring : '#0E1117'; ctx.stroke();
      if (big && r > 9) { ctx.fillStyle = '#0E1117'; ctx.font = '700 ' + Math.round(r * 0.78) + 'px "Helvetica Neue",Helvetica,Arial,sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(n, x, y + r * 0.06); }
    }
    function frame(now){
      var dt = Math.min(0.05, (now - (last || now)) / 1000); last = now;
      var el = (now - t0) / 1000, prog = REDUCED ? 1 : Math.min(1, el / 1.4), ease = 1 - Math.pow(1 - prog, 3);
      var still = REDUCED || LOW;
      // lead car on the main line
      if (!still && prog >= 1) {
        lead.t += dt * SPEED;
        if (lead.phase === 'dwell' && lead.t >= DWELL) { lead.phase = 'move'; lead.t = 0; }
        else if (lead.phase === 'move') { var segT = segs[lead.seg][1] / MOVE_U; if (lead.t >= segT) { lead.seg = (lead.seg + 1) % segs.length; lead.phase = 'dwell'; lead.t = 0; if (lead.seg === 0) lead.wrap = true; } }
      }
      var leadD = segs[lead.seg][0], arriving = lead.seg;
      if (lead.phase === 'move') { var sl = segs[lead.seg][1], k = Math.min(1, lead.t / (sl / MOVE_U)); k = k < .5 ? 4*k*k*k : 1 - Math.pow(-2*k + 2, 3) / 2; leadD += sl * k; arriving = lead.seg + 1; }
      var nx = Math.min(arriving, stops.length - 1); if (nx !== lastNext) { lastNext = nx; onNext(stops[nx]); }
      var lp = at(MAIN, leadD);
      // mobile: the camera follows the lead car (eased), desktop: a slow drift
      if (mobile) { var target = Math.max(0, Math.min(32 * u - W, lp[0] * u + ox - W * 0.5)); camX += (target - camX) * Math.min(1, dt * 2.5 + (still ? 1 : 0)); }
      else camX = still ? 0 : Math.sin(el * 0.08) * u * 0.6;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
      ctx.drawImage(grid, -camX * dpr % (u * dpr), 0, canvas.width, canvas.height, 0, 0, W, H);
      // crossing lines: the chapter colors; in a dip they turn dashed (MTA: partial service) and dim
      var cw = Math.max(3, u * 0.2);
      CROSS.forEach(function(pts, k){ stroke(pts, stops[k].color, cw, amber ? 0.45 : 0.7, Math.max(0, Math.min(1, ease * 1.15 - k * 0.04)), amber ? [u * 0.5, u * 0.35] : null); });
      // main line on top
      stroke(MAIN, '#BBAAF7', Math.max(5, u * 0.32), 1, ease, null);
      if (prog >= 1) {
        // cars on the crossing lines
        CROSS.forEach(function(pts, k){ trains[k].forEach(function(f, m){ if (!still) trains[k][m] = (f + dt * SPEED * 1.6 / crossLen[k]) % 1; car(at(pts, trains[k][m] * crossLen[k]), stops[k].color, 1.05, 0.42, '#0E1117'); }); });
        // small stops along crossing lines (their vertices)
        CROSS.forEach(function(pts){ for (var i = 1; i < pts.length - 1; i++) { var p = pts[i], onMain = MAIN.some(function(q){ return q[0] === p[0] && q[1] === p[1]; }); if (!onMain) station(p, '#0E1117', '', false, 0); } });
      }
      // chapter stations (Tokyo Metro numbering rings), the one being approached pulses
      var pulse = still ? 0 : (el % 1.6) / 1.6;
      MAIN.forEach(function(p, i){ if (ease > i / MAIN.length) station(p, stops[i].color, stops[i].n, true, (i === nx && prog >= 1) ? pulse : 0); });
      if (prog >= 1) car(lp, '#F0F2F6', 1.5, 0.56, '#8F76D6');
      if (!still && visible && !document.hidden) raf = requestAnimationFrame(frame);
    }
    function start(){ cancelAnimationFrame(raf); last = 0; raf = requestAnimationFrame(frame); }
    size();
    if (REDUCED || LOW) frame(t0 + 5000);
    else {
      start();
      if ('IntersectionObserver' in window) new IntersectionObserver(function(es){ visible = es[0].isIntersecting; if (visible) start(); }).observe(canvas);
      document.addEventListener('visibilitychange', function(){ if (!document.hidden && visible) start(); });
    }
    var rz; addEventListener('resize', function(){ clearTimeout(rz); rz = setTimeout(function(){ size(); if (REDUCED || LOW) frame(performance.now() + 5000); }, 150); }, {passive: true});
    return {};
  }

  /* Boarding screen: markup is in the page (so it paints first); this only decides when the doors open. */
  var bootAt = 0; // the storyboard is timed from navigation start, the same clock the CSS animations follow
  function boardDone(){
    var b = document.getElementById('jr-boot'); if (!b || b.classList.contains('open')) return;
    /* storyboard (ms from first paint):
       0 board rises in · 250 destination flips · 650 platform · 900 status · 1350-2250 train crosses, track lights in step
       2250 "all aboard" + hold · 2650 board lifts · 2950 doors slide open (800ms) · 3750 gone */
    var wait = Math.max(0, TIMING.lift - (performance.now() - bootAt));
    setTimeout(function(){
      b.classList.add('lift');
      setTimeout(function(){ b.classList.add('open'); try { sessionStorage.setItem('ml_boarded', '1'); } catch(e){} }, TIMING.doors - TIMING.lift);
      setTimeout(function(){ b.remove(); }, TIMING.gone - TIMING.lift);
    }, wait);
  }
  var TIMING = {lift: 2650, doors: 2950, gone: 3800};
  setTimeout(boardDone, 4200);                                        // hard cap
  document.addEventListener('click', function(e){ if (e.target.closest && e.target.closest('.jb-skip')) { var b = document.getElementById('jr-boot'); if (b) { b.classList.add('lift', 'open', 'fast'); try { sessionStorage.setItem('ml_boarded', '1'); } catch(x){} setTimeout(function(){ b.remove(); }, 500); } } });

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

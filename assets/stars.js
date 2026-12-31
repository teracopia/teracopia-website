// Night sky behind every page: twinkling stars plus a few constellations
// that drift slowly. Decorative only: sits behind all content, ignores
// clicks, pauses in background tabs, and holds still for visitors who
// have "reduce motion" turned on.
(function () {
  if (document.getElementById('night-sky')) return;
  var canvas = document.createElement('canvas');
  canvas.id = 'night-sky';
  canvas.setAttribute('aria-hidden', 'true');
  canvas.style.cssText = 'position:fixed;top:0;left:0;width:100%;height:100vh;height:100lvh;z-index:-1;pointer-events:none;';
  var ctx = canvas.getContext('2d');
  if (!ctx) return;
  document.body.insertBefore(canvas, document.body.firstChild);

  var still = window.matchMedia('(prefers-reduced-motion: reduce)');
  // Points (roughly -1 to 1) and the lines that join them.
  var SHAPES = [
    { p: [[-1, -0.3], [-0.55, -0.6], [-0.1, -0.35], [0.3, -0.05], [0.95, -0.2], [0.8, 0.45], [0.2, 0.4]], l: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 3]] },
    { p: [[0, -1], [-0.35, -0.25], [0.4, -0.3], [-0.75, 0.6], [0.05, 0.25], [0.8, 0.7]], l: [[0, 1], [0, 2], [1, 4], [2, 4], [1, 3], [2, 5]] },
    { p: [[-1, 0.35], [-0.5, -0.2], [0, 0.25], [0.45, -0.35], [1, 0.1]], l: [[0, 1], [1, 2], [2, 3], [3, 4]] },
    { p: [[-0.9, -0.5], [-0.3, -0.15], [0.1, 0.35], [0.7, 0.65], [0.55, -0.35], [1, -0.75]], l: [[0, 1], [1, 2], [2, 3], [1, 4], [4, 5]] },
    { p: [[-0.6, -0.7], [0.15, -0.85], [0.75, -0.25], [0.35, 0.4], [-0.45, 0.2], [-0.8, 0.85]], l: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 0], [4, 5]] }
  ];
  var W, H, stars = [], groups = [], frame = 0, last = 0, t = 0;
  function rnd(a, b) { return a + Math.random() * (b - a); }

  function build() {
    var i, n = Math.min(130, Math.round(W * H / 9000));
    stars = [];
    for (i = 0; i < n; i++) stars.push({ x: Math.random(), y: Math.random(), r: rnd(0.5, 1.4), a: rnd(0.25, 0.75), s: rnd(0.5, 1.6), o: rnd(0, 6.3) });
    groups = [];
    var cols = W < 700 ? 1 : W < 1100 ? 2 : 3, rows = 2;
    for (i = 0; i < cols * rows; i++) {
      if (cols === 3 && i === 4) continue; // leave the lower middle open
      var shape = SHAPES[i % SHAPES.length], size = rnd(0.8, 1.1) * (W < 700 ? 80 : 125);
      groups.push({
        x: (i % cols + rnd(0.3, 0.7)) / cols * W, y: (Math.floor(i / cols) + rnd(0.3, 0.7)) / rows * H,
        size: size, shape: shape, rot: rnd(-0.5, 0.5), spin: rnd(-0.006, 0.006),
        vx: rnd(2.5, 5) * (Math.random() < 0.5 ? -1 : 1), vy: rnd(-1.2, 1.2),
        tw: shape.p.map(function () { return { o: rnd(0, 6.3), s: rnd(0.5, 1.2), r: rnd(1.4, 2.3) }; })
      });
    }
  }

  function dot(x, y, r, a) {
    ctx.fillStyle = 'rgba(214,224,255,' + a.toFixed(3) + ')';
    ctx.beginPath(); ctx.arc(x, y, r, 0, 6.2832); ctx.fill();
  }

  // Dimmer behind the text column (and on phones), brighter at the edges.
  function fade(x) {
    if (W < 700) return 0.5;
    return 0.4 + 0.6 * Math.min(1, Math.max(0, Math.abs(x - W / 2) / (W / 2) - 0.25) / 0.5);
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);
    stars.forEach(function (s) { dot(s.x * W, s.y * H, s.r, s.a * (0.6 + 0.4 * Math.sin(t * s.s + s.o))); });
    groups.forEach(function (g) {
      var c = Math.cos(g.rot), n = Math.sin(g.rot);
      var pts = g.shape.p.map(function (p) { return [g.x + (p[0] * c - p[1] * n) * g.size, g.y + (p[0] * n + p[1] * c) * g.size]; });
      var f = fade(g.x);
      ctx.strokeStyle = 'rgba(108,140,238,' + (0.3 * f).toFixed(3) + ')'; ctx.lineWidth = 1; ctx.beginPath();
      g.shape.l.forEach(function (l) { ctx.moveTo(pts[l[0]][0], pts[l[0]][1]); ctx.lineTo(pts[l[1]][0], pts[l[1]][1]); });
      ctx.stroke();
      pts.forEach(function (p, i) {
        var w = g.tw[i], a = f * (0.65 + 0.3 * Math.sin(t * w.s + w.o));
        dot(p[0], p[1], w.r * 3, a * 0.12); dot(p[0], p[1], w.r, a);
      });
    });
  }

  function step(now) {
    frame = requestAnimationFrame(step);
    if (now - last < 32) return; // about 30 frames a second is plenty
    var d = Math.min((now - last) / 1000, 0.1); last = now; t += d;
    groups.forEach(function (g) {
      var m = g.size * 1.4;
      g.x += g.vx * d; g.y += g.vy * d; g.rot += g.spin * d;
      if (g.x < -m) g.x = W + m; if (g.x > W + m) g.x = -m;
      if (g.y < -m) g.y = H + m; if (g.y > H + m) g.y = -m;
    });
    draw();
  }

  function run() {
    cancelAnimationFrame(frame);
    if (still.matches || document.hidden) { draw(); return; }
    last = performance.now(); frame = requestAnimationFrame(step);
  }

  function resize() {
    var w = canvas.clientWidth, h = canvas.clientHeight;
    if (w === W && Math.abs(h - H) < 140) h = H; // phone address bar sliding away
    var dpr = Math.min(window.devicePixelRatio || 1, 2), fresh = w !== W || h !== H;
    if (!fresh) return;
    W = w; H = h; canvas.width = W * dpr; canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    build(); run();
  }
  window.addEventListener('resize', resize);
  document.addEventListener('visibilitychange', run);
  if (still.addEventListener) still.addEventListener('change', run);
  resize();
})();

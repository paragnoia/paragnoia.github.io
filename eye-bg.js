(function () {
  if (window.__eyeBg) return;
  window.__eyeBg = true;

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var style = document.createElement('style');
  style.textContent =
    'canvas#eyeBg{position:fixed;inset:0;width:100%;height:100%;z-index:0;pointer-events:none;opacity:.8}' +
    '.top,main,.statusbar{position:relative;z-index:1}' +
    '@media (max-width:720px){canvas#eyeBg{opacity:.5}}';
  document.head.appendChild(style);

  var canvas = document.createElement('canvas');
  canvas.id = 'eyeBg';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.insertBefore(canvas, document.body.firstChild);

  var ctx = canvas.getContext('2d');
  var dpr = Math.min(window.devicePixelRatio || 1, 2);
  var W = 0, H = 0;

  var GLYPHS = '01#@%&*+=~^<>/\\|;:.,`\'"_-';
  var RED = 'rgba(255, 56, 56,';
  var DIM = 'rgba(150, 30, 30,';

  var irisSprite = null;
  var spriteSize = 0;
  var eye = { cx: 0, cy: 0, rx: 0, ry: 0 };
  var pupil = { x: 0, y: 0, tx: 0, ty: 0 };
  var blink = 1;
  var nextBlink = 2200 + Math.random() * 2500;
  var blinkStart = 0;
  var streams = [];
  var t0 = performance.now();

  function resize() {
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    eye.cx = W * 0.5;
    eye.cy = H * 0.46;
    eye.rx = Math.min(W * 0.46, H * 0.42);
    eye.ry = eye.rx * 0.62;

    buildIris();
    buildStreams();
  }

  function buildIris() {
    var size = Math.round(eye.rx * 2.1);
    var c = document.createElement('canvas');
    c.width = size; c.height = size;
    var g = c.getContext('2d');
    var cx = size / 2, cy = size / 2;
    var step = Math.max(6, Math.round(size / 46));

    g.textAlign = 'center';
    g.textBaseline = 'middle';

    for (var y = 0; y < size; y += step) {
      for (var x = 0; x < size; x += step) {
        var dx = (x - cx) / (size / 2);
        var dy = (y - cy) / (size / 2);
        var r = Math.sqrt(dx * dx + dy * dy);
        if (r > 1) continue;

        var ang = Math.atan2(dy, dx);
        var swirl = Math.sin(ang * 14 + r * 9) * 0.5 + 0.5;
        var bright = 0.25 + 0.75 * (1 - r) * (0.55 + 0.45 * swirl);

        if (r < 0.22) bright *= 0.25;
        else if (r > 0.96) bright *= 0.5;

        var ch = GLYPHS[(Math.random() * GLYPHS.length) | 0];
        var fs = Math.max(6, step * 0.92);
        g.font = fs + 'px "Cascadia Mono", Consolas, monospace';

        if (r < 0.24) {
          g.fillStyle = 'rgba(90, 6, 6, ' + (0.55 + bright * 0.3) + ')';
        } else {
          g.fillStyle = 'rgba(255, ' + Math.round(40 + bright * 70) + ', ' + Math.round(40 + bright * 50) + ', ' + (0.25 + bright * 0.65) + ')';
        }
        g.fillText(ch, x, y);
      }
    }

    irisSprite = c;
    spriteSize = size;
  }

  function buildStreams() {
    streams = [];
    var cols = Math.max(8, Math.round(W / 46));
    for (var i = 0; i < cols; i++) {
      streams.push({
        x: (i + 0.5) * (W / cols) + (Math.random() - 0.5) * 12,
        y: Math.random() * H,
        speed: 18 + Math.random() * 46,
        len: 6 + ((Math.random() * 10) | 0),
        size: 9 + Math.random() * 4,
        alpha: 0.05 + Math.random() * 0.1
      });
    }
  }

  var mouse = { x: 0.5, y: 0.5 };
  window.addEventListener('pointermove', function (e) {
    mouse.x = e.clientX / window.innerWidth;
    mouse.y = e.clientY / window.innerHeight;
  }, { passive: true });

  window.addEventListener('touchmove', function (e) {
    if (!e.touches[0]) return;
    mouse.x = e.touches[0].clientX / window.innerWidth;
    mouse.y = e.touches[0].clientY / window.innerHeight;
  }, { passive: true });

  function drawEye(t) {
    var cx = eye.cx, cy = eye.cy;
    var rx = eye.rx, ry = eye.ry;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, blink);
    ctx.translate(-cx, -cy);

    var glow = ctx.createRadialGradient(cx, cy, rx * 0.1, cx, cy, rx * 1.5);
    glow.addColorStop(0, 'rgba(190, 20, 20, 0.16)');
    glow.addColorStop(0.45, 'rgba(120, 12, 12, 0.07)');
    glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(cx - rx * 2, cy - rx * 2, rx * 4, rx * 4);

    ctx.strokeStyle = 'rgba(180, 30, 30, 0.22)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.save();
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx * 0.97, ry * 0.97, 0, 0, Math.PI * 2);
    ctx.clip();

    ctx.fillStyle = 'rgba(8, 2, 2, 0.55)';
    ctx.fillRect(cx - rx, cy - ry, rx * 2, ry * 2);

    if (irisSprite) {
      var s = Math.min(ry * 2.1, rx * 1.35);
      var wob = reduce ? 0 : Math.sin(t * 0.7) * 2;
      ctx.globalAlpha = 0.9;
      ctx.drawImage(irisSprite, cx - s / 2 + pupil.x, cy - s / 2 + pupil.y + wob, s, s);
      ctx.globalAlpha = 1;
    }

    var pr = ry * 0.34;
    var pg = ctx.createRadialGradient(cx + pupil.x, cy + pupil.y, 0, cx + pupil.x, cy + pupil.y, pr * 1.6);
    pg.addColorStop(0, 'rgba(12, 0, 0, 0.98)');
    pg.addColorStop(0.7, 'rgba(24, 2, 2, 0.95)');
    pg.addColorStop(1, 'rgba(120, 10, 10, 0)');
    ctx.fillStyle = pg;
    ctx.beginPath();
    ctx.arc(cx + pupil.x, cy + pupil.y, pr * 1.6, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(255, 90, 90, 0.75)';
    ctx.beginPath();
    ctx.arc(cx + pupil.x - pr * 0.35, cy + pupil.y - pr * 0.35, Math.max(1.5, pr * 0.12), 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();

    ctx.strokeStyle = 'rgba(255, 60, 60, ' + (0.25 + 0.2 * Math.sin(t * 2)) + ')';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx * 0.99, ry * 0.99, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.restore();
  }

  function drawStreams(t) {
    ctx.textBaseline = 'top';
    streams.forEach(function (s) {
      s.y += s.speed / 60;
      if (s.y > H + s.len * 16) { s.y = -s.len * 16; s.x = Math.random() * W; }

      for (var i = 0; i < s.len; i++) {
        var y = s.y - i * 16;
        if (y < -20 || y > H + 20) continue;
        ctx.font = s.size + 'px "Cascadia Mono", Consolas, monospace';
        ctx.fillStyle = 'rgba(255, ' + (60 + i * 6) + ', ' + (60 + i * 6) + ', ' + (s.alpha * (1 - i / s.len)) + ')';
        ctx.fillText(GLYPHS[(Math.random() * GLYPHS.length) | 0], s.x, y);
      }
    });
  }

  function drawRing(t) {
    var cx = eye.cx, cy = eye.cy, rr = eye.rx * 0.86;
    var n = 56;
    ctx.save();
    ctx.font = '11px "Cascadia Mono", Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (var i = 0; i < n; i++) {
      var a = (i / n) * Math.PI * 2 + t * 0.3;
      var x = cx + Math.cos(a) * rr;
      var y = cy + Math.sin(a) * rr * 0.64;
      var pulse = 0.18 + 0.62 * Math.abs(Math.sin(t * 1.7 + i * 0.35));
      ctx.fillStyle = 'rgba(255, 70, 70, ' + pulse.toFixed(2) + ')';
      ctx.fillText(GLYPHS[i % GLYPHS.length], x, y);
    }
    ctx.restore();
  }
  function glitch(t) {
    if (reduce) return;
    if (Math.random() > 0.035) return;
    var bands = 2 + ((Math.random() * 3) | 0);
    for (var i = 0; i < bands; i++) {
      var y = Math.random() * H;
      var h = 2 + Math.random() * 10;
      var shift = (Math.random() - 0.5) * 40;
      ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255, 40, 40, 0.10)' : 'rgba(0, 0, 0, 0.35)';
      ctx.fillRect(shift, y, W, h);
    }
    if (Math.random() > 0.7) {
      ctx.fillStyle = 'rgba(255, 30, 30, 0.05)';
      ctx.fillRect(0, 0, W, H);
    }
  }

  function draw(now) {
    var t = (now - t0) / 1000;
    ctx.clearRect(0, 0, W, H);

    drawStreams(t);

    pupil.tx = (mouse.x - 0.5) * eye.rx * 0.22;
    pupil.ty = (mouse.y - 0.5) * eye.ry * 0.42;
    pupil.x += (pupil.tx - pupil.x) * 0.08;
    pupil.y += (pupil.ty - pupil.y) * 0.08;

    if (!reduce) {
      if (now - blinkStart > nextBlink) {
        blinkStart = now;
        nextBlink = 2600 + Math.random() * 3200;
      }
      var bt = now - blinkStart;
      if (bt < 160) blink = 1 - Math.sin((bt / 160) * Math.PI) * 0.92;
      else blink = 1;
    }

    drawRing(t);
    drawEye(t);
    glitch(t);

    requestAnimationFrame(draw);
  }

  window.addEventListener('resize', resize);
  resize();
  requestAnimationFrame(draw);
})();

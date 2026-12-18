/* Blackwell Landscaping - Interactive Blowing Autumn Leaves Canvas
   Smooth 60fps HTML5 Canvas overlay (z-index 1, pointer-events: none). Leaves fade out before reaching the headline, buttons and hint so copy is never obscured.
   Desktop mousemove & mobile touchmove act like a physical gust/leaf-blower.
   Leaves swirl, lift, flutter, and settle naturally back down. */
(function () {
  var canvas = document.getElementById("autumn-leaves-canvas");
  if (!canvas) return;
  var hero = canvas.closest(".hero");
  if (!hero) return;
  var ctx = canvas.getContext("2d");
  if (!ctx) return;

  var reducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var isPaused = false;
  var isVisible = true;
  var dpr = Math.min(window.devicePixelRatio || 1, 2);
  var W = 0;
  var H = 0;
  var leaves = [];
  var bottomInset = 0;
  var pileBand = 46;
  var safeRects = [];

  function measureSafe() {
    var hr = hero.getBoundingClientRect();
    var mobile = W < 768;
    bottomInset = mobile ? 78 : 0;
    pileBand = mobile ? 26 : 46;
    safeRects = [];
    var pad = mobile ? 10 : 18;
    hero.querySelectorAll("[data-leaves-safe]").forEach(function (el) {
      if (getComputedStyle(el).display === "none") return;
      var rects = [];
      if (mobile) {
        // On narrow screens, protect the actual text lines and buttons rather than the whole copy column,
        // so leaves stay visible in the open photo areas beside and between the copy.
        var walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null);
        var node;
        while ((node = walker.nextNode())) {
          if (!node.nodeValue.trim()) continue;
          var range = document.createRange();
          range.selectNodeContents(node);
          var cr = range.getClientRects();
          for (var k = 0; k < cr.length; k++) if (cr[k].width && cr[k].height) rects.push(cr[k]);
        }
        el.querySelectorAll("a,button").forEach(function (b) { rects.push(b.getBoundingClientRect()); });
      }
      if (!rects.length) rects = [el.getBoundingClientRect()];
      rects.forEach(function (r) {
        if (!r.width || !r.height) return;
        safeRects.push({ x0: r.left - hr.left - pad, y0: r.top - hr.top - pad, x1: r.right - hr.left + pad, y1: r.bottom - hr.top + pad });
      });
    });
  }

  function inSafe(x, y) {
    for (var i = 0; i < safeRects.length; i++) {
      var r = safeRects[i];
      if (x > r.x0 && x < r.x1 && y > r.y0 && y < r.y1) return r;
    }
    return null;
  }

  // Fade leaves out smoothly as they drift into the copy / button area
  function safeFade(x, y) {
    var f = 1, feather = 46;
    for (var i = 0; i < safeRects.length; i++) {
      var r = safeRects[i];
      var dx = Math.max(r.x0 - x, 0, x - r.x1);
      var dy = Math.max(r.y0 - y, 0, y - r.y1);
      var d = Math.hypot(dx, dy);
      if (dx === 0 && dy === 0) {
        var inside = Math.min(x - r.x0, r.x1 - x, y - r.y0, r.y1 - y);
        f = Math.min(f, Math.max(0, 0.0 + 0.0 * inside));
      } else {
        f = Math.min(f, Math.min(1, d / feather));
      }
    }
    return f;
  }

  // Natural British autumn leaf tones (oak, beech, chestnut, birch)
  var PALETTE = [
    { fill: "#B55D28", vein: "#7D3B16" },
    { fill: "#C97B2B", vein: "#8E5116" },
    { fill: "#9E4420", vein: "#662811" },
    { fill: "#D49B3E", vein: "#9A6B1F" },
    { fill: "#854B27", vein: "#562E16" },
    { fill: "#B86F35", vein: "#7C471E" }
  ];

  var pointer = {
    x: -9999,
    y: -9999,
    vx: 0,
    vy: 0,
    active: false,
    lastTime: 0
  };

  function rand(min, max) {
    return min + Math.random() * (max - min);
  }

  function makeLeaf(startResting) {
    var col = PALETTE[Math.floor(Math.random() * PALETTE.length)];
    var size = rand(11, 21);
    var groundY = H - bottomInset - rand(4, pileBand);
    return {
      x: rand(12, Math.max(24, W - 12)),
      y: startResting ? groundY : rand(-40, H * 0.85),
      vx: startResting ? 0 : rand(-14, 24),
      vy: startResting ? 0 : rand(14, 34),
      size: size,
      angle: rand(0, Math.PI * 2),
      vAngle: rand(-1.4, 1.4),
      flutterPhase: rand(0, Math.PI * 2),
      flutterSpeed: rand(1.8, 3.4),
      shape: Math.floor(Math.random() * 3), // 0 beech, 1 oak, 2 birch
      fill: col.fill,
      vein: col.vein,
      alpha: rand(0.76, 0.94),
      groundY: groundY,
      resting: startResting,
      restTimer: startResting ? rand(3, 14) : 0
    };
  }

  function resize() {
    var rect = hero.getBoundingClientRect();
    W = Math.max(300, rect.width);
    H = Math.max(320, rect.height);
    measureSafe();
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    var targetCount = W < 768 ? 44 : 78;
    if (leaves.length === 0) {
      for (var i = 0; i < targetCount; i++) {
        // ~60% resting scatter along lower hero edge, ~40% drifting in air
        leaves.push(makeLeaf(i < Math.round(targetCount * 0.6)));
      }
    } else {
      for (var j = 0; j < leaves.length; j++) {
        leaves[j].groundY = H - bottomInset - rand(4, pileBand);
        if (leaves[j].x > W) leaves[j].x = rand(10, W - 10);
        if (leaves[j].resting) leaves[j].y = leaves[j].groundY;
      }
    }
  }

  function drawLeaf(leaf) {
    ctx.save();
    ctx.translate(leaf.x, leaf.y);
    ctx.rotate(leaf.angle);
    var fade = safeFade(leaf.x, leaf.y);
    if (fade <= 0.01) { ctx.restore(); return; }
    ctx.globalAlpha = leaf.alpha * fade;
    var s = leaf.size;

    ctx.fillStyle = leaf.fill;
    ctx.beginPath();
    if (leaf.shape === 0) {
      // Beech oval pointed leaf
      ctx.moveTo(-s, 0);
      ctx.bezierCurveTo(-s * 0.45, -s * 0.62, s * 0.45, -s * 0.56, s, 0);
      ctx.bezierCurveTo(s * 0.45, s * 0.56, -s * 0.45, s * 0.62, -s, 0);
    } else if (leaf.shape === 1) {
      // Lobed oak silhouette
      ctx.moveTo(-s, 0);
      ctx.quadraticCurveTo(-s * 0.65, -s * 0.58, -s * 0.25, -s * 0.34);
      ctx.quadraticCurveTo(0, -s * 0.72, s * 0.35, -s * 0.36);
      ctx.quadraticCurveTo(s * 0.72, -s * 0.5, s, 0);
      ctx.quadraticCurveTo(s * 0.72, s * 0.5, s * 0.35, s * 0.36);
      ctx.quadraticCurveTo(0, s * 0.72, -s * 0.25, s * 0.34);
      ctx.quadraticCurveTo(-s * 0.65, s * 0.58, -s, 0);
    } else {
      // Birch teardrop leaf
      ctx.moveTo(-s * 0.9, 0);
      ctx.bezierCurveTo(-s * 0.5, -s * 0.72, s * 0.35, -s * 0.48, s, 0);
      ctx.bezierCurveTo(s * 0.35, s * 0.48, -s * 0.5, s * 0.72, -s * 0.9, 0);
    }
    ctx.closePath();
    ctx.fill();

    // Subtle stem & central vein
    ctx.strokeStyle = leaf.vein;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(-s * 1.18, 0);
    ctx.lineTo(s * 0.75, 0);
    ctx.stroke();

    ctx.restore();
  }

  function updatePointer(clientX, clientY) {
    var rect = hero.getBoundingClientRect();
    var nx = clientX - rect.left;
    var ny = clientY - rect.top;
    if (nx < -80 || nx > rect.width + 80 || ny < -80 || ny > rect.height + 80) {
      pointer.active = false;
      return;
    }
    var now = performance.now();
    var dt = Math.max(8, now - pointer.lastTime) / 1000;
    if (pointer.active) {
      pointer.vx = Math.max(-900, Math.min(900, (nx - pointer.x) / dt));
      pointer.vy = Math.max(-900, Math.min(900, (ny - pointer.y) / dt));
    } else {
      pointer.vx = 0;
      pointer.vy = 0;
    }
    pointer.x = nx;
    pointer.y = ny;
    pointer.active = true;
    pointer.lastTime = now;
  }

  window.addEventListener("mousemove", function (e) {
    updatePointer(e.clientX, e.clientY);
  }, { passive: true });

  window.addEventListener("touchstart", function (e) {
    if (e.touches && e.touches[0]) {
      pointer.active = false;
      updatePointer(e.touches[0].clientX, e.touches[0].clientY);
    }
  }, { passive: true });

  window.addEventListener("touchmove", function (e) {
    if (e.touches && e.touches[0]) {
      updatePointer(e.touches[0].clientX, e.touches[0].clientY);
    }
  }, { passive: true });

  window.addEventListener("touchend", function () {
    pointer.active = false;
  }, { passive: true });

  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      isVisible = entries[0] && entries[0].isIntersecting;
    }, { threshold: 0.05 });
    io.observe(hero);
  }

  var toggleBtn = document.getElementById("leaves-toggle");
  if (toggleBtn) {
    toggleBtn.addEventListener("click", function () {
      isPaused = !isPaused;
      toggleBtn.textContent = isPaused ? "Resume leaves" : "Pause leaves";
      toggleBtn.setAttribute("aria-pressed", String(isPaused));
    });
  }

  var lastFrame = performance.now();

  function step(now) {
    var dt = Math.min(0.05, (now - lastFrame) / 1000);
    lastFrame = now;

    if (!isPaused && isVisible && !document.hidden) {
      ctx.clearRect(0, 0, W, H);
      var gustRadius = W < 768 ? 118 : 142;
      var pointerFresh = pointer.active && (now - pointer.lastTime) < 160;
      var breeze = Math.sin(now * 0.00055) * 10 + 7;

      for (var i = 0; i < leaves.length; i++) {
        var lf = leaves[i];

        // Check pointer gust (acts like a physical leaf blower)
        if (pointerFresh) {
          var dx = lf.x - pointer.x;
          var dy = lf.y - pointer.y;
          var dist = Math.hypot(dx, dy);
          if (dist < gustRadius && dist > 0.1) {
            var strength = 1 - dist / gustRadius;
            var nx = dx / dist;
            var ny = dy / dist;
            var push = (260 + Math.hypot(pointer.vx, pointer.vy) * 0.35) * strength;
            lf.vx += (nx * push + pointer.vx * 0.18 * strength) * dt * 8;
            lf.vy += (ny * push - 140 * strength + pointer.vy * 0.14 * strength) * dt * 8;
            lf.vAngle += (nx > 0 ? 1 : -1) * strength * 7 * dt;
            lf.resting = false;
          }
        }

        if (lf.resting) {
          // Occasional gentle gust lifts a resting leaf back into the breeze
          lf.restTimer -= dt;
          if (lf.restTimer <= 0) {
            lf.resting = false;
            lf.vy = -rand(28, 62);
            lf.vx = rand(-18, 45);
            lf.vAngle = rand(-2.2, 2.2);
          }
        } else {
          lf.flutterPhase += lf.flutterSpeed * dt;
          // Gravity + gentle autumn breeze + organic flutter
          lf.vx += (breeze + Math.sin(lf.flutterPhase) * 28 - lf.vx * 1.35) * dt;
          lf.vy += (46 + Math.cos(lf.flutterPhase * 0.9) * 16 - lf.vy * 1.15) * dt;

          lf.x += lf.vx * dt;
          lf.y += lf.vy * dt;
          lf.angle += lf.vAngle * dt;
          lf.vAngle *= Math.pow(0.88, dt * 6);

          // Wrap horizontally
          if (lf.x > W + 30) lf.x = -24;
          if (lf.x < -30) lf.x = W + 24;
          if (lf.y < -60) lf.y = -20;

          // Settle naturally on the lower hero ground
          if (lf.y >= lf.groundY && lf.vy > 0) {
            lf.y = lf.groundY;
            lf.vx *= 0.25;
            lf.vy = 0;
            lf.vAngle = 0;
            lf.resting = true;
            lf.restTimer = rand(5, 16);
          }
        }

        drawLeaf(lf);
      }
    }

    if (!reducedMotion) {
      requestAnimationFrame(step);
    }
  }

  resize();
  window.addEventListener("resize", resize);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { measureSafe(); });

  if (reducedMotion) {
    // Calm static autumn scatter along the bottom edge
    ctx.clearRect(0, 0, W, H);
    for (var k = 0; k < leaves.length; k++) {
      leaves[k].y = leaves[k].groundY;
      drawLeaf(leaves[k]);
    }
    if (toggleBtn) toggleBtn.style.display = "none";
  } else {
    requestAnimationFrame(step);
  }
})();

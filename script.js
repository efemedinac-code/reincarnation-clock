(function () {
  'use strict';

  /* ── DOM ───────────────────────────────────────────────── */
  var infCanvas = document.getElementById('infinity-canvas');
  var infCtx    = infCanvas.getContext('2d');
  var canvas    = document.getElementById('clock');
  var ctx       = canvas.getContext('2d');
  var btn       = document.getElementById('btn');
  var livesEl   = document.getElementById('lives');

  /* ══════════════════════════════════════════════════════════
     INFINITY SYMBOL — two circles ⌀41.18px, stroke 16px
  ══════════════════════════════════════════════════════════ */
  (function () {
    var IW  = infCanvas.width;
    var IH  = infCanvas.height;
    var d   = 41.18;
    var rad = d / 2;
    var sw  = 16;
    var cx1 = (IW - d * 2) / 2 + rad;
    var cy  = IH / 2;

    infCtx.strokeStyle = '#111';
    infCtx.lineWidth   = sw;

    infCtx.beginPath();
    infCtx.arc(cx1, cy, rad, 0, Math.PI * 2);
    infCtx.stroke();

    infCtx.beginPath();
    infCtx.arc(cx1 + d, cy, rad, 0, Math.PI * 2);
    infCtx.stroke();
  })();

  /* ══════════════════════════════════════════════════════════
     CLOCK  —  canvas 740 × 740 px

     FIX 1: Ring was getting clipped.
     The arc centre must be inset by half the stroke width so
     the outer edge of the stroke never touches the canvas edge.
     stroke width = 28px → half = 14px
     arc centre = 370, arc radius = 370 - 14 = 356
     outer edge = 356 + 14 = 370  ✓ (flush with canvas edge)
     inner edge = 356 - 14 = 342

     FIX 2: Centre pivot dot enlarged to match reference.
     Reference shows a clearly visible bold dot — set to 22px.
  ══════════════════════════════════════════════════════════ */
  var W  = 740;
  var H  = 740;
  canvas.width  = W;
  canvas.height = H;

  var CX = W / 2;   // 370
  var CY = H / 2;   // 370

  var STROKE_W  = 28;                        // ring stroke width
  var RING_R    = CX - STROKE_W / 2;         // 370 - 14 = 356  ← arc radius
  var INNER_R   = RING_R - STROKE_W / 2;     // 356 - 14 = 342  ← usable interior

  /* Hand lengths — must stay within INNER_R (342px) */
  var WH_L = Math.min(323, INNER_R - 4);    // 319px
  var WH_W = 40;
  var WH_R = 20;

  var RH_L = Math.min(364, INNER_R - 4);    // 338px
  var RH_W = 11;

  /* Pivot dot radius — enlarged to match reference */
  var PIVOT_R = 22;

  var TWO_PI = Math.PI * 2;
  var TWELVE = -Math.PI / 2;

  /* ── Angle helpers ─────────────────────────────────────── */
  function secToAngle(s) {
    return TWELVE + (s / 60) * TWO_PI;
  }

  var resetEpoch = null;

  function currentAngle() {
    if (resetEpoch !== null) {
      var e = (Date.now() - resetEpoch) / 1000;
      return secToAngle(e % 60);
    }
    var n = new Date();
    return secToAngle(n.getSeconds() + n.getMilliseconds() / 1000);
  }

  /* ── Draw ──────────────────────────────────────────────── */
  function draw(redAngle) {
    ctx.clearRect(0, 0, W, H);

    /* 1. Ring — centred so stroke never clips canvas edge */
    ctx.beginPath();
    ctx.arc(CX, CY, RING_R, 0, TWO_PI);
    ctx.strokeStyle = '#111';
    ctx.lineWidth   = STROKE_W;
    ctx.stroke();

    /* 2. White hand — rounded-rect pill, pivot at CX/CY */
    ctx.save();
    ctx.translate(CX, CY);
    ctx.rotate(TWELVE);

    var hw = WH_W / 2;
    var cr = WH_R;
    var tl = WH_L;

    ctx.beginPath();
    ctx.moveTo(0, -hw);
    ctx.lineTo(tl - cr, -hw);
    ctx.arcTo(tl, -hw,  tl,  -hw + cr, cr);
    ctx.lineTo(tl,  hw - cr);
    ctx.arcTo(tl,  hw,  tl - cr, hw,   cr);
    ctx.lineTo(0,  hw);
    ctx.closePath();
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.restore();

    /* 3. Red hand — rectangle from pivot */
    ctx.save();
    ctx.translate(CX, CY);
    ctx.rotate(redAngle);
    ctx.beginPath();
    ctx.rect(0, -RH_W / 2, RH_L, RH_W);
    ctx.fillStyle = '#f12010';
    ctx.fill();
    ctx.restore();

    /* 4. Centre pivot dot — enlarged */
    ctx.beginPath();
    ctx.arc(CX, CY, PIVOT_R, 0, TWO_PI);
    ctx.fillStyle = '#111';
    ctx.fill();
  }

  /* ── Live clock loop ───────────────────────────────────── */
  var rafId     = null;
  var animating = false;

  function tick() {
    if (animating) return;
    draw(currentAngle());
    rafId = requestAnimationFrame(tick);
  }

  /* ── Reincarnation animation ───────────────────────────── */
  var ANIM_MS  = 900;
  var animT0   = null;
  var animFrom = 0;
  var animDist = 0;

  function easeInOut(t) {
    return t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t;
  }

  function norm(a) {
    return ((a % TWO_PI) + TWO_PI) % TWO_PI;
  }

  function resetFrame(ts) {
    if (!animT0) animT0 = ts;
    var p = Math.min((ts - animT0) / ANIM_MS, 1);
    draw(animFrom + animDist * easeInOut(p));

    if (p < 1) {
      rafId = requestAnimationFrame(resetFrame);
    } else {
      draw(TWELVE);
      resetEpoch   = Date.now();
      animating    = false;
      animT0       = null;
      btn.disabled = false;

      livesEl.style.transition = 'none';
      livesEl.style.opacity    = '0';
      setTimeout(function () {
        livesEl.textContent      = 'infinite';
        livesEl.style.transition = 'opacity 0.45s ease';
        livesEl.style.opacity    = '1';
      }, 100);

      tick();
    }
  }

  /* ── Button ────────────────────────────────────────────── */
  btn.addEventListener('click', function () {
    if (animating) return;
    cancelAnimationFrame(rafId);
    animating = true;
    animT0    = null;

    var from   = norm(currentAngle());
    var to     = norm(TWELVE);
    var travel = (to - from + TWO_PI) % TWO_PI;
    if (travel < 0.15) travel = TWO_PI;

    animFrom = from;
    animDist = travel;

    btn.disabled = true;
    rafId = requestAnimationFrame(resetFrame);
  });

  /* ── Boot ──────────────────────────────────────────────── */
  draw(currentAngle());
  tick();

}());

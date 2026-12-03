/**
 * ============================================================================
 * FLOATING HEART & SPARKLE ATMOSPHERIC BACKGROUND ENGINE
 * ============================================================================
 * Pre-renders soft heart & sparkle sprites onto offscreen canvases for smooth
 * 60fps rendering on mobile and desktop without DOM bloat.
 */

window.FloatingHearts = (() => {
  const prefersReducedMotion = () =>
    window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  let canvas = null;
  let ctx = null;
  let particles = [];
  let sprites = [];
  let sparkleSprites = [];
  let rafId = null;
  let lastTs = 0;

  const HEART_PALETTE = [
    { fill: "rgba(243, 200, 212, 0.92)", stroke: "rgba(199, 107, 131, 0.45)", blur: 0 },
    { fill: "rgba(232, 166, 183, 0.9)", stroke: "rgba(199, 107, 131, 0.38)", blur: 0.6 },
    { fill: "rgba(199, 107, 131, 0.72)", stroke: "rgba(140, 61, 82, 0.25)", blur: 1 },
    { fill: "rgba(220, 210, 240, 0.88)", stroke: "rgba(155, 135, 190, 0.35)", blur: 0.8 },
    { fill: "rgba(232, 166, 183, 0.68)", stroke: "none", blur: 2 }
  ];

  function createHeartSprite(style) {
    const size = 64;
    const off = document.createElement("canvas");
    off.width = size;
    off.height = size;
    const octx = off.getContext("2d");

    octx.save();
    octx.translate(size / 2, size / 2 + 3);
    octx.scale(1.38, 1.38);
    if (style.blur > 0) {
      octx.filter = `blur(${style.blur}px)`;
    }

    octx.beginPath();
    octx.moveTo(0, 10);
    octx.bezierCurveTo(-14, 1, -15, -12, -7.5, -13);
    octx.bezierCurveTo(-3, -13.5, 0, -9.5, 0, -7);
    octx.bezierCurveTo(0, -9.5, 3, -13.5, 7.5, -13);
    octx.bezierCurveTo(15, -12, 14, 1, 0, 10);
    octx.closePath();

    octx.fillStyle = style.fill;
    octx.fill();

    if (style.stroke && style.stroke !== "none") {
      octx.lineWidth = 1.15;
      octx.strokeStyle = style.stroke;
      octx.stroke();
    }
    octx.restore();
    return off;
  }

  function createSparkleSprite(color) {
    const size = 32;
    const off = document.createElement("canvas");
    off.width = size;
    off.height = size;
    const octx = off.getContext("2d");
    const cx = size / 2;
    const cy = size / 2;

    const grad = octx.createRadialGradient(cx, cy, 1, cx, cy, 11);
    grad.addColorStop(0, color);
    grad.addColorStop(1, "rgba(255, 248, 242, 0)");
    octx.fillStyle = grad;
    octx.beginPath();
    octx.arc(cx, cy, 11, 0, Math.PI * 2);
    octx.fill();

    // Subtle 4-point star glint
    octx.fillStyle = "#FFFCF8";
    octx.beginPath();
    octx.moveTo(cx, cy - 6);
    octx.quadraticCurveTo(cx + 1, cy - 1, cx + 6, cy);
    octx.quadraticCurveTo(cx + 1, cy + 1, cx, cy + 6);
    octx.quadraticCurveTo(cx - 1, cy + 1, cx - 6, cy);
    octx.quadraticCurveTo(cx - 1, cy - 1, cx, cy - 6);
    octx.fill();
    return off;
  }

  function spawnParticle(isSparkle, startBottom = false) {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const depth = 0.35 + Math.random() * 0.65;
    // Prefer side margins slightly on wider viewports so photographs stay primary
    let xRatio = Math.random();
    if (w >= 900 && !isSparkle && Math.random() < 0.58) {
      xRatio = Math.random() < 0.5 ? Math.random() * 0.24 : 0.76 + Math.random() * 0.24;
    }

    return {
      isSparkle,
      spriteIdx: isSparkle
        ? Math.floor(Math.random() * sparkleSprites.length)
        : Math.floor(Math.random() * sprites.length),
      x: xRatio * w,
      y: startBottom ? h + 28 + Math.random() * 60 : Math.random() * h,
      depth,
      size: isSparkle ? 12 + depth * 12 : 20 + depth * 28,
      vy: -(11 + depth * 16),
      swayAmp: 10 + Math.random() * 18,
      swayFreq: 0.35 + Math.random() * 0.45,
      phase: Math.random() * Math.PI * 2,
      rot: (Math.random() - 0.5) * 0.4,
      rotSpeed: (Math.random() - 0.5) * 0.16,
      baseAlpha: isSparkle ? 0.32 + depth * 0.35 : 0.36 + depth * 0.34
    };
  }

  function populate() {
    const isMobile = window.innerWidth < 640;
    const heartCount = isMobile ? 16 : 28;
    const sparkleCount = isMobile ? 6 : 10;

    particles = [];
    for (let i = 0; i < heartCount; i++) {
      particles.push(spawnParticle(false, false));
    }
    for (let i = 0; i < sparkleCount; i++) {
      particles.push(spawnParticle(true, false));
    }
  }

  function resize() {
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = window.innerWidth;
    const h = window.innerHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function frame(ts) {
    if (document.hidden) {
      rafId = null;
      return;
    }
    const dt = Math.min(0.05, (ts - (lastTs || ts)) / 1000);
    lastTs = ts;

    const w = window.innerWidth;
    const h = window.innerHeight;
    ctx.clearRect(0, 0, w, h);

    const timeSec = ts / 1000;

    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      p.y += p.vy * dt;
      p.rot += p.rotSpeed * dt;

      if (p.y < -36) {
        particles[i] = spawnParticle(p.isSparkle, true);
        continue;
      }

      const swayX = Math.sin(timeSec * p.swayFreq + p.phase) * p.swayAmp;
      const drawX = p.x + swayX;

      // Soft fade near top and bottom edges
      const edgeFade = Math.min(1, Math.min(p.y + 20, h - p.y + 20) / 110);
      const twinkle = p.isSparkle ? 0.65 + 0.35 * Math.sin(timeSec * 2.2 + p.phase) : 1;
      const alpha = Math.max(0, p.baseAlpha * edgeFade * twinkle);

      const sprite = p.isSparkle ? sparkleSprites[p.spriteIdx] : sprites[p.spriteIdx];
      if (!sprite) continue;

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(drawX, p.y);
      ctx.rotate(p.rot);
      ctx.drawImage(sprite, -p.size / 2, -p.size / 2, p.size, p.size);
      ctx.restore();
    }

    rafId = requestAnimationFrame(frame);
  }

  function start() {
    if (rafId || prefersReducedMotion() || document.hidden) return;
    lastTs = performance.now();
    rafId = requestAnimationFrame(frame);
  }

  function stop() {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  }

  function init() {
    canvas = document.getElementById("floating-hearts-canvas");
    if (!canvas || prefersReducedMotion()) return;

    ctx = canvas.getContext("2d");
    sprites = HEART_PALETTE.map(createHeartSprite);
    sparkleSprites = [
      createSparkleSprite("rgba(232, 166, 183, 0.72)"),
      createSparkleSprite("rgba(220, 210, 240, 0.75)"),
      createSparkleSprite("rgba(235, 198, 164, 0.68)")
    ];

    resize();
    populate();
    start();

    let resizeTimer = null;
    window.addEventListener("resize", () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        resize();
        populate();
      }, 220);
    });

    document.addEventListener("visibilitychange", () => {
      if (document.hidden) {
        stop();
      } else {
        start();
      }
    });
  }

  return { init };
})();

/**
 * ============================================================================
 * SECTION 06 — REALISTIC GRAPHITE PENCIL PORTRAIT DRAWING REVEAL
 * ============================================================================
 * Supports both scroll-scrubbed progress (`setProgress(0..1)`) inside the
 * pinned sketchbook scene and standalone timed playback (`replay()`).
 */

window.PortraitSketch = (() => {
  const SKETCH_WEBP = "assets/portraits/pencil-sketch.webp";
  const SKETCH_PNG = "assets/portraits/pencil-sketch.png";
  const TOTAL_DURATION_MS = 6000;

  let canvas = null;
  let ctx = null;
  let maskCanvas = null;
  let maskCtx = null;
  let svgOverlay = null;
  let pencilEl = null;
  let stageEl = null;
  let sketchImg = null;
  let strokes = [];
  let hatchStrokes = [];
  let rafId = null;
  let isPlaying = false;
  let lastProgress = 0;
  let lastHatchIdx = 0;
  let pendingProgress = null;

  const prefersReducedMotion = () =>
    window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function loadImageWithFallback() {
    return new Promise((resolve) => {
      const img = new Image();
      img.decoding = "async";
      img.onload = () => resolve(img);
      img.onerror = () => {
        const fallback = new Image();
        fallback.onload = () => resolve(fallback);
        fallback.src = SKETCH_PNG;
      };
      img.src = SKETCH_WEBP;
    });
  }

  function buildHatchSchedule(w, h) {
    const list = [];
    const step = 18;
    for (let d = -h; d < w + h; d += step) {
      list.push({ x1: d, y1: 0, x2: d - h * 0.85, y2: h, width: 26, alpha: 0.72 });
    }
    for (let d = -h; d < w + h; d += step * 1.15) {
      list.push({ x1: d, y1: h, x2: d - h * 0.78, y2: 0, width: 32, alpha: 0.9 });
    }
    return list;
  }

  function sizeCanvases() {
    if (!canvas || !stageEl) return;
    const rect = stageEl.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(240, Math.round(rect.width * dpr));
    const h = Math.max(360, Math.round(rect.height * dpr));

    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
      maskCanvas.width = w;
      maskCanvas.height = h;
      hatchStrokes = buildHatchSchedule(w, h);
      lastHatchIdx = 0;
    }
  }

  function initSVGStrokes() {
    if (!svgOverlay) return;
    const elements = svgOverlay.querySelectorAll(".sketch-stroke");
    strokes = [];
    elements.forEach((el) => {
      if (typeof el.getTotalLength === "function") {
        const len = el.getTotalLength();
        el.style.strokeDasharray = `${len}`;
        el.style.strokeDashoffset = `${len}`;
        strokes.push({ el, len });
      }
    });
  }

  function updatePencilPosition(xRatio, yRatio, wobbleSeed) {
    if (!pencilEl || !stageEl) return;
    const rect = stageEl.getBoundingClientRect();
    const px = xRatio * rect.width;
    const py = yRatio * rect.height;
    const offsetX = -pencilEl.offsetWidth * 0.06;
    const offsetY = -pencilEl.offsetHeight * 0.94;
    const tilt = -6 + Math.sin(wobbleSeed * 0.04) * 4.5;
    pencilEl.style.transform = `translate3d(${px + offsetX}px, ${py + offsetY}px, 0) rotate(${tilt}deg)`;
  }

  function renderAtProgress(rawP) {
    const t = Math.max(0, Math.min(1, rawP));
    if (!canvas || !ctx || !sketchImg) {
      pendingProgress = t;
      return;
    }

    sizeCanvases();

    if (prefersReducedMotion() || t >= 0.995) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(sketchImg, 0, 0, canvas.width, canvas.height);
      strokes.forEach(({ el }) => {
        el.style.strokeDashoffset = "0";
      });
      if (svgOverlay) svgOverlay.classList.add("is-settled");
      if (pencilEl) pencilEl.style.opacity = "0";
      lastProgress = 1;
      return;
    }

    if (svgOverlay) svgOverlay.classList.remove("is-settled");

    // Reset hatch mask if scrubbing backward
    if (t < lastProgress) {
      maskCtx.clearRect(0, 0, maskCanvas.width, maskCanvas.height);
      lastHatchIdx = 0;
    }

    // 1. SVG contour tracing (0 -> 0.56)
    const contourProgress = Math.min(1, t / 0.56);
    let activePoint = null;
    const totalStrokes = strokes.length;

    if (totalStrokes > 0) {
      const scaled = contourProgress * totalStrokes;
      const activeIdx = Math.min(totalStrokes - 1, Math.floor(scaled));
      strokes.forEach((stroke, idx) => {
        if (idx < activeIdx) {
          stroke.el.style.strokeDashoffset = "0";
        } else if (idx === activeIdx) {
          const localT = scaled - activeIdx;
          const drawn = stroke.len * localT;
          stroke.el.style.strokeDashoffset = `${Math.max(0, stroke.len - drawn)}`;
          if (typeof stroke.el.getPointAtLength === "function") {
            activePoint = stroke.el.getPointAtLength(drawn);
          }
        } else {
          stroke.el.style.strokeDashoffset = `${stroke.len}`;
        }
      });
    }

    // 2. Diagonal graphite hatch reveal mask (0.1 -> 0.94)
    const shadeProgress = Math.max(0, Math.min(1, (t - 0.1) / 0.84));
    const targetHatchIdx = Math.floor(shadeProgress * hatchStrokes.length);

    if (targetHatchIdx > lastHatchIdx) {
      maskCtx.save();
      maskCtx.lineCap = "round";
      for (let i = lastHatchIdx; i < targetHatchIdx; i++) {
        const h = hatchStrokes[i];
        maskCtx.strokeStyle = `rgba(0, 0, 0, ${h.alpha})`;
        maskCtx.lineWidth = h.width;
        maskCtx.beginPath();
        maskCtx.moveTo(h.x1, h.y1);
        maskCtx.lineTo(h.x2, h.y2);
        maskCtx.stroke();
      }
      maskCtx.restore();
      lastHatchIdx = targetHatchIdx;
    }

    if (activePoint) {
      const rx = (activePoint.x / 960) * maskCanvas.width;
      const ry = (activePoint.y / 1440) * maskCanvas.height;
      const brushR = maskCanvas.width * 0.09;
      const grad = maskCtx.createRadialGradient(rx, ry, 2, rx, ry, brushR);
      grad.addColorStop(0, "rgba(0,0,0,0.48)");
      grad.addColorStop(1, "rgba(0,0,0,0)");
      maskCtx.fillStyle = grad;
      maskCtx.beginPath();
      maskCtx.arc(rx, ry, brushR, 0, Math.PI * 2);
      maskCtx.fill();
    }

    // 3. Composite graphite portrait through hatch mask
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.save();
    ctx.drawImage(maskCanvas, 0, 0);
    ctx.globalCompositeOperation = "source-in";
    ctx.drawImage(sketchImg, 0, 0, canvas.width, canvas.height);
    ctx.restore();

    if (t > 0.88) {
      const finishAlpha = (t - 0.88) / 0.12;
      ctx.save();
      ctx.globalAlpha = finishAlpha;
      ctx.drawImage(sketchImg, 0, 0, canvas.width, canvas.height);
      ctx.restore();
    }

    // 4. Position illustrated wooden pencil nib
    if (pencilEl) {
      pencilEl.style.opacity = t > 0.02 ? (t > 0.94 ? `${Math.max(0, 1 - (t - 0.94) / 0.06)}` : "1") : "0";
      if (t < 0.56 && activePoint) {
        updatePencilPosition(activePoint.x / 960, activePoint.y / 1440, t * 5000);
      } else {
        const sweepT = Math.max(0, (t - 0.56) / 0.38);
        const px = 0.22 + 0.56 * (0.5 + 0.5 * Math.sin(sweepT * Math.PI * 6));
        const py = 0.18 + 0.68 * sweepT;
        updatePencilPosition(px, py, t * 5000);
      }
    }

    lastProgress = t;
  }

  function playAnimation() {
    if (!canvas || !ctx || !sketchImg) {
      pendingProgress = 0;
      return;
    }
    if (prefersReducedMotion()) {
      renderAtProgress(1);
      return;
    }

    if (rafId) cancelAnimationFrame(rafId);
    maskCtx.clearRect(0, 0, maskCanvas.width, maskCanvas.height);
    lastHatchIdx = 0;
    lastProgress = 0;
    isPlaying = true;

    const start = performance.now();
    function tick(now) {
      const t = Math.min(1, (now - start) / TOTAL_DURATION_MS);
      renderAtProgress(t);
      if (t < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        isPlaying = false;
        rafId = null;
      }
    }
    rafId = requestAnimationFrame(tick);
  }

  async function init() {
    canvas = document.getElementById("portrait-canvas");
    stageEl = document.getElementById("portrait-stage");
    svgOverlay = document.getElementById("portrait-lines-svg");
    pencilEl = document.getElementById("drawing-pencil");
    const replayBtn = document.getElementById("replay-portrait-btn");

    if (!canvas || !stageEl) return;

    ctx = canvas.getContext("2d");
    maskCanvas = document.createElement("canvas");
    maskCtx = maskCanvas.getContext("2d");

    sketchImg = await loadImageWithFallback();
    sizeCanvases();
    initSVGStrokes();

    if (prefersReducedMotion()) {
      renderAtProgress(1);
    } else if (pendingProgress !== null) {
      const p = pendingProgress;
      pendingProgress = null;
      renderAtProgress(p);
    }

    window.addEventListener("resize", () => {
      if (!isPlaying && lastProgress > 0) {
        const prev = lastProgress;
        lastProgress = 1.1; // force clean re-composite on new canvas size
        renderAtProgress(prev);
      }
    });

    if (replayBtn) {
      replayBtn.addEventListener("click", () => {
        playAnimation();
      });
    }
  }

  return {
    init,
    setProgress(p) {
      if (!isPlaying) renderAtProgress(p);
    },
    triggerOnce() {
      if (lastProgress < 0.15 && !isPlaying) playAnimation();
    },
    replay: playAnimation
  };
})();

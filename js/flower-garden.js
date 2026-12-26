/**
 * ============================================================================
 * GOLDEN FLOWER MEADOW -> PORTRAIT TRANSITION BOX (WITH KHAT.MP3)
 * ============================================================================
 * Renders a 3D-projected botanical yellow-flower heart meadow with varied
 * blossoms, fluttering butterflies, and a realistic transition where petals
 * lift from the garden and bloom into her photograph, paired with Khat.mp3.
 */

window.FlowerGardenBox = (() => {
  const PHOTO_SRC = "assets/photos/memory10.jpeg";
  const KHAT_PRIMARY = "assets/music/Khat.mp3";
  const KHAT_FALLBACK = "assets/music/khat.mp3";

  const STAGE_SPIRAL_END = 3.1;
  const STAGE_ASSEMBLE_END = 7.5;
  const STAGE_REVEAL_END = 9.8;

  const prefersReducedMotion = () =>
    window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  let canvas = null;
  let ctx = null;
  let sectionEl = null;
  let boxEl = null;
  let playBtn = null;
  let replayBtn = null;
  let statusEl = null;

  let audio = null;
  let audioReady = false;
  let audioFailed = false;
  let isAudioPlaying = false;

  let flowerSprites = [];
  let leafSprite = null;
  let whitePetalSprite = null;
  let portraitImg = null;
  let meadow = [];
  let portraitPetals = [];
  let butterflies = [];
  let fireflies = [];
  let stars = [];

  let rafId = null;
  let isVisible = true;
  let hasAutoBloomed = false;
  let mode = "idle"; // "idle" | "playing" | "complete"
  let animStartMs = 0;
  let lastT = 0;
  let width = 800;
  let height = 540;

  /* ------------------------------------------------------------------------
     Botanical Sprite Generation (Realistic Shaded Multi-Species Flowers)
     ------------------------------------------------------------------------ */
  function createFlowerSprite(spec) {
    const s = 96;
    const c = document.createElement("canvas");
    c.width = s;
    c.height = s;
    const x = c.getContext("2d");
    const cx = s / 2;
    const cy = s / 2;

    // Soft ambient shadow behind bloom
    const glow = x.createRadialGradient(cx, cy, 4, cx, cy, 44);
    glow.addColorStop(0, spec.glow || "rgba(255, 224, 120, 0.25)");
    glow.addColorStop(1, "rgba(0, 0, 0, 0)");
    x.fillStyle = glow;
    x.beginPath();
    x.arc(cx, cy, 44, 0, Math.PI * 2);
    x.fill();

    // Outer petal ring
    for (let i = 0; i < spec.petals; i++) {
      const ang = (i / spec.petals) * Math.PI * 2;
      x.save();
      x.translate(cx, cy);
      x.rotate(ang);
      const grad = x.createLinearGradient(0, -4, 0, -40);
      grad.addColorStop(0, spec.innerPetal);
      grad.addColorStop(0.55, spec.midPetal);
      grad.addColorStop(1, spec.tipPetal);
      x.fillStyle = grad;
      x.beginPath();
      x.ellipse(0, -23, spec.petalW, 18, 0, 0, Math.PI * 2);
      x.fill();
      x.restore();
    }

    // Optional second offset petal layer for marigold/sunflower fullness
    if (spec.layered) {
      for (let i = 0; i < spec.petals; i++) {
        const ang = ((i + 0.5) / spec.petals) * Math.PI * 2;
        x.save();
        x.translate(cx, cy);
        x.rotate(ang);
        const grad = x.createLinearGradient(0, -2, 0, -28);
        grad.addColorStop(0, spec.tipPetal);
        grad.addColorStop(1, spec.innerPetal);
        x.fillStyle = grad;
        x.beginPath();
        x.ellipse(0, -16, spec.petalW * 0.78, 12, 0, 0, Math.PI * 2);
        x.fill();
        x.restore();
      }
    }

    // Botanical center disc + pollen stamen highlight
    const cg = x.createRadialGradient(cx - 2, cy - 2, 1, cx, cy, spec.centerR);
    cg.addColorStop(0, spec.centerHi);
    cg.addColorStop(1, spec.centerEdge);
    x.fillStyle = cg;
    x.beginPath();
    x.arc(cx, cy, spec.centerR, 0, Math.PI * 2);
    x.fill();

    return c;
  }

  function createLeafSprite() {
    const c = document.createElement("canvas");
    c.width = 64;
    c.height = 64;
    const x = c.getContext("2d");
    x.translate(32, 32);
    x.rotate(-0.5);
    const g = x.createLinearGradient(-20, 0, 20, 0);
    g.addColorStop(0, "#2F472B");
    g.addColorStop(0.5, "#4A6940");
    g.addColorStop(1, "#2A3F26");
    x.fillStyle = g;
    x.beginPath();
    x.ellipse(0, 0, 22, 8, 0, 0, Math.PI * 2);
    x.fill();
    return c;
  }

  function createWhitePetalSprite() {
    const c = document.createElement("canvas");
    c.width = 40;
    c.height = 40;
    const x = c.getContext("2d");
    const g = x.createRadialGradient(20, 20, 2, 20, 20, 18);
    g.addColorStop(0, "rgba(255,255,255,1)");
    g.addColorStop(0.7, "rgba(255,255,255,0.88)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    x.fillStyle = g;
    x.beginPath();
    x.ellipse(20, 20, 16, 11, 0.3, 0, Math.PI * 2);
    x.fill();
    return c;
  }

  function buildSprites() {
    const specs = [
      // 0: Golden Marigold (dominant yellow)
      {
        petals: 11,
        petalW: 8.5,
        layered: true,
        innerPetal: "#D97706",
        midPetal: "#F7B731",
        tipPetal: "#FFE47A",
        centerR: 8,
        centerHi: "#B45309",
        centerEdge: "#6B2D05",
        glow: "rgba(255, 208, 86, 0.3)"
      },
      // 1: Yellow Buttercup (dominant yellow)
      {
        petals: 6,
        petalW: 11.5,
        layered: false,
        innerPetal: "#F4A61D",
        midPetal: "#FFD644",
        tipPetal: "#FFF09E",
        centerR: 7,
        centerHi: "#FFEFA6",
        centerEdge: "#C97A10",
        glow: "rgba(255, 226, 112, 0.28)"
      },
      // 2: Honey Sunflower (dominant yellow)
      {
        petals: 14,
        petalW: 6.2,
        layered: true,
        innerPetal: "#E59412",
        midPetal: "#FFCA3A",
        tipPetal: "#FFE885",
        centerR: 10.5,
        centerHi: "#6A3D1D",
        centerEdge: "#361D0B",
        glow: "rgba(255, 198, 60, 0.26)"
      },
      // 3: Cream Chamomile / White Daisy
      {
        petals: 10,
        petalW: 6.8,
        layered: false,
        innerPetal: "#F3E6D0",
        midPetal: "#FFF9EE",
        tipPetal: "#FFFFFF",
        centerR: 8.5,
        centerHi: "#FFD23F",
        centerEdge: "#D98A08",
        glow: "rgba(255, 245, 210, 0.22)"
      },
      // 4: Soft Blush Rose Accent
      {
        petals: 7,
        petalW: 10.5,
        layered: true,
        innerPetal: "#D87A93",
        midPetal: "#F3B5C5",
        tipPetal: "#FFE5EC",
        centerR: 6.5,
        centerHi: "#FFE082",
        centerEdge: "#C27D2C",
        glow: "rgba(243, 181, 197, 0.22)"
      },
      // 5: Soft Lavender Wildflower Accent
      {
        petals: 6,
        petalW: 9.5,
        layered: false,
        innerPetal: "#A48FD1",
        midPetal: "#DCD2F0",
        tipPetal: "#F4F0FC",
        centerR: 6,
        centerHi: "#FFF1B8",
        centerEdge: "#B98B2B",
        glow: "rgba(220, 210, 240, 0.2)"
      }
    ];
    flowerSprites = specs.map(createFlowerSprite);
    leafSprite = createLeafSprite();
    whitePetalSprite = createWhitePetalSprite();
  }

  /* ------------------------------------------------------------------------
     Heart Meadow Geometry & Particle Population
     ------------------------------------------------------------------------ */
  function heartPoint(t) {
    return [
      16 * Math.pow(Math.sin(t), 3),
      -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t))
    ];
  }

  function buildSceneEntities() {
    const isMobile = window.innerWidth < 640;
    const HEART_SCALE = 0.34;
    const rimPoints = [];
    for (let i = 0; i < 160; i++) {
      const [hx, hz] = heartPoint((i / 160) * Math.PI * 2);
      rimPoints.push([hx * HEART_SCALE, hz * HEART_SCALE]);
    }

    function insideHeart(x, z) {
      let inside = false;
      for (let i = 0, j = rimPoints.length - 1; i < rimPoints.length; j = i++) {
        const [xi, zi] = rimPoints[i];
        const [xj, zj] = rimPoints[j];
        if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) {
          inside = !inside;
        }
      }
      return inside;
    }

    meadow = [];

    // Ground leaves inside heart for lush realism
    const leafCount = isMobile ? 220 : 420;
    for (let n = 0; n < leafCount; ) {
      const x = (Math.random() - 0.5) * 12;
      const z = (Math.random() - 0.5) * 11;
      if (!insideHeart(x, z)) continue;
      n++;
      meadow.push({
        isLeaf: true,
        x,
        y: 0.03,
        z,
        size: 0.35 + Math.random() * 0.25,
        rot: Math.random() * Math.PI * 2,
        phase: Math.random() * Math.PI * 2
      });
    }

    // Glowing cream/yellow heart border blossoms
    const rimCount = isMobile ? 130 : 210;
    for (let i = 0; i < rimCount; i++) {
      const [hx, hz] = heartPoint((i / rimCount) * Math.PI * 2);
      meadow.push({
        isLeaf: false,
        sprite: i % 3 === 0 ? 3 : 1,
        x: hx * HEART_SCALE + (Math.random() - 0.5) * 0.22,
        y: 0.22 + Math.random() * 0.08,
        z: hz * HEART_SCALE + (Math.random() - 0.5) * 0.22,
        size: 0.36 + Math.random() * 0.14,
        rot: Math.random() * Math.PI * 2,
        phase: Math.random() * Math.PI * 2,
        rim: true
      });
    }

    // Dominant golden-yellow interior heart blooms + delicate companion wildflowers
    const heartFlowers = isMobile ? 520 : 920;
    for (let n = 0; n < heartFlowers; ) {
      const x = (Math.random() - 0.5) * 12;
      const z = (Math.random() - 0.5) * 11;
      if (!insideHeart(x, z)) continue;
      n++;
      // ~76% yellow blooms (0,1,2), ~24% cream/blush/lavender accents (3,4,5)
      const r = Math.random();
      const spriteIdx = r < 0.28 ? 0 : r < 0.56 ? 1 : r < 0.76 ? 2 : r < 0.87 ? 3 : r < 0.94 ? 4 : 5;
      meadow.push({
        isLeaf: false,
        sprite: spriteIdx,
        x,
        y: 0.1 + Math.random() * 0.22,
        z,
        size: 0.26 + Math.random() * 0.22,
        rot: Math.random() * Math.PI * 2,
        phase: Math.random() * Math.PI * 2,
        rim: false
      });
    }

    // Surrounding outer meadow wildflowers
    const outerCount = isMobile ? 220 : 460;
    for (let n = 0; n < outerCount; ) {
      const a = Math.random() * Math.PI * 2;
      const dist = 5.6 + Math.random() * 11;
      const x = Math.cos(a) * dist;
      const z = Math.sin(a) * dist;
      if (insideHeart(x, z)) continue;
      n++;
      const r = Math.random();
      const spriteIdx = r < 0.62 ? Math.floor(Math.random() * 3) : 3 + Math.floor(Math.random() * 3);
      meadow.push({
        isLeaf: false,
        sprite: spriteIdx,
        x,
        y: 0.08 + Math.random() * 0.16,
        z,
        size: 0.22 + Math.random() * 0.18,
        rot: Math.random() * Math.PI * 2,
        phase: Math.random() * Math.PI * 2,
        dim: true
      });
    }

    // Butterflies fluttering above the yellow flowers
    const bfCount = isMobile ? 16 : 28;
    const bfColors = ["#FFE072", "#FFF4C2", "#F8C6D4", "#E6DCFA", "#FFC857"];
    butterflies = [];
    for (let i = 0; i < bfCount; i++) {
      butterflies.push({
        radius: 1.1 + Math.random() * 4.4,
        angle: Math.random() * Math.PI * 2,
        speed: (0.16 + Math.random() * 0.28) * (Math.random() < 0.5 ? 1 : -1),
        height: 0.9 + Math.random() * 1.5,
        flapFreq: 10 + Math.random() * 7,
        color: bfColors[i % bfColors.length],
        size: 0.22 + Math.random() * 0.12
      });
    }

    // Golden twilight fireflies & stars
    fireflies = [];
    for (let i = 0; i < (isMobile ? 28 : 50); i++) {
      fireflies.push({
        x: (Math.random() - 0.5) * 14,
        y: 0.4 + Math.random() * 4.2,
        z: (Math.random() - 0.5) * 14,
        phase: Math.random() * Math.PI * 2,
        speed: 0.5 + Math.random() * 0.8
      });
    }

    stars = [];
    for (let i = 0; i < 65; i++) {
      stars.push({
        nx: Math.random(),
        ny: Math.random() * 0.52,
        r: 0.7 + Math.random() * 1.3,
        phase: Math.random() * Math.PI * 2
      });
    }
  }

  /* ------------------------------------------------------------------------
     Sample Portrait Image into Sculpted Transition Petals
     ------------------------------------------------------------------------ */
  function loadPortraitAndSample() {
    return new Promise((resolve) => {
      const img = new Image();
      img.decoding = "async";
      img.onload = () => {
        portraitImg = img;
        samplePetalsFromImage(img);
        resolve(img);
      };
      img.onerror = () => resolve(null);
      img.src = PHOTO_SRC;
    });
  }

  function samplePetalsFromImage(img) {
    const isMobile = window.innerWidth < 640;
    const count = isMobile ? 1350 : 2200;

    // Sample cleanly from a 3:4 portrait crop focused on her sunlit saree & smile
    const sampleW = 100;
    const sampleH = 134;
    const off = document.createElement("canvas");
    off.width = sampleW;
    off.height = sampleH;
    const octx = off.getContext("2d");

    // Source crop preserves full head, smile, and upper saree cleanly
    const srcAspect = img.width / img.height;
    const targetAspect = sampleW / sampleH;
    let sx = 0;
    let sy = 0;
    let sw = img.width;
    let sh = img.height;
    if (srcAspect < targetAspect) {
      sh = img.width / targetAspect;
      sy = Math.max(0, (img.height - sh) * 0.14);
    } else {
      sw = img.height * targetAspect;
      sx = (img.width - sw) * 0.5;
    }
    octx.drawImage(img, sx, sy, sw, sh, 0, 0, sampleW, sampleH);
    const data = octx.getImageData(0, 0, sampleW, sampleH).data;

    portraitPetals = [];
    for (let i = 0; i < count; i++) {
      const u = Math.random();
      const v = Math.random();
      const px = Math.floor(u * sampleW);
      const py = Math.floor(v * sampleH);
      const idx = (py * sampleW + px) * 4;
      const r = data[idx];
      const g = data[idx + 1];
      const b = data[idx + 2];

      // Pick yellow/flower origin sprite and target portrait coordinates (normalized -0.5..0.5)
      const flowerChoice = Math.random();
      const originColor =
        flowerChoice < 0.6
          ? [255, 214, 72]
          : flowerChoice < 0.85
            ? [255, 240, 165]
            : [243, 195, 208];

      portraitPetals.push({
        // Start scattered across the 3D meadow
        fx: (Math.random() - 0.5) * 9.5,
        fy: 0.2,
        fz: (Math.random() - 0.5) * 8.5,
        // Target in normalized portrait frame (0..1)
        tu: u,
        tv: v,
        originColor,
        targetColor: [r, g, b],
        delay: Math.random() * 0.45,
        swirl: (Math.random() - 0.5) * 2.4,
        rot: Math.random() * Math.PI * 2,
        size: isMobile ? 5.5 + Math.random() * 3.5 : 6.5 + Math.random() * 4.5
      });
    }
  }

  /* ------------------------------------------------------------------------
     3D Perspective Projection Helpers
     ------------------------------------------------------------------------ */
  function projectPoint(wx, wy, wz, camPos, yaw, pitch) {
    // Translate relative to camera
    const dx = wx - camPos.x;
    const dy = wy - camPos.y;
    const dz = wz - camPos.z;

    // Yaw around Y
    const cy = Math.cos(yaw);
    const sy = Math.sin(yaw);
    const rx = dx * cy - dz * sy;
    const rz1 = dx * sy + dz * cy;

    // Pitch around X
    const cp = Math.cos(pitch);
    const sp = Math.sin(pitch);
    const ry = dy * cp - rz1 * sp;
    const rz = dy * sp + rz1 * cp;

    // Camera looks along -Z in local camera space -> depth = -rz
    const depth = -rz;
    if (depth <= 0.25) return null;

    const focal = Math.min(width, height) * 0.92;
    return {
      sx: width * 0.5 + (rx / depth) * focal,
      sy: height * 0.52 - (ry / depth) * focal,
      depth,
      scale: focal / depth
    };
  }

  function resizeCanvas() {
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = Math.max(280, rect.width);
    height = Math.max(320, rect.height);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function drawRoundedRectPath(c, x, y, w, h, r) {
    if (typeof c.roundRect === "function") {
      c.roundRect(x, y, w, h, r);
      return;
    }
    const rad = Math.min(r, w * 0.5, h * 0.5);
    c.moveTo(x + rad, y);
    c.arcTo(x + w, y, x + w, y + h, rad);
    c.arcTo(x + w, y + h, x, y + h, rad);
    c.arcTo(x, y + h, x, y, rad);
    c.arcTo(x, y, x + w, y, rad);
    c.closePath();
  }

  function smoothstep(edge0, edge1, x) {
    const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
    return t * t * (3 - 2 * t);
  }

  /* ------------------------------------------------------------------------
     Main Render Loop
     ------------------------------------------------------------------------ */
  function renderFrame(nowMs) {
    if (!isVisible || document.hidden) {
      rafId = null;
      return;
    }

    const T = nowMs / 1000;
    let elapsed = mode === "playing" ? (nowMs - animStartMs) / 1000 : 0;
    if (mode === "complete") elapsed = STAGE_REVEAL_END + 1;
    if (prefersReducedMotion()) {
      elapsed = STAGE_REVEAL_END + 1;
      mode = "complete";
    }

    // 1. Twilight Golden-Hour Sky Backdrop
    const skyGrad = ctx.createLinearGradient(0, 0, 0, height);
    skyGrad.addColorStop(0, "#140F17");
    skyGrad.addColorStop(0.55, "#251923");
    skyGrad.addColorStop(1, "#352126");
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, width, height);

    // Subtle warm horizon glow
    const horGrad = ctx.createRadialGradient(width * 0.5, height * 0.62, 10, width * 0.5, height * 0.62, width * 0.65);
    horGrad.addColorStop(0, "rgba(255, 200, 110, 0.2)");
    horGrad.addColorStop(0.55, "rgba(199, 107, 131, 0.08)");
    horGrad.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = horGrad;
    ctx.fillRect(0, 0, width, height);

    // Stars
    for (const s of stars) {
      const tw = 0.3 + 0.7 * Math.abs(Math.sin(T * 1.4 + s.phase));
      ctx.fillStyle = `rgba(255, 246, 224, ${tw * 0.55})`;
      ctx.beginPath();
      ctx.arc(s.nx * width, s.ny * height, s.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // 2. Camera Trajectory (Idle orbit vs Spiral descent -> Rise to portrait)
    let camPos = { x: 0, y: 3.1, z: 9.8 };
    let yaw = Math.sin(T * 0.22) * 0.12;
    let pitch = -0.26;

    if (mode === "playing" && elapsed < STAGE_SPIRAL_END) {
      const k = elapsed / STAGE_SPIRAL_END;
      const e = 1 - Math.pow(1 - k, 2.2);
      const ang = -Math.PI * 1.4 * (1 - e);
      const radius = 2.5 + 7.3 * e;
      camPos = {
        x: Math.sin(ang) * radius,
        y: 2.8 + 12.5 * Math.pow(1 - e, 1.5),
        z: Math.cos(ang) * radius
      };
      yaw = -ang;
      pitch = -0.24 - 0.65 * Math.pow(1 - e, 1.3);
    } else if (mode === "playing" || mode === "complete") {
      const riseK = smoothstep(STAGE_SPIRAL_END, STAGE_SPIRAL_END + 2.6, elapsed);
      camPos = {
        x: Math.sin(T * 0.18) * 0.25 * riseK,
        y: 2.8 + 0.8 * riseK,
        z: 9.8 + 0.8 * riseK
      };
      yaw = Math.sin(T * 0.18) * 0.04;
      pitch = -0.24 + 0.16 * riseK;
    }

    // 3. Project & Depth-Sort Meadow Flowers (Leaves first, then back-to-front blooms)
    const projectedMeadow = [];
    for (const item of meadow) {
      const breeze = item.isLeaf ? 0 : Math.sin(T * 1.7 + item.phase + item.x * 0.5) * 0.04;
      const pr = projectPoint(item.x + breeze, item.y, item.z, camPos, yaw, pitch);
      if (!pr) continue;
      if (pr.sx < -60 || pr.sx > width + 60 || pr.sy < -60 || pr.sy > height + 60) continue;
      projectedMeadow.push({ item, pr });
    }
    projectedMeadow.sort((a, b) => b.pr.depth - a.pr.depth);

    for (const { item, pr } of projectedMeadow) {
      const pxSize = Math.min(72, item.size * pr.scale);
      if (pxSize < 1.8) continue;

      if (item.isLeaf) {
        ctx.save();
        ctx.globalAlpha = 0.72;
        ctx.translate(pr.sx, pr.sy);
        ctx.rotate(item.rot);
        ctx.drawImage(leafSprite, -pxSize * 0.5, -pxSize * 0.5, pxSize, pxSize);
        ctx.restore();
      } else {
        const shimmer = item.rim
          ? 0.88 + 0.12 * Math.sin(T * 2.5 + item.phase)
          : 0.72 + 0.28 * Math.sin(T * 2.1 + item.phase * 3);
        const alpha = (item.dim ? 0.52 : 0.96) * shimmer;
        const spr = flowerSprites[item.sprite];
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(pr.sx, pr.sy);
        ctx.rotate(item.rot + Math.sin(T * 1.4 + item.phase) * 0.08);
        ctx.drawImage(spr, -pxSize * 0.5, -pxSize * 0.5, pxSize, pxSize);
        ctx.restore();
      }
    }

    // 4. Portrait Framing & Flower-to-Photo Realistic Transition
    const assembleGlobal =
      mode === "idle" ? 0 : smoothstep(STAGE_SPIRAL_END + 0.2, STAGE_ASSEMBLE_END, elapsed);
    const photoReveal =
      mode === "idle" ? 0 : smoothstep(STAGE_ASSEMBLE_END - 0.6, STAGE_REVEAL_END, elapsed);

    const frameH = Math.min(height * 0.68, width * 0.92 * 1.25);
    const frameW = frameH * 0.75;
    const frameX = (width - frameW) * 0.5;
    const frameY = Math.max(24, height * 0.44 - frameH * 0.5);

    // Draw flying/settling petals assembling into her portrait
    if (assembleGlobal > 0.005 && portraitPetals.length > 0 && photoReveal < 0.98) {
      const petalFadeOut = 1 - smoothstep(0.45, 1.0, photoReveal);
      for (const pt of portraitPetals) {
        const w = smoothstep(pt.delay, pt.delay + 0.55, assembleGlobal);
        if (w <= 0.01) continue;

        const startPr = projectPoint(pt.fx, pt.fy, pt.fz, camPos, yaw, pitch);
        const sx0 = startPr ? startPr.sx : width * 0.5;
        const sy0 = startPr ? startPr.sy : height * 0.85;

        const tx = frameX + pt.tu * frameW;
        const ty = frameY + pt.tv * frameH;

        const ease = w * w * (3 - 2 * w);
        const arcLift = Math.sin(w * Math.PI) * (55 + Math.abs(pt.swirl) * 28);
        const cx = sx0 + (tx - sx0) * ease + Math.sin(w * Math.PI * 1.5) * pt.swirl * 32 * (1 - ease);
        const cy = sy0 + (ty - sy0) * ease - arcLift;

        const colorMix = smoothstep(0.35, 0.9, w);
        const r = Math.round(pt.originColor[0] + (pt.targetColor[0] - pt.originColor[0]) * colorMix);
        const g = Math.round(pt.originColor[1] + (pt.targetColor[1] - pt.originColor[1]) * colorMix);
        const b = Math.round(pt.originColor[2] + (pt.targetColor[2] - pt.originColor[2]) * colorMix);

        ctx.save();
        ctx.globalAlpha = Math.min(1, w * 1.4) * petalFadeOut * 0.92;
        ctx.fillStyle = `rgb(${r},${g},${b})`;
        ctx.translate(cx, cy);
        ctx.rotate(pt.rot + w * 2.5);
        ctx.beginPath();
        ctx.ellipse(0, 0, pt.size * 0.72, pt.size * 0.48, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    // Photorealistic cross-fade of her actual portrait inside a soft floral mat
    if (photoReveal > 0.01 && portraitImg) {
      ctx.save();
      ctx.globalAlpha = photoReveal;

      // Soft warm glow behind her portrait
      const pGlow = ctx.createRadialGradient(
        width * 0.5,
        frameY + frameH * 0.45,
        frameW * 0.1,
        width * 0.5,
        frameY + frameH * 0.5,
        frameW * 0.95
      );
      pGlow.addColorStop(0, "rgba(255, 224, 130, 0.34)");
      pGlow.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = pGlow;
      ctx.fillRect(frameX - 70, frameY - 70, frameW + 140, frameH + 140);

      // Cream archival Polaroid mat emerging gently
      const pad = 10;
      const chin = 32;
      ctx.fillStyle = "#FFFCF8";
      ctx.shadowColor = "rgba(0, 0, 0, 0.35)";
      ctx.shadowBlur = 24;
      ctx.beginPath();
      drawRoundedRectPath(ctx, frameX - pad, frameY - pad, frameW + pad * 2, frameH + pad * 2 + chin, 6);
      ctx.fill();
      ctx.shadowBlur = 0;

      // Draw crisp portrait matching sampled crop
      const srcAspect = portraitImg.width / portraitImg.height;
      const targetAspect = frameW / frameH;
      let sx = 0;
      let sy = 0;
      let sw = portraitImg.width;
      let sh = portraitImg.height;
      if (srcAspect < targetAspect) {
        sh = portraitImg.width / targetAspect;
        sy = Math.max(0, (portraitImg.height - sh) * 0.14);
      } else {
        sw = portraitImg.height * targetAspect;
        sx = (portraitImg.width - sw) * 0.5;
      }

      ctx.save();
      ctx.beginPath();
      drawRoundedRectPath(ctx, frameX, frameY, frameW, frameH, 3);
      ctx.clip();
      ctx.drawImage(portraitImg, sx, sy, sw, sh, frameX, frameY, frameW, frameH);
      ctx.restore();

      // Handwritten caption on the Polaroid chin
      if (photoReveal > 0.45) {
        const capAlpha = smoothstep(0.45, 0.95, photoReveal);
        ctx.save();
        ctx.globalAlpha = capAlpha;
        ctx.fillStyle = "#55413F";
        ctx.font = `600 ${Math.max(15, Math.round(frameW * 0.068))}px Caveat, Georgia, serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("in yellow, just like sunlight ♡", frameX + frameW * 0.5, frameY + frameH + pad + chin * 0.46);
        ctx.restore();
      }

      // Delicate golden yellow blossoms tucked on corners of the frame
      const cornerBloom = 30;
      ctx.drawImage(flowerSprites[0], frameX - 18, frameY - 18, cornerBloom, cornerBloom);
      ctx.drawImage(flowerSprites[1], frameX + frameW - 12, frameY + frameH + chin - 16, cornerBloom, cornerBloom);
      ctx.drawImage(flowerSprites[3], frameX + frameW - 26, frameY - 12, cornerBloom * 0.8, cornerBloom * 0.8);

      ctx.restore();
    }

    // 5. Animated Butterflies & Golden Fireflies
    for (const bf of butterflies) {
      const ang = bf.angle + T * bf.speed;
      const bx = Math.cos(ang) * bf.radius;
      const bz = Math.sin(ang) * bf.radius;
      const by = bf.height + Math.sin(T * 1.6 + bf.angle) * 0.25;
      const pr = projectPoint(bx, by, bz, camPos, yaw, pitch);
      if (!pr) continue;

      const flap = 0.25 + 0.75 * Math.abs(Math.sin(T * bf.flapFreq));
      const sz = Math.min(28, bf.size * pr.scale);
      ctx.save();
      ctx.translate(pr.sx, pr.sy);
      ctx.rotate(Math.cos(ang) * 0.25);
      ctx.globalAlpha = 0.88;
      ctx.fillStyle = bf.color;
      ctx.beginPath();
      ctx.ellipse(-sz * 0.42 * flap, -sz * 0.12, sz * 0.46 * flap, sz * 0.56, -0.35, 0, Math.PI * 2);
      ctx.ellipse(sz * 0.42 * flap, -sz * 0.12, sz * 0.46 * flap, sz * 0.56, 0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    for (const f of fireflies) {
      const pr = projectPoint(
        f.x + Math.sin(T * f.speed + f.phase) * 0.35,
        f.y + Math.cos(T * 0.9 + f.phase) * 0.25,
        f.z,
        camPos,
        yaw,
        pitch
      );
      if (!pr) continue;
      const glow = 0.35 + 0.65 * Math.abs(Math.sin(T * 2.4 + f.phase));
      ctx.fillStyle = `rgba(255, 226, 128, ${glow * 0.75})`;
      ctx.beginPath();
      ctx.arc(pr.sx, pr.sy, Math.max(1.2, Math.min(3.5, 0.03 * pr.scale)), 0, Math.PI * 2);
      ctx.fill();
    }

    if (mode === "playing" && elapsed >= STAGE_REVEAL_END + 0.3) {
      mode = "complete";
    }

    lastT = nowMs;
    rafId = requestAnimationFrame(renderFrame);
  }

  function startLoop() {
    if (rafId || !isVisible || document.hidden) return;
    rafId = requestAnimationFrame(renderFrame);
  }

  function stopLoop() {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  }

  /* ------------------------------------------------------------------------
     Khat.mp3 Audio Integration (Mutually Exclusive with Background Music)
     ------------------------------------------------------------------------ */
  function updateAudioUI() {
    if (boxEl) {
      boxEl.classList.toggle("is-playing", isAudioPlaying);
    }
    if (!playBtn) return;
    playBtn.setAttribute("aria-pressed", String(isAudioPlaying));
    if (isAudioPlaying) {
      playBtn.textContent = "Pause Khat ♪";
    } else if (mode === "idle") {
      playBtn.textContent = "Bloom & Play Khat ♪";
    } else {
      playBtn.textContent = "Play Khat ♪";
    }
    if (statusEl) {
      statusEl.textContent = isAudioPlaying
        ? "Playing Khat · golden blooms for Innocent"
        : audioReady
          ? "Tap Play Khat ♪ to listen"
          : "Golden blooms gathering into your smile";
    }
  }

  function pauseAudio() {
    if (audio && !audio.paused) {
      audio.pause();
    }
    isAudioPlaying = false;
    updateAudioUI();
  }

  function startBloomTransition() {
    animStartMs = performance.now();
    mode = "playing";
    startLoop();
  }

  function togglePlayWithKhat() {
    // Trigger flower-to-photo transition if it hasn't started yet
    if (mode === "idle") {
      startBloomTransition();
    }

    if (!audio || audioFailed) {
      if (mode === "complete") startBloomTransition();
      updateAudioUI();
      return;
    }

    if (isAudioPlaying) {
      pauseAudio();
    } else {
      // Pause background.mp3 so only one song plays at a time
      if (window.ScrapbookMusic && typeof window.ScrapbookMusic.pause === "function") {
        window.ScrapbookMusic.pause();
      }
      const p = audio.play();
      if (p && typeof p.then === "function") {
        p.then(() => {
          audioReady = true;
          isAudioPlaying = true;
          updateAudioUI();
        }).catch(() => {
          isAudioPlaying = false;
          updateAudioUI();
        });
      }
    }
  }

  function initAudio() {
    audio = new Audio();
    audio.loop = true;
    audio.preload = "metadata";
    audio.volume = 0.65;

    let triedFallback = false;
    audio.addEventListener("canplaythrough", () => {
      audioReady = true;
      audioFailed = false;
      updateAudioUI();
    });
    audio.addEventListener("error", () => {
      if (!triedFallback) {
        triedFallback = true;
        audio.src = KHAT_FALLBACK;
        audio.load();
      } else {
        audioReady = false;
        audioFailed = true;
        updateAudioUI();
      }
    });
    audio.addEventListener("ended", () => {
      isAudioPlaying = false;
      updateAudioUI();
    });

    audio.src = KHAT_PRIMARY;
    audio.load();
  }

  async function init() {
    canvas = document.getElementById("flower-garden-canvas");
    sectionEl = document.getElementById("flower-garden");
    boxEl = document.getElementById("flower-box");
    playBtn = document.getElementById("flower-play-btn");
    replayBtn = document.getElementById("flower-replay-btn");
    statusEl = document.getElementById("flower-status-text");
    if (!canvas || !sectionEl) return;

    ctx = canvas.getContext("2d");
    buildSprites();
    buildSceneEntities();
    resizeCanvas();
    initAudio();
    await loadPortraitAndSample();

    if (prefersReducedMotion()) {
      mode = "complete";
      renderFrame(performance.now());
    } else {
      startLoop();
    }

    if (playBtn) {
      playBtn.addEventListener("click", togglePlayWithKhat);
    }
    if (replayBtn) {
      replayBtn.addEventListener("click", () => {
        startBloomTransition();
        updateAudioUI();
      });
    }

    const obs = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        isVisible = entry?.isIntersecting ?? true;
        if (isVisible) {
          startLoop();
          if (!hasAutoBloomed && entry.intersectionRatio >= 0.3 && mode === "idle" && !prefersReducedMotion()) {
            hasAutoBloomed = true;
            startBloomTransition();
            updateAudioUI();
          }
        } else {
          stopLoop();
        }
      },
      { threshold: [0.05, 0.35] }
    );
    obs.observe(sectionEl);

    document.addEventListener("visibilitychange", () => {
      if (document.hidden) {
        stopLoop();
      } else if (isVisible) {
        startLoop();
      }
    });

    window.addEventListener("resize", () => {
      resizeCanvas();
      if (mode === "complete") renderFrame(performance.now());
    });
  }

  return {
    init,
    pauseAudio
  };
})();

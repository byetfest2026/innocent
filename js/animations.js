/**
 * ============================================================================
 * GLOBAL CINEMATIC ANIMATION SYSTEM (GSAP + SCROLLTRIGGER + FALLBACKS)
 * ============================================================================
 */

window.ScrapbookAnimations = (() => {
  const prefersReducedMotion = () =>
    window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  let dustRafId = null;
  let dustActive = true;
  let storyOpened = false;
  let scrollTriggersInitialized = false;
  let portraitObsAttached = false;

  const CHAPTER_LABELS = {
    "invitation": "01 · The Invitation",
    "before-memories": "02 · Before the Memories",
    "flower-garden": "Blooms · Khat",
    "our-memories": "03 · Our Memories",
    "six-yards": "04 · Poetry in Six Yards",
    "video-calls": "05 · Video Call Memories",
    "pencil-portrait": "06 · Her Pencil Portrait",
    "little-things": "07 · Little Things",
    "pause-moment": "08 · A Moment to Pause",
    "final-letter": "09 · The Final Letter",
    "final-page": "10 · Made with Love"
  };

  /* ------------------------------------------------------------------------
     Floating Dust Particles Canvas (Section 01)
     ------------------------------------------------------------------------ */
  function initDustCanvas() {
    const canvas = document.getElementById("invitation-dust");
    const section = document.getElementById("invitation");
    if (!canvas || !section || prefersReducedMotion()) return;

    const ctx = canvas.getContext("2d");
    const motes = [];
    const COUNT = window.innerWidth < 640 ? 20 : 30;

    function resize() {
      const rect = section.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(300, Math.round(rect.width * dpr));
      canvas.height = Math.max(300, Math.round(rect.height * dpr));
    }

    resize();
    window.addEventListener("resize", resize);

    for (let i = 0; i < COUNT; i++) {
      motes.push({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        r: 1.1 + Math.random() * 2.2,
        vx: (Math.random() - 0.5) * 0.24,
        vy: -0.14 - Math.random() * 0.28,
        alpha: 0.18 + Math.random() * 0.42
      });
    }

    const observer = new IntersectionObserver(
      (entries) => {
        dustActive = entries[0]?.isIntersecting ?? true;
        if (dustActive && !dustRafId && !document.hidden) loop();
      },
      { threshold: 0.05 }
    );
    observer.observe(section);

    function loop() {
      if (!dustActive || document.hidden) {
        dustRafId = null;
        return;
      }
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (const m of motes) {
        m.x += m.vx;
        m.y += m.vy;
        if (m.y < -10) m.y = canvas.height + 10;
        if (m.x < -10) m.x = canvas.width + 10;
        if (m.x > canvas.width + 10) m.x = -10;

        ctx.beginPath();
        ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(199, 140, 126, ${m.alpha})`;
        ctx.fill();
      }
      dustRafId = requestAnimationFrame(loop);
    }

    loop();
  }

  /* ------------------------------------------------------------------------
     Tokenize Text into Subtle Word Spans for Poetic Scroll Reveals
     ------------------------------------------------------------------------ */
  function splitWordsForReveal(el) {
    if (!el || el.dataset.wordsSplit === "true") {
      return el ? el.querySelectorAll(".word-token") : [];
    }
    const text = el.textContent.trim();
    const words = text.split(/\s+/);
    el.innerHTML = words
      .map((w) => `<span class="word-token">${w}</span>`)
      .join(" ");
    el.dataset.wordsSplit = "true";
    return el.querySelectorAll(".word-token");
  }

  /* ------------------------------------------------------------------------
     Scroll Progress Bar & Active Chapter Pill
     ------------------------------------------------------------------------ */
  function initScrollChrome() {
    const progressWrap = document.getElementById("scroll-progress-wrap");
    const progressBar = document.getElementById("scroll-progress-bar");
    const chapterPill = document.getElementById("chapter-pill");
    const sections = document.querySelectorAll("main > section[id]");

    function updateProgress() {
      if (!storyOpened || !progressBar) return;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      const ratio = docHeight > 0 ? Math.min(1, Math.max(0, window.scrollY / docHeight)) : 0;
      progressBar.style.transform = `scaleX(${ratio})`;
      if (progressWrap) progressWrap.classList.toggle("is-visible", window.scrollY > 120);
      if (chapterPill) chapterPill.classList.toggle("is-visible", window.scrollY > 180);
    }

    window.addEventListener("scroll", updateProgress, { passive: true });

    const sectionObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting && chapterPill) {
            const label = CHAPTER_LABELS[entry.target.id];
            if (label) chapterPill.textContent = label;
          }
        });
      },
      { threshold: 0.3 }
    );
    sections.forEach((s) => sectionObserver.observe(s));
  }

  /* ------------------------------------------------------------------------
     Section 01 — Envelope Opening Sequence
     ------------------------------------------------------------------------ */
  function openInvitation() {
    if (storyOpened) {
      const target = document.getElementById("before-memories");
      if (target) target.scrollIntoView({ behavior: "smooth" });
      return;
    }

    storyOpened = true;
    const flap = document.getElementById("envelope-flap");
    const seal = document.getElementById("wax-seal-btn");
    const card = document.getElementById("envelope-card");
    const cue = document.getElementById("invitation-scroll-cue");
    const openBtn = document.getElementById("open-story-btn");

    if (seal) seal.classList.add("is-opened");
    if (openBtn) {
      openBtn.disabled = true;
      openBtn.textContent = "Opening your surprise ♡";
    }

    const finishUnlock = () => {
      document.body.classList.remove("story-locked");
      if (cue) cue.classList.add("is-visible");
      if (openBtn) {
        openBtn.disabled = false;
        openBtn.textContent = "Continue reading ♡";
      }
      if (window.ScrapbookMusic) window.ScrapbookMusic.onStoryOpened();
      if (window.ScrollTrigger) window.ScrollTrigger.refresh();

      const nextSection = document.getElementById("before-memories");
      if (nextSection) {
        nextSection.scrollIntoView({
          behavior: prefersReducedMotion() ? "auto" : "smooth"
        });
      }
    };

    if (window.gsap && !prefersReducedMotion()) {
      const tl = window.gsap.timeline({ onComplete: finishUnlock });
      tl.to(seal, { scale: 1.15, opacity: 0, duration: 0.3, ease: "power2.out" })
        .to(flap, { rotationX: -175, duration: 0.55, ease: "power2.inOut" }, "-=0.12")
        .set(flap, { zIndex: 1 })
        .to(card, { y: -42, duration: 0.48, ease: "back.out(1.4)" }, "-=0.18")
        .to(cue, { opacity: 1, duration: 0.3 }, "-=0.15");
    } else {
      if (seal) seal.style.opacity = "0";
      if (flap) flap.style.transform = "rotateX(-175deg)";
      if (card) card.style.transform = "translateY(-42px)";
      finishUnlock();
    }
  }

  /* ------------------------------------------------------------------------
     Section 09 — Final Letter Progressive Unfolding
     ------------------------------------------------------------------------ */
  function revealFinalLetter() {
    const gate = document.getElementById("letter-sealed-gate");
    const paper = document.getElementById("letter-paper");
    if (!paper) return;

    if (gate) gate.classList.add("is-hidden");
    paper.classList.add("is-open");

    if (window.gsap && !prefersReducedMotion()) {
      window.gsap.fromTo(
        paper,
        { opacity: 0, y: 26, scaleY: 0.92 },
        { opacity: 1, y: 0, scaleY: 1, duration: 0.85, ease: "power3.out" }
      );
      window.gsap.from(
        paper.querySelectorAll(".letter-salutation, .letter-paragraph, .letter-signature"),
        {
          opacity: 0,
          y: 16,
          stagger: 0.24,
          duration: 0.78,
          delay: 0.22,
          ease: "power2.out"
        }
      );
      if (window.ScrollTrigger) window.ScrollTrigger.refresh();
    } else {
      paper.style.opacity = "1";
      paper.style.transform = "none";
    }
  }

  /* ------------------------------------------------------------------------
     Cinematic ScrollTrigger Choreography
     ------------------------------------------------------------------------ */
  function initScrollAnimations() {
    const preludeQuote = document.getElementById("prelude-quote");
    const pauseQuote = document.getElementById("pause-quote");
    const portraitSection = document.getElementById("pencil-portrait");

    // Non-GSAP fallback observer for Section 06 portrait
    if (portraitSection && !portraitObsAttached) {
      portraitObsAttached = true;
      const portraitObs = new IntersectionObserver(
        (entries) => {
          if (entries[0]?.isIntersecting && !window.ScrollTrigger && window.PortraitSketch) {
            window.PortraitSketch.triggerOnce();
            portraitObs.disconnect();
          }
        },
        { threshold: 0.28 }
      );
      portraitObs.observe(portraitSection);
    }

    if (scrollTriggersInitialized || !window.gsap || !window.ScrollTrigger || prefersReducedMotion()) {
      return;
    }
    scrollTriggersInitialized = true;

    const { gsap, ScrollTrigger } = window;
    gsap.registerPlugin(ScrollTrigger);

    // 1. Section headers rising gently from bottom across chapters
    gsap.utils.toArray(".section-header-center").forEach((header) => {
      gsap.from(header, {
        y: 52,
        opacity: 0,
        duration: 0.85,
        ease: "power3.out",
        scrollTrigger: {
          trigger: header,
          start: "top 86%",
          once: true
        }
      });
    });

    // 2. Section 02 — Textured sheet rising from bottom + progressive handwritten words
    const preludeSheet = document.querySelector(".prelude-sheet");
    if (preludeSheet) {
      gsap.from(preludeSheet, {
        y: 68,
        opacity: 0,
        duration: 0.9,
        ease: "power3.out",
        scrollTrigger: {
          trigger: "#before-memories",
          start: "top 82%",
          once: true
        }
      });
    }

    if (preludeQuote) {
      const words = splitWordsForReveal(preludeQuote);
      gsap.from(words, {
        opacity: 0.12,
        y: 14,
        duration: 0.55,
        stagger: 0.045,
        ease: "power2.out",
        scrollTrigger: {
          trigger: "#before-memories",
          start: "top 74%",
          once: true
        }
      });
    }

    gsap.from(".prelude-margin-note", {
      opacity: 0,
      y: 16,
      duration: 0.7,
      delay: 0.55,
      ease: "power2.out",
      scrollTrigger: { trigger: "#before-memories", start: "top 74%", once: true }
    });

    // 2b. Golden Flower Meadow Box rising smoothly from bottom
    const flowerBox = document.querySelector(".flower-box");
    if (flowerBox) {
      gsap.from(flowerBox, {
        y: 68,
        opacity: 0,
        duration: 0.95,
        ease: "power3.out",
        scrollTrigger: {
          trigger: "#flower-garden",
          start: "top 82%",
          once: true
        }
      });
    }

    // 3. Section 03 — Polaroids & story cards rising smoothly from bottom
    gsap.utils.toArray(".memory-spread").forEach((spread, idx) => {
      const frame = spread.querySelector(".polaroid-frame");
      const card = spread.querySelector(".memory-story-card");
      const targetRot = idx % 2 === 0 ? -1.8 : 2.1;

      if (frame) {
        gsap.fromTo(
          frame,
          { y: 76, opacity: 0, rotate: targetRot * 1.8, scale: 0.96 },
          {
            y: 0,
            opacity: 1,
            rotate: targetRot,
            scale: 1,
            duration: 0.95,
            ease: "power3.out",
            scrollTrigger: {
              trigger: spread,
              start: "top 84%",
              once: true
            }
          }
        );
      }
      if (card) {
        gsap.from(card, {
          y: 64,
          opacity: 0,
          duration: 0.9,
          delay: 0.14,
          ease: "power3.out",
          scrollTrigger: {
            trigger: spread,
            start: "top 82%",
            once: true
          }
        });
      }
    });

    // 4. Section 04 — Saree Features rising from bottom + clip-path reveal + botanical parallax
    gsap.utils.toArray(".saree-feature").forEach((feat) => {
      const mat = feat.querySelector(".saree-portrait-mat");
      const img = feat.querySelector(".saree-photo-btn img");
      const floral = feat.querySelector(".saree-floral-corner");
      const textBox = feat.querySelector(".saree-poetry-box");

      gsap.from(feat, {
        y: 72,
        opacity: 0,
        duration: 0.95,
        ease: "power3.out",
        scrollTrigger: {
          trigger: feat,
          start: "top 84%",
          once: true
        }
      });

      if (mat) {
        gsap.fromTo(
          mat,
          { clipPath: "inset(8% 4% 8% 4%)" },
          {
            clipPath: "inset(0% 0% 0% 0%)",
            duration: 1.0,
            delay: 0.12,
            ease: "power3.out",
            scrollTrigger: {
              trigger: feat,
              start: "top 82%",
              once: true
            }
          }
        );
      }

      if (img) {
        gsap.fromTo(
          img,
          { scale: 1.06 },
          {
            scale: 1,
            duration: 1.15,
            ease: "power2.out",
            scrollTrigger: {
              trigger: feat,
              start: "top 82%",
              once: true
            }
          }
        );
      }

      if (floral) {
        gsap.fromTo(
          floral,
          { y: 24, rotate: -6 },
          {
            y: -26,
            rotate: 6,
            ease: "none",
            scrollTrigger: {
              trigger: feat,
              start: "top bottom",
              end: "bottom top",
              scrub: true
            }
          }
        );
      }

      if (textBox) {
        gsap.from(textBox, {
          opacity: 0,
          y: 42,
          duration: 0.85,
          delay: 0.16,
          ease: "power3.out",
          scrollTrigger: { trigger: feat, start: "top 80%", once: true }
        });
      }
    });

    // 5. Section 05 — Video Call Memories rising from bottom + desktop horizontal reel
    const mm = gsap.matchMedia();
    const reelStage = document.getElementById("videocall-reel-stage");
    const collage = document.getElementById("videocall-collage");

    if (reelStage && collage) {
      mm.add("(min-width: 1024px)", () => {
        reelStage.classList.add("is-horizontal");
        const getDistance = () => Math.max(0, collage.scrollWidth - reelStage.clientWidth);

        gsap.from(".film-memory", {
          y: 70,
          opacity: 0,
          stagger: 0.12,
          duration: 0.85,
          ease: "power3.out",
          scrollTrigger: {
            trigger: reelStage,
            start: "top 84%",
            once: true
          }
        });

        const tween = gsap.to(collage, {
          x: () => -getDistance(),
          ease: "none",
          scrollTrigger: {
            trigger: reelStage,
            pin: true,
            scrub: 0.65,
            start: "center center",
            end: () => `+=${Math.max(480, getDistance() + 140)}`,
            invalidateOnRefresh: true
          }
        });

        return () => {
          tween.scrollTrigger?.kill();
          tween.kill();
          gsap.set(collage, { clearProps: "transform" });
          reelStage.classList.remove("is-horizontal");
        };
      });

      mm.add("(max-width: 1023px)", () => {
        gsap.utils.toArray(".film-memory").forEach((frame, idx) => {
          const rot = idx % 2 === 0 ? -1.4 : 1.4;
          gsap.fromTo(
            frame,
            { opacity: 0, y: 72, rotate: rot * 1.8 },
            {
              opacity: 1,
              y: 0,
              rotate: rot,
              duration: 0.88,
              ease: "power3.out",
              scrollTrigger: {
                trigger: frame,
                start: "top 86%",
                once: true
              }
            }
          );
        });
      });
    }

    // 6. Section 06 — Portrait sketches automatically on its own when scrolled into view
    const sketchbookPage = document.getElementById("sketchbook-page");
    if (portraitSection && sketchbookPage && window.PortraitSketch) {
      const marginNotes = sketchbookPage.querySelectorAll(".sketch-margin-note");
      const captionWrap = sketchbookPage.querySelector(".portrait-caption-wrap");

      gsap.from(sketchbookPage, {
        y: 68,
        opacity: 0,
        duration: 0.9,
        ease: "power3.out",
        scrollTrigger: {
          trigger: sketchbookPage,
          start: "top 84%",
          once: true
        }
      });

      ScrollTrigger.create({
        trigger: sketchbookPage,
        start: "top 74%",
        once: true,
        onEnter() {
          window.PortraitSketch.triggerOnce();
          gsap.fromTo(
            marginNotes,
            { opacity: 0, y: 12 },
            { opacity: 1, y: 0, duration: 0.9, stagger: 0.3, delay: 1.4, ease: "power2.out" }
          );
          if (captionWrap) {
            gsap.fromTo(
              captionWrap,
              { opacity: 0, y: 24 },
              { opacity: 1, y: 0, duration: 0.9, delay: 2.2, ease: "power2.out" }
            );
          }
        }
      });
    }

    // 7. Section 07 — Scattered Paper Notes rising from bottom
    gsap.from(".scrap-note", {
      opacity: 0,
      y: 60,
      stagger: 0.14,
      duration: 0.82,
      ease: "power3.out",
      scrollTrigger: { trigger: ".notes-board", start: "top 84%", once: true }
    });

    // 8. Section 08 — Sunset Atmosphere Parallax + Word-by-Word Pause Quote
    const pauseFloral = document.querySelector(".pause-floral-silhouette");
    if (pauseFloral) {
      gsap.fromTo(
        pauseFloral,
        { y: 48, opacity: 0.12 },
        {
          y: -18,
          opacity: 0.28,
          ease: "none",
          scrollTrigger: {
            trigger: "#pause-moment",
            start: "top bottom",
            end: "bottom top",
            scrub: true
          }
        }
      );
    }

    if (pauseQuote) {
      const pauseWords = splitWordsForReveal(pauseQuote);
      gsap.from(pauseWords, {
        opacity: 0.1,
        y: 22,
        duration: 0.85,
        stagger: 0.085,
        ease: "power2.out",
        scrollTrigger: { trigger: "#pause-moment", start: "top 74%", once: true }
      });
    }

    // 9. Section 09 & 10 — Final Letter Gate & Ending rising smoothly from bottom
    const letterGate = document.getElementById("letter-sealed-gate");
    if (letterGate) {
      gsap.from(letterGate, {
        y: 60,
        opacity: 0,
        duration: 0.9,
        ease: "power3.out",
        scrollTrigger: {
          trigger: "#final-letter",
          start: "top 82%",
          once: true
        }
      });
    }

    const endingInner = document.querySelector("#final-page .section-inner");
    if (endingInner) {
      gsap.from(endingInner, {
        y: 54,
        opacity: 0,
        duration: 0.9,
        ease: "power3.out",
        scrollTrigger: {
          trigger: "#final-page",
          start: "top 84%",
          once: true
        }
      });
    }

    // Desktop botanical accents subtle parallax
    if (window.innerWidth >= 900) {
      gsap.utils.toArray("[data-parallax]").forEach((el) => {
        const speed = Number(el.dataset.parallax) || 24;
        gsap.to(el, {
          y: -speed,
          ease: "none",
          scrollTrigger: {
            trigger: el.closest("section") || el,
            start: "top bottom",
            end: "bottom top",
            scrub: true
          }
        });
      });
    }
  }

  function loadGSAPAndEnhance() {
    if (prefersReducedMotion() || window.gsap) {
      initScrollAnimations();
      return;
    }
    const gsapScript = document.createElement("script");
    gsapScript.src = "https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.5/gsap.min.js";
    gsapScript.async = true;
    gsapScript.onload = () => {
      const stScript = document.createElement("script");
      stScript.src = "https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.5/ScrollTrigger.min.js";
      stScript.async = true;
      stScript.onload = () => initScrollAnimations();
      document.head.appendChild(stScript);
    };
    document.head.appendChild(gsapScript);
  }

  function init() {
    if (window.location.hash && window.location.hash !== "#invitation") {
      storyOpened = true;
      document.body.classList.remove("story-locked");
      window.ScrapbookMusic?.onStoryOpened();
      const targetEl = document.getElementById(window.location.hash.slice(1));
      if (targetEl) {
        const htmlEl = document.documentElement;
        const prevBehavior = htmlEl.style.scrollBehavior;
        htmlEl.style.scrollBehavior = "auto";
        targetEl.scrollIntoView(true);
        htmlEl.style.scrollBehavior = prevBehavior;
      }
    }
    initDustCanvas();
    initScrollChrome();
    initScrollAnimations();
    loadGSAPAndEnhance();
  }

  return {
    init,
    initScrollAnimations,
    openInvitation,
    revealFinalLetter
  };
})();

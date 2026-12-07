/**
 * ============================================================================
 * MAIN APPLICATION BOOTSTRAP & INTERACTIONS
 * ============================================================================
 */

(() => {
  let lastFocusedTrigger = null;

  function renderPictureMarkup(item, extraClass = "") {
    return `
      <picture>
        <source srcset="${item.webp}" type="image/webp" />
        <img
          src="${item.jpg}"
          alt="${item.alt}"
          loading="lazy"
          decoding="async"
          class="${extraClass}"
        />
      </picture>
    `;
  }

  function renderOurMemories() {
    const container = document.getElementById("our-memories-stack");
    const data = window.SCRAPBOOK_DATA?.ourMemories;
    if (!container || !data) return;

    container.innerHTML = data
      .map((item, idx) => {
        const isReverse = idx % 2 === 1;
        const tiltClass =
          item.tilt === "left" ? "polaroid-frame--tilt-left" : "polaroid-frame--tilt-right";
        const aspectClass =
          item.orientation === "landscape"
            ? "polaroid-photo-btn--landscape"
            : "polaroid-photo-btn--portrait";
        const frameSizeClass =
          item.orientation === "portrait" ? "polaroid-frame--portrait" : "";
        const tapeMarkup =
          idx === 0
            ? `<span class="washi-tape washi-tape--dots washi-tape--top-left" aria-hidden="true"></span>
               <span class="washi-tape washi-tape--cream washi-tape--top-right" aria-hidden="true"></span>`
            : `<span class="washi-tape washi-tape--lavender washi-tape--center" aria-hidden="true"></span>`;

        return `
          <article class="memory-spread ${isReverse ? "memory-spread--reverse" : ""}">
            <figure class="polaroid-frame ${tiltClass} ${frameSizeClass}">
              ${tapeMarkup}
              <button
                type="button"
                class="polaroid-photo-btn ${aspectClass}"
                data-lightbox-src="${item.jpg}"
                data-lightbox-caption="${item.title} — ${item.polaroidNote}"
                aria-label="Open photograph: ${item.title}"
              >
                ${renderPictureMarkup(item)}
              </button>
              <figcaption class="polaroid-caption">${item.polaroidNote}</figcaption>
            </figure>

            <div class="memory-story-card">
              <p class="memory-number">${item.number}</p>
              <h3 class="memory-title">${item.title}</h3>
              <p class="memory-poetry">${item.poetry}</p>
            </div>
          </article>
        `;
      })
      .join("");
  }

  function renderSareeMemories() {
    const container = document.getElementById("saree-collection");
    const data = window.SCRAPBOOK_DATA?.sareeMemories;
    if (!container || !data) return;

    const floralSvg = `
      <svg viewBox="0 0 100 100" fill="none" aria-hidden="true">
        <path d="M18 82 C30 58, 52 38, 82 18" stroke="#C76B83" stroke-width="1.6" stroke-linecap="round"/>
        <path d="M36 62 C26 50, 24 38, 34 32 C42 38, 44 50, 36 62 Z" fill="#F3DCE2" stroke="#C76B83" stroke-width="1.2"/>
        <path d="M54 44 C66 36, 78 38, 82 48 C72 54, 60 52, 54 44 Z" fill="#DCD2F0" stroke="#755E5B" stroke-width="1.1"/>
        <circle cx="78" cy="22" r="5" fill="#E8A6B7"/>
        <circle cx="28" cy="72" r="3.5" fill="#E8A6B7"/>
      </svg>
    `;

    container.innerHTML = data
      .map((item, idx) => {
        const isReverse = idx % 2 === 1;
        const cornerClass = isReverse ? "saree-floral-corner--bl" : "saree-floral-corner--tr";
        return `
          <article class="saree-feature ${isReverse ? "saree-feature--reverse" : ""}">
            <div class="saree-floral-corner ${cornerClass}">${floralSvg}</div>
            <div class="saree-portrait-mat">
              <button
                type="button"
                class="saree-photo-btn"
                data-lightbox-src="${item.jpg}"
                data-lightbox-caption="${item.title}"
                aria-label="Open photograph: ${item.title}"
              >
                ${renderPictureMarkup(item)}
              </button>
            </div>
            <div class="saree-poetry-box">
              <p class="memory-number">${item.number}</p>
              <h3 class="memory-title">${item.title}</h3>
              <div class="saree-divider" aria-hidden="true"></div>
              <p class="memory-poetry">${item.poetry}</p>
            </div>
          </article>
        `;
      })
      .join("");
  }

  function renderVideoCallMemories() {
    const collage = document.getElementById("videocall-collage");
    const emotionalWrap = document.getElementById("emotional-memory-wrap");
    const calls = window.SCRAPBOOK_DATA?.videoCallMemories;
    const emotional = window.SCRAPBOOK_DATA?.emotionalMemory;

    if (collage && calls) {
      const sprockets = `
        <div class="film-sprockets" aria-hidden="true">
          <span></span><span></span><span></span><span></span>
        </div>
      `;
      collage.innerHTML = calls
        .map(
          (item) => `
          <figure class="film-memory">
            <div class="film-strip-bar">
              ${sprockets}
              <span class="film-frame-code">${item.frameCode}</span>
              ${sprockets}
            </div>
            <button
              type="button"
              class="film-photo-btn"
              data-lightbox-src="${item.jpg}"
              data-lightbox-caption="${item.caption}"
              aria-label="Open video call photograph: ${item.frameCode}"
            >
              ${renderPictureMarkup(item)}
            </button>
            <div class="film-strip-bar film-strip-bar--bottom" aria-hidden="true">
              ${sprockets}
              <span class="film-frame-code">♡</span>
              ${sprockets}
            </div>
            <figcaption class="film-caption">${item.caption}</figcaption>
          </figure>
        `
        )
        .join("");
    }

    if (emotionalWrap && emotional) {
      emotionalWrap.innerHTML = `
        <article class="emotional-memory-card">
          <div class="emotional-photo-frame">
            <button
              type="button"
              class="film-photo-btn"
              data-lightbox-src="${emotional.jpg}"
              data-lightbox-caption="${emotional.caption}"
              aria-label="Open emotional memory photograph"
            >
              ${renderPictureMarkup(emotional)}
            </button>
          </div>
          <div class="emotional-text-box">
            <p class="emotional-note-label">${emotional.label}</p>
            <blockquote class="emotional-caption">
              “${emotional.caption}”
            </blockquote>
          </div>
        </article>
      `;
    }
  }

  function renderLittleNotes() {
    const board = document.getElementById("notes-board");
    const notes = window.SCRAPBOOK_DATA?.littleNotes;
    if (!board || !notes) return;

    board.innerHTML = notes
      .map(
        (note) => `
        <div class="scrap-note scrap-note--${note.theme}" data-note-id="${note.id}">
          <span class="washi-tape washi-tape--cream" aria-hidden="true"></span>
          <button
            type="button"
            class="scrap-note__trigger"
            aria-expanded="false"
            aria-controls="${note.id}-panel"
          >
            <span class="scrap-note__title">${note.title}</span>
            <span class="scrap-note__badge">Unfold ♡</span>
          </button>
          <div class="scrap-note__body" id="${note.id}-panel">
            <div class="scrap-note__inner">
              <p class="scrap-note__text">
                ${note.body}
                <span class="scrap-note__placeholder-hint">${note.placeholderHint}</span>
              </p>
            </div>
          </div>
        </div>
      `
      )
      .join("");

    board.addEventListener("click", (event) => {
      const trigger = event.target.closest(".scrap-note__trigger");
      if (!trigger) return;
      const card = trigger.closest(".scrap-note");
      const badge = trigger.querySelector(".scrap-note__badge");
      const isOpen = card.classList.toggle("is-open");
      trigger.setAttribute("aria-expanded", String(isOpen));
      if (badge) badge.textContent = isOpen ? "Fold" : "Unfold ♡";
    });
  }

  function initLightbox() {
    const backdrop = document.getElementById("lightbox-backdrop");
    const imgEl = document.getElementById("lightbox-img");
    const captionEl = document.getElementById("lightbox-caption");
    const closeBtn = document.getElementById("lightbox-close");
    if (!backdrop || !imgEl || !captionEl || !closeBtn) return;

    function openLightbox(src, caption, triggerEl) {
      lastFocusedTrigger = triggerEl || document.activeElement;
      imgEl.src = src;
      imgEl.alt = caption || "Scrapbook photograph";
      captionEl.textContent = caption || "";
      backdrop.classList.add("is-open");
      backdrop.setAttribute("aria-hidden", "false");
      document.body.classList.add("lightbox-open");
      closeBtn.focus();
    }

    function closeLightbox() {
      backdrop.classList.remove("is-open");
      backdrop.setAttribute("aria-hidden", "true");
      document.body.classList.remove("lightbox-open");
      if (lastFocusedTrigger && typeof lastFocusedTrigger.focus === "function") {
        lastFocusedTrigger.focus();
      }
    }

    document.addEventListener("click", (event) => {
      const btn = event.target.closest("[data-lightbox-src]");
      if (!btn) return;
      openLightbox(btn.dataset.lightboxSrc, btn.dataset.lightboxCaption, btn);
    });

    closeBtn.addEventListener("click", closeLightbox);

    backdrop.addEventListener("click", (event) => {
      if (event.target === backdrop) closeLightbox();
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && backdrop.classList.contains("is-open")) {
        closeLightbox();
      }
    });
  }

  function initInteractions() {
    const openBtn = document.getElementById("open-story-btn");
    const envelopeWrapper = document.getElementById("envelope-wrapper");
    const sealBtn = document.getElementById("wax-seal-btn");
    const openLetterBtn = document.getElementById("open-final-letter-btn");
    const backToTopBtn = document.getElementById("read-again-btn");

    const triggerOpen = (event) => {
      event.stopPropagation();
      window.ScrapbookAnimations?.openInvitation();
    };

    if (openBtn) openBtn.addEventListener("click", triggerOpen);
    if (sealBtn) sealBtn.addEventListener("click", triggerOpen);
    if (envelopeWrapper) envelopeWrapper.addEventListener("click", triggerOpen);

    if (openLetterBtn) {
      openLetterBtn.addEventListener("click", () => {
        window.ScrapbookAnimations?.revealFinalLetter();
      });
    }

    if (backToTopBtn) {
      backToTopBtn.addEventListener("click", () => {
        window.scrollTo({ top: 0, behavior: "smooth" });
      });
    }
  }

  function bootScrapbook() {
    if (document.documentElement.dataset.scrapbookBooted === "true") return;
    document.documentElement.dataset.scrapbookBooted = "true";

    renderOurMemories();
    renderSareeMemories();
    renderVideoCallMemories();
    renderLittleNotes();

    initLightbox();
    initInteractions();

    window.FloatingHearts?.init();
    window.ScrapbookMusic?.init();
    window.PortraitSketch?.init();
    window.ScrapbookAnimations?.init();
  }

  document.addEventListener("DOMContentLoaded", () => {
    document.documentElement.classList.remove("no-js");

    if (window.ScrapbookGate) {
      window.ScrapbookGate.onUnlock(bootScrapbook);
    } else {
      bootScrapbook();
    }
  });
})();

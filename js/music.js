/**
 * ============================================================================
 * VINTAGE CASSETTE BACKGROUND MUSIC PLAYER
 * ============================================================================
 * Looks for assets/music/background.mp3 locally.
 * If unavailable, the player remains gracefully hidden with zero errors.
 * Never forces autoplay.
 */

window.ScrapbookMusic = (() => {
  const AUDIO_SRC = "assets/music/background.mp3";
  let audio = null;
  let playerEl = null;
  let toggleBtn = null;
  let volumeInput = null;
  let isAvailable = false;
  let isPlaying = false;

  function updateUI() {
    if (!playerEl || !toggleBtn) return;
    playerEl.classList.toggle("is-playing", isPlaying);
    toggleBtn.setAttribute("aria-pressed", String(isPlaying));
    toggleBtn.textContent = isPlaying ? "Pause ♪" : "Play ♪";
  }

  function revealPlayerIfReady() {
    if (!isAvailable || !playerEl) return;
    playerEl.hidden = false;
    updateUI();
  }

  async function checkAvailability() {
    if (!audio) return;
    try {
      // Check via HEAD on HTTP/HTTPS servers; on file:// fallback to audio metadata event
      if (window.location.protocol.startsWith("http")) {
        const res = await fetch(AUDIO_SRC, { method: "HEAD" });
        if (!res.ok) {
          isAvailable = false;
          return;
        }
      }
      audio.src = AUDIO_SRC;
      audio.load();
    } catch {
      isAvailable = false;
    }
  }

  function pauseAudio() {
    if (!audio || !isPlaying) return;
    audio.pause();
    isPlaying = false;
    updateUI();
  }

  function togglePlay() {
    if (!audio || !isAvailable) return;
    if (isPlaying) {
      pauseAudio();
    } else {
      // Ensure the other song (Khat.mp3) pauses before starting background music
      if (window.FlowerGardenBox && typeof window.FlowerGardenBox.pauseAudio === "function") {
        window.FlowerGardenBox.pauseAudio();
      }
      const playPromise = audio.play();
      if (playPromise && typeof playPromise.then === "function") {
        playPromise
          .then(() => {
            isPlaying = true;
            updateUI();
          })
          .catch(() => {
            isPlaying = false;
            updateUI();
          });
      }
    }
  }

  function init() {
    playerEl = document.getElementById("cassette-player");
    toggleBtn = document.getElementById("cassette-toggle");
    volumeInput = document.getElementById("cassette-volume");
    if (!playerEl || !toggleBtn || !volumeInput) return;

    audio = new Audio();
    audio.loop = true;
    audio.preload = "metadata";
    audio.volume = Number(volumeInput.value) || 0.45;

    audio.addEventListener("canplaythrough", () => {
      isAvailable = true;
      // Only show automatically if story has already been unlocked
      if (!document.body.classList.contains("story-locked")) {
        revealPlayerIfReady();
      }
    });

    audio.addEventListener("error", () => {
      isAvailable = false;
      playerEl.hidden = true;
    });

    toggleBtn.addEventListener("click", togglePlay);

    volumeInput.addEventListener("input", (event) => {
      if (audio) {
        audio.volume = Number(event.target.value);
      }
    });

    checkAvailability();
  }

  return {
    init,
    pause: pauseAudio,
    onStoryOpened: revealPlayerIfReady
  };
})();

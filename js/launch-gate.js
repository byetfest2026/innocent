/**
 * ============================================================================
 * IST LAUNCH GATE — 14 DECEMBER 2026, 5:00 PM IST (UTC+05:30)
 * ============================================================================
 * Keeps the website completely blank with <h2>Stay tuned</h2>, empty page
 * title, and blank favicon until 2026-12-14T17:00:00+05:30. Once reached,
 * restores title, cameo favicons, and boots the scrapbook automatically.
 */

window.ScrapbookGate = (() => {
  const LAUNCH_ISO_IST = "2026-12-14T17:00:00+05:30";
  const LAUNCH_MS = Date.parse(LAUNCH_ISO_IST);
  const LIVE_TITLE = "A Little Piece of My Heart ♡ — Mr. Waghmare";

  const ICON_DEFS = [
    { rel: "icon", href: "favicon.ico", sizes: "any" },
    { rel: "icon", type: "image/png", sizes: "32x32", href: "assets/icons/icon-32.png" },
    { rel: "icon", type: "image/png", sizes: "192x192", href: "assets/icons/icon-192.png" },
    { rel: "apple-touch-icon", sizes: "180x180", href: "assets/icons/apple-touch-icon.png" }
  ];

  const unlockCallbacks = [];
  let unlocked = Date.now() >= LAUNCH_MS;
  let iconsInjected = false;
  let timerId = null;

  function applyLiveMetadata() {
    if (document.title !== LIVE_TITLE) {
      document.title = LIVE_TITLE;
    }
    const blankIcon = document.getElementById("blank-favicon");
    if (blankIcon) {
      blankIcon.remove();
    }
    if (iconsInjected) return;
    iconsInjected = true;

    const head = document.head || document.getElementsByTagName("head")[0];
    if (!head) return;

    ICON_DEFS.forEach((def) => {
      const link = document.createElement("link");
      Object.entries(def).forEach(([key, val]) => link.setAttribute(key, val));
      head.appendChild(link);
    });
  }

  function unlockNow() {
    unlocked = true;
    if (timerId) {
      clearTimeout(timerId);
      timerId = null;
    }

    document.documentElement.classList.remove("pre-launch");
    const gateEl = document.getElementById("stay-tuned-gate");
    if (gateEl) {
      gateEl.remove();
    }

    applyLiveMetadata();

    while (unlockCallbacks.length > 0) {
      const cb = unlockCallbacks.shift();
      try {
        cb();
      } catch (err) {
        console.error(err);
      }
    }
  }

  function scheduleCheck() {
    const remaining = LAUNCH_MS - Date.now();
    if (remaining <= 0) {
      unlockNow();
      return;
    }
    // Poll every 15s until within final 30s, then wait the exact remaining ms
    const delay = remaining <= 30000 ? remaining + 50 : 15000;
    timerId = setTimeout(scheduleCheck, delay);
  }

  function isLive() {
    return unlocked || Date.now() >= LAUNCH_MS;
  }

  function onUnlock(cb) {
    if (typeof cb !== "function") return;
    if (isLive()) {
      unlockNow();
      cb();
    } else {
      unlockCallbacks.push(cb);
    }
  }

  if (isLive()) {
    unlockNow();
  } else {
    scheduleCheck();
  }

  return {
    isLive,
    onUnlock,
    launchTimestampMs: LAUNCH_MS,
    launchIsoIST: LAUNCH_ISO_IST
  };
})();

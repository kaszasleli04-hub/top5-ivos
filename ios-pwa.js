(function () {
  "use strict";

  // 1. Register offline Service Worker (HTTPS or localhost only)
  if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost" || location.hostname === "127.0.0.1")) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("./sw.js").catch(() => {});
    });
  }

  // 2. Keep iPhone screen awake during rounds (iOS 16.4+ Screen Wake Lock API)
  let wakeLock = null;
  async function requestWakeLock() {
    if (!("wakeLock" in navigator) || document.visibilityState !== "visible") return;
    try {
      wakeLock = await navigator.wakeLock.request("screen");
      wakeLock.addEventListener("release", () => {
        wakeLock = null;
      });
    } catch (_) {
    }
  }
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") requestWakeLock();
  });
  window.addEventListener("pointerdown", () => {
    if (!wakeLock) requestWakeLock();
  }, { passive: true });

  // 3. Show subtle "Telepítés iPhone-ra" button only when running inside a regular browser tab
  const isStandalone =
    window.navigator.standalone === true ||
    (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches);

  const btnInstall = document.getElementById("btn-ios-install");
  const modalInstall = document.getElementById("modal-ios-install");
  if (!btnInstall || !modalInstall) return;

  if (!isStandalone) {
    btnInstall.classList.remove("hidden");
  }

  function closeInstallModal() {
    modalInstall.classList.add("hidden");
  }

  btnInstall.addEventListener("click", () => {
    modalInstall.classList.remove("hidden");
  });

  modalInstall.querySelectorAll(".sheet-close").forEach((btn) => {
    btn.addEventListener("click", closeInstallModal);
  });

  modalInstall.addEventListener("click", (e) => {
    if (e.target === modalInstall) closeInstallModal();
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !modalInstall.classList.contains("hidden")) {
      closeInstallModal();
    }
  });
})();

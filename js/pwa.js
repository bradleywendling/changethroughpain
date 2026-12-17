/* ==========================================================================
   Change Through Pain — PWA Registration & Install Prompt Controller
   ========================================================================== */

(function (global) {
  "use strict";

  let deferredPrompt = null;
  const listeners = new Set();

  function isStandalone() {
    return (
      window.matchMedia("(display-mode: standalone)").matches ||
      window.navigator.standalone === true
    );
  }

  function isIOS() {
    const ua = window.navigator.userAgent || "";
    return /iPad|iPhone|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  }

  function notify() {
    const state = {
      canPrompt: Boolean(deferredPrompt),
      isStandalone: isStandalone(),
      isIOS: isIOS()
    };
    listeners.forEach((fn) => fn(state));
  }

  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    deferredPrompt = event;
    notify();
  });

  window.addEventListener("appinstalled", () => {
    deferredPrompt = null;
    notify();
  });

  async function triggerInstall() {
    if (!deferredPrompt) {
      return { outcome: "unavailable" };
    }
    deferredPrompt.prompt();
    const result = await deferredPrompt.userChoice;
    if (result && result.outcome === "accepted") {
      deferredPrompt = null;
    }
    notify();
    return result || { outcome: "dismissed" };
  }

  function onInstallStateChange(fn) {
    listeners.add(fn);
    fn({
      canPrompt: Boolean(deferredPrompt),
      isStandalone: isStandalone(),
      isIOS: isIOS()
    });
    return () => listeners.delete(fn);
  }

  if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => {
        // Silent fail on unsupported environments
      });
    });
  }

  global.CTP_PWA = {
    isStandalone,
    isIOS,
    triggerInstall,
    onInstallStateChange
  };
})(window);

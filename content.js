// Injects the fingerprint-spoofing patch into the page's own JS context
// (content scripts run in an isolated world and can't override page globals directly).
(async () => {
  const { fingerprintEnabled = true } = await chrome.storage.local.get("fingerprintEnabled");
  if (!fingerprintEnabled) return;

  const script = document.createElement("script");
  script.src = chrome.runtime.getURL("inject.js");
  script.onload = function () {
    this.remove();
  };
  (document.head || document.documentElement).prepend(script);
})();

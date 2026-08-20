# Noise Shield — Anti-Tracking Browser Extension

Noise Shield is a lightweight Chromium extension (Brave, Opera GX, Chrome) that makes cross-site tracking less reliable. It periodically fires decoy searches and site visits across unrelated topics to blur your real browsing interests, and randomizes canvas, audio, and WebGL fingerprinting signals so your device is harder to uniquely identify across sessions. Fully configurable — toggle each feature independently and tune the noise interval from the popup.

## Features

- **Decoy traffic** — background searches and site visits on a randomized interval to dilute advertiser/tracker profiling.
- **Fingerprint noise** — randomizes canvas, audio, WebGL, `hardwareConcurrency`, and `deviceMemory` signals.

## Install (unpacked / developer mode)

1. Clone this repo.
2. Go to `brave://extensions` (or `opera://extensions`, `chrome://extensions`).
3. Enable **Developer mode**.
4. Click **Load unpacked** and select this folder.

## Structure

- `manifest.json` — MV3 extension manifest
- `background.js` — service worker generating decoy search/site traffic on a randomized schedule
- `content.js` / `inject.js` — fingerprint-noise injection into page context
- `popup.html` / `popup.js` / `popup.css` — settings UI

## Configuration

Edit the arrays in `background.js` (`TOPIC_WORDS`, `DECOY_SITES`, `SEARCH_ENGINES`) to tune decoy traffic, and `inject.js` (`spoofedVendors`, `spoofedRenderers`, `hwOptions`, `memOptions`) to tune fingerprint spoofing. Reload the extension from the extensions page after edits.

## License

MIT — see [LICENSE](LICENSE).

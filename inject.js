// ===== Fingerprint noise, applied per-page-load =====
// Adds small, consistent-within-page but randomized-across-sessions noise
// to common fingerprinting surfaces: canvas, audio, WebGL, navigator props.

(function () {
  // Per-load seed so a single page's calls stay internally consistent
  // (avoids obviously broken rendering) while differing session to session.
  const seed = Math.random();
  function noise(scale) {
    return (Math.sin(seed * 9999) * scale) % scale;
  }

  // --- Canvas fingerprint noise ---
  const origToDataURL = HTMLCanvasElement.prototype.toDataURL;
  HTMLCanvasElement.prototype.toDataURL = function (...args) {
    try {
      const ctx = this.getContext("2d");
      if (ctx) {
        const imageData = ctx.getImageData(0, 0, this.width, this.height);
        for (let i = 0; i < imageData.data.length; i += 4) {
          const delta = Math.floor(noise(3));
          imageData.data[i] = Math.min(255, Math.max(0, imageData.data[i] + delta));
        }
        ctx.putImageData(imageData, 0, 0);
      }
    } catch (e) {
      /* cross-origin canvas or similar — skip noise, fall through */
    }
    return origToDataURL.apply(this, args);
  };

  const origGetImageData = CanvasRenderingContext2D.prototype.getImageData;
  CanvasRenderingContext2D.prototype.getImageData = function (...args) {
    const imageData = origGetImageData.apply(this, args);
    for (let i = 0; i < imageData.data.length; i += 4) {
      const delta = Math.floor(noise(3));
      imageData.data[i] = Math.min(255, Math.max(0, imageData.data[i] + delta));
    }
    return imageData;
  };

  // --- AudioContext fingerprint noise ---
  if (window.AudioBuffer) {
    const origGetChannelData = AudioBuffer.prototype.getChannelData;
    AudioBuffer.prototype.getChannelData = function (...args) {
      const data = origGetChannelData.apply(this, args);
      for (let i = 0; i < data.length; i += 100) {
        data[i] = data[i] + noise(0.0001);
      }
      return data;
    };
  }

  // --- WebGL renderer/vendor spoofing ---
  const spoofedVendors = ["Google Inc. (Intel)", "Google Inc. (NVIDIA)", "Google Inc. (AMD)"];
  const spoofedRenderers = [
    "ANGLE (Intel, Intel(R) UHD Graphics 620 Direct3D11 vs_5_0 ps_5_0)",
    "ANGLE (NVIDIA, NVIDIA GeForce GTX 1660 Direct3D11 vs_5_0 ps_5_0)",
    "ANGLE (AMD, AMD Radeon RX 580 Direct3D11 vs_5_0 ps_5_0)"
  ];
  const vendorPick = spoofedVendors[Math.floor(seed * spoofedVendors.length)];
  const rendererPick = spoofedRenderers[Math.floor(seed * spoofedRenderers.length)];

  for (const proto of [
    window.WebGLRenderingContext && WebGLRenderingContext.prototype,
    window.WebGL2RenderingContext && WebGL2RenderingContext.prototype
  ]) {
    if (!proto) continue;
    const origGetParameter = proto.getParameter;
    proto.getParameter = function (param) {
      // UNMASKED_VENDOR_WEBGL = 37445, UNMASKED_RENDERER_WEBGL = 37446
      if (param === 37445) return vendorPick;
      if (param === 37446) return rendererPick;
      return origGetParameter.apply(this, arguments);
    };
  }

  // --- navigator.hardwareConcurrency / deviceMemory jitter ---
  try {
    const hwOptions = [4, 8, 12, 16];
    Object.defineProperty(navigator, "hardwareConcurrency", {
      get: () => hwOptions[Math.floor(seed * hwOptions.length)]
    });
  } catch (e) {}

  try {
    const memOptions = [4, 8, 16];
    Object.defineProperty(navigator, "deviceMemory", {
      get: () => memOptions[Math.floor(seed * memOptions.length)]
    });
  } catch (e) {}
})();

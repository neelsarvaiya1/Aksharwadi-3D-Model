/**
 * Universal GPU Acceleration Detection & Adaptive Quality Governor
 * Probes WebGPU (high-performance adapter) and WebGL2 unmasked renderer info
 * across desktop, Apple Silicon, Android (Adreno/Mali), iOS, and software fallbacks.
 */

export const QUALITY_PRESETS = {
  ultra: {
    id: 'ultra',
    label: 'Ultra',
    dprCap: 2.0,
    shadowSize: 4096,
    enableBloom: true,
    enableReflections: true,
    anisotropy: 16,
    dustCount: 480,
    treeRingScale: 1.0,
    exposure: 1.0,
  },
  high: {
    id: 'high',
    label: 'High',
    dprCap: 1.75,
    shadowSize: 2048,
    enableBloom: true,
    enableReflections: true,
    anisotropy: 8,
    dustCount: 300,
    treeRingScale: 0.9,
    exposure: 1.0,
  },
  balanced: {
    id: 'balanced',
    label: 'Balanced',
    dprCap: 1.25,
    shadowSize: 1024,
    enableBloom: false,
    enableReflections: false,
    anisotropy: 4,
    dustCount: 150,
    treeRingScale: 0.7,
    exposure: 1.0,
  },
  eco: {
    id: 'eco',
    label: 'Power Saver',
    dprCap: 1.0,
    shadowSize: 512,
    enableBloom: false,
    enableReflections: false,
    anisotropy: 2,
    dustCount: 0,
    treeRingScale: 0.5,
    exposure: 1.0,
  },
};

export async function detectGpuCapabilities() {
  const info = {
    webgpuAvailable: false,
    webgpuAdapter: null,
    webgl2Available: false,
    rendererName: 'Unknown GPU',
    vendorName: 'Unknown',
    isSoftware: false,
    isMobile: /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent),
    hardwareThreads: navigator.hardwareConcurrency || 4,
    deviceMemoryGb: navigator.deviceMemory || 4,
    maxTextureSize: 4096,
    recommendedTier: 'high',
    activeApi: 'WebGL2',
  };

  // 1. Probe WebGPU (native GPU acceleration on Chrome/Edge/Safari/Arc)
  if ('gpu' in navigator && navigator.gpu) {
    try {
      const adapter = await navigator.gpu.requestAdapter({ powerPreference: 'high-performance' });
      if (adapter) {
        info.webgpuAvailable = true;
        const ai = adapter.info || (adapter.requestAdapterInfo ? await adapter.requestAdapterInfo() : null);
        if (ai) {
          info.webgpuAdapter = [ai.vendor, ai.architecture, ai.description].filter(Boolean).join(' ').trim() || 'WebGPU Hardware';
          info.vendorName = ai.vendor || info.vendorName;
          info.rendererName = ai.description || ai.architecture || info.webgpuAdapter;
        } else {
          info.webgpuAdapter = 'WebGPU Adapter';
        }
      }
    } catch {
      info.webgpuAvailable = false;
    }
  }

  // 2. Probe WebGL2 hardware limits & unmasked renderer string
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2', { powerPreference: 'high-performance', antialias: false });
    if (gl) {
      info.webgl2Available = true;
      info.maxTextureSize = gl.getParameter(gl.MAX_TEXTURE_SIZE) || 4096;
      const dbg = gl.getExtension('WEBGL_debug_renderer_info');
      if (dbg) {
        const unmaskedVendor = gl.getParameter(dbg.UNMASKED_VENDOR_WEBGL) || '';
        const unmaskedRenderer = gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '';
        if (info.rendererName === 'Unknown GPU' || !info.rendererName) {
          info.rendererName = unmaskedRenderer || 'WebGL2 GPU';
        }
        info.vendorName = unmaskedVendor || info.vendorName;
        info.isSoftware = /SwiftShader|llvmpipe|Software|Microsoft Basic/i.test(unmaskedRenderer);
      }
      const loseCtx = gl.getExtension('WEBGL_lose_context');
      if (loseCtx) loseCtx.loseContext();
    }
  } catch {
    info.webgl2Available = false;
  }

  // 3. Classify device tier for smooth real-time FPS on any device
  const r = info.rendererName;
  if (info.isSoftware) {
    info.recommendedTier = 'balanced';
  } else if (/RTX|RX\s?[6789]|Apple M[1-9]|Radeon Pro|Quadro|A1[0-9]0|Arc\s?[AB]/i.test(r)) {
    info.recommendedTier = 'ultra';
  } else if (info.isMobile) {
    info.recommendedTier = /Adreno\s?[78]|Apple GPU|Immortalis/i.test(r) ? 'high' : 'balanced';
  } else if (info.maxTextureSize >= 8192 && info.deviceMemoryGb >= 6) {
    info.recommendedTier = 'high';
  } else {
    info.recommendedTier = 'balanced';
  }

  // Prefer crisp hardware-clean label
  info.shortLabel = formatGpuLabel(info);
  return info;
}

function formatGpuLabel(info) {
  if (info.isSoftware) return 'Software WebGL';
  const raw = info.rendererName
    .replace(/ANGLE\s*\([^,]*,\s*/i, '')
    .replace(/\s*Direct3D.*$/i, '')
    .replace(/\s*OpenGL.*$/i, '')
    .replace(/\)$/, '')
    .trim();
  if (raw.length > 28) return raw.slice(0, 27) + '…';
  return raw || (info.webgpuAvailable ? 'WebGPU' : 'WebGL2');
}

export class AdaptiveQualityGovernor {
  constructor(initialTier = 'high', onTierChange = null) {
    this.tier = QUALITY_PRESETS[initialTier] ? initialTier : 'high';
    this.autoEnabled = true;
    this.onTierChange = onTierChange;
    this.emaMs = 16.6;
    this.sampleCount = 0;
    this.lastAdjust = performance.now();
    this.fps = 60;
  }

  setManualTier(tier) {
    if (!QUALITY_PRESETS[tier]) return;
    this.autoEnabled = false;
    if (this.tier !== tier) {
      this.tier = tier;
      this.onTierChange?.(QUALITY_PRESETS[tier]);
    }
  }

  setAuto(enabled) {
    this.autoEnabled = enabled;
  }

  recordFrame(dtSeconds) {
    const ms = Math.min(200, Math.max(1, dtSeconds * 1000));
    this.emaMs = this.emaMs * 0.92 + ms * 0.08;
    this.fps = Math.round(1000 / Math.max(4, this.emaMs));
    this.sampleCount++;

    if (!this.autoEnabled || this.sampleCount < 45) return;
    const now = performance.now();
    if (now - this.lastAdjust < 4500) return;

    const order = ['eco', 'balanced', 'high', 'ultra'];
    const idx = order.indexOf(this.tier);
    if (this.emaMs > 42 && idx > 0) {
      this.tier = order[idx - 1];
      this.lastAdjust = now;
      this.onTierChange?.(QUALITY_PRESETS[this.tier]);
    } else if (this.emaMs < 13 && idx < order.length - 1) {
      this.tier = order[idx + 1];
      this.lastAdjust = now;
      this.onTierChange?.(QUALITY_PRESETS[this.tier]);
    }
  }

  get preset() {
    return QUALITY_PRESETS[this.tier];
  }
}

(function () {
  const STORAGE_KEY = 'itmec_home_spotlights';
  const IMG_PREFIX = 'itmec_homeimg_';
  const SETTINGS_SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbysWTOCaNONuUMECfwLriwqvmPJDZ-9KafRVwJMFfeeTXwnfEroM4MyZUmlw24pYxCgZA/exec';
  const MAX_CELL_CHARS = 42000;

  function escapeHtml(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function normalizeImageUrl(rawUrl) {
    let url = String(rawUrl || '').trim();
    if (!url) return '';
    if (url.startsWith('data:image/')) return url;
    if (!/^https?:\/\//i.test(url) && !/^[a-z0-9_ %().-]+\.(jpe?g|png|webp|gif)$/i.test(url)) {
      url = 'https://' + url;
    }
    if (!/^https?:\/\//i.test(url)) return url;
    let parsed;
    try { parsed = new URL(url); } catch (e) { return ''; }
    if (!['https:', 'http:'].includes(parsed.protocol)) return '';
    if (parsed.hostname.toLowerCase() === 'drive.google.com') {
      const m = parsed.pathname.match(/\/file\/d\/([^/]+)/);
      const id = (m && m[1]) || parsed.searchParams.get('id') || '';
      if (id) return `https://drive.google.com/thumbnail?id=${encodeURIComponent(id)}&sz=w1000`;
    }
    if (parsed.protocol === 'http:') parsed.protocol = 'https:';
    return parsed.toString();
  }

  function isSafeHref(rawUrl) {
    const u = String(rawUrl || '').trim();
    if (!u) return '';
    if (/^https?:\/\//i.test(u)) return u;
    if (/^[a-z0-9_./-]+\.html(#[\w-]+)?$/i.test(u)) return u;
    return '';
  }

  function isCloudImgKey(key) {
    return typeof key === 'string' && key.startsWith(IMG_PREFIX);
  }

  function resolveImageSrc(ref) {
    if (!ref) return '';
    if (typeof ref === 'string' && ref.startsWith('cloud:')) {
      return localStorage.getItem(ref.slice(6)) || '';
    }
    return String(ref);
  }

  function getSpotlights() {
    try {
      const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
      return Array.isArray(parsed) ? parsed : [];
    } catch (e) {
      return [];
    }
  }

  async function compressImageFile(file) {
    return new Promise((resolve, reject) => {
      if (!file || !file.type || !file.type.startsWith('image/')) {
        reject(new Error('Please choose a valid image file.'));
        return;
      }
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Could not read the selected image file.'));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error('Could not decode the selected image.'));
        img.onload = () => {
          const canvas = document.createElement('canvas');
          const ctx = canvas.getContext('2d');
          const maxSizes = [720, 560, 440, 340, 260];
          const qualities = [0.72, 0.6, 0.5, 0.42];
          let best = '';

          for (let s = 0; s < maxSizes.length; s++) {
            const maxDim = maxSizes[s];
            const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
            const w = Math.max(1, Math.round(img.width * scale));
            const h = Math.max(1, Math.round(img.height * scale));
            canvas.width = w;
            canvas.height = h;
            ctx.fillStyle = '#071430';
            ctx.fillRect(0, 0, w, h);
            ctx.drawImage(img, 0, 0, w, h);

            for (let q = 0; q < qualities.length; q++) {
              const dataUrl = canvas.toDataURL('image/jpeg', qualities[q]);
              best = dataUrl;
              if (dataUrl.length <= MAX_CELL_CHARS) {
                resolve(dataUrl);
                return;
              }
            }
          }
          if (best && best.length <= 48500) {
            resolve(best);
          } else {
            reject(new Error('Image is still too large for cloud sync. Try a smaller photo or paste a Google Drive link.'));
          }
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  async function syncFromCloud() {
    if (!SETTINGS_SCRIPT_URL) return getSpotlights();
    try {
      const res = await fetch(`${SETTINGS_SCRIPT_URL}?action=getAll&t=${Date.now()}`, { cache: 'no-store' });
      if (!res.ok) return getSpotlights();
      const data = await res.json();
      if (!data || !data.success || !data.settings) return getSpotlights();

      const settings = data.settings;
      if (Object.prototype.hasOwnProperty.call(settings, STORAGE_KEY)) {
        localStorage.setItem(STORAGE_KEY, String(settings[STORAGE_KEY]));
      } else {
        localStorage.removeItem(STORAGE_KEY);
      }

      Object.keys(settings).forEach(k => {
        if (isCloudImgKey(k)) localStorage.setItem(k, String(settings[k]));
      });
      for (let i = localStorage.length - 1; i >= 0; i--) {
        const k = localStorage.key(i);
        if (isCloudImgKey(k) && !Object.prototype.hasOwnProperty.call(settings, k)) {
          localStorage.removeItem(k);
        }
      }

      window.dispatchEvent(new Event('itmec_home_spotlights_synced'));
    } catch (e) {
      // Keep cached localStorage spotlights silently when offline
    }
    return getSpotlights();
  }

  window.ITMECHomeSpotlights = {
    storageKey: STORAGE_KEY,
    imgPrefix: IMG_PREFIX,
    settingsUrl: SETTINGS_SCRIPT_URL,
    escapeHtml,
    normalizeImageUrl,
    isSafeHref,
    isCloudImgKey,
    resolveImageSrc,
    getSpotlights,
    compressImageFile,
    syncFromCloud
  };
})();

(function () {
  const PLACEMENTS_KEY = 'itmec_placements';
  const ACHIEVEMENTS_KEY = 'itmec_achievements';
  const IMG_PREFIX = 'itmec_showimg_';
  const SETTINGS_SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbysWTOCaNONuUMECfwLriwqvmPJDZ-9KafRVwJMFfeeTXwnfEroM4MyZUmlw24pYxCgZA/exec';
  const MAX_CELL_CHARS = 42000;

  // Real placements & achievements imported from news.html
  const DEFAULT_PLACEMENTS = [
    {
      id: 'default_vignesh_amazon',
      name: 'Vignesh N',
      company: 'Amazon',
      role: 'Placed at Amazon',
      package: '₹33 LPA Package',
      batch: '',
      year: '',
      notes: 'Secured placement at Amazon with a package of ₹33 LPA. Vignesh demonstrated exceptional problem-solving skills and expertise in cloud technologies.',
      photo: 'Vignesh.png',
      isDefault: true
    },
    {
      id: 'default_harsini_intellipat',
      name: 'Harsini K',
      company: 'Intellipat',
      role: 'Placed at Intellipat',
      package: '₹9 LPA Package',
      batch: '',
      year: '',
      notes: 'Successfully placed at Intellipat with a package of ₹9 LPA. Her dedication to learning and continuous improvement made her an ideal candidate.',
      photo: 'harsini.png',
      isDefault: true
    }
  ];

  const DEFAULT_ACHIEVEMENTS = [
    {
      id: 'default_gunaseelan_award',
      title: 'GUNASEELAN B',
      category: 'paper',
      student: 'Final Year IT Student',
      award: '1st & 2nd Prize',
      event: 'Indra Ganesan College of Engineering, Trichy',
      date: '',
      description: 'Final year IT student who won First Prize in Paper Presentation and Second Prize in Project Contest at Indra Ganesan College of Engineering, Trichy.',
      images: ['n1.jpg'],
      isDefault: true
    },
    {
      id: 'default_tech_champions',
      title: 'Technical Event Champions',
      category: 'paper',
      student: 'BABU B, BALAJI K, CHANDHRU MD, DHIVAGAR B',
      award: '1st Prize',
      event: 'Karpaga Vinayaga College of Engineering and Technology, Chengalpet',
      date: '',
      description: 'Won First Prize in Paper Presentation at Karpaga Vinayaga College of Engineering and Technology, Chengalpet.',
      images: ['n2.jpg'],
      isDefault: true
    },
    {
      id: 'default_esports_winners',
      title: 'E-Sports Competition Winners',
      category: 'sports',
      student: 'ARUNKUMAR M, DHINESH R, CHANDHRU MD, MAADHESH V',
      award: '1st Prize',
      event: "St. Anne's College of Engineering and Technology, Pandruti",
      date: '',
      description: "Secured First Prize in E-SPORTS at St. Anne's College of Engineering and Technology, Pandruti.",
      images: ['n3.jpg'],
      isDefault: true
    }
  ];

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
    if (!/^https?:\/\//i.test(url)) url = 'https://' + url;

    let parsed;
    try { parsed = new URL(url); } catch (e) { return ''; }
    if (!['https:', 'http:'].includes(parsed.protocol)) return '';

    if (parsed.hostname.toLowerCase() === 'drive.google.com') {
      const fileMatch = parsed.pathname.match(/\/file\/d\/([^/]+)/);
      const idParam = parsed.searchParams.get('id');
      const fileId = (fileMatch && fileMatch[1]) || idParam || '';
      if (fileId) return `https://drive.google.com/thumbnail?id=${encodeURIComponent(fileId)}&sz=w1000`;
    }
    if (parsed.protocol === 'http:') parsed.protocol = 'https:';
    return parsed.toString();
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

  function getPlacements() {
    try {
      const parsed = JSON.parse(localStorage.getItem(PLACEMENTS_KEY) || '[]');
      return Array.isArray(parsed) ? parsed : [];
    } catch (e) {
      return [];
    }
  }

  function getAchievements() {
    try {
      const parsed = JSON.parse(localStorage.getItem(ACHIEVEMENTS_KEY) || '[]');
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
          const maxSizes = [680, 560, 440, 340, 260];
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
    if (!SETTINGS_SCRIPT_URL) return { placements: getPlacements(), achievements: getAchievements() };
    try {
      const res = await fetch(`${SETTINGS_SCRIPT_URL}?action=getAll&t=${Date.now()}`, { cache: 'no-store' });
      if (!res.ok) return { placements: getPlacements(), achievements: getAchievements() };
      const data = await res.json();
      if (!data || !data.success || !data.settings) return { placements: getPlacements(), achievements: getAchievements() };

      const settings = data.settings;
      if (Object.prototype.hasOwnProperty.call(settings, PLACEMENTS_KEY)) {
        localStorage.setItem(PLACEMENTS_KEY, String(settings[PLACEMENTS_KEY]));
      } else {
        localStorage.removeItem(PLACEMENTS_KEY);
      }
      if (Object.prototype.hasOwnProperty.call(settings, ACHIEVEMENTS_KEY)) {
        localStorage.setItem(ACHIEVEMENTS_KEY, String(settings[ACHIEVEMENTS_KEY]));
      } else {
        localStorage.removeItem(ACHIEVEMENTS_KEY);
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

      window.dispatchEvent(new Event('itmec_showcase_synced'));
    } catch (e) {
      // Keep cached localStorage records silently when offline
    }
    return { placements: getPlacements(), achievements: getAchievements() };
  }

  function getMergedPlacements() {
    const custom = getPlacements();
    const customIds = new Set(custom.map(x => x.id));
    return [...custom, ...DEFAULT_PLACEMENTS.filter(d => !customIds.has(d.id))];
  }

  function getMergedAchievements() {
    const custom = getAchievements();
    const customIds = new Set(custom.map(x => x.id));
    return [...custom, ...DEFAULT_ACHIEVEMENTS.filter(d => !customIds.has(d.id))];
  }

  window.ITMECShowcaseSync = {
    placementsKey: PLACEMENTS_KEY,
    achievementsKey: ACHIEVEMENTS_KEY,
    imgPrefix: IMG_PREFIX,
    defaultPlacements: DEFAULT_PLACEMENTS,
    defaultAchievements: DEFAULT_ACHIEVEMENTS,
    settingsUrl: SETTINGS_SCRIPT_URL,
    escapeHtml,
    normalizeImageUrl,
    isCloudImgKey,
    resolveImageSrc,
    getPlacements,
    getAchievements,
    getMergedPlacements,
    getMergedAchievements,
    compressImageFile,
    syncFromCloud
  };
})();

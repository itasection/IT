(function () {
  const CUSTOM_KEY = 'itmec_custom_faculty';
  const OVERRIDES_KEY = 'itmec_faculty_overrides';
  const IMG_PREFIX = 'itmec_facimg_';
  const SETTINGS_SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbysWTOCaNONuUMECfwLriwqvmPJDZ-9KafRVwJMFfeeTXwnfEroM4MyZUmlw24pYxCgZA/exec';
  const MAX_CELL_CHARS = 42000;

  const DEFAULT_FACULTY = [
    {
      id: 'kalaivany', name: 'Dr. S. Kalaivany', degree: 'M.E., Ph.D.',
      position: 'Professor & Head of the Department', badge: 'HOD', exp: '19+ Yrs',
      photo: 'kvmam.jpg',
      email: 'hodit@mailamengg.com', phone: '+91 94869 47802',
      tags: ['Cloud Computing', 'Research Leadership', 'Mentoring'],
      highlights: [
        'Head of the Department of Information Technology',
        'Over 19 years of teaching and research experience',
        'Specialized in Cloud Computing & research culture',
        'Leads curriculum development and academic excellence'
      ],
      bio: 'She is an experienced faculty member with over 19 years of teaching and research experience, specializing in Cloud Computing. She is committed to academic excellence, innovation, and student mentoring in the field of IT and engineering education. As the Head of the Department, she provides strong leadership, fostering research culture, curriculum development, and guiding the department towards academic excellence.',
      books: [],
      papers: []
    },
    {
      id: 'gajendiran', name: 'Mr. R. Gajendiran', degree: 'M.E.',
      position: 'Associate Professor & HoD In-charge', badge: 'HoD I/C', exp: '18.5+ Yrs',
      photo: 'gaji sir.jpg',
      email: 'gajendiranit@mailamengg.com', phone: '+91 84895 85474',
      tags: ['All Major Subjects', 'Academic Leadership', 'CSE Research'],
      highlights: [
        'HoD In-Charge overseeing academic & administrative activities',
        'Over 18.5 years of teaching and research experience',
        'Expertise across all major IT & CSE subjects',
        'Dedicated mentor guiding continuous departmental growth'
      ],
      bio: 'He is a senior faculty member with over 18.5 years of teaching and research experience, possessing expertise across all major subjects and currently pursuing Ph.D. in Computer Science and Engineering. Dedicated to academic excellence, innovation, and student mentoring, he plays a vital role in shaping future professionals. As the HOD In-charge, he provides effective leadership, oversees academic and administrative activities, and guides the department towards continuous growth and excellence.',
      books: [],
      papers: []
    },
    {
      id: 'loganathan', name: 'Mr. K. Loganathan', degree: 'M.E.',
      position: 'Assistant Professor & Batch Coordinator', badge: 'Batch Coordinator', exp: '13+ Yrs',
      photo: 'logisir.jpg',
      email: 'loganathanit@mailamengg.com', phone: '+91 99942 25662',
      tags: ['Batch Coordinator', 'Core IT', 'Mentoring'],
      highlights: [
        'Batch Coordinator guiding student activities & mentoring',
        'Over 13 years of teaching and research experience',
        'Multi-subject expertise across core IT courses',
        'Committed to quality education & academic support'
      ],
      bio: 'He is a senior faculty member with over 13 years of teaching and research experience and currently pursuing Ph.D. in Computer Science and Engineering. With expertise across multiple subjects, he is dedicated to delivering quality education, mentoring students, and supporting their academic journey. In addition to his teaching role, he also serves as a Batch Coordinator, guiding and coordinating student activities with responsibility and commitment.',
      books: [],
      papers: []
    },
    {
      id: 'ramya', name: 'Mrs. C. Ramya', degree: 'M.Tech.',
      position: 'Assistant Professor & R&D Coordinator', badge: 'R&D Coordinator', exp: '8+ Yrs',
      photo: 'ramyamam.jpg',
      email: 'ramyait@mailamengg.com', phone: '+91 86082 04241',
      tags: ['DSA', 'DBMS', 'Data Warehousing', 'R&D'],
      highlights: [
        'Research & Development (R&D) Coordinator',
        'Over 8 years of teaching and research experience',
        'Core expertise in DSA, DBMS, and Data Warehousing',
        'Guides student research initiatives and innovative projects'
      ],
      bio: 'She is a senior faculty member with over 8 years of teaching and research experience and currently pursuing Ph.D. in Computer Science and Engineering. Strong in subjects like Data Structures and Algorithms (DSA), Database Management Systems (DBMS), and Data Warehousing (DW), she is dedicated to academic excellence, innovation, and student mentoring. In addition to her teaching role, she also serves as the Research and Development Coordinator, fostering research initiatives, guiding student projects, and promoting an innovative learning environment.',
      books: [],
      papers: []
    },
    {
      id: 'aswini', name: 'Ms. R. Aswini', degree: 'M.E.',
      position: 'Assistant Professor', badge: 'IT Faculty', exp: '2+ Yrs',
      photo: 'aswinimam.jpg',
      email: '', phone: '',
      tags: ['FDS', 'Operating Systems', 'TQM'],
      highlights: [
        'Over 2 years of teaching and research experience',
        'Expertise in FDS, Operating Systems, and TQM',
        'Focused on practical learning and student mentoring'
      ],
      bio: 'She is a faculty member with over 2 years of teaching and research experience in Information Technology and Engineering. She has strong expertise in subjects like Foundation of Data Science (FDS), Introduction to Operating System (IOS), and Total Quality Management (TQM), and is dedicated to delivering quality education, mentoring students, and promoting practical learning experiences.',
      books: [],
      papers: []
    },
    {
      id: 'sathiya', name: 'Mrs. S. Sathiya', degree: 'M.Tech.',
      position: 'Assistant Professor & Exam Cell Coordinator', badge: 'Exam Cell', exp: '12+ Yrs',
      photo: 'sathyamam.jpg',
      email: 'sathyait@mailamengg.com', phone: '+91 97864 76000',
      tags: ['Exam Cell', 'All Major Subjects', 'Mentoring'],
      highlights: [
        'Exam Cell Coordinator ensuring smooth academic operations',
        'Over 12 years of teaching and research experience',
        'Expertise across all major IT subjects',
        'Dedicated mentor supporting overall student learning'
      ],
      bio: 'She is a faculty member with over 12 years of teaching and research experience and currently pursuing Ph.D. in Computer Science and Engineering. With expertise across all major subjects, she is dedicated to academic excellence, mentoring students, and supporting their overall learning journey. In addition to her teaching role, she serves as the Exam Cell Coordinator, efficiently managing examination processes and ensuring smooth academic operations.',
      books: [],
      papers: []
    },
    {
      id: 'archana', name: 'Ms. P. Archana Devi', degree: 'M.Tech.',
      position: 'Assistant Professor', badge: 'IT Faculty', exp: '4+ Yrs',
      photo: 'archumam.jpg',
      email: '', phone: '',
      tags: ['AI & ML', 'Data Warehousing', 'OOP'],
      highlights: [
        'Over 4 years of teaching and research experience',
        'Expertise in AI & ML, Data Warehousing, and OOP',
        'Fosters innovative, student-centered learning experiences'
      ],
      bio: 'She is an energetic faculty member with over 4 years of teaching and research experience in Information Technology and Engineering. She has strong knowledge in subjects like Artificial Intelligence & Machine Learning (AIML), Data Warehousing (DW), and Object-Oriented Programming (OOPS), and is dedicated to delivering quality education, mentoring students, and fostering innovative learning experiences.',
      books: [],
      papers: []
    },
    {
      id: 'karthikeyan', name: 'Mr. A. Karthikeyan', degree: 'M.E.',
      position: 'Assistant Professor & Deputy Boys Hostel Warden', badge: 'Deputy Warden', exp: '6+ Yrs',
      photo: 'karthiksir.jpg',
      email: 'karthikeyanit@mailamengg.com', phone: '+91 99440 56922',
      tags: ['OOP', 'Web Essentials', 'Full Stack Dev'],
      highlights: [
        'Deputy Boys Hostel Warden',
        'Over 6 years of teaching and research experience',
        'Expertise in OOP, Web Essentials, and Full Stack Development',
        'Focused on hands-on coding & practical learning'
      ],
      bio: 'He is a faculty member with over 6 years of teaching and research experience and currently pursuing Ph.D. in Computer Science and Engineering. He has strong expertise in subjects like Object-Oriented Programming (OOPS), Web Essentials (WE), and Full Stack Development (FSD), and is dedicated to delivering quality education, mentoring students, and fostering practical learning experiences.',
      books: [],
      papers: []
    },
    {
      id: 'ramesh', name: 'Mr. S. Ramesh', degree: 'M.Tech.',
      position: 'Assistant Professor & Placement Cell Coordinator', badge: 'Placement Cell', exp: '2+ Yrs',
      photo: 'rameshsir.jpg',
      email: 'rameshit@mailamengg.com', phone: '+91 99523 57548',
      tags: ['C & Java', 'TOC', 'Placement Cell'],
      highlights: [
        'Placement Cell Coordinator for career & interview readiness',
        'Over 2 years of teaching and research experience',
        'Expertise in Programming in C, Java, and TOC',
        'Guides students in placements and technical skill building'
      ],
      bio: 'He is a faculty member with over 2 years of teaching and research experience and currently pursuing Ph.D. in Computer Science and Engineering. He has strong expertise in Programming in C, Java, and Theory of Computation (TOC), and is dedicated to delivering quality education, mentoring students, and fostering technical skills. In addition to his teaching role, he serves as the Placement Cell Coordinator, guiding students in career opportunities, placement preparation, and professional development.',
      books: [],
      papers: []
    },
    {
      id: 'lavanya', name: 'Mrs. M. Lavanya', degree: 'M.Tech.',
      position: 'Assistant Professor', badge: 'IT Faculty', exp: '2+ Yrs',
      photo: 'lavmam.jpg',
      email: 'lavanyait@mailamengg.com', phone: '+91 97905 44286',
      tags: ['OOP', 'Web Essentials', 'Mentoring'],
      highlights: [
        'Over 2 years of teaching and research experience',
        'Expertise in OOP and Web Essentials',
        'Supports holistic student academic and personal growth'
      ],
      bio: 'She is a faculty member with over 2 years of teaching and research experience in Information Technology and Engineering. She has strong expertise in Object-Oriented Programming (OOPS) and Web Essentials (WE) and is dedicated to mentoring students, fostering their overall development, and supporting their academic and personal growth.',
      books: [],
      papers: []
    },
    {
      id: 'vijayalakshmi', name: 'Mrs. M. Vijayalakshmi', degree: 'MCA, M.Phil.',
      position: 'Assistant Professor', badge: 'IT Faculty', exp: '3+ Yrs',
      photo: 'vijimam.jpg',
      email: '', phone: '',
      tags: ['Python Programming', 'Student Development'],
      highlights: [
        'Over 3 years of teaching and research experience',
        'Strong expertise in Python Programming',
        'Leads student development and mentoring activities'
      ],
      bio: 'She is a faculty member with over 3 years of teaching and research experience in Information Technology and Engineering. She has strong expertise in Python programming and is dedicated to mentoring students, fostering their overall development, and supporting their academic and personal growth through student development activities.',
      books: [],
      papers: []
    },
    {
      id: 'sharmila', name: 'Mrs. P. Sharmila', degree: 'M.Tech.',
      position: 'Assistant Professor', badge: 'IT Faculty', exp: 'IT Faculty',
      photo: 'sharmi mam.jpg',
      email: '', phone: '',
      tags: ['Python Programming', 'Student Mentoring'],
      highlights: [
        'Strong expertise in Python Programming',
        'Dedicated mentor supporting student growth',
        'Active in student development initiatives'
      ],
      bio: 'She is a faculty member in Information Technology and Engineering with strong expertise in Python programming. She is dedicated to mentoring students, fostering their overall development, and supporting their academic and personal growth through student development activities.',
      books: [],
      papers: []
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
    if (!/^https?:\/\//i.test(url) && !/^[a-z0-9_ %().-]+\.(jpe?g|png|webp|gif)$/i.test(url)) {
      url = 'https://' + url;
    }
    if (!/^https?:\/\//i.test(url)) return url; // preserve relative local asset filenames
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

  function resolvePhotoSrc(ref) {
    if (!ref) return 'p.png';
    if (typeof ref === 'string' && ref.startsWith('cloud:')) {
      return localStorage.getItem(ref.slice(6)) || 'p.png';
    }
    return String(ref);
  }

  function getCustomFaculty() {
    try {
      const parsed = JSON.parse(localStorage.getItem(CUSTOM_KEY) || '[]');
      return Array.isArray(parsed) ? parsed : [];
    } catch (e) {
      return [];
    }
  }

  function getOverrides() {
    try {
      const parsed = JSON.parse(localStorage.getItem(OVERRIDES_KEY) || '{}');
      return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
    } catch (e) {
      return {};
    }
  }

  function getMergedFaculty(includeHidden) {
    const overrides = getOverrides();
    const custom = getCustomFaculty();

    const mergedDefaults = DEFAULT_FACULTY.map(base => {
      const ov = overrides[base.id];
      if (!ov || typeof ov !== 'object') return { ...base, isDefault: true, hidden: false };
      return {
        ...base,
        ...ov,
        id: base.id,
        isDefault: true,
        hasOverride: true,
        hidden: !!ov.hidden,
        tags: Array.isArray(ov.tags) ? ov.tags : base.tags,
        highlights: Array.isArray(ov.highlights) ? ov.highlights : base.highlights,
        books: Array.isArray(ov.books) ? ov.books : base.books,
        papers: Array.isArray(ov.papers) ? ov.papers : base.papers
      };
    });

    const mappedCustom = custom.map(f => ({
      ...f,
      isDefault: false,
      hidden: !!f.hidden,
      tags: Array.isArray(f.tags) ? f.tags : [],
      highlights: Array.isArray(f.highlights) ? f.highlights : [],
      books: Array.isArray(f.books) ? f.books : [],
      papers: Array.isArray(f.papers) ? f.papers : []
    }));

    const combined = [...mergedDefaults, ...mappedCustom];
    return includeHidden ? combined : combined.filter(f => !f.hidden);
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
          const maxSizes = [640, 520, 420, 320, 240];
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
    if (!SETTINGS_SCRIPT_URL) return getMergedFaculty(false);
    try {
      const res = await fetch(`${SETTINGS_SCRIPT_URL}?action=getAll&t=${Date.now()}`, { cache: 'no-store' });
      if (!res.ok) return getMergedFaculty(false);
      const data = await res.json();
      if (!data || !data.success || !data.settings) return getMergedFaculty(false);

      const settings = data.settings;
      if (Object.prototype.hasOwnProperty.call(settings, CUSTOM_KEY)) {
        localStorage.setItem(CUSTOM_KEY, String(settings[CUSTOM_KEY]));
      } else {
        localStorage.removeItem(CUSTOM_KEY);
      }

      if (Object.prototype.hasOwnProperty.call(settings, OVERRIDES_KEY)) {
        localStorage.setItem(OVERRIDES_KEY, String(settings[OVERRIDES_KEY]));
      } else {
        localStorage.removeItem(OVERRIDES_KEY);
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

      window.dispatchEvent(new Event('itmec_faculty_synced'));
    } catch (e) {
      // Keep cached localStorage faculty silently when offline
    }
    return getMergedFaculty(false);
  }

  window.ITMECFacultySync = {
    customKey: CUSTOM_KEY,
    overridesKey: OVERRIDES_KEY,
    imgPrefix: IMG_PREFIX,
    defaultFaculty: DEFAULT_FACULTY,
    settingsUrl: SETTINGS_SCRIPT_URL,
    escapeHtml,
    normalizeImageUrl,
    isCloudImgKey,
    resolvePhotoSrc,
    getCustomFaculty,
    getOverrides,
    getMergedFaculty,
    compressImageFile,
    syncFromCloud
  };
})();

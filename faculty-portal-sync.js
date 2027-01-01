(function () {
  // Paste your deployed FACULTY_SCRIPT.gs Web App URL (ending in /exec) below
  // to store faculty registrations, approvals, mentorship, and attendance in
  // your SEPARATE Faculty Google Sheet across ALL devices.
  const FACULTY_SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbyAHZsNj1XUwIjMxnbHsQV-zM9FQ__BmGXfNta9e_Z_XXQsy00QNsmYJxaNZ-PmGak-/exec';

  const LOCAL_ACC_KEY = 'itmec_faculty_portal_accounts';
  const LOCAL_MENTOR_PREFIX = 'itmec_fac_mentor_';
  const LOCAL_ATT_PREFIX = 'itmec_fac_att_';
  const LOCAL_NOTES_PREFIX = 'itmec_fac_notes_';
  const SESSION_KEY = 'itmec_faculty_session';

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
      const m = parsed.pathname.match(/\/file\/d\/([^/]+)/);
      const id = (m && m[1]) || parsed.searchParams.get('id') || '';
      if (id) return `https://drive.google.com/thumbnail?id=${encodeURIComponent(id)}&sz=w1000`;
    }
    if (parsed.protocol === 'http:') parsed.protocol = 'https:';
    return parsed.toString();
  }

  async function hashPassword(plain) {
    const text = 'itmec_fac_v1::' + String(plain || '');
    if (window.crypto && window.crypto.subtle && window.TextEncoder) {
      const buf = await window.crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
      return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
    }
    // Lightweight fallback hash for non-HTTPS file:// contexts
    let h1 = 0xdeadbeef ^ text.length;
    let h2 = 0x41c6ce57 ^ text.length;
    for (let i = 0; i < text.length; i++) {
      const ch = text.charCodeAt(i);
      h1 = Math.imul(h1 ^ ch, 2654435761);
      h2 = Math.imul(h2 ^ ch, 1597334677);
    }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return (h2 >>> 0).toString(16).padStart(8, '0') + (h1 >>> 0).toString(16).padStart(8, '0');
  }

  function getLocalAccounts() {
    try {
      const arr = JSON.parse(localStorage.getItem(LOCAL_ACC_KEY) || '[]');
      return Array.isArray(arr) ? arr : [];
    } catch (e) { return []; }
  }
  function saveLocalAccounts(arr) {
    localStorage.setItem(LOCAL_ACC_KEY, JSON.stringify(Array.isArray(arr) ? arr : []));
  }
  function stripHash(acc) {
    if (!acc) return null;
    const copy = { ...acc };
    delete copy.passwordHash;
    return copy;
  }

  async function postJson(payload) {
    const res = await fetch(FACULTY_SCRIPT_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(payload)
    });
    if (!res.ok) throw new Error('Network error communicating with Faculty Sheet.');
    return res.json();
  }

  async function registerFaculty(data) {
    const passwordHash = await hashPassword(data.password);
    const payload = {
      action: 'register',
      username: String(data.username || '').trim().toLowerCase(),
      passwordHash,
      name: String(data.name || '').trim(),
      email: String(data.email || '').trim().toLowerCase(),
      phone: String(data.phone || '').trim(),
      designation: String(data.designation || '').trim(),
      qualification: String(data.qualification || '').trim(),
      experience: String(data.experience || '').trim(),
      specialization: String(data.specialization || '').trim(),
      bio: String(data.bio || '').trim(),
      photo: normalizeImageUrl(data.photo || '')
    };

    if (FACULTY_SCRIPT_URL) {
      return postJson(payload);
    }

    const list = getLocalAccounts();
    if (list.some(a => a.username === payload.username)) {
      return { success: false, message: 'That username is already registered.' };
    }
    if (payload.email && list.some(a => a.email && a.email === payload.email)) {
      return { success: false, message: 'That email address is already registered.' };
    }
    const now = new Date().toISOString();
    const acc = {
      id: 'facacc_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
      ...payload,
      status: 'PENDING',
      createdAt: now,
      updatedAt: now
    };
    delete acc.action;
    list.unshift(acc);
    saveLocalAccounts(list);
    return { success: true, localOnly: true, message: 'Registration submitted! Please wait for Admin approval before signing in.', id: acc.id };
  }

  async function loginFaculty(identifier, password) {
    const passwordHash = await hashPassword(password);
    const cleanId = String(identifier || '').trim().toLowerCase();

    if (FACULTY_SCRIPT_URL) {
      const out = await postJson({ action: 'login', identifier: cleanId, passwordHash });
      if (out && out.success && out.account) {
        sessionStorage.setItem(SESSION_KEY, JSON.stringify(out.account));
      }
      return out;
    }

    const list = getLocalAccounts();
    const found = list.find(a => a.username === cleanId || (a.email && a.email === cleanId));
    if (!found) return { success: false, message: 'Faculty account not found. Please register first.' };
    if (found.passwordHash !== passwordHash) return { success: false, message: 'Incorrect password.' };
    if (found.status === 'PENDING') return { success: false, status: 'PENDING', message: 'Your account is awaiting Admin approval.' };
    if (found.status === 'REJECTED') return { success: false, status: 'REJECTED', message: 'Your registration was declined by the Admin.' };
    const safe = stripHash(found);
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(safe));
    return { success: true, localOnly: true, account: safe };
  }

  async function listAllAccounts() {
    if (FACULTY_SCRIPT_URL) {
      const res = await fetch(`${FACULTY_SCRIPT_URL}?action=listAll&t=${Date.now()}`, { cache: 'no-store' });
      if (!res.ok) throw new Error('Unable to load Faculty Accounts sheet.');
      const data = await res.json();
      return data && data.success ? (data.accounts || []) : [];
    }
    return getLocalAccounts().map(stripHash);
  }

  async function setAccountStatus(id, status) {
    if (FACULTY_SCRIPT_URL) {
      return postJson({ action: 'setStatus', id, status });
    }
    const list = getLocalAccounts();
    const idx = list.findIndex(a => a.id === id);
    if (idx < 0) return { success: false, message: 'Account not found.' };
    list[idx].status = String(status).toUpperCase();
    list[idx].updatedAt = new Date().toISOString();
    saveLocalAccounts(list);
    return { success: true, localOnly: true, status: list[idx].status };
  }

  async function deleteAccount(id) {
    if (FACULTY_SCRIPT_URL) {
      return postJson({ action: 'delete', id });
    }
    saveLocalAccounts(getLocalAccounts().filter(a => a.id !== id));
    return { success: true, localOnly: true };
  }

  async function updateProfile(id, fields) {
    const clean = { ...fields, photo: normalizeImageUrl(fields.photo || '') };
    if (FACULTY_SCRIPT_URL) {
      const out = await postJson({ action: 'updateProfile', id, ...clean });
      if (out && out.success && out.account) sessionStorage.setItem(SESSION_KEY, JSON.stringify(out.account));
      return out;
    }
    const list = getLocalAccounts();
    const idx = list.findIndex(a => a.id === id);
    if (idx < 0) return { success: false, message: 'Account not found.' };
    list[idx] = { ...list[idx], ...clean, updatedAt: new Date().toISOString() };
    saveLocalAccounts(list);
    const safe = stripHash(list[idx]);
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(safe));
    return { success: true, localOnly: true, account: safe };
  }

  async function changePassword(id, oldPass, newPass) {
    const oldHash = await hashPassword(oldPass);
    const newHash = await hashPassword(newPass);
    if (FACULTY_SCRIPT_URL) {
      return postJson({ action: 'changePassword', id, oldHash, newHash });
    }
    const list = getLocalAccounts();
    const idx = list.findIndex(a => a.id === id);
    if (idx < 0) return { success: false, message: 'Account not found.' };
    if (list[idx].passwordHash !== oldHash) return { success: false, message: 'Current password is incorrect.' };
    list[idx].passwordHash = newHash;
    list[idx].updatedAt = new Date().toISOString();
    saveLocalAccounts(list);
    return { success: true, localOnly: true };
  }

  async function loadFacultyBucket(kind, facultyId) {
    const prefix = kind === 'mentorship' ? LOCAL_MENTOR_PREFIX : kind === 'attendance' ? LOCAL_ATT_PREFIX : LOCAL_NOTES_PREFIX;
    const action = kind === 'mentorship' ? 'getMentorship' : kind === 'attendance' ? 'getAttendance' : 'getNotes';
    if (FACULTY_SCRIPT_URL) {
      try {
        const res = await fetch(`${FACULTY_SCRIPT_URL}?action=${action}&facultyId=${encodeURIComponent(facultyId)}&t=${Date.now()}`, { cache: 'no-store' });
        const json = await res.json();
        if (json && json.success && Array.isArray(json.data)) {
          localStorage.setItem(prefix + facultyId, JSON.stringify(json.data));
          return json.data;
        }
      } catch (e) { }
    }
    try {
      const arr = JSON.parse(localStorage.getItem(prefix + facultyId) || '[]');
      return Array.isArray(arr) ? arr : [];
    } catch (e) { return []; }
  }

  async function saveFacultyBucket(kind, facultyId, data) {
    const prefix = kind === 'mentorship' ? LOCAL_MENTOR_PREFIX : kind === 'attendance' ? LOCAL_ATT_PREFIX : LOCAL_NOTES_PREFIX;
    const action = kind === 'mentorship' ? 'saveMentorship' : kind === 'attendance' ? 'saveAttendance' : 'saveNotes';
    localStorage.setItem(prefix + facultyId, JSON.stringify(data || []));
    if (FACULTY_SCRIPT_URL) {
      return postJson({ action, facultyId, data: data || [] });
    }
    return { success: true, localOnly: true };
  }

  function getSession() {
    try {
      return JSON.parse(sessionStorage.getItem(SESSION_KEY) || 'null');
    } catch (e) { return null; }
  }
  function clearSession() {
    sessionStorage.removeItem(SESSION_KEY);
  }

  window.ITMECFacultyPortal = {
    scriptUrl: FACULTY_SCRIPT_URL,
    isCloudConnected: () => Boolean(FACULTY_SCRIPT_URL),
    escapeHtml,
    normalizeImageUrl,
    registerFaculty,
    loginFaculty,
    listAllAccounts,
    setAccountStatus,
    deleteAccount,
    updateProfile,
    changePassword,
    loadFacultyBucket,
    saveFacultyBucket,
    getSession,
    clearSession
  };
})();

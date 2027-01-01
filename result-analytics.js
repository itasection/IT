(function () {
  const API = window.ITMECResultAPI;
  const GRADE_ORDER = ['O', 'A+', 'A', 'B+', 'B', 'C', 'D', 'F', 'U', 'UA'];
  const GRADE_SCORE = { 'O': 10, 'A+': 9, 'A': 8, 'B+': 7, 'B': 6, 'C': 5, 'D': 4, 'F': 0, 'U': 0, 'UA': 0 };
  const FAIL_SET = new Set(['F', 'U', 'UA', 'RA', 'AB', 'WH', 'SA', 'W', 'I', 'NE', 'INCOMPLETE', 'WITHHELD', 'ABSENT']);

  const state = {
    regulation: '',
    semester: '',
    sheetTab: '',
    rawRecords: [],
    filteredRecords: [],
    subjects: [],
    batches: [],
    departments: [],
    resultStatuses: [],
    grades: [],
    multiConditions: [],
    page: 1,
    pageSize: 50,
    clickedGrade: null,
    sortMode: 'subject',
    subDir: 'desc',
    overallDir: 'desc',
    gpaDir: 'desc',
    cgpaDir: 'desc'
  };

  const $ = (id) => document.getElementById(id);
  const esc = (v) => String(v == null ? '' : v).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
  const normGrade = (g) => {
    const s = String(g == null ? '' : g).trim().toUpperCase().replace(/\s+/g, '');
    if (s === 'ABSENT') return 'AB';
    if (s === 'WITHHELD') return 'WH';
    return s;
  };
  const gradeVal = (g) => Object.prototype.hasOwnProperty.call(GRADE_SCORE, normGrade(g)) ? GRADE_SCORE[normGrade(g)] : -1;

  function showMsg(text, isError) {
    const el = $('raMsg');
    if (!el) return;
    el.textContent = text || '';
    el.className = 'ra-msg' + (text ? ' show' : '') + (isError ? ' error' : '');
  }

  function safeSlug(s) {
    return String(s || 'export').replace(/[^a-z0-9]+/gi, '_').replace(/^_|_$/g, '');
  }

  function parseScoreClient(raw) {
    if (typeof raw === 'number' && !isNaN(raw) && raw >= 0 && raw <= 10) return Math.round(raw * 100) / 100;
    const s = String(raw == null ? '' : raw).replace(/[^0-9.\-]/g, '').trim();
    if (!s || s === '-' || isNaN(Number(s))) return null;
    const n = Number(s);
    return (n >= 0 && n <= 10) ? Math.round(n * 100) / 100 : null;
  }

  function isCgpaHeader(name) {
    const n = String(name || '').trim().toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
    return /\bcgpa\b|\bcumulative gpa\b/.test(n);
  }

  function isGpaHeader(name) {
    const n = String(name || '').trim().toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
    if (!n || isCgpaHeader(n)) return false;
    return /\bgpa\b|\bsgpa\b/.test(n);
  }

  // Extract 4-year batch from Register Number: 4216 + YY -> (2000+YY)-(2000+YY+4)
  // Example: 421623205001 -> "2023-2027", 421624205001 -> "2024-2028"
  function extractBatchFromRegNo(regNo) {
    const clean = String(regNo == null ? '' : regNo).replace(/\s+/g, '');
    const m = clean.match(/4216(\d{2})/);
    if (!m) return '';
    const startYear = 2000 + Number(m[1]);
    return `${startYear}-${startYear + 4}`;
  }

  function updateSourceBanner() {
    const el = $('raSourceBanner');
    if (!el || !state.regulation || !state.semester) return;
    const batch = $('raBatch')?.value || 'all';
    const batchPart = batch !== 'all' ? ` · Batch ${batch}` : '';
    el.textContent = `Selected: ${state.regulation}${batchPart} → ${state.semester} (${state.sheetTab || state.semester} · ${state.filteredRecords.length}/${state.rawRecords.length} Records)`;
    el.classList.remove('warn');
  }

  function gradeMatches(actual, op, target, rangeMax) {
    const g = normGrade(actual);
    const rawTarget = String(target == null ? '' : target).trim();
    if (!rawTarget) return true;
    if (!g) return false;
    if (op === 'exact') {
      const targets = rawTarget.split(/[\s,;/]+/).map(normGrade).filter(Boolean);
      return targets.length ? targets.includes(g) : true;
    }
    const t = normGrade(rawTarget);
    const av = gradeVal(g), tv = gradeVal(t);
    if (av < 0 || tv < 0) return g === t;
    if (op === 'gte') return av >= tv;
    if (op === 'lte') return av <= tv;
    if (op === 'range') {
      const mv = gradeVal(rangeMax || t);
      const lo = Math.min(tv, mv < 0 ? tv : mv);
      const hi = Math.max(tv, mv < 0 ? tv : mv);
      return av >= lo && av <= hi;
    }
    return g === t;
  }

  function gradePillHtml(g) {
    const ng = normGrade(g);
    if (!ng) return '<span style="color:#64748b;">—</span>';
    const cls = ng === 'O' ? 'top' : (FAIL_SET.has(ng) ? 'fail' : '');
    return `<span class="ra-grade-pill ${cls}">${esc(ng)}</span>`;
  }

  function resultCellHtml(status, arrearCount) {
    const text = String(status == null ? '' : status).trim();
    if (!text) {
      const fallback = arrearCount === 0 ? 'PASS' : 'ARREAR';
      return `<span class="ra-grade-pill ${arrearCount > 0 ? 'fail' : ''}">${esc(fallback)}</span>`;
    }
    // Short status label -> crisp pill; longer result text -> show the full result text cleanly!
    if (text.length <= 18 && !/[\r\n,;:]/.test(text)) {
      const isFail = arrearCount > 0 || /fail|ra|arrear|absent|wh|withheld|\bu\b|\bua\b/i.test(text);
      return `<span class="ra-grade-pill ${isFail ? 'fail' : ''}">${esc(text)}</span>`;
    }
    return `<div style="max-width:340px; white-space:pre-wrap; word-break:break-word; font-size:0.82rem; line-height:1.45; color:#e0f2fe;">${esc(text)}</div>`;
  }

  function initApiBar() {
    $('raApiKey').value = API.getApiKey();
    const connectWithKey = async () => {
      API.setApiKey($('raApiKey').value);
      showMsg('Connecting to Regulation 2021...', false);
      await loadRegulations();
    };
    $('raSaveApiBtn').addEventListener('click', connectWithKey);
    $('raApiKey').addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        connectWithKey();
      }
    });
  }

  async function loadRegulations() {
    const regSel = $('raReg');
    regSel.innerHTML = '<option value="">Select Regulation</option>';
    $('raSem').innerHTML = '<option value="">Select Semester</option>';
    if (!API.getApiUrl()) {
      $('raSourceBanner').textContent = 'API URL Not Configured — Paste deployed Code.gs /exec URL above';
      $('raSourceBanner').classList.add('warn');
      return;
    }
    try {
      const out = await API.getRegulations();
      const regs = out.regulations || [];
      regs.forEach(r => {
        const opt = document.createElement('option');
        opt.value = r; opt.textContent = r;
        regSel.appendChild(opt);
      });
      if (regs.length === 1) {
        regSel.value = regs[0];
        await onRegulationChange();
      } else {
        $('raSourceBanner').textContent = 'API Connected — Choose Regulation & Semester';
      }
      $('raSourceBanner').classList.remove('warn');
      showMsg('', false);
    } catch (err) {
      $('raSourceBanner').textContent = 'Connection Error';
      $('raSourceBanner').classList.add('warn');
      showMsg(err.message, true);
    }
  }

  async function onRegulationChange() {
    const reg = $('raReg').value;
    state.regulation = reg;
    state.semester = '';
    resetDependentFilters();
    const semSel = $('raSem');
    semSel.innerHTML = '<option value="">Select Semester</option>';
    if (!reg) return;
    try {
      const out = await API.getSemesters(reg);
      (out.semesters || []).forEach(s => {
        const name = typeof s === 'string' ? s : s.name;
        const ok = typeof s === 'string' ? true : s.configured;
        const opt = document.createElement('option');
        opt.value = name;
        opt.textContent = ok ? name : `${name} (ID not set)`;
        semSel.appendChild(opt);
      });
      $('raSourceBanner').textContent = `Selected: ${reg} → Choose Semester`;
    } catch (err) {
      showMsg(err.message, true);
    }
  }

  function resetDependentFilters() {
    state.rawRecords = [];
    state.filteredRecords = [];
    state.subjects = [];
    state.multiConditions = [];
    state.clickedGrade = null;
    state.page = 1;
    $('raSearch').value = '';
    $('raDept').innerHTML = '<option value="all">All Departments</option>';
    $('raResultStatus').innerHTML = '<option value="all">All Results</option><option value="clear">All Clear (0 Arrears)</option><option value="arrear">With Arrears (1+)</option>';
    $('raArrearOp').value = 'all';
    $('raArrearVal').value = '';
    $('raArrearVal').disabled = true;
    $('raSubject').innerHTML = '<option value="">All Subjects</option>';
    const chipBox = $('raSubjectChips');
    if (chipBox) chipBox.innerHTML = '<span style="font-size:0.82rem; color:var(--text-muted);">Loading subject names...</span>';
    $('raGrade').value = '';
    $('raGradeMax').value = '';
    $('raGradeMax').disabled = true;
    $('raGradeOp').value = 'exact';
    if ($('raOverallGrade')) $('raOverallGrade').value = '';
    if ($('raOverallMatch')) $('raOverallMatch').value = 'any';
    if ($('raGpaMin')) $('raGpaMin').value = '';
    if ($('raGpaMax')) $('raGpaMax').value = '';
    if ($('raCgpaMin')) $('raCgpaMin').value = '';
    if ($('raCgpaMax')) $('raCgpaMax').value = '';
    renderMultiConditions();
  }

  async function loadSemesterData(forceRefresh) {
    const reg = $('raReg').value;
    const sem = $('raSem').value;
    if (!reg || !sem) { showMsg('Select both Regulation and Semester first.', true); return; }
    state.regulation = reg;
    state.semester = sem;
    resetDependentFilters();
    $('raLoadBtn').disabled = true;
    showMsg(`Loading ${reg} → ${sem} from Google Sheets...`, false);

    try {
      const out = await API.getResults(reg, sem, {}, forceRefresh);
      state.sheetTab = out.sheetTab || sem;
      const rawSubs = Array.isArray(out.subjectNames) ? out.subjectNames : [];
      // Rescue GPA / CGPA columns misclassified as subjects (e.g. "1st SEM GPA", "2nd SEM GPA", "SEM 3 GPA")
      const gpaCols = rawSubs.filter(isGpaHeader);
      const cgpaCols = rawSubs.filter(isCgpaHeader);
      const realSubs = rawSubs.filter(s => !isGpaHeader(s) && !isCgpaHeader(s));

      const batchSet = new Set();
      state.rawRecords = (Array.isArray(out.data) ? out.data : []).map(r => {
        const batch = r.batch || extractBatchFromRegNo(r.registerNumber);
        if (batch) batchSet.add(batch);
        let gpa = parseScoreClient(r.gpa);
        let cgpa = parseScoreClient(r.cgpa);
        const subjects = Object.assign({}, r.subjects || {});
        if (gpa === null && gpaCols.length) {
          for (const col of gpaCols) {
            const v = parseScoreClient(subjects[col]);
            if (v !== null) { gpa = v; break; }
          }
        }
        if (cgpa === null && cgpaCols.length) {
          for (const col of cgpaCols) {
            const v = parseScoreClient(subjects[col]);
            if (v !== null) { cgpa = v; break; }
          }
        }
        gpaCols.forEach(c => delete subjects[c]);
        cgpaCols.forEach(c => delete subjects[c]);
        return Object.assign({}, r, { batch, gpa, cgpa, subjects });
      });
      state.batches = Array.from(batchSet).sort();
      state.subjects = realSubs;
      state.departments = Array.isArray(out.departments) ? out.departments : [];
      state.resultStatuses = Array.isArray(out.resultStatuses) ? out.resultStatuses : [];
      state.grades = Array.isArray(out.grades) && out.grades.length ? out.grades : GRADE_ORDER;

      populateDynamicDropdowns();
      const rescuedMsg = (gpaCols.length || cgpaCols.length)
        ? ` Auto-mapped ${[...gpaCols, ...cgpaCols].join(', ')}.`
        : '';
      showMsg(`Loaded ${state.rawRecords.length} records, ${state.batches.length || 0} batch(es), and ${state.subjects.length} subjects dynamically.${rescuedMsg}`, false);
      applyAllFilters();
    } catch (err) {
      $('raSourceBanner').textContent = `Failed: ${reg} → ${sem}`;
      $('raSourceBanner').classList.add('warn');
      showMsg(err.message, true);
      renderEmptyStates();
    } finally {
      $('raLoadBtn').disabled = false;
    }
  }

  function populateDynamicDropdowns() {
    const batchSel = $('raBatch');
    if (batchSel) {
      const prevBatch = batchSel.value || 'all';
      batchSel.innerHTML = '<option value="all">All Batches</option>' +
        state.batches.map(b => `<option value="${esc(b)}">${esc(b)}</option>`).join('');
      batchSel.value = state.batches.includes(prevBatch) ? prevBatch : 'all';
    }

    $('raDept').innerHTML = '<option value="all">All Departments</option>' +
      state.departments.map(d => `<option value="${esc(d)}">${esc(d)}</option>`).join('');

    $('raResultStatus').innerHTML =
      '<option value="all">All Results</option><option value="clear">All Clear (0 Arrears)</option><option value="arrear">With Arrears (1+)</option>' +
      state.resultStatuses
        .filter(s => String(s).length <= 24 && !/[\r\n]/.test(String(s)))
        .map(s => `<option value="${esc(s)}">Result: ${esc(s)}</option>`).join('');

    const allGrades = Array.from(new Set([...GRADE_ORDER, 'RA', 'AB', 'WH', ...state.grades]));
    const gradeListEl = $('raGradeList');
    if (gradeListEl) {
      gradeListEl.innerHTML = allGrades.map(g => `<option value="${esc(g)}"></option>`).join('');
    }
    const subOpts = state.subjects.map(s => `<option value="${esc(s)}">${esc(s)}</option>`).join('');
    $('raSubject').innerHTML = '<option value="">All Subjects</option>' + subOpts;
    $('raAnalysisSubject').innerHTML = '<option value="">Select Subject to Analyse</option>' + subOpts;
    renderSubjectChips();
  }

  function renderSubjectChips() {
    const box = $('raSubjectChips');
    if (!box) return;
    if (!state.subjects.length) {
      box.innerHTML = '<span style="font-size:0.82rem; color:var(--text-muted);">No subject columns found in this semester sheet.</span>';
      return;
    }
    const activeSub = $('raSubject').value || '';
    box.innerHTML = `<button type="button" class="ra-chip ${activeSub === '' ? 'active' : ''}" data-pick-sub="">All Subjects</button>` +
      state.subjects.map(s => `<button type="button" class="ra-chip ${activeSub === s ? 'active' : ''}" data-pick-sub="${esc(s)}">${esc(s)}</button>`).join('');
    box.querySelectorAll('[data-pick-sub]').forEach(btn => {
      btn.addEventListener('click', () => {
        const picked = btn.dataset.pickSub || '';
        $('raSubject').value = picked;
        if (picked) $('raAnalysisSubject').value = picked;
        state.clickedGrade = null;
        renderSubjectChips();
        applyAllFilters();
      });
    });
  }

  function setActiveSortMode(mode) {
    state.sortMode = mode;
    document.querySelectorAll('.ra-mode-btn').forEach(b => b.classList.toggle('active', b.dataset.sortMode === mode));
    document.querySelectorAll('.ra-sort-pane').forEach(p => p.classList.toggle('active', p.id === 'sortPane_' + mode));
    applyAllFilters();
  }

  function syncDirButtons() {
    document.querySelectorAll('[data-sub-dir]').forEach(b => b.classList.toggle('active', b.dataset.subDir === state.subDir));
    document.querySelectorAll('[data-overall-dir]').forEach(b => b.classList.toggle('active', b.dataset.overallDir === state.overallDir));
    document.querySelectorAll('[data-gpa-dir]').forEach(b => b.classList.toggle('active', b.dataset.gpaDir === state.gpaDir));
    document.querySelectorAll('[data-cgpa-dir]').forEach(b => b.classList.toggle('active', b.dataset.cgpaDir === state.cgpaDir));
  }

  function addMultiCondition() {
    if (!state.subjects.length) { showMsg('Load a semester first to add subject conditions.', true); return; }
    state.multiConditions.push({ subject: state.subjects[0], operator: 'gte', grade: 'A', gradeMax: 'O' });
    renderMultiConditions();
  }

  function renderMultiConditions() {
    const box = $('raMultiConds');
    if (!state.multiConditions.length) {
      box.innerHTML = '<div style="font-size:0.82rem; color:#9ab6d8;">No extra multi-subject conditions added. Click "+ Add Subject Condition" to combine multiple subjects with AND logic.</div>';
      return;
    }
    const allGrades = Array.from(new Set([...GRADE_ORDER, ...state.grades]));
    box.innerHTML = state.multiConditions.map((c, idx) => `
      <div class="ra-cond-row">
        <div class="ra-field"><label>Subject ${idx + 1}</label>
          <select data-mc-idx="${idx}" data-mc-field="subject">${state.subjects.map(s => `<option value="${esc(s)}" ${s === c.subject ? 'selected' : ''}>${esc(s)}</option>`).join('')}</select>
        </div>
        <div class="ra-field"><label>Condition</label>
          <select data-mc-idx="${idx}" data-mc-field="operator">
            <option value="exact" ${c.operator === 'exact' ? 'selected' : ''}>Exact Grade</option>
            <option value="gte" ${c.operator === 'gte' ? 'selected' : ''}>&gt;= Grade</option>
            <option value="lte" ${c.operator === 'lte' ? 'selected' : ''}>&lt;= Grade</option>
            <option value="range" ${c.operator === 'range' ? 'selected' : ''}>Grade Range</option>
          </select>
        </div>
        <div class="ra-field"><label>Grade (Manual)</label>
          <input type="text" list="raGradeList" data-mc-idx="${idx}" data-mc-field="grade" value="${esc(c.grade)}" placeholder="Enter grade" autocomplete="off" />
        </div>
        <div class="ra-field"><label>To (Range)</label>
          <input type="text" list="raGradeList" data-mc-idx="${idx}" data-mc-field="gradeMax" value="${esc(c.gradeMax)}" placeholder="End grade" autocomplete="off" ${c.operator === 'range' ? '' : 'disabled'} />
        </div>
        <button type="button" class="ra-btn danger" data-mc-del="${idx}">Remove</button>
      </div>
    `).join('');

    box.querySelectorAll('[data-mc-field]').forEach(el => {
      const evt = el.tagName === 'INPUT' ? 'input' : 'change';
      el.addEventListener(evt, () => {
        const i = Number(el.dataset.mcIdx);
        state.multiConditions[i][el.dataset.mcField] = el.value;
        if (el.dataset.mcField === 'operator') renderMultiConditions();
        applyAllFilters();
      });
    });
    box.querySelectorAll('[data-mc-del]').forEach(btn => {
      btn.addEventListener('click', () => {
        state.multiConditions.splice(Number(btn.dataset.mcDel), 1);
        renderMultiConditions();
        applyAllFilters();
      });
    });
  }

  function compareByKey(a, b, key, dir) {
    if (!key) return 0;
    const mult = dir === 'asc' ? 1 : -1;
    if (key === 'cgpa' || key === 'gpa') {
      const va = a[key] === null ? -1 : a[key];
      const vb = b[key] === null ? -1 : b[key];
      return (va - vb) * mult;
    }
    if (key === 'arrearCount') return ((a.arrearCount || 0) - (b.arrearCount || 0)) * mult;
    if (key.startsWith('sub:')) {
      const sub = key.slice(4);
      return (gradeVal(a.subjects[sub]) - gradeVal(b.subjects[sub])) * mult;
    }
    return String(a[key] || '').localeCompare(String(b[key] || '')) * mult;
  }

  function applyAllFilters() {
    const q = ($('raSearch').value || '').trim().toLowerCase();
    const batchFilt = $('raBatch')?.value || 'all';
    const dept = $('raDept').value || 'all';
    const resFilt = $('raResultStatus').value || 'all';
    const arrOp = $('raArrearOp').value || 'all';
    const arrValRaw = $('raArrearVal').value;
    const arrVal = arrValRaw !== '' ? Number(arrValRaw) : null;

    const sub = $('raSubject').value || '';
    const gOp = $('raGradeOp').value || 'exact';
    const gVal = ($('raGrade').value || '').trim();
    const gMax = ($('raGradeMax').value || '').trim();

    const overallGrade = ($('raOverallGrade')?.value || '').trim();
    const overallMatch = $('raOverallMatch')?.value || 'any';

    const gpaMinRaw = $('raGpaMin')?.value || '';
    const gpaMaxRaw = $('raGpaMax')?.value || '';
    const gpaMin = gpaMinRaw !== '' ? Number(gpaMinRaw) : null;
    const gpaMax = gpaMaxRaw !== '' ? Number(gpaMaxRaw) : null;

    const cgpaMinRaw = $('raCgpaMin')?.value || '';
    const cgpaMaxRaw = $('raCgpaMax')?.value || '';
    const cgpaMin = cgpaMinRaw !== '' ? Number(cgpaMinRaw) : null;
    const cgpaMax = cgpaMaxRaw !== '' ? Number(cgpaMaxRaw) : null;

    const mode = state.sortMode || 'subject';

    const rows = [];
    state.rawRecords.forEach(r => {
      if (q) {
        const hay = `${r.registerNumber} ${r.batch || ''} ${r.name} ${r.mobile} ${r.department} ${r.resultStatus}`.toLowerCase();
        if (!hay.includes(q)) return;
      }
      if (batchFilt !== 'all' && String(r.batch || '') !== batchFilt) return;
      if (dept !== 'all' && String(r.department || '').toLowerCase() !== dept.toLowerCase()) return;
      if (resFilt === 'clear' && r.arrearCount !== 0) return;
      if (resFilt === 'arrear' && !(r.arrearCount > 0)) return;
      if (resFilt !== 'all' && resFilt !== 'clear' && resFilt !== 'arrear' && String(r.resultStatus || '').toLowerCase() !== resFilt.toLowerCase()) return;

      if (arrOp === 'zero' && r.arrearCount !== 0) return;
      if (arrOp === 'has' && !(r.arrearCount > 0)) return;
      if (arrOp === 'exact' && arrVal !== null && r.arrearCount !== arrVal) return;
      if (arrOp === 'gte' && arrVal !== null && !(r.arrearCount >= arrVal)) return;
      if (arrOp === 'lte' && arrVal !== null && !(r.arrearCount <= arrVal)) return;

      for (const cond of state.multiConditions) {
        if (cond.subject && cond.grade && !gradeMatches(r.subjects[cond.subject], cond.operator, cond.grade, cond.gradeMax)) return;
      }

      let matchCount = 0;
      let matchedSubs = [];

      if (mode === 'subject') {
        if (sub && gVal && !gradeMatches(r.subjects[sub], gOp, gVal, gMax)) return;
        if (!sub && gVal) {
          // No single subject picked: show students who got the entered grade in any subject
          const anyHit = state.subjects.some(s => gradeMatches(r.subjects[s], gOp, gVal, gMax));
          if (!anyHit) return;
        }
      } else if (mode === 'overall' && overallGrade) {
        const recordedSubs = state.subjects.filter(s => normGrade(r.subjects[s]));
        matchedSubs = recordedSubs.filter(s => gradeMatches(r.subjects[s], 'exact', overallGrade, ''));
        matchCount = matchedSubs.length;
        if (overallMatch === 'any' && matchCount === 0) return;
        if (overallMatch === 'all' && (!recordedSubs.length || matchCount !== recordedSubs.length)) return;
        if (overallMatch === 'none' && matchCount > 0) return;
      } else if (mode === 'gpa') {
        if (gpaMin !== null && (r.gpa === null || r.gpa < gpaMin)) return;
        if (gpaMax !== null && (r.gpa === null || r.gpa > gpaMax)) return;
      } else if (mode === 'cgpa') {
        if (cgpaMin !== null && (r.cgpa === null || r.cgpa < cgpaMin)) return;
        if (cgpaMax !== null && (r.cgpa === null || r.cgpa > cgpaMax)) return;
      }

      rows.push(Object.assign({}, r, { _matchCount: matchCount, _matchedSubs: matchedSubs }));
    });

    rows.sort((a, b) => {
      if (mode === 'subject' && sub) {
        const m = state.subDir === 'asc' ? 1 : -1;
        const diff = (gradeVal(a.subjects[sub]) - gradeVal(b.subjects[sub])) * m;
        return diff || a.registerNumber.localeCompare(b.registerNumber);
      }
      if (mode === 'overall' && overallGrade) {
        const m = state.overallDir === 'asc' ? 1 : -1;
        const diff = (a._matchCount - b._matchCount) * m;
        return diff || ((b.cgpa !== null ? b.cgpa : -1) - (a.cgpa !== null ? a.cgpa : -1)) || a.registerNumber.localeCompare(b.registerNumber);
      }
      if (mode === 'gpa') {
        const va = a.gpa === null ? (state.gpaDir === 'asc' ? 999 : -1) : a.gpa;
        const vb = b.gpa === null ? (state.gpaDir === 'asc' ? 999 : -1) : b.gpa;
        const m = state.gpaDir === 'asc' ? 1 : -1;
        return ((va - vb) * m) || a.registerNumber.localeCompare(b.registerNumber);
      }
      if (mode === 'cgpa') {
        const va = a.cgpa === null ? (state.cgpaDir === 'asc' ? 999 : -1) : a.cgpa;
        const vb = b.cgpa === null ? (state.cgpaDir === 'asc' ? 999 : -1) : b.cgpa;
        const m = state.cgpaDir === 'asc' ? 1 : -1;
        return ((va - vb) * m) || a.registerNumber.localeCompare(b.registerNumber);
      }
      return ((b.cgpa !== null ? b.cgpa : -1) - (a.cgpa !== null ? a.cgpa : -1)) || a.registerNumber.localeCompare(b.registerNumber);
    });

    state.filteredRecords = rows;
    state.page = 1;
    updateSourceBanner();
    renderKPIs();
    renderResultsTable();
    renderRankingTable();
    renderSubjectAnalysis();
    renderResultAndArrearStats();
    renderSubjectComparison();
  }

  function renderEmptyStates() {
    $('raTableWrap').innerHTML = '<div class="ra-empty">Select a Semester and click <strong>Load Results</strong>.</div>';
    $('raRankingWrap').innerHTML = '<div class="ra-empty">Load results to generate rankings.</div>';
    $('raSubjectAnalysisOut').innerHTML = '<div class="ra-empty">Load results and pick a subject to view grade counts and toppers.</div>';
    $('raStatsOut').innerHTML = '<div class="ra-empty">Load results to view result, arrear, GPA, and CGPA statistics.</div>';
    $('raCompareOut').innerHTML = '<div class="ra-empty">Load results to compare grade distributions across subjects.</div>';
  }

  function renderKPIs() {
    const rows = state.filteredRecords;
    const clearCnt = rows.filter(r => r.arrearCount === 0).length;
    const arrearCnt = rows.filter(r => r.arrearCount > 0).length;
    const cgpas = rows.map(r => r.cgpa).filter(v => v !== null);
    const gpas = rows.map(r => r.gpa).filter(v => v !== null);
    $('kpiTotal').textContent = String(rows.length);
    $('kpiClear').textContent = `${clearCnt} (${rows.length ? ((clearCnt / rows.length) * 100).toFixed(1) : 0}%)`;
    $('kpiArrears').textContent = String(arrearCnt);
    $('kpiHighCgpa').textContent = cgpas.length ? Math.max(...cgpas).toFixed(2) : '—';
    $('kpiAvgCgpa').textContent = cgpas.length ? (cgpas.reduce((a, b) => a + b, 0) / cgpas.length).toFixed(2) : '—';
    $('kpiAvgGpa').textContent = gpas.length ? (gpas.reduce((a, b) => a + b, 0) / gpas.length).toFixed(2) : '—';
  }

  function renderResultsTable() {
    const wrap = $('raTableWrap');
    const rows = state.filteredRecords;
    if (!rows.length) {
      wrap.innerHTML = '<div class="ra-empty">No student records match the selected filters.</div>';
      $('raPagination').innerHTML = '';
      return;
    }
    const pageSize = state.pageSize === 0 ? rows.length : state.pageSize;
    const totalPages = Math.max(1, Math.ceil(rows.length / pageSize));
    if (state.page > totalPages) state.page = totalPages;
    const start = (state.page - 1) * pageSize;
    const slice = rows.slice(start, start + pageSize);

    const showMatches = state.sortMode === 'overall' && ($('raOverallGrade')?.value || '').trim() !== '';
    const matchHead = showMatches ? '<th>Grade Matches</th>' : '';
    const headCols = state.subjects.map(s => `<th>${esc(s)}</th>`).join('');
    wrap.innerHTML = `
      <table class="ra-table">
        <thead><tr><th>Register No</th><th>Batch</th><th>Name</th><th>Mobile</th><th>Dept</th>${matchHead}${headCols}<th>Result</th><th>GPA</th><th>CGPA</th><th>Arrears</th></tr></thead>
        <tbody>
          ${slice.map(r => `
            <tr>
              <td style="font-family:var(--font-mono); white-space:nowrap;">${esc(r.registerNumber)}${r.duplicate ? ' <span class="ra-grade-pill fail" title="Duplicate register number">DUP</span>' : ''}</td>
              <td style="font-family:var(--font-mono); white-space:nowrap; color:var(--gold-300);">${esc(r.batch || '—')}</td>
              <td><strong>${esc(r.name)}</strong></td>
              <td style="font-family:var(--font-mono); white-space:nowrap;">${esc(r.mobile || '—')}</td>
              <td>${esc(r.department || '—')}</td>
              ${showMatches ? `<td><span class="ra-grade-pill top">${r._matchCount}</span>${r._matchedSubs && r._matchedSubs.length ? `<div style="font-size:0.7rem; color:#9ab6d8; max-width:190px; margin-top:2px;">${esc(r._matchedSubs.join(', '))}</div>` : ''}</td>` : ''}
              ${state.subjects.map(s => `<td>${gradePillHtml(r.subjects[s])}</td>`).join('')}
              <td>${resultCellHtml(r.resultStatus, r.arrearCount)}</td>
              <td>${r.gpa !== null ? r.gpa.toFixed(2) : '—'}</td>
              <td><strong>${r.cgpa !== null ? r.cgpa.toFixed(2) : '—'}</strong></td>
              <td><span class="ra-grade-pill ${r.arrearCount > 0 ? 'fail' : ''}">${r.arrearCount}</span></td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    `;
    $('raPagination').innerHTML = `
      <span>Showing ${start + 1}–${Math.min(start + pageSize, rows.length)} of ${rows.length} students</span>
      <div style="display:flex; gap:8px; align-items:center;">
        <button type="button" class="ra-btn" ${state.page <= 1 ? 'disabled' : ''} id="raPrevPg">← Prev</button>
        <span>Page ${state.page} / ${totalPages}</span>
        <button type="button" class="ra-btn" ${state.page >= totalPages ? 'disabled' : ''} id="raNextPg">Next →</button>
      </div>
    `;
    $('raPrevPg')?.addEventListener('click', () => { state.page--; renderResultsTable(); });
    $('raNextPg')?.addEventListener('click', () => { state.page++; renderResultsTable(); });
  }

  function computeRankedList(records, metric) {
    const key = metric === 'gpa' ? 'gpa' : 'cgpa';
    const scored = records.filter(r => r[key] !== null)
      .slice()
      .sort((a, b) => b[key] - a[key] || a.arrearCount - b.arrearCount || a.registerNumber.localeCompare(b.registerNumber));
    let last = null, rank = 0;
    return scored.map((r, i) => {
      if (last === null || r[key] !== last) { rank = i + 1; last = r[key]; }
      return { rank, ...r };
    });
  }

  function renderRankingTable() {
    const wrap = $('raRankingWrap');
    const metric = $('raRankMetric')?.value || 'cgpa';
    const ranked = computeRankedList(state.filteredRecords, metric);
    if (!ranked.length) {
      wrap.innerHTML = `<div class="ra-empty">No valid ${metric.toUpperCase()} scores found in the current selection.</div>`;
      return;
    }
    wrap.innerHTML = `
      <table class="ra-table">
        <thead><tr><th>Rank</th><th>Register No</th><th>Batch</th><th>Name</th><th>Mobile</th><th>Dept</th><th>Result</th><th>GPA</th><th>CGPA</th><th>Arrears</th></tr></thead>
        <tbody>
          ${ranked.map(r => `
            <tr>
              <td><span class="ra-grade-pill ${r.rank <= 3 ? 'top' : ''}">#${r.rank}</span></td>
              <td style="font-family:var(--font-mono);">${esc(r.registerNumber)}</td>
              <td style="font-family:var(--font-mono); white-space:nowrap; color:var(--gold-300);">${esc(r.batch || '—')}</td>
              <td><strong>${esc(r.name)}</strong></td>
              <td style="font-family:var(--font-mono);">${esc(r.mobile || '—')}</td>
              <td>${esc(r.department || '—')}</td>
              <td>${resultCellHtml(r.resultStatus, r.arrearCount)}</td>
              <td>${r.gpa !== null ? r.gpa.toFixed(2) : '—'}</td>
              <td><strong>${r.cgpa !== null ? r.cgpa.toFixed(2) : '—'}</strong></td>
              <td>${r.arrearCount}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    `;
  }

  function renderSubjectAnalysis() {
    const box = $('raSubjectAnalysisOut');
    const sub = $('raAnalysisSubject').value || state.subjects[0] || '';
    if (sub && !$('raAnalysisSubject').value) $('raAnalysisSubject').value = sub;
    if (!sub || !state.filteredRecords.length) {
      box.innerHTML = '<div class="ra-empty">Load results and select a subject to analyse grades and toppers.</div>';
      return;
    }
    const dist = {};
    let recorded = 0, bestVal = -999;
    const toppers = [];
    state.filteredRecords.forEach(r => {
      const g = normGrade(r.subjects[sub]);
      if (!g) return;
      recorded++;
      dist[g] = (dist[g] || 0) + 1;
      const v = gradeVal(g);
      if (v > 0 && !FAIL_SET.has(g)) {
        if (v > bestVal) { bestVal = v; toppers.length = 0; toppers.push({ ...r, grade: g }); }
        else if (v === bestVal) toppers.push({ ...r, grade: g });
      }
    });
    const keys = Object.keys(dist).sort((a, b) => gradeVal(b) - gradeVal(a) || a.localeCompare(b));
    let modeGrade = '—', modeCount = 0;
    keys.forEach(k => { if (dist[k] > modeCount) { modeCount = dist[k]; modeGrade = k; } });

    const bars = keys.map(k => {
      const pct = recorded ? ((dist[k] / recorded) * 100).toFixed(1) : '0.0';
      return `
        <div class="ra-bar-row" style="cursor:pointer;" data-pick-grade="${esc(k)}" title="Click to list students with grade ${esc(k)}">
          <span>${gradePillHtml(k)}</span>
          <div class="ra-bar-track"><div class="ra-bar-fill" style="width:${pct}%;"></div></div>
          <span style="text-align:right; color:#f5df9c;">${dist[k]} (${pct}%)</span>
        </div>
      `;
    }).join('');

    const matchingHtml = state.clickedGrade
      ? (() => {
          const matches = state.filteredRecords.filter(r => normGrade(r.subjects[sub]) === state.clickedGrade);
          return `
            <h3 style="margin-top:16px;">Students with Grade ${gradePillHtml(state.clickedGrade)} in ${esc(sub)} (${matches.length})</h3>
            <div class="ra-table-wrap"><table class="ra-table"><thead><tr><th>Register No</th><th>Name</th><th>Mobile</th><th>Dept</th><th>Grade</th><th>GPA</th><th>CGPA</th><th>Arrears</th></tr></thead><tbody>
              ${matches.map(r => `<tr><td style="font-family:var(--font-mono);">${esc(r.registerNumber)}</td><td><strong>${esc(r.name)}</strong></td><td>${esc(r.mobile || '—')}</td><td>${esc(r.department || '—')}</td><td>${gradePillHtml(r.subjects[sub])}</td><td>${r.gpa !== null ? r.gpa.toFixed(2) : '—'}</td><td>${r.cgpa !== null ? r.cgpa.toFixed(2) : '—'}</td><td>${r.arrearCount}</td></tr>`).join('')}
            </tbody></table></div>
          `;
        })()
      : '<p style="font-size:0.84rem; color:#9ab6d8; margin:10px 0 0;">Click any grade row above to inspect the matching student list.</p>';

    box.innerHTML = `
      <div class="ra-kpis">
        <div class="ra-kpi"><small>Recorded Grades</small><strong>${recorded}</strong></div>
        <div class="ra-kpi"><small>Highest Grade</small><strong class="sky">${keys[0] && gradeVal(keys[0]) >= 0 ? esc(keys[0]) : '—'}</strong></div>
        <div class="ra-kpi"><small>Most Frequent</small><strong>${esc(modeGrade)} (${modeCount})</strong></div>
        <div class="ra-kpi"><small>Toppers (Tied)</small><strong class="sky">${toppers.length}</strong></div>
      </div>
      <div class="ra-two-col">
        <div>
          <h3>Grade Distribution — ${esc(sub)}</h3>
          ${bars || '<div class="ra-empty">No grades recorded for this subject.</div>'}
        </div>
        <div>
          <h3>Subject Toppers (${toppers.length})</h3>
          ${toppers.length
            ? `<div class="ra-table-wrap"><table class="ra-table" style="min-width:340px;"><thead><tr><th>Reg No</th><th>Name</th><th>Grade</th><th>CGPA</th></tr></thead><tbody>${toppers.map(t => `<tr><td style="font-family:var(--font-mono);">${esc(t.registerNumber)}</td><td>${esc(t.name)}</td><td>${gradePillHtml(t.grade)}</td><td>${t.cgpa !== null ? t.cgpa.toFixed(2) : '—'}</td></tr>`).join('')}</tbody></table></div>`
            : '<div class="ra-empty">No letter-grade toppers available.</div>'}
        </div>
      </div>
      ${matchingHtml}
    `;
    box.querySelectorAll('[data-pick-grade]').forEach(row => {
      row.addEventListener('click', () => {
        state.clickedGrade = state.clickedGrade === row.dataset.pickGrade ? null : row.dataset.pickGrade;
        renderSubjectAnalysis();
      });
    });
  }

  function renderResultAndArrearStats() {
    const box = $('raStatsOut');
    const rows = state.filteredRecords;
    if (!rows.length) { box.innerHTML = '<div class="ra-empty">No records to analyse.</div>'; return; }
    const avg = (arr) => arr.length ? (arr.reduce((a, b) => a + b, 0) / arr.length).toFixed(2) : '—';
    const median = (arr) => {
      if (!arr.length) return '—';
      const s = arr.slice().sort((a, b) => a - b);
      const mid = Math.floor(s.length / 2);
      return (s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2).toFixed(2);
    };
    const cgpas = rows.map(r => r.cgpa).filter(v => v !== null);
    const gpas = rows.map(r => r.gpa).filter(v => v !== null);
    const totalArrears = rows.reduce((s, r) => s + (r.arrearCount || 0), 0);

    const arrearBuckets = [
      { label: '0 Arrears', match: r => r.arrearCount === 0 },
      { label: '1 Arrear', match: r => r.arrearCount === 1 },
      { label: '2 Arrears', match: r => r.arrearCount === 2 },
      { label: '3+ Arrears', match: r => r.arrearCount >= 3 }
    ];
    const arrearHtml = arrearBuckets.map(b => {
      const cnt = rows.filter(b.match).length;
      const pct = rows.length ? ((cnt / rows.length) * 100).toFixed(1) : '0.0';
      return `<div class="ra-bar-row"><span>${b.label}</span><div class="ra-bar-track"><div class="ra-bar-fill" style="width:${pct}%;"></div></div><span style="text-align:right; color:#f5df9c;">${cnt} (${pct}%)</span></div>`;
    }).join('');

    const scoreBuckets = [
      { label: '9.0 – 10.0', min: 9, max: 10.01 },
      { label: '8.0 – 8.99', min: 8, max: 9 },
      { label: '7.0 – 7.99', min: 7, max: 8 },
      { label: '6.0 – 6.99', min: 6, max: 7 },
      { label: 'Below 6.0', min: 0, max: 6 }
    ];
    const distHtml = scoreBuckets.map(b => {
      const cnt = cgpas.filter(v => v >= b.min && v < b.max).length;
      const pct = cgpas.length ? ((cnt / cgpas.length) * 100).toFixed(1) : '0.0';
      return `<div class="ra-bar-row"><span>${b.label}</span><div class="ra-bar-track"><div class="ra-bar-fill" style="width:${pct}%;"></div></div><span style="text-align:right; color:#f5df9c;">${cnt} (${pct}%)</span></div>`;
    }).join('');

    box.innerHTML = `
      <div class="ra-two-col">
        <div>
          <h3>Arrear Count Distribution (Total Arrears: ${totalArrears})</h3>
          ${arrearHtml}
          <div class="ra-table-wrap" style="margin-top:14px;"><table class="ra-table" style="min-width:320px;"><thead><tr><th>Metric</th><th>Highest</th><th>Lowest</th><th>Avg</th><th>Median</th></tr></thead><tbody>
            <tr><td><strong>GPA</strong></td><td>${gpas.length ? Math.max(...gpas).toFixed(2) : '—'}</td><td>${gpas.length ? Math.min(...gpas).toFixed(2) : '—'}</td><td>${avg(gpas)}</td><td>${median(gpas)}</td></tr>
            <tr><td><strong>CGPA</strong></td><td>${cgpas.length ? Math.max(...cgpas).toFixed(2) : '—'}</td><td>${cgpas.length ? Math.min(...cgpas).toFixed(2) : '—'}</td><td>${avg(cgpas)}</td><td>${median(cgpas)}</td></tr>
          </tbody></table></div>
        </div>
        <div>
          <h3>CGPA Range Distribution</h3>
          ${distHtml}
        </div>
      </div>
    `;
  }

  function renderSubjectComparison() {
    const box = $('raCompareOut');
    if (!state.subjects.length || !state.filteredRecords.length) {
      box.innerHTML = '<div class="ra-empty">Load results to compare subjects.</div>';
      return;
    }
    box.innerHTML = `
      <div class="ra-table-wrap">
        <table class="ra-table">
          <thead><tr><th>Subject Name</th><th>Recorded</th><th>O</th><th>A+</th><th>A</th><th>B+</th><th>B</th><th>C</th><th>U</th><th>UA</th><th>Other</th><th>Pass %</th></tr></thead>
          <tbody>
            ${state.subjects.map(sub => {
              const d = { O: 0, 'A+': 0, A: 0, 'B+': 0, B: 0, C: 0, U: 0, UA: 0, other: 0 };
              let rec = 0, pass = 0;
              state.filteredRecords.forEach(r => {
                const g = normGrade(r.subjects[sub]);
                if (!g) return;
                rec++;
                if (Object.prototype.hasOwnProperty.call(d, g)) d[g]++;
                else d.other++;
                if (!FAIL_SET.has(g)) pass++;
              });
              const pct = rec ? ((pass / rec) * 100).toFixed(1) + '%' : '—';
              return `<tr><td><strong>${esc(sub)}</strong></td><td>${rec}</td><td>${d.O}</td><td>${d['A+']}</td><td>${d.A}</td><td>${d['B+']}</td><td>${d.B}</td><td>${d.C}</td><td><span class="${d.U ? 'ra-grade-pill fail' : ''}">${d.U}</span></td><td><span class="${d.UA ? 'ra-grade-pill fail' : ''}">${d.UA}</span></td><td>${d.other}</td><td><strong style="color:#7dd3fc;">${pct}</strong></td></tr>`;
            }).join('')}
          </tbody>
        </table>
      </div>
    `;
  }

  function recordsToRows(records) {
    return records.map(r => {
      const obj = {
        'Register Number': r.registerNumber,
        'Batch': r.batch || '',
        'Name': r.name,
        'Mobile': r.mobile,
        'Department': r.department,
        'Regulation': r.regulation,
        'Semester': r.semester
      };
      state.subjects.forEach(s => { obj[s] = r.subjects[s] || ''; });
      obj['Results'] = r.resultStatus;
      obj['GPA'] = r.gpa !== null ? r.gpa : '';
      obj['CGPA'] = r.cgpa !== null ? r.cgpa : '';
      obj['Arrear Count'] = r.arrearCount;
      return obj;
    });
  }

  function downloadXlsx(rows, filename, sheetName) {
    if (typeof XLSX === 'undefined') { showMsg('SheetJS library failed to load. Check internet connection.', true); return; }
    if (!rows || !rows.length) { showMsg('No records available to export for that option.', true); return; }
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.json_to_sheet(rows);
    XLSX.utils.book_append_sheet(wb, ws, String(sheetName || 'Results').slice(0, 31));
    XLSX.writeFile(wb, filename);
    showMsg(`Downloaded ${filename} (${rows.length} rows).`, false);
  }

  function exportByMode(mode) {
    const batchSel = $('raBatch')?.value || 'all';
    const batchSlug = batchSel !== 'all' ? `_Batch_${safeSlug(batchSel)}` : '';
    const semSlug = safeSlug(state.semester || 'Semester');
    const sub = $('raAnalysisSubject').value || $('raSubject').value || state.subjects[0] || '';
    const subSlug = safeSlug(sub);
    const selGrade = $('raGrade').value || state.clickedGrade || '';
    const rankMetric = $('raRankMetric')?.value || 'cgpa';

    if (mode === 'all') return downloadXlsx(recordsToRows(state.rawRecords), `Regulation_2021_${semSlug}_All_Results.xlsx`, 'All Results');
    if (mode === 'filtered') return downloadXlsx(recordsToRows(state.filteredRecords), `Regulation_2021${batchSlug}_${semSlug}_Filtered_Results.xlsx`, 'Filtered');
    if (mode === 'clear') return downloadXlsx(recordsToRows(state.filteredRecords.filter(r => r.arrearCount === 0)), `Regulation_2021${batchSlug}_${semSlug}_All_Clear_Students.xlsx`, 'All Clear');
    if (mode === 'arrear') return downloadXlsx(recordsToRows(state.filteredRecords.filter(r => r.arrearCount > 0)), `Regulation_2021${batchSlug}_${semSlug}_Arrear_Students.xlsx`, 'Arrears');
    if (mode === 'subject') {
      if (!sub) return showMsg('Select a subject first.', true);
      return downloadXlsx(state.filteredRecords.map(r => ({ 'Register Number': r.registerNumber, Name: r.name, Mobile: r.mobile, Department: r.department, [sub]: r.subjects[sub] || '', Results: r.resultStatus, GPA: r.gpa !== null ? r.gpa : '', CGPA: r.cgpa !== null ? r.cgpa : '', 'Arrear Count': r.arrearCount })), `${semSlug}_${subSlug}_Records.xlsx`, 'Subject');
    }
    if (mode === 'grade') {
      if (!sub || !selGrade) return showMsg('Select both a subject and a grade first.', true);
      const list = state.filteredRecords.filter(r => gradeMatches(r.subjects[sub], 'exact', selGrade, ''));
      return downloadXlsx(list.map(r => ({ 'Register Number': r.registerNumber, Name: r.name, Mobile: r.mobile, Department: r.department, [sub]: r.subjects[sub] || '', GPA: r.gpa !== null ? r.gpa : '', CGPA: r.cgpa !== null ? r.cgpa : '', 'Arrear Count': r.arrearCount })), `${semSlug}_${subSlug}_Grade_${safeSlug(selGrade)}.xlsx`, 'Grade Filter');
    }
    if (mode === 'ranking') {
      const ranked = computeRankedList(state.filteredRecords, rankMetric).map(r => ({ Rank: r.rank, 'Register Number': r.registerNumber, Name: r.name, Mobile: r.mobile, Department: r.department, Results: r.resultStatus, GPA: r.gpa !== null ? r.gpa : '', CGPA: r.cgpa !== null ? r.cgpa : '', 'Arrear Count': r.arrearCount }));
      return downloadXlsx(ranked, `${semSlug}_${rankMetric.toUpperCase()}_Ranking.xlsx`, 'Ranking');
    }
    if (mode === 'toppers') {
      if (!sub) return showMsg('Select a subject first.', true);
      let best = -999; const tops = [];
      state.filteredRecords.forEach(r => {
        const g = normGrade(r.subjects[sub]); const v = gradeVal(g);
        if (v <= 0 || FAIL_SET.has(g)) return;
        if (v > best) { best = v; tops.length = 0; tops.push(r); }
        else if (v === best) tops.push(r);
      });
      return downloadXlsx(tops.map(r => ({ 'Register Number': r.registerNumber, Name: r.name, Mobile: r.mobile, Department: r.department, [sub]: r.subjects[sub], GPA: r.gpa !== null ? r.gpa : '', CGPA: r.cgpa !== null ? r.cgpa : '' })), `${semSlug}_${subSlug}_Toppers.xlsx`, 'Toppers');
    }
    if (mode === 'distribution') {
      if (!sub) return showMsg('Select a subject first.', true);
      const dist = {}; let rec = 0;
      state.filteredRecords.forEach(r => { const g = normGrade(r.subjects[sub]); if (!g) return; rec++; dist[g] = (dist[g] || 0) + 1; });
      const rows = Object.keys(dist).sort((a, b) => gradeVal(b) - gradeVal(a)).map(k => ({ Subject: sub, Grade: k, 'Student Count': dist[k], Percentage: rec ? ((dist[k] / rec) * 100).toFixed(1) + '%' : '0%' }));
      return downloadXlsx(rows, `${semSlug}_Subject_Grade_Distribution.xlsx`, 'Distribution');
    }
    if (mode === 'multi') return downloadXlsx(recordsToRows(state.filteredRecords), `Regulation_2021_${semSlug}_Multi_Subject_Filter.xlsx`, 'Multi Filter');
  }

  document.addEventListener('DOMContentLoaded', () => {
    initApiBar();
    loadRegulations();
    renderMultiConditions();

    $('raReg').addEventListener('change', onRegulationChange);
    $('raSem').addEventListener('change', () => { if ($('raSem').value) loadSemesterData(false); });
    $('raLoadBtn').addEventListener('click', () => loadSemesterData(false));
    $('raRefreshBtn').addEventListener('click', () => loadSemesterData(true));
    $('raAddCondBtn').addEventListener('click', addMultiCondition);
    $('raResetFiltersBtn').addEventListener('click', () => {
      $('raSearch').value = ''; if ($('raBatch')) $('raBatch').value = 'all'; $('raDept').value = 'all'; $('raResultStatus').value = 'all';
      $('raArrearOp').value = 'all'; $('raArrearVal').value = ''; $('raArrearVal').disabled = true;
      $('raSubject').value = ''; $('raGrade').value = ''; $('raGradeMax').value = ''; $('raGradeMax').disabled = true; $('raGradeOp').value = 'exact';
      $('raOverallGrade').value = ''; $('raOverallMatch').value = 'any';
      $('raGpaMin').value = ''; $('raGpaMax').value = '';
      $('raCgpaMin').value = ''; $('raCgpaMax').value = '';
      state.subDir = 'desc'; state.overallDir = 'desc'; state.gpaDir = 'desc'; state.cgpaDir = 'desc';
      state.multiConditions = []; state.clickedGrade = null;
      syncDirButtons(); renderSubjectChips(); renderMultiConditions(); applyAllFilters();
    });

    document.querySelectorAll('.ra-mode-btn').forEach(btn => {
      btn.addEventListener('click', () => setActiveSortMode(btn.dataset.sortMode));
    });
    document.querySelectorAll('[data-sub-dir]').forEach(btn => {
      btn.addEventListener('click', () => { state.subDir = btn.dataset.subDir; syncDirButtons(); applyAllFilters(); });
    });
    document.querySelectorAll('[data-overall-dir]').forEach(btn => {
      btn.addEventListener('click', () => { state.overallDir = btn.dataset.overallDir; syncDirButtons(); applyAllFilters(); });
    });
    document.querySelectorAll('[data-gpa-dir]').forEach(btn => {
      btn.addEventListener('click', () => { state.gpaDir = btn.dataset.gpaDir; syncDirButtons(); applyAllFilters(); });
    });
    document.querySelectorAll('[data-cgpa-dir]').forEach(btn => {
      btn.addEventListener('click', () => { state.cgpaDir = btn.dataset.cgpaDir; syncDirButtons(); applyAllFilters(); });
    });

    ['raBatch','raSearch','raDept','raResultStatus','raArrearOp','raArrearVal','raGradeOp','raGrade','raGradeMax','raOverallGrade','raOverallMatch','raGpaMin','raGpaMax','raCgpaMin','raCgpaMax'].forEach(id => {
      const el = $(id);
      if (!el) return;
      el.addEventListener(el.tagName === 'INPUT' ? 'input' : 'change', () => {
        if (id === 'raGradeOp') $('raGradeMax').disabled = el.value !== 'range';
        if (id === 'raArrearOp') $('raArrearVal').disabled = !['exact', 'gte', 'lte'].includes(el.value);
        applyAllFilters();
      });
    });

    $('raRankMetric')?.addEventListener('change', renderRankingTable);
    $('raPageSize').addEventListener('change', () => { state.pageSize = Number($('raPageSize').value); state.page = 1; renderResultsTable(); });
    $('raAnalysisSubject').addEventListener('change', () => { state.clickedGrade = null; renderSubjectAnalysis(); });

    document.querySelectorAll('.ra-tab-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.ra-tab-btn').forEach(b => b.classList.remove('active'));
        document.querySelectorAll('.ra-view').forEach(v => v.classList.remove('active'));
        btn.classList.add('active');
        $('view_' + btn.dataset.tab).classList.add('active');
      });
    });

    document.querySelectorAll('[data-export]').forEach(btn => {
      btn.addEventListener('click', () => exportByMode(btn.dataset.export));
    });
  });
})();

/**
 * ITMEC Student Academic Result Management, Filtering & Analytics Dashboard
 * Google Apps Script Backend API (Code.gs) — Regulation 2021
 * -------------------------------------------------------------------------
 * Real Sheet Columns Supported:
 *   Register Number, DOB, Name, Mobile, Department,
 *   <Dynamic Subject Columns>, Results, GPA, CGPA, Arrear Count
 *
 * Security:
 *   Store an optional secret API key in Apps Script:
 *     Project Settings -> Script Properties -> Add property:
 *       Key:   ADMIN_API_KEY
 *       Value: <your strong random passphrase>
 *   Never hardcode passwords or API keys in frontend JavaScript.
 */

// ---------------------------------------------------------------------------
// 1. REGULATION 2021 SPREADSHEET MAPPING
// ---------------------------------------------------------------------------
const REGULATION_CONFIG = {
  'Regulation 2021': {
    spreadsheetId: '',
    overallCgpaSpreadsheetId: '1gZtOxbL2s5oHca4kNWIXsGoO3v1xY9X1LzS0XOKejfU',
    semesters: {
      'Semester 1': { spreadsheetId: '17eExhNG3uhseZ9yCh5r-wduM1I-cFCeKMilbSJ5ou6w', tab: '' },
      'Semester 2': { spreadsheetId: '1c9Qvnx_AI__2wvAn-bDGKRlLWqMb__Cz00ct_xCHoBw', tab: '' },
      'Semester 3': { spreadsheetId: '14RGTMu9TSr-eVsrukTjoKkalIE6C__ZA9mkXCmPX0Es', tab: '' },
      'Semester 4': { spreadsheetId: '1RbEECOoPHg-t9HNFp4xs4JPNN3X2habbhjRTjZRSVK4', tab: '' },
      'Semester 5': { spreadsheetId: '1o-RFtzNeoVjF1FbbpeQpTX25mRGKsJRrABcs7HH0bKA', tab: '' },
      'Semester 6': { spreadsheetId: '1SmWf9yk1R-nlhMTjYFTr4S2s--kM7xAbHRpvxKrxmZo', tab: '' },
      'Semester 7': { spreadsheetId: '1u6oANegCSSV7H9iVOKn9DOfo6WZYSYLkFNVC8sd1cu0', tab: '' },
      'Semester 8': { spreadsheetId: '1Z643uwLEhNkLQ_cSPfiXe999OkooZaOJMPKwz-OPHjo', tab: '' }
    }
  }
};

const GRADE_SCORE = { 'O': 10, 'A+': 9, 'A': 8, 'B+': 7, 'B': 6, 'C': 5, 'D': 4, 'F': 0, 'U': 0, 'UA': 0 };
const FAIL_SET = new Set(['F', 'U', 'UA', 'RA', 'AB', 'ABSENT', 'WH', 'WITHHELD', 'SA', 'W', 'I', 'INCOMPLETE', 'NE']);
const CACHE_SECONDS = 300;

// ---------------------------------------------------------------------------
// 2. HTTP ROUTER — doGet(e)
// ---------------------------------------------------------------------------
function doGet(e) {
  try {
    const params = (e && e.parameter) ? e.parameter : {};
    const requiredKey = PropertiesService.getScriptProperties().getProperty('ADMIN_API_KEY');
    if (requiredKey && String(params.apiKey || '') !== requiredKey) {
      return jsonOut_({ success: false, code: 'UNAUTHORIZED', message: 'Valid Admin API key required.' });
    }

    const action = String(params.action || 'getRegulations').trim();

    if (action === 'getRegulations') {
      return jsonOut_({ success: true, regulations: getAvailableRegulations(), message: 'Regulations retrieved successfully.' });
    }
    if (action === 'getSemesters') {
      const reg = String(params.regulation || '').trim();
      return jsonOut_({ success: true, regulation: reg, semesters: getAvailableSemesters(reg), message: 'Semesters retrieved successfully.' });
    }

    const regulation = String(params.regulation || '').trim();
    const semester = String(params.semester || '').trim();
    if (!regulation || !semester) {
      return jsonOut_({ success: false, message: 'Both regulation and semester parameters are required.' });
    }

    const filters = parseFilters_(params.filters);

    if (action === 'getResults') {
      return jsonOut_(getStudentResults(regulation, semester, filters, params.refresh === '1'));
    }
    if (action === 'getSubjects') {
      return jsonOut_({ success: true, regulation, semester, subjects: getAvailableSubjects(regulation, semester) });
    }
    if (action === 'getFilterOptions') {
      return jsonOut_(getFilterOptions(regulation, semester));
    }
    if (action === 'getSubjectAnalysis') {
      const subjectName = String(params.subject || params.subjectName || '').trim();
      return jsonOut_(getSubjectAnalysis(regulation, semester, subjectName, filters));
    }
    if (action === 'getStatistics') {
      return jsonOut_(getStatistics(regulation, semester, filters));
    }
    if (action === 'getRanking') {
      return jsonOut_(getCGPARanking(regulation, semester, filters));
    }

    return jsonOut_({ success: false, message: 'Unknown action: ' + action });
  } catch (err) {
    return jsonOut_({ success: false, message: String(err && err.message ? err.message : err) });
  }
}

function jsonOut_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function parseFilters_(raw) {
  if (!raw) return {};
  try {
    const obj = JSON.parse(String(raw));
    return obj && typeof obj === 'object' ? obj : {};
  } catch (e) {
    return {};
  }
}

// ---------------------------------------------------------------------------
// 3. REGULATION & SEMESTER DISCOVERY
// ---------------------------------------------------------------------------
function getAvailableRegulations() {
  return Object.keys(REGULATION_CONFIG);
}

function getAvailableSemesters(regulation) {
  const cfg = REGULATION_CONFIG[regulation];
  if (!cfg || !cfg.semesters) throw new Error('Invalid regulation: ' + regulation);
  return Object.keys(cfg.semesters).map(name => {
    const entry = cfg.semesters[name];
    const ssId = (typeof entry === 'string' ? cfg.spreadsheetId : (entry.spreadsheetId || cfg.spreadsheetId)) || '';
    return { name, configured: Boolean(ssId) };
  });
}

function resolveSheet_(regulation, semester) {
  const cfg = REGULATION_CONFIG[regulation];
  if (!cfg) throw new Error('Regulation not configured: ' + regulation);
  const semEntry = cfg.semesters && cfg.semesters[semester];
  if (!semEntry) throw new Error('Semester not found in ' + regulation + ': ' + semester);

  const ssId = (typeof semEntry === 'string' ? cfg.spreadsheetId : (semEntry.spreadsheetId || cfg.spreadsheetId)) || '';
  const tabName = (typeof semEntry === 'string' ? semEntry : (semEntry.tab || '')) || '';
  if (!ssId) throw new Error('Spreadsheet ID not configured for ' + regulation + ' -> ' + semester + '.');

  let ss;
  try {
    ss = SpreadsheetApp.openById(ssId);
  } catch (e) {
    throw new Error('Cannot open spreadsheet for ' + regulation + ' -> ' + semester + '. Check Spreadsheet ID and permissions.');
  }

  let sheet = tabName ? ss.getSheetByName(tabName) : ss.getSheets()[0];
  if (!sheet && tabName) {
    const want = tabName.toLowerCase().trim();
    sheet = ss.getSheets().find(s => s.getName().toLowerCase().trim() === want) || null;
  }
  if (!sheet) throw new Error('Sheet tab not found in ' + regulation + ' -> ' + semester + '.');
  return { ss, sheet, tabName: sheet.getName() };
}

// ---------------------------------------------------------------------------
// 4. BATCH SHEET READER & COLUMN MAPPER
// ---------------------------------------------------------------------------
function normalizeHeader_(h) {
  return String(h || '').trim().toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

function matchColumn_(headers, patterns) {
  for (let i = 0; i < headers.length; i++) {
    const norm = normalizeHeader_(headers[i]);
    if (!norm) continue;
    for (let p = 0; p < patterns.length; p++) {
      if (patterns[p].test(norm)) return i;
    }
  }
  return -1;
}

function loadRawSemesterDataset_(regulation, semester, forceRefresh) {
  const cache = CacheService.getScriptCache();
  const cacheKey = 'itmec_r21_v3_' + normalizeHeader_(semester).replace(/\s+/g, '_');
  if (!forceRefresh) {
    const cached = cache.get(cacheKey);
    if (cached) {
      try { return JSON.parse(cached); } catch (e) {}
    }
  }

  const resolved = resolveSheet_(regulation, semester);
  const values = resolved.sheet.getDataRange().getValues();
  if (!values || values.length < 2) {
    return { regulation, semester, sheetTab: resolved.tabName, subjectNames: [], departments: [], resultStatuses: [], grades: [], records: [] };
  }

  const headers = values[0].map(h => String(h == null ? '' : h).trim());

  const regIdx = matchColumn_(headers, [/^reg(ister)?\s*(no|num|number)?$/, /^roll\s*(no|number)?$/, /^usn$/, /^student\s*id$/]);
  const dobIdx = matchColumn_(headers, [/^dob$/, /^date\s*of\s*birth$/, /^d o b$/, /^password$/]);
  const nameIdx = matchColumn_(headers, [/^(student\s*)?name$/, /^full\s*name$/]);
  const mobileIdx = matchColumn_(headers, [/^mobile(\s*no|\s*number)?$/, /^phone(\s*no|\s*number)?$/, /^contact(\s*no|\s*number)?$/]);
  const deptIdx = matchColumn_(headers, [/^dept$/, /^department$/, /^branch$/, /^programme$/]);
  const resultIdx = matchColumn_(headers, [/^results?$/, /^overall\s*results?$/, /^status$/]);
  const gpaIdx = matchColumn_(headers, [
    /^gpa$/,
    /^sgpa$/,
    /^sem(ester)?\s*gpa$/,
    /\b\d+(st|nd|rd|th)?\s*sem(ester)?\s*gpa\b/,
    /\bsem(ester)?\s*\d+\s*gpa\b/,
    /\b(i|ii|iii|iv|v|vi|vii|viii)\s*sem(ester)?\s*gpa\b/,
    /\bsgpa\b/,
    /(^|\s)gpa(\s|$)/
  ]);
  const cgpaIdx = matchColumn_(headers, [
    /^cgpa$/,
    /^overall\s*cgpa$/,
    /^cumulative\s*gpa$/,
    /\bcgpa\b/,
    /\bcumulative\s*gpa\b/
  ]);
  const arrearIdx = matchColumn_(headers, [/^arrear\s*count$/, /^arrears?$/, /^no\.?\s*of\s*arrears?$/, /^backlogs?$/]);

  const usedCols = new Set([regIdx, dobIdx, nameIdx, mobileIdx, deptIdx, resultIdx, gpaIdx, cgpaIdx, arrearIdx].filter(i => i >= 0));

  // Support paired columns OR direct subject-name headers
  const pairedSubjectCols = [];
  for (let i = 0; i < headers.length; i++) {
    if (usedCols.has(i)) continue;
    const m = headers[i].match(/^subject\s*(\d+)\s*name$/i);
    if (m) {
      const n = m[1];
      const gIdx = headers.findIndex(h => new RegExp('^subject\\s*' + n + '\\s*grade$', 'i').test(h.trim()));
      if (gIdx >= 0) {
        pairedSubjectCols.push({ nameIdx: i, gradeIdx: gIdx });
        usedCols.add(i);
        usedCols.add(gIdx);
      }
    }
  }

  const directSubjectCols = [];
  if (pairedSubjectCols.length === 0) {
    const skipNorm = new Set(['s no', 'sno', 'sl no', 'sr no', 'id', 'timestamp', 'email', 'regulation', 'semester', 'batch', 'section', 'total', 'percentage', 'credits', 'remarks', 'gender', 'sex']);
    for (let i = 0; i < headers.length; i++) {
      if (usedCols.has(i) || !headers[i]) continue;
      if (skipNorm.has(normalizeHeader_(headers[i]))) continue;
      directSubjectCols.push({ idx: i, label: headers[i] });
    }
  }

  const subjectSet = new Set();
  const deptSet = new Set();
  const resultSet = new Set();
  const gradeSet = new Set();
  const seenRegs = new Set();
  const records = [];

  for (let r = 1; r < values.length; r++) {
    const row = values[r];
    if (row.every(cell => String(cell == null ? '' : cell).trim() === '')) continue;

    const registerNumber = regIdx >= 0 ? String(row[regIdx] || '').trim() : ('ROW-' + r);
    const name = nameIdx >= 0 ? String(row[nameIdx] || '').trim() : '';
    if (!registerNumber && !name) continue;

    const duplicate = Boolean(registerNumber && seenRegs.has(registerNumber.toUpperCase()));
    if (registerNumber) seenRegs.add(registerNumber.toUpperCase());

    const mobile = mobileIdx >= 0 ? String(row[mobileIdx] || '').trim() : '';
    const department = deptIdx >= 0 ? String(row[deptIdx] || '').trim() : '';
    const resultStatus = resultIdx >= 0 ? String(row[resultIdx] || '').trim() : '';
    const gpa = parseScore_(gpaIdx >= 0 ? row[gpaIdx] : null);
    const cgpa = parseScore_(cgpaIdx >= 0 ? row[cgpaIdx] : null);

    let arrearCount = null;
    if (arrearIdx >= 0) {
      const rawArr = String(row[arrearIdx] == null ? '' : row[arrearIdx]).trim();
      if (rawArr !== '' && !isNaN(Number(rawArr))) arrearCount = Math.max(0, Math.round(Number(rawArr)));
    }

    const subjects = {};
    let computedArrears = 0;
    if (pairedSubjectCols.length > 0) {
      pairedSubjectCols.forEach(pair => {
        const sName = String(row[pair.nameIdx] || '').trim();
        const sGrade = normalizeGrade_(row[pair.gradeIdx]);
        if (sName) {
          subjects[sName] = sGrade;
          subjectSet.add(sName);
          if (sGrade) {
            gradeSet.add(sGrade);
            if (FAIL_SET.has(sGrade)) computedArrears++;
          }
        }
      });
    } else if (directSubjectCols.length > 0) {
      directSubjectCols.forEach(col => {
        const sGrade = normalizeGrade_(row[col.idx]);
        subjects[col.label] = sGrade;
        subjectSet.add(col.label);
        if (sGrade) {
          gradeSet.add(sGrade);
          if (FAIL_SET.has(sGrade)) computedArrears++;
        }
      });
    }

    // If Results column contains subject-grade text (e.g. "CS3301: A+, MA3354: A" or JSON),
    // parse it automatically so subject filtering, grade counts & toppers still work!
    if (Object.keys(subjects).length === 0 && resultStatus) {
      const parsedFromResult = parseSubjectsFromResultText_(resultStatus);
      Object.keys(parsedFromResult).forEach(sName => {
        const sGrade = parsedFromResult[sName];
        subjects[sName] = sGrade;
        subjectSet.add(sName);
        if (sGrade) {
          gradeSet.add(sGrade);
          if (FAIL_SET.has(sGrade)) computedArrears++;
        }
      });
    }

    if (arrearCount === null) arrearCount = computedArrears;
    if (department) deptSet.add(department);
    if (resultStatus) resultSet.add(resultStatus);

    const batch = extractBatchFromRegNo_(registerNumber);
    records.push({
      registerNumber,
      batch,
      name,
      mobile,
      department,
      resultStatus,
      gpa,
      cgpa,
      arrearCount,
      subjects,
      regulation,
      semester,
      duplicate
    });
  }

  const payload = {
    regulation,
    semester,
    sheetTab: resolved.tabName,
    hasGpa: gpaIdx >= 0,
    hasCgpa: cgpaIdx >= 0,
    subjectNames: Array.from(subjectSet),
    departments: Array.from(deptSet).sort(),
    resultStatuses: Array.from(resultSet).sort(),
    grades: sortGradesList_(Array.from(gradeSet)),
    records
  };

  try {
    const json = JSON.stringify(payload);
    if (json.length < 95000) cache.put(cacheKey, json, CACHE_SECONDS);
  } catch (e) {}

  return payload;
}

function extractBatchFromRegNo_(regNo) {
  const clean = String(regNo == null ? '' : regNo).replace(/\s+/g, '');
  const m = clean.match(/4216(\d{2})/);
  if (!m) return '';
  const startYear = 2000 + Number(m[1]);
  return startYear + '-' + (startYear + 4);
}

function parseScore_(raw) {
  const s = String(raw == null ? '' : raw).replace(/[^0-9.\-]/g, '').trim();
  if (s === '' || s === '-' || isNaN(Number(s))) return null;
  const n = Number(s);
  return (n >= 0 && n <= 10) ? Math.round(n * 100) / 100 : null;
}

function parseSubjectsFromResultText_(rawText) {
  const out = {};
  const text = String(rawText == null ? '' : rawText).trim();
  if (!text) return out;

  // 1. Try JSON object (e.g. {"CS3301":"A+","MA3354":"O"})
  if (text.startsWith('{') && text.endsWith('}')) {
    try {
      const obj = JSON.parse(text);
      if (obj && typeof obj === 'object' && !Array.isArray(obj)) {
        Object.keys(obj).forEach(k => {
          const grade = normalizeGrade_(obj[k]);
          if (k && grade) out[String(k).trim()] = grade;
        });
        if (Object.keys(out).length) return out;
      }
    } catch (e) {}
  }

  // 2. Parse delimited "Subject: Grade" / "Subject - Grade" / "Subject = Grade" entries
  const parts = text.split(/[\r\n,;|]+/).map(s => s.trim()).filter(Boolean);
  const pairRe = /^([A-Za-z0-9 &()./+\-]{2,60}?)\s*[:=\-]\s*(O|A\+|A|B\+|B|C|D|F|U|UA|RA|AB|ABSENT|WH|WITHHELD|SA|W|I|INCOMPLETE|NE|PASS|FAIL)$/i;
  parts.forEach(part => {
    const m = part.match(pairRe);
    if (m) {
      const subj = m[1].trim();
      const grade = normalizeGrade_(m[2]);
      if (subj && grade) out[subj] = grade;
    }
  });
  return out;
}

function normalizeGrade_(raw) {
  const g = String(raw == null ? '' : raw).trim().toUpperCase().replace(/\s+/g, '');
  if (!g || g === '-' || g === '--') return '';
  if (g === 'ABSENT') return 'AB';
  if (g === 'WITHHELD') return 'WH';
  return g;
}

function getGradeRankValue_(grade) {
  const g = normalizeGrade_(grade);
  return Object.prototype.hasOwnProperty.call(GRADE_SCORE, g) ? GRADE_SCORE[g] : -1;
}

function sortGradesList_(grades) {
  return grades.slice().sort((a, b) => {
    const ra = getGradeRankValue_(a);
    const rb = getGradeRankValue_(b);
    return ra !== rb ? rb - ra : String(a).localeCompare(String(b));
  });
}

// ---------------------------------------------------------------------------
// 5. FILTERING, RANKING & ANALYTICS HELPERS
// ---------------------------------------------------------------------------
function gradeMatchesCondition_(actualGrade, operator, targetGrade, rangeMax) {
  const g = normalizeGrade_(actualGrade);
  const target = normalizeGrade_(targetGrade);
  if (!target) return true;
  if (!g) return false;
  if (operator === 'exact' || operator === '=') return g === target;

  const actualVal = getGradeRankValue_(g);
  const targetVal = getGradeRankValue_(target);
  if (actualVal < 0 || targetVal < 0) return g === target;

  if (operator === 'gte' || operator === '>=') return actualVal >= targetVal;
  if (operator === 'lte' || operator === '<=') return actualVal <= targetVal;
  if (operator === 'range') {
    const maxVal = getGradeRankValue_(rangeMax || target);
    const lo = Math.min(targetVal, maxVal < 0 ? targetVal : maxVal);
    const hi = Math.max(targetVal, maxVal < 0 ? targetVal : maxVal);
    return actualVal >= lo && actualVal <= hi;
  }
  return g === target;
}

function applyFilters_(records, filters) {
  if (!filters || typeof filters !== 'object') return records.slice();
  const q = String(filters.search || '').trim().toLowerCase();
  const dept = String(filters.department || 'all').trim().toLowerCase();
  const resultFilt = String(filters.resultStatus || 'all').trim().toLowerCase();
  const arrearFilt = String(filters.arrearFilter || 'all').trim();
  const arrearVal = filters.arrearVal !== undefined && filters.arrearVal !== '' ? Number(filters.arrearVal) : null;
  const metric = filters.scoreMetric === 'gpa' ? 'gpa' : 'cgpa';
  const scoreOp = String(filters.scoreOp || '').trim();
  const scoreMin = filters.scoreVal !== undefined && filters.scoreVal !== '' ? Number(filters.scoreVal) : null;
  const scoreMax = filters.scoreMax !== undefined && filters.scoreMax !== '' ? Number(filters.scoreMax) : null;
  const conditions = Array.isArray(filters.subjectConditions) ? filters.subjectConditions : [];

  return records.filter(rec => {
    if (q) {
      const hay = [rec.registerNumber, rec.name, rec.mobile, rec.department, rec.resultStatus].join(' ').toLowerCase();
      if (!hay.includes(q)) return false;
    }
    if (dept !== 'all' && String(rec.department || '').toLowerCase() !== dept) return false;
    if (resultFilt === 'clear' && !(rec.arrearCount === 0)) return false;
    if (resultFilt === 'arrear' && !(rec.arrearCount > 0)) return false;
    if (resultFilt !== 'all' && resultFilt !== 'clear' && resultFilt !== 'arrear' && String(rec.resultStatus || '').toLowerCase() !== resultFilt) return false;

    if (arrearFilt === 'zero' && rec.arrearCount !== 0) return false;
    if (arrearFilt === 'has' && !(rec.arrearCount > 0)) return false;
    if (arrearFilt === 'exact' && arrearVal !== null && rec.arrearCount !== arrearVal) return false;
    if (arrearFilt === 'gte' && arrearVal !== null && !(rec.arrearCount >= arrearVal)) return false;
    if (arrearFilt === 'lte' && arrearVal !== null && !(rec.arrearCount <= arrearVal)) return false;

    const score = rec[metric];
    if (scoreOp && scoreMin !== null && !isNaN(scoreMin)) {
      if (score === null) return false;
      if (scoreOp === 'gt' && !(score > scoreMin)) return false;
      if (scoreOp === 'gte' && !(score >= scoreMin)) return false;
      if (scoreOp === 'lt' && !(score < scoreMin)) return false;
      if (scoreOp === 'lte' && !(score <= scoreMin)) return false;
      if (scoreOp === 'eq' && Math.abs(score - scoreMin) > 0.001) return false;
      if (scoreOp === 'between') {
        const hi = (scoreMax !== null && !isNaN(scoreMax)) ? scoreMax : 10;
        if (score < Math.min(scoreMin, hi) || score > Math.max(scoreMin, hi)) return false;
      }
    }

    for (let i = 0; i < conditions.length; i++) {
      const c = conditions[i];
      if (!c || !c.subject || !c.grade) continue;
      if (!gradeMatchesCondition_(rec.subjects[c.subject], c.operator || 'exact', c.grade, c.gradeMax)) return false;
    }
    return true;
  });
}

function getStudentResults(regulation, semester, filters, forceRefresh) {
  const ds = loadRawSemesterDataset_(regulation, semester, forceRefresh);
  const filtered = applyFilters_(ds.records, filters);
  return {
    success: true,
    regulation: ds.regulation,
    semester: ds.semester,
    sheetTab: ds.sheetTab,
    hasGpa: ds.hasGpa,
    hasCgpa: ds.hasCgpa,
    totalUnfiltered: ds.records.length,
    totalStudents: filtered.length,
    subjectNames: ds.subjectNames,
    departments: ds.departments,
    resultStatuses: ds.resultStatuses,
    grades: ds.grades,
    data: filtered,
    message: 'Results retrieved successfully.'
  };
}

function getAvailableSubjects(regulation, semester) {
  return loadRawSemesterDataset_(regulation, semester, false).subjectNames;
}

function getFilterOptions(regulation, semester) {
  const ds = loadRawSemesterDataset_(regulation, semester, false);
  return { success: true, regulation, semester, departments: ds.departments, resultStatuses: ds.resultStatuses, subjects: ds.subjectNames, grades: ds.grades };
}

function getSubjectAnalysis(regulation, semester, subjectName, filters) {
  const ds = loadRawSemesterDataset_(regulation, semester, false);
  const records = applyFilters_(ds.records, filters);
  if (!subjectName) return { success: false, message: 'Subject name is required.' };

  const dist = {};
  let recorded = 0;
  let bestRank = -999;
  const toppers = [];

  records.forEach(r => {
    const g = normalizeGrade_(r.subjects[subjectName]);
    if (!g) return;
    recorded++;
    dist[g] = (dist[g] || 0) + 1;
    const rank = getGradeRankValue_(g);
    if (rank >= 0) {
      if (rank > bestRank) {
        bestRank = rank; toppers.length = 0;
        toppers.push({ registerNumber: r.registerNumber, name: r.name, mobile: r.mobile, department: r.department, grade: g, gpa: r.gpa, cgpa: r.cgpa });
      } else if (rank === bestRank) {
        toppers.push({ registerNumber: r.registerNumber, name: r.name, mobile: r.mobile, department: r.department, grade: g, gpa: r.gpa, cgpa: r.cgpa });
      }
    }
  });

  const percentages = {};
  Object.keys(dist).forEach(k => { percentages[k] = recorded ? Number(((dist[k] / recorded) * 100).toFixed(1)) : 0; });
  return { success: true, regulation, semester, subjectName, totalStudents: recorded, gradeDistribution: dist, gradePercentages: percentages, toppers };
}

function getCGPARanking(regulation, semester, filters) {
  const metric = (filters && filters.scoreMetric === 'gpa') ? 'gpa' : 'cgpa';
  const ds = loadRawSemesterDataset_(regulation, semester, false);
  const rows = applyFilters_(ds.records, filters)
    .filter(r => r[metric] !== null)
    .sort((a, b) => b[metric] - a[metric] || a.arrearCount - b.arrearCount || a.registerNumber.localeCompare(b.registerNumber));

  let lastScore = null, currentRank = 0;
  const ranking = rows.map((r, idx) => {
    if (lastScore === null || r[metric] !== lastScore) { currentRank = idx + 1; lastScore = r[metric]; }
    return { rank: currentRank, registerNumber: r.registerNumber, name: r.name, mobile: r.mobile, department: r.department, resultStatus: r.resultStatus, gpa: r.gpa, cgpa: r.cgpa, arrearCount: r.arrearCount };
  });
  return { success: true, regulation, semester, metric, ranking };
}

function getStatistics(regulation, semester, filters) {
  const ds = loadRawSemesterDataset_(regulation, semester, false);
  const rows = applyFilters_(ds.records, filters);
  const avg = arr => arr.length ? Number((arr.reduce((a, b) => a + b, 0) / arr.length).toFixed(2)) : null;
  const median = arr => {
    if (!arr.length) return null;
    const s = arr.slice().sort((a, b) => a - b);
    const m = Math.floor(s.length / 2);
    return s.length % 2 ? s[m] : Number(((s[m - 1] + s[m]) / 2).toFixed(2));
  };

  const cgpas = rows.map(r => r.cgpa).filter(v => v !== null);
  const gpas = rows.map(r => r.gpa).filter(v => v !== null);
  const allClear = rows.filter(r => r.arrearCount === 0).length;
  const withArrears = rows.filter(r => r.arrearCount > 0).length;
  const totalArrears = rows.reduce((sum, r) => sum + (r.arrearCount || 0), 0);

  return {
    success: true,
    regulation,
    semester,
    totalStudents: rows.length,
    allClearCount: allClear,
    withArrearsCount: withArrears,
    totalArrears,
    passPercentage: rows.length ? Number(((allClear / rows.length) * 100).toFixed(1)) : 0,
    highestCgpa: cgpas.length ? Math.max.apply(null, cgpas) : null,
    lowestCgpa: cgpas.length ? Math.min.apply(null, cgpas) : null,
    averageCgpa: avg(cgpas),
    medianCgpa: median(cgpas),
    highestGpa: gpas.length ? Math.max.apply(null, gpas) : null,
    averageGpa: avg(gpas)
  };
}

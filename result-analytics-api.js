(function () {
  // Permanent deployed RESULT_ANALYTICS_SCRIPT.gs Web App URL (/exec)
  const DEFAULT_API_URL = 'https://script.google.com/macros/s/AKfycbxp1WMrWnMaR6XyU7j-u-XoXIU_gBHGzUw5KTu_l-zAptsd95ufTCn0ZrD3Ca0U3pxz/exec';

  const URL_STORAGE_KEY = 'itmec_result_analytics_api_url';
  const SESSION_KEY_STORAGE = 'itmec_result_analytics_api_key';

  // Clear any stale/blank saved URL so the permanent endpoint is always used.
  try { localStorage.removeItem(URL_STORAGE_KEY); } catch (_) {}

  function getApiUrl() {
    return DEFAULT_API_URL;
  }

  function setApiUrl() {
    // URL is permanently configured in result-analytics-api.js; ignore runtime overrides.
    try { localStorage.removeItem(URL_STORAGE_KEY); } catch (_) {}
  }

  function getApiKey() {
    return (sessionStorage.getItem(SESSION_KEY_STORAGE) || '').trim();
  }

  function setApiKey(key) {
    const clean = String(key || '').trim();
    if (clean) sessionStorage.setItem(SESSION_KEY_STORAGE, clean);
    else sessionStorage.removeItem(SESSION_KEY_STORAGE);
  }

  async function callApi(action, params) {
    const base = getApiUrl();
    if (!base) {
      throw new Error('Result Analytics API URL is not configured yet. Deploy RESULT_ANALYTICS_SCRIPT.gs and configure it in result-analytics-api.js.');
    }
    const u = new URL(base);
    u.searchParams.set('action', action);
    const apiKey = getApiKey();
    if (apiKey) u.searchParams.set('apiKey', apiKey);
    if (params && typeof params === 'object') {
      Object.entries(params).forEach(([k, v]) => {
        if (v === undefined || v === null || v === '') return;
        u.searchParams.set(k, typeof v === 'object' ? JSON.stringify(v) : String(v));
      });
    }
    u.searchParams.set('t', String(Date.now()));

    let res;
    try {
      res = await fetch(u.toString());
    } catch (fetchErr) {
      throw new Error('Failed to fetch Apps Script API. Check: (1) internet connection, (2) Apps Script Web App "Who has access" is set to "Anyone", and (3) retry clicking Connect / Load Results.');
    }
    if (!res.ok) throw new Error('Network error (' + res.status + ') while contacting Apps Script API.');
    const data = await res.json();
    if (!data || data.success === false) {
      const err = new Error((data && data.message) || 'API returned an error.');
      err.code = data && data.code;
      throw err;
    }
    return data;
  }

  window.ITMECResultAPI = {
    getApiUrl,
    setApiUrl,
    getApiKey,
    setApiKey,
    getRegulations: () => callApi('getRegulations'),
    getSemesters: (regulation) => callApi('getSemesters', { regulation }),
    getResults: (regulation, semester, filters, forceRefresh) =>
      callApi('getResults', { regulation, semester, filters, refresh: forceRefresh ? '1' : '' }),
    getSubjects: (regulation, semester) => callApi('getSubjects', { regulation, semester }),
    getFilterOptions: (regulation, semester) => callApi('getFilterOptions', { regulation, semester }),
    getSubjectAnalysis: (regulation, semester, subject, filters) =>
      callApi('getSubjectAnalysis', { regulation, semester, subject, filters }),
    getStatistics: (regulation, semester, filters) =>
      callApi('getStatistics', { regulation, semester, filters }),
    getRanking: (regulation, semester, filters) =>
      callApi('getRanking', { regulation, semester, filters })
  };
})();

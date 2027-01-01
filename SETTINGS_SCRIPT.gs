/**
 * ITMEC Portal — Global Cross-Device Admin Settings Backend (Google Apps Script)
 * ----------------------------------------------------------------------------
 * SETUP STEPS (takes ~2 minutes):
 * 1. Create a new Google Sheet (e.g., "ITMEC_Portal_Settings").
 * 2. Open Extensions -> Apps Script, replace the code with this entire file, and click Save.
 * 3. Click Deploy -> New deployment -> Select type: Web app
 *    - Execute as: Me
 *    - Who has access: Anyone
 * 4. Click Deploy, authorize, and copy the Web App URL (ends with /exec).
 * 5. Paste that URL into SETTINGS_SCRIPT_URL in:
 *    - ITMEC/login.html
 *    - ITMEC/notes-links.js
 *
 * Once pasted, every admin control change (Results publish toggle, Online Test
 * lock/unlock, Notice Banner, Notes Links, Visit Sheets, Activity Log) is saved
 * permanently in this Google Sheet and shown on ALL devices.
 */

const SHEET_NAME = 'Settings';

function getOrCreateSheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
    sheet.getRange(1, 1, 1, 3).setValues([['Key', 'Value', 'UpdatedAt']]);
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function readAllSettings_() {
  const sheet = getOrCreateSheet_();
  const rows = sheet.getDataRange().getValues();
  const settings = {};
  for (let i = 1; i < rows.length; i++) {
    const key = String(rows[i][0] || '').trim();
    if (!key) continue;
    settings[key] = String(rows[i][1] == null ? '' : rows[i][1]);
  }
  return settings;
}

function upsertSetting_(key, value) {
  const sheet = getOrCreateSheet_();
  const rows = sheet.getDataRange().getValues();
  const now = new Date().toISOString();
  const cleanKey = String(key || '').trim();
  const cleanVal = String(value == null ? '' : value);
  if (!cleanKey) return false;

  for (let i = 1; i < rows.length; i++) {
    if (String(rows[i][0] || '').trim() === cleanKey) {
      sheet.getRange(i + 1, 2, 1, 2).setValues([[cleanVal, now]]);
      return true;
    }
  }
  sheet.appendRow([cleanKey, cleanVal, now]);
  return true;
}

function jsonOut_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function doGet(e) {
  try {
    const action = (e && e.parameter && e.parameter.action) || 'getAll';
    if (action === 'getAll') {
      return jsonOut_({ success: true, settings: readAllSettings_() });
    }
    return jsonOut_({ success: false, message: 'Unknown action.' });
  } catch (err) {
    return jsonOut_({ success: false, message: String(err && err.message ? err.message : err) });
  }
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(10000);
    const raw = (e && e.postData && e.postData.contents) ? e.postData.contents : '{}';
    const body = JSON.parse(raw);
    const action = body.action || 'set';

    if (action === 'set' && body.key) {
      upsertSetting_(body.key, body.value);
      return jsonOut_({ success: true, settings: readAllSettings_() });
    }
    if (action === 'delete' && body.key) {
      const sheet = getOrCreateSheet_();
      const rows = sheet.getDataRange().getValues();
      for (let i = rows.length - 1; i >= 1; i--) {
        if (String(rows[i][0] || '').trim() === String(body.key).trim()) {
          sheet.deleteRow(i + 1);
        }
      }
      return jsonOut_({ success: true, settings: readAllSettings_() });
    }
    return jsonOut_({ success: false, message: 'Invalid request payload.' });
  } catch (err) {
    return jsonOut_({ success: false, message: String(err && err.message ? err.message : err) });
  } finally {
    try { lock.releaseLock(); } catch (_) {}
  }
}

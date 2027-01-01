# Student Academic Result Management, Filtering & Analytics Dashboard

Complete Google Sheets + Google Apps Script + HTML/CSS/JS analytics dashboard integrated with the existing **ITMEC** college portal.

## Project Files
- `RESULT_ANALYTICS_SCRIPT.gs` — Google Apps Script backend API configured for **Regulation 2021** (all 8 real Semester Spreadsheet IDs + Overall CGPA ID).
- `result-analytics-appsscript.json` — Apps Script V8 Web App manifest (`Asia/Kolkata`).
- `result-analytics-api.js` — Dedicated frontend API module (`getRegulations`, `getSemesters`, `getResults`, `getSubjects`, `getFilterOptions`, `getSubjectAnalysis`, `getStatistics`, `getRanking`).
- `result-analytics.js` — Interactive filtering, multi-subject conditions, grade hierarchy sorting, tied toppers/rankings, subject comparison, pagination, and **10 SheetJS (`.xlsx`) Excel export modes**.
- `result-analytics.css` — Responsive Midnight Sky Blue + Champagne Gold dashboard styling matching the college website.
- `result-analytics.html` — Standalone full-screen dashboard (also embedded in the **Result Analytics** tab inside `login.html` Admin Control Dashboard).

## Security Notice (Important)
Student academic records are confidential.
- **Never** hardcode passwords or API keys in frontend JavaScript.
- After pasting `Code.gs` into Apps Script, open **Project Settings → Script Properties** and add:
  - **Property:** `ADMIN_API_KEY`
  - **Value:** *(a strong random secret passphrase)*
- When `ADMIN_API_KEY` is configured in Script Properties, `Code.gs` rejects requests missing the matching key. The admin enters it once per browser session (stored only in `sessionStorage`).
- For even stricter security, if your college uses Google Workspace, set **Who has access** to **Only myself** or **Anyone within your domain** instead of `Anyone`.

## Deployment Steps
1. Open [Google Apps Script](https://script.google.com/) and create a **New Project** (e.g., `ITMEC_Result_Analytics_API`).
2. Replace `Code.gs` with `RESULT_ANALYTICS_SCRIPT.gs` (and optionally enable manifest view in Project Settings to paste `result-analytics-appsscript.json`).
3. Verify the **Regulation 2021** Spreadsheet IDs (all 8 semester IDs are already pre-filled).
4. Optional: Add `ADMIN_API_KEY` in **Project Settings → Script Properties**.
5. Click **Deploy → New deployment → Web app**:
   - Execute as: **Me**
   - Who has access: **Anyone** (with `ADMIN_API_KEY` set) or **Only myself** / domain-restricted
6. Copy the `/exec` URL and enter it in the dashboard's **API Settings** bar (or paste it into `DEFAULT_API_URL` in `api.js`).
7. Open **Admin Control Dashboard (`login.html`) → Result Analytics** or open `result-analytics.html` directly!

## Supported Sheet Column Layouts
`Code.gs` automatically detects **both** common layouts via batch reads:
1. **Subject Names as Column Headers** (`Register Number | Name | Gender | Department | DBMS | OS | CN | CGPA`)
2. **Paired Columns** (`Subject 1 Name | Subject 1 Grade | Subject 2 Name | Subject 2 Grade | ...`)
3. Optional `Subject_Master` tab (`Regulation | Department | Semester | Subject Code | Subject Name | Grade Column | Academic Year`).

## Testing Checklist
- Regulation 2021 → Semesters 1–8 (auto-selected on connect)
- Dynamic dependent subject dropdown updates & filter resets on regulation/semester change
- Gender filter + Subject grade filter (`=`, `>=`, `<=`, `Range`) + CGPA filter (`>`, `<`, `=`, `Between`)
- Multi-subject AND condition builder
- Tied toppers & tied CGPA/SGPA ranking
- All 10 `.xlsx` Excel exports (via SheetJS)
- Missing sheet / unauthorized API key error handling

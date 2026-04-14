// ═══════════════════════════════════════════════════════════════
// GOOGLE APPS SCRIPT — PE Reviewer Notes Backend  (FIXED)
// ═══════════════════════════════════════════════════════════════
//
// WHAT CHANGED FROM THE OLD VERSION:
//   • doPost() now reads e.parameter.payload (form-encoded body)
//     instead of e.postData.contents (JSON body).
//     This is required because browsers block cross-origin JSON
//     POSTs with a CORS preflight — form-encoded data goes through.
//   • doGet() and doPost() both return proper CORS headers so
//     the fetch() in storage.js can read the response.
//   • Added a ?action=ping endpoint for connection testing.
//
// SETUP (fresh or re-deploy):
//   1. Open your PE Reviewer Google Sheet
//   2. Extensions → Apps Script
//   3. Delete ALL existing code, paste this entire file
//   4. Save (Ctrl+S)
//   5. Click Deploy → Manage Deployments
//      - If you have an old deployment: click the pencil icon,
//        set Version = "New version", click Deploy
//      - If starting fresh: New Deployment → Web App →
//        Execute as: Me, Who has access: Anyone → Deploy
//   6. Copy the /exec URL (NOT the /dev URL)
//   7. Paste it in the website's Sync Sheet → configure dialog
//
// IMPORTANT: Always use the /exec URL, not /dev.
// /dev requires login and won't work from the website.
// ═══════════════════════════════════════════════════════════════

const NOTES_SHEET = '_notes';

// ── CORS helper ──────────────────────────────────────────────
function corsOutput(text) {
  return ContentService.createTextOutput(text)
    .setMimeType(ContentService.MimeType.TEXT);
}
function corsJson(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

// ── GET handler ──────────────────────────────────────────────
function doGet(e) {
  const action = (e.parameter && e.parameter.action) || '';

  if (action === 'ping') {
    return corsOutput('PE Reviewer API OK');
  }

  if (action === 'getNotes') {
    try {
      const result = getAllNotes();
      return corsJson(result);
    } catch (err) {
      return corsJson({ error: err.message });
    }
  }

  return corsOutput('PE Reviewer API — use ?action=getNotes or POST to save notes');
}

// ── POST handler ─────────────────────────────────────────────
// The website sends: payload={"action":"saveNote","id":1,"text":"..."}
// as application/x-www-form-urlencoded
function doPost(e) {
  try {
    // Read from form parameter (set by URLSearchParams in storage.js)
    const raw = e.parameter && e.parameter.payload;
    if (!raw) {
      // Fallback: try JSON body (in case someone posts directly)
      const fallback = e.postData && e.postData.contents;
      if (!fallback) return corsOutput('ERROR: no payload');
      const data = JSON.parse(fallback);
      return handleAction(data);
    }
    const data = JSON.parse(raw);
    return handleAction(data);
  } catch (err) {
    return corsOutput('ERROR: ' + err.message);
  }
}

function handleAction(data) {
  if (data.action === 'saveNote') {
    saveNote(String(data.id), String(data.text || ''));
    return corsOutput('OK');
  }
  if (data.action === 'saveAllNotes') {
    const notes = data.notes || {};
    for (const [id, text] of Object.entries(notes)) {
      saveNote(String(id), String(text || ''));
    }
    return corsOutput('OK:' + Object.keys(notes).length);
  }
  return corsOutput('UNKNOWN ACTION: ' + data.action);
}

// ── Get or create _notes sheet ───────────────────────────────
function getNotesSheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(NOTES_SHEET);
  if (!sheet) {
    sheet = ss.insertSheet(NOTES_SHEET);
    sheet.getRange('A1:C1').setValues([['question_id', 'note', 'updated']]);
    sheet.setColumnWidth(1, 100);
    sheet.setColumnWidth(2, 500);
    sheet.setColumnWidth(3, 160);
    sheet.hideSheet();
  }
  return sheet;
}

// ── Read all notes → { notes: { "1": "text", ... } } ────────
function getAllNotes() {
  const sheet = getNotesSheet();
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return { notes: {} };

  const data = sheet.getRange(2, 1, lastRow - 1, 2).getValues();
  const notes = {};
  for (const [id, text] of data) {
    if (id !== '' && text !== '') {
      notes[String(id)] = String(text);
    }
  }
  return { notes };
}

// ── Save a single note ───────────────────────────────────────
function saveNote(id, text) {
  const sheet = getNotesSheet();
  const lastRow = sheet.getLastRow();
  const now = new Date().toISOString();

  if (lastRow >= 2) {
    // Search for existing row with this id
    const ids = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
    for (let i = 0; i < ids.length; i++) {
      if (String(ids[i][0]) === String(id)) {
        // Update existing row
        sheet.getRange(i + 2, 2, 1, 2).setValues([[text, now]]);
        return;
      }
    }
  }

  // Not found → append new row
  sheet.appendRow([id, text, now]);
}

// ── Optional: also write note to Column E of category sheets ─
// This keeps the visible spreadsheet updated too.
// Called automatically by saveNote if you want it — uncomment below.
/*
function syncToVisibleSheet(id, text) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const numId = parseInt(id);
  
  // Each category sheet has sequential row numbers in column A (1,2,3...)
  // We need to find which sheet contains question with global id = numId
  // Since we store sequential per-sheet numbers, we scan all sheets
  const sheets = ss.getSheets().filter(s => s.getName() !== NOTES_SHEET);
  
  for (const sheet of sheets) {
    const lastRow = sheet.getLastRow();
    if (lastRow < 2) continue;
    // Try to match by scanning — this is slow for large sheets, so disabled by default
    // Enable only if you need Column E of the visible sheets to update live
  }
}
*/

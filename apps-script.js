// apps-script.js
// ═══════════════════════════════════════════════════════════════
// GOOGLE APPS SCRIPT — PE Reviewer Notes Backend
// ═══════════════════════════════════════════════════════════════
//
// SETUP INSTRUCTIONS:
// 1. Upload PE_Reviewer_By_Category.xlsx to Google Drive
// 2. Open it as a Google Sheet (File → Save as Google Sheets)
// 3. In the sheet: Extensions → Apps Script
// 4. Delete any existing code, paste ALL of this file
// 5. Save (Ctrl+S)
// 6. Click Deploy → New Deployment
//    - Type: Web App
//    - Execute as: Me
//    - Who has access: Anyone
// 7. Click Deploy → copy the Web App URL
// 8. Paste that URL into the website's "Sync GSheet" config
//
// The script uses a hidden master sheet called "_notes" to store
// (question_id → note) pairs, so your category sheets stay clean.
// ═══════════════════════════════════════════════════════════════

const NOTES_SHEET_NAME = '_notes';

function doGet(e) {
  const action = e.parameter.action;
  if (action === 'getNotes') {
    return ContentService
      .createTextOutput(JSON.stringify(getAllNotes()))
      .setMimeType(ContentService.MimeType.JSON);
  }
  return ContentService.createTextOutput('PE Reviewer API OK');
}

function doPost(e) {
  try {
    const data = JSON.parse(e.postData.contents);
    if (data.action === 'saveNote') {
      saveNote(data.id, data.text);
    } else if (data.action === 'saveAllNotes') {
      saveAllNotes(data.notes);
    }
    return ContentService.createTextOutput('OK');
  } catch(err) {
    return ContentService.createTextOutput('Error: ' + err.message);
  }
}

// ── Get or create the _notes sheet ──────────────────────────
function getNotesSheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(NOTES_SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(NOTES_SHEET_NAME);
    sheet.getRange('A1:B1').setValues([['question_id', 'note']]);
    sheet.hideSheet();
  }
  return sheet;
}

// ── Read all notes → { id: text } ───────────────────────────
function getAllNotes() {
  const sheet = getNotesSheet();
  const data = sheet.getDataRange().getValues();
  const notes = {};
  for (let i = 1; i < data.length; i++) {
    const id = data[i][0];
    const text = data[i][1];
    if (id && text) notes[String(id)] = String(text);
  }
  return { notes };
}

// ── Save a single note ───────────────────────────────────────
function saveNote(id, text) {
  const sheet = getNotesSheet();
  const data = sheet.getDataRange().getValues();
  // Find existing row
  for (let i = 1; i < data.length; i++) {
    if (String(data[i][0]) === String(id)) {
      sheet.getRange(i + 1, 2).setValue(text);
      updateCategorySheet(id, text);
      return;
    }
  }
  // New row
  sheet.appendRow([id, text]);
  updateCategorySheet(id, text);
}

// ── Save multiple notes at once ──────────────────────────────
function saveAllNotes(notesObj) {
  const sheet = getNotesSheet();
  const data = sheet.getDataRange().getValues();
  const existing = {};
  for (let i = 1; i < data.length; i++) {
    existing[String(data[i][0])] = i + 1; // rowIndex
  }
  for (const [id, text] of Object.entries(notesObj)) {
    if (existing[String(id)]) {
      sheet.getRange(existing[String(id)], 2).setValue(text);
    } else {
      sheet.appendRow([id, text]);
    }
    updateCategorySheet(id, text);
  }
}

// ── Also write note to Column E of the visible category sheet ─
// This keeps the downloadable spreadsheet in sync too.
function updateCategorySheet(qId, text) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheets = ss.getSheets().filter(s => s.getName() !== NOTES_SHEET_NAME);
  
  for (const sheet of sheets) {
    const lastRow = sheet.getLastRow();
    if (lastRow < 2) continue;
    // Column A = row number (1-indexed within that sheet), Column B = question text
    // We search Column A for the question's position (not the global id)
    // Instead, we embed the global ID by checking column B for matching question
    // Actually simpler: search all cells in col B for the question by id
    // The simplest approach: store q.id in col A of category sheets
    const colA = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
    for (let i = 0; i < colA.length; i++) {
      // col A stores sequential numbers (1,2,3...) per sheet, not global ids
      // We handle this by storing global id in a hidden col F if needed
      // For now we skip cross-sheet update — _notes sheet is the source of truth
    }
  }
  // Note: For full column-E sync on category sheets, you'd need to store
  // the global question ID in an extra column. The _notes sheet approach
  // is simpler and works reliably with the website.
}

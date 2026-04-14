// storage.js
const NOTES_KEY  = 'pe_notes';
const READ_KEY   = 'pe_read';
const CONFIG_KEY = 'pe_config';

/* ── Notes ──────────────────────────────────── */
function getNotes() { try { return JSON.parse(localStorage.getItem(NOTES_KEY)||'{}'); } catch { return {}; } }
function getNote(id) { return getNotes()[id] || ''; }
function saveNote(id, text) {
  const notes = getNotes();
  notes[id] = text;
  localStorage.setItem(NOTES_KEY, JSON.stringify(notes));
  const q = QUESTIONS.find(q => q.id === id);
  if (q) q.explanation = text;
  scheduleSyncNote(id, text);
}

/* ── Read markers ────────────────────────────── */
function getReadSet() { try { return new Set(JSON.parse(localStorage.getItem(READ_KEY)||'[]')); } catch { return new Set(); } }
function isRead(id) { return getReadSet().has(id); }
function markRead(id) {
  const s = getReadSet(); s.add(id);
  localStorage.setItem(READ_KEY, JSON.stringify([...s]));
}
function unmarkRead(id) {
  const s = getReadSet(); s.delete(id);
  localStorage.setItem(READ_KEY, JSON.stringify([...s]));
}

/* ── Config ──────────────────────────────────── */
function getConfig() { try { return JSON.parse(localStorage.getItem(CONFIG_KEY)||'{}'); } catch { return {}; } }
function saveConfig() {
  const url = document.getElementById('gsheetUrl').value.trim();
  if (!url) return;
  const cfg = getConfig(); cfg.gsheetUrl = url;
  localStorage.setItem(CONFIG_KEY, JSON.stringify(cfg));
  closeConfig();
  showToast('Google Sheet connected!', 'success');
  pushAllNotes();
}
function closeConfig() { const el = document.getElementById('configOverlay'); if (el) el.style.display = 'none'; }
function openConfig() {
  const el = document.getElementById('configOverlay'); if (!el) return;
  const cfg = getConfig(), inp = document.getElementById('gsheetUrl');
  if (inp && cfg.gsheetUrl) inp.value = cfg.gsheetUrl;
  el.style.display = 'flex';
}

/* ── Sync ────────────────────────────────────── */
let syncTimer = null;
function scheduleSyncNote(id, text) { clearTimeout(syncTimer); syncTimer = setTimeout(() => syncNote(id, text), 1600); }
async function syncNote(id, text) {
  const cfg = getConfig(); if (!cfg.gsheetUrl) return;
  const btn = document.getElementById('syncBtn'); if (btn) btn.classList.add('syncing');
  try {
    await fetch(cfg.gsheetUrl, { method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({action:'saveNote',id,text}), mode:'no-cors' });
    showToast('Note saved to Google Sheet ✓', 'success');
  } catch { showToast('Could not reach Google Sheet', 'error'); }
  finally { if (btn) btn.classList.remove('syncing'); }
}
async function pushAllNotes() {
  const cfg = getConfig(); if (!cfg.gsheetUrl) return;
  const notes = getNotes(); const entries = Object.entries(notes).filter(([,v])=>v);
  if (!entries.length) return;
  const btn = document.getElementById('syncBtn'); if (btn) btn.classList.add('syncing');
  try {
    await fetch(cfg.gsheetUrl, { method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({action:'saveAllNotes',notes:Object.fromEntries(entries)}), mode:'no-cors' });
    showToast(`Pushed ${entries.length} notes to Google Sheet`, 'success');
  } catch { showToast('Sync failed — check your GSheet URL', 'error'); }
  finally { if (btn) btn.classList.remove('syncing'); }
}
async function pullNotesFromSheet() {
  const cfg = getConfig(); if (!cfg.gsheetUrl) { openConfig(); return; }
  const btn = document.getElementById('syncBtn'); if (btn) btn.classList.add('syncing');
  try {
    const resp = await fetch(cfg.gsheetUrl + '?action=getNotes');
    if (!resp.ok) throw new Error();
    const data = await resp.json();
    if (data && data.notes) {
      const merged = { ...getNotes(), ...data.notes };
      localStorage.setItem(NOTES_KEY, JSON.stringify(merged));
      QUESTIONS.forEach(q => { if (merged[q.id]) q.explanation = merged[q.id]; });
      showToast(`Pulled ${Object.keys(data.notes).length} notes`, 'success');
      if (typeof renderQuestions === 'function') renderQuestions();
      if (typeof updateStats === 'function') updateStats();
    }
  } catch { showToast('Could not pull notes — check URL', 'error'); }
  finally { if (btn) btn.classList.remove('syncing'); }
}
function manualSync() {
  const cfg = getConfig();
  if (!cfg.gsheetUrl) { openConfig(); return; }
  pullNotesFromSheet();
}

/* ── Init: load saved notes & read state ─────── */
(function init() {
  const notes = getNotes();
  QUESTIONS.forEach(q => { if (notes[q.id]) q.explanation = notes[q.id]; });
})();

/* ── Toast ────────────────────────────────────── */
let toastTimer = null;
function showToast(msg, type='') {
  const el = document.getElementById('toast'); if (!el) return;
  el.textContent = msg; el.className = 'toast show ' + type;
  clearTimeout(toastTimer); toastTimer = setTimeout(() => { el.className='toast'; }, 3000);
}

// app.js

const CAT_COLORS = {
  'Planning & Scheduling':                  '#B5C4D8',
  'Cost Control & Contract Management':     '#B8D0C0',
  'Quantity Surveying & Estimating':        '#D4C4D8',
  'Materials & Quality Control':            '#D8C8A8',
  'Highway Engineering & Structures':       '#D8B8B5',
  'Surveying':                              '#B8D4C8',
  'DPWH Rules, Procurement & Site Safety':  '#C8C4BC',
  'General / Uncategorized':               '#D0CDCA',
};
const CAT_TEXT = {
  'Planning & Scheduling':                  '#6B88A4',
  'Cost Control & Contract Management':     '#5E9070',
  'Quantity Surveying & Estimating':        '#8A6FA0',
  'Materials & Quality Control':            '#9A7E48',
  'Highway Engineering & Structures':       '#A06060',
  'Surveying':                              '#4A8E7A',
  'DPWH Rules, Procurement & Site Safety':  '#706C64',
  'General / Uncategorized':               '#7A7672',
};

const CATEGORIES = [...new Set(QUESTIONS.map(q => q.category))].sort();

let activeCategory = 'all';
let searchQuery    = '';
let sortMode       = 'default';
let filterMode     = null; // 'notes' | 'read' | null
let expandedIds    = new Set();

/* ── SIDEBAR ─────────────────────────────────── */
function buildSidebar() {
  const list = document.getElementById('catList');
  let html = `<div class="cat-item active" onclick="selectCat('all',this)">
    <span class="cat-dot" style="background:#B5C4D8"></span>
    <span class="cat-label">All Questions</span>
    <span class="cat-count">${QUESTIONS.length}</span>
  </div>`;
  CATEGORIES.forEach(cat => {
    const cnt = QUESTIONS.filter(q => q.category === cat).length;
    const c = CAT_COLORS[cat] || '#D0CDCA';
    html += `<div class="cat-item" onclick="selectCat(${JSON.stringify(cat)},this)">
      <span class="cat-dot" style="background:${c}"></span>
      <span class="cat-label">${cat}</span>
      <span class="cat-count">${cnt}</span>
    </div>`;
  });
  list.innerHTML = html;
}

function selectCat(cat, el) {
  activeCategory = cat;
  searchQuery = '';
  filterMode = null;
  document.getElementById('searchInput').value = '';
  document.getElementById('clearSearch').style.display = 'none';
  document.querySelectorAll('.cat-item').forEach(e => e.classList.remove('active'));
  el.classList.add('active');
  document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
  expandedIds.clear();
  renderQuestions();
  closeSidebar();
}

/* ── SEARCH ──────────────────────────────────── */
function handleSearch(val) {
  searchQuery = val.toLowerCase().trim();
  document.getElementById('clearSearch').style.display = val ? 'block' : 'none';
  if (searchQuery) { activeCategory = 'all'; document.querySelectorAll('.cat-item').forEach(e => e.classList.remove('active')); }
  expandedIds.clear();
  renderQuestions();
}
function clearSearch() {
  searchQuery = '';
  document.getElementById('searchInput').value = '';
  document.getElementById('clearSearch').style.display = 'none';
  renderQuestions();
}

/* ── FILTER / SORT ────────────────────────────── */
function toggleFilter(mode) {
  filterMode = filterMode === mode ? null : mode;
  document.getElementById('filterNotes').classList.toggle('active', filterMode === 'notes');
  document.getElementById('filterRead').classList.toggle('active', filterMode === 'read');
  expandedIds.clear();
  renderQuestions();
}
function handleSort(val) { sortMode = val; renderQuestions(); }

function filteredQuestions() {
  let qs = [...QUESTIONS];
  if (activeCategory !== 'all') qs = qs.filter(q => q.category === activeCategory);
  if (searchQuery) qs = qs.filter(q =>
    q.question.toLowerCase().includes(searchQuery) ||
    (q.choices || []).join(' ').toLowerCase().includes(searchQuery) ||
    (q.answer || '').toLowerCase().includes(searchQuery) ||
    (q.explanation || '').toLowerCase().includes(searchQuery)
  );
  if (filterMode === 'notes') qs = qs.filter(q => q.explanation && q.explanation.trim());
  if (filterMode === 'read') qs = qs.filter(q => isRead(q.id));
  if (sortMode === 'unread')  qs = qs.sort((a,b) => (isRead(b.id)?1:0)-(isRead(a.id)?1:0));
  if (sortMode === 'unnoted') qs = qs.sort((a,b) => (b.explanation?1:0)-(a.explanation?1:0));
  if (sortMode === 'noted')   qs = qs.sort((a,b) => (a.explanation?0:1)-(b.explanation?0:1));
  return qs;
}

/* ── RENDER ───────────────────────────────────── */
function renderQuestions() {
  const qs = filteredQuestions();
  const list = document.getElementById('questionList');
  const empty = document.getElementById('emptyState');
  document.getElementById('panelTitle').textContent = activeCategory === 'all' ? 'All Questions' : activeCategory;
  document.getElementById('panelSub').textContent = `${qs.length} question${qs.length!==1?'s':''}`;
  updateStats();
  if (!qs.length) { list.innerHTML=''; empty.style.display='block'; return; }
  empty.style.display = 'none';
  list.innerHTML = qs.map(q => buildCard(q)).join('');
}

function buildCard(q) {
  const note    = q.explanation || '';
  const hasNote = !!note.trim();
  const read    = isRead(q.id);
  const isExp   = expandedIds.has(q.id);
  const catC    = CAT_COLORS[q.category] || '#D0CDCA';
  const catT    = CAT_TEXT[q.category] || '#7A7672';

  const choicesHtml = (q.choices || []).map(c => {
    const ltr = (c.trim()[0] || '').toLowerCase();
    return `<button class="choice-btn" data-ltr="${ltr}" data-qid="${q.id}" onclick="handleChoice(this,${q.id})" ontouchend="handleChoice(this,${q.id})">
      <span class="choice-ltr">${ltr.toUpperCase()}</span>
      <span>${esc(c.replace(/^[a-dA-D]\.\s*/,''))}</span>
    </button>`;
  }).join('');

  const metaBadges = [
    `<span class="cat-pill" style="background:${catC}22;color:${catT}">${q.category}</span>`,
    hasNote ? `<span class="note-badge"><svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M12 20h9M16.5 3.5a2.121 2.121 0 013 3L7 19l-4 1 1-4L16.5 3.5z"/></svg> notes</span>` : '',
    read ? `<span class="read-badge"><svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="20 6 9 17 4 12"/></svg> read</span>` : '',
  ].join('');

  return `<div class="q-card${hasNote?' has-note':''}${read?' is-read':''}${isExp?' expanded':''}" id="qcard-${q.id}">
    <div class="q-card-top" onclick="toggleExpand(${q.id})">
      <div class="q-num-badge">${q.id}</div>
      <div class="q-body">
        <div class="q-text">${esc(q.question)}</div>
        <div class="q-meta">${metaBadges}</div>
      </div>
      <svg class="q-chevron" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="m9 18 6-6-6-6"/></svg>
    </div>
    <div class="q-expand" id="qexp-${q.id}">
      <div class="q-expand-inner">
        <div class="divider"></div>
        <div class="choices-list" id="qchoices-${q.id}">${choicesHtml}</div>
        <button class="reveal-btn" id="qreveal-${q.id}" onclick="revealAnswer(${q.id})">Tap to reveal answer</button>
        <div class="answer-bar" id="qanswer-${q.id}">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" style="flex-shrink:0;margin-top:1px"><polyline points="20 6 9 17 4 12"/></svg>
          <span>${esc(q.answer)}</span>
        </div>
        <div class="inline-note">
          <div class="inline-note-label">
            <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M12 20h9M16.5 3.5a2.121 2.121 0 013 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>
            Notes / Explanation
          </div>
          <textarea class="note-textarea" id="qnote-${q.id}" placeholder="Add your notes or explanation here…">${esc(note)}</textarea>
          <div class="note-row">
            <button class="btn-save" onclick="saveNoteInline(${q.id})">Save note</button>
            <button class="mark-read-btn${read?' marked':''}" id="qreadbtn-${q.id}" onclick="toggleRead(${q.id})">
              ${read ? '✓ Marked as read' : 'Mark as read'}
            </button>
            <span class="save-status" id="qstatus-${q.id}"></span>
          </div>
        </div>
      </div>
    </div>
  </div>`;
}

/* ── EXPAND / COLLAPSE ────────────────────────── */
function toggleExpand(id) {
  const card = document.getElementById(`qcard-${id}`);
  if (!card) return;
  if (expandedIds.has(id)) {
    expandedIds.delete(id);
    card.classList.remove('expanded');
  } else {
    expandedIds.add(id);
    card.classList.add('expanded');
  }
}

/* ── REVEAL ANSWER ────────────────────────────── */
function revealAnswer(id) {
  const q = QUESTIONS.find(q => q.id === id);
  if (!q) return;
  const ansLetter = q.answerLetter || (q.answer.trim()[0] || '').toLowerCase();
  // Highlight correct choice
  const choicesEl = document.getElementById(`qchoices-${id}`);
  if (choicesEl) {
    choicesEl.querySelectorAll('.choice-btn').forEach(btn => {
      btn.disabled = true;
      if (btn.dataset.ltr === ansLetter) btn.classList.add('correct');
    });
  }
  // Show answer bar
  const bar = document.getElementById(`qanswer-${id}`);
  if (bar) bar.classList.add('show');
  // Hide reveal btn
  const btn = document.getElementById(`qreveal-${id}`);
  if (btn) btn.style.display = 'none';
  // Mark as read automatically
  if (!isRead(id)) { markRead(id); refreshCardMeta(id); }
}

/* ── CHOICE CLICK (optional quiz-style inline) ── */
function handleChoice(btn, id) {
  const q = QUESTIONS.find(q => q.id === id);
  if (!q || btn.disabled) return;
  const ansLetter = q.answerLetter || (q.answer.trim()[0] || '').toLowerCase();
  const chosen = btn.dataset.ltr;
  const isRight = chosen === ansLetter;
  // Disable all
  const choicesEl = document.getElementById(`qchoices-${id}`);
  if (choicesEl) choicesEl.querySelectorAll('.choice-btn').forEach(b => {
    b.disabled = true;
    if (b.dataset.ltr === ansLetter) b.classList.add('correct');
    else if (b.dataset.ltr === chosen && !isRight) b.classList.add('wrong-pick');
  });
  const bar = document.getElementById(`qanswer-${id}`);
  if (bar) bar.classList.add('show');
  const rbtn = document.getElementById(`qreveal-${id}`);
  if (rbtn) rbtn.style.display = 'none';
  if (!isRead(id)) { markRead(id); refreshCardMeta(id); }
}

/* ── NOTES ────────────────────────────────────── */
function saveNoteInline(id) {
  const ta = document.getElementById(`qnote-${id}`);
  if (!ta) return;
  const val = ta.value;
  saveNote(id, val);
  const status = document.getElementById(`qstatus-${id}`);
  if (status) { status.textContent = 'Saved ✓'; setTimeout(() => { status.textContent = ''; }, 2000); }
  refreshCardMeta(id);
}

/* ── READ MARKERS ─────────────────────────────── */
function toggleRead(id) {
  if (isRead(id)) unmarkRead(id); else markRead(id);
  refreshCardMeta(id);
  updateStats();
}

function refreshCardMeta(id) {
  const q = QUESTIONS.find(q => q.id === id);
  if (!q) return;
  const note  = q.explanation || '';
  const hasNote = !!note.trim();
  const read  = isRead(id);
  const card  = document.getElementById(`qcard-${id}`);
  if (!card) return;
  card.classList.toggle('has-note', hasNote);
  card.classList.toggle('is-read', read);
  // Update badge
  const badge = card.querySelector('.q-num-badge');
  if (badge) {
    badge.style.background = hasNote ? 'rgba(139,170,184,.18)' : read ? 'rgba(123,174,140,.15)' : '';
    badge.style.color = hasNote ? 'var(--accent)' : read ? 'var(--correct)' : '';
  }
  // Update meta badges
  const metaEl = card.querySelector('.q-meta');
  if (metaEl) {
    const catC = CAT_COLORS[q.category] || '#D0CDCA';
    const catT = CAT_TEXT[q.category] || '#7A7672';
    metaEl.innerHTML = [
      `<span class="cat-pill" style="background:${catC}22;color:${catT}">${q.category}</span>`,
      hasNote ? `<span class="note-badge"><svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M12 20h9M16.5 3.5a2.121 2.121 0 013 3L7 19l-4 1 1-4L16.5 3.5z"/></svg> notes</span>` : '',
      read ? `<span class="read-badge"><svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="20 6 9 17 4 12"/></svg> read</span>` : '',
    ].join('');
  }
  // Update mark-read btn
  const readBtn = document.getElementById(`qreadbtn-${id}`);
  if (readBtn) {
    readBtn.className = 'mark-read-btn' + (read ? ' marked' : '');
    readBtn.textContent = read ? '✓ Marked as read' : 'Mark as read';
  }
  updateStats();
}

/* ── STATS ────────────────────────────────────── */
function updateStats() {
  const withNotes = QUESTIONS.filter(q => q.explanation && q.explanation.trim()).length;
  const readCount = QUESTIONS.filter(q => isRead(q.id)).length;
  const el1 = document.getElementById('notesCount'), el2 = document.getElementById('readCount'), el3 = document.getElementById('progressFill');
  if (el1) el1.textContent = withNotes;
  if (el2) el2.textContent = readCount;
  if (el3) el3.style.width = Math.round((withNotes/QUESTIONS.length)*100) + '%';
}

/* ── MOBILE SIDEBAR ───────────────────────────── */
function toggleSidebar() {
  const s = document.getElementById('sidebar'), o = document.getElementById('sidebarOverlay');
  const open = s.classList.toggle('mobile-open');
  o.style.display = open ? 'block' : 'none';
}
function closeSidebar() {
  document.getElementById('sidebar').classList.remove('mobile-open');
  document.getElementById('sidebarOverlay').style.display = 'none';
}

/* ── UTILS ────────────────────────────────────── */
function esc(str) {
  return (str||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

/* ── INIT ─────────────────────────────────────── */
buildSidebar();
renderQuestions();
updateStats();
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeSidebar(); });

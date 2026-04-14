// flashcards.js
const CATEGORIES = [...new Set(QUESTIONS.map(q => q.category))].sort();
let deck=[], deckIndex=0, flipped=false;

function initFC() {
  const sel = document.getElementById('fcCategory');
  CATEGORIES.forEach(cat => {
    const cnt = QUESTIONS.filter(q => q.category === cat).length;
    const opt = document.createElement('option');
    opt.value=cat; opt.textContent=`${cat} (${cnt})`; sel.appendChild(opt);
  });
  loadDeck();
}
function loadDeck() {
  const cat = document.getElementById('fcCategory').value;
  deck = cat==='all' ? [...QUESTIONS] : QUESTIONS.filter(q => q.category === cat);
  for (let i=deck.length-1;i>0;i--) { const j=Math.floor(Math.random()*(i+1)); [deck[i],deck[j]]=[deck[j],deck[i]]; }
  deckIndex=0; renderCard();
}
function renderCard() {
  if (!deck.length) return;
  const q = deck[deckIndex];
  flipped=false;
  document.getElementById('fcCard').classList.remove('flipped');
  document.getElementById('fcQuestion').textContent = q.question;
  document.getElementById('fcAnswer').textContent = q.answer;
  document.getElementById('fcCatBadge').textContent = q.category;
  const note = getNote(q.id);
  const expEl = document.getElementById('fcExplanation');
  expEl.textContent = note || ''; expEl.style.display = note ? 'block' : 'none';
  const ta = document.getElementById('fcNoteInput');
  if (ta) ta.value = note;
  document.getElementById('fcCounter').textContent = `${deckIndex+1} / ${deck.length}`;
  const pct = deck.length>1 ? (deckIndex/(deck.length-1))*100 : 100;
  document.getElementById('fcProgressFill').style.width = pct+'%';
}
function flipCard() {
  flipped=!flipped;
  document.getElementById('fcCard').classList.toggle('flipped', flipped);
}
function nextCard() { saveNoteFromFC(); deckIndex=(deckIndex+1)%deck.length; renderCard(); }
function prevCard() { saveNoteFromFC(); deckIndex=(deckIndex-1+deck.length)%deck.length; renderCard(); }
function saveNoteFromFC() {
  if (!deck.length) return;
  const q = deck[deckIndex];
  const ta = document.getElementById('fcNoteInput'); if (!ta) return;
  const val = ta.value.trim();
  if (val !== getNote(q.id)) {
    saveNote(q.id, val);
    const expEl = document.getElementById('fcExplanation');
    expEl.textContent = val; expEl.style.display = val ? 'block' : 'none';
    showToast('Note saved ✓', 'success');
  }
}
function rateCard(rating) {
  if (!deck.length) return;
  const q = deck.splice(deckIndex, 1)[0];
  const insertAt = rating==='hard' ? Math.min(deckIndex+3, deck.length) :
                   rating==='easy' ? deck.length :
                   Math.min(deckIndex+Math.floor(deck.length/3), deck.length);
  deck.splice(insertAt, 0, q);
  if (deckIndex>=deck.length) deckIndex=0;
  const msgs = { hard:'Card moved forward — you\'ll see it again soon', ok:'Scheduled for later in the deck', easy:'Got it! Moved to the end' };
  showToast(msgs[rating]);
  renderCard();
}
document.addEventListener('keydown', e => {
  if (['INPUT','TEXTAREA','SELECT'].includes(e.target.tagName)) return;
  if (e.key==='ArrowRight'||e.key==='ArrowDown') nextCard();
  if (e.key==='ArrowLeft'||e.key==='ArrowUp') prevCard();
  if (e.key===' '||e.key==='Enter') { e.preventDefault(); flipCard(); }
});
initFC();

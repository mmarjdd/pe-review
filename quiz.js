// quiz.js
const CATEGORIES = [...new Set(QUESTIONS.map(q => q.category))].sort();
let quizState = { questions:[], current:0, score:0, answered:0, wrong:[], category:'all' };

function initSetup() {
  const sel = document.getElementById('quizCategory');
  CATEGORIES.forEach(cat => {
    const cnt = QUESTIONS.filter(q => q.category === cat).length;
    const opt = document.createElement('option');
    opt.value = cat; opt.textContent = `${cat} (${cnt})`;
    sel.appendChild(opt);
  });
}
function setPill(el, groupId) {
  document.querySelectorAll(`#${groupId} .pill`).forEach(p => p.classList.remove('active'));
  el.classList.add('active');
}
function getActivePill(groupId) {
  const el = document.querySelector(`#${groupId} .pill.active`);
  return el ? el.dataset.val : null;
}
function startQuiz() {
  const cat = document.getElementById('quizCategory').value;
  const countVal = getActivePill('qCountGroup');
  const order = getActivePill('qOrderGroup');
  let pool = cat === 'all' ? QUESTIONS : QUESTIONS.filter(q => q.category === cat);
  if (order === 'random') pool = shuffle([...pool]);
  const count = countVal === 'all' ? pool.length : Math.min(parseInt(countVal), pool.length);
  quizState = { questions: pool.slice(0, count), current:0, score:0, answered:0, wrong:[], category:cat };
  document.getElementById('quizSetup').style.display = 'none';
  document.getElementById('quizActive').style.display = 'block';
  renderQ();
}
function renderQ() {
  const { questions, current } = quizState;
  if (current >= questions.length) { showResults(); return; }
  const q = questions[current];
  document.getElementById('quizCounter').textContent = `Question ${current+1} of ${questions.length}`;
  document.getElementById('quizScore').textContent = `Score: ${quizState.score} / ${quizState.answered}`;
  document.getElementById('quizCatLabel').textContent = q.category;
  document.getElementById('progressFill').style.width = `${(current/questions.length)*100}%`;
  document.getElementById('quizQuestion').textContent = q.question;
  document.getElementById('quizChoices').innerHTML = (q.choices||[]).map(c =>
    `<button class="quiz-choice" data-letter="${(c.trim()[0]||'').toLowerCase()}" onclick="pickChoice(this,'${(c.trim()[0]||'').toLowerCase()}',${q.id})">${c}</button>`
  ).join('');
  document.getElementById('quizFeedback').style.display = 'none';
  document.getElementById('quizNoteArea').style.display = 'none';
  document.getElementById('nextBtn').style.display = 'none';
  document.getElementById('finishBtn').style.display = 'none';
  const ta = document.getElementById('quizNoteInput');
  if (ta) ta.value = getNote(q.id);
}
function pickChoice(el, letter, qid) {
  const q = QUESTIONS.find(q => q.id === qid); if (!q) return;
  const correct = q.answerLetter || (q.answer.trim()[0]||'').toLowerCase();
  const isRight = letter === correct;
  document.querySelectorAll('.quiz-choice').forEach(b => { b.onclick=null; b.style.cursor='default'; });
  document.querySelectorAll('.quiz-choice').forEach(b => {
    if (b.dataset.letter === correct) b.classList.add('correct');
    else if (b.dataset.letter === letter && !isRight) b.classList.add('wrong');
  });
  quizState.answered++;
  if (isRight) quizState.score++; else quizState.wrong.push(qid);
  document.getElementById('quizScore').textContent = `Score: ${quizState.score} / ${quizState.answered}`;
  const fb = document.getElementById('quizFeedback');
  fb.className = `quiz-feedback ${isRight?'correct':'wrong'}`;
  fb.textContent = isRight ? `✓ Correct! ${q.answer}` : `✗ Correct answer: ${q.answer}`;
  fb.style.display = 'block';
  document.getElementById('quizNoteArea').style.display = 'block';
  const isLast = quizState.current >= quizState.questions.length - 1;
  document.getElementById('nextBtn').style.display = isLast ? 'none' : 'inline-block';
  document.getElementById('finishBtn').style.display = isLast ? 'inline-block' : 'none';
  if (!isRead(qid)) markRead(qid);
}
function saveNoteFromQuiz() {
  const { questions, current } = quizState;
  if (current >= questions.length) return;
  const q = questions[current];
  const ta = document.getElementById('quizNoteInput');
  if (ta && ta.value.trim()) saveNote(q.id, ta.value);
}
function nextQuestion() { saveNoteFromQuiz(); quizState.current++; renderQ(); }
function skipQuestion() { quizState.current++; if (quizState.current >= quizState.questions.length) showResults(); else renderQ(); }
function showResults() {
  saveNoteFromQuiz();
  document.getElementById('quizActive').style.display = 'none';
  document.getElementById('quizResults').style.display = 'block';
  const { score, answered, wrong, questions } = quizState;
  const pct = answered > 0 ? Math.round((score/answered)*100) : 0;
  document.getElementById('resultsScore').textContent = `${pct}%`;
  document.getElementById('resultsLabel').textContent =
    pct >= 80 ? '🌿 Excellent! You are exam-ready.' :
    pct >= 60 ? '📖 Good effort — keep reviewing!' : '💪 Keep going — you\'ll get there!';
  document.getElementById('resultsBreakdown').innerHTML = [
    ['Questions attempted', answered, ''],
    ['Correct', score, 'green'],
    ['Wrong', wrong.length, 'red'],
    ['Skipped', questions.length - answered, ''],
    ['Score', `${score} / ${answered}`, ''],
  ].map(([l,v,c]) => `<div class="result-row"><span>${l}</span><span class="val ${c}">${v}</span></div>`).join('');
}
function restartQuiz() { document.getElementById('quizResults').style.display='none'; document.getElementById('quizSetup').style.display='block'; }
function reviewWrong() {
  const { wrong } = quizState;
  if (!wrong.length) { showToast('No wrong answers!'); return; }
  quizState.questions = QUESTIONS.filter(q => wrong.includes(q.id));
  quizState.current=0; quizState.score=0; quizState.answered=0; quizState.wrong=[];
  document.getElementById('quizResults').style.display='none';
  document.getElementById('quizActive').style.display='block';
  renderQ();
}
function shuffle(arr) {
  for (let i=arr.length-1;i>0;i--) { const j=Math.floor(Math.random()*(i+1)); [arr[i],arr[j]]=[arr[j],arr[i]]; }
  return arr;
}
initSetup();

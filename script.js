// Quiz engine
const QUESTIONS_PER_SESSION = 40;
const AUTO_ADVANCE_DELAY = 1200; // ms after answer

let allQuestions = [];
let sessionQuestions = [];
let currentIndex = 0;
let answers = []; // null = unanswered, true = correct, false = wrong
let sessionActive = false;

// ── Utilities ──────────────────────────────────────────────────────────────

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function pickRandom(arr, n) {
  return shuffle(arr).slice(0, n);
}

// ── Session Management ─────────────────────────────────────────────────────

function startNewSession() {
  const pool = allQuestions.length >= QUESTIONS_PER_SESSION
    ? pickRandom(allQuestions, QUESTIONS_PER_SESSION)
    : shuffle(allQuestions);

  // For each question, shuffle answer order but track correct answer
  sessionQuestions = pool.map(q => {
    const indices = shuffle(q.answers.map((_, i) => i));
    const shuffledAnswers = indices.map(i => q.answers[i]);
    const newCorrect = indices.indexOf(q.correct);
    return {
      question: q.question,
      answers: shuffledAnswers,
      correct: newCorrect,
      _originalIndices: indices
    };
  });

  currentIndex = 0;
  answers = new Array(sessionQuestions.length).fill(null);
  sessionActive = true;
  renderQuestion();
}

function restartCurrentSession() {
  // Re-shuffle answer order for each question
  sessionQuestions = sessionQuestions.map(q => {
    const indices = shuffle(q.answers.map((_, i) => i));
    const shuffledAnswers = indices.map(i => q.answers[i]);
    const newCorrect = indices.indexOf(q.correct);
    return { ...q, answers: shuffledAnswers, correct: newCorrect };
  });
  currentIndex = 0;
  answers = new Array(sessionQuestions.length).fill(null);
  renderQuestion();
}

// ── Rendering ──────────────────────────────────────────────────────────────

const app = document.getElementById('app');

function getStats() {
  const correct = answers.filter(a => a === true).length;
  const wrong = answers.filter(a => a === false).length;
  const unanswered = answers.filter(a => a === null).length;
  return { correct, wrong, unanswered };
}

function renderQuestion() {
  const q = sessionQuestions[currentIndex];
  const total = sessionQuestions.length;
  const { correct, wrong } = getStats();
  const progress = ((currentIndex) / total) * 100;
  const letters = ['A', 'B', 'C', 'D', 'E', 'F'];

  app.innerHTML = `
    <div class="quiz-header">
      <div class="quiz-title">📋 Таможенное дело — Тест</div>
      <div class="score-inline">
        <span class="s-correct">✓ ${correct}</span>
        <span class="s-wrong">✗ ${wrong}</span>
        <span class="s-skip">— ${answers.filter(a=>a===null).length}</span>
      </div>
    </div>

    <div class="progress-wrap">
      <div class="progress-bar" style="width: ${progress}%"></div>
    </div>

    <div class="counter">Вопрос ${currentIndex + 1} из ${total}</div>

    <div class="question-card" id="qcard">
      <div class="question-num">Вопрос ${currentIndex + 1}</div>
      <div class="question-text">${escHtml(q.question)}</div>
    </div>

    <div class="answers-list" id="answers-list">
      ${q.answers.map((ans, i) => `
        <button class="answer-btn" data-idx="${i}" onclick="handleAnswer(${i})">
          <span class="answer-letter">${letters[i]}</span>
          <span>${escHtml(ans)}</span>
        </button>
      `).join('')}
    </div>

    <div class="btn-row">
      <button class="btn btn-secondary" onclick="startNewSession()" title="Новый тест">
        🔄 Обновить тест
      </button>
      <button class="btn btn-secondary" onclick="restartCurrentSession()" title="Начать сначала">
        ↩ Начать сначала
      </button>
      <button class="btn btn-danger" onclick="finishTest()">
        🏁 Завершить тест
      </button>
    </div>
  `;
}

function handleAnswer(chosenIdx) {
  const q = sessionQuestions[currentIndex];
  const btns = document.querySelectorAll('.answer-btn');

  btns.forEach(b => b.disabled = true);

  const isCorrect = chosenIdx === q.correct;
  answers[currentIndex] = isCorrect;

  btns[chosenIdx].classList.add(isCorrect ? 'correct' : 'wrong');
  if (!isCorrect) {
    btns[q.correct].classList.add('correct');
  }

  // Auto-advance
  setTimeout(() => {
    if (currentIndex < sessionQuestions.length - 1) {
      currentIndex++;
      flashTransition();
      renderQuestion();
    } else {
      finishTest();
    }
  }, AUTO_ADVANCE_DELAY);
}

function flashTransition() {
  const el = document.createElement('div');
  el.className = 'next-flash';
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 500);
}

function finishTest() {
  const { correct, wrong, unanswered } = getStats();
  const total = sessionQuestions.length;
  const pct = Math.round((correct / total) * 100);
  const conicPct = (correct / total) * 360;

  app.innerHTML = `
    <div class="report-card">
      <div class="report-title">Результаты теста</div>
      <div class="report-subtitle">Вы ответили на ${total - unanswered} из ${total} вопросов</div>

      <div class="score-circle" style="--pct: ${conicPct}deg">
        <div class="score-pct">${pct}%</div>
      </div>

      <div class="report-stats">
        <div class="stat-box c-correct">
          <div class="stat-num">${correct}</div>
          <div class="stat-label">Правильных</div>
        </div>
        <div class="stat-box c-wrong">
          <div class="stat-num">${wrong}</div>
          <div class="stat-label">Неправильных</div>
        </div>
        <div class="stat-box c-skip">
          <div class="stat-num">${unanswered}</div>
          <div class="stat-label">Без ответа</div>
        </div>
      </div>

      <div class="report-btn-row">
        <button class="btn btn-primary" onclick="startNewSession()">
          🔄 Новый тест (40 вопросов)
        </button>
        <button class="btn btn-secondary" onclick="restartCurrentSession()">
          ↩ Пройти ещё раз
        </button>
      </div>
    </div>
  `;
}

function escHtml(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// ── Boot ───────────────────────────────────────────────────────────────────

fetch('questions.json')
  .then(r => r.json())
  .then(data => {
    allQuestions = data;
    startNewSession();
  })
  .catch(err => {
    app.innerHTML = `<div class="report-card"><div class="report-title">Ошибка загрузки</div><p style="color:var(--muted);margin-top:12px">Не удалось загрузить questions.json.<br>Убедитесь, что файлы открыты через сервер (не напрямую из файловой системы).</p></div>`;
    console.error(err);
  });

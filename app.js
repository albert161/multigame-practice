const STORAGE_KEY = "uri-multigame-progress";
const DAILY_GOAL = 10;

const packs = {
  easy: {
    label: "קליל 1-5",
    numbers: [1, 2, 3, 4, 5],
    factors: [1, 2, 3, 4, 5],
  },
  classic: {
    label: "כל הלוח",
    numbers: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
    factors: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
  },
  focus6: {
    label: "פוקוס 6-9",
    numbers: [6, 7, 8, 9],
    factors: [2, 3, 4, 5, 6, 7, 8, 9, 10],
  },
  champion: {
    label: "אלופה 10-12",
    numbers: [10, 11, 12],
    factors: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
  },
};

const badgeDefinitions = [
  {
    id: "starter",
    title: "זינוק ראשון",
    description: "3 תשובות נכונות",
    emoji: "🌟",
    unlocked: (state) => state.correctAnswers >= 3,
  },
  {
    id: "streak",
    title: "אלופת הרצף",
    description: "רצף של 5",
    emoji: "🔥",
    unlocked: (state) => state.bestStreak >= 5,
  },
  {
    id: "goal",
    title: "גיבורת היום",
    description: "השלמת מטרת היום",
    emoji: "🏆",
    unlocked: (state) => state.correctAnswers >= DAILY_GOAL,
  },
  {
    id: "star",
    title: "אוספת כוכבים",
    description: "12 כוכבים",
    emoji: "💫",
    unlocked: (state) => state.stars >= 12,
  },
];

const positiveMessages = [
  "אורי, איזה יופי. תשובה מצוינת.",
  "בול. את ממש חדה היום.",
  "נהדר. עוד כוכב בדרך אלייך.",
  "תשובה נכונה. ממשיכים בתנופה.",
  "מעולה. לוח הכפל מתחיל להרגיש קל.",
];

const streakMessages = [
  "וואו, איזה רצף. את טסה קדימה.",
  "אש. הרצף שלך מתחזק.",
  "איזה קצב. את לגמרי בשליטה.",
];

const retryMessages = [
  "כמעט. מנסות שוב בנחת.",
  "לא נורא, טעות אחת לא עוצרת אלופה.",
  "עוד רגע זה שלך. ממשיכים.",
];

const state = loadState();

const starsValue = document.querySelector("#starsValue");
const streakValue = document.querySelector("#streakValue");
const scoreValue = document.querySelector("#scoreValue");
const goalText = document.querySelector("#goalText");
const goalFill = document.querySelector("#goalFill");
const coachBubble = document.querySelector("#coachBubble");
const questionText = document.querySelector("#questionText");
const answersGrid = document.querySelector("#answersGrid");
const feedbackText = document.querySelector("#feedbackText");
const nextQuestionBtn = document.querySelector("#nextQuestionBtn");
const roundLabel = document.querySelector("#roundLabel");
const badgeList = document.querySelector("#badgeList");
const packSelector = document.querySelector("#packSelector");
const resetProgressBtn = document.querySelector("#resetProgressBtn");
const confettiLayer = document.querySelector("#confettiLayer");

let nextQuestionTimer = null;

function loadState() {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (!saved) {
    return defaultState();
  }

  try {
    const parsed = JSON.parse(saved);
    return {
      ...defaultState(),
      ...parsed,
    };
  } catch {
    return defaultState();
  }
}

function defaultState() {
  return {
    score: 0,
    stars: 0,
    streak: 0,
    bestStreak: 0,
    correctAnswers: 0,
    totalAnswers: 0,
    selectedPack: "easy",
    round: 1,
    currentQuestion: null,
    answered: false,
  };
}

function saveState() {
  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify({
      score: state.score,
      stars: state.stars,
      streak: state.streak,
      bestStreak: state.bestStreak,
      correctAnswers: state.correctAnswers,
      totalAnswers: state.totalAnswers,
      selectedPack: state.selectedPack,
      round: state.round,
    })
  );
}

function randomFrom(list) {
  return list[Math.floor(Math.random() * list.length)];
}

function uniqueOptions(correctAnswer) {
  const options = new Set([correctAnswer]);

  while (options.size < 4) {
    const drift = Math.floor(Math.random() * 9) - 4;
    const option = Math.max(1, correctAnswer + drift + Math.floor(Math.random() * 4));
    if (option !== correctAnswer) {
      options.add(option);
    }
  }

  return [...options].sort(() => Math.random() - 0.5);
}

function generateQuestion() {
  const pack = packs[state.selectedPack];
  const a = randomFrom(pack.numbers);
  const b = randomFrom(pack.factors);
  const correctAnswer = a * b;

  state.currentQuestion = {
    a,
    b,
    correctAnswer,
    options: uniqueOptions(correctAnswer),
  };
  state.answered = false;
}

function renderStats() {
  starsValue.textContent = String(state.stars);
  streakValue.textContent = String(state.streak);
  scoreValue.textContent = String(state.score);

  const progress = Math.min(100, (state.correctAnswers / DAILY_GOAL) * 100);
  goalText.textContent = `${state.correctAnswers} / ${DAILY_GOAL} תשובות נכונות`;
  goalFill.style.width = `${progress}%`;

  roundLabel.textContent = `סבב ${state.round} • ${packs[state.selectedPack].label}`;
}

function renderBadges() {
  badgeList.innerHTML = "";

  badgeDefinitions.forEach((badge) => {
    const unlocked = badge.unlocked(state);
    const badgeEl = document.createElement("div");
    badgeEl.className = `badge${unlocked ? "" : " locked"}`;
    badgeEl.innerHTML = `
      <span class="badge-emoji">${badge.emoji}</span>
      <div>
        <strong>${badge.title}</strong>
        <small>${unlocked ? "נפתח בהצלחה" : badge.description}</small>
      </div>
    `;
    badgeList.appendChild(badgeEl);
  });
}

function renderPackButtons() {
  [...packSelector.querySelectorAll(".chip")].forEach((button) => {
    button.classList.toggle("active", button.dataset.pack === state.selectedPack);
  });
}

function renderQuestion() {
  if (!state.currentQuestion) {
    generateQuestion();
  }

  const { a, b, options } = state.currentQuestion;
  questionText.textContent = `${a} × ${b}`;
  answersGrid.innerHTML = "";

  options.forEach((option) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "answer-btn";
    button.textContent = String(option);
    button.addEventListener("click", () => handleAnswer(option, button));
    answersGrid.appendChild(button);
  });
}

function setCoachMessage(message) {
  coachBubble.textContent = message;
}

function lockAnswers() {
  [...answersGrid.querySelectorAll(".answer-btn")].forEach((button) => {
    button.disabled = true;
  });
}

function revealCorrectAnswer() {
  [...answersGrid.querySelectorAll(".answer-btn")].forEach((button) => {
    if (Number(button.textContent) === state.currentQuestion.correctAnswer) {
      button.classList.add("correct");
    }
  });
}

function celebrate() {
  const colors = ["#ff7b54", "#ffd54f", "#55a9ff", "#5cc9b3", "#ff8ed6"];

  for (let i = 0; i < 18; i += 1) {
    const piece = document.createElement("span");
    piece.className = "confetti";
    piece.style.left = `${Math.random() * 100}%`;
    piece.style.background = randomFrom(colors);
    piece.style.setProperty("--drift", `${Math.random() * 220 - 110}px`);
    piece.style.animationDelay = `${Math.random() * 120}ms`;
    confettiLayer.appendChild(piece);
    setTimeout(() => piece.remove(), 1200);
  }
}

function handleAnswer(selectedOption, buttonEl) {
  if (state.answered || !state.currentQuestion) {
    return;
  }

  clearTimeout(nextQuestionTimer);
  state.answered = true;
  state.totalAnswers += 1;
  lockAnswers();

  if (selectedOption === state.currentQuestion.correctAnswer) {
    state.streak += 1;
    state.bestStreak = Math.max(state.bestStreak, state.streak);
    state.correctAnswers += 1;
    state.stars += 1;
    state.score += 10 + state.streak * 2;
    buttonEl.classList.add("correct");

    const message =
      state.streak > 0 && state.streak % 3 === 0
        ? randomFrom(streakMessages)
        : randomFrom(positiveMessages);

    feedbackText.textContent = message;
    setCoachMessage(message);
    celebrate();
  } else {
    state.streak = 0;
    buttonEl.classList.add("wrong");
    revealCorrectAnswer();

    const message = `${randomFrom(retryMessages)} התשובה היא ${state.currentQuestion.correctAnswer}.`;
    feedbackText.textContent = message;
    setCoachMessage(message);
  }

  renderStats();
  renderBadges();
  saveState();

  nextQuestionTimer = setTimeout(() => {
    nextQuestion();
  }, 1200);
}

function nextQuestion() {
  state.round += 1;
  generateQuestion();
  renderAll();
}

function resetProgress() {
  Object.assign(state, defaultState(), {
    selectedPack: state.selectedPack,
  });
  generateQuestion();
  feedbackText.textContent = "ההתקדמות אופסה. מתחילים מחדש עם אנרגיה טובה.";
  setCoachMessage("יוצאים למסע חדש. כל שאלה טובה לאימון.");
  saveState();
  renderAll();
}

function renderAll() {
  renderStats();
  renderBadges();
  renderPackButtons();
  renderQuestion();
}

packSelector.addEventListener("click", (event) => {
  const button = event.target.closest(".chip");
  if (!button) {
    return;
  }

  state.selectedPack = button.dataset.pack;
  state.round = 1;
  generateQuestion();
  feedbackText.textContent = `עברנו למסלול ${packs[state.selectedPack].label}.`;
  setCoachMessage("בחירה טובה. בואי נראה מה תפתרי עכשיו.");
  saveState();
  renderAll();
});

nextQuestionBtn.addEventListener("click", () => {
  clearTimeout(nextQuestionTimer);
  nextQuestion();
});

resetProgressBtn.addEventListener("click", () => {
  clearTimeout(nextQuestionTimer);
  resetProgress();
});

generateQuestion();
renderAll();

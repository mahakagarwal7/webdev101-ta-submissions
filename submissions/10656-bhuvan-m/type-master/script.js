const textDisplay = document.querySelector("#text-display");
const inputField = document.querySelector("#input-field");
const timerElement = document.querySelector("#timer");
const timeMode = document.querySelector("#time-mode");
const wpmElement = document.querySelector("#wpm");
const accuracyElement = document.querySelector("#accuracy");
const restartButton = document.querySelector("#restart-button");
const wordProgress = document.querySelector("#word-progress");
const progressFill = document.querySelector("#progress-fill");
const punctuationToggle = document.querySelector("#punctuation-toggle");
const numbersToggle = document.querySelector("#numbers-toggle");
const typingArea = document.querySelector("#typing-area");
const typingMessage = document.querySelector("#typing-message");

const characterCountElement = document.querySelector("#character-count");
const rawWpmElement = document.querySelector("#raw-wpm");
const netWpmElement = document.querySelector("#net-wpm");
const finalAccuracyElement = document.querySelector("#final-accuracy");
const correctCharactersElement = document.querySelector("#correct-characters");
const incorrectCharactersElement = document.querySelector(
  "#incorrect-characters",
);
const consistencyElement = document.querySelector("#consistency");
const resultStatus = document.querySelector("#result-status");

const themeToggle = document.querySelector("#theme-toggle");
const soundToggle = document.querySelector("#sound-toggle");
const personalBestElement = document.querySelector("#personal-best");

const words = [
  "function",
  "variable",
  "constant",
  "program",
  "computer",
  "keyboard",
  "browser",
  "website",
  "developer",
  "project",
  "software",
  "hardware",
  "internet",
  "database",
  "application",
  "language",
  "framework",
  "document",
  "element",
  "component",
  "design",
  "creative",
  "system",
  "network",
  "digital",
  "technology",
  "solution",
  "algorithm",
  "interface",
  "terminal",
  "javascript",
  "python",
  "frontend",
  "backend",
  "structure",
  "process",
  "method",
  "object",
  "array",
  "string",
];

const punctuationMarks = [".", ",", "!", "?", ";", ":"];

const INITIAL_WORD_COUNT = 25;
const WORDS_PER_BATCH = 20;
const GENERATE_AHEAD = 10;

const BEST_SCORE_KEY = "typemaster-personal-best";
const THEME_KEY = "typemaster-theme";

let characters = [];
let totalWordsGenerated = 0;

let timerDuration = Number(timeMode.value);
let timeLeft = timerDuration;

let timerInterval = null;
let testStarted = false;
let testFinished = false;

let startTime = null;
let elapsedSeconds = 0;

let consistencySamples = [];
let tabPressed = false;

let audioContext = null;

// ----------------------------------------
// PERSONAL BEST
// ----------------------------------------

function getPersonalBest() {
  const savedScore = Number(localStorage.getItem(BEST_SCORE_KEY));
  return Number.isFinite(savedScore) && savedScore > 0 ? savedScore : 0;
}

function displayPersonalBest() {
  personalBestElement.textContent = `${getPersonalBest()} WPM`;
}

function savePersonalBest(score) {
  const previousBest = getPersonalBest();

  if (score > previousBest) {
    localStorage.setItem(BEST_SCORE_KEY, String(score));
    displayPersonalBest();
    typingMessage.textContent = "New personal best! Great work!";
  }
}

// ----------------------------------------
// THEME SWITCHER
// ----------------------------------------

function applyTheme(theme) {
  const isLight = theme === "light";

  document.body.classList.toggle("light-theme", isLight);

  themeToggle.textContent = isLight ? "☾ Dark mode" : "☀ Light mode";

  localStorage.setItem(THEME_KEY, theme);
}

function initializeTheme() {
  const savedTheme = localStorage.getItem(THEME_KEY);
  applyTheme(savedTheme === "light" ? "light" : "dark");
}

themeToggle.addEventListener("click", () => {
  const isCurrentlyLight = document.body.classList.contains("light-theme");

  applyTheme(isCurrentlyLight ? "dark" : "light");
});

// ----------------------------------------
// SOUND EFFECTS
// ----------------------------------------

function playSound(type) {
  if (!soundToggle.checked) return;

  try {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;

    if (!AudioContextClass) return;

    if (!audioContext) {
      audioContext = new AudioContextClass();
    }

    if (audioContext.state === "suspended") {
      audioContext.resume();
    }

    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();

    const now = audioContext.currentTime;

    oscillator.type = "sine";

    if (type === "correct") {
      oscillator.frequency.setValueAtTime(700, now);
      oscillator.frequency.exponentialRampToValueAtTime(850, now + 0.04);
    } else if (type === "incorrect") {
      oscillator.frequency.setValueAtTime(180, now);
      oscillator.frequency.exponentialRampToValueAtTime(120, now + 0.07);
    } else {
      oscillator.frequency.setValueAtTime(520, now);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.06, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);

    oscillator.connect(gain);
    gain.connect(audioContext.destination);

    oscillator.start(now);
    oscillator.stop(now + 0.1);
  } catch (error) {
    console.warn("Sound could not be played:", error);
  }
}

// ----------------------------------------
// TEXT GENERATION
// ----------------------------------------

function getRandomWord() {
  let word = words[Math.floor(Math.random() * words.length)];

  if (numbersToggle.checked && Math.random() < 0.25) {
    word += Math.floor(Math.random() * 100);
  }

  if (punctuationToggle.checked && Math.random() < 0.3) {
    const mark =
      punctuationMarks[Math.floor(Math.random() * punctuationMarks.length)];

    word += mark;
  }

  return word;
}

function appendWords(count) {
  for (let i = 0; i < count; i++) {
    const word = getRandomWord();
    const wordElement = document.createElement("span");

    wordElement.classList.add("word");

    for (const character of word) {
      const letterElement = document.createElement("span");

      letterElement.classList.add("letter");
      letterElement.textContent = character;

      wordElement.appendChild(letterElement);
      characters.push(letterElement);
    }

    textDisplay.appendChild(wordElement);

    const spaceElement = document.createElement("span");

    spaceElement.classList.add("letter");
    spaceElement.textContent = " ";

    textDisplay.appendChild(spaceElement);
    characters.push(spaceElement);

    totalWordsGenerated++;
  }
}

function checkForMoreWords() {
  const typedLength = inputField.value.length;
  const remainingCharacters = characters.length - typedLength;

  if (remainingCharacters <= GENERATE_AHEAD) {
    appendWords(WORDS_PER_BATCH);
    updateLetterDetails(inputField.value);
  }
}

function generateText() {
  textDisplay.innerHTML = "";
  characters = [];
  totalWordsGenerated = 0;

  appendWords(INITIAL_WORD_COUNT);

  updateLetterDetails("");
  updateWordProgress();
}

// ----------------------------------------
// CHARACTER CHECKING
// ----------------------------------------

function updateLetterDetails(input) {
  characters.forEach((letter, index) => {
    letter.classList.remove("correct", "incorrect", "current");

    if (index < input.length) {
      if (input[index] === letter.textContent) {
        letter.classList.add("correct");
      } else {
        letter.classList.add("incorrect");
      }
    } else if (index === input.length && !testFinished) {
      letter.classList.add("current");
    }
  });

  const currentLetter = characters[input.length];

  if (currentLetter) {
    currentLetter.scrollIntoView({
      block: "nearest",
      behavior: "smooth",
    });
  }
}

function countCorrectCharacters(input) {
  let correct = 0;

  for (let i = 0; i < input.length; i++) {
    if (characters[i] && input[i] === characters[i].textContent) {
      correct++;
    }
  }

  return correct;
}

function countIncorrectCharacters(input) {
  let incorrect = 0;

  for (let i = 0; i < input.length; i++) {
    if (!characters[i] || input[i] !== characters[i].textContent) {
      incorrect++;
    }
  }

  return incorrect;
}

function calculateAccuracy(input) {
  if (input.length === 0) return 100;

  const correct = countCorrectCharacters(input);

  return Math.round((correct / input.length) * 100);
}

// ----------------------------------------
// PROGRESS AND LIVE STATISTICS
// ----------------------------------------

function updateWordProgress() {
  const input = inputField.value;

  const completedWords =
    input.trim().length === 0
      ? 0
      : input.trim().split(/\s+/).length - (input.endsWith(" ") ? 0 : 1);

  const displayedProgress = Math.max(0, completedWords);

  wordProgress.textContent = `${displayedProgress}/${totalWordsGenerated} words completed`;

  const percentage = Math.min(
    100,
    (displayedProgress / totalWordsGenerated) * 100,
  );

  progressFill.style.width = `${percentage}%`;
}

function updateLiveStats() {
  const input = inputField.value;
  const elapsedMinutes = Math.max(elapsedSeconds, 1) / 60;

  const correct = countCorrectCharacters(input);
  const accuracy = calculateAccuracy(input);

  const wpm = Math.round(correct / 5 / elapsedMinutes);

  wpmElement.textContent = wpm;
  accuracyElement.textContent = `${accuracy}%`;
  characterCountElement.textContent = input.length;
}

// ----------------------------------------
// TIMER
// ----------------------------------------

function startTimer() {
  if (testStarted || testFinished) return;

  testStarted = true;
  startTime = Date.now();

  typingMessage.textContent = "Test in progress...";

  timerInterval = setInterval(() => {
    elapsedSeconds = (Date.now() - startTime) / 1000;

    timeLeft = Math.max(0, timerDuration - Math.floor(elapsedSeconds));

    timerElement.textContent = timeLeft;

    updateLiveStats();

    const correct = countCorrectCharacters(inputField.value);

    const currentWpm = Math.round(
      correct / 5 / Math.max(elapsedSeconds / 60, 1 / 60),
    );

    consistencySamples.push(currentWpm);

    if (timeLeft <= 0) {
      finishTest();
    }
  }, 100);
}

// ----------------------------------------
// RESULTS
// ----------------------------------------

function calculateConsistency() {
  if (consistencySamples.length < 2) return 100;

  const average =
    consistencySamples.reduce((sum, value) => sum + value, 0) /
    consistencySamples.length;

  if (average === 0) return 100;

  const variance =
    consistencySamples.reduce(
      (sum, value) => sum + Math.pow(value - average, 2),
      0,
    ) / consistencySamples.length;

  const standardDeviation = Math.sqrt(variance);

  return Math.max(0, Math.round(100 - (standardDeviation / average) * 100));
}

function calculateResults() {
  const input = inputField.value;

  const correct = countCorrectCharacters(input);
  const incorrect = countIncorrectCharacters(input);
  const accuracy = calculateAccuracy(input);

  const minutes = Math.max(elapsedSeconds / 60, 1 / 60);

  const rawWpm = Math.round(input.length / 5 / minutes);
  const netWpm = Math.round(correct / 5 / minutes);

  const consistency = calculateConsistency();

  rawWpmElement.textContent = rawWpm;
  netWpmElement.textContent = netWpm;
  finalAccuracyElement.textContent = `${accuracy}%`;

  correctCharactersElement.textContent = correct;
  incorrectCharactersElement.textContent = incorrect;

  consistencyElement.textContent = `${consistency}%`;

  resultStatus.textContent = "Completed";

  savePersonalBest(netWpm);
}

function finishTest() {
  if (testFinished) return;

  testFinished = true;

  clearInterval(timerInterval);

  elapsedSeconds = Math.max(elapsedSeconds, 0);

  timerElement.textContent = "0";
  inputField.disabled = true;

  typingMessage.textContent = "Test completed!";
  resultStatus.textContent = "Completed";

  calculateResults();
  updateLiveStats();
  updateLetterDetails(inputField.value);
}

// ----------------------------------------
// RESET
// ----------------------------------------

function resetTest() {
  clearInterval(timerInterval);

  timerDuration = Number(timeMode.value);
  timeLeft = timerDuration;

  testStarted = false;
  testFinished = false;

  startTime = null;
  elapsedSeconds = 0;

  consistencySamples = [];

  timerElement.textContent = timeLeft;

  inputField.value = "";
  inputField.disabled = false;

  wpmElement.textContent = "0";
  accuracyElement.textContent = "100%";
  characterCountElement.textContent = "0";

  rawWpmElement.textContent = "0";
  netWpmElement.textContent = "0";
  finalAccuracyElement.textContent = "0%";

  correctCharactersElement.textContent = "0";
  incorrectCharactersElement.textContent = "0";
  consistencyElement.textContent = "0%";

  resultStatus.textContent = "Not started";
  typingMessage.textContent = "Start typing to begin the test";

  progressFill.style.width = "0%";

  generateText();

  typingArea.classList.remove("is-blurred");

  inputField.focus();
}

// ----------------------------------------
// INPUT EVENTS AND SOUND FEEDBACK
// ----------------------------------------

let previousInput = "";

inputField.addEventListener("input", () => {
  if (testFinished) return;

  const input = inputField.value;

  if (input.length > 0 && !testStarted) {
    startTimer();
  }

  // Play sound for newly entered characters.
  if (input.length > previousInput.length) {
    const newCharacterIndex = input.length - 1;
    const expectedCharacter = characters[newCharacterIndex];

    if (
      expectedCharacter &&
      input[newCharacterIndex] === expectedCharacter.textContent
    ) {
      playSound("correct");
    } else {
      playSound("incorrect");
    }
  }

  previousInput = input;

  checkForMoreWords();

  updateLetterDetails(input);
  updateWordProgress();
  updateLiveStats();
});

// ----------------------------------------
// BUTTONS AND SETTINGS
// ----------------------------------------

restartButton.addEventListener("click", () => {
  previousInput = "";
  resetTest();
});

timeMode.addEventListener("change", () => {
  previousInput = "";
  resetTest();
});

punctuationToggle.addEventListener("change", () => {
  previousInput = "";
  resetTest();
});

numbersToggle.addEventListener("change", () => {
  previousInput = "";
  resetTest();
});

// ----------------------------------------
// KEYBOARD SHORTCUTS
// ----------------------------------------

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    event.preventDefault();
    tabPressed = false;
    previousInput = "";
    resetTest();
    return;
  }

  if (event.key === "Tab") {
    event.preventDefault();
    tabPressed = true;
    return;
  }

  if (event.key === "Enter" && tabPressed) {
    event.preventDefault();
    tabPressed = false;
    previousInput = "";
    resetTest();
    return;
  }

  if (
    event.key !== "Shift" &&
    event.key !== "Control" &&
    event.key !== "Alt" &&
    event.key !== "Meta"
  ) {
    tabPressed = false;
  }
});

// ----------------------------------------
// FOCUS AND BLUR EFFECTS
// ----------------------------------------

inputField.addEventListener("focus", () => {
  typingArea.classList.remove("is-blurred");
});

inputField.addEventListener("blur", () => {
  typingArea.classList.add("is-blurred");
});

// ----------------------------------------
// INITIAL SETUP
// ----------------------------------------

document.addEventListener("DOMContentLoaded", () => {
  initializeTheme();
  displayPersonalBest();
  resetTest();
});

// ─── Константы ───────────────────────────────────────────────
const EMOJIS = ['🐶', '🐱', '🐸', '🐼', '🦊', '🐯', '🐨', '🦁', '🐮', '🐺'];
const TOTAL_PAIRS = EMOJIS.length; // 10
const STORAGE_KEY = 'memoryCards_records';

// ─── Состояние игры ───────────────────────────────────────────
const state = {
    cards: [],
    firstCard: null,
    secondCard: null,
    moves: 0,
    score: 0,
    seconds: 0,
    timerInterval: null,
    isLocked: false,
    matchedPairs: 0,
};

// ─── Утилиты ─────────────────────────────────────────────────

/** Перемешать массив (Fisher-Yates) */
function shuffle(arr) {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
}

/** Форматировать секунды → MM:SS */
function formatTime(secs) {
    const m = String(Math.floor(secs / 60)).padStart(2, '0');
    const s = String(secs % 60).padStart(2, '0');
    return `${m}:${s}`;
}

/** Получить DOM-элемент карточки по id */
function cardEl(id) {
    return document.querySelector(`.card[data-id="${id}"]`);
}

// ─── Навигация между экранами ─────────────────────────────────
function showScreen(id) {
    document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
    document.getElementById(id).classList.add('active');
}

// ─── Таймер ───────────────────────────────────────────────────
function startTimer() {
    stopTimer();
    state.timerInterval = setInterval(() => {
        state.seconds++;
        document.getElementById('timer').textContent = formatTime(state.seconds);
    }, 1000);
}

function stopTimer() {
    if (state.timerInterval) {
        clearInterval(state.timerInterval);
        state.timerInterval = null;
    }
}

// ─── Инициализация игры ───────────────────────────────────────
function initGame() {
    stopTimer();

    // Сброс состояния
    Object.assign(state, {
        cards: [],
        firstCard: null,
        secondCard: null,
        moves: 0,
        score: 0,
        seconds: 0,
        timerInterval: null,
        isLocked: false,
        matchedPairs: 0,
    });

    // Сброс HUD
    document.getElementById('timer').textContent = '00:00';
    document.getElementById('score').textContent  = '0';
    document.getElementById('moves').textContent  = '0';

    // Создаём 20 карточек (10 пар)
    const pairs = shuffle([...EMOJIS, ...EMOJIS]);
    state.cards = pairs.map((emoji, i) => ({
        id: i,
        emoji,
        isFlipped: false,
        isMatched: false,
    }));

    renderBoard();
    showScreen('screen-game');
}

// ─── Отрисовка поля ───────────────────────────────────────────
function renderBoard() {
    const board = document.getElementById('board');
    board.innerHTML = '';

    state.cards.forEach(card => {
        const el = document.createElement('div');
        el.className = 'card';
        el.dataset.id = card.id;
        el.innerHTML = `
            <div class="card-inner">
                <div class="card-face card-back">?</div>
                <div class="card-face card-front">${card.emoji}</div>
            </div>`;
        el.addEventListener('click', () => onCardClick(card.id));
        board.appendChild(el);
    });
}

// ─── Клик по карточке ─────────────────────────────────────────
function onCardClick(id) {
    if (state.isLocked) return;

    const card = state.cards[id];
    if (card.isFlipped || card.isMatched) return;

    // Первый ход запускает таймер
    if (!state.firstCard && !state.timerInterval) {
        startTimer();
    }

    // Перевернуть карточку
    card.isFlipped = true;
    cardEl(id).classList.add('flipped');

    if (!state.firstCard) {
        // Первая карточка — запоминаем и ждём
        state.firstCard = card;
        return;
    }

    // Вторая карточка — проверяем совпадение
    state.secondCard = card;
    state.moves++;
    document.getElementById('moves').textContent = state.moves;

    checkMatch();
}

// ─── Проверка пары ────────────────────────────────────────────
function checkMatch() {
    if (state.firstCard.emoji === state.secondCard.emoji) {
        handleMatch();
    } else {
        handleMismatch();
    }
}

/** Пара найдена */
function handleMatch() {
    const { firstCard, secondCard } = state;

    state.score += 100;
    document.getElementById('score').textContent = state.score;

    const el1 = cardEl(firstCard.id);
    const el2 = cardEl(secondCard.id);
    el1.classList.add('matched');
    el2.classList.add('matched');

    firstCard.isMatched  = true;
    secondCard.isMatched = true;
    state.matchedPairs++;

    resetTurn();

    if (state.matchedPairs === TOTAL_PAIRS) {
        setTimeout(handleWin, 600);
    }
}

/** Пара не найдена */
function handleMismatch() {
    const { firstCard, secondCard } = state;

    state.score = Math.max(0, state.score - 10);
    document.getElementById('score').textContent = state.score;

    state.isLocked = true;

    const el1 = cardEl(firstCard.id);
    const el2 = cardEl(secondCard.id);
    el1.classList.add('shake');
    el2.classList.add('shake');

    setTimeout(() => {
        // Убрать анимацию и перевернуть обратно
        el1.classList.remove('flipped', 'shake');
        el2.classList.remove('flipped', 'shake');
        firstCard.isFlipped  = false;
        secondCard.isFlipped = false;
        resetTurn();
        state.isLocked = false;
    }, 1000);
}

function resetTurn() {
    state.firstCard  = null;
    state.secondCard = null;
}

// ─── Победа ───────────────────────────────────────────────────
function handleWin() {
    stopTimer();

    // Бонус за скорость
    let bonus = 0;
    if (state.seconds < 30)      bonus = 200;
    else if (state.seconds < 60) bonus = 100;
    else if (state.seconds < 90) bonus = 50;

    const finalScore = state.score + bonus;
    saveRecord(finalScore, state.seconds, state.moves);

    // Заполнить экран победы
    document.getElementById('final-score').textContent = finalScore;
    document.getElementById('final-time').textContent  = formatTime(state.seconds);
    document.getElementById('final-moves').textContent = state.moves;

    const bonusRow = document.getElementById('bonus-row');
    if (bonus > 0) {
        document.getElementById('final-bonus').textContent = `+${bonus}`;
        bonusRow.style.display = 'flex';
    } else {
        bonusRow.style.display = 'none';
    }

    showScreen('screen-win');
}

// ─── Рекорды ─────────────────────────────────────────────────
function saveRecord(score, seconds, moves) {
    const records = getRecords();
    records.push({ score, time: seconds, moves });
    records.sort((a, b) => b.score - a.score);
    records.splice(5); // только топ-5
    localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
}

function getRecords() {
    try {
        return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
    } catch {
        return [];
    }
}

function showRecordsScreen() {
    const records = getRecords();
    const list = document.getElementById('records-list');

    if (records.length === 0) {
        list.innerHTML = '<div class="no-records">NO RECORDS YET</div>';
    } else {
        const medals = ['🥇', '🥈', '🥉', '4.', '5.'];
        list.innerHTML = records.map((r, i) => `
            <div class="record-item">
                <span class="record-rank">${medals[i]}</span>
                <span class="record-score">${r.score} PTS</span>
                <span class="record-time">${formatTime(r.time)}</span>
                <span class="record-moves">${r.moves} MOV</span>
            </div>
        `).join('');
    }

    showScreen('screen-records');
}

// ─── Обработчики кнопок ───────────────────────────────────────
document.getElementById('btn-play')        .addEventListener('click', initGame);
document.getElementById('btn-records')     .addEventListener('click', showRecordsScreen);
document.getElementById('btn-restart')     .addEventListener('click', initGame);
document.getElementById('btn-play-again')  .addEventListener('click', initGame);
document.getElementById('btn-win-records') .addEventListener('click', showRecordsScreen);
document.getElementById('btn-back')        .addEventListener('click', () => showScreen('screen-main'));

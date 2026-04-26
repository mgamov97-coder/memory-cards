// ─── Themes ──────────────────────────────────────────────────
const THEMES = {
    animals: ['🐶','🐱','🐸','🐼','🦊','🐯','🐨','🦁','🐮','🐺',
              '🦋','🦄','🐬','🦅','🐘','🦒','🦓','🦍','🦧','🦣',
              '🐪','🦘','🦛','🦏','🐆','🐅','🦌','🦬','🐃','🦙'],
    flags:   ['🇺🇸','🇬🇧','🇫🇷','🇩🇪','🇯🇵','🇨🇳','🇧🇷','🇮🇳','🇷🇺','🇨🇦',
              '🇦🇺','🇮🇹','🇪🇸','🇲🇽','🇰🇷','🇳🇱','🇸🇪','🇳🇴','🇩🇰','🇵🇹',
              '🇦🇷','🇿🇦','🇲🇾','🇹🇭','🇦🇹','🇧🇪','🇵🇱','🇺🇦','🇬🇷','🇸🇦'],
    food:    ['🍕','🍔','🍟','🌮','🌯','🍜','🍣','🍩','🍪','🍰',
              '🎂','🍦','🍫','🍬','🍭','🥗','🍲','🍛','🥐','🥞',
              '🥓','🥚','🧀','🥑','🍓','🍇','🍊','🍋','🍑','🍒'],
    signs:   ['🚦','🚧','🛑','⚠️','🚨','🚸','🔰','♿','🚫','🅿️',
              '🚗','🚕','🚙','🚌','🏎️','🚓','🚑','🚒','🛻','🚚',
              '🚛','🚜','🏍️','🚲','🛵','✈️','🚂','🚢','🏁','🚀'],
};

// ─── Difficulties ─────────────────────────────────────────────
const DIFFICULTIES = {
    easy:       { cols: 5, rows: 4,  pairs: 10, speedBonus: [30, 60,  90]  },
    hard:       { cols: 6, rows: 8,  pairs: 24, speedBonus: [90, 150, 240] },
    impossible: { cols: 6, rows: 10, pairs: 30, speedBonus: [180, 300, 420] },
};

const STORAGE_KEY = 'memoryCards_records_v2';

// ─── Selections ───────────────────────────────────────────────
let selectedTheme      = 'animals';
let selectedDifficulty = 'easy';
let recordsFilter      = 'easy';

// ─── Game state ───────────────────────────────────────────────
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
    totalPairs: 0,
};

// ─── Utils ────────────────────────────────────────────────────

function shuffle(arr) {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
}

function formatTime(secs) {
    const m = String(Math.floor(secs / 60)).padStart(2, '0');
    const s = String(secs % 60).padStart(2, '0');
    return `${m}:${s}`;
}

function cardEl(id) {
    return document.querySelector(`.card[data-id="${id}"]`);
}

// ─── Screen navigation ────────────────────────────────────────
function showScreen(id) {
    document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
    document.getElementById(id).classList.add('active');
}

// ─── Timer ────────────────────────────────────────────────────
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

// ─── Init game ────────────────────────────────────────────────
function initGame() {
    stopTimer();

    const diff   = DIFFICULTIES[selectedDifficulty];
    const emojis = THEMES[selectedTheme].slice(0, diff.pairs);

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
        totalPairs: diff.pairs,
    });

    document.getElementById('timer').textContent = '00:00';
    document.getElementById('score').textContent = '0';
    document.getElementById('moves').textContent = '0';
    document.getElementById('pairs').textContent = `0 / ${diff.pairs}`;

    const pairs = shuffle([...emojis, ...emojis]);
    state.cards = pairs.map((emoji, i) => ({
        id: i, emoji, isFlipped: false, isMatched: false,
    }));

    renderBoard(diff);
    showScreen('screen-game');
}

// ─── Render board ─────────────────────────────────────────────
function renderBoard(diff) {
    const board = document.getElementById('board');
    board.innerHTML = '';
    board.style.gridTemplateColumns = `repeat(${diff.cols}, 1fr)`;
    board.dataset.difficulty = selectedDifficulty;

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

// ─── Card click ───────────────────────────────────────────────
function onCardClick(id) {
    if (state.isLocked) return;

    const card = state.cards[id];
    if (card.isFlipped || card.isMatched) return;

    if (!state.firstCard && !state.timerInterval) startTimer();

    card.isFlipped = true;
    cardEl(id).classList.add('flipped');

    if (!state.firstCard) {
        state.firstCard = card;
        return;
    }

    state.secondCard = card;
    state.moves++;
    document.getElementById('moves').textContent = state.moves;
    checkMatch();
}

// ─── Match logic ──────────────────────────────────────────────
function checkMatch() {
    if (state.firstCard.emoji === state.secondCard.emoji) {
        handleMatch();
    } else {
        handleMismatch();
    }
}

function handleMatch() {
    const { firstCard, secondCard } = state;

    state.score += 100;
    document.getElementById('score').textContent = state.score;

    cardEl(firstCard.id).classList.add('matched');
    cardEl(secondCard.id).classList.add('matched');

    firstCard.isMatched  = true;
    secondCard.isMatched = true;
    state.matchedPairs++;

    document.getElementById('pairs').textContent =
        `${state.matchedPairs} / ${state.totalPairs}`;

    resetTurn();

    if (state.matchedPairs === state.totalPairs) {
        setTimeout(handleWin, 600);
    }
}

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

// ─── Win ──────────────────────────────────────────────────────
function handleWin() {
    stopTimer();

    const [t1, t2, t3] = DIFFICULTIES[selectedDifficulty].speedBonus;
    let bonus = 0;
    if      (state.seconds < t1) bonus = 200;
    else if (state.seconds < t2) bonus = 100;
    else if (state.seconds < t3) bonus = 50;

    const finalScore = state.score + bonus;
    saveRecord(finalScore, state.seconds, state.moves, selectedDifficulty, selectedTheme);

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

// ─── Records ──────────────────────────────────────────────────
function saveRecord(score, seconds, moves, difficulty, theme) {
    const all = getAllRecords();
    if (!all[difficulty]) all[difficulty] = [];
    all[difficulty].push({ score, time: seconds, moves, theme });
    all[difficulty].sort((a, b) => b.score - a.score);
    all[difficulty] = all[difficulty].slice(0, 5);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(all));
}

function getAllRecords() {
    try {
        return JSON.parse(localStorage.getItem(STORAGE_KEY)) || {};
    } catch {
        return {};
    }
}

function showRecordsScreen() {
    renderRecords(recordsFilter);
    showScreen('screen-records');
    document.querySelectorAll('.filter-btn').forEach(b => {
        b.classList.toggle('active', b.dataset.diff === recordsFilter);
    });
}

function renderRecords(difficulty) {
    const all  = getAllRecords();
    const list = document.getElementById('records-list');
    const records = all[difficulty] || [];
    const medals  = ['🥇','🥈','🥉','4.','5.'];

    if (records.length === 0) {
        list.innerHTML = '<div class="no-records">NO RECORDS YET</div>';
        return;
    }

    list.innerHTML = records.map((r, i) => `
        <div class="record-item">
            <span class="record-rank">${medals[i]}</span>
            <span class="record-theme">${themeIcon(r.theme)}</span>
            <span class="record-score">${r.score} PTS</span>
            <span class="record-time">${formatTime(r.time)}</span>
            <span class="record-moves">${r.moves} MOV</span>
        </div>
    `).join('');
}

function themeIcon(theme) {
    return { animals:'🐾', flags:'🏳️', food:'🍕', signs:'🚦' }[theme] || '?';
}

// ─── Selector buttons ─────────────────────────────────────────
function initSelectors() {
    // Theme
    document.getElementById('theme-select').addEventListener('click', e => {
        const btn = e.target.closest('.sel-btn');
        if (!btn) return;
        document.querySelectorAll('#theme-select .sel-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        selectedTheme = btn.dataset.value;
    });

    // Difficulty
    document.getElementById('difficulty-select').addEventListener('click', e => {
        const btn = e.target.closest('.sel-btn');
        if (!btn) return;
        document.querySelectorAll('#difficulty-select .sel-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        selectedDifficulty = btn.dataset.value;
    });

    // Records filter
    document.getElementById('records-filters').addEventListener('click', e => {
        const btn = e.target.closest('.filter-btn');
        if (!btn) return;
        document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        recordsFilter = btn.dataset.diff;
        renderRecords(recordsFilter);
    });
}

// ─── Button listeners ─────────────────────────────────────────
document.getElementById('btn-play')        .addEventListener('click', initGame);
document.getElementById('btn-records')     .addEventListener('click', showRecordsScreen);
document.getElementById('btn-restart')     .addEventListener('click', initGame);
document.getElementById('btn-play-again')  .addEventListener('click', initGame);
document.getElementById('btn-win-records') .addEventListener('click', showRecordsScreen);
document.getElementById('btn-win-menu')    .addEventListener('click', () => showScreen('screen-main'));
document.getElementById('btn-back')        .addEventListener('click', () => showScreen('screen-main'));

initSelectors();

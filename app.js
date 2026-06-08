// Pre-configured 18-Hole Routing Architecture for Elmwood Estates
const COURSE_HOLES = [
    { number: 1, par: 3 }, { number: 2, par: 3 }, { number: 3, par: 3 },
    { number: 4, par: 3 }, { number: 5, par: 3 }, { number: 6, par: 3 },
    { number: 7, par: 3 }, { number: 8, par: 3 }, { number: 9, par: 3 },
    { number: 10, par: 3 }, { number: 11, par: 3 }, { number: 12, par: 3 },
    { number: 13, par: 3 }, { number: 14, par: 3 }, { number: 15, par: 3 },
    { number: 16, par: 3 }, { number: 17, par: 3 }, { number: 18, par: 3 }
];

const LOCAL_STORAGE_KEY = 'elmwood_golf_scores';
let currentScores = {};
let resetArmState = false;

// UI Elements Cache
const rowsContainer = document.getElementById('scorecard-rows');
const totalScoreEl = document.getElementById('total-score');
const thruHolesEl = document.getElementById('thru-holes');
const toParEl = document.getElementById('relative-to-par');
const resetBtn = document.getElementById('reset-btn');

// Initialize State Engine
function init() {
    loadCachedData();
    buildScorecardUI();
    calculateMetrics();
    setupGlobalListeners();
}

function loadCachedData() {
    const data = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (data) {
        try {
            currentScores = JSON.parse(data);
        } catch(e) {
            currentScores = {};
        }
    } else {
        currentScores = {};
    }
}

function buildScorecardUI() {
    rowsContainer.innerHTML = '';
    COURSE_HOLES.forEach(hole => {
        const row = document.createElement('div');
        row.className = 'score-row';
        
        const currentVal = currentScores[hole.number] || 0;
        const displayVal = currentVal > 0 ? currentVal : '-';
        const displayClass = currentVal > 0 ? 'score-display' : 'score-display empty';

        row.innerHTML = `
            <span class="col-hole">Hole ${hole.number}</span>
            <span class="col-par">P${hole.par}</span>
            <div class="col-score">
                <button class="counter-btn minus" data-hole="${hole.number}">-</button>
                <span class="${displayClass}" id="score-h-${hole.number}">${displayVal}</span>
                <button class="counter-btn plus" data-hole="${hole.number}">+</button>
            </div>
        `;
        rowsContainer.appendChild(row);
    });
}

function updateHoleScore(holeNum, delta) {
    const hole = COURSE_HOLES.find(h => h.number === holeNum);
    let currentScore = currentScores[holeNum] || 0;

    if (currentScore === 0) {
        // First initialization click defaults to the baseline target hole's par metric
        currentScore = hole.par;
    } else {
        currentScore += delta;
    }

    // Floor metric rule enforcement
    if (currentScore < 1) currentScore = 1;

    currentScores[holeNum] = currentScore;
    
    // Write changes instantly to persistent hardware cache
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(currentScores));

    // Dynamic Row Repaint without full application rendering overhead
    const displayEl = document.getElementById(`score-h-${holeNum}`);
    if (displayEl) {
        displayEl.innerText = currentScore;
        displayEl.className = 'score-display';
    }

    calculateMetrics();
}

function calculateMetrics() {
    let totalScore = 0;
    let thruHoles = 0;
    let baselineParSum = 0;

    COURSE_HOLES.forEach(hole => {
        const score = currentScores[hole.number] || 0;
        if (score > 0) {
            totalScore += score;
            thruHoles++;
            baselineParSum += hole.par;
        }
    });

    totalScoreEl.innerText = totalScore;
    thruHolesEl.innerText = `${thruHoles}/18`;

    if (thruHoles === 0) {
        toParEl.innerText = 'E';
        toParEl.style.color = 'var(--text-main)';
    } else {
        const relativeDiff = totalScore - baselineParSum;
        if (relativeDiff === 0) {
            toParEl.innerText = 'E';
            toParEl.style.color = 'var(--text-main)';
        } else if (relativeDiff > 0) {
            toParEl.innerText = `+${relativeDiff}`;
            toParEl.style.color = 'var(--text-main)';
        } else {
            toParEl.innerText = `${relativeDiff}`;
            toParEl.style.color = 'var(--golf-green)';
        }
    }
}

function setupGlobalListeners() {
    // Intercept incremental and decremental operations via row events bubbling
    rowsContainer.addEventListener('click', (e) => {
        if (e.target.classList.contains('counter-btn')) {
            const holeNum = parseInt(e.target.getAttribute('data-hole'), 10);
            const isPlus = e.target.classList.contains('plus');
            updateHoleScore(holeNum, isPlus ? 1 : -1);
            abortResetState(); // Tapping score entries automatically cancels reset sequence
        }
    });

    // Custom Arming Safety Mechanism Trigger Implementation
    resetBtn.addEventListener('click', (e) => {
        e.stopPropagation(); // Avoid automatic bubble canvas reset triggers
        if (!resetArmState) {
            resetArmState = true;
            resetBtn.innerText = "Are you sure?";
            resetBtn.classList.add('confirm-state');
        } else {
            // Confirmed second trigger event execution
            currentScores = {};
            localStorage.removeItem(LOCAL_STORAGE_KEY);
            buildScorecardUI();
            calculateMetrics();
            abortResetState();
        }
    });

    // Global cancellation layer: tapping anywhere else safe-aborts armed resets
    document.addEventListener('click', () => {
        if (resetArmState) {
            abortResetState();
        }
    });
}

function abortResetState() {
    resetArmState = false;
    resetBtn.innerText = "Start New Round";
    resetBtn.classList.remove('confirm-state');
}

// Fire application initialization engine
document.addEventListener('DOMContentLoaded', init);
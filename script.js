let timerInterval;
let timeLeft = 180; 
let currentQuestionIndex = 0;
let selectedType = 'add';
let questionsData = []; 
let questionPool = [];  
let audioCtx = null; 

const mainBanner = document.getElementById('main-banner');
const setupScreen = document.getElementById('setup-screen');
const gameScreen = document.getElementById('game-screen');
const resultScreen = document.getElementById('result-screen');
const questionsArea = document.getElementById('questions-area');
const timerDisplay = document.getElementById('timer');
const resultMessage = document.getElementById('result-message');

document.getElementById('start-btn').addEventListener('click', startGame);
document.getElementById('stop-btn').addEventListener('click', endGame);
document.getElementById('restart-btn').addEventListener('click', resetGame);

// 音の準備（エラーが起きてもゲームが止まらないように完全にガードしました）
function initAudio() {
    try {
        if (!audioCtx) {
            const AudioContextClass = window.AudioContext || window.webkitAudioContext;
            if (AudioContextClass) {
                audioCtx = new AudioContextClass();
            }
        }
        if (audioCtx && audioCtx.state === 'suspended') {
            audioCtx.resume();
        }
    } catch (e) {
        console.log("お使いの環境ではオーディオが制限されているかサポートされていません。");
    }
}

function playTone(freq, type, duration, startTime) {
    if (!audioCtx) return;
    try {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, audioCtx.currentTime + startTime);
        gain.gain.setValueAtTime(0.1, audioCtx.currentTime + startTime);
        gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + startTime + duration);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(audioCtx.currentTime + startTime);
        osc.stop(audioCtx.currentTime + startTime + duration);
    } catch(e) {}
}

function play50Sound() {
    playTone(523.25, 'sine', 0.3, 0);      
    playTone(659.25, 'sine', 0.3, 0.1);    
    playTone(783.99, 'sine', 0.5, 0.2);    
    playTone(1046.50, 'sine', 0.8, 0.3);   
}

function play100Sound() {
    playTone(523.25, 'triangle', 1.5, 0);  
    playTone(659.25, 'triangle', 1.5, 0);  
    playTone(783.99, 'triangle', 1.5, 0);  
    playTone(1046.50, 'triangle', 1.5, 0); 
}

function createConfetti() {
    for(let i = 0; i < 40; i++) {
        let el = document.createElement('div');
        el.className = 'confetti';
        el.innerText = '🎉';
        el.style.left = (Math.random() * 95) + 'vw';
        el.style.animationDuration = (Math.random() * 2 + 2) + 's';
        document.body.appendChild(el);
        setTimeout(() => el.remove(), 5000);
    }
}

function shuffleArray(array) {
    for (let i = array.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [array[i], array[j]] = [array[j], array[i]];
    }
}

function buildQuestionPool(type) {
    questionPool = [];
    if (type === 'add') {
        for (let i = 10; i <= 99; i++) {
            for (let j = 10; j <= 99; j++) {
                if (i + j <= 100) questionPool.push({ n1: i, n2: j, op: '＋', ans: i + j });
            }
        }
    } else if (type === 'sub') {
        for (let i = 10; i <= 99; i++) {
            for (let j = 10; j <= 99; j++) {
                if (i > j) questionPool.push({ n1: i, n2: j, op: '－', ans: i - j });
            }
        }
    } else if (type === 'mul') {
        for (let i = 1; i <= 9; i++) {
            for (let j = 1; j <= 9; j++) {
                questionPool.push({ n1: i, n2: j, op: '×', ans: i * j });
            }
        }
    } else if (type === 'div') {
        for (let ans = 1; ans <= 9; ans++) {
            for (let divisor = 2; divisor <= 9; divisor++) { 
                let dividend = ans * divisor; 
                questionPool.push({ n1: dividend, n2: divisor, op: '÷', ans: ans });
            }
        }
    }
    shuffleArray(questionPool);
}

function startGame() {
    initAudio(); 
    
    selectedType = document.getElementById('calc-type').value;
    
    setupScreen.classList.add('hidden');
    if (mainBanner) mainBanner.classList.add('hidden'); 
    resultScreen.classList.add('hidden');
    gameScreen.classList.remove('hidden');
    
    questionsArea.innerHTML = '';
    questionsData = [];
    currentQuestionIndex = 0;
    timeLeft = 180;
    updateTimerDisplay();
    
    buildQuestionPool(selectedType);
    
    timerInterval = setInterval(() => {
        timeLeft--;
        updateTimerDisplay();
        if (timeLeft <= 0) endGame();
    }, 1000);
    
    generateNewQuestion();
}

function updateTimerDisplay() {
    const minutes = Math.floor(timeLeft / 60);
    const seconds = timeLeft % 60;
    timerDisplay.textContent = `残り時間: ${minutes}:${seconds < 10 ? '0' : ''}${seconds}`;
}

function generateNewQuestion() {
    if (questionPool.length === 0) buildQuestionPool(selectedType);
    
    const currentQ = questionPool.pop();
    currentQuestionIndex++;
    
    questionsData.push({
        correctAnswer: currentQ.ans,
        inputElement: null,
        isAnswered: false
    });
    
    const row = document.createElement('div');
    row.className = 'question-row';
    row.innerHTML = `
        <span class="question-text">問${currentQuestionIndex}. ${currentQ.n1} ${currentQ.op} ${currentQ.n2} ＝ </span>
        <input type="number" class="answer-input" id="input-${currentQuestionIndex}" autocomplete="off">
    `;
    
    questionsArea.appendChild(row);
    
    const inputEl = document.getElementById(`input-${currentQuestionIndex}`);
    questionsData[currentQuestionIndex - 1].inputElement = inputEl;
    
    if (inputEl) inputEl.focus();
    questionsArea.scrollTop = questionsArea.scrollHeight;
    
    inputEl.addEventListener('keydown', function(e) {
        if (e.key === 'Enter') {
            e.preventDefault();
            if (!inputEl.disabled) {
                questionsData[currentQuestionIndex - 1].isAnswered = true;
                generateNewQuestion();
            }
        }
    });
}

function endGame() {
    clearInterval(timerInterval);
    
    let score = 0;
    let totalAnswered = 0;
    
    questionsData.forEach((q) => {
        if (!q.inputElement) return;
        
        const userAnswer = q.inputElement.value.trim();
        q.inputElement.disabled = true;
        
        if (userAnswer !== '' || q.isAnswered) {
            totalAnswered++;
            if (parseInt(userAnswer, 10) === q.correctAnswer) {
                q.inputElement.classList.add('correct');
                score++;
            } else {
                q.inputElement.classList.add('incorrect');
            }
        } else {
            q.inputElement.classList.add('incorrect');
        }
    });
    
    resultMessage.innerHTML = `
        お疲れさまでした！<br>
        <span style="font-size: 28px; color: #d63031;">${totalAnswered}問中 ${score}問正解！</span><br>
        答えた問題の数：${totalAnswered}問
    `;
    
    resultScreen.classList.remove('hidden');
    resultScreen.scrollIntoView({ behavior: 'smooth' });

    if (score >= 100) {
        play100Sound();
        createConfetti();
        
        const overlay = document.createElement('div');
        overlay.id = 'overlay-100';
        overlay.innerHTML = '<div class="text-100">すごいです！</div>';
        document.body.appendChild(overlay);
        
        setTimeout(() => {
            overlay.style.opacity = '0';
            setTimeout(() => overlay.remove(), 1000);
        }, 5000);

    } else if (score >= 50) {
        play50Sound();
        createConfetti();
    }
}

function resetGame() {
    resultScreen.classList.add('hidden');
    gameScreen.classList.add('hidden');
    setupScreen.classList.remove('hidden');
    if (mainBanner) mainBanner.classList.remove('hidden'); 
}
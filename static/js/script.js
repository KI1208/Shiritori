document.addEventListener('DOMContentLoaded', () => {
    const chatBox = document.getElementById('chat-box');
    const form = document.getElementById('game-form');
    const input = document.getElementById('word-input');
    const submitBtn = document.getElementById('submit-btn');
    const errorMsg = document.getElementById('error-msg');
    const restartBtn = document.getElementById('reset-btn');
    const modal = document.getElementById('game-over-modal');
    const modalTitle = document.getElementById('modal-title');
    const modalDesc = document.getElementById('modal-desc');
    const modalClose = document.getElementById('modal-close');

    const timeLimitInput = document.getElementById('time-limit');
    const timeLeftDisplay = document.getElementById('time-left');

    let timerInterval = null;
    let timeLimit = 20;
    let timeLeft = 20;
    let turnCount = 0;
    let isTimerRunning = false;
    let startTimerHandler = null;

    // Init game state
    resetGame(true);

    timeLimitInput.addEventListener('input', () => {
        if (!isTimerRunning) {
            const val = parseInt(timeLimitInput.value, 10) || 20;
            if (timeLeftDisplay) {
                timeLeftDisplay.textContent = val;
                timeLeftDisplay.style.color = val <= 5 ? '#ef4444' : 'inherit';
            }
        }
    });

    restartBtn.addEventListener('click', () => resetGame(false));
    modalClose.addEventListener('click', () => {
        modal.classList.add('hidden');
        resetGame(false);
    });

    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const word = input.value.trim();
        if(!word) return;

        stopTimer(); // Pause timer while communicating with server

        // Add user msg
        addMessage(word, 'user');
        input.value = '';
        input.disabled = true;
        submitBtn.disabled = true;
        errorMsg.textContent = '';

        // Show typing
        const typingId = showTyping();

        try {
            const res = await fetch('/api/play', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ word: word })
            });
            const data = await res.json();

            removeTyping(typingId);

            if (res.status !== 200) {
                // Validation error (not fatal - user can simply retry their turn)
                errorMsg.textContent = data.error || 'エラーが発生しました';
                input.disabled = false;
                submitBtn.disabled = false;
                input.focus();
                resumeTimer();
                return;
            }

            if (data.system_word) {
                setTimeout(() => {
                    addMessage(data.system_word, 'system');
                }, 400); // Slight delay for realistic feel
            }

            if (data.status === 'user_won' || data.status === 'user_lost') {
                setTimeout(() => {
                    showGameOver(data.status, data.reason);
                }, 1000);
            } else {
                turnCount++; // valid round trip
                setTimeout(() => {
                    input.disabled = false;
                    submitBtn.disabled = false;
                    input.focus();
                    startTimer();
                }, 400);
            }

        } catch (error) {
            removeTyping(typingId);
            errorMsg.textContent = '通信エラーが発生しました';
            input.disabled = false;
            submitBtn.disabled = false;
            resumeTimer();
        }
    });

    async function resetGame(isInitial = false) {
        input.disabled = true;
        submitBtn.disabled = true;
        timeLimitInput.disabled = false; // Allow changing before game restart
        stopTimer();
        try {
            await fetch('/api/reset', { method: 'POST' });
            chatBox.innerHTML = `
                <div class="message system-msg">
                    <p>しりとりを始めましょう！「ひらがな」で好きな単語を入力してください。直前の文字が拗音小文字(ゃゅょっ)の場合は、大きな文字に変換（「いしゃ」→「や」）して開始します。長音符「ー」は無視されます。</p>
                </div>
            `;
            errorMsg.textContent = '';
            
            timeLimit = parseInt(timeLimitInput.value, 10) || 20;
            turnCount = 0;
            
            timeLimitInput.disabled = false;
            input.disabled = false;
            submitBtn.disabled = false;
            
            timeLeft = timeLimit;
            updateTimerUI();

            if (startTimerHandler) {
                input.removeEventListener('input', startTimerHandler);
            }

            startTimerHandler = () => {
                input.removeEventListener('input', startTimerHandler);
                startTimerHandler = null;
                if (!isTimerRunning) {
                    timeLimit = parseInt(timeLimitInput.value, 10) || 20;
                    timeLimitInput.disabled = true;
                    startTimer();
                }
            };
            
            input.addEventListener('input', startTimerHandler);

            if (!isInitial) {
                input.focus();
            }
        } catch (err) {
            errorMsg.textContent = 'リセットに失敗しました';
        }
    }

    function addMessage(text, sender) {
        const div = document.createElement('div');
        div.className = `message ${sender}-msg`;
        div.textContent = text;
        chatBox.appendChild(div);
        setTimeout(() => {
            div.scrollIntoView({ behavior: 'smooth', block: 'end' });
        }, 50);
    }

    function showTyping() {
        const id = 'typing-' + Date.now();
        const div = document.createElement('div');
        div.id = id;
        div.className = 'typing-indicator';
        div.innerHTML = '<span class="typing-dot"></span><span class="typing-dot"></span><span class="typing-dot"></span>';
        chatBox.appendChild(div);
        setTimeout(() => {
            div.scrollIntoView({ behavior: 'smooth', block: 'end' });
        }, 50);
        return id;
    }

    function removeTyping(id) {
        const el = document.getElementById(id);
        if (el) el.remove();
    }

    function showGameOver(status, reason) {
        stopTimer();
        timeLimitInput.disabled = false;
        modal.classList.remove('hidden');
        if (status === 'user_won') {
            modalTitle.textContent = 'YOU WIN! 🎉';
            modalTitle.style.background = '-webkit-linear-gradient(45deg, #a7f3d0, #10b981)';
            modalTitle.style.webkitBackgroundClip = 'text';
            modalTitle.style.webkitTextFillColor = 'transparent';
            modalTitle.style.backgroundClip = 'text';
            modalTitle.style.color = 'transparent';
        } else {
            modalTitle.textContent = 'GAME OVER 💀';
            modalTitle.style.background = '-webkit-linear-gradient(45deg, #cbd5e1, #94a3b8)';
            modalTitle.style.webkitBackgroundClip = 'text';
            modalTitle.style.webkitTextFillColor = 'transparent';
            modalTitle.style.backgroundClip = 'text';
            modalTitle.style.color = 'transparent';
        }
        modalDesc.innerHTML = reason + '<br><br>スコア: ' + turnCount + ' 往復';
    }

    function startTimer() {
        stopTimer();
        timeLeft = timeLimit;
        updateTimerUI();
        isTimerRunning = true;
        timerInterval = setInterval(() => {
            timeLeft--;
            updateTimerUI();
            if (timeLeft <= 0) {
                stopTimer();
                input.disabled = true;
                submitBtn.disabled = true;
                showGameOver('user_lost', '時間切れです！');
            }
        }, 1000);
    }

    function resumeTimer() {
        if (isTimerRunning) return;
        isTimerRunning = true;
        timerInterval = setInterval(() => {
            timeLeft--;
            updateTimerUI();
            if (timeLeft <= 0) {
                stopTimer();
                input.disabled = true;
                submitBtn.disabled = true;
                showGameOver('user_lost', '時間切れです！');
            }
        }, 1000);
    }

    function stopTimer() {
        if (timerInterval) {
            clearInterval(timerInterval);
            timerInterval = null;
        }
        isTimerRunning = false;
    }

    function updateTimerUI() {
        if (timeLeftDisplay) {
            timeLeftDisplay.textContent = timeLeft;
            if (timeLeft <= 5) {
                timeLeftDisplay.style.color = '#ef4444';
            } else {
                timeLeftDisplay.style.color = 'inherit';
            }
        }
    }
});

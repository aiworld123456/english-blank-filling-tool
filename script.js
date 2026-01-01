// DOM元素
const uploadArea = document.getElementById('upload-area');
const fileInput = document.getElementById('file-input');
const textInput = document.getElementById('text-input');
const generateBtn = document.getElementById('generate-btn');
const regenerateBtn = document.getElementById('regenerate-btn');
const checkBtn = document.getElementById('check-btn');
const showAnswerBtn = document.getElementById('show-answer-btn');
const hideAnswerBtn = document.getElementById('hide-answer-btn');
const resultSection = document.getElementById('result-section');
const exerciseContent = document.getElementById('exercise-content');
const originalContent = document.getElementById('original-content');
const originalSection = document.getElementById('original-section');
const emptyState = document.getElementById('empty-state');
const tabButtons = document.querySelectorAll('.tab-btn');
const tabContents = document.querySelectorAll('.tab-content');
const blankRatioSlider = document.getElementById('blank-ratio');
const ratioValue = document.getElementById('ratio-value');
const totalWordsSpan = document.getElementById('total-words');
const blankCountSpan = document.getElementById('blank-count');
const correctCountSpan = document.getElementById('correct-count');
const wrongCountSpan = document.getElementById('wrong-count');

let originalText = '';
let currentBlanks = [];
let allBlanks = []; // 存储所有空白输入框的引用
let tokens = [];
let audioContext = null;
let isTyping = false;

// 初始化音频上下文（用于生成打字机音效）
function initAudioContext() {
    if (!audioContext) {
        try {
            audioContext = new (window.AudioContext || window.webkitAudioContext)();
        } catch (e) {
            console.log('音频上下文初始化失败:', e);
        }
    }
}

// 生成打字机音效
function playTypewriterSound() {
    if (!audioContext || isTyping) return;
    
    try {
        isTyping = true;
        const oscillator = audioContext.createOscillator();
        const gainNode = audioContext.createGain();
        
        oscillator.connect(gainNode);
        gainNode.connect(audioContext.destination);
        
        // 创建打字机声音效果
        oscillator.type = 'square';
        oscillator.frequency.setValueAtTime(800, audioContext.currentTime);
        oscillator.frequency.exponentialRampToValueAtTime(600, audioContext.currentTime + 0.05);
        
        gainNode.gain.setValueAtTime(0.1, audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.05);
        
        oscillator.start(audioContext.currentTime);
        oscillator.stop(audioContext.currentTime + 0.05);
        
        setTimeout(() => {
            isTyping = false;
        }, 50);
    } catch (e) {
        // 如果音频播放失败，静默处理
        isTyping = false;
    }
}

// 初始化音频上下文
initAudioContext();
// 用户交互后初始化（某些浏览器需要用户交互才能播放音频）
document.addEventListener('click', () => {
    if (!audioContext || audioContext.state === 'suspended') {
        initAudioContext();
        if (audioContext && audioContext.state === 'suspended') {
            audioContext.resume();
        }
    }
}, { once: true });

// 标签页切换
tabButtons.forEach(btn => {
    btn.addEventListener('click', () => {
        const targetTab = btn.dataset.tab;
        
        // 更新按钮状态
        tabButtons.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        
        // 更新内容区域
        tabContents.forEach(content => {
            content.classList.remove('active');
            if (content.id === `${targetTab}-tab`) {
                content.classList.add('active');
            }
        });
    });
});

// 文件上传区域点击
uploadArea.addEventListener('click', () => {
    fileInput.click();
});

// 文件选择
fileInput.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (file) {
        readFile(file);
    }
});

// 拖拽上传
uploadArea.addEventListener('dragover', (e) => {
    e.preventDefault();
    uploadArea.classList.add('dragover');
});

uploadArea.addEventListener('dragleave', () => {
    uploadArea.classList.remove('dragover');
});

uploadArea.addEventListener('drop', (e) => {
    e.preventDefault();
    uploadArea.classList.remove('dragover');
    const file = e.dataTransfer.files[0];
    if (file) {
        readFile(file);
    }
});

// 读取文件
function readFile(file) {
    const reader = new FileReader();
    
    reader.onload = (e) => {
        originalText = e.target.result;
        textInput.value = originalText;
        // 切换到粘贴标签页显示内容
        tabButtons[1].click();
    };
    
    if (file.type === 'text/plain' || file.name.endsWith('.txt')) {
        reader.readAsText(file);
    } else {
        alert('请上传 .txt 格式的文件，或使用粘贴文本功能');
    }
}

// 挖空比例滑块
blankRatioSlider.addEventListener('input', (e) => {
    ratioValue.textContent = e.target.value + '%';
    if (originalText) {
        generateBlanks();
    }
});

// 生成填空练习
generateBtn.addEventListener('click', () => {
    const text = textInput.value.trim();
    if (!text) {
        alert('请先输入或上传英文文章');
        return;
    }
    
    originalText = text;
    generateBlanks();
    resultSection.style.display = 'flex';
    emptyState.style.display = 'none';
    regenerateBtn.style.display = 'inline-block';
    checkBtn.style.display = 'inline-block';
    showAnswerBtn.style.display = 'inline-block';
    hideAnswerBtn.style.display = 'none';
    correctCountSpan.style.display = 'none';
    wrongCountSpan.style.display = 'none';
    originalSection.style.display = 'flex';
    
    // 显示原文
    showOriginalText();
});

// 重新生成（改变空位）
regenerateBtn.addEventListener('click', () => {
    if (originalText) {
        generateBlanks();
        hideAnswer();
        correctCountSpan.style.display = 'none';
        wrongCountSpan.style.display = 'none';
    }
});

// 检查答案
checkBtn.addEventListener('click', () => {
    checkAnswers();
});

// 显示答案
showAnswerBtn.addEventListener('click', () => {
    showAnswer();
    showAnswerBtn.style.display = 'none';
    hideAnswerBtn.style.display = 'inline-block';
});

// 隐藏答案
hideAnswerBtn.addEventListener('click', () => {
    hideAnswer();
    showAnswerBtn.style.display = 'inline-block';
    hideAnswerBtn.style.display = 'none';
});

// 显示原文
function showOriginalText() {
    let originalHTML = '';
    
    tokens.forEach((token, index) => {
        const text = escapeHtml(token.text);
        originalHTML += `<span style="color: #4a3c2a;">${text}</span>`;
        
        if (token.spaceAfter) {
            originalHTML += ' ';
        }
    });
    
    originalContent.innerHTML = originalHTML;
}

// 生成挖空
function generateBlanks() {
    const blankRatio = parseInt(blankRatioSlider.value) / 100;
    
    // 分割文本为单词和标点符号
    tokens = tokenizeText(originalText);
    
    // 筛选出可挖空的单词（排除标点和很短的词）
    const wordIndices = [];
    tokens.forEach((token, index) => {
        if (token.isWord && token.text.length > 2) {
            wordIndices.push(index);
        }
    });
    
    // 计算需要挖空的数量
    const blankCount = Math.max(1, Math.floor(wordIndices.length * blankRatio));
    
    // 随机选择要挖空的单词索引
    const selectedIndices = new Set();
    while (selectedIndices.size < blankCount && selectedIndices.size < wordIndices.length) {
        const randomIndex = Math.floor(Math.random() * wordIndices.length);
        selectedIndices.add(wordIndices[randomIndex]);
    }
    
    // 存储当前挖空位置
    currentBlanks = Array.from(selectedIndices).map(idx => wordIndices[idx]);
    
    // 生成显示内容
    let exerciseHTML = '';
    allBlanks = [];
    
    tokens.forEach((token, index) => {
        const isBlank = currentBlanks.includes(index);
        const text = escapeHtml(token.text);
        
        if (isBlank) {
            const inputId = `blank-${index}`;
            exerciseHTML += `<input type="text" class="blank-input" id="${inputId}" data-index="${index}" data-answer="${text.toLowerCase()}" placeholder="?" autocomplete="off" spellcheck="false">`;
        } else {
            exerciseHTML += `<span class="text-token">${text}</span>`;
        }
        
        // 添加空格
        if (token.spaceAfter) {
            exerciseHTML += '<span class="space-token"> </span>';
        }
    });
    
    exerciseContent.innerHTML = exerciseHTML;
    
    // 获取所有输入框并添加事件监听
    const blankInputs = exerciseContent.querySelectorAll('.blank-input');
    blankInputs.forEach((input, idx) => {
        allBlanks.push(input);
        
        // 键盘导航
        input.addEventListener('keydown', (e) => handleKeyNavigation(e, idx));
        
        // 输入时移除状态并播放音效
        input.addEventListener('input', () => {
            input.classList.remove('correct', 'wrong');
            playTypewriterSound();
        });
        
        // 按键时也播放音效
        input.addEventListener('keypress', () => {
            playTypewriterSound();
        });
    });
    
    // 更新统计信息
    totalWordsSpan.textContent = `📝 总词数: ${wordIndices.length}`;
    blankCountSpan.textContent = `🎯 空白数: ${currentBlanks.length}`;
}

// 键盘导航
function handleKeyNavigation(e, currentIndex) {
    const inputs = Array.from(allBlanks);
    const currentInput = inputs[currentIndex];
    
    switch(e.key) {
        case 'ArrowRight':
            e.preventDefault();
            if (currentIndex < inputs.length - 1) {
                inputs[currentIndex + 1].focus();
                inputs[currentIndex + 1].select();
            }
            break;
        case 'ArrowLeft':
            e.preventDefault();
            if (currentIndex > 0) {
                inputs[currentIndex - 1].focus();
                inputs[currentIndex - 1].select();
            }
            break;
        case 'ArrowDown':
            e.preventDefault();
            if (currentIndex < inputs.length - 1) {
                inputs[currentIndex + 1].focus();
                inputs[currentIndex + 1].select();
            }
            break;
        case 'ArrowUp':
            e.preventDefault();
            if (currentIndex > 0) {
                inputs[currentIndex - 1].focus();
                inputs[currentIndex - 1].select();
            }
            break;
        case 'Enter':
            e.preventDefault();
            if (currentIndex < inputs.length - 1) {
                inputs[currentIndex + 1].focus();
                inputs[currentIndex + 1].select();
            }
            break;
    }
}

// 撒花效果
function createConfetti() {
    const container = document.getElementById('confetti-container');
    container.innerHTML = '';
    
    const emojis = ['🎉', '🎊', '✨', '⭐', '🌟', '💫', '🎈', '🎁'];
    const colors = ['#ffd700', '#ff6b6b', '#4ecdc4', '#ffe66d', '#a8e6cf', '#ff9ff3', '#54a0ff', '#5f27cd'];
    
    // 创建彩色纸片
    for (let i = 0; i < 100; i++) {
        const confetti = document.createElement('div');
        confetti.className = 'confetti';
        confetti.style.left = Math.random() * 100 + '%';
        confetti.style.background = colors[Math.floor(Math.random() * colors.length)];
        confetti.style.animationDelay = Math.random() * 3 + 's';
        confetti.style.animationDuration = (Math.random() * 2 + 2) + 's';
        container.appendChild(confetti);
    }
    
    // 创建emoji
    for (let i = 0; i < 50; i++) {
        const confetti = document.createElement('div');
        confetti.className = 'confetti-emoji';
        confetti.textContent = emojis[Math.floor(Math.random() * emojis.length)];
        confetti.style.left = Math.random() * 100 + '%';
        confetti.style.animationDelay = Math.random() * 3 + 's';
        confetti.style.animationDuration = (Math.random() * 2 + 2) + 's';
        confetti.style.setProperty('--random-x', (Math.random() * 200 - 100) + 'px');
        container.appendChild(confetti);
    }
    
    // 3秒后清除
    setTimeout(() => {
        container.innerHTML = '';
    }, 5000);
}

// 检查答案
function checkAnswers() {
    let correctCount = 0;
    let wrongCount = 0;
    let filledCount = 0;
    
    allBlanks.forEach(input => {
        const userAnswer = input.value.trim().toLowerCase();
        const correctAnswer = input.dataset.answer.toLowerCase();
        
        if (userAnswer !== '') {
            filledCount++;
        }
        
        if (userAnswer === correctAnswer) {
            input.classList.add('correct');
            input.classList.remove('wrong');
            correctCount++;
        } else if (userAnswer !== '') {
            input.classList.add('wrong');
            input.classList.remove('correct');
            wrongCount++;
        } else {
            input.classList.remove('correct', 'wrong');
        }
    });
    
    // 更新统计
    correctCountSpan.textContent = `✅ 正确: ${correctCount}`;
    wrongCountSpan.textContent = `❌ 错误: ${wrongCount}`;
    correctCountSpan.style.display = 'inline-block';
    wrongCountSpan.style.display = 'inline-block';
    
    // 如果全对（正确数等于空白数，且没有错误），显示撒花效果
    if (correctCount === allBlanks.length && wrongCount === 0 && filledCount === allBlanks.length) {
        createConfetti();
    }
}

// 文本分词
function tokenizeText(text) {
    const tokens = [];
    const regex = /(\w+|[^\w\s])/g;
    let lastIndex = 0;
    let match;
    
    while ((match = regex.exec(text)) !== null) {
        // 处理匹配前的空格
        if (match.index > lastIndex) {
            const space = text.substring(lastIndex, match.index);
            if (space.length > 0 && tokens.length > 0) {
                tokens[tokens.length - 1].spaceAfter = true;
            }
        }
        
        const tokenText = match[0];
        const isWord = /^\w+$/.test(tokenText);
        
        tokens.push({
            text: tokenText,
            isWord: isWord,
            spaceAfter: false
        });
        
        lastIndex = regex.lastIndex;
    }
    
    // 处理末尾的空格
    if (lastIndex < text.length) {
        const space = text.substring(lastIndex);
        if (space.length > 0 && tokens.length > 0) {
            tokens[tokens.length - 1].spaceAfter = true;
        }
    }
    
    return tokens;
}

// HTML转义
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// 显示答案
function showAnswer() {
    allBlanks.forEach(input => {
        input.value = input.dataset.answer;
        input.classList.add('show-answer');
        input.disabled = true;
    });
}

// 隐藏答案
function hideAnswer() {
    allBlanks.forEach(input => {
        input.classList.remove('show-answer');
        input.disabled = false;
        input.value = '';
    });
}
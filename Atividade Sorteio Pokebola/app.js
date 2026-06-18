/* ==========================================================================
   STATE MANAGEMENT & CONSTANTS
   ========================================================================== */
const TEST_NAMES = [
    "Ash Ketchum", "Misty Waterflower", "Brock Stone", "Gary Carvalho", 
    "Professor Carvalho", "Cynthia Shirona", "Red Champion", "Blue Oak", 
    "Lance Dragon", "Steven Stone", "Serena Yvonne", "Dawn Berlitz", 
    "May Maple", "Lillie Aether", "Leon Galar", "Iris Dragon", 
    "Jessie Rocket", "James Rocket", "Giovanni Boss", "Sabrina Psychic", 
    "Erika Grass", "Koga Poison", "Blaine Fire", "Lt. Surge", 
    "Marnie Spikemuth", "N (Natural Harmonia)", "Gladion Aether", "Wallace Water", 
    "Cynthia", "Alder Unova"
];

let state = {
    participants: [], // All unique names entered
    drawn: [],        // Ordered list of drawn names
    isDrawing: false  // Lock UI during animation
};

// DOM Cache
const dom = {
    namesInput: document.getElementById('names-input'),
    totalCount: document.getElementById('total-count'),
    availableCount: document.getElementById('available-count'),
    waitingCount: document.getElementById('waiting-count'),
    btnFillTest: document.getElementById('btn-fill-test'),
    btnClearNames: document.getElementById('btn-clear-names'),
    participantsList: document.getElementById('participants-list'),
    
    encounterScreen: document.getElementById('encounter-screen'),
    encounterBadge: document.getElementById('encounter-badge'),
    encounterMessage: document.getElementById('encounter-message'),
    encounterName: document.getElementById('encounter-name'),
    
    pokeballContainer: document.querySelector('.pokeball-container'),
    mainPokeball: document.getElementById('main-pokeball'),
    btnDraw: document.getElementById('btn-draw'),
    
    historyList: document.getElementById('history-list'),
    drawnCount: document.getElementById('drawn-count'),
    btnSaveJson: document.getElementById('btn-save-json'),
    btnLoadJson: document.getElementById('btn-load-json'),
    fileInputJson: document.getElementById('file-input-json'),
    btnReset: document.getElementById('btn-reset'),
};

/* ==========================================================================
   AUDIO SYNTHESIZER (WEB AUDIO API)
   ========================================================================== */
let audioCtx = null;

function initAudio() {
    if (!audioCtx) {
        audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    // resume if suspended (browser security autoplays policy)
    if (audioCtx.state === 'suspended') {
        audioCtx.resume();
    }
}

// 8-Bit Retro Sound Effects
const sound = {
    playClick() {
        initAudio();
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(600, audioCtx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(100, audioCtx.currentTime + 0.08);
        
        gain.gain.setValueAtTime(0.15, audioCtx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.08);
        
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        
        osc.start();
        osc.stop(audioCtx.currentTime + 0.08);
    },
    
    playShake() {
        initAudio();
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        
        osc.type = 'square';
        osc.frequency.setValueAtTime(120, audioCtx.currentTime);
        osc.frequency.linearRampToValueAtTime(80, audioCtx.currentTime + 0.15);
        
        gain.gain.setValueAtTime(0.1, audioCtx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.15);
        
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        
        osc.start();
        osc.stop(audioCtx.currentTime + 0.15);
    },
    
    playSpin(duration) {
        initAudio();
        const osc = audioCtx.createOscillator();
        const lfo = audioCtx.createOscillator();
        const lfoGain = audioCtx.createGain();
        const gain = audioCtx.createGain();
        
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(220, audioCtx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(440, audioCtx.currentTime + duration);
        
        lfo.type = 'sine';
        lfo.frequency.setValueAtTime(12, audioCtx.currentTime); // 12Hz wobble
        
        lfoGain.gain.setValueAtTime(30, audioCtx.currentTime); // Pitch depth
        
        gain.gain.setValueAtTime(0.0, audioCtx.currentTime);
        gain.gain.linearRampToValueAtTime(0.08, audioCtx.currentTime + 0.1);
        gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + duration);
        
        lfo.connect(lfoGain);
        lfoGain.connect(osc.frequency);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        
        lfo.start();
        osc.start();
        
        lfo.stop(audioCtx.currentTime + duration);
        osc.stop(audioCtx.currentTime + duration);
    },
    
    playOpen() {
        initAudio();
        // Laser energy swoosh
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        
        osc.type = 'sine';
        osc.frequency.setValueAtTime(100, audioCtx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(1800, audioCtx.currentTime + 0.35);
        
        gain.gain.setValueAtTime(0.2, audioCtx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.4);
        
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        
        osc.start();
        osc.stop(audioCtx.currentTime + 0.4);
        
        // Add a small noise burst for the explosion feel
        try {
            const bufferSize = audioCtx.sampleRate * 0.15; // 150ms buffer
            const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
            const data = buffer.getChannelData(0);
            for (let i = 0; i < bufferSize; i++) {
                data[i] = Math.random() * 2 - 1;
            }
            const noise = audioCtx.createBufferSource();
            noise.buffer = buffer;
            
            const filter = audioCtx.createBiquadFilter();
            filter.type = 'bandpass';
            filter.frequency.value = 800;
            
            const noiseGain = audioCtx.createGain();
            noiseGain.gain.setValueAtTime(0.12, audioCtx.currentTime);
            noiseGain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.15);
            
            noise.connect(filter);
            filter.connect(noiseGain);
            noiseGain.connect(audioCtx.destination);
            
            noise.start();
            noise.stop(audioCtx.currentTime + 0.15);
        } catch (e) {
            console.warn("Explosion noise node failed to start: ", e);
        }
    },
    
    playFanfare() {
        initAudio();
        // Plays a classic retro level-up fanfare melody
        const now = audioCtx.currentTime;
        const notes = [
            { note: 392.00, time: 0.0, dur: 0.10 }, // G4
            { note: 523.25, time: 0.10, dur: 0.10 }, // C5
            { note: 659.25, time: 0.20, dur: 0.10 }, // E5
            { note: 783.99, time: 0.30, dur: 0.15 }, // G5
            { note: 659.25, time: 0.45, dur: 0.10 }, // E5
            { note: 783.99, time: 0.55, dur: 0.45 }  // G5
        ];
        
        notes.forEach(n => {
            const osc = audioCtx.createOscillator();
            const gain = audioCtx.createGain();
            
            osc.type = 'square';
            osc.frequency.setValueAtTime(n.note, now + n.time);
            
            gain.gain.setValueAtTime(0.08, now + n.time);
            gain.gain.setValueAtTime(0.08, now + n.time + n.dur - 0.02);
            gain.gain.exponentialRampToValueAtTime(0.001, now + n.time + n.dur);
            
            osc.connect(gain);
            gain.connect(audioCtx.destination);
            
            osc.start(now + n.time);
            osc.stop(now + n.time + n.dur);
        });
    }
};

/* ==========================================================================
   APP LOGIC & STATE UPDATE
   ========================================================================== */

// Helper to filter out duplicate, empty or whitespace-only lines
function parseNamesFromInput() {
    const text = dom.namesInput.value;
    const rawLines = text.split('\n');
    const processed = [];
    
    rawLines.forEach(line => {
        const trimmed = line.trim();
        if (trimmed && !processed.includes(trimmed)) {
            processed.push(trimmed);
        }
    });
    
    return processed;
}

// Compute names that are available (participants minus drawn)
function getAvailableNames() {
    return state.participants.filter(name => !state.drawn.includes(name));
}

// Update the application counters and state
function updateState() {
    state.participants = parseNamesFromInput();
    
    // Filter drawn list to ensure we don't hold names that were deleted from input
    state.drawn = state.drawn.filter(name => state.participants.includes(name));
    
    const available = getAvailableNames();
    
    dom.totalCount.textContent = state.participants.length;
    dom.availableCount.textContent = available.length;
    dom.waitingCount.textContent = available.length;
    dom.drawnCount.textContent = state.drawn.length;
    
    // Toggle JSON Save button
    dom.btnSaveJson.disabled = state.drawn.length === 0;
    
    // Disable drawing if no names are available
    dom.btnDraw.disabled = available.length === 0 || state.isDrawing;
    
    saveToLocalStorage();
}

// Save active state to LocalStorage so reloading keeps list & history
function saveToLocalStorage() {
    localStorage.setItem('pokemon_raffle_state', JSON.stringify({
        drawn: state.drawn,
        inputText: dom.namesInput.value
    }));
}

// Load state from LocalStorage
function loadFromLocalStorage() {
    const saved = localStorage.getItem('pokemon_raffle_state');
    if (saved) {
        try {
            const parsed = JSON.parse(saved);
            dom.namesInput.value = parsed.inputText || "";
            state.drawn = parsed.drawn || [];
        } catch (e) {
            console.error("Error parsing saved state from localStorage:", e);
        }
    }
    updateState();
    renderParticipantsList();
    renderHistoryList();
}

/* ==========================================================================
   UI RENDERING FUNCTIONS
   ========================================================================== */

// Renders the list of waiting participants in Column 1
function renderParticipantsList() {
    dom.participantsList.innerHTML = '';
    
    if (state.participants.length === 0) {
        dom.participantsList.innerHTML = `<div class="empty-list-placeholder">Nenhum treinador na lista.</div>`;
        return;
    }
    
    state.participants.forEach(name => {
        const isDrawn = state.drawn.includes(name);
        const li = document.createElement('li');
        
        if (isDrawn) {
            li.className = 'participant-item participant-drawn';
            li.innerHTML = `
                <div class="participant-name-container">
                    <i class="fa-solid fa-circle-check icon-check-drawn"></i>
                    <span class="name-text">${name}</span>
                </div>
                <button class="list-action-btn" title="Excluir do sorteio">
                    <i class="fa-solid fa-xmark"></i>
                </button>
            `;
        } else {
            li.className = 'participant-item';
            li.innerHTML = `
                <div class="participant-name-container">
                    <i class="fa-solid fa-user-clock icon-user-waiting"></i>
                    <span class="name-text">${name}</span>
                </div>
                <button class="list-action-btn" title="Excluir do sorteio">
                    <i class="fa-solid fa-xmark"></i>
                </button>
            `;
        }
        
        // Toggle status listener
        li.querySelector('.participant-name-container').addEventListener('click', () => {
            if (state.isDrawing) return;
            sound.playClick();
            toggleDrawnStatus(name);
        });
        
        // Remove individual name listener
        li.querySelector('.list-action-btn').addEventListener('click', (e) => {
            e.stopPropagation(); // Prevent toggling when clicking delete
            sound.playClick();
            removeNameFromInput(name);
        });
        
        dom.participantsList.appendChild(li);
    });
}

// Manually toggle drawn status of a trainer
function toggleDrawnStatus(name) {
    if (state.drawn.includes(name)) {
        // Unmark: remove from drawn list
        state.drawn = state.drawn.filter(n => n !== name);
        // If this was the current winner on screen, reset screen
        if (dom.encounterName.textContent === name) {
            resetBallAnimationState();
        }
    } else {
        // Mark: add to drawn list
        state.drawn.push(name);
        
        // Show on screen
        dom.encounterBadge.classList.add('visible');
        dom.encounterMessage.textContent = "Eu escolho você!";
        dom.encounterName.textContent = name;
        dom.encounterName.classList.add('winner-active');
        
        // Open Pokeball visually if it's currently closed
        if (!dom.mainPokeball.classList.contains('open')) {
            dom.mainPokeball.classList.add('open');
            dom.pokeballContainer.classList.add('open-active');
            sound.playOpen();
        }
    }
    updateState();
    renderParticipantsList();
    renderHistoryList();
}

// Renders the list of already drawn participants in Column 3
function renderHistoryList() {
    dom.historyList.innerHTML = '';
    
    if (state.drawn.length === 0) {
        dom.historyList.innerHTML = `<div class="empty-list-placeholder">Nenhum treinador sorteado ainda.</div>`;
        return;
    }
    
    // Render list in chronological order (or reverse if desired, chronological matches index badges)
    state.drawn.forEach((name, idx) => {
        const li = document.createElement('li');
        li.innerHTML = `
            <div>
                <span class="badge-idx">#${idx + 1}</span>
                <span>${name}</span>
            </div>
            <button class="list-action-btn-restore" title="Colocar de volta no sorteio">
                <i class="fa-solid fa-arrow-rotate-left"></i>
            </button>
        `;
        
        // Restore/Reset this specific name back to pool
        li.querySelector('.list-action-btn-restore').addEventListener('click', () => {
            sound.playClick();
            restoreNameToPool(name);
        });
        
        dom.historyList.appendChild(li);
    });
    
    // Auto scroll history to the bottom to show latest winner
    dom.historyList.scrollTop = dom.historyList.scrollHeight;
}

// Helper: Remove name from the textarea directly
function removeNameFromInput(nameToRemove) {
    const currentLines = dom.namesInput.value.split('\n');
    const newLines = currentLines.filter(line => line.trim() !== nameToRemove);
    dom.namesInput.value = newLines.join('\n');
    updateState();
    renderParticipantsList();
}

// Helper: Remove name from drawn list so it returns to available pool
function restoreNameToPool(name) {
    state.drawn = state.drawn.filter(n => n !== name);
    updateState();
    renderParticipantsList();
    renderHistoryList();
    
    // If the restored name was currently on the encounter screen, clear it
    if (dom.encounterName.textContent === name) {
        resetBallAnimationState();
    }
}

// Fill textarea with sample data
function fillTestData() {
    sound.playClick();
    dom.namesInput.value = TEST_NAMES.slice(0, 30).join('\n');
    updateState();
    renderParticipantsList();
    renderHistoryList();
}

// Clear all inputs
function clearAll() {
    sound.playClick();
    dom.namesInput.value = '';
    state.drawn = [];
    updateState();
    renderParticipantsList();
    renderHistoryList();
    resetBallAnimationState();
}

// Restore Pokéball to original visual state
function resetBallAnimationState() {
    dom.mainPokeball.className = 'pokeball';
    dom.pokeballContainer.className = 'pokeball-container idle';
    dom.encounterBadge.classList.remove('visible');
    dom.encounterMessage.textContent = "Aguardando lançamento...";
    dom.encounterName.textContent = "---";
    dom.encounterName.className = "encounter-name";
}

/* ==========================================================================
   THE DRAW ANIMATION ENGINE
   ========================================================================== */
function generateParticles() {
    const container = dom.pokeballContainer;
    const numParticles = 24;
    const colors = ['#ff3f3f', '#ffcb05', '#3b82f6', '#10b981', '#ffffff'];
    
    for (let i = 0; i < numParticles; i++) {
        const particle = document.createElement('div');
        particle.className = 'sparkle-particle';
        
        // Random trajectory
        const angle = Math.random() * Math.PI * 2;
        const velocity = 80 + Math.random() * 120; // travel distance
        const x = Math.cos(angle) * velocity;
        const y = Math.sin(angle) * velocity;
        
        particle.style.setProperty('--x', `${x}px`);
        particle.style.setProperty('--y', `${y}px`);
        
        // Random styles
        particle.style.backgroundColor = colors[Math.floor(Math.random() * colors.length)];
        particle.style.width = `${4 + Math.random() * 8}px`;
        particle.style.height = particle.style.width;
        
        container.appendChild(particle);
        
        // Remove element after animation ends
        setTimeout(() => {
            particle.remove();
        }, 800);
    }
}

function startDraw() {
    const available = getAvailableNames();
    if (available.length === 0) return;
    
    initAudio();
    state.isDrawing = true;
    
    // Lock controls
    dom.btnDraw.disabled = true;
    dom.btnReset.disabled = true;
    dom.namesInput.disabled = true;
    dom.btnFillTest.disabled = true;
    dom.btnClearNames.disabled = true;
    dom.btnLoadJson.disabled = true;
    document.querySelectorAll('.list-action-btn, .list-action-btn-restore').forEach(b => b.disabled = true);
    
    // Choose winner immediately, but display after animation
    const randomIndex = Math.floor(Math.random() * available.length);
    const winner = available[randomIndex];
    
    // Reset any previous open state of the ball
    dom.mainPokeball.className = 'pokeball';
    dom.pokeballContainer.className = 'pokeball-container'; // removes idle float
    dom.encounterBadge.classList.remove('visible');
    dom.encounterName.className = "encounter-name";
    
    // PHASE 1: Wobble/Shake (1.5s total)
    // We shake it three times, with shake sound plays
    dom.mainPokeball.classList.add('shake');
    dom.encounterMessage.textContent = "Capturando sinais...";
    dom.encounterName.textContent = "? ? ?";
    
    sound.playShake();
    
    let shakeCount = 0;
    const shakeInterval = setInterval(() => {
        shakeCount++;
        if (shakeCount < 3) {
            sound.playShake();
        } else {
            clearInterval(shakeInterval);
        }
    }, 450);
    
    setTimeout(() => {
        // PHASE 2: Spin/Charge (1.2s)
        dom.mainPokeball.classList.remove('shake');
        dom.mainPokeball.classList.add('spin');
        dom.encounterMessage.textContent = "Sincronizando pokébola...";
        
        sound.playSpin(1.2);
        
        setTimeout(() => {
            // PHASE 3: Open & Burst
            dom.mainPokeball.classList.remove('spin');
            dom.mainPokeball.classList.add('open');
            dom.pokeballContainer.classList.add('open-active');
            
            sound.playOpen();
            generateParticles();
            
            // Wait slightly for particle bloom before showing winner & fanfare
            setTimeout(() => {
                sound.playFanfare();
                
                dom.encounterBadge.classList.add('visible');
                dom.encounterMessage.textContent = "Eu escolho você!";
                dom.encounterName.textContent = winner;
                dom.encounterName.classList.add('winner-active');
                
                // Add to drawn array
                state.drawn.push(winner);
                
                // Unlock and update state
                state.isDrawing = false;
                dom.btnReset.disabled = false;
                dom.namesInput.disabled = false;
                dom.btnFillTest.disabled = false;
                dom.btnClearNames.disabled = false;
                dom.btnLoadJson.disabled = false;
                
                updateState();
                renderParticipantsList();
                renderHistoryList();
                
            }, 200);
            
        }, 1200);
        
    }, 1500);
}

/* ==========================================================================
   JSON IMPORT & EXPORT FUNCTIONALITY
   ========================================================================== */
function exportResultsToJSON() {
    sound.playClick();
    if (state.drawn.length === 0) return;
    
    const dataStr = JSON.stringify({
        timestamp: new Date().toISOString(),
        sorteados: state.drawn,
        restantes: getAvailableNames()
    }, null, 2);
    
    const blob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    
    const link = document.createElement('a');
    link.href = url;
    
    // Formatted name with date
    const dateStr = new Date().toISOString().split('T')[0];
    link.download = `sorteio_pokemon_${dateStr}.json`;
    
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
}

function importResultsFromJSON(event) {
    const file = event.target.files[0];
    if (!file) return;
    
    sound.playClick();
    
    const reader = new FileReader();
    reader.onload = function(e) {
        try {
            const data = JSON.parse(e.target.result);
            
            // Check if required fields exist
            if (!data || (!Array.isArray(data.sorteados) && !Array.isArray(data.restantes))) {
                alert("Erro: O arquivo JSON não está no formato correto de sorteio.");
                return;
            }
            
            const sorteados = Array.isArray(data.sorteados) ? data.sorteados : [];
            const restantes = Array.isArray(data.restantes) ? data.restantes : [];
            
            // Reconstruct the state
            const allParticipants = sorteados.concat(restantes);
            dom.namesInput.value = allParticipants.join('\n');
            state.drawn = sorteados;
            
            // Reset Pokeball view to initial/idle state, just in case
            resetBallAnimationState();
            
            updateState();
            renderParticipantsList();
            renderHistoryList();
            
            alert("Sorteio carregado com sucesso!");
        } catch (err) {
            console.error("Erro ao ler o arquivo JSON:", err);
            alert("Erro: Não foi possível ler o arquivo JSON.");
        } finally {
            // Reset file input so same file can be loaded again if needed
            dom.fileInputJson.value = '';
        }
    };
    reader.readAsText(file);
}

/* ==========================================================================
   EVENT LISTENERS & STARTUP
   ========================================================================== */
function setupEventListeners() {
    // Input text listener
    dom.namesInput.addEventListener('input', () => {
        updateState();
        renderParticipantsList();
    });
    
    // Control buttons
    dom.btnFillTest.addEventListener('click', fillTestData);
    dom.btnClearNames.addEventListener('click', clearAll);
    dom.btnReset.addEventListener('click', () => {
        sound.playClick();
        state.drawn = [];
        updateState();
        renderParticipantsList();
        renderHistoryList();
        resetBallAnimationState();
    });
    
    // Draw button and click directly on Pokeball
    dom.btnDraw.addEventListener('click', startDraw);
    dom.pokeballContainer.addEventListener('click', (e) => {
        // Prevent clicks on particles or if it's already drawing
        if (state.isDrawing) return;
        if (getAvailableNames().length === 0) return;
        
        // Only trigger draw if ball is clicked
        if (e.target.closest('#main-pokeball')) {
            startDraw();
        }
    });
    
    // Export button
    dom.btnSaveJson.addEventListener('click', exportResultsToJSON);
    
    // Import button & file input listeners
    dom.btnLoadJson.addEventListener('click', () => {
        sound.playClick();
        dom.fileInputJson.click();
    });
    dom.fileInputJson.addEventListener('change', importResultsFromJSON);
}

// Initialise Application
document.addEventListener('DOMContentLoaded', () => {
    setupEventListeners();
    loadFromLocalStorage();
    resetBallAnimationState();
});

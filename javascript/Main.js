// ============ DATA MANAGEMENT ============
const DEFAULT_REWARDS = [
    { id: 1, name: 'Snack Break', icon: '🍕', cost: 20 },
    { id: 2, name: '30min Gaming', icon: '🎮', cost: 40 },
    { id: 3, name: 'Watch an Episode', icon: '📺', cost: 35 },
    { id: 4, name: 'Social Media Time', icon: '📱', cost: 15 },
    { id: 5, name: 'Dessert Treat', icon: '🍦', cost: 25 }
];

const HABIT_TRIGGERS = {
    morning: 'After I wake up',
    breakfast: 'After breakfast',
    lunch: 'After lunch',
    afternoon: 'In the afternoon',
    dinner: 'After dinner',
    evening: 'Before bed'
};

let data = {
    goals: [],
    rewards: [...DEFAULT_REWARDS],
    completedTasks: [], // { date, goalId, gems }
    streakData: {
        current: 0,
        longest: 0,
        lastActiveDate: null
    },
    gems: 0,
    mercyDaysUsed: 0,
    dailyProgress: {} // { 'YYYY-MM-DD': { completed: [], totalGems: 0 } }
};

let timerInterval = null;
let timerSeconds = 0;
let isTimerRunning = false;
let currentFocusIndex = 0;
let heatmapChart = null;

// ============ LOCAL STORAGE ============
function saveData() {
    localStorage.setItem('consistencyQuestData', JSON.stringify(data));
}

function loadData() {
    const saved = localStorage.getItem('consistencyQuestData');
    if (saved) {
        data = JSON.parse(saved);
        // Ensure rewards have defaults if empty
        if (!data.rewards || data.rewards.length === 0) {
            data.rewards = [...DEFAULT_REWARDS];
        }
        if (!data.dailyProgress) {
            data.dailyProgress = {};
        }
    }
}

// ============ DATE UTILITIES ============
function getToday() {
    return new Date().toISOString().split('T')[0];
}

function getYesterday() {
    const d = new Date();
    d.setDate(d.getDate() - 1);
    return d.toISOString().split('T')[0];
}

function formatDate(date) {
    return new Date(date).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
}

// ============ STREAK MANAGEMENT ============
function checkAndUpdateStreak() {
    const today = getToday();
    const yesterday = getYesterday();
    const lastActive = data.streakData.lastActiveDate;

    if (!lastActive) {
        // First time user
        return;
    }

    if (lastActive === today) {
        // Already active today
        return;
    }

    if (lastActive === yesterday) {
        // Continue streak
        return;
    }

    // Streak broken - show mercy day option
    if (data.gems >= 50) {
        document.getElementById('mercySection').style.display = 'block';
    } else {
        // Reset streak
        data.streakData.current = 0;
        saveData();
    }
}

function useMercyDay() {
    if (data.gems >= 50) {
        data.gems -= 50;
        data.mercyDaysUsed++;
        data.streakData.lastActiveDate = getYesterday();
        document.getElementById('mercySection').style.display = 'none';
        saveData();
        updateUI();
        showToast('Mercy Day used! Your streak is saved! 🛡️', 'success');
    } else {
        showToast('Not enough gems for Mercy Day', 'warning');
    }
}

function updateStreak() {
    const today = getToday();
    const todayProgress = data.dailyProgress[today];

    if (todayProgress && todayProgress.completed.length > 0) {
        const lastActive = data.streakData.lastActiveDate;
        const yesterday = getYesterday();

        if (lastActive !== today) {
            if (lastActive === yesterday || !lastActive) {
                data.streakData.current++;
            } else {
                data.streakData.current = 1;
            }
            data.streakData.lastActiveDate = today;
        }

        if (data.streakData.current > data.streakData.longest) {
            data.streakData.longest = data.streakData.current;
        }
    }

    saveData();
}

// ============ GOALS MANAGEMENT ============
function openGoalModal() {
    document.getElementById('goalModal').classList.add('active');
    updateHabitPreview();
}

function closeGoalModal() {
    document.getElementById('goalModal').classList.remove('active');
    document.getElementById('goalForm').reset();
}

function updateHabitPreview() {
    const stack = document.getElementById('habitStack').value;
    const duration = document.getElementById('goalDuration').value;
    const title = document.getElementById('goalTitle').value || 'this goal';
    const customHabit = document.getElementById('customHabit').value;

    let trigger = HABIT_TRIGGERS[stack] || customHabit || 'At my chosen time';

    document.getElementById('habitPreviewText').textContent =
        `"${trigger}, I will work on ${title} for ${duration} minutes."`;

    document.getElementById('customHabitGroup').style.display =
        stack === 'custom' ? 'block' : 'none';
}

function saveGoal(e) {
    e.preventDefault();

    const stack = document.getElementById('habitStack').value;
    const customHabit = document.getElementById('customHabit').value;

    const goal = {
        id: Date.now(),
        title: document.getElementById('goalTitle').value,
        duration: parseInt(document.getElementById('goalDuration').value),
        target: parseInt(document.getElementById('goalTarget').value),
        habitStack: stack === 'custom' ? customHabit : HABIT_TRIGGERS[stack],
        gems: parseInt(document.getElementById('goalGems').value),
        completedDays: 0,
        createdAt: getToday()
    };

    data.goals.push(goal);
    saveData();
    closeGoalModal();
    updateUI();
    showToast('New goal created! Let\'s crush it! 💪', 'success');
}

function deleteGoal(goalId) {
    if (confirm('Are you sure you want to delete this goal?')) {
        data.goals = data.goals.filter(g => g.id !== goalId);
        saveData();
        updateUI();
        showToast('Goal removed', 'warning');
    }
}

function setFocusGoal(goalId) {
    const index = data.goals.findIndex(g => g.id === goalId);
    if (index !== -1) {
        currentFocusIndex = index;
        updateFocusSection();
    }
}

// ============ TASK COMPLETION ============
function completeCurrentTask() {
    if (data.goals.length === 0) {
        showToast('Add a goal first!', 'warning');
        return;
    }

    const goal = data.goals[currentFocusIndex];
    if (!goal) return;

    const today = getToday();

    // Initialize daily progress
    if (!data.dailyProgress[today]) {
        data.dailyProgress[today] = { completed: [], totalGems: 0 };
    }

    // Check if already completed today
    if (data.dailyProgress[today].completed.includes(goal.id)) {
        showToast('Already completed this goal today!', 'warning');
        return;
    }

    // Complete the task
    data.dailyProgress[today].completed.push(goal.id);
    data.dailyProgress[today].totalGems += goal.gems;
    data.gems += goal.gems;
    goal.completedDays++;

    // Stop timer
    if (isTimerRunning) {
        toggleTimer();
    }
    timerSeconds = 0;

    updateStreak();
    saveData();

    // Show celebration
    showCelebration(goal.gems);

    // Move to next uncompleted goal
    moveToNextGoal();
    updateUI();
}

function moveToNextGoal() {
    const today = getToday();
    const completedToday = data.dailyProgress[today]?.completed || [];

    for (let i = 0; i < data.goals.length; i++) {
        const nextIndex = (currentFocusIndex + 1 + i) % data.goals.length;
        if (!completedToday.includes(data.goals[nextIndex].id)) {
            currentFocusIndex = nextIndex;
            return;
        }
    }
    // All goals completed
    currentFocusIndex = 0;
}

function skipTask() {
    if (data.goals.length <= 1) return;
    currentFocusIndex = (currentFocusIndex + 1) % data.goals.length;
    updateFocusSection();
}

// ============ TIMER ============
function toggleTimer() {
    const btn = document.getElementById('startTimerBtn');

    if (isTimerRunning) {
        clearInterval(timerInterval);
        isTimerRunning = false;
        btn.innerHTML = '▶️ Resume';
    } else {
        timerInterval = setInterval(() => {
            timerSeconds++;
            updateTimerDisplay();
        }, 1000);
        isTimerRunning = true;
        btn.innerHTML = '⏸️ Pause';
    }
}

function updateTimerDisplay() {
    const minutes = Math.floor(timerSeconds / 60);
    const seconds = timerSeconds % 60;
    document.getElementById('focusTimer').textContent =
        `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
}

// ============ REWARDS ============
function openRewardModal() {
    document.getElementById('rewardModal').classList.add('active');
}

function closeRewardModal() {
    document.getElementById('rewardModal').classList.remove('active');
    document.getElementById('rewardForm').reset();
}

function saveReward(e) {
    e.preventDefault();

    const reward = {
        id: Date.now(),
        name: document.getElementById('rewardName').value,
        icon: document.getElementById('rewardIcon').value,
        cost: parseInt(document.getElementById('rewardCost').value)
    };

    data.rewards.push(reward);
    saveData();
    closeRewardModal();
    updateUI();
    showToast('New reward added! 🎁', 'success');
}

function claimReward(rewardId) {
    const reward = data.rewards.find(r => r.id === rewardId);
    if (!reward) return;

    if (data.gems >= reward.cost) {
        data.gems -= reward.cost;
        saveData();
        updateUI();
        showToast(`Enjoy your ${reward.name}! ${reward.icon}`, 'success');
    } else {
        showToast('Not enough gems! Keep going! 💪', 'warning');
    }
}

// ============ UI UPDATES ============
function updateUI() {
    updateStats();
    updateFocusSection();
    updateGoalsList();
    updateRewardsList();
    updateProgressBar();
    updateWeekCalendar();
    updateHeatmap();
}

function updateStats() {
    document.getElementById('totalGems').textContent = data.gems;
    document.getElementById('currentStreak').textContent = data.streakData.current;
    document.getElementById('mercyDays').textContent = Math.floor(data.gems / 50);
    document.getElementById('streakDays').textContent = data.streakData.current;
    document.getElementById('longestStreak').textContent = data.streakData.longest;

    const totalCompleted = data.goals.reduce((sum, g) => sum + g.completedDays, 0);
    document.getElementById('totalCompleted').textContent = totalCompleted;

    const totalDays = Object.keys(data.dailyProgress).length;
    document.getElementById('totalDays').textContent = totalDays;
}

function updateFocusSection() {
    if (data.goals.length === 0) {
        document.getElementById('focusTask').textContent = 'Set your first goal to begin!';
        document.getElementById('focusHabitStack').textContent = '';
        return;
    }

    const goal = data.goals[currentFocusIndex];
    const today = getToday();
    const completedToday = data.dailyProgress[today]?.completed || [];
    const isCompleted = completedToday.includes(goal.id);

    document.getElementById('focusTask').textContent = goal.title + (isCompleted ? ' ✓' : '');
    document.getElementById('focusHabitStack').textContent =
        `📍 ${goal.habitStack}, I will work on this for ${goal.duration} minutes`;
}

function updateGoalsList() {
    const container = document.getElementById('goalsList');
    const today = getToday();
    const completedToday = data.dailyProgress[today]?.completed || [];

    if (data.goals.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <div class="empty-state-icon">🎯</div>
                <p>No goals yet. Add your first goal to start your journey!</p>
            </div>
        `;
        return;
    }

    container.innerHTML = data.goals.map(goal => {
        const isCompleted = completedToday.includes(goal.id);
        const progress = Math.round((goal.completedDays / goal.target) * 100);

        return `
            <div class="goal-item ${isCompleted ? 'completed' : ''}">
                <div class="goal-checkbox ${isCompleted ? 'checked' : ''}" 
                     onclick="${isCompleted ? '' : `setFocusGoal(${goal.id}); completeCurrentTask();`}">
                    ${isCompleted ? '✓' : ''}
                </div>
                <div class="goal-content">
                    <div class="goal-title">${goal.title}</div>
                    <div class="goal-habit-stack">📍 ${goal.habitStack}</div>
                    <div class="goal-meta">
                        ${goal.completedDays}/${goal.target} days (${progress}%) • ${goal.duration}min • +${goal.gems}💎
                    </div>
                </div>
                <div class="goal-actions">
                    <button class="btn-icon focus" onclick="setFocusGoal(${goal.id})" title="Set as focus">
                        ⚡
                    </button>
                    <button class="btn-icon delete" onclick="deleteGoal(${goal.id})" title="Delete">
                        🗑️
                    </button>
                </div>
            </div>
        `;
    }).join('');
}

function updateRewardsList() {
    const container = document.getElementById('rewardsList');

    container.innerHTML = data.rewards.map(reward => `
        <div class="reward-item">
            <div class="reward-info">
                <div class="reward-icon">${reward.icon}</div>
                <div>
                    <div style="font-weight: 600;">${reward.name}</div>
                    <div class="reward-cost">${reward.cost} 💎</div>
                </div>
            </div>
            <button class="btn ${data.gems >= reward.cost ? 'btn-success' : 'btn-secondary'}" 
                    onclick="claimReward(${reward.id})"
                    ${data.gems >= reward.cost ? '' : 'disabled'}>
                Claim
            </button>
        </div>
    `).join('');
}

function updateProgressBar() {
    const today = getToday();
    const completedToday = data.dailyProgress[today]?.completed || [];
    const total = data.goals.length;
    const completed = completedToday.length;
    const percentage = total > 0 ? Math.round((completed / total) * 100) : 0;
    const gemsToday = data.dailyProgress[today]?.totalGems || 0;

    document.getElementById('progressBar').style.width = percentage + '%';
    document.getElementById('progressBar').textContent = percentage + '%';
    document.getElementById('progressText').textContent = `${completed} of ${total} tasks completed`;
    document.getElementById('gemsToday').textContent = `+${gemsToday} gems earned today`;
}

function updateWeekCalendar() {
    const container = document.getElementById('weekCalendar');
    const today = new Date();
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

    let html = '';
    for (let i = 6; i >= 0; i--) {
        const date = new Date(today);
        date.setDate(date.getDate() - i);
        const dateStr = date.toISOString().split('T')[0];
        const dayProgress = data.dailyProgress[dateStr];
        const isToday = i === 0;

        let status = '';
        if (dayProgress && dayProgress.completed.length > 0) {
            status = 'completed';
        } else if (!isToday && dateStr > (data.goals[0]?.createdAt || dateStr)) {
            status = 'missed';
        }

        html += `
            <div class="calendar-day ${status} ${isToday ? 'today' : ''}">
                <div class="calendar-day-label">${days[date.getDay()]}</div>
                <div>${date.getDate()}</div>
            </div>
        `;
    }
    container.innerHTML = html;
}

function updateHeatmap() {
    const ctx = document.getElementById('heatmapChart').getContext('2d');

    // Generate last 30 days data
    const labels = [];
    const values = [];
    const colors = [];

    for (let i = 29; i >= 0; i--) {
        const date = new Date();
        date.setDate(date.getDate() - i);
        const dateStr = date.toISOString().split('T')[0];

        labels.push(date.getDate() + '/' + (date.getMonth() + 1));

        const dayProgress = data.dailyProgress[dateStr];
        const completed = dayProgress?.completed?.length || 0;
        values.push(completed);

        // Color based on completion
        if (completed === 0) {
            colors.push('rgba(239, 68, 68, 0.3)');
        } else if (completed < data.goals.length) {
            colors.push('rgba(245, 158, 11, 0.7)');
        } else {
            colors.push('rgba(16, 185, 129, 0.8)');
        }
    }

    if (heatmapChart) {
        heatmapChart.destroy();
    }

    heatmapChart = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: labels,
            datasets: [{
                label: 'Tasks Completed',
                data: values,
                backgroundColor: colors,
                borderRadius: 4,
                borderSkipped: false,
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: false
                },
                tooltip: {
                    backgroundColor: '#1e293b',
                    titleColor: '#f8fafc',
                    bodyColor: '#94a3b8',
                    padding: 12,
                    cornerRadius: 8
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        stepSize: 1,
                        color: '#94a3b8'
                    },
                    grid: {
                        color: 'rgba(148, 163, 184, 0.1)'
                    }
                },
                x: {
                    ticks: {
                        color: '#94a3b8',
                        maxRotation: 45,
                        minRotation: 45
                    },
                    grid: {
                        display: false
                    }
                }
            }
        }
    });
}

// ============ NOTIFICATIONS ============
function showToast(message, type = 'success') {
    const toast = document.getElementById('toast');
    const icon = document.getElementById('toastIcon');
    const msg = document.getElementById('toastMessage');

    toast.className = `toast ${type}`;
    icon.textContent = type === 'success' ? '✓' : '⚠️';
    msg.textContent = message;

    toast.classList.add('active');
    setTimeout(() => toast.classList.remove('active'), 3000);
}

function showCelebration(gems) {
    document.getElementById('celebrationGems').textContent = `+${gems} 💎`;
    document.getElementById('celebration').classList.add('active');
}

function closeCelebration() {
    document.getElementById('celebration').classList.remove('active');
}

// ============ EVENT LISTENERS ============
document.getElementById('habitStack').addEventListener('change', updateHabitPreview);
document.getElementById('goalDuration').addEventListener('input', updateHabitPreview);
document.getElementById('goalTitle').addEventListener('input', updateHabitPreview);
document.getElementById('customHabit').addEventListener('input', updateHabitPreview);

// Close modals on outside click
document.querySelectorAll('.modal-overlay').forEach(modal => {
    modal.addEventListener('click', (e) => {
        if (e.target === modal) {
            modal.classList.remove('active');
        }
    });
});

// ============ INITIALIZATION ============
function init() {
    loadData();
    checkAndUpdateStreak();
    updateUI();
}

// Run on page load
init();

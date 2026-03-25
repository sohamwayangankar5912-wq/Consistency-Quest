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
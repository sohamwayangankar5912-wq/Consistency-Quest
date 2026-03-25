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
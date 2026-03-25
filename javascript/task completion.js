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

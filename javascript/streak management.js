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

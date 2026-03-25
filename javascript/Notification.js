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


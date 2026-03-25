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

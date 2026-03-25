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

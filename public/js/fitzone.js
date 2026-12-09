document.addEventListener('DOMContentLoaded', () => {
    if (window.lucide) {
        window.lucide.createIcons();
    }

    // Auto-fill exercise name when exercise dropdown changes
    const exerciseSelect = document.getElementById('exerciseSelect');
    const exerciseNameInput = document.getElementById('exerciseNameInput');
    if (exerciseSelect && exerciseNameInput) {
        exerciseSelect.addEventListener('change', () => {
            const selectedOption = exerciseSelect.options[exerciseSelect.selectedIndex];
            if (selectedOption && selectedOption.value) {
                exerciseNameInput.value = selectedOption.text.split(' (')[0].trim();
            }
        });
    }
});

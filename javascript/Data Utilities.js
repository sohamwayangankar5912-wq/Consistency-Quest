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
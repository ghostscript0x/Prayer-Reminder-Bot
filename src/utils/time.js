// Time utility functions

function formatTime(date) {
    return date.toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: false
    });
}

function getCurrentDate() {
    return new Date().toISOString().split('T')[0];
}

function getCurrentTime() {
    return new Date().toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: false
    });
}

function parseTime(timeStr) {
    const [hours, minutes] = timeStr.split(':').map(Number);
    const date = new Date();
    date.setHours(hours, minutes, 0, 0);
    return date;
}

function isTimePassed(timeStr, referenceDate = new Date()) {
    const prayerTime = parseTime(timeStr);
    return prayerTime < referenceDate;
}

function getTimeDifference(timeStr, referenceDate = new Date()) {
    const prayerTime = parseTime(timeStr);
    return prayerTime - referenceDate;
}

function getTimezoneFromCoordinates(lat, lon) {
    // Simplified timezone detection - in production use a proper API
    // This is a basic implementation
    if (lon >= -30 && lon <= 30) {
        return 'UTC';
    } else if (lon > 30) {
        return 'UTC+3'; // Example for Middle East
    } else {
        return 'UTC-5'; // Example for Americas
    }
}

module.exports = {
    formatTime,
    getCurrentDate,
    getCurrentTime,
    parseTime,
    isTimePassed,
    getTimeDifference,
    getTimezoneFromCoordinates
};
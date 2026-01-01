const axios = require('axios');

// Cache for prayer times (24h)
const prayerCache = new Map();

class PrayerTimesService {
    async getPrayerTimes(lat, lon, date = null, madhab = 'shafi', ramadanMode = false) {
        const cacheKey = `${lat}_${lon}_${madhab}_${ramadanMode}_${date || 'today'}`;
        const cached = prayerCache.get(cacheKey);

        if (cached && this.isCacheValid(cached.timestamp)) {
            return cached.data;
        }

        try {
            const method = madhab === 'hanafi' ? 1 : 0; // 0 for Shafi and Maliki, 1 for Hanafi
            const dateParam = date ? `&date=${date}` : '';

            const url = `https://api.aladhan.com/v1/timings?latitude=${lat}&longitude=${lon}&method=${method}${dateParam}`;

            const response = await axios.get(url, { timeout: 10000 });

            if (response.data.code === 200) {
                const timings = response.data.data.timings;
                const prayerData = {
                    fajr: timings.Fajr,
                    dhuhr: timings.Dhuhr,
                    asr: timings.Asr,
                    maghrib: timings.Maghrib,
                    isha: timings.Isha
                };

                // Add Ramadan-specific times if enabled
                if (ramadanMode && this.isRamadan()) {
                    prayerData.suhoor = timings.Imsak; // Approximate Suhoor end time
                    prayerData.iftar = timings.Maghrib;
                    prayerData.taraweeh = this.calculateTaraweehTime(timings.Isha);
                }

                // Cache the result
                prayerCache.set(cacheKey, {
                    data: prayerData,
                    timestamp: Date.now()
                });

                return prayerData;
            } else {
                throw new Error('Invalid API response');
            }
        } catch (error) {
            console.error('Error fetching prayer times:', error.message);

            // Return fallback times if API fails
            return this.getFallbackPrayerTimes(ramadanMode);
        }
    }

    isCacheValid(timestamp) {
        const CACHE_DURATION = 24 * 60 * 60 * 1000; // 24 hours
        return Date.now() - timestamp < CACHE_DURATION;
    }

    getFallbackPrayerTimes(ramadanMode = false) {
        // Fallback prayer times (can be improved with offline calculations)
        const baseTimes = {
            fajr: '05:30',
            dhuhr: '12:00',
            asr: '15:30',
            maghrib: '18:00',
            isha: '19:30'
        };

        if (ramadanMode && this.isRamadan()) {
            baseTimes.suhoor = '04:30';
            baseTimes.iftar = '18:00';
            baseTimes.taraweeh = '20:00';
        }

        return baseTimes;
    }

    isRamadan() {
        // Simple Ramadan detection - in production, use Islamic calendar API
        const now = new Date();
        const year = now.getFullYear();
        // Approximate Ramadan dates (this is a simplification)
        const ramadanStart = new Date(year, 2, 22); // March 22 (approximate)
        const ramadanEnd = new Date(year, 3, 21);   // April 21 (approximate)

        return now >= ramadanStart && now <= ramadanEnd;
    }

    calculateTaraweehTime(ishaTime) {
        // Taraweeh is typically 1-1.5 hours after Isha
        const [hours, minutes] = ishaTime.split(':').map(Number);
        const taraweehHours = hours + 1;
        return `${taraweehHours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`;
    }

    // Convert prayer time string to Date object for scheduling
    parsePrayerTime(timeStr, date = new Date()) {
        const [hours, minutes] = timeStr.split(':').map(Number);
        const prayerTime = new Date(date);
        prayerTime.setHours(hours, minutes, 0, 0);
        return prayerTime;
    }

    // Get next prayer time
    getNextPrayer(prayerTimes, currentTime = new Date()) {
        const prayers = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];

        for (const prayer of prayers) {
            const prayerTime = this.parsePrayerTime(prayerTimes[prayer], currentTime);
            if (prayerTime > currentTime) {
                return { name: prayer, time: prayerTime };
            }
        }

        // If all prayers passed, return tomorrow's Fajr
        const tomorrow = new Date(currentTime);
        tomorrow.setDate(tomorrow.getDate() + 1);
        const fajrTime = this.parsePrayerTime(prayerTimes.fajr, tomorrow);
        return { name: 'fajr', time: fajrTime };
    }

    // Clear expired cache entries
    clearExpiredCache() {
        const now = Date.now();
        const CACHE_DURATION = 24 * 60 * 60 * 1000;

        for (const [key, value] of prayerCache.entries()) {
            if (now - value.timestamp > CACHE_DURATION) {
                prayerCache.delete(key);
            }
        }
    }
}

module.exports = new PrayerTimesService();
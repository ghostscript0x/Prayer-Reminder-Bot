const db = require('../db/database');
const prayerTimesService = require('./prayerTimes');

class RemindersService {
    constructor(bot) {
        this.bot = bot;
    }

    // Send immediate reminder for a specific prayer
    async sendImmediateReminder(telegramId, prayerName) {
        try {
            const prayerEmojis = {
                fajr: '🌅',
                dhuhr: '☀️',
                asr: '🌇',
                maghrib: '🌆',
                isha: '🌙'
            };

            const emoji = prayerEmojis[prayerName] || '🕌';
            const capitalizedPrayer = prayerName.charAt(0).toUpperCase() + prayerName.slice(1);

            const message = `${emoji} Time for ${capitalizedPrayer} prayer\n\nMay Allah accept your Salah 🤲`;

            await this.bot.telegram.sendMessage(telegramId, message);

            // Log the reminder
            const user = await db.getUser(telegramId);
            if (user) {
                await db.logAction(user.id, `manual_reminder_${prayerName}`);
            }

            return true;
        } catch (error) {
            console.error(`Error sending immediate reminder for ${prayerName} to ${telegramId}:`, error);
            return false;
        }
    }

    // Send reminder 10 minutes before prayer
    async sendPrePrayerReminder(telegramId, prayerName, minutesBefore = 10) {
        try {
            const prayerEmojis = {
                fajr: '🌅',
                dhuhr: '☀️',
                asr: '🌇',
                maghrib: '🌆',
                isha: '🌙'
            };

            const emoji = prayerEmojis[prayerName] || '🕌';
            const capitalizedPrayer = prayerName.charAt(0).toUpperCase() + prayerName.slice(1);

            const message = `${emoji} ${capitalizedPrayer} prayer in ${minutesBefore} minutes\n\nPrepare yourself for Salah 🤲`;

            await this.bot.telegram.sendMessage(telegramId, message);

            return true;
        } catch (error) {
            console.error(`Error sending pre-prayer reminder for ${prayerName} to ${telegramId}:`, error);
            return false;
        }
    }

    // Send missed prayer alert with escalation
    async sendMissedPrayerAlert(telegramId, prayerName, escalationLevel = 1) {
        try {
            const capitalizedPrayer = prayerName.charAt(0).toUpperCase() + prayerName.slice(1);

            let message = '';
            switch (escalationLevel) {
                case 1:
                    message = `⏰ Gentle reminder: You missed ${capitalizedPrayer} prayer today.\n\nMake it up when you can. Allah is Most Forgiving 🤲`;
                    break;
                case 2:
                    message = `🔔 ${capitalizedPrayer} prayer was missed today.\n\nRemember: "Indeed, prayer has been decreed upon the believers a decree of specified times." (4:103)\n\nPerform it now to regain Allah's pleasure 💙`;
                    break;
                case 3:
                    message = `🚨 Important: ${capitalizedPrayer} prayer still pending.\n\nDon't let the day end without completing your obligations. Your Lord is waiting for your worship 🤲`;
                    break;
                default:
                    message = `💔 Final reminder for ${capitalizedPrayer}.\n\nComplete your prayer before it's too late. May Allah guide us all to righteousness 🙏`;
            }

            await this.bot.telegram.sendMessage(telegramId, message);

            return true;
        } catch (error) {
            console.error(`Error sending missed prayer alert for ${prayerName} to ${telegramId}:`, error);
            return false;
        }
    }

    // Schedule escalation reminders for missed prayers
    async scheduleEscalationReminders(telegramId, prayerName, prayerTime) {
        const escalationTimes = [
            1 * 60 * 60 * 1000, // 1 hour after prayer time
            3 * 60 * 60 * 1000, // 3 hours after
            6 * 60 * 60 * 1000, // 6 hours after
        ];

        escalationTimes.forEach((delay, index) => {
            setTimeout(async () => {
                // Check if prayer was completed in the meantime
                const user = await this.getUserByTelegramId(telegramId);
                if (!user) return;

                const today = new Date().toISOString().split('T')[0];
                const todaysPrayers = await this.getTodaysPrayers(user.id, today);

                if (!todaysPrayers[prayerName]) {
                    await this.sendMissedPrayerAlert(telegramId, prayerName, index + 1);
                }
            }, delay);
        });
    }

    // Helper methods (these should be moved to a shared location)
    async getUserByTelegramId(telegramId) {
        // This should be implemented in database.js
        return new Promise((resolve, reject) => {
            const db = require('../db/database');
            db.db.get('SELECT * FROM users WHERE telegram_id = ?', [telegramId], (err, row) => {
                if (err) reject(err);
                else resolve(row);
            });
        });
    }

    async getTodaysPrayers(userId, date) {
        return new Promise((resolve, reject) => {
            const db = require('../db/database');
            db.db.get('SELECT * FROM prayers WHERE user_id = ? AND date = ?', [userId, date], (err, row) => {
                if (err) reject(err);
                else resolve(row || { fajr: false, dhuhr: false, asr: false, maghrib: false, isha: false });
            });
        });
    }

    // Send daily summary reminder
    async sendDailySummary(telegramId) {
        try {
            const user = await db.getUser(telegramId);
            if (!user) return false;

            const today = new Date().toISOString().split('T')[0];
            const todaysPrayers = await db.getTodaysPrayers(user.id, today);

            const completed = Object.values(todaysPrayers).filter(Boolean).length;
            const total = 5;

            let message = `📋 Daily Prayer Summary\n\n`;
            message += `Completed: ${completed}/${total}\n\n`;

            if (completed < total) {
                message += `Don't forget to complete your remaining prayers today 🤲`;
            } else {
                message += `Alhamdulillah! All prayers completed today! 🕌`;
            }

            await this.bot.telegram.sendMessage(telegramId, message);

            return true;
        } catch (error) {
            console.error(`Error sending daily summary to ${telegramId}:`, error);
            return false;
        }
    }
}

module.exports = RemindersService;
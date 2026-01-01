const cron = require('node-cron');
const db = require('../db/database');
const prayerTimesService = require('./prayerTimes');

let schedulerInstance = null;

class SchedulerService {
    constructor(bot = null) {
        if (schedulerInstance) {
            if (bot) schedulerInstance.bot = bot;
            return schedulerInstance;
        }
        this.bot = bot;
        this.scheduledJobs = new Map(); // userId -> cron jobs
        schedulerInstance = this;
    }

    // Schedule daily reminders for a user
    async scheduleUserReminders(user) {
        if (!user.lat || !user.lon) return;

        try {
            // Cancel existing jobs for this user
            this.cancelUserReminders(user.telegram_id);

            // Get today's prayer times
            const prayerTimes = await prayerTimesService.getPrayerTimes(user.lat, user.lon, null, user.madhab, user.ramadan_mode);

            // Schedule reminders for each prayer
            const prayers = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];
            const jobs = [];

            prayers.forEach(prayer => {
                const job = this.schedulePrayerReminder(user.telegram_id, prayer, prayerTimes[prayer]);
                if (job) jobs.push(job);
            });

            // Schedule Ramadan-specific reminders
            if (user.ramadan_mode && prayerTimesService.isRamadan()) {
                if (prayerTimes.suhoor) {
                    const suhoorJob = this.scheduleRamadanReminder(user.telegram_id, 'suhoor', prayerTimes.suhoor);
                    if (suhoorJob) jobs.push(suhoorJob);
                }
                if (prayerTimes.iftar) {
                    const iftarJob = this.scheduleRamadanReminder(user.telegram_id, 'iftar', prayerTimes.iftar);
                    if (iftarJob) jobs.push(iftarJob);
                }
                if (prayerTimes.taraweeh) {
                    const taraweehJob = this.scheduleRamadanReminder(user.telegram_id, 'taraweeh', prayerTimes.taraweeh);
                    if (taraweehJob) jobs.push(taraweehJob);
                }
            }

            // Store jobs reference
            this.scheduledJobs.set(user.telegram_id, jobs);



        } catch (error) {
            console.error(`Error scheduling reminders for user ${user.telegram_id}:`, error);
        }
    }

    // Schedule a single prayer reminder
    schedulePrayerReminder(telegramId, prayerName, prayerTime) {
        try {
            const [hours, minutes] = prayerTime.split(':');
            const cronExpression = `${minutes} ${hours} * * *`;

            const job = cron.schedule(cronExpression, async () => {
                await this.sendPrayerReminder(telegramId, prayerName);
            }, {
                timezone: 'UTC' // TODO: Use user's timezone
            });

            return job;
        } catch (error) {
            console.error(`Error scheduling ${prayerName} reminder for ${telegramId}:`, error);
            return null;
        }
    }

    // Schedule Ramadan-specific reminders
    scheduleRamadanReminder(telegramId, eventName, eventTime) {
        try {
            const [hours, minutes] = eventTime.split(':');
            const cronExpression = `${minutes} ${hours} * * *`;

            const job = cron.schedule(cronExpression, async () => {
                await this.sendRamadanReminder(telegramId, eventName);
            }, {
                timezone: 'UTC'
            });

            return job;
        } catch (error) {
            console.error(`Error scheduling ${eventName} reminder for ${telegramId}:`, error);
            return null;
        }
    }

    // Send Ramadan-specific reminder
    async sendRamadanReminder(telegramId, eventName) {
        try {
            const user = await this.getUserByTelegramId(telegramId);
            const language = user?.language || 'en';

            let message = '';
            switch (eventName) {
                case 'suhoor':
                    message = language === 'ar' ?
                        '🌙 حان وقت السحور!\n\n"وكلوا واشربوا حتى يتبين لكم الخيط الأبيض من الخيط الأسود من الفجر"\n\nتقبل الله صيامكم 🤲' :
                        '🌙 Time for Suhoor!\n\n"Eat and drink until the white thread of dawn appears to you distinct from the black thread"\n\nMay Allah accept your fasting 🤲';
                    break;
                case 'iftar':
                    message = language === 'ar' ?
                        '🌅 حان وقت الإفطار!\n\nاللهم إني لك صمت وعليك توكلت وبك آمنت وعليك أفطرت\n\nرمضان مبارك! 🤲' :
                        '🌅 Time for Iftar!\n\nO Allah! I fasted for You and I believe in You and I put my trust in You and I break my fast with Your sustenance\n\nRamadan Mubarak! 🤲';
                    break;
                case 'taraweeh':
                    message = language === 'ar' ?
                        '🕌 حان وقت صلاة التراويح!\n\nارجعوا إلى ربكم وأسلموا له\n\nربط الله على قلوبكم 🤲' :
                        '🕌 Time for Taraweeh prayer!\n\nReturn to your Lord and submit to Him\n\nMay Allah bind your hearts 🤲';
                    break;
            }

            await this.bot.telegram.sendMessage(telegramId, message);

            // Log the reminder
            if (user) {
                await db.logAction(user.id, `ramadan_reminder_${eventName}`);
            }

        } catch (error) {
            console.error(`Error sending ${eventName} reminder to ${telegramId}:`, error);
        }
    }

    // Send prayer reminder message
    async sendPrayerReminder(telegramId, prayerName) {
        try {
            const user = await this.getUserByTelegramId(telegramId);
            const language = user?.language || 'en';

            const prayerEmojis = {
                fajr: '🌅',
                dhuhr: '☀️',
                asr: '🌇',
                maghrib: '🌆',
                isha: '🌙'
            };

            const emoji = prayerEmojis[prayerName] || '🕌';
            const capitalizedPrayer = prayerName.charAt(0).toUpperCase() + prayerName.slice(1);

            const timeText = language === 'ar' ? 'حان وقت' : 'Time for';
            const acceptText = language === 'ar' ? 'تقبل الله صلاتك 🤲' : 'May Allah accept your Salah 🤲';

            const message = `${emoji} ${timeText} ${capitalizedPrayer} prayer\n\n${acceptText}`;

            await this.bot.telegram.sendMessage(telegramId, message);

            // Schedule escalation reminders for missed prayers
            const RemindersService = require('./reminders');
            const reminders = new RemindersService(this.bot);
            await reminders.scheduleEscalationReminders(telegramId, prayerName, new Date());

            // Log the reminder
            if (user) {
                await db.logAction(user.id, `reminder_${prayerName}`);
            }

        } catch (error) {
            console.error(`Error sending ${prayerName} reminder to ${telegramId}:`, error);
        }
    }

    // Cancel all reminders for a user
    cancelUserReminders(telegramId) {
        const jobs = this.scheduledJobs.get(telegramId);
        if (jobs) {
            jobs.forEach(job => {
                if (typeof job === 'function') {
                    job();
                } else if (job && typeof job.destroy === 'function') {
                    job.destroy();
                }
            });
            this.scheduledJobs.delete(telegramId);
        }
    }

    // Reschedule reminders for a specific user
    async rescheduleUserReminders(telegramId) {
        try {
            const user = await this.getUserByTelegramId(telegramId);
            if (user && user.lat && user.lon) {
                await this.scheduleUserReminders(user);

            }
        } catch (error) {
            console.error(`Error rescheduling reminders for user ${telegramId}:`, error);
        }
    }

    // Reschedule all users' reminders (call this after location updates)
    async rescheduleAllReminders() {
        try {
            // Get all users with locations
            const users = await this.getAllUsersWithLocation();

            for (const user of users) {
                await this.scheduleUserReminders(user);
            }


        } catch (error) {
            console.error('Error rescheduling all reminders:', error);
        }
    }

    // Helper to get user by telegram ID
    async getUserByTelegramId(telegramId) {
        return await db.getUser(telegramId);
    }

    // Helper to get all users with location
    async getAllUsersWithLocation() {
        return await db.getAllUsersWithLocation();
    }

    // Schedule daily reschedule at midnight
    scheduleDailyReschedule() {
        cron.schedule('0 0 * * *', async () => {
            console.log('Rescheduling daily reminders...');
            await this.rescheduleAllReminders();
        });
    }
}

module.exports = SchedulerService;
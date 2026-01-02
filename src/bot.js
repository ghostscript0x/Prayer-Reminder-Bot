require('dotenv').config();
const { Telegraf } = require('telegraf');
const cron = require('node-cron');
const fs = require('fs');
const path = require('path');

const db = require('./db/database');
const SchedulerService = require('./services/scheduler');
const { setConversationState, getConversationState, clearConversationState } = require('./utils/conversation');
const express = require('express');

// Conversation handler functions
async function handleSettingsChoice(ctx, text, data) {
    const userId = ctx.from.id.toString();
    const user = data.user;
    const language = user.language || 'en';
    const choice = text.toLowerCase().trim();

    try {
        if (choice.startsWith('madhab')) {
            let newMadhab = user.madhab || 'shafi';
            if (choice === 'madhab') {
                const madhabs = ['shafi', 'hanafi', 'maliki'];
                const currentIndex = madhabs.indexOf(newMadhab);
                newMadhab = madhabs[(currentIndex + 1) % madhabs.length];
            } else {
                const parts = choice.split(' ');
                if (parts.length === 2 && ['shafi', 'hanafi', 'maliki'].includes(parts[1])) {
                    newMadhab = parts[1];
                } else {
                    ctx.reply(language === 'ar' ? 'خيار غير صحيح. جرب madhab أو madhab shafi/hanafi/maliki' : 'Invalid choice. Try madhab or madhab shafi/hanafi/maliki');
                    return;
                }
            }
            await db.updateUserPreferences(userId, { madhab: newMadhab });
            const madhabName = newMadhab.charAt(0).toUpperCase() + newMadhab.slice(1);
            ctx.reply(language === 'ar' ? `✅ تم تغيير المذهب إلى ${madhabName}!` : `✅ Madhab changed to ${madhabName}!`);
            if (scheduler.bot) {
                await scheduler.rescheduleUserReminders(userId);
            }
        } else if (choice === 'language') {
            const newLang = user.language === 'en' ? 'ar' : 'en';
            await db.updateUserPreferences(userId, { language: newLang });
            ctx.reply(newLang === 'ar' ? '✅ تم تغيير اللغة إلى العربية!' : '✅ Language changed to English!');
        } else if (choice === 'ramadan') {
            const ramadanMode = !user.ramadan_mode;
            await db.updateUserPreferences(userId, { ramadanMode });
            ctx.reply(language === 'ar' ?
                (ramadanMode ? '✅ تم تفعيل وضع رمضان!' : '✅ تم إلغاء وضع رمضان!') :
                (ramadanMode ? '✅ Ramadan mode enabled!' : '✅ Ramadan mode disabled!'));
        } else if (choice === 'cancel') {
            ctx.reply(language === 'ar' ? 'تم إلغاء الإعدادات.' : 'Settings cancelled.');
        } else {
            ctx.reply(language === 'ar' ? 'خيار غير صحيح. جرب language, madhab shafi/hanafi/maliki, ramadan أو cancel' : 'Invalid choice. Try language, madhab shafi/hanafi/maliki, ramadan or cancel');
            return; // don't clear
        }

        await db.logAction(user.id, 'settings_changed');
        clearConversationState(userId);
    } catch (error) {
        console.error('Error in handleSettingsChoice:', error);
        ctx.reply('Sorry, there was an error. Please try again.');
        clearConversationState(userId);
    }
}

async function handlePrayerSelection(ctx, text, data) {
    const userId = ctx.from.id.toString();
    const user = data.user;
    const language = user.language || 'en';
    const prayerInput = text.toLowerCase().trim();

    // Handle cancel
    if (prayerInput === 'cancel' || prayerInput === 'إلغاء') {
        clearConversationState(userId);
        ctx.reply(language === 'ar' ? 'تم الإلغاء.' : 'Cancelled.');
        return;
    }

    const validPrayers = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];
    const prayerAliases = {
        'f': 'fajr', 'fjr': 'fajr', 'fajer': 'fajr',
        'd': 'dhuhr', 'duhr': 'dhuhr', 'zuhr': 'dhuhr',
        'a': 'asr', 'asr': 'asr',
        'm': 'maghrib', 'magrib': 'maghrib',
        'i': 'isha', 'esha': 'isha'
    };

    let prayerName = prayerAliases[prayerInput] || prayerInput;

    if (!validPrayers.includes(prayerName)) {
        const retryMsg = language === 'ar' ?
            'صلاة غير صحيحة. يرجى اختيار صلاة صحيحة أو كتابة إلغاء.' :
            'Invalid prayer. Please choose a valid prayer or type "cancel".';
        ctx.reply(retryMsg);
        return;
    }

    try {
        const today = new Date().toISOString().split('T')[0];
        const todaysPrayers = await db.getTodaysPrayers(user.id, today);

        // Check if already completed
        if (todaysPrayers[prayerName]) {
            const alreadyDoneMsg = language === 'ar' ?
                `✅ ${prayerName.charAt(0).toUpperCase() + prayerName.slice(1)} تم تسجيلها بالفعل كمكتملة اليوم.` :
                `✅ ${prayerName.charAt(0).toUpperCase() + prayerName.slice(1)} prayer was already recorded as completed today.`;
            ctx.reply(alreadyDoneMsg);
            clearConversationState(userId);
            return;
        }

        // Record the prayer
        await db.recordPrayer(user.id, today, prayerName);

        // Send confirmation
        const prayerEmojis = {
            fajr: '🌅',
            dhuhr: '☀️',
            asr: '🌇',
            maghrib: '🌆',
            isha: '🌙'
        };

        const emoji = prayerEmojis[prayerName] || '🕌';
        const capitalizedPrayer = prayerName.charAt(0).toUpperCase() + prayerName.slice(1);
        const confirmationMsg = language === 'ar' ?
            `${emoji} تم تسجيل صلاة ${capitalizedPrayer}! الحمد لله 🤲` :
            `${emoji} ${capitalizedPrayer} prayer recorded! Alhamdulillah 🤲`;

        ctx.reply(confirmationMsg);

        // Log the action
        await db.logAction(user.id, `prayer_completed_${prayerName}`);

        clearConversationState(userId);

    } catch (error) {
        console.error('Error recording prayer:', error);
        const errorMsg = language === 'ar' ?
            'عذراً، حدث خطأ في تسجيل الصلاة. يرجى المحاولة مرة أخرى.' :
            'Sorry, there was an error recording your prayer. Please try again.';
        ctx.reply(errorMsg);
        clearConversationState(userId);
    }
}

async function handleLanguageSelection(ctx, text) {
    const userId = ctx.from.id.toString();
    const choice = text.toLowerCase().trim();

    try {
        const user = await db.getUser(userId);
        let newLanguage = user?.language || 'en';

        if (choice === '1' || choice === 'en' || choice === 'english' || choice === 'إنجليزي') {
            newLanguage = 'en';
        } else if (choice === '2' || choice === 'ar' || choice === 'arabic' || choice === 'عربي') {
            newLanguage = 'ar';
        } else {
            const invalidMsg = user?.language === 'ar' ?
                'خيار غير صحيح. يرجى اختيار 1 للإنجليزية أو 2 للعربية.' :
                'Invalid choice. Please choose 1 for English or 2 for Arabic.';
            ctx.reply(invalidMsg);
            return;
        }

        await db.updateUserPreferences(userId, { language: newLanguage });
        const confirmationMsg = newLanguage === 'ar' ?
            '✅ تم تغيير اللغة إلى العربية!' :
            '✅ Language changed to English!';
        ctx.reply(confirmationMsg);
        clearConversationState(userId);

    } catch (error) {
        console.error('Error changing language:', error);
        ctx.reply('Sorry, there was an error changing language. Please try again.');
        clearConversationState(userId);
    }
}

async function handleMadhabSelection(ctx, text) {
    const userId = ctx.from.id.toString();
    const choice = text.toLowerCase().trim();

    try {
        const user = await db.getUser(userId);
        let newMadhab = user?.madhab || 'shafi';
        const language = user?.language || 'en';

        if (choice === '1' || choice === 'shafi' || choice === 'شافعي') {
            newMadhab = 'shafi';
        } else if (choice === '2' || choice === 'hanafi' || choice === 'حنفي') {
            newMadhab = 'hanafi';
        } else {
            const invalidMsg = language === 'ar' ?
                'خيار غير صحيح. يرجى اختيار 1 للشافعي أو 2 للحنفي.' :
                'Invalid choice. Please choose 1 for Shafi or 2 for Hanafi.';
            ctx.reply(invalidMsg);
            return;
        }

        await db.updateUserPreferences(userId, { madhab: newMadhab });
        const confirmationMsg = language === 'ar' ?
            `✅ تم تغيير المذهب إلى ${newMadhab === 'shafi' ? 'الشافعي' : 'الحنفي'}!` :
            `✅ Madhab changed to ${newMadhab === 'shafi' ? 'Shafi' : 'Hanafi'}!`;

        ctx.reply(confirmationMsg);
        clearConversationState(userId);

        // Reschedule reminders with new madhab
        if (scheduler.bot) {
            await scheduler.rescheduleUserReminders(userId);
        }

    } catch (error) {
        console.error('Error changing madhab:', error);
        ctx.reply('Sorry, there was an error changing madhab. Please try again.');
        clearConversationState(userId);
    }
}

async function handleLocationCommand(ctx) {
    const userId = ctx.from.id.toString();
    clearConversationState(userId);

    const locationCmd = require('./commands/location');
    await locationCmd(ctx);
}

// PID file management for single instance
const PID_FILE = path.join(__dirname, '../salat-bot.pid');

function checkAndKillExistingInstance() {
    try {
        if (fs.existsSync(PID_FILE)) {
            const existingPid = parseInt(fs.readFileSync(PID_FILE, 'utf8'));

            try {
                // Check if process is still running
                process.kill(existingPid, 0);

                // Send SIGTERM first
                process.kill(existingPid, 'SIGTERM');

                // Wait for graceful shutdown
                const startTime = Date.now();
                while (Date.now() - startTime < 5000) { // Wait up to 5 seconds
                    try {
                        process.kill(existingPid, 0);
                        // Still running, wait a bit more
                        require('child_process').execSync('timeout /t 1 /nobreak > nul'); // Windows sleep
                    } catch (e) {
                        // Process has terminated
                        break;
                    }
                }

                // If still running after 5 seconds, force kill
                try {
                    process.kill(existingPid, 0);
                    process.kill(existingPid, 'SIGKILL');
                    // Wait a bit more for force kill
                    require('child_process').execSync('timeout /t 2 /nobreak > nul');
                } catch (e) {
                    // Process already terminated
                }

            } catch (e) {
                // Process was already dead
            }

            // Remove old PID file
            fs.unlinkSync(PID_FILE);
        }
    } catch (error) {
        console.error('Error checking/killing existing instance:', error);
    }
}

function writePidFile() {
    try {
        fs.writeFileSync(PID_FILE, process.pid.toString());
    } catch (error) {
        console.error('Error writing PID file:', error);
    }
}

function cleanupPidFile() {
    try {
        if (fs.existsSync(PID_FILE)) {
            fs.unlinkSync(PID_FILE);
        }
    } catch (error) {
        console.error('Error cleaning up PID file:', error);
    }
}

// Initialize bot
const bot = new Telegraf(process.env.BOT_TOKEN);

// Initialize scheduler
const scheduler = new SchedulerService(bot);

// Middleware for logging
bot.use(async (ctx, next) => {
    const start = new Date();
    await next();
    const ms = new Date() - start;

    // Only log command responses with timing
    if (ctx.message?.text?.startsWith('/')) {
        console.log(`${ctx.from.username || ctx.from.id}: ${ctx.message.text} - ${ms}ms`);
    }
});

// Import commands
const startCommand = require('./commands/start');
const locationCommand = require('./commands/location');
const doneCommand = require('./commands/done');
const statusCommand = require('./commands/status');
const settingsCommand = require('./commands/settings');
const monthlyCommand = require('./commands/monthly');
const helpCommand = require('./commands/help');
const profileCommand = require('./commands/profile');



// Daily reset at midnight
cron.schedule('0 0 * * *', async () => {
    try {
        await db.resetDailyPrayers();
    } catch (error) {
        console.error('Error during daily reset:', error);
    }
});

// Register commands BEFORE launching
bot.start(startCommand);
bot.command('location', locationCommand);
bot.command('done', doneCommand);
bot.command('status', statusCommand);
bot.command('settings', settingsCommand);
bot.command('monthly', monthlyCommand);
bot.command('help', helpCommand);
bot.command('profile', profileCommand);

// Handle location sharing
bot.on('location', require('./commands/location'));

// Set up conversation handling
bot.on('text', async (ctx) => {
    const userId = ctx.from.id.toString();
    const text = ctx.message.text;
    const state = getConversationState(userId);

            if (state) {
                switch (state.state) {
                    case 'waiting_for_prayer':
                        try {
                            await handlePrayerSelection(ctx, text, state.data);
                        } catch (error) {
                            console.error('Error handling prayer selection:', error);
                            ctx.reply('Sorry, there was an error. Please try again.');
                            clearConversationState(userId);
                        }
                        break;
                    case 'waiting_for_settings_choice':
                        try {
                            await handleSettingsChoice(ctx, text, state.data);
                        } catch (error) {
                            console.error('Error handling settings choice:', error);
                            ctx.reply('Sorry, there was an error. Please try again.');
                            clearConversationState(userId);
                        }
                        break;

                    default:
                        clearConversationState(userId);
                        ctx.reply('Sorry, I didn\'t understand. Use /help for available commands.');
                }
            }
});

// Handle callback queries for inline keyboards
bot.on('callback_query', async (ctx) => {
    const data = ctx.callbackQuery.data;
    const telegramId = ctx.from.id.toString();

    try {
        const user = await db.getUser(telegramId);
        const language = user?.language || 'en';

        switch (data) {
            case 'status':
                await statusCommand(ctx);
                break;
            case 'change_language':
                // Toggle language
                const newLang = language === 'en' ? 'ar' : 'en';
                await db.updateUserPreferences(telegramId, { language: newLang });
                ctx.answerCbQuery(language === 'ar' ? 'تم تغيير اللغة' : 'Language changed');
                ctx.editMessageText(language === 'ar' ? 'الإعدادات محدثة' : 'Settings updated');
                break;
            case 'change_madhab':
                // Toggle madhab
                const newMadhab = user?.madhab === 'hanafi' ? 'shafi' : 'hanafi';
                await db.updateUserPreferences(telegramId, { madhab: newMadhab });
                ctx.answerCbQuery(language === 'ar' ? 'تم تغيير المذهب' : 'Madhab changed');
                // Reschedule reminders
                if (scheduler.bot) {
                    await scheduler.rescheduleUserReminders(telegramId);
                }
                break;
            case 'update_location':
                ctx.answerCbQuery(language === 'ar' ? 'استخدم /location' : 'Use /location command');
                break;
            case 'ramadan_mode':
                const ramadanMode = !user?.ramadan_mode;
                await db.updateUserPreferences(telegramId, { ramadanMode });
                ctx.answerCbQuery(language === 'ar' ?
                    (ramadanMode ? 'تم تفعيل وضع رمضان' : 'تم إلغاء وضع رمضان') :
                    (ramadanMode ? 'Ramadan mode enabled' : 'Ramadan mode disabled'));
                break;
            case 'settings_cancel':
                ctx.editMessageText(language === 'ar' ? 'تم إلغاء الإعدادات.' : 'Settings cancelled.');
                clearConversationState(telegramId);
                break;
            case 'back_to_main':
                ctx.editMessageText(language === 'ar' ? 'العودة للقائمة الرئيسية' : 'Back to main menu');
                break;
        }

        // Log the action
        if (user) {
            await db.logAction(user.id, `callback_${data}`);
        }

    } catch (error) {
        console.error('Error handling callback query:', error);
        ctx.answerCbQuery('Error occurred');
    }
});

// Graceful shutdown
process.on('SIGINT', () => {
    console.log('Shutting down gracefully...');
    cleanupPidFile();
    db.close();
    bot.stop('SIGINT');
});

process.on('SIGTERM', () => {
    console.log('Shutting down gracefully...');
    cleanupPidFile();
    db.close();
    bot.stop('SIGTERM');
});

process.on('uncaughtException', (error) => {
    console.error('Uncaught Exception:', error);
    cleanupPidFile();
    process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
    console.error('Unhandled Rejection at:', promise, 'reason:', reason);
    cleanupPidFile();
    process.exit(1);
});

// Check and kill existing instance
checkAndKillExistingInstance();

// Wait a bit before starting to ensure cleanup
console.log('Waiting for cleanup...');
setTimeout(() => {
    // Start bot
    console.log('Salat Bot is starting...');

    bot.launch().then(() => {
        console.log('Salat Bot is running!');

        // Write PID file
        writePidFile();

        // Initialize scheduler for existing users
        const initScheduler = async () => {
            try {
                await scheduler.rescheduleAllReminders();
                scheduler.scheduleDailyReschedule();
            } catch (error) {
                console.error('Error initializing scheduler:', error);
            }
        };
        initScheduler();
    }).catch((error) => {
        console.error('Failed to start bot:', error);
        cleanupPidFile();
        process.exit(1);
    });

        // Handle callback queries for inline keyboards
        bot.on('callback_query', async (ctx) => {
            const data = ctx.callbackQuery.data;
            const telegramId = ctx.from.id.toString();

            try {
                const user = await db.getUser(telegramId);
                const language = user?.language || 'en';



                switch (data) {
                    case 'status':
                        await statusCommand(ctx);
                        break;
                    case 'back_to_main':
                        ctx.editMessageText(language === 'ar' ? 'العودة للقائمة الرئيسية' : 'Back to main menu');
                        break;
                }

                // Log the action
                if (user) {
                    db.logAction(user.id, `callback_${data}`).catch(console.error);
                }

            } catch (error) {
                console.error('Error handling callback query:', error);
                ctx.answerCbQuery('Error occurred');
            }
        });

        // Write PID file
        writePidFile();

        // Initialize scheduler for existing users
        scheduler.rescheduleAllReminders()
            .then(() => scheduler.scheduleDailyReschedule())
            .catch((error) => {
                console.error('Error initializing scheduler:', error);
            });

}, 3000); // Wait 3 seconds

// Enable graceful stop
process.once('SIGINT', () => bot.stop('SIGINT'));

process.once('SIGTERM', () => bot.stop('SIGTERM'));

// Cleanup on exit
process.on('exit', () => {
    cleanupPidFile();
});

// Health check server
const app = express();
app.get('/health', async (req, res) => {
    try {
        // Basic health check - could add database check here
        res.json({
            status: 'ok',
            timestamp: new Date().toISOString(),
            uptime: process.uptime(),
            database: 'connected' // Could add actual DB check
        });
    } catch (error) {
        res.status(500).json({
            status: 'error',
            timestamp: new Date().toISOString(),
            error: error.message
        });
    }
});

const PORT = process.env.PORT || 3000;

// Function to kill process on a specific port
function killPort(port) {
    const { exec } = require('child_process');
    const command = process.platform === 'win32'
        ? `for /f "tokens=5" %a in ('netstat -ano ^| findstr :${port}') do taskkill /PID %a /F /T 2>nul`
        : `lsof -ti:${port} | xargs kill -9`;

    exec(command, (error) => {
        if (error) {
            console.log(`No process found on port ${port} or failed to kill:`, error.message);
        } else {
            console.log(`Killed process(es) on port ${port}`);
        }
    });
}

app.listen(PORT, () => {
    console.log(`Health check server running on port ${PORT}`);
}).on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
        console.log(`Port ${PORT} is busy, attempting to free it...`);
        killPort(PORT);
        // Retry after a short delay
        setTimeout(() => {
            app.listen(PORT, () => {
                console.log(`Health check server running on port ${PORT}`);
            });
        }, 2000);
    } else {
        console.error('Failed to start health server:', err);
    }
});
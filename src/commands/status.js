const db = require('../db/database');
const { formatPrayerStatus } = require('../utils/format');

module.exports = async (ctx) => {
    const telegramId = ctx.from.id.toString();

    try {
        const user = await db.getUser(telegramId);
        if (!user) {
            ctx.reply('Please use /start first to set up your account.');
            return;
        }

        const language = user.language || 'en';
        const today = new Date().toISOString().split('T')[0];
        const todaysPrayers = await db.getTodaysPrayers(user.id, today);

        const { message, completedCount } = formatPrayerStatus(todaysPrayers, language);

        // Add encouragement messages
        let encouragement = '';
        if (completedCount === 5) {
            encouragement = language === 'ar' ? '\n\nالحمد لله! جميع الصلوات مكتملة اليوم! 🕌' : '\n\nAlhamdulillah! All prayers completed today! 🕌';
        } else if (completedCount > 0) {
            const remaining = 5 - completedCount;
            encouragement = language === 'ar' ?
                `\n\nاستمر في العمل الجيد! ${remaining} صلوات متبقية.` :
                `\n\nKeep up the good work! ${remaining} prayers remaining.`;
        } else {
            encouragement = language === 'ar' ? '\n\nابدأ يومك بصلاة الفجر! 🌅' : '\n\nStart your day with Fajr prayer! 🌅';
        }

        // Add usage hint
        const hint = language === 'ar' ?
            '\n\nاستخدم /done <الصلاة> لتسجيل الصلوات المكتملة.' :
            '\n\nUse /done <prayer> to record completed prayers.';

        ctx.reply(message + encouragement + hint);

        // Log the status check
        await db.logAction(user.id, 'status_check');

    } catch (error) {
        console.error('Error in status command:', error);
        ctx.reply('Sorry, there was an error checking your status. Please try again.');
    }
};
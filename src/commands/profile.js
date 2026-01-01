const db = require('../db/database');

module.exports = async (ctx) => {
    const telegramId = ctx.from.id.toString();

    try {
        const user = await db.getUser(telegramId);
        if (!user) {
            ctx.reply('Please use /start first to set up your account.');
            return;
        }

        const language = user.language || 'en';

        // Get current month stats
        const now = new Date();
        const year = now.getFullYear();
        const month = now.getMonth() + 1;
        const stats = await db.getMonthlyStats(user.id, year, month);

        // Format location
        const location = user.lat && user.lon ? 
            `${user.lat.toFixed(4)}, ${user.lon.toFixed(4)}` : 
            (language === 'ar' ? 'غير محدد' : 'Not set');

        // Format madhab
        const madhabName = user.madhab === 'shafi' ? (language === 'ar' ? 'الشافعي' : 'Shafi') :
                          user.madhab === 'hanafi' ? (language === 'ar' ? 'الحنفي' : 'Hanafi') :
                          user.madhab === 'maliki' ? (language === 'ar' ? 'المالكي' : 'Maliki') :
                          (language === 'ar' ? 'غير محدد' : 'Not set');

        // Format language
        const langDisplay = user.language === 'en' ? 'English' : 'العربية';

        // Format Ramadan mode
        const ramadanDisplay = user.ramadan_mode ? 
            (language === 'ar' ? 'مفعل' : 'Enabled') : 
            (language === 'ar' ? 'معطل' : 'Disabled');

        // Profile message
        const profileMsg = language === 'ar' ?
            `👤 ملفك الشخصي\n\n` +
            `📍 الموقع: ${location}\n` +
            `🕐 المنطقة الزمنية: ${user.timezone || 'غير محدد'}\n` +
            `📖 المذهب: ${madhabName}\n` +
            `🌐 اللغة: ${langDisplay}\n` +
            `🌙 وضع رمضان: ${ramadanDisplay}\n\n` +
            `📊 إحصائيات الشهر الحالي:\n` +
            `الصلوات الكلية: ${stats.totalPrayers}\n` +
            `الصلوات المكتملة: ${stats.completedPrayers}\n` +
            `متوسط يومي: ${stats.averageDaily.toFixed(1)}\n` +
            `أفضل سلسلة: ${stats.bestStreak}\n` +
            `السلسلة الحالية: ${stats.currentStreak}` :
            `👤 Your Profile\n\n` +
            `📍 Location: ${location}\n` +
            `🕐 Timezone: ${user.timezone || 'Not set'}\n` +
            `📖 Madhab: ${madhabName}\n` +
            `🌐 Language: ${langDisplay}\n` +
            `🌙 Ramadan Mode: ${ramadanDisplay}\n\n` +
            `📊 Current Month Stats:\n` +
            `Total Prayers: ${stats.totalPrayers}\n` +
            `Completed Prayers: ${stats.completedPrayers}\n` +
            `Average Daily: ${stats.averageDaily.toFixed(1)}\n` +
            `Best Streak: ${stats.bestStreak}\n` +
            `Current Streak: ${stats.currentStreak}`;

        ctx.reply(profileMsg);

        await db.logAction(user.id, 'profile_viewed');

    } catch (error) {
        console.error('Error in profile command:', error);
        ctx.reply('Sorry, there was an error retrieving your profile. Please try again.');
    }
};
const db = require('../db/database');

module.exports = async (ctx) => {
    const telegramId = ctx.from.id.toString();

    try {
        const user = await db.getUser(telegramId);
        const language = user?.language || 'en';

        const helpMsg = language === 'ar' ?
            `🕌 دليل استخدام البوت

الأوامر المتاحة:

/start - بدء المحادثة وإعداد الحساب
/location - مشاركة أو تحديث موقعك لأوقات الصلاة الدقيقة
/status - عرض حالة صلوات اليوم
/done - تسجيل صلاة مكتملة (سيطلب منك اختيار الصلاة)
/settings - تغيير إعدادات البوت (اللغة، المذهب، إلخ)
/monthly - عرض التقرير الشهري للصلوات
/profile - عرض ملفك الشخصي وإحصائياتك
/help - عرض هذه المساعدة

📍 للبدء: استخدم /location لمشاركة موقعك
🤲 للتسجيل: استخدم /done ثم اتبع التعليمات
⚙️ للتخصيص: استخدم /settings لتغيير الإعدادات

نصائح:
• تأكد من مشاركة موقعك للحصول على أوقات دقيقة
• يمكنك استخدام اختصارات للصلوات (مثل 'f' للفجر)
• المذهب الافتراضي هو المالكي
• البوت يدعم اللغتين العربية والإنجليزية` :

            `🕌 Bot Help Guide

Available commands:

/start - Start conversation and setup account
/location - Share or update your location for accurate prayer times
/status - Check today's prayer status
/done - Record a completed prayer (will ask you to choose)
/settings - Change bot settings (language, madhab, etc.)
/monthly - View monthly prayer report
/profile - View your profile and statistics
/help - Show this help

📍 Getting Started: Use /location to share your location
🤲 Recording Prayers: Use /done then follow the prompts
⚙️ Customization: Use /settings to change preferences

Tips:
• Share your location for accurate prayer times
• Use prayer shortcuts (like 'f' for Fajr)
• Default madhab is Maliki
• Bot supports both Arabic and English languages`;

        try {
            await ctx.reply(helpMsg);
            console.log(`Reply sent for /help to ${telegramId}`);
        } catch (err) {
            console.error('Failed to send reply for /help:', err);
        }

        if (user) {
            await db.logAction(user.id, 'help_viewed');
        }

    } catch (error) {
        console.error('Error in help command:', error);
        ctx.reply('Sorry, there was an error showing help. Please try again.');
    }
};
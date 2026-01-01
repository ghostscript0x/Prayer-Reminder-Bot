const db = require('../db/database');
const { formatWelcomeMessage } = require('../utils/format');

module.exports = async (ctx) => {
    const telegramId = ctx.from.id.toString();
    const firstName = ctx.from.first_name || 'there';

    try {
        // Check if user already exists
        const existingUser = await db.getUser(telegramId);
        const language = existingUser?.language || 'en'; // Default to English

        if (existingUser && existingUser.lat && existingUser.lon) {
            // User is registered and has location
            const welcomeBackMsg = language === 'ar' ?
                `مرحباً بعودتك ${firstName}! 🕌\n\n🌟 البوت يعمل الآن ويرسل لك تذكيرات الصلاة في أوقاتها الدقيقة!\n\n📋 الأوامر المتاحة:\n• /status - عرض حالة صلوات اليوم\n• /done - تسجيل صلاة مكتملة (محادثة تفاعلية)\n• /settings - تغيير الإعدادات (اللغة، المذهب، رمضان)\n• /monthly - تقرير الصلاة الشهري\n• /profile - ملفك الشخصي وإحصائياتك\n• /location - تحديث موقعك\n• /help - دليل المساعدة الكامل\n\n💡 نصائح سريعة:\n• البوت يدعم المالكي (افتراضي)، الشافعي، والحنفي\n• تذكيرات رمضان الخاصة متاحة\n• استخدم اختصارات الصلاة (f, d, a, m, i)` :
                `Welcome back ${firstName}! 🕌\n\n🌟 Your prayer companion is active and will send reminders at exact prayer times!\n\n📋 Available commands:\n• /status - Check today's prayer status\n• /done - Record completed prayer (interactive conversation)\n• /settings - Change settings (language, madhab, Ramadan)\n• /monthly - Monthly prayer report\n• /profile - Your profile and statistics\n• /location - Update your location\n• /help - Full help guide\n\n💡 Quick tips:\n• Supports Maliki (default), Shafi, and Hanafi madhabs\n• Special Ramadan reminders available\n• Use prayer shortcuts (f, d, a, m, i)`;

            try {
                await ctx.reply(welcomeBackMsg);
                console.log(`Reply sent for /start to ${telegramId}`);
            } catch (err) {
                console.error('Failed to send reply for /start:', err);
            }
        } else {
            // New user or missing location
            const welcomeMsg = language === 'ar' ?
                `🕌 مرحباً ${firstName}! أهلاً بك في رفيق الصلاة الإسلامي\n\n🤲 هذا البوت مصمم لمساعدتك في الحفاظ على صلواتك اليومية من خلال:\n\n⏰ تذكيرات دقيقة في أوقات الصلاة\n✅ تتبع إكمال الصلاة وإحصائيات مفصلة\n🌍 دعم المذاهب المختلفة (شافعي، حنفي، مالكي)\n🌙 ميزات رمضان الخاصة (سحور، إفطار، تراويح)\n🌐 دعم اللغتين العربية والإنجليزية\n\n🚀 للبدء:\n1. استخدم /location لمشاركة موقعك\n2. اختر مذهبك في /settings\n3. ابدأ بـ /done لتسجيل صلواتك\n\n📖 استخدم /help للمزيد من التفاصيل!` :
                `🕌 Welcome ${firstName}! Welcome to your Islamic Prayer Companion\n\n🤲 This bot helps you maintain your daily prayers through:\n\n⏰ Precise reminders at exact prayer times\n✅ Prayer completion tracking with detailed statistics\n🌍 Support for different madhabs (Shafi, Hanafi, Maliki)\n🌙 Special Ramadan features (Suhoor, Iftar, Taraweeh)\n🌐 Bilingual support (Arabic & English)\n\n🚀 Getting started:\n1. Use /location to share your location\n2. Choose your madhab in /settings\n3. Start with /done to record your prayers\n\n📖 Use /help for more details!`;

            try {
                await ctx.reply(welcomeMsg);
                console.log(`Reply sent for /start to ${telegramId}`);
            } catch (err) {
                console.error('Failed to send reply for /start (new user):', err);
            }
        }

        // Log the start action
        await db.logAction(existingUser?.id, 'start');

    } catch (error) {
        console.error('Error in start command:', error);
        ctx.reply('Sorry, there was an error. Please try again.');
    }
};
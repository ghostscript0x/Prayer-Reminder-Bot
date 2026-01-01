const db = require('../db/database');
const { setConversationState } = require('../utils/conversation');

module.exports = async (ctx) => {
    const telegramId = ctx.from.id.toString();

    try {
        const user = await db.getUser(telegramId);
        if (!user) {
            ctx.reply('Please use /start first to set up your account.');
            return;
        }

        const language = user.language || 'en';

        const question = language === 'ar' ?
            '⚙️ إعدادات البوت\n\nاكتب ما تريد تغييره:\n- language (تغيير اللغة)\n- madhab (تغيير المذهب: maliki/shafi/hanafi)\n- ramadan (تفعيل/إلغاء وضع رمضان)\n- cancel (إلغاء)' :
            '⚙️ Bot Settings\n\nType what you want to change:\n- language (toggle language)\n- madhab (change madhab: maliki/shafi/hanafi)\n- ramadan (toggle Ramadan mode)\n- cancel';

        ctx.reply(question);

        // Set conversation state
        setConversationState(telegramId, 'waiting_for_settings_choice', { user });

        await db.logAction(user.id, 'settings_opened');

    } catch (error) {
        console.error('Error in settings command:', error);
        ctx.reply('Sorry, there was an error opening settings. Please try again.');
    }
};
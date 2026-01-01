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

        // Start conversation for prayer selection
        const question = language === 'ar' ?
            'أي صلاة تريد تسجيلها كمكتملة؟ (fajr, dhuhr, asr, maghrib, isha أو إلغاء)' :
            'Which prayer would you like to record as completed? (fajr, dhuhr, asr, maghrib, isha or cancel)';

        ctx.reply(question);

        // Set conversation state
        setConversationState(telegramId, 'waiting_for_prayer', { user });

        // Log the action
        await db.logAction(user.id, 'prayer_record_started');

    } catch (error) {
        console.error('Error in done command:', error);
        ctx.reply('Sorry, there was an error. Please try again.');
    }
};
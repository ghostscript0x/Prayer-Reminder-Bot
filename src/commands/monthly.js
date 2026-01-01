const db = require('../db/database');
const { formatMonthlyReport } = require('../utils/format');

module.exports = async (ctx) => {
    const telegramId = ctx.from.id.toString();

    try {
        const user = await db.getUser(telegramId);
        if (!user) {
            ctx.reply('Please use /start first to set up your account.');
            return;
        }

        const language = user.language || 'en';
        const now = new Date();
        const year = now.getFullYear();
        const month = now.getMonth() + 1; // JavaScript months are 0-based

        const stats = await db.getMonthlyStats(user.id, year, month);

        const message = formatMonthlyReport(stats, language);
        ctx.reply(message);

        await db.logAction(user.id, 'monthly_report_viewed');

    } catch (error) {
        console.error('Error in monthly report command:', error);
        ctx.reply('Sorry, there was an error generating the report. Please try again.');
    }
};
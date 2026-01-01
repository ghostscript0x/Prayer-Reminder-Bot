const db = require('../db/database');
const SchedulerService = require('../services/scheduler');

module.exports = async (ctx) => {
    const telegramId = ctx.from.id.toString();

    try {
        // Check if this is a location message or command
        if (ctx.message.location) {
            await handleLocation(ctx, ctx.message.location);
        } else {
            // Send location request
            const replyMarkup = {
                keyboard: [
                    [{ text: '📍 Share Location', request_location: true }]
                ],
                resize_keyboard: true,
                one_time_keyboard: true
            };

            ctx.reply('Please share your location so I can provide accurate prayer times:', {
                reply_markup: replyMarkup
            });
        }
    } catch (error) {
        console.error('Error in location command:', error);
        ctx.reply('Sorry, there was an error processing your location. Please try again.');
    }
};

async function handleLocation(ctx, location) {
    const telegramId = ctx.from.id.toString();
    const { latitude: lat, longitude: lon } = location;

    try {
        // Get timezone from coordinates (simplified - in production use a proper timezone API)
        const timezone = 'UTC'; // Placeholder - implement proper timezone detection

        // Create or update user
        const user = await db.getUser(telegramId);
        if (user) {
            await db.updateUserLocation(telegramId, lat, lon, timezone);
        } else {
            await db.createUser(telegramId, lat, lon, timezone);
        }

        // Remove keyboard
        ctx.reply('✅ Location saved! Your prayer reminders are now active.\n\nUse /status to check today\'s prayers.', {
            reply_markup: { remove_keyboard: true }
        });

        // Log action
        const updatedUser = await db.getUser(telegramId);
        await db.logAction(updatedUser.id, 'location_updated');

        // Reschedule reminders for the user
        const scheduler = new SchedulerService();
        if (scheduler.bot) {
            await scheduler.rescheduleUserReminders(telegramId);
        }

    } catch (error) {
        console.error('Error saving location:', error);
        ctx.reply('Sorry, there was an error saving your location. Please try again.');
    }
}
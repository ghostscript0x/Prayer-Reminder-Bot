// Message formatting utilities

function formatPrayerStatus(prayers, language = 'en') {
    const prayerEmojis = {
        fajr: '🌅 Fajr',
        dhuhr: '☀️ Dhuhr',
        asr: '🌇 Asr',
        maghrib: '🌆 Maghrib',
        isha: '🌙 Isha'
    };

    const prayerArabic = {
        fajr: 'الفجر',
        dhuhr: 'الظهر',
        asr: 'العصر',
        maghrib: 'المغرب',
        isha: 'العشاء'
    };

    let message = language === 'ar' ? `📋 حالة الصلاة اليوم\n\n` : `📋 Today's Salat Status\n\n`;

    let completedCount = 0;
    for (const [prayer, completed] of Object.entries(prayers)) {
        if (prayer === 'id' || prayer === 'user_id' || prayer === 'date') continue;

        const emoji = prayerEmojis[prayer] || prayer;
        const name = language === 'ar' ? prayerArabic[prayer] : prayer.charAt(0).toUpperCase() + prayer.slice(1);
        const status = completed ? '✅' : '❌';
        message += `${status} ${emoji} ${name}\n`;

        if (completed) completedCount++;
    }

    const completionText = language === 'ar' ?
        `\nمكتملة: ${completedCount}/5` :
        `\nCompleted: ${completedCount}/5`;

    message += completionText;

    return { message, completedCount };
}

function formatPrayerReminder(prayerName, language = 'en') {
    const prayerEmojis = {
        fajr: '🌅',
        dhuhr: '☀️',
        asr: '🌇',
        maghrib: '🌆',
        isha: '🌙'
    };

    const prayerArabic = {
        fajr: 'صلاة الفجر',
        dhuhr: 'صلاة الظهر',
        asr: 'صلاة العصر',
        maghrib: 'صلاة المغرب',
        isha: 'صلاة العشاء'
    };

    const emoji = prayerEmojis[prayerName] || '🕌';
    const name = language === 'ar' ?
        prayerArabic[prayerName] :
        `${prayerName.charAt(0).toUpperCase() + prayerName.slice(1)} prayer`;

    const timeText = language === 'ar' ? 'حان وقت' : 'Time for';
    const acceptText = language === 'ar' ? 'تقبل الله صلاتك 🤲' : 'May Allah accept your Salah 🤲';

    return `${emoji} ${timeText} ${name}\n\n${acceptText}`;
}

function formatWelcomeMessage(firstName, language = 'en') {
    const arabicWelcome = `السلام عليكم ${firstName}! 🕌

مرحباً بك في بوت تذكير الصلاة. سأساعدك في الحفاظ على صلواتك اليومية.

للبدء، يرجى مشاركة موقعك للحصول على أوقات الصلاة الدقيقة لمنطقتك.

اضغط على الزر أدناه أو استخدم أمر /location:`;

    const englishWelcome = `Assalamu Alaikum ${firstName}! 🕌

Welcome to your Islamic Prayer Companion! 🌙

I'm here to guide you through your daily spiritual journey with accurate prayer times, gentle reminders, and beautiful tracking features.

To begin, please share your location for precise prayer timings in your area.

Tap the button below or use /location command:`;

    return language === 'ar' ? arabicWelcome : englishWelcome;
}

function getWelcomeKeyboard(language = 'en') {
    const shareText = language === 'ar' ? '📍 مشاركة الموقع' : '📍 Share Location';
    const helpText = language === 'ar' ? '❓ المساعدة' : '❓ Help';

    return {
        keyboard: [
            [{ text: shareText, request_location: true }],
            [{ text: helpText }]
        ],
        resize_keyboard: true,
        one_time_keyboard: true
    };
}

function formatLocationSavedMessage(language = 'en') {
    const arabicMsg = '✅ تم حفظ الموقع! تذكيرات الصلاة نشطة الآن.\n\nاستخدم /status للتحقق من صلوات اليوم.';
    const englishMsg = '✅ Location saved! Your prayer reminders are now active.\n\nUse /status to check today\'s prayers or explore other features!';

    return language === 'ar' ? arabicMsg : englishMsg;
}

function getMainMenuKeyboard(language = 'en') {
    const statusText = language === 'ar' ? '📊 الحالة' : '📊 Status';
    const doneText = language === 'ar' ? '✅ سجل صلاة' : '✅ Record Prayer';
    const settingsText = language === 'ar' ? '⚙️ الإعدادات' : '⚙️ Settings';
    const reportText = language === 'ar' ? '📈 التقرير الشهري' : '📈 Monthly Report';

    return {
        keyboard: [
            [{ text: statusText, callback_data: 'status' }, { text: doneText }],
            [{ text: settingsText }, { text: reportText }]
        ],
        resize_keyboard: true
    };
}

function formatPrayerRecordedMessage(prayerName, language = 'en') {
    const prayerEmojis = {
        fajr: '🌅',
        dhuhr: '☀️',
        asr: '🌇',
        maghrib: '🌆',
        isha: '🌙'
    };

    const prayerArabic = {
        fajr: 'صلاة الفجر',
        dhuhr: 'صلاة الظهر',
        asr: 'صلاة العصر',
        maghrib: 'صلاة المغرب',
        isha: 'صلاة العشاء'
    };

    const emoji = prayerEmojis[prayerName] || '🕌';
    const name = language === 'ar' ? prayerArabic[prayerName] : `${prayerName.charAt(0).toUpperCase() + prayerName.slice(1)} prayer`;
    const recordedText = language === 'ar' ? 'مسجلة! الحمد لله 🤲' : 'recorded! Alhamdulillah 🤲';

    return `${emoji} ${name} ${recordedText}`;
}

function getSettingsKeyboard(language = 'en') {
    const languageText = language === 'ar' ? '🌐 تغيير اللغة' : '🌐 Change Language';
    const madhabText = language === 'ar' ? '📖 تغيير المذهب' : '📖 Change Madhab';
    const locationText = language === 'ar' ? '📍 تحديث الموقع' : '📍 Update Location';
    const ramadanText = language === 'ar' ? '🌙 وضع رمضان' : '🌙 Ramadan Mode';
    const backText = language === 'ar' ? '⬅️ رجوع' : '⬅️ Back';

    return {
        inline_keyboard: [
            [{ text: languageText, callback_data: 'change_language' }],
            [{ text: madhabText, callback_data: 'change_madhab' }],
            [{ text: locationText, callback_data: 'update_location' }],
            [{ text: ramadanText, callback_data: 'ramadan_mode' }],
            [{ text: backText, callback_data: 'back_to_main' }]
        ]
    };
}

function formatDailySummary(completedCount, language = 'en') {
    let message = language === 'ar' ? `📋 ملخص الصلاة اليومي\n\n` : `📋 Daily Prayer Summary\n\n`;
    message += language === 'ar' ? `مكتملة: ${completedCount}/5\n\n` : `Completed: ${completedCount}/5\n\n`;

    if (completedCount < 5) {
        message += language === 'ar' ? `لا تنس إكمال صلواتك المتبقية اليوم 🤲` : `Don't forget to complete your remaining prayers today 🤲`;
    } else {
        message += language === 'ar' ? `الحمد لله! جميع الصلوات مكتملة اليوم! 🕌` : `Alhamdulillah! All prayers completed today! 🕌`;
    }

    return message;
}

function formatMonthlyReport(stats, language = 'en') {
    const { totalPrayers, completedPrayers, averageDaily, bestStreak, currentStreak } = stats;

    let message = language === 'ar' ? `📊 تقرير الصلاة الشهري\n\n` : `📊 Monthly Prayer Report\n\n`;

    message += language === 'ar' ?
        `إجمالي الصلوات: ${totalPrayers}\nمكتملة: ${completedPrayers}\nمتوسط يومي: ${averageDaily.toFixed(1)}\nأفضل سلسلة: ${bestStreak} أيام\nالسلسلة الحالية: ${currentStreak} أيام\n\n` :
        `Total Prayers: ${totalPrayers}\nCompleted: ${completedPrayers}\nDaily Average: ${averageDaily.toFixed(1)}\nBest Streak: ${bestStreak} days\nCurrent Streak: ${currentStreak} days\n\n`;

    const percentage = ((completedPrayers / totalPrayers) * 100).toFixed(1);
    message += language === 'ar' ? `نسبة الإنجاز: ${percentage}%` : `Completion Rate: ${percentage}%`;

    if (percentage >= 90) {
        message += language === 'ar' ? `\n\nممتاز! استمر في هذا المستوى العالي 🤲` : `\n\nExcellent! Keep up this high level 🤲`;
    } else if (percentage >= 70) {
        message += language === 'ar' ? `\n\nجيد! يمكنك تحسين أكثر 📈` : `\n\nGood! You can improve even more 📈`;
    } else {
        message += language === 'ar' ? `\n\nدعنا نحسن معاً! 💪` : `\n\nLet's improve together! 💪`;
    }

    return message;
}

function formatRamadanMessage(language = 'en') {
    const arabicMsg = `🌙 رمضان مبارك!\n\nالحمد لله على وصول شهر رمضان المبارك. قد أضفنا بعض الميزات الخاصة لمساعدتك في هذا الشهر المبارك:\n\n✨ تذكيرات إضافية للأذكار\n🕰️ أوقات الإفطار والسحور\n📖 أدعية يومية\n📊 تتبع القرآن\n\nتقبل الله صيامكم وصلاتكم 🤲`;
    const englishMsg = `🌙 Ramadan Mubarak!\n\nAlhamdulillah for the arrival of the blessed month of Ramadan. We've added special features to help you make the most of this sacred time:\n\n✨ Extra reminders for dhikr\n🕰️ Iftar and Suhoor times\n📖 Daily duas\n📊 Quran tracking\n\nMay Allah accept your fasting and prayers 🤲`;

    return language === 'ar' ? arabicMsg : englishMsg;
}

function formatErrorMessage(errorType = 'general') {
    const messages = {
        general: 'Sorry, there was an error. Please try again.',
        location: 'Sorry, there was an error processing your location. Please try again.',
        prayer_record: 'Sorry, there was an error recording your prayer. Please try again.',
        status_check: 'Sorry, there was an error checking your status. Please try again.',
        api: 'Sorry, there was an error fetching prayer times. Using fallback times.'
    };

    return messages[errorType] || messages.general;
}

module.exports = {
    formatPrayerStatus,
    formatPrayerReminder,
    formatWelcomeMessage,
    getWelcomeKeyboard,
    formatLocationSavedMessage,
    getMainMenuKeyboard,
    formatPrayerRecordedMessage,
    getSettingsKeyboard,
    formatDailySummary,
    formatMonthlyReport,
    formatRamadanMessage,
    formatErrorMessage
};
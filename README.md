# 🕌 Islamic Prayer Companion Bot

**"Your faithful companion in the journey of devotion"** 🌙

Transform your spiritual routine with this elegant Telegram bot that brings the mosque to your pocket! Get precise prayer times, never miss a Salah, track your worship journey, and experience Ramadan like never before. Built with love for the Ummah, featuring stunning Arabic calligraphy-inspired design and cutting-edge Islamic features.

✨ **Elegant • Accurate • Comprehensive • Community-Driven**

## ✨ Features

- 🕐 Accurate prayer time calculations using Aladhan API
- 📍 Location-based prayer times with GPS integration
- ⏰ Automatic prayer reminders at exact times
- ✅ Prayer completion tracking with detailed statistics
- 📊 Daily prayer status with beautiful formatting
- 📈 Monthly prayer reports with streaks and analytics
- 📊 Personal profile with statistics and settings overview
- 🔄 Automatic daily reset with history preservation
- 🌍 Support for different Madhabs (Maliki/Shafi/Hanafi)
- 🌙 Ramadan mode with Suhoor/Iftar/Taraweeh reminders
- 🌐 Arabic/English language toggle with native translations
- 🎨 Interactive conversation-based UI with text inputs
- 🔄 Single instance protection (auto-kills previous instances)
- ☁️ SQLite database for data persistence
- ⚡ Fast and lightweight with 24h caching
- 📱 Comprehensive help system and user guidance

## 🚀 Quick Start

### Prerequisites

- Node.js 16+
- A Telegram bot token from [@BotFather](https://t.me/botfather)

### Installation

1. Clone or download this repository
2. Install dependencies:
   ```bash
   npm install
   ```

3. Create your bot with [@BotFather](https://t.me/botfather) and get the token

4. Create a `.env` file in the root directory:
   ```
   BOT_TOKEN=your_bot_token_here
   ```

5. Start the bot:
   ```bash
   npm start
   ```

## 📱 Usage

### Commands

- `/start` - Welcome message with detailed bot introduction and setup guide
- `/location` - Share or update your location for accurate prayer times
- `/done` - Start conversation to record completed prayers (text-based selection)
- `/status` - Check today's prayer completion status with progress
- `/settings` - Start conversation to change bot settings (language, madhab, Ramadan mode)
- `/monthly` - View detailed monthly prayer statistics and reports
- `/profile` - View your personal profile, settings, and prayer statistics
- `/help` - Show comprehensive help guide with all commands and tips

### How Prayer Recording Works

1. Type `/done` to initiate prayer recording
2. The bot asks which prayer you completed
3. Reply with the prayer name (fajr, dhuhr, asr, maghrib, isha) or shortcuts (f, d, a, m, i)
4. The bot confirms and records your prayer
5. Use `/status` to check your daily progress

### Settings Customization

1. Type `/settings` to access settings
2. Reply with what you want to change:
   - `language` - Toggle between Arabic and English
   - `madhab shafi/hanafi/maliki` - Change Islamic school of thought
   - `ramadan` - Toggle Ramadan mode
   - `cancel` - Exit settings

### Available Prayers

- `fajr` (Fajr) - Dawn prayer 🌅
- `dhuhr` (Dhuhr) - Noon prayer ☀️
- `asr` (Asr) - Afternoon prayer 🌇
- `maghrib` (Maghrib) - Sunset prayer 🌆
- `isha` (Isha) - Night prayer 🌙

## 🏗️ Project Structure

```
prayer-reminder/
├── src/
│   ├── bot.js              # Main bot application with conversation handling
│   ├── commands/           # Bot command handlers
│   │   ├── start.js        # Welcome and setup
│   │   ├── location.js     # Location sharing and updates
│   │   ├── done.js         # Prayer recording initiation
│   │   ├── status.js       # Daily prayer status
│   │   ├── settings.js     # Settings conversation
│   │   ├── monthly.js      # Monthly statistics
│   │   ├── profile.js      # User profile and stats
│   │   └── help.js         # Help and command guide
│   ├── services/           # Core business logic
│   │   ├── prayerTimes.js  # Prayer time calculations via API
│   │   └── scheduler.js    # Reminder scheduling and management
│   ├── db/                 # Database layer
│   │   ├── database.js     # SQLite connection and operations
│   │   └── migrations.sql  # Database schema setup
│   └── utils/              # Utility functions
│       └── conversation.js # Conversation state management
├── .env                    # Environment configuration
├── package.json            # Dependencies and scripts
└── README.md               # This documentation
```

## 🗄️ Database Schema

### Users Table
```sql
CREATE TABLE users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    telegram_id TEXT UNIQUE NOT NULL,
    lat REAL,
    lon REAL,
    timezone TEXT,
    madhab TEXT DEFAULT 'maliki',
    language TEXT DEFAULT 'en',
    ramadan_mode BOOLEAN DEFAULT FALSE
);
```

### Prayers Table
```sql
CREATE TABLE prayers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    date TEXT NOT NULL,
    fajr BOOLEAN DEFAULT FALSE,
    dhuhr BOOLEAN DEFAULT FALSE,
    asr BOOLEAN DEFAULT FALSE,
    maghrib BOOLEAN DEFAULT FALSE,
    isha BOOLEAN DEFAULT FALSE,
    FOREIGN KEY (user_id) REFERENCES users(id),
    UNIQUE(user_id, date)
);
```

### Logs Table
```sql
CREATE TABLE logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER,
    action TEXT,
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id)
);
```

## 🔄 How the Bot Works

### Prayer Time Calculation
1. **Location Input**: User shares location via `/location`
2. **API Call**: Bot queries Aladhan API with coordinates and madhab
3. **Caching**: Results cached for 24 hours to reduce API calls
4. **Scheduling**: Cron jobs scheduled for each prayer time

### Prayer Recording Flow
1. **Initiation**: User types `/done`
2. **Conversation Start**: Bot asks for prayer selection
3. **User Input**: User replies with prayer name
4. **Validation**: Bot validates input and checks for duplicates
5. **Recording**: Prayer marked complete in database
6. **Confirmation**: Bot sends confirmation message
7. **State Reset**: Conversation state cleared

### Reminder System
1. **Daily Scheduling**: Bot reschedules all user reminders daily
2. **Time-Based Triggers**: Cron jobs fire at exact prayer times
3. **Message Delivery**: Personalized reminder sent via Telegram
4. **Ramadan Special**: Additional Suhoor/Iftar/Taraweeh reminders

### Settings Management
1. **Conversation-Based**: Uses text input instead of keyboards
2. **Flexible Input**: Accepts both commands and direct values
3. **Immediate Updates**: Changes applied instantly
4. **Rescheduling**: Prayer times updated when madhab/location changes

### Ramadan Mode
- **Automatic Detection**: Activates during Ramadan period
- **Special Reminders**: Suhoor, Iftar, and Taraweeh notifications
- **Islamic Content**: Includes duas and Quranic verses
- **Enhanced Experience**: Tailored messages for holy month

## 🚀 Deployment

### Local Development

```bash
npm run dev  # Runs with nodemon if installed
```

### Production Deployment

#### Using PM2

```bash
npm install -g pm2
pm2 start src/bot.js --name "prayer-reminder-bot"
pm2 save
pm2 startup
```

#### Using Docker

Create a `Dockerfile`:
```dockerfile
FROM node:16-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
CMD ["npm", "start"]
```

Build and run:
```bash
docker build -t prayer-reminder-bot .
docker run -d --env-file .env prayer-reminder-bot
```

### Hosting Options

- **VPS**: DigitalOcean, Linode, Vultr
- **PaaS**: Railway, Fly.io, Render
- **Cloud**: AWS EC2, Google Cloud Run, Azure Container Instances

## 🔧 Configuration

### Environment Variables

- `BOT_TOKEN` - Your Telegram bot token (required)
- `DATABASE_TYPE` - Database type: 'sqlite' for development, 'postgres' for production (default: sqlite)
- `DATABASE_URL` - PostgreSQL connection string (required if DATABASE_TYPE=postgres)
- `DATABASE_PATH` - SQLite database file path (optional, defaults to `./salat-bot.db`)
- `PORT` - Port for health check server (optional, defaults to 3000)

### Database Support

The bot supports both SQLite (for development) and PostgreSQL (for production):

- **Development**: Set `DATABASE_TYPE=sqlite` - uses local SQLite file
- **Production**: Set `DATABASE_TYPE=postgres` and provide `DATABASE_URL`

Example `.env` for production:
```
BOT_TOKEN=your_bot_token
DATABASE_TYPE=postgres
DATABASE_URL=postgresql://user:pass@host:port/dbname
```

### Supported Madhabs

- **Maliki** (default): Asr prayer when shadow = object length
- **Shafi**: Asr prayer when shadow = object length
- **Hanafi**: Asr prayer when shadow = 2x object length

### Timezone Handling

Currently uses UTC for scheduling. Future enhancements could include:
- Automatic timezone detection from coordinates
- User-configurable timezone preferences
- Localized scheduling

### Health Check Endpoint

The bot includes a health check HTTP endpoint for monitoring:

- **Endpoint**: `GET /health`
- **Port**: Configurable via `PORT` environment variable (default: 3000)
- **Response**: JSON with status, timestamp, uptime, and database status

Example response:
```json
{
  "status": "ok",
  "timestamp": "2024-01-01T12:00:00.000Z",
  "uptime": 3600,
  "database": "connected"
}
```

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## 📄 License

This project is open source and available under the [MIT License](LICENSE).

## 🙏 Acknowledgments

- [Aladhan API](https://aladhan.com/prayer-times-api) for prayer time calculations
- [Telegraf](https://telegraf.js.org/) for Telegram bot framework
- Islamic community for inspiration and requirements

---

**May Allah accept our prayers and make this beneficial for the Ummah 🤲**
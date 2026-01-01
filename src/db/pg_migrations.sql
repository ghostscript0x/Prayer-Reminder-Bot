-- Create users table
CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    telegram_id TEXT UNIQUE NOT NULL,
    lat REAL,
    lon REAL,
    timezone TEXT,
    madhab TEXT DEFAULT 'shafi',
    language TEXT DEFAULT 'en',
    ramadan_mode BOOLEAN DEFAULT FALSE
);

-- Create prayers table
CREATE TABLE IF NOT EXISTS prayers (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL,
    date TEXT NOT NULL,
    fajr BOOLEAN DEFAULT FALSE,
    dhuhr BOOLEAN DEFAULT FALSE,
    asr BOOLEAN DEFAULT FALSE,
    maghrib BOOLEAN DEFAULT FALSE,
    isha BOOLEAN DEFAULT FALSE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    UNIQUE(user_id, date)
);

-- Create logs table for future use
CREATE TABLE IF NOT EXISTS logs (
    id SERIAL PRIMARY KEY,
    user_id INTEGER,
    action TEXT,
    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id)
);
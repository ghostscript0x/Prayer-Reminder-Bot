const sqlite3 = require('sqlite3').verbose();
const { Client } = require('pg');
const fs = require('fs');
const path = require('path');

const DB_TYPE = process.env.DATABASE_TYPE || 'sqlite';
const DB_PATH = path.join(__dirname, '../../salat-bot.db');
const DB_URL = process.env.DATABASE_URL;

class Database {
    constructor() {
        this.db = null;
        this.client = null;
        this.init();
    }

    init() {
        if (DB_TYPE === 'postgres') {
            this.client = new Client({
                connectionString: DB_URL,
                ssl: { rejectUnauthorized: false }
            });
            this.client.connect((err) => {
                if (err) {
                    console.error('Error connecting to PostgreSQL:', err.message);
                } else {
                    this.runMigrations();
                }
            });
        } else {
            this.db = new sqlite3.Database(DB_PATH, (err) => {
                if (err) {
                    console.error('Error opening SQLite database:', err.message);
                } else {
                    this.runMigrations();
                }
            });
        }
    }

    runMigrations() {
        const migrationsPath = path.join(__dirname, 'migrations.sql');
        let sql = fs.readFileSync(migrationsPath, 'utf8');

        if (DB_TYPE === 'postgres') {
            // Adjust SQLite syntax for PostgreSQL
            sql = sql.replace(/INTEGER PRIMARY KEY AUTOINCREMENT/g, 'SERIAL PRIMARY KEY');
        }

        if (DB_TYPE === 'postgres') {
            this.client.query(sql, (err) => {
                if (err) {
                    console.error('Error running PostgreSQL migrations:', err.message);
                }
            });
        } else {
            this.db.exec(sql, (err) => {
                if (err) {
                    console.error('Error running SQLite migrations:', err.message);
                }
            });
        }
    }

    // User operations
    async getUser(telegramId) {
        const sql = 'SELECT * FROM users WHERE telegram_id = $1';
        const params = [telegramId];

        if (DB_TYPE === 'postgres') {
            try {
                const result = await this.client.query(sql, params);
                return result.rows[0] || null;
            } catch (err) {
                throw err;
            }
        } else {
            return new Promise((resolve, reject) => {
                this.db.get('SELECT * FROM users WHERE telegram_id = ?', [telegramId], (err, row) => {
                    if (err) reject(err);
                    else resolve(row);
                });
            });
        }
    }

    async createUser(telegramId, lat, lon, timezone, madhab = 'maliki', language = 'en', ramadanMode = false) {
        const sql = DB_TYPE === 'postgres' ?
            'INSERT INTO users (telegram_id, lat, lon, timezone, madhab, language, ramadan_mode) VALUES ($1, $2, $3, $4, $5, $6, $7) ON CONFLICT (telegram_id) DO UPDATE SET lat = EXCLUDED.lat, lon = EXCLUDED.lon, timezone = EXCLUDED.timezone, madhab = EXCLUDED.madhab, language = EXCLUDED.language, ramadan_mode = EXCLUDED.ramadan_mode RETURNING id' :
            'INSERT OR REPLACE INTO users (telegram_id, lat, lon, timezone, madhab, language, ramadan_mode) VALUES (?, ?, ?, ?, ?, ?, ?)';

        const params = [telegramId, lat, lon, timezone, madhab, language, ramadanMode];

        if (DB_TYPE === 'postgres') {
            try {
                const result = await this.client.query(sql, params);
                return { id: result.rows[0].id };
            } catch (err) {
                throw err;
            }
        } else {
            return new Promise((resolve, reject) => {
                this.db.run(sql, params, function(err) {
                    if (err) reject(err);
                    else resolve({ id: this.lastID });
                });
            });
        }
    }

    async updateUserLocation(telegramId, lat, lon, timezone) {
        const sql = DB_TYPE === 'postgres' ?
            'UPDATE users SET lat = $1, lon = $2, timezone = $3 WHERE telegram_id = $4' :
            'UPDATE users SET lat = ?, lon = ?, timezone = ? WHERE telegram_id = ?';
        const params = [lat, lon, timezone, telegramId];

        if (DB_TYPE === 'postgres') {
            try {
                const result = await this.client.query(sql, params);
                return result.rowCount;
            } catch (err) {
                throw err;
            }
        } else {
            return new Promise((resolve, reject) => {
                this.db.run(sql, params, function(err) {
                    if (err) reject(err);
                    else resolve(this.changes);
                });
            });
        }
    }

    async updateUserPreferences(telegramId, preferences) {
        const { language, madhab, ramadanMode } = preferences;
        const fields = [];
        const values = [];
        let paramIndex = 1;

        if (language !== undefined) {
            fields.push(DB_TYPE === 'postgres' ? `language = $${paramIndex++}` : 'language = ?');
            values.push(language);
        }
        if (madhab !== undefined) {
            fields.push(DB_TYPE === 'postgres' ? `madhab = $${paramIndex++}` : 'madhab = ?');
            values.push(madhab);
        }
        if (ramadanMode !== undefined) {
            fields.push(DB_TYPE === 'postgres' ? `ramadan_mode = $${paramIndex++}` : 'ramadan_mode = ?');
            values.push(ramadanMode);
        }

        if (fields.length === 0) return;

        values.push(telegramId);
        const sql = `UPDATE users SET ${fields.join(', ')} WHERE telegram_id = ${DB_TYPE === 'postgres' ? `$${paramIndex}` : '?'}`;

        if (DB_TYPE === 'postgres') {
            try {
                const result = await this.client.query(sql, values);
                return result.rowCount;
            } catch (err) {
                throw err;
            }
        } else {
            return new Promise((resolve, reject) => {
                this.db.run(sql, values, function(err) {
                    if (err) reject(err);
                    else resolve(this.changes);
                });
            });
        }
    }

    // Prayer operations
    async getTodaysPrayers(userId, date) {
        const sql = DB_TYPE === 'postgres' ?
            'SELECT * FROM prayers WHERE user_id = $1 AND date = $2' :
            'SELECT * FROM prayers WHERE user_id = ? AND date = ?';
        const params = [userId, date];

        if (DB_TYPE === 'postgres') {
            try {
                const result = await this.client.query(sql, params);
                return result.rows[0] || { fajr: false, dhuhr: false, asr: false, maghrib: false, isha: false };
            } catch (err) {
                throw err;
            }
        } else {
            return new Promise((resolve, reject) => {
                this.db.get(sql, params, (err, row) => {
                    if (err) reject(err);
                    else resolve(row || { fajr: false, dhuhr: false, asr: false, maghrib: false, isha: false });
                });
            });
        }
    }

    async recordPrayer(userId, date, prayer) {
        const sql = DB_TYPE === 'postgres' ?
            `INSERT INTO prayers (user_id, date, ${prayer}) VALUES ($1, $2, true) ON CONFLICT (user_id, date) DO UPDATE SET ${prayer} = true` :
            `INSERT INTO prayers (user_id, date, ${prayer}) VALUES (?, ?, true) ON CONFLICT(user_id, date) DO UPDATE SET ${prayer} = true`;
        const params = [userId, date];

        if (DB_TYPE === 'postgres') {
            try {
                const result = await this.client.query(sql, params);
                return result.rowCount;
            } catch (err) {
                throw err;
            }
        } else {
            return new Promise((resolve, reject) => {
                this.db.run(sql, params, function(err) {
                    if (err) reject(err);
                    else resolve(this.changes);
                });
            });
        }
    }

    async resetDailyPrayers() {
        const yesterday = new Date();
        yesterday.setDate(yesterday.getDate() - 1);
        const dateStr = yesterday.toISOString().split('T')[0];

        const sql = DB_TYPE === 'postgres' ?
            'DELETE FROM prayers WHERE date < $1' :
            'DELETE FROM prayers WHERE date < ?';
        const params = [dateStr];

        if (DB_TYPE === 'postgres') {
            try {
                const result = await this.client.query(sql, params);
                return result.rowCount;
            } catch (err) {
                throw err;
            }
        } else {
            return new Promise((resolve, reject) => {
                this.db.run(sql, params, function(err) {
                    if (err) reject(err);
                    else resolve(this.changes);
                });
            });
        }
    }

    async getMonthlyStats(userId, year, month) {
        const startDate = `${year}-${month.toString().padStart(2, '0')}-01`;
        const endDate = new Date(year, month, 0).toISOString().split('T')[0];

        const sql = DB_TYPE === 'postgres' ?
            'SELECT * FROM prayers WHERE user_id = $1 AND date BETWEEN $2 AND $3' :
            'SELECT * FROM prayers WHERE user_id = ? AND date BETWEEN ? AND ?';
        const params = [userId, startDate, endDate];

        if (DB_TYPE === 'postgres') {
            try {
                const result = await this.client.query(sql, params);
                const stats = this.calculateMonthlyStats(result.rows);
                return stats;
            } catch (err) {
                throw err;
            }
        } else {
            return new Promise((resolve, reject) => {
                this.db.all(sql, params, (err, rows) => {
                    if (err) reject(err);
                    else {
                        const stats = this.calculateMonthlyStats(rows);
                        resolve(stats);
                    }
                });
            });
        }
    }

    calculateMonthlyStats(prayers) {
        const totalDays = prayers.length;
        const totalPrayers = totalDays * 5; // 5 prayers per day
        let completedPrayers = 0;
        let currentStreak = 0;
        let bestStreak = 0;
        let tempStreak = 0;

        prayers.forEach(day => {
            const dayCompleted = Object.values(day).filter(val => val === true && typeof val === 'boolean').length;
            completedPrayers += dayCompleted;

            if (dayCompleted === 5) {
                tempStreak++;
                if (tempStreak > bestStreak) bestStreak = tempStreak;
                currentStreak = tempStreak;
            } else {
                tempStreak = 0;
            }
        });

        const averageDaily = totalDays > 0 ? completedPrayers / totalDays : 0;

        return {
            totalPrayers,
            completedPrayers,
            averageDaily,
            bestStreak,
            currentStreak
        };
    }

    // Logging
    async logAction(userId, action) {
        const sql = DB_TYPE === 'postgres' ?
            'INSERT INTO logs (user_id, action) VALUES ($1, $2) RETURNING id' :
            'INSERT INTO logs (user_id, action) VALUES (?, ?)';
        const params = [userId, action];

        if (DB_TYPE === 'postgres') {
            try {
                const result = await this.client.query(sql, params);
                return result.rows[0].id;
            } catch (err) {
                throw err;
            }
        } else {
            return new Promise((resolve, reject) => {
                this.db.run(sql, params, function(err) {
                    if (err) reject(err);
                    else resolve(this.lastID);
                });
            });
        }
    }

    async getAllUsersWithLocation() {
        const sql = DB_TYPE === 'postgres' ?
            'SELECT id, telegram_id, lat, lon, timezone, madhab FROM users WHERE lat IS NOT NULL AND lon IS NOT NULL' :
            'SELECT id, telegram_id, lat, lon, timezone, madhab FROM users WHERE lat IS NOT NULL AND lon IS NOT NULL';

        if (DB_TYPE === 'postgres') {
            try {
                const result = await this.client.query(sql);
                return result.rows;
            } catch (err) {
                throw err;
            }
        } else {
            return new Promise((resolve, reject) => {
                this.db.all(sql, [], (err, rows) => {
                    if (err) reject(err);
                    else resolve(rows);
                });
            });
        }
    }

    close() {
        if (DB_TYPE === 'postgres' && this.client) {
            this.client.end((err) => {
                if (err) {
                    console.error('Error closing PostgreSQL connection:', err.message);
                } else {
                    console.log('PostgreSQL connection closed.');
                }
            });
        } else if (this.db) {
            this.db.close((err) => {
                if (err) {
                    console.error('Error closing SQLite database:', err.message);
                } else {
                    console.log('SQLite database connection closed.');
                }
            });
        }
    }
}

module.exports = new Database();
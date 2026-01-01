require('dotenv').config();
const { Client } = require('pg');
const fs = require('fs');
const path = require('path');

async function runMigrations() {
    const client = new Client({
        connectionString: process.env.DATABASE_URL,
        ssl: { rejectUnauthorized: false }
    });

    try {
        await client.connect();
        console.log('Connected to PostgreSQL');

        // Read and adjust migrations
        const migrationsPath = path.join(__dirname, 'src', 'db', 'migrations.sql');
        let sql = fs.readFileSync(migrationsPath, 'utf8');

        // Adjust SQLite syntax for PostgreSQL
        sql = sql.replace(/INTEGER PRIMARY KEY AUTOINCREMENT/g, 'SERIAL PRIMARY KEY');
        sql = sql.replace(/DATETIME/g, 'TIMESTAMP');

        // Split into individual statements
        const statements = sql.split(';').filter(stmt => stmt.trim().length > 0);

        for (const statement of statements) {
            if (statement.trim()) {
                console.log('Executing:', statement.trim().substring(0, 50) + '...');
                await client.query(statement);
            }
        }

        // Apply CASCADE delete fixes
        console.log('Applying CASCADE delete fixes...');
        await client.query(`
            ALTER TABLE prayers DROP CONSTRAINT IF EXISTS prayers_user_id_fkey;
            ALTER TABLE prayers ADD CONSTRAINT prayers_user_id_fkey FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE;
        `);
        await client.query(`
            ALTER TABLE logs DROP CONSTRAINT IF EXISTS logs_user_id_fkey;
            ALTER TABLE logs ADD CONSTRAINT logs_user_id_fkey FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE;
        `);
        console.log('CASCADE delete fixes applied.');

        console.log('Migrations completed successfully!');
    } catch (error) {
        console.error('Migration failed:', error);
    } finally {
        await client.end();
        console.log('Database connection closed');
    }
}

runMigrations();
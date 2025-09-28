const { Pool } = require('pg');
require('dotenv').config();

// Создание пула подключений к PostgreSQL
const pool = new Pool({
    connectionString: process.env.DB_URL,
    ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false
});

// Проверка подключения к базе данных
const testConnection = async () => {
    try {
        const client = await pool.connect();
        console.log('✅ Подключение к PostgreSQL успешно установлено');
        client.release();
        return true;
    } catch (error) {
        console.error('❌ Ошибка подключения к PostgreSQL:', error.message);
        return false;
    }
};

// Инициализация базы данных (создание таблиц)
const initDatabase = async () => {
    try {
        const client = await pool.connect();
        
        // Создание таблицы розыгрышей
        await client.query(`
            CREATE TABLE IF NOT EXISTS giveaways (
                id SERIAL PRIMARY KEY,
                prize VARCHAR(255) NOT NULL,
                ends_at TIMESTAMP NOT NULL,
                winners_count INTEGER NOT NULL DEFAULT 1,
                status VARCHAR(20) NOT NULL DEFAULT 'active',
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        `);

        // Создание таблицы участников
        await client.query(`
            CREATE TABLE IF NOT EXISTS participants (
                id SERIAL PRIMARY KEY,
                giveaway_id INTEGER NOT NULL REFERENCES giveaways(id) ON DELETE CASCADE,
                user_id BIGINT NOT NULL,
                username VARCHAR(255),
                first_name VARCHAR(255),
                last_name VARCHAR(255),
                joined_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                UNIQUE(giveaway_id, user_id)
            )
        `);

        // Создание таблицы победителей
        await client.query(`
            CREATE TABLE IF NOT EXISTS winners (
                id SERIAL PRIMARY KEY,
                giveaway_id INTEGER NOT NULL REFERENCES giveaways(id) ON DELETE CASCADE,
                user_id BIGINT NOT NULL,
                username VARCHAR(255),
                first_name VARCHAR(255),
                last_name VARCHAR(255),
                place INTEGER NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                UNIQUE(giveaway_id, user_id)
            )
        `);

        // Создание индексов
        await client.query(`
            CREATE INDEX IF NOT EXISTS idx_participants_giveaway_id ON participants(giveaway_id)
        `);
        await client.query(`
            CREATE INDEX IF NOT EXISTS idx_participants_user_id ON participants(user_id)
        `);
        await client.query(`
            CREATE INDEX IF NOT EXISTS idx_winners_giveaway_id ON winners(giveaway_id)
        `);
        await client.query(`
            CREATE INDEX IF NOT EXISTS idx_giveaways_status ON giveaways(status)
        `);
        await client.query(`
            CREATE INDEX IF NOT EXISTS idx_giveaways_ends_at ON giveaways(ends_at)
        `);

        client.release();
        console.log('✅ База данных инициализирована успешно');
        return true;
    } catch (error) {
        console.error('❌ Ошибка инициализации базы данных:', error.message);
        return false;
    }
};

// Функция для выполнения запросов
const query = async (text, params) => {
    const start = Date.now();
    try {
        const res = await pool.query(text, params);
        const duration = Date.now() - start;
        console.log('📊 Выполнен запрос:', { text, duration, rows: res.rowCount });
        return res;
    } catch (error) {
        console.error('❌ Ошибка выполнения запроса:', error.message);
        throw error;
    }
};

// Функция для получения клиента из пула
const getClient = async () => {
    return await pool.connect();
};

module.exports = {
    pool,
    query,
    getClient,
    testConnection,
    initDatabase
};

-- Создание базы данных (выполнить отдельно)
-- CREATE DATABASE giveaway_bot;

-- Таблица розыгрышей
CREATE TABLE IF NOT EXISTS giveaways (
    id SERIAL PRIMARY KEY,
    prize VARCHAR(255) NOT NULL,
    ends_at TIMESTAMP NOT NULL,
    winners_count INTEGER NOT NULL DEFAULT 1,
    status VARCHAR(20) NOT NULL DEFAULT 'active',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Таблица участников
CREATE TABLE IF NOT EXISTS participants (
    id SERIAL PRIMARY KEY,
    giveaway_id INTEGER NOT NULL REFERENCES giveaways(id) ON DELETE CASCADE,
    user_id BIGINT NOT NULL,
    username VARCHAR(255),
    first_name VARCHAR(255),
    last_name VARCHAR(255),
    joined_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(giveaway_id, user_id)
);

-- Таблица победителей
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
);

-- Индексы для оптимизации
CREATE INDEX IF NOT EXISTS idx_participants_giveaway_id ON participants(giveaway_id);
CREATE INDEX IF NOT EXISTS idx_participants_user_id ON participants(user_id);
CREATE INDEX IF NOT EXISTS idx_winners_giveaway_id ON winners(giveaway_id);
CREATE INDEX IF NOT EXISTS idx_giveaways_status ON giveaways(status);
CREATE INDEX IF NOT EXISTS idx_giveaways_ends_at ON giveaways(ends_at);

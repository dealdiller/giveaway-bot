#!/usr/bin/env node

/**
 * Скрипт для тестирования подключения к базе данных
 */

require('dotenv').config();
const { testConnection, initDatabase, query } = require('../db');

async function testDatabase() {
    console.log('🧪 Тестирование подключения к базе данных...\n');

    try {
        // Тест подключения
        console.log('1. Проверка подключения...');
        const connected = await testConnection();
        if (!connected) {
            console.log('❌ Не удалось подключиться к базе данных');
            return;
        }

        // Инициализация БД
        console.log('\n2. Инициализация базы данных...');
        const initialized = await initDatabase();
        if (!initialized) {
            console.log('❌ Не удалось инициализировать базу данных');
            return;
        }

        // Тест создания розыгрыша
        console.log('\n3. Тест создания розыгрыша...');
        const testGiveaway = await query(
            'INSERT INTO giveaways (prize, ends_at, winners_count) VALUES ($1, $2, $3) RETURNING *',
            ['Тестовый приз', new Date(Date.now() + 24 * 60 * 60 * 1000), 1]
        );
        console.log('✅ Розыгрыш создан:', testGiveaway.rows[0]);

        // Тест добавления участника
        console.log('\n4. Тест добавления участника...');
        const testParticipant = await query(
            'INSERT INTO participants (giveaway_id, user_id, username, first_name) VALUES ($1, $2, $3, $4) RETURNING *',
            [testGiveaway.rows[0].id, 123456789, 'testuser', 'Test User']
        );
        console.log('✅ Участник добавлен:', testParticipant.rows[0]);

        // Тест завершения розыгрыша
        console.log('\n5. Тест завершения розыгрыша...');
        const winners = await query(
            'INSERT INTO winners (giveaway_id, user_id, username, first_name, place) VALUES ($1, $2, $3, $4, $5) RETURNING *',
            [testGiveaway.rows[0].id, 123456789, 'testuser', 'Test User', 1]
        );
        console.log('✅ Победитель выбран:', winners.rows[0]);

        // Очистка тестовых данных
        console.log('\n6. Очистка тестовых данных...');
        await query('DELETE FROM winners WHERE giveaway_id = $1', [testGiveaway.rows[0].id]);
        await query('DELETE FROM participants WHERE giveaway_id = $1', [testGiveaway.rows[0].id]);
        await query('DELETE FROM giveaways WHERE id = $1', [testGiveaway.rows[0].id]);
        console.log('✅ Тестовые данные удалены');

        console.log('\n🎉 Все тесты прошли успешно!');
        console.log('✅ База данных готова к работе');

    } catch (error) {
        console.error('\n❌ Ошибка тестирования:', error.message);
        process.exit(1);
    }
}

// Запуск тестов
testDatabase();

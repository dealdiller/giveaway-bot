const { query } = require('../db');

class GiveawayService {
    // Создание нового розыгрыша
    static async createGiveaway(prize, endsAt, winnersCount = 1) {
        try {
            const result = await query(
                'INSERT INTO giveaways (prize, ends_at, winners_count) VALUES ($1, $2, $3) RETURNING *',
                [prize, endsAt, winnersCount]
            );
            return result.rows[0];
        } catch (error) {
            console.error('Ошибка создания розыгрыша:', error);
            throw error;
        }
    }

    // Получение активного розыгрыша
    static async getActiveGiveaway() {
        try {
            const result = await query(
                'SELECT * FROM giveaways WHERE status = $1 AND ends_at > NOW() ORDER BY created_at DESC LIMIT 1',
                ['active']
            );
            return result.rows[0] || null;
        } catch (error) {
            console.error('Ошибка получения активного розыгрыша:', error);
            throw error;
        }
    }

    // Получение розыгрыша по ID
    static async getGiveawayById(id) {
        try {
            const result = await query(
                'SELECT * FROM giveaways WHERE id = $1',
                [id]
            );
            return result.rows[0] || null;
        } catch (error) {
            console.error('Ошибка получения розыгрыша по ID:', error);
            throw error;
        }
    }

    // Получение всех розыгрышей
    static async getAllGiveaways() {
        try {
            const result = await query(
                'SELECT * FROM giveaways ORDER BY created_at DESC'
            );
            return result.rows;
        } catch (error) {
            console.error('Ошибка получения всех розыгрышей:', error);
            throw error;
        }
    }

    // Добавление участника в розыгрыш
    static async addParticipant(giveawayId, userId, username, firstName, lastName) {
        try {
            const result = await query(
                `INSERT INTO participants (giveaway_id, user_id, username, first_name, last_name) 
                 VALUES ($1, $2, $3, $4, $5) 
                 ON CONFLICT (giveaway_id, user_id) DO NOTHING 
                 RETURNING *`,
                [giveawayId, userId, username, firstName, lastName]
            );
            return result.rows[0];
        } catch (error) {
            console.error('Ошибка добавления участника:', error);
            throw error;
        }
    }

    // Проверка участия пользователя в розыгрыше
    static async isParticipant(giveawayId, userId) {
        try {
            const result = await query(
                'SELECT * FROM participants WHERE giveaway_id = $1 AND user_id = $2',
                [giveawayId, userId]
            );
            return result.rows.length > 0;
        } catch (error) {
            console.error('Ошибка проверки участия:', error);
            throw error;
        }
    }

    // Получение всех участников розыгрыша
    static async getParticipants(giveawayId) {
        try {
            const result = await query(
                'SELECT * FROM participants WHERE giveaway_id = $1 ORDER BY joined_at ASC',
                [giveawayId]
            );
            return result.rows;
        } catch (error) {
            console.error('Ошибка получения участников:', error);
            throw error;
        }
    }

    // Подсчет участников розыгрыша
    static async getParticipantsCount(giveawayId) {
        try {
            const result = await query(
                'SELECT COUNT(*) as count FROM participants WHERE giveaway_id = $1',
                [giveawayId]
            );
            return parseInt(result.rows[0].count);
        } catch (error) {
            console.error('Ошибка подсчета участников:', error);
            throw error;
        }
    }

    // Завершение розыгрыша и выбор победителей
    static async endGiveaway(giveawayId) {
        try {
            const client = await require('../db').getClient();
            
            try {
                await client.query('BEGIN');

                // Получаем информацию о розыгрыше
                const giveawayResult = await client.query(
                    'SELECT * FROM giveaways WHERE id = $1 AND status = $2',
                    [giveawayId, 'active']
                );

                if (giveawayResult.rows.length === 0) {
                    throw new Error('Розыгрыш не найден или уже завершен');
                }

                const giveaway = giveawayResult.rows[0];

                // Получаем всех участников
                const participantsResult = await client.query(
                    'SELECT * FROM participants WHERE giveaway_id = $1',
                    [giveawayId]
                );

                const participants = participantsResult.rows;

                if (participants.length === 0) {
                    throw new Error('Нет участников в розыгрыше');
                }

                // Случайно выбираем победителей
                const shuffled = participants.sort(() => 0.5 - Math.random());
                const winners = shuffled.slice(0, Math.min(giveaway.winners_count, participants.length));

                // Сохраняем победителей
                const winnersData = [];
                for (let i = 0; i < winners.length; i++) {
                    const winner = winners[i];
                    const winnerResult = await client.query(
                        `INSERT INTO winners (giveaway_id, user_id, username, first_name, last_name, place) 
                         VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
                        [giveawayId, winner.user_id, winner.username, winner.first_name, winner.last_name, i + 1]
                    );
                    winnersData.push(winnerResult.rows[0]);
                }

                // Обновляем статус розыгрыша
                await client.query(
                    'UPDATE giveaways SET status = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
                    ['completed', giveawayId]
                );

                await client.query('COMMIT');

                return {
                    giveaway,
                    winners: winnersData,
                    totalParticipants: participants.length
                };

            } catch (error) {
                await client.query('ROLLBACK');
                throw error;
            } finally {
                client.release();
            }
        } catch (error) {
            console.error('Ошибка завершения розыгрыша:', error);
            throw error;
        }
    }

    // Получение победителей розыгрыша
    static async getWinners(giveawayId) {
        try {
            const result = await query(
                'SELECT * FROM winners WHERE giveaway_id = $1 ORDER BY place ASC',
                [giveawayId]
            );
            return result.rows;
        } catch (error) {
            console.error('Ошибка получения победителей:', error);
            throw error;
        }
    }

    // Обновление статуса розыгрыша
    static async updateGiveawayStatus(giveawayId, status) {
        try {
            const result = await query(
                'UPDATE giveaways SET status = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2 RETURNING *',
                [status, giveawayId]
            );
            return result.rows[0];
        } catch (error) {
            console.error('Ошибка обновления статуса розыгрыша:', error);
            throw error;
        }
    }

    // Получение истекших розыгрышей
    static async getExpiredGiveaways() {
        try {
            const result = await query(
                'SELECT * FROM giveaways WHERE status = $1 AND ends_at <= NOW()',
                ['active']
            );
            return result.rows;
        } catch (error) {
            console.error('Ошибка получения истекших розыгрышей:', error);
            throw error;
        }
    }
}

module.exports = GiveawayService;

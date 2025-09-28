const { Telegraf, Markup } = require('telegraf');
const { testConnection, initDatabase } = require('./db');
const GiveawayService = require('./services/giveawayService');
require('dotenv').config();

// Проверка переменных окружения
if (!process.env.BOT_TOKEN) {
    console.error('❌ BOT_TOKEN не установлен в переменных окружения');
    process.exit(1);
}

if (!process.env.DB_URL) {
    console.error('❌ DB_URL не установлен в переменных окружения');
    process.exit(1);
}

const ADMIN_USER_ID = parseInt(process.env.ADMIN_USER_ID) || null;

// Создание экземпляра бота
const bot = new Telegraf(process.env.BOT_TOKEN);

// Middleware для логирования
bot.use((ctx, next) => {
    const start = Date.now();
    return next().then(() => {
        const ms = Date.now() - start;
        console.log(`📝 ${ctx.from.username || ctx.from.id}: ${ctx.message?.text || ctx.callbackQuery?.data} (${ms}ms)`);
    });
});

// Проверка прав администратора
const isAdmin = (ctx) => {
    return ADMIN_USER_ID && ctx.from.id === ADMIN_USER_ID;
};

// Команда /start
bot.start((ctx) => {
    const welcomeMessage = `
🎉 Добро пожаловать в Giveaway Bot!

Доступные команды:
/join - Участвовать в текущем розыгрыше
/status - Проверить статус розыгрыша
/help - Показать справку

${isAdmin(ctx) ? `
👑 Админские команды:
/new_giveaway - Создать новый розыгрыш
/end_giveaway <id> - Завершить розыгрыш
/list_giveaways - Список всех розыгрышей
` : ''}
    `;
    
    ctx.reply(welcomeMessage.trim());
});

// Команда /help
bot.help((ctx) => {
    const helpMessage = `
📖 Справка по командам:

👤 Пользовательские команды:
/join - Участвовать в текущем активном розыгрыше
/status - Показать информацию о текущем розыгрыше

${isAdmin(ctx) ? `
👑 Админские команды:
/new_giveaway - Создать новый розыгрыш
/end_giveaway <id> - Завершить розыгрыш и выбрать победителей
/list_giveaways - Показать все розыгрыши
` : ''}

❓ Если у вас есть вопросы, обратитесь к администратору.
    `;
    
    ctx.reply(helpMessage.trim());
});

// Команда /join - участие в розыгрыше
bot.command('join', async (ctx) => {
    try {
        // Получаем активный розыгрыш
        const activeGiveaway = await GiveawayService.getActiveGiveaway();
        
        if (!activeGiveaway) {
            return ctx.reply('❌ В данный момент нет активных розыгрышей.');
        }

        // Проверяем, не истек ли розыгрыш
        const now = new Date();
        const endsAt = new Date(activeGiveaway.ends_at);
        
        if (now > endsAt) {
            return ctx.reply('❌ Розыгрыш уже завершен.');
        }

        // Проверяем, не участвует ли уже пользователь
        const isAlreadyParticipant = await GiveawayService.isParticipant(
            activeGiveaway.id, 
            ctx.from.id
        );

        if (isAlreadyParticipant) {
            return ctx.reply('✅ Вы уже участвуете в этом розыгрыше!');
        }

        // Добавляем участника
        await GiveawayService.addParticipant(
            activeGiveaway.id,
            ctx.from.id,
            ctx.from.username,
            ctx.from.first_name,
            ctx.from.last_name
        );

        // Получаем количество участников
        const participantsCount = await GiveawayService.getParticipantsCount(activeGiveaway.id);

        const successMessage = `
🎉 Поздравляем! Вы успешно присоединились к розыгрышу!

🏆 Приз: ${activeGiveaway.prize}
👥 Участников: ${participantsCount}
⏰ Завершение: ${endsAt.toLocaleString('ru-RU')}
🎯 Количество победителей: ${activeGiveaway.winners_count}

Удачи! 🍀
        `;

        ctx.reply(successMessage.trim());

    } catch (error) {
        console.error('Ошибка в команде /join:', error);
        ctx.reply('❌ Произошла ошибка при добавлении в розыгрыш. Попробуйте позже.');
    }
});

// Команда /status - статус розыгрыша
bot.command('status', async (ctx) => {
    try {
        const activeGiveaway = await GiveawayService.getActiveGiveaway();
        
        if (!activeGiveaway) {
            return ctx.reply('❌ В данный момент нет активных розыгрышей.');
        }

        const participantsCount = await GiveawayService.getParticipantsCount(activeGiveaway.id);
        const isParticipant = await GiveawayService.isParticipant(activeGiveaway.id, ctx.from.id);
        const endsAt = new Date(activeGiveaway.ends_at);
        const now = new Date();
        const timeLeft = endsAt - now;

        let timeLeftText;
        if (timeLeft <= 0) {
            timeLeftText = '⏰ Розыгрыш завершен';
        } else {
            const hours = Math.floor(timeLeft / (1000 * 60 * 60));
            const minutes = Math.floor((timeLeft % (1000 * 60 * 60)) / (1000 * 60));
            timeLeftText = `⏰ Осталось: ${hours}ч ${minutes}м`;
        }

        const statusMessage = `
📊 Статус розыгрыша:

🏆 Приз: ${activeGiveaway.prize}
👥 Участников: ${participantsCount}
🎯 Победителей будет: ${activeGiveaway.winners_count}
${timeLeftText}
📅 Завершение: ${endsAt.toLocaleString('ru-RU')}

${isParticipant ? '✅ Вы участвуете в розыгрыше' : '❌ Вы не участвуете в розыгрыше'}
        `;

        ctx.reply(statusMessage.trim());

    } catch (error) {
        console.error('Ошибка в команде /status:', error);
        ctx.reply('❌ Произошла ошибка при получении статуса. Попробуйте позже.');
    }
});

// Админские команды

// Команда /new_giveaway - создание нового розыгрыша
bot.command('new_giveaway', async (ctx) => {
    if (!isAdmin(ctx)) {
        return ctx.reply('❌ У вас нет прав для выполнения этой команды.');
    }

    try {
        const args = ctx.message.text.split(' ').slice(1);
        
        if (args.length < 3) {
            return ctx.reply(`
❌ Неверный формат команды.

Использование: /new_giveaway <приз> <количество_победителей> <дата_окончания>

Пример: /new_giveaway "iPhone 15" 3 "2024-12-31 23:59"
            `);
        }

        const prize = args[0].replace(/"/g, '');
        const winnersCount = parseInt(args[1]);
        const endDateStr = args[2].replace(/"/g, '');

        if (isNaN(winnersCount) || winnersCount < 1) {
            return ctx.reply('❌ Количество победителей должно быть положительным числом.');
        }

        const endsAt = new Date(endDateStr);
        if (isNaN(endsAt.getTime())) {
            return ctx.reply('❌ Неверный формат даты. Используйте: YYYY-MM-DD HH:MM');
        }

        if (endsAt <= new Date()) {
            return ctx.reply('❌ Дата окончания должна быть в будущем.');
        }

        // Проверяем, есть ли уже активный розыгрыш
        const activeGiveaway = await GiveawayService.getActiveGiveaway();
        if (activeGiveaway) {
            return ctx.reply('❌ Уже есть активный розыгрыш. Завершите его перед созданием нового.');
        }

        // Создаем новый розыгрыш
        const newGiveaway = await GiveawayService.createGiveaway(prize, endsAt, winnersCount);

        const successMessage = `
🎉 Новый розыгрыш создан!

🆔 ID: ${newGiveaway.id}
🏆 Приз: ${newGiveaway.prize}
🎯 Победителей: ${newGiveaway.winners_count}
⏰ Завершение: ${endsAt.toLocaleString('ru-RU')}

Пользователи могут участвовать командой /join
        `;

        ctx.reply(successMessage.trim());

    } catch (error) {
        console.error('Ошибка в команде /new_giveaway:', error);
        ctx.reply('❌ Произошла ошибка при создании розыгрыша. Проверьте формат данных.');
    }
});

// Команда /end_giveaway - завершение розыгрыша
bot.command('end_giveaway', async (ctx) => {
    if (!isAdmin(ctx)) {
        return ctx.reply('❌ У вас нет прав для выполнения этой команды.');
    }

    try {
        const args = ctx.message.text.split(' ').slice(1);
        
        if (args.length < 1) {
            return ctx.reply('❌ Укажите ID розыгрыша.\nИспользование: /end_giveaway <id>');
        }

        const giveawayId = parseInt(args[0]);
        if (isNaN(giveawayId)) {
            return ctx.reply('❌ ID розыгрыша должен быть числом.');
        }

        // Проверяем существование розыгрыша
        const giveaway = await GiveawayService.getGiveawayById(giveawayId);
        if (!giveaway) {
            return ctx.reply('❌ Розыгрыш с таким ID не найден.');
        }

        if (giveaway.status !== 'active') {
            return ctx.reply('❌ Этот розыгрыш уже завершен.');
        }

        // Завершаем розыгрыш
        const result = await GiveawayService.endGiveaway(giveawayId);

        let winnersText = '';
        if (result.winners.length > 0) {
            winnersText = '\n🏆 Победители:\n';
            result.winners.forEach((winner, index) => {
                const name = winner.first_name || winner.username || `Пользователь ${winner.user_id}`;
                winnersText += `${index + 1}. @${winner.username || 'username'} (${name})\n`;
            });
        } else {
            winnersText = '\n❌ Победители не выбраны (нет участников)';
        }

        const endMessage = `
🎉 Розыгрыш завершен!

🆔 ID: ${result.giveaway.id}
🏆 Приз: ${result.giveaway.prize}
👥 Участников: ${result.totalParticipants}
🎯 Победителей: ${result.winners.length}
${winnersText}
        `;

        ctx.reply(endMessage.trim());

    } catch (error) {
        console.error('Ошибка в команде /end_giveaway:', error);
        ctx.reply('❌ Произошла ошибка при завершении розыгрыша: ' + error.message);
    }
});

// Команда /list_giveaways - список всех розыгрышей
bot.command('list_giveaways', async (ctx) => {
    if (!isAdmin(ctx)) {
        return ctx.reply('❌ У вас нет прав для выполнения этой команды.');
    }

    try {
        const giveaways = await GiveawayService.getAllGiveaways();
        
        if (giveaways.length === 0) {
            return ctx.reply('📝 Розыгрышей пока нет.');
        }

        let listMessage = '📋 Список всех розыгрышей:\n\n';
        
        giveaways.forEach((giveaway, index) => {
            const status = giveaway.status === 'active' ? '🟢 Активен' : '🔴 Завершен';
            const endsAt = new Date(giveaway.ends_at).toLocaleString('ru-RU');
            
            listMessage += `${index + 1}. ID: ${giveaway.id}\n`;
            listMessage += `   🏆 ${giveaway.prize}\n`;
            listMessage += `   ${status}\n`;
            listMessage += `   ⏰ ${endsAt}\n`;
            listMessage += `   🎯 Победителей: ${giveaway.winners_count}\n\n`;
        });

        ctx.reply(listMessage.trim());

    } catch (error) {
        console.error('Ошибка в команде /list_giveaways:', error);
        ctx.reply('❌ Произошла ошибка при получении списка розыгрышей.');
    }
});

// Обработка неизвестных команд
bot.on('text', (ctx) => {
    ctx.reply('❓ Неизвестная команда. Используйте /help для просмотра доступных команд.');
});

// Обработка ошибок
bot.catch((err, ctx) => {
    console.error('Ошибка бота:', err);
    ctx.reply('❌ Произошла внутренняя ошибка. Попробуйте позже.');
});

// Инициализация и запуск бота
const startBot = async () => {
    try {
        console.log('🚀 Запуск Giveaway Bot...');
        
        // Проверяем подключение к базе данных
        const dbConnected = await testConnection();
        if (!dbConnected) {
            console.error('❌ Не удалось подключиться к базе данных');
            process.exit(1);
        }

        // Инициализируем базу данных
        const dbInitialized = await initDatabase();
        if (!dbInitialized) {
            console.error('❌ Не удалось инициализировать базу данных');
            process.exit(1);
        }

        // Запускаем бота
        await bot.launch();
        console.log('✅ Giveaway Bot успешно запущен!');
        console.log(`👑 Админ ID: ${ADMIN_USER_ID || 'не установлен'}`);

        // Graceful shutdown
        process.once('SIGINT', () => bot.stop('SIGINT'));
        process.once('SIGTERM', () => bot.stop('SIGTERM'));

    } catch (error) {
        console.error('❌ Ошибка запуска бота:', error);
        process.exit(1);
    }
};

// Запускаем бота
startBot();

# 📚 Примеры использования Giveaway Bot

## 🚀 Быстрый старт

### 1. Настройка бота

```bash
# Клонирование и установка
git clone <repository-url>
cd giveaway_bot
npm install

# Настройка переменных окружения
cp .env.example .env
# Отредактируйте .env файл
```

### 2. Запуск с Docker

```bash
# Запуск всех сервисов
docker-compose up -d

# Проверка статуса
docker-compose ps

# Просмотр логов
docker-compose logs -f bot
```

## 🤖 Примеры команд

### Создание розыгрыша

```bash
# Простой розыгрыш
/new_giveaway "iPhone 15" 1 "2024-12-31 23:59"

# Розыгрыш с несколькими победителями
/new_giveaway "PlayStation 5" 3 "2024-12-25 20:00"

# Розыгрыш с призом в кавычках
/new_giveaway "Годовой абонемент в спортзал" 2 "2024-11-30 18:00"
```

### Управление розыгрышами

```bash
# Просмотр всех розыгрышей
/list_giveaways

# Завершение розыгрыша
/end_giveaway 1

# Проверка статуса
/status
```

### Участие в розыгрыше

```bash
# Присоединение к розыгрышу
/join

# Проверка статуса участия
/status
```

## 🗄 Примеры SQL запросов

### Просмотр активных розыгрышей

```sql
SELECT * FROM giveaways 
WHERE status = 'active' 
AND ends_at > NOW() 
ORDER BY created_at DESC;
```

### Статистика участников

```sql
SELECT 
    g.prize,
    COUNT(p.id) as participants_count,
    g.winners_count
FROM giveaways g
LEFT JOIN participants p ON g.id = p.giveaway_id
WHERE g.status = 'active'
GROUP BY g.id, g.prize, g.winners_count;
```

### Топ участников

```sql
SELECT 
    user_id,
    username,
    first_name,
    COUNT(*) as giveaways_participated
FROM participants
GROUP BY user_id, username, first_name
ORDER BY giveaways_participated DESC
LIMIT 10;
```

## 🐳 Docker примеры

### Запуск только базы данных

```bash
docker-compose up -d postgres
```

### Пересборка бота

```bash
docker-compose build bot
docker-compose up -d bot
```

### Резервное копирование БД

```bash
docker-compose exec postgres pg_dump -U giveaway_user giveaway_bot > backup.sql
```

### Восстановление БД

```bash
docker-compose exec -T postgres psql -U giveaway_user giveaway_bot < backup.sql
```

## 🔧 Настройка для продакшена

### Переменные окружения

```env
# Продакшен настройки
NODE_ENV=production
BOT_TOKEN=your_production_bot_token
DB_URL=postgresql://user:password@prod-db:5432/giveaway_bot
ADMIN_USER_ID=123456789

# Дополнительные настройки
LOG_LEVEL=info
MAX_PARTICIPANTS=1000
```

### Docker Compose для продакшена

```yaml
version: '3.8'
services:
  bot:
    image: your-registry/giveaway-bot:latest
    restart: always
    environment:
      NODE_ENV: production
      BOT_TOKEN: ${BOT_TOKEN}
      DB_URL: ${DB_URL}
      ADMIN_USER_ID: ${ADMIN_USER_ID}
    volumes:
      - ./logs:/app/logs
    depends_on:
      - postgres
```

## 📊 Мониторинг и логи

### Просмотр логов

```bash
# Логи бота
docker-compose logs -f bot

# Логи базы данных
docker-compose logs -f postgres

# Все логи
docker-compose logs -f
```

### Мониторинг производительности

```bash
# Использование ресурсов
docker stats

# Статус контейнеров
docker-compose ps
```

## 🚀 CI/CD примеры

### GitHub Actions секреты

```bash
# Настройка секретов в GitHub
gh secret set SERVER_HOST --body "your-server-ip"
gh secret set SERVER_USER --body "deploy-user"
gh secret set SERVER_SSH_KEY --body "$(cat ~/.ssh/id_rsa)"
gh secret set SERVER_PORT --body "22"
```

### Автоматический деплой

```yaml
# .github/workflows/deploy.yml
name: Deploy
on:
  push:
    branches: [main]
jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: appleboy/ssh-action@v1.0.0
        with:
          host: ${{ secrets.SERVER_HOST }}
          username: ${{ secrets.SERVER_USER }}
          key: ${{ secrets.SERVER_SSH_KEY }}
          script: |
            cd /opt/giveaway-bot
            git pull origin main
            docker-compose down
            docker-compose up -d
```

## 🔒 Безопасность

### Настройка файрвола

```bash
# Разрешить только необходимые порты
ufw allow 22    # SSH
ufw allow 80    # HTTP
ufw allow 443   # HTTPS
ufw enable
```

### Резервное копирование

```bash
#!/bin/bash
# backup.sh
DATE=$(date +%Y%m%d_%H%M%S)
docker-compose exec postgres pg_dump -U giveaway_user giveaway_bot > "backup_${DATE}.sql"
```

## 📱 Интеграция с Telegram

### Создание бота

1. Напишите @BotFather в Telegram
2. Используйте команду `/newbot`
3. Следуйте инструкциям
4. Получите токен бота

### Получение Admin User ID

1. Напишите @userinfobot
2. Отправьте любое сообщение
3. Скопируйте ваш ID

## 🎯 Расширенные возможности

### Кастомные команды

```javascript
// Добавление новой команды в bot.js
bot.command('stats', async (ctx) => {
    const stats = await GiveawayService.getStats();
    ctx.reply(`📊 Статистика: ${stats.totalGiveaways} розыгрышей`);
});
```

### Уведомления

```javascript
// Отправка уведомления всем участникам
const participants = await GiveawayService.getParticipants(giveawayId);
for (const participant of participants) {
    await bot.telegram.sendMessage(
        participant.user_id, 
        '🎉 Розыгрыш завершен!'
    );
}
```

---

**Удачного использования! 🎉**

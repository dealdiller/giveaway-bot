# ⚡ Быстрый старт Giveaway Bot

## 🚀 Запуск за 5 минут

### Вариант 1: Docker (Рекомендуется)

```bash
# 1. Клонируйте репозиторий
git clone <repository-url>
cd giveaway_bot

# 2. Настройте переменные окружения
cp .env.example .env
# Отредактируйте .env файл с вашими данными

# 3. Запустите все сервисы
docker-compose up -d

# 4. Проверьте статус
docker-compose ps
```

### Вариант 2: Локальная установка

```bash
# 1. Установите зависимости
npm install

# 2. Настройте .env файл
cp .env.example .env

# 3. Настройте PostgreSQL
createdb giveaway_bot
psql giveaway_bot < database/schema.sql

# 4. Запустите бота
npm start
```

## 🔧 Настройка

### 1. Получите токен бота

1. Напишите @BotFather в Telegram
2. Используйте `/newbot`
3. Следуйте инструкциям
4. Скопируйте токен

### 2. Получите ваш User ID

1. Напишите @userinfobot
2. Отправьте любое сообщение
3. Скопируйте ваш ID

### 3. Настройте .env файл

```env
BOT_TOKEN=1234567890:ABCdefGHIjklMNOpqrsTUVwxyz
DB_URL=postgresql://giveaway_user:giveaway_password@localhost:5432/giveaway_bot
ADMIN_USER_ID=123456789
```

## 🎮 Первые команды

### Создайте розыгрыш

```
/new_giveaway "iPhone 15" 1 "2024-12-31 23:59"
```

### Участвуйте в розыгрыше

```
/join
```

### Завершите розыгрыш

```
/end_giveaway 1
```

## 🐳 Docker команды

```bash
# Запуск
docker-compose up -d

# Остановка
docker-compose down

# Перезапуск
docker-compose restart

# Логи
docker-compose logs -f bot

# Обновление
docker-compose pull
docker-compose up -d
```

## 🔍 Проверка работы

### 1. Проверьте логи

```bash
docker-compose logs bot
```

Должно быть:
```
✅ Подключение к PostgreSQL успешно установлено
✅ База данных инициализирована успешно
✅ Giveaway Bot успешно запущен!
```

### 2. Проверьте базу данных

```bash
# Подключение к БД
docker-compose exec postgres psql -U giveaway_user -d giveaway_bot

# Проверка таблиц
\dt

# Выход
\q
```

### 3. Проверьте бота

Напишите боту `/start` - он должен ответить приветствием.

## 🆘 Решение проблем

### Бот не отвечает

1. Проверьте токен в .env
2. Проверьте логи: `docker-compose logs bot`
3. Убедитесь, что бот запущен: `docker-compose ps`

### Ошибка подключения к БД

1. Проверьте DB_URL в .env
2. Убедитесь, что PostgreSQL запущен: `docker-compose ps`
3. Проверьте логи БД: `docker-compose logs postgres`

### Команды не работают

1. Убедитесь, что вы админ (проверьте ADMIN_USER_ID)
2. Проверьте формат команд в README.md
3. Проверьте логи бота

## 📊 Мониторинг

### Веб-интерфейс pgAdmin

Откройте http://localhost:8080
- Email: admin@giveaway.com
- Password: admin123

### Логи в реальном времени

```bash
docker-compose logs -f
```

## 🎉 Готово!

Ваш Giveaway Bot готов к работе! 

📖 Подробная документация: [README.md](README.md)
📚 Примеры использования: [EXAMPLES.md](EXAMPLES.md)

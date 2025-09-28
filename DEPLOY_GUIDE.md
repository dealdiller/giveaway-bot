# 🚀 Краткое руководство по деплою Giveaway Bot

## ⚡ Быстрый деплой (5 минут)

### 1. Подготовка сервера
```bash
# Подключение к серверу
ssh root@your-server-ip

# Клонирование и запуск скрипта настройки
git clone https://github.com/your-username/giveaway-bot.git /opt/giveaway-bot
cd /opt/giveaway-bot
chmod +x scripts/*.sh
./scripts/setup-server.sh
```

### 2. Настройка проекта
```bash
# Перезаход в систему (для применения Docker группы)
exit
ssh your-username@your-server-ip

# Переход в проект
cd /opt/giveaway-bot

# Настройка переменных окружения
cp .env.example .env
nano .env
```

### 3. Запуск деплоя
```bash
# Автоматический деплой
./scripts/deploy.sh

# Или ручной запуск
docker compose up -d
```

---

## 📋 Пошаговая инструкция

### Шаг 1: Создание Telegram бота
1. Найдите @BotFather в Telegram
2. Отправьте `/newbot`
3. Введите имя и username бота
4. Скопируйте токен

### Шаг 2: Получение User ID
1. Найдите @userinfobot в Telegram
2. Отправьте любое сообщение
3. Скопируйте ваш ID

### Шаг 3: Настройка .env файла
```env
BOT_TOKEN=ваш_токен_от_BotFather
ADMIN_USER_ID=ваш_telegram_id
DB_URL=postgresql://giveaway_user:giveaway_password@postgres:5432/giveaway_bot
NODE_ENV=production
```

### Шаг 4: Запуск
```bash
docker compose up -d
```

---

## 🔧 Полезные команды

### Управление контейнерами
```bash
# Статус
docker compose ps

# Логи
docker compose logs -f bot

# Перезапуск
docker compose restart bot

# Остановка
docker compose down

# Обновление
docker compose pull && docker compose up -d
```

### Мониторинг
```bash
# Мониторинг системы
./monitor.sh

# Резервная копия
./backup.sh

# Статус сервиса
sudo systemctl status giveaway-bot.service
```

### Тестирование
```bash
# Тест базы данных
npm run test-db

# Проверка подключения
docker compose exec postgres psql -U giveaway_user -d giveaway_bot
```

---

## 🌐 Доступные сервисы

- **Telegram Bot**: Найдите бота в Telegram
- **pgAdmin**: http://your-server-ip:8080
  - Email: admin@giveaway.com
  - Password: admin123
- **PostgreSQL**: localhost:5432 (только с сервера)

---

## 🆘 Решение проблем

### Бот не отвечает
```bash
# Проверка логов
docker compose logs bot

# Проверка токена
cat .env | grep BOT_TOKEN

# Перезапуск
docker compose restart bot
```

### Ошибка базы данных
```bash
# Проверка статуса
docker compose ps postgres

# Проверка логов
docker compose logs postgres

# Перезапуск
docker compose restart postgres
```

### Проблемы с правами
```bash
# Проверка прав
ls -la .env

# Исправление прав
chmod 600 .env
chown $USER:$USER .env
```

---

## 📊 Мониторинг и логи

### Логи приложения
```bash
# Логи бота
docker compose logs -f bot

# Логи базы данных
docker compose logs -f postgres

# Все логи
docker compose logs -f
```

### Системные логи
```bash
# Логи сервиса
sudo journalctl -u giveaway-bot.service -f

# Логи мониторинга
tail -f /var/log/giveaway-bot/system-monitor.log
```

### Резервные копии
```bash
# Создание резервной копии
./backup.sh

# Восстановление
gunzip -c backup_file.sql.gz | docker compose exec -T postgres psql -U giveaway_user -d giveaway_bot
```

---

## 🔒 Безопасность

### Файрвол
```bash
# Статус файрвола
sudo ufw status

# Разрешить доступ к pgAdmin только с вашего IP
sudo ufw allow from YOUR_IP_ADDRESS to any port 8080
```

### SSL/HTTPS (опционально)
```bash
# Установка SSL для pgAdmin
sudo certbot --nginx -d your-domain.com
```

---

## 📈 Масштабирование

### Увеличение ресурсов
```bash
# Ограничение памяти для контейнеров
# Добавьте в docker-compose.yml:
deploy:
  resources:
    limits:
      memory: 512M
```

### Горизонтальное масштабирование
```bash
# Запуск нескольких экземпляров бота
docker compose up -d --scale bot=3
```

---

## 🎯 Тестирование бота

### Основные команды
```bash
# В Telegram:
/start          # Приветствие
/join           # Участие в розыгрыше
/status         # Статус розыгрыша
/help           # Справка
```

### Админские команды
```bash
# В Telegram (только для админа):
/new_giveaway "iPhone 15" 1 "2024-12-31 23:59"
/end_giveaway 1
/list_giveaways
```

---

## 📞 Поддержка

### Полезные ссылки
- [Подробная документация](README.md)
- [Примеры использования](EXAMPLES.md)
- [Полная инструкция по деплою](DEPLOY_UBUNTU.md)

### Логи и диагностика
```bash
# Полная диагностика
./monitor.sh

# Проверка системы
/usr/local/bin/system-monitor.sh

# Статус всех сервисов
sudo systemctl status giveaway-bot.service
```

---

**🎉 Удачного деплоя!**

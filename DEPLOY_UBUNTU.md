# 🚀 Подробная инструкция по деплою Giveaway Bot на Ubuntu сервер

## 📋 Содержание
1. [Подготовка сервера](#подготовка-сервера)
2. [Установка Docker](#установка-docker)
3. [Настройка Git](#настройка-git)
4. [Клонирование проекта](#клонирование-проекта)
5. [Настройка переменных окружения](#настройка-переменных-окружения)
6. [Создание Telegram бота](#создание-telegram-бота)
7. [Запуск проекта](#запуск-проекта)
8. [Настройка автозапуска](#настройка-автозапуска)
9. [Настройка мониторинга](#настройка-мониторинга)
10. [Настройка резервного копирования](#настройка-резервного-копирования)
11. [Настройка SSL/HTTPS](#настройка-sslhttps)
12. [Настройка файрвола](#настройка-файрвола)
13. [Проверка работы](#проверка-работы)
14. [Решение проблем](#решение-проблем)

---

## 🖥 Подготовка сервера

### 1. Подключение к серверу

```bash
# Подключение по SSH
ssh root@your-server-ip
# или
ssh username@your-server-ip
```

### 2. Обновление системы

```bash
# Обновляем список пакетов
sudo apt update

# Обновляем установленные пакеты
sudo apt upgrade -y

# Устанавливаем необходимые пакеты
sudo apt install -y curl wget git nano htop unzip software-properties-common apt-transport-https ca-certificates gnupg lsb-release
```

### 3. Создание пользователя для деплоя (рекомендуется)

```bash
# Создаем пользователя
sudo adduser deploy

# Добавляем в группу sudo
sudo usermod -aG sudo deploy

# Переключаемся на нового пользователя
su - deploy
```

---

## 🐳 Установка Docker

### 1. Удаление старых версий Docker

```bash
sudo apt remove -y docker docker-engine docker.io containerd runc
```

### 2. Установка Docker

```bash
# Добавляем официальный GPG ключ Docker
curl -fsSL https://download.docker.com/linux/ubuntu/gpg | sudo gpg --dearmor -o /usr/share/keyrings/docker-archive-keyring.gpg

# Добавляем репозиторий Docker
echo "deb [arch=$(dpkg --print-architecture) signed-by=/usr/share/keyrings/docker-archive-keyring.gpg] https://download.docker.com/linux/ubuntu $(lsb_release -cs) stable" | sudo tee /etc/apt/sources.list.d/docker.list > /dev/null

# Обновляем список пакетов
sudo apt update

# Устанавливаем Docker
sudo apt install -y docker-ce docker-ce-cli containerd.io docker-compose-plugin

# Проверяем установку
docker --version
docker compose version
```

### 3. Настройка Docker

```bash
# Добавляем пользователя в группу docker
sudo usermod -aG docker $USER

# Перезагружаем сессию (или выходим и заходим заново)
newgrp docker

# Проверяем работу Docker
docker run hello-world
```

### 4. Настройка автозапуска Docker

```bash
# Включаем автозапуск Docker
sudo systemctl enable docker
sudo systemctl start docker

# Проверяем статус
sudo systemctl status docker
```

---

## 📁 Настройка Git

### 1. Установка Git (если не установлен)

```bash
sudo apt install -y git
```

### 2. Настройка Git

```bash
# Настройка пользователя Git
git config --global user.name "Your Name"
git config --global user.email "your.email@example.com"

# Настройка SSH ключей (если используете GitHub)
ssh-keygen -t rsa -b 4096 -C "your.email@example.com"

# Показываем публичный ключ для добавления в GitHub
cat ~/.ssh/id_rsa.pub
```

### 3. Добавление SSH ключа в GitHub

1. Скопируйте содержимое `~/.ssh/id_rsa.pub`
2. Перейдите в GitHub → Settings → SSH and GPG keys
3. Нажмите "New SSH key"
4. Вставьте ключ и сохраните

---

## 📂 Клонирование проекта

### 1. Создание директории для проекта

```bash
# Создаем директорию
sudo mkdir -p /opt/giveaway-bot
sudo chown $USER:$USER /opt/giveaway-bot
cd /opt/giveaway-bot
```

### 2. Клонирование репозитория

```bash
# Клонируем проект
git clone https://github.com/your-username/giveaway-bot.git .

# Или если используете SSH
git clone git@github.com:your-username/giveaway-bot.git .
```

### 3. Проверка файлов

```bash
# Проверяем, что все файлы на месте
ls -la

# Должны быть файлы:
# - bot.js
# - docker-compose.yml
# - Dockerfile
# - package.json
# - и другие
```

---

## ⚙️ Настройка переменных окружения

### 1. Создание .env файла

```bash
# Копируем пример
cp .env.example .env

# Редактируем файл
nano .env
```

### 2. Содержимое .env файла

```env
# Telegram Bot Token (получите у @BotFather)
BOT_TOKEN=1234567890:ABCdefGHIjklMNOpqrsTUVwxyz

# PostgreSQL Database URL
DB_URL=postgresql://giveaway_user:giveaway_password@postgres:5432/giveaway_bot

# Admin User ID (ваш Telegram ID)
ADMIN_USER_ID=123456789

# Окружение
NODE_ENV=production

# Дополнительные настройки
LOG_LEVEL=info
MAX_PARTICIPANTS=1000
```

### 3. Установка правильных прав доступа

```bash
# Устанавливаем права только для владельца
chmod 600 .env
```

---

## 🤖 Создание Telegram бота

### 1. Создание бота через @BotFather

1. Откройте Telegram и найдите @BotFather
2. Отправьте команду `/newbot`
3. Введите имя бота (например: "My Giveaway Bot")
4. Введите username бота (например: "my_giveaway_bot")
5. Скопируйте полученный токен

### 2. Получение вашего User ID

1. Найдите @userinfobot в Telegram
2. Отправьте любое сообщение
3. Скопируйте ваш ID

### 3. Обновление .env файла

```bash
nano .env
```

Замените значения на реальные:
```env
BOT_TOKEN=ваш_реальный_токен_от_BotFather
ADMIN_USER_ID=ваш_реальный_telegram_id
```

---

## 🚀 Запуск проекта

### 1. Сборка и запуск контейнеров

```bash
# Переходим в директорию проекта
cd /opt/giveaway-bot

# Собираем и запускаем все сервисы
docker compose up -d

# Проверяем статус контейнеров
docker compose ps
```

### 2. Проверка логов

```bash
# Логи бота
docker compose logs -f bot

# Логи базы данных
docker compose logs -f postgres

# Все логи
docker compose logs -f
```

### 3. Проверка работы базы данных

```bash
# Подключение к PostgreSQL
docker compose exec postgres psql -U giveaway_user -d giveaway_bot

# Проверка таблиц
\dt

# Выход из PostgreSQL
\q
```

---

## 🔄 Настройка автозапуска

### 1. Создание systemd сервиса

```bash
# Создаем файл сервиса
sudo nano /etc/systemd/system/giveaway-bot.service
```

### 2. Содержимое сервиса

```ini
[Unit]
Description=Giveaway Bot Docker Compose
Requires=docker.service
After=docker.service

[Service]
Type=oneshot
RemainAfterExit=yes
WorkingDirectory=/opt/giveaway-bot
ExecStart=/usr/bin/docker compose up -d
ExecStop=/usr/bin/docker compose down
TimeoutStartSec=0

[Install]
WantedBy=multi-user.target
```

### 3. Активация сервиса

```bash
# Перезагружаем systemd
sudo systemctl daemon-reload

# Включаем автозапуск
sudo systemctl enable giveaway-bot.service

# Запускаем сервис
sudo systemctl start giveaway-bot.service

# Проверяем статус
sudo systemctl status giveaway-bot.service
```

---

## 📊 Настройка мониторинга

### 1. Установка htop для мониторинга

```bash
sudo apt install -y htop
```

### 2. Создание скрипта мониторинга

```bash
# Создаем скрипт
nano /opt/giveaway-bot/monitor.sh
```

### 3. Содержимое скрипта мониторинга

```bash
#!/bin/bash

echo "=== Giveaway Bot Status ==="
echo "Date: $(date)"
echo ""

echo "=== Docker Containers ==="
docker compose ps

echo ""
echo "=== Bot Logs (last 10 lines) ==="
docker compose logs --tail=10 bot

echo ""
echo "=== Database Status ==="
docker compose exec postgres pg_isready -U giveaway_user -d giveaway_bot

echo ""
echo "=== System Resources ==="
echo "CPU Usage:"
top -bn1 | grep "Cpu(s)" | awk '{print $2}' | cut -d'%' -f1

echo "Memory Usage:"
free -h

echo "Disk Usage:"
df -h /
```

### 4. Делаем скрипт исполняемым

```bash
chmod +x /opt/giveaway-bot/monitor.sh
```

### 5. Создание cron задачи для мониторинга

```bash
# Открываем crontab
crontab -e

# Добавляем задачу (проверка каждые 5 минут)
*/5 * * * * /opt/giveaway-bot/monitor.sh >> /opt/giveaway-bot/monitor.log 2>&1
```

---

## 💾 Настройка резервного копирования

### 1. Создание скрипта резервного копирования

```bash
nano /opt/giveaway-bot/backup.sh
```

### 2. Содержимое скрипта резервного копирования

```bash
#!/bin/bash

# Настройки
BACKUP_DIR="/opt/giveaway-bot/backups"
DATE=$(date +%Y%m%d_%H%M%S)
BACKUP_FILE="giveaway_backup_${DATE}.sql"

# Создаем директорию для бэкапов
mkdir -p $BACKUP_DIR

# Создаем резервную копию базы данных
echo "Creating database backup..."
docker compose exec -T postgres pg_dump -U giveaway_user giveaway_bot > $BACKUP_DIR/$BACKUP_FILE

# Сжимаем резервную копию
gzip $BACKUP_DIR/$BACKUP_FILE

# Удаляем старые резервные копии (старше 7 дней)
find $BACKUP_DIR -name "*.sql.gz" -mtime +7 -delete

echo "Backup completed: $BACKUP_DIR/$BACKUP_FILE.gz"
```

### 3. Делаем скрипт исполняемым

```bash
chmod +x /opt/giveaway-bot/backup.sh
```

### 4. Создание cron задачи для резервного копирования

```bash
# Открываем crontab
crontab -e

# Добавляем задачу (резервное копирование каждый день в 2:00)
0 2 * * * /opt/giveaway-bot/backup.sh >> /opt/giveaway-bot/backup.log 2>&1
```

---

## 🔒 Настройка SSL/HTTPS (для pgAdmin)

### 1. Установка Nginx

```bash
sudo apt install -y nginx
```

### 2. Установка Certbot

```bash
sudo apt install -y certbot python3-certbot-nginx
```

### 3. Настройка Nginx для pgAdmin

```bash
# Создаем конфигурацию
sudo nano /etc/nginx/sites-available/giveaway-bot
```

### 4. Содержимое конфигурации Nginx

```nginx
server {
    listen 80;
    server_name your-domain.com;

    location / {
        proxy_pass http://localhost:8080;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

### 5. Активация конфигурации

```bash
# Создаем символическую ссылку
sudo ln -s /etc/nginx/sites-available/giveaway-bot /etc/nginx/sites-enabled/

# Проверяем конфигурацию
sudo nginx -t

# Перезагружаем Nginx
sudo systemctl reload nginx
```

### 6. Получение SSL сертификата

```bash
# Получаем SSL сертификат
sudo certbot --nginx -d your-domain.com

# Проверяем автопродление
sudo certbot renew --dry-run
```

---

## 🛡️ Настройка файрвола

### 1. Установка UFW

```bash
sudo apt install -y ufw
```

### 2. Настройка правил файрвола

```bash
# Разрешаем SSH
sudo ufw allow ssh

# Разрешаем HTTP
sudo ufw allow 80

# Разрешаем HTTPS
sudo ufw allow 443

# Разрешаем доступ к pgAdmin (только для вашего IP)
sudo ufw allow from YOUR_IP_ADDRESS to any port 8080

# Включаем файрвол
sudo ufw enable

# Проверяем статус
sudo ufw status
```

---

## ✅ Проверка работы

### 1. Проверка контейнеров

```bash
# Статус контейнеров
docker compose ps

# Должно показать:
# - giveaway_postgres (running)
# - giveaway_bot (running)
# - giveaway_pgadmin (running)
```

### 2. Проверка логов бота

```bash
# Логи бота
docker compose logs bot

# Должно быть:
# ✅ Подключение к PostgreSQL успешно установлено
# ✅ База данных инициализирована успешно
# ✅ Giveaway Bot успешно запущен!
```

### 3. Проверка базы данных

```bash
# Подключение к БД
docker compose exec postgres psql -U giveaway_user -d giveaway_bot

# Проверка таблиц
\dt

# Должны быть таблицы:
# - giveaways
# - participants
# - winners
```

### 4. Тестирование бота

1. Найдите вашего бота в Telegram
2. Отправьте команду `/start`
3. Бот должен ответить приветствием

### 5. Тестирование админских команд

```bash
# Создание тестового розыгрыша
/new_giveaway "Тестовый приз" 1 "2024-12-31 23:59"

# Проверка статуса
/status

# Завершение розыгрыша
/end_giveaway 1
```

---

## 🔧 Решение проблем

### 1. Бот не отвечает

```bash
# Проверяем логи
docker compose logs bot

# Проверяем токен
cat .env | grep BOT_TOKEN

# Перезапускаем бота
docker compose restart bot
```

### 2. Ошибка подключения к базе данных

```bash
# Проверяем статус PostgreSQL
docker compose ps postgres

# Проверяем логи PostgreSQL
docker compose logs postgres

# Перезапускаем базу данных
docker compose restart postgres
```

### 3. Проблемы с правами доступа

```bash
# Проверяем права на .env файл
ls -la .env

# Устанавливаем правильные права
chmod 600 .env
chown $USER:$USER .env
```

### 4. Проблемы с Docker

```bash
# Проверяем статус Docker
sudo systemctl status docker

# Перезапускаем Docker
sudo systemctl restart docker

# Очищаем неиспользуемые ресурсы
docker system prune -f
```

### 5. Проблемы с автозапуском

```bash
# Проверяем статус сервиса
sudo systemctl status giveaway-bot.service

# Перезапускаем сервис
sudo systemctl restart giveaway-bot.service

# Проверяем логи сервиса
sudo journalctl -u giveaway-bot.service -f
```

---

## 📞 Полезные команды

### Управление контейнерами

```bash
# Запуск всех сервисов
docker compose up -d

# Остановка всех сервисов
docker compose down

# Перезапуск бота
docker compose restart bot

# Обновление образов
docker compose pull
docker compose up -d
```

### Мониторинг

```bash
# Использование ресурсов
docker stats

# Логи в реальном времени
docker compose logs -f

# Статус всех контейнеров
docker compose ps
```

### Резервное копирование

```bash
# Создание резервной копии
./backup.sh

# Восстановление из резервной копии
gunzip -c backup_file.sql.gz | docker compose exec -T postgres psql -U giveaway_user -d giveaway_bot
```

---

## 🎉 Готово!

Ваш Giveaway Bot успешно развернут на Ubuntu сервере!

### 🔗 Доступные сервисы:

- **Telegram Bot**: Найдите бота в Telegram и начните использовать
- **pgAdmin**: https://your-domain.com (если настроен SSL) или http://your-server-ip:8080
- **PostgreSQL**: localhost:5432 (только с сервера)

### 📋 Следующие шаги:

1. Протестируйте все команды бота
2. Настройте мониторинг
3. Настройте резервное копирование
4. Добавьте домен и SSL (опционально)

### 🆘 Поддержка:

Если возникли проблемы:
1. Проверьте логи: `docker compose logs -f`
2. Проверьте статус: `docker compose ps`
3. Проверьте мониторинг: `./monitor.sh`

**Удачного использования! 🎉**

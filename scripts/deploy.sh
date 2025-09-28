#!/bin/bash

# Скрипт автоматического деплоя Giveaway Bot на Ubuntu сервер
# Использование: ./deploy.sh [production|staging]

set -e  # Остановка при ошибке

# Цвета для вывода
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Функция для вывода сообщений
log() {
    echo -e "${GREEN}[$(date +'%Y-%m-%d %H:%M:%S')] $1${NC}"
}

warn() {
    echo -e "${YELLOW}[$(date +'%Y-%m-%d %H:%M:%S')] WARNING: $1${NC}"
}

error() {
    echo -e "${RED}[$(date +'%Y-%m-%d %H:%M:%S')] ERROR: $1${NC}"
    exit 1
}

info() {
    echo -e "${BLUE}[$(date +'%Y-%m-%d %H:%M:%S')] INFO: $1${NC}"
}

# Проверка аргументов
ENVIRONMENT=${1:-production}
PROJECT_DIR="/opt/giveaway-bot"
BACKUP_DIR="/opt/giveaway-bot/backups"

log "🚀 Начинаем деплой Giveaway Bot в окружении: $ENVIRONMENT"

# Проверка прав root
if [[ $EUID -eq 0 ]]; then
   error "Этот скрипт не должен запускаться от root. Используйте обычного пользователя с sudo правами."
fi

# Проверка наличия Docker
if ! command -v docker &> /dev/null; then
    error "Docker не установлен. Установите Docker и попробуйте снова."
fi

# Проверка наличия docker compose
if ! docker compose version &> /dev/null; then
    error "Docker Compose не установлен. Установите Docker Compose и попробуйте снова."
fi

# Создание директории проекта если не существует
if [ ! -d "$PROJECT_DIR" ]; then
    log "📁 Создаем директорию проекта: $PROJECT_DIR"
    sudo mkdir -p "$PROJECT_DIR"
    sudo chown $USER:$USER "$PROJECT_DIR"
fi

# Переход в директорию проекта
cd "$PROJECT_DIR"

# Создание резервной копии перед обновлением
if [ -f "docker-compose.yml" ]; then
    log "💾 Создаем резервную копию базы данных..."
    mkdir -p "$BACKUP_DIR"
    
    # Проверяем, запущены ли контейнеры
    if docker compose ps | grep -q "Up"; then
        BACKUP_FILE="backup_before_deploy_$(date +%Y%m%d_%H%M%S).sql"
        docker compose exec -T postgres pg_dump -U giveaway_user giveaway_bot > "$BACKUP_DIR/$BACKUP_FILE" 2>/dev/null || warn "Не удалось создать резервную копию"
        gzip "$BACKUP_DIR/$BACKUP_FILE" 2>/dev/null || true
        log "✅ Резервная копия создана: $BACKUP_DIR/$BACKUP_FILE.gz"
    fi
fi

# Обновление кода из Git
if [ -d ".git" ]; then
    log "📥 Обновляем код из Git..."
    git fetch origin
    git reset --hard origin/main
    git clean -fd
else
    warn "Git репозиторий не найден. Убедитесь, что проект клонирован из Git."
fi

# Проверка наличия .env файла
if [ ! -f ".env" ]; then
    if [ -f ".env.example" ]; then
        log "📝 Создаем .env файл из примера..."
        cp .env.example .env
        warn "⚠️  Не забудьте отредактировать .env файл с вашими настройками!"
    else
        error ".env файл не найден и .env.example отсутствует!"
    fi
fi

# Проверка обязательных переменных в .env
log "🔍 Проверяем переменные окружения..."
if ! grep -q "BOT_TOKEN=" .env || ! grep -q "ADMIN_USER_ID=" .env; then
    error "В .env файле отсутствуют обязательные переменные BOT_TOKEN или ADMIN_USER_ID"
fi

# Остановка старых контейнеров
if [ -f "docker-compose.yml" ]; then
    log "🛑 Останавливаем старые контейнеры..."
    docker compose down || warn "Не удалось остановить контейнеры"
fi

# Сборка новых образов
log "🔨 Собираем новые Docker образы..."
docker compose build --no-cache

# Запуск контейнеров
log "🚀 Запускаем контейнеры..."
docker compose up -d

# Ожидание готовности базы данных
log "⏳ Ожидаем готовности базы данных..."
for i in {1..30}; do
    if docker compose exec postgres pg_isready -U giveaway_user -d giveaway_bot >/dev/null 2>&1; then
        log "✅ База данных готова!"
        break
    fi
    if [ $i -eq 30 ]; then
        error "База данных не готова после 30 секунд ожидания"
    fi
    sleep 1
done

# Проверка статуса контейнеров
log "📊 Проверяем статус контейнеров..."
docker compose ps

# Проверка логов бота
log "📋 Проверяем логи бота..."
sleep 5  # Даем время боту запуститься

if docker compose logs bot | grep -q "Giveaway Bot успешно запущен"; then
    log "✅ Бот успешно запущен!"
else
    warn "⚠️  Бот может быть не готов. Проверьте логи: docker compose logs bot"
fi

# Проверка подключения к базе данных
log "🔍 Проверяем подключение к базе данных..."
if docker compose exec postgres psql -U giveaway_user -d giveaway_bot -c "SELECT 1;" >/dev/null 2>&1; then
    log "✅ Подключение к базе данных работает!"
else
    error "❌ Не удалось подключиться к базе данных"
fi

# Создание systemd сервиса для автозапуска
log "⚙️  Настраиваем автозапуск..."
sudo tee /etc/systemd/system/giveaway-bot.service > /dev/null <<EOF
[Unit]
Description=Giveaway Bot Docker Compose
Requires=docker.service
After=docker.service

[Service]
Type=oneshot
RemainAfterExit=yes
WorkingDirectory=$PROJECT_DIR
ExecStart=/usr/bin/docker compose up -d
ExecStop=/usr/bin/docker compose down
TimeoutStartSec=0
User=$USER

[Install]
WantedBy=multi-user.target
EOF

# Перезагрузка systemd и включение сервиса
sudo systemctl daemon-reload
sudo systemctl enable giveaway-bot.service

# Создание скрипта мониторинга
log "📊 Создаем скрипт мониторинга..."
cat > monitor.sh <<'EOF'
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
EOF

chmod +x monitor.sh

# Создание скрипта резервного копирования
log "💾 Создаем скрипт резервного копирования..."
cat > backup.sh <<'EOF'
#!/bin/bash

BACKUP_DIR="/opt/giveaway-bot/backups"
DATE=$(date +%Y%m%d_%H%M%S)
BACKUP_FILE="giveaway_backup_${DATE}.sql"

mkdir -p $BACKUP_DIR

echo "Creating database backup..."
docker compose exec -T postgres pg_dump -U giveaway_user giveaway_bot > $BACKUP_DIR/$BACKUP_FILE

gzip $BACKUP_DIR/$BACKUP_FILE

find $BACKUP_DIR -name "*.sql.gz" -mtime +7 -delete

echo "Backup completed: $BACKUP_DIR/$BACKUP_FILE.gz"
EOF

chmod +x backup.sh

# Финальная проверка
log "🔍 Выполняем финальную проверку..."

# Проверяем, что все контейнеры запущены
if ! docker compose ps | grep -q "Up"; then
    error "Не все контейнеры запущены"
fi

# Проверяем логи на ошибки
if docker compose logs bot | grep -i "error\|exception\|failed" | grep -v "Error: no test specified"; then
    warn "⚠️  В логах бота найдены ошибки. Проверьте: docker compose logs bot"
fi

# Вывод итоговой информации
log "🎉 Деплой завершен успешно!"
echo ""
info "📋 Информация о развертывании:"
info "   - Проект: $PROJECT_DIR"
info "   - Окружение: $ENVIRONMENT"
info "   - Автозапуск: включен"
info "   - Резервные копии: $BACKUP_DIR"
echo ""
info "🔧 Полезные команды:"
info "   - Статус: docker compose ps"
info "   - Логи: docker compose logs -f bot"
info "   - Мониторинг: ./monitor.sh"
info "   - Резервная копия: ./backup.sh"
info "   - Перезапуск: docker compose restart"
echo ""
info "🤖 Тестирование бота:"
info "   1. Найдите бота в Telegram"
info "   2. Отправьте /start"
info "   3. Протестируйте команды"
echo ""

# Проверка доступности pgAdmin
if docker compose ps | grep -q "giveaway_pgadmin.*Up"; then
    info "🌐 pgAdmin доступен на: http://$(hostname -I | awk '{print $1}'):8080"
    info "   Email: admin@giveaway.com"
    info "   Password: admin123"
fi

log "✅ Деплой завершен! Бот готов к работе."

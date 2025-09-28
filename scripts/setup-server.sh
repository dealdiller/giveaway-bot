#!/bin/bash

# Скрипт для первоначальной настройки Ubuntu сервера для Giveaway Bot
# Использование: ./setup-server.sh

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

log "🚀 Начинаем настройку Ubuntu сервера для Giveaway Bot"

# Проверка прав root
if [[ $EUID -eq 0 ]]; then
   error "Этот скрипт не должен запускаться от root. Используйте обычного пользователя с sudo правами."
fi

# Проверка Ubuntu
if ! grep -q "Ubuntu" /etc/os-release; then
    warn "Этот скрипт предназначен для Ubuntu. Продолжаем с осторожностью..."
fi

# 1. Обновление системы
log "📦 Обновляем систему..."
sudo apt update
sudo apt upgrade -y

# 2. Установка необходимых пакетов
log "📦 Устанавливаем необходимые пакеты..."
sudo apt install -y \
    curl \
    wget \
    git \
    nano \
    htop \
    unzip \
    software-properties-common \
    apt-transport-https \
    ca-certificates \
    gnupg \
    lsb-release \
    ufw \
    nginx \
    certbot \
    python3-certbot-nginx

# 3. Установка Docker
log "🐳 Устанавливаем Docker..."

# Удаление старых версий
sudo apt remove -y docker docker-engine docker.io containerd runc 2>/dev/null || true

# Добавление официального GPG ключа Docker
curl -fsSL https://download.docker.com/linux/ubuntu/gpg | sudo gpg --dearmor -o /usr/share/keyrings/docker-archive-keyring.gpg

# Добавление репозитория Docker
echo "deb [arch=$(dpkg --print-architecture) signed-by=/usr/share/keyrings/docker-archive-keyring.gpg] https://download.docker.com/linux/ubuntu $(lsb_release -cs) stable" | sudo tee /etc/apt/sources.list.d/docker.list > /dev/null

# Обновление списка пакетов
sudo apt update

# Установка Docker
sudo apt install -y docker-ce docker-ce-cli containerd.io docker-compose-plugin

# Добавление пользователя в группу docker
sudo usermod -aG docker $USER

# Включение автозапуска Docker
sudo systemctl enable docker
sudo systemctl start docker

# Проверка установки Docker
if docker --version >/dev/null 2>&1; then
    log "✅ Docker установлен успешно: $(docker --version)"
else
    error "❌ Ошибка установки Docker"
fi

# 4. Настройка Git
log "📁 Настраиваем Git..."
if ! git config --global user.name >/dev/null 2>&1; then
    read -p "Введите ваше имя для Git: " git_name
    git config --global user.name "$git_name"
fi

if ! git config --global user.email >/dev/null 2>&1; then
    read -p "Введите ваш email для Git: " git_email
    git config --global user.email "$git_email"
fi

# 5. Настройка SSH ключей
log "🔑 Настраиваем SSH ключи..."
if [ ! -f ~/.ssh/id_rsa ]; then
    log "Генерируем SSH ключ..."
    ssh-keygen -t rsa -b 4096 -C "$(git config --global user.email)" -f ~/.ssh/id_rsa -N ""
    log "✅ SSH ключ создан"
    log "📋 Добавьте следующий публичный ключ в GitHub:"
    echo ""
    cat ~/.ssh/id_rsa.pub
    echo ""
    read -p "Нажмите Enter после добавления ключа в GitHub..."
else
    log "✅ SSH ключ уже существует"
fi

# 6. Настройка файрвола
log "🛡️  Настраиваем файрвол..."
sudo ufw --force reset
sudo ufw default deny incoming
sudo ufw default allow outgoing
sudo ufw allow ssh
sudo ufw allow 80
sudo ufw allow 443
sudo ufw --force enable

# 7. Создание директории проекта
log "📁 Создаем директорию проекта..."
sudo mkdir -p /opt/giveaway-bot
sudo chown $USER:$USER /opt/giveaway-bot

# 8. Настройка Nginx
log "🌐 Настраиваем Nginx..."
sudo systemctl enable nginx
sudo systemctl start nginx

# 9. Создание пользователя для деплоя (опционально)
read -p "Создать отдельного пользователя 'deploy' для деплоя? (y/n): " create_deploy_user
if [[ $create_deploy_user =~ ^[Yy]$ ]]; then
    log "👤 Создаем пользователя deploy..."
    sudo adduser --disabled-password --gecos "" deploy
    sudo usermod -aG sudo deploy
    sudo usermod -aG docker deploy
    
    # Копируем SSH ключи
    sudo mkdir -p /home/deploy/.ssh
    sudo cp ~/.ssh/authorized_keys /home/deploy/.ssh/ 2>/dev/null || true
    sudo chown -R deploy:deploy /home/deploy/.ssh
    sudo chmod 700 /home/deploy/.ssh
    sudo chmod 600 /home/deploy/.ssh/authorized_keys 2>/dev/null || true
    
    log "✅ Пользователь deploy создан"
fi

# 10. Настройка мониторинга
log "📊 Настраиваем мониторинг..."

# Создание скрипта мониторинга системы
sudo tee /usr/local/bin/system-monitor.sh > /dev/null <<'EOF'
#!/bin/bash

echo "=== System Status ==="
echo "Date: $(date)"
echo "Uptime: $(uptime)"
echo ""

echo "=== Memory Usage ==="
free -h
echo ""

echo "=== Disk Usage ==="
df -h
echo ""

echo "=== CPU Load ==="
top -bn1 | grep "Cpu(s)"
echo ""

echo "=== Docker Status ==="
if command -v docker >/dev/null 2>&1; then
    docker ps --format "table {{.Names}}\t{{.Status}}\t{{.Ports}}"
else
    echo "Docker не установлен"
fi
echo ""

echo "=== Network Connections ==="
ss -tuln | grep -E ":(80|443|5432|8080)"
EOF

sudo chmod +x /usr/local/bin/system-monitor.sh

# 11. Настройка логирования
log "📝 Настраиваем логирование..."

# Создание директории для логов
sudo mkdir -p /var/log/giveaway-bot
sudo chown $USER:$USER /var/log/giveaway-bot

# 12. Настройка cron для мониторинга
log "⏰ Настраиваем cron задачи..."

# Создание cron задачи для мониторинга
(crontab -l 2>/dev/null; echo "*/5 * * * * /usr/local/bin/system-monitor.sh >> /var/log/giveaway-bot/system-monitor.log 2>&1") | crontab -

# 13. Создание скрипта для быстрого доступа
log "🔧 Создаем скрипты для быстрого доступа..."

# Скрипт для перехода в директорию проекта
cat > ~/goto-giveaway.sh <<'EOF'
#!/bin/bash
cd /opt/giveaway-bot
echo "Перешли в директорию проекта: $(pwd)"
echo "Доступные команды:"
echo "  docker compose ps          - статус контейнеров"
echo "  docker compose logs -f bot - логи бота"
echo "  ./monitor.sh               - мониторинг"
echo "  ./backup.sh                - резервная копия"
EOF

chmod +x ~/goto-giveaway.sh

# 14. Финальная проверка
log "🔍 Выполняем финальную проверку..."

# Проверка Docker
if docker --version >/dev/null 2>&1; then
    log "✅ Docker работает"
else
    error "❌ Docker не работает"
fi

# Проверка Docker Compose
if docker compose version >/dev/null 2>&1; then
    log "✅ Docker Compose работает"
else
    error "❌ Docker Compose не работает"
fi

# Проверка Git
if git --version >/dev/null 2>&1; then
    log "✅ Git настроен"
else
    error "❌ Git не настроен"
fi

# Проверка файрвола
if sudo ufw status | grep -q "Status: active"; then
    log "✅ Файрвол активен"
else
    warn "⚠️  Файрвол не активен"
fi

# 15. Вывод итоговой информации
log "🎉 Настройка сервера завершена!"
echo ""
info "📋 Что было настроено:"
info "   ✅ Система обновлена"
info "   ✅ Docker и Docker Compose установлены"
info "   ✅ Git настроен"
info "   ✅ SSH ключи созданы"
info "   ✅ Файрвол настроен"
info "   ✅ Nginx установлен"
info "   ✅ Мониторинг настроен"
info "   ✅ Логирование настроено"
echo ""
info "🔧 Следующие шаги:"
info "   1. Перезайдите в систему для применения изменений Docker группы"
info "   2. Клонируйте проект: git clone <repository> /opt/giveaway-bot"
info "   3. Запустите деплой: cd /opt/giveaway-bot && ./scripts/deploy.sh"
echo ""
info "📁 Полезные файлы:"
info "   - ~/goto-giveaway.sh - быстрый переход в проект"
info "   - /usr/local/bin/system-monitor.sh - мониторинг системы"
info "   - /var/log/giveaway-bot/ - логи мониторинга"
echo ""
warn "⚠️  Важно:"
warn "   - Перезайдите в систему для применения изменений Docker группы"
warn "   - Добавьте SSH ключ в GitHub если еще не сделали"
warn "   - Настройте домен и SSL для pgAdmin (опционально)"
echo ""

# Проверка необходимости перезагрузки
if groups | grep -q docker; then
    log "✅ Пользователь уже в группе docker"
else
    warn "⚠️  Необходимо перезайти в систему для применения изменений Docker группы"
    warn "   Выполните: newgrp docker"
fi

log "✅ Настройка сервера завершена успешно!"

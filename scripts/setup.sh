#!/bin/bash

# Скрипт для быстрой настройки проекта

echo "🚀 Настройка Giveaway Bot..."

# Проверка наличия Node.js
if ! command -v node &> /dev/null; then
    echo "❌ Node.js не установлен. Установите Node.js 18+ и попробуйте снова."
    exit 1
fi

# Проверка версии Node.js
NODE_VERSION=$(node -v | cut -d'v' -f2 | cut -d'.' -f1)
if [ "$NODE_VERSION" -lt 18 ]; then
    echo "❌ Требуется Node.js версии 18 или выше. Текущая версия: $(node -v)"
    exit 1
fi

echo "✅ Node.js версия: $(node -v)"

# Установка зависимостей
echo "📦 Установка зависимостей..."
npm install

# Создание .env файла если его нет
if [ ! -f .env ]; then
    echo "📝 Создание .env файла..."
    cp .env.example .env
    echo "⚠️  Не забудьте отредактировать .env файл с вашими настройками!"
else
    echo "✅ .env файл уже существует"
fi

# Проверка наличия PostgreSQL
if ! command -v psql &> /dev/null; then
    echo "⚠️  PostgreSQL не установлен. Установите PostgreSQL для локальной разработки."
    echo "   Или используйте Docker: docker-compose up -d postgres"
else
    echo "✅ PostgreSQL найден"
fi

echo ""
echo "🎉 Настройка завершена!"
echo ""
echo "📋 Следующие шаги:"
echo "1. Отредактируйте .env файл с вашими настройками"
echo "2. Настройте базу данных PostgreSQL"
echo "3. Запустите бота: npm start"
echo ""
echo "🐳 Или используйте Docker:"
echo "   docker-compose up -d"

#!/bin/sh
set -e

mkdir -p /app/data

if [ ! -f /app/config/ai.config.json ]; then
  if [ -f /app/config/ai.config.example.json ]; then
    cp /app/config/ai.config.example.json /app/config/ai.config.json
    echo "Создан config/ai.config.json из примера. Укажите OpenAI API key в этом файле."
  fi
fi

exec "$@"

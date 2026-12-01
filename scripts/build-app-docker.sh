#!/bin/bash
# Genera l'APK dins del contenidor Android.
#   DEBUG=1 bash scripts/build-app-docker.sh   -> APK de debug
#   bash scripts/build-app-docker.sh           -> APK de release signada (cal .env)
set -e

COMPOSE="docker compose -f Docker/docker-compose-android.yml"
$COMPOSE up -d --build
$COMPOSE exec -e DEBUG=$DEBUG android bash scripts/build-app.sh

echo "APK a: dist/cordova/android/apk/"

#!/bin/bash
# Reconstrueix l'entorn de desenvolupament des de zero
docker compose -f Docker/docker-compose-dev.yml down -v
docker compose -f Docker/docker-compose-dev.yml build --no-cache
bash scripts/run.sh

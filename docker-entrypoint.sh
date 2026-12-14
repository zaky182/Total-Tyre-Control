#!/bin/sh
set -e

mkdir -p /app/data /app/public/uploads/scrap /app/public/uploads/company

echo "[TTC] Syncing Prisma SQLite database..."
npx prisma db push --skip-generate

if [ "${SEED_ON_BOOT:-true}" = "true" ]; then
  echo "[TTC] Ensuring initial seed data..."
  npx tsx prisma/seed.ts
fi

echo "[TTC] Starting Total Tyre Control server on port ${PORT:-3000}..."
exec node server.js

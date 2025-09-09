#!/bin/sh

echo "🔄 Applying database migrations..."
npx prisma migrate deploy --schema=./prisma/schema.prisma || echo "⚠️ Migration failed or no migrations to apply"

echo "🚀 Starting application..."
npm run dev


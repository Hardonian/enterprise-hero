#!/bin/bash
cd ~/enterprise-hero/backend
source .env 2>/dev/null || true
export PRISMA_CLIENT_ENGINE_TYPE=wasm
export NODE_ENV=production
nohup pnpm exec ts-node --transpile-only src/index.ts > logs/app.log 2>&1 &
echo $! > logs/app.pid
echo "✅ Production server started: PID $(cat logs/app.pid)"
echo "📊 GraphQL: http://localhost:4000/graphql"

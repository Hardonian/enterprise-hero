#!/bin/bash
cd ~/enterprise-hero/backend
source .env 2>/dev/null || true
export PRISMA_CLIENT_ENGINE_TYPE=wasm
nohup pnpm exec ts-node --transpile-only src/index.ts > logs/app.log 2>&1 &
echo $! > logs/app.pid
echo "✅ Backend started (DEV MODE) PID: $(cat logs/app.pid)"
echo "📊 GraphQL: http://localhost:4000/graphql"
echo "🏥 Health: http://localhost:4000/health"
echo "📝 Logs: tail -f logs/app.log"
echo "🛑 Stop: kill \$(cat logs/app.pid)"

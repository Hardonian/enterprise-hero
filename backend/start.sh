#!/bin/bash
cd ~/enterprise-hero/backend
nohup pnpm start > logs/app.log 2>&1 &
echo $! > logs/app.pid
echo "✅ Backend started PID: $(cat logs/app.pid)"
echo "📊 Logs: tail -f ~/enterprise-hero/backend/logs/app.log"
echo "🛑 Stop: kill $(cat logs/app.pid)"

#!/bin/bash
# 启动脚本 — 同时启动服务端 + 前端

set -e

ROOT="$(cd "$(dirname "$0")" && pwd)"

echo "🚀 启动 Texas Hold'em..."

# 启动后端
echo "📡 启动后端 (port 3001)..."
cd "$ROOT/server"
node src/index.js &
SERVER_PID=$!

# 等待后端就绪
sleep 2

# 启动前端
echo "🖥  启动前端 (port 3000)..."
cd "$ROOT/client"
npm run dev &
CLIENT_PID=$!

echo ""
echo "✅ 游戏服务已启动"
echo "   前端: http://localhost:3000"
echo "   后端: http://localhost:3001"
echo ""
echo "按 Ctrl+C 停止所有服务"

trap "kill $SERVER_PID $CLIENT_PID 2>/dev/null" EXIT

wait

#!/usr/bin/env bash
# 一键启动本地服务器（摄像头需要 localhost 安全上下文，不能直接双击 index.html）
cd "$(dirname "$0")" || exit 1
PORT="${1:-8000}"
echo "游戏地址: http://localhost:${PORT}   (按 Ctrl+C 退出)"
( sleep 1; command -v open >/dev/null && open "http://localhost:${PORT}" ) &
exec python3 -m http.server "$PORT" --bind 127.0.0.1

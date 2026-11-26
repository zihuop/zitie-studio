#!/bin/bash
cd "$(dirname "$0")"
echo "启动字帖工坊（本地离线服务）…"
node server.js &
SRV=$!
sleep 1
open "http://127.0.0.1:8642"
wait $SRV

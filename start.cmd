@echo off
chcp 65001 >nul
echo 正在啟動「亂入中」工作人員入口網站（http://localhost:4173）...
echo 關閉此視窗即可停止本機伺服器。
start "" "http://localhost:4173"
python -m http.server 4173

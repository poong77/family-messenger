@echo off
title 가족메신저 - 인터넷 주소 생성
echo 인터넷 주소를 생성 중입니다...
echo 잠시 후 "your url is: https://..." 주소가 표시됩니다.
echo 이 창을 닫지 마세요!
echo.
cd /d "C:\Users\PC\projects\family-messenger\client"
"C:\Program Files\nodejs\node.exe" node_modules\localtunnel\bin\lt.js --port 5173
pause

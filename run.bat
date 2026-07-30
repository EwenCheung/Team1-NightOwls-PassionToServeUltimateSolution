@echo off
REM Launch backend in a new terminal
start "backend" cmd /k ^
    "cd /d %~dp0backend && npm install && npm start"

REM Launch frontend in a new terminal
start "frontend" cmd /k ^
    "cd /d %~dp0frontend && npm install && npm run dev"
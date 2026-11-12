@echo off
chcp 65001 >nul
title Cai Dat Framework & Moi Truong Cho Du An E-Commerce Microservices

echo ===============================================================
echo     DANG KHOI CHAY TRINH CAI DAT MOI TRUONG TU DONG
echo ===============================================================
echo.

powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0cai-dat-moi-truong.ps1"

echo.
echo Nhan phim bat ky de thoat...
pause >nul


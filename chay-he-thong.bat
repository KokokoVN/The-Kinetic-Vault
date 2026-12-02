@echo off
chcp 65001 >nul
setlocal enabledelayedexpansion

echo ========================================================
echo       HE THONG E-COMMERCE MICROSERVICES + NEXT.JS STITCH
echo               Trung Tam Khoi Dong He Thong
echo ========================================================
echo.

:: Kiem tra Java
set "JAVA_CMD=java"
where java >nul 2>&1
if %ERRORLEVEL% neq 0 (
    if exist "C:\Program Files\Eclipse Adoptium\jdk-11.0.32.101-hotspot\bin\java.exe" (
        set "JAVA_CMD=C:\Program Files\Eclipse Adoptium\jdk-11.0.32.101-hotspot\bin\java.exe"
    )
)

:: Kiem tra Node
set "NODE_CMD=node"
where node >nul 2>&1
if %ERRORLEVEL% neq 0 (
    if exist "C:\Program Files\nodejs\node.exe" (
        set "NODE_CMD=C:\Program Files\nodejs\node.exe"
    )
)

echo [1] Chay toan bo he thong chay NGAM (Khuyen dung - Toi uu RAM, cuc ky gon gang)
echo [2] Chay he thong voi cac cua so CMD rieng biet (De xem log tung service)
echo [3] Tat toan bo he thong
echo.
set /p "CHOICE=Nhap lua chon cua ban [1/2/3] (Mac dinh 1): "
if "%CHOICE%"=="" set CHOICE=1

if "%CHOICE%"=="3" (
    call "%~dp0tat-he-thong.bat"
    exit /b
)

if "%CHOICE%"=="1" (
    echo.
    echo Dang khoi dong he thong chay ngam... Vui long doi trong giay lat...
    powershell -ExecutionPolicy Bypass -File "%~dp0start-all-hidden.ps1"
    exit /b
)

:: Neu chon 2: Chay voi cua so CMD rieng biet
echo.
echo ========================================================
echo   Dang khoi dong he thong voi cac cua so hien thi...
echo ========================================================

:: 0. Kiem tra MySQL & Redis
powershell -NoProfile -ExecutionPolicy Bypass -Command "if (-not (Get-NetTCPConnection -LocalPort 3306 -State Listen -ErrorAction SilentlyContinue)) { $dirs = Get-ChildItem 'C:\laragon\bin\mysql' -Directory -ErrorAction SilentlyContinue | Sort-Object Name -Descending; if ($dirs) { Start-Process (Join-Path $dirs[0].FullName 'bin\mysqld.exe') -ArgumentList ('--defaults-file=' + (Join-Path $dirs[0].FullName 'my.ini')) -WindowStyle Hidden } }"
powershell -NoProfile -ExecutionPolicy Bypass -Command "if (-not (Get-NetTCPConnection -LocalPort 6379 -State Listen -ErrorAction SilentlyContinue)) { $dirs = Get-ChildItem 'C:\laragon\bin\redis' -Directory -ErrorAction SilentlyContinue | Sort-Object Name -Descending; if ($dirs) { Start-Process (Join-Path $dirs[0].FullName 'redis-server.exe') -ArgumentList (Join-Path $dirs[0].FullName 'redis.windows.conf') -WindowStyle Hidden } }"

echo 1. Dang khoi dong Eureka Server (Port 8761)...
start "Eureka" cmd /k "title Eureka && "%JAVA_CMD%" -XX:TieredStopAtLevel=1 -Xms32m -Xmx200m -jar eureka-server\target\eureka-server-0.0.1-SNAPSHOT.jar"
echo Dang cho Eureka san sang (10 giay)...
ping 127.0.0.1 -n 11 >nul 2>&1

echo 2. Dang khoi dong cac Microservices cot loi...
start "Product Catalog Service" cmd /k "title Product Catalog Service && "%JAVA_CMD%" -XX:TieredStopAtLevel=1 -Xms32m -Xmx220m -jar product-catalog-service\target\product-catalog-service-0.0.1-SNAPSHOT.jar"
start "User Service" cmd /k "title User Service && "%JAVA_CMD%" -XX:TieredStopAtLevel=1 -Xms32m -Xmx220m -jar user-service\target\user-service-0.0.1-SNAPSHOT.jar"
start "Cart Service" cmd /k "title Cart Service && "%JAVA_CMD%" -XX:TieredStopAtLevel=1 -Xms32m -Xmx220m -jar cart-service\target\cart-service-0.0.1-SNAPSHOT.jar"
start "Inventory Service" cmd /k "title Inventory Service && "%JAVA_CMD%" -XX:TieredStopAtLevel=1 -Xms32m -Xmx220m -jar inventory-service\target\inventory-service-0.0.1-SNAPSHOT.jar"
start "Order Service" cmd /k "title Order Service && "%JAVA_CMD%" -XX:TieredStopAtLevel=1 -Xms32m -Xmx220m -jar order-service\target\order-service-0.0.1-SNAPSHOT.jar"
start "Payment Service" cmd /k "title Payment Service && "%JAVA_CMD%" -XX:TieredStopAtLevel=1 -Xms32m -Xmx220m -jar payment-service\target\payment-service-0.0.1-SNAPSHOT.jar"
start "Sale Service" cmd /k "title Sale Service && "%JAVA_CMD%" -XX:TieredStopAtLevel=1 -Xms32m -Xmx220m -jar sale-service\target\sale-service-0.0.1-SNAPSHOT.jar"
start "Review Service" cmd /k "title Review Service && "%JAVA_CMD%" -XX:TieredStopAtLevel=1 -Xms32m -Xmx220m -jar review-service\target\review-service-0.0.1-SNAPSHOT.jar"
start "Notification Service" cmd /k "title Notification Service && "%JAVA_CMD%" -XX:TieredStopAtLevel=1 -Xms32m -Xmx220m -jar notification-service\target\notification-service-0.0.1-SNAPSHOT.jar"
start "Activity Log Service" cmd /k "title Activity Log Service && "%JAVA_CMD%" -XX:TieredStopAtLevel=1 -Xms32m -Xmx220m -jar activity-log-service\target\activity-log-service-0.0.1-SNAPSHOT.jar"
start "Product Recommendation Service" cmd /k "title Product Recommendation Service && "%JAVA_CMD%" -XX:TieredStopAtLevel=1 -Xms32m -Xmx220m -jar product-recommendation-service\target\product-recommendation-service-0.0.1-SNAPSHOT.jar"
start "AI Chatbot Service" cmd /k "title AI Chatbot Service && "%JAVA_CMD%" -XX:TieredStopAtLevel=1 -Xms32m -Xmx220m -jar ai-chatbot-service\target\ai-chatbot-service-0.0.1-SNAPSHOT.jar"
start "Telegram Service" cmd /k "title Telegram Service && "%JAVA_CMD%" -XX:TieredStopAtLevel=1 -Xms32m -Xmx220m -jar telegram-service\target\telegram-service-0.0.1-SNAPSHOT.jar"

echo Dang cho cac Microservices dang ky vao Eureka (12 giay)...
ping 127.0.0.1 -n 13 >nul 2>&1

echo 3. Dang khoi dong API Gateway (Port 8900)...
start "API Gateway" cmd /k "title API Gateway && "%JAVA_CMD%" -XX:TieredStopAtLevel=1 -Xms32m -Xmx220m -jar api-gateway\target\api-gateway-0.0.1-SNAPSHOT.jar"

echo 4. Dang khoi dong Frontend Next.js Stitch (Port 3000)...
start "Frontend Stitch" cmd /k "title Frontend Stitch && cd stitch && "%NODE_CMD%" node_modules\next\dist\bin\next dev --webpack -p 3000"

echo 5. Dang bat Port 80 Redirector (Chuyen tiep tu dong localhost -> localhost:3000)...
start "Port 80 Redirector" /B "%NODE_CMD%" scripts\port80-redirector.js

echo.
echo ========================================================
echo   HE THONG DA KHOI DONG TOAN BO THANH CONG!
echo   - Frontend:    http://localhost:3000 (hoac http://localhost)
echo   - Admin:       http://localhost:3000/admin (hoac http://localhost/admin)
echo   - API Gateway: http://localhost:8900
echo   - Eureka:      http://localhost:8761
echo   - RabbitMQ UI: http://localhost:15672 (guest/guest)
echo ========================================================
echo.
echo Dang tu dong mo trinh duyet...
start http://localhost:3000
echo [Luu y] Khi muon tat toan bo he thong, vui long chay file:
echo         tat-he-thong.bat
echo ========================================================
pause

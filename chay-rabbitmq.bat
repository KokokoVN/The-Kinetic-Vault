@echo off
chcp 65001 >nul
echo ========================================================
echo       KHOI DONG RABBITMQ SERVICE BANG DOCKER
echo ========================================================
echo.

where docker >nul 2>&1
if %ERRORLEVEL% neq 0 (
    echo [LOI] Khong tim thay Docker tren may! Vui long cai dat Docker Desktop.
    pause
    exit /b 1
)

echo Dang kiem tra container RabbitMQ...
docker ps -a --filter "name=ecommerce-rabbitmq" --format "{{.Names}}" | findstr "ecommerce-rabbitmq" >nul 2>&1
if %ERRORLEVEL% equ 0 (
    echo Container ecommerce-rabbitmq da ton tai. Dang bat lai...
    docker start ecommerce-rabbitmq
) else (
    echo Dang tao moi va khoi chay ecommerce-rabbitmq...
    docker run -d --name ecommerce-rabbitmq -p 5672:5672 -p 15672:15672 -e RABBITMQ_DEFAULT_USER=guest -e RABBITMQ_DEFAULT_PASS=guest rabbitmq:3-management-alpine
)

echo.
echo ========================================================
echo   RABBITMQ DA KHOI CHAY THANH CONG!
echo   - AMQP Port:          5672
echo   - Management Web UI:  http://localhost:15672
echo   - Tai khoan mac dinh: guest / guest
echo ========================================================
echo.
pause


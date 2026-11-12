@echo off
chcp 65001 >nul
echo Dang tao loi tat (Shortcut) ra man hinh Desktop...

set "DESKTOP_DIR=%USERPROFILE%\Desktop"
set "CURR_DIR=%~dp0"

:: 1. Web links
(
echo [InternetShortcut]
echo URL=http://localhost:3000
echo IconIndex=0
) > "%DESKTOP_DIR%\E-Commerce Store.url"

(
echo [InternetShortcut]
echo URL=http://localhost:3000/admin
echo IconIndex=0
) > "%DESKTOP_DIR%\E-Commerce Admin Portal.url"

:: 2. File bat shortcuts tren Desktop
powershell -Command "$ws = New-Object -ComObject WScript.Shell; $s = $ws.CreateShortcut('%DESKTOP_DIR%\Bat He Thong E-Commerce.lnk'); $s.TargetPath = '%CURR_DIR%chay-he-thong.bat'; $s.WorkingDirectory = '%CURR_DIR%'; $s.Save()"
powershell -Command "$ws = New-Object -ComObject WScript.Shell; $s = $ws.CreateShortcut('%DESKTOP_DIR%\Tat He Thong E-Commerce.lnk'); $s.TargetPath = '%CURR_DIR%tat-he-thong.bat'; $s.WorkingDirectory = '%CURR_DIR%'; $s.Save()"
powershell -Command "$ws = New-Object -ComObject WScript.Shell; $s = $ws.CreateShortcut('%DESKTOP_DIR%\Kiem Tra He Thong.lnk'); $s.TargetPath = '%CURR_DIR%Kiem-Tra-He-Thong.bat'; $s.WorkingDirectory = '%CURR_DIR%'; $s.Save()"

echo   --^> Da tao day du Shortcut ra man hinh Desktop:
echo      1. E-Commerce Store (http://localhost:3000)
echo      2. E-Commerce Admin Portal (http://localhost:3000/admin)
echo      3. Bat He Thong E-Commerce (1 click bat toan bo)
echo      4. Tat He Thong E-Commerce (1 click tat sach)
echo      5. Kiem Tra He Thong (Xem port nao dang bat)
echo.
pause

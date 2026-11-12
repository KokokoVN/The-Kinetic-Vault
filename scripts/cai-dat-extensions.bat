@echo off
setlocal enabledelayedexpansion
chcp 65001 >nul
echo ===============================================================
echo     Dang tien hanh cai dat cac Extension can thiet cho du an
echo ===============================================================

set "VSCODE_CLI="

if exist "%LOCALAPPDATA%\Programs\Microsoft VS Code\bin\code.cmd" (
    set "VSCODE_CLI=%LOCALAPPDATA%\Programs\Microsoft VS Code\bin\code.cmd"
) else if exist "%ProgramFiles%\Microsoft VS Code\bin\code.cmd" (
    set "VSCODE_CLI=%ProgramFiles%\Microsoft VS Code\bin\code.cmd"
) else if exist "%ProgramFiles(x86)%\Microsoft VS Code\bin\code.cmd" (
    set "VSCODE_CLI=%ProgramFiles(x86)%\Microsoft VS Code\bin\code.cmd"
) else if exist "%LOCALAPPDATA%\Programs\Antigravity IDE\bin\antigravity-ide.cmd" (
    set "VSCODE_CLI=%LOCALAPPDATA%\Programs\Antigravity IDE\bin\antigravity-ide.cmd"
) else (
    for /f "delims=" %%i in ('where code.cmd 2^>nul') do (
        if not defined VSCODE_CLI set "VSCODE_CLI=%%~fi"
    )
)

if not defined VSCODE_CLI (
    echo [LOI] Khong tim thay VS Code hoac Antigravity IDE tren he thong.
    echo Vui long kiem tra lai duong dan cai dat VS Code.
    pause
    exit /b 1
)

echo Tim thay IDE CLI tai:
echo "!VSCODE_CLI!"
echo.

set EXTENSIONS=^
 vscjava.vscode-java-pack^
 vmware.vscode-spring-boot^
 vscjava.vscode-spring-initializr^
 vscjava.vscode-spring-boot-dashboard^
 vscjava.vscode-lombok^
 bradlc.vscode-tailwindcss^
 dbaeumer.vscode-eslint^
 esbenp.prettier-vscode^
 dsznajder.es7-react-js-snippets^
 christian-kohler.path-intellisense^
 formulahendry.auto-rename-tag^
 formulahendry.auto-close-tag^
 ms-azuretools.vscode-docker^
 cweijan.vscode-database-client2^
 humao.rest-client^
 redhat.vscode-yaml^
 usernamehw.error-lens^
 eamodio.gitlens^
 pkief.material-icon-theme

for %%e in (%EXTENSIONS%) do (
    echo [Dang cai] %%e ...
    cmd.exe /c ""!VSCODE_CLI!" --install-extension %%e --force"
)

echo.
echo ===============================================================
echo     DA HOAN TAT CAI DAT TOAN BO EXTENSIONS!
echo ===============================================================
pause

# scripts/cai-dat-extensions.ps1
$OutputEncoding = [System.Text.Encoding]::UTF8
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8

Write-Host "===============================================================" -ForegroundColor Cyan
Write-Host "    Đang tiến hành cài đặt các Extension cần thiết cho dự án   " -ForegroundColor Cyan
Write-Host "===============================================================" -ForegroundColor Cyan

$cliPath = ""
if (Test-Path "$env:LOCALAPPDATA\Programs\Microsoft VS Code\bin\code.cmd") {
    $cliPath = "$env:LOCALAPPDATA\Programs\Microsoft VS Code\bin\code.cmd"
} elseif (Test-Path "$env:ProgramFiles\Microsoft VS Code\bin\code.cmd") {
    $cliPath = "$env:ProgramFiles\Microsoft VS Code\bin\code.cmd"
} elseif (Test-Path "$env:LOCALAPPDATA\Programs\Antigravity IDE\bin\antigravity-ide.cmd") {
    $cliPath = "$env:LOCALAPPDATA\Programs\Antigravity IDE\bin\antigravity-ide.cmd"
} else {
    $cmd = Get-Command code -ErrorAction SilentlyContinue
    if ($cmd) { $cliPath = $cmd.Source }
}

if (-not $cliPath) {
    Write-Host "[LỖI] Không tìm thấy VS Code hoặc Antigravity IDE trên máy." -ForegroundColor Red
    pause
    exit 1
}

Write-Host "Sử dụng CLI: $cliPath`n" -ForegroundColor Green

$extensions = @(
    "vscjava.vscode-java-pack",
    "vmware.vscode-spring-boot",
    "vscjava.vscode-spring-initializr",
    "vscjava.vscode-spring-boot-dashboard",
    "vscjava.vscode-lombok",
    "bradlc.vscode-tailwindcss",
    "dbaeumer.vscode-eslint",
    "esbenp.prettier-vscode",
    "dsznajder.es7-react-js-snippets",
    "christian-kohler.path-intellisense",
    "formulahendry.auto-rename-tag",
    "formulahendry.auto-close-tag",
    "ms-azuretools.vscode-docker",
    "cweijan.vscode-database-client2",
    "humao.rest-client",
    "redhat.vscode-yaml",
    "usernamehw.error-lens",
    "eamodio.gitlens",
    "pkief.material-icon-theme"
)

foreach ($ext in $extensions) {
    Write-Host "[Đang cài đặt] $ext ..." -ForegroundColor Yellow
    & $cliPath --install-extension $ext --force
}

Write-Host "`n===============================================================" -ForegroundColor Green
Write-Host "    ĐÃ HOÀN TẤT CÀI ĐẶT TOÀN BỘ EXTENSIONS!" -ForegroundColor Green
Write-Host "===============================================================" -ForegroundColor Green


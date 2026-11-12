# scripts/import-seed-data.ps1
$mysql = "C:\laragon\bin\mysql\mysql-8.4.3-winx64\bin\mysql.exe"
$root = (Get-Item $PSScriptRoot).Parent.FullName
$sqlFile = Join-Path $root "database\localhost.sql"
if (-not (Test-Path $sqlFile)) {
    $sqlFile = Join-Path $root "localhost.sql"
}

if (-not (Test-Path $sqlFile)) {
    Write-Host "Khong tim thay file localhost.sql!" -ForegroundColor Red
    exit 1
}

Write-Host "Dang chuan bi phuc hoi co so du lieu tu localhost.sql..." -ForegroundColor Cyan

$dbs = @("activity_log", "inventory", "notifications", "orders", "payments", "product_catalog", "product_recommendations", "rainbowforest_telegram", "review_db", "sale", "users")
foreach ($db in $dbs) {
    Write-Host "  -> Xoa database cu: $db..." -ForegroundColor Gray
    & $mysql -u root -e "DROP DATABASE IF EXISTS $db;"
}

Write-Host "Dang nap toan bo du lieu tu localhost.sql vao MySQL..." -ForegroundColor Yellow
$proc = Start-Process -FilePath "cmd.exe" -ArgumentList "/c `"`"$mysql`" -u root --force --default-character-set=utf8mb4 < `"$sqlFile`"`"" -Wait -PassThru -NoNewWindow

if ($proc.ExitCode -eq 0) {
    Write-Host "  -> Nap du lieu thanh cong!" -ForegroundColor Green
} else {
    Write-Host "  -> Qua trinh nap ket thuc voi ma: $($proc.ExitCode)" -ForegroundColor Yellow
}

Write-Host ""
Write-Host "Kiem tra so luong ban ghi sau khi nap:" -ForegroundColor Cyan
foreach ($db in $dbs) {
    $tables = & $mysql -u root -s -N -e "USE $db; SHOW TABLES;"
    $count = 0
    if ($tables) {
        foreach ($t in $tables) {
            $c = & $mysql -u root -s -N -e "USE $db; SELECT COUNT(*) FROM $t;"
            if ($c) { $count += [int]$c }
        }
    }
    Write-Host "  - $db : $count ban ghi" -ForegroundColor Green
}

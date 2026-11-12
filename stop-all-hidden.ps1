# stop-all-hidden.ps1
# Tat toan bo he thong Microservices va Frontend an toan

Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host "  DANG TAT TOAN BO HE THONG MICROSERVICES VA FRONTEND... " -ForegroundColor Cyan
Write-Host "==========================================================" -ForegroundColor Cyan

# 1. Tat theo port thuc te cua he thong
# Port 80 (Redirector), Eureka: 8761, Gateway: 8900, Frontend: 3000
# Services: 8810-8818, 8820, 8821, 8826, 8092
$targetPorts = @(80, 8761, 8900, 3000, 8810, 8811, 8812, 8813, 8814, 8815, 8816, 8817, 8818, 8820, 8821, 8826, 8092)

foreach ($port in $targetPorts) {
    $conns = Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue
    if ($conns) {
        $pids = $conns | Select-Object -ExpandProperty OwningProcess -Unique
        foreach ($pidToKill in $pids) {
            if ($pidToKill -and $pidToKill -gt 4) {
                Write-Host "  -> Dang giai phong port $port (PID $pidToKill)..." -ForegroundColor Gray
                Stop-Process -Id $pidToKill -Force -ErrorAction SilentlyContinue
            }
        }
    }
}

# 2. Tat process Java cua project (khong dong den IDE Java Language Server)
try {
    Get-Process java -ErrorAction SilentlyContinue | Where-Object {
        $_.Path -like "*jdk*" -or $_.CommandLine -like "*eureka*" -or $_.CommandLine -like "*service*"
    } | Stop-Process -Force -ErrorAction SilentlyContinue
} catch {}

# 3. Dong cac cua so cmd/powershell co tieu de cua project neu co
Get-Process cmd, powershell -ErrorAction SilentlyContinue | Where-Object {
    $_.MainWindowTitle -like "*Eureka*" -or
    $_.MainWindowTitle -like "*Service*" -or
    $_.MainWindowTitle -like "*Gateway*" -or
    $_.MainWindowTitle -like "*Stitch*" -or
    $_.MainWindowTitle -like "*Redirector*"
} | ForEach-Object {
    Stop-Process -Id $_.Id -Force -ErrorAction SilentlyContinue
}

# 4. Dong port80-redirector process neu con chay
try {
    Get-Process node -ErrorAction SilentlyContinue | Stop-Process -Force -ErrorAction SilentlyContinue
} catch {}

Write-Host "==========================================================" -ForegroundColor Green
Write-Host "  DA TAT TOAN BO HE THONG THANH CONG!                    " -ForegroundColor Green
Write-Host "==========================================================" -ForegroundColor Green

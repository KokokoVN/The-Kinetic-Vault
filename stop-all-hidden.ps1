# stop-all-hidden.ps1
# Tat toan bo he thong Microservices va Frontend an toan (khong anh huong IDE / tien trinh khac)

$root = $PSScriptRoot
if (-not $root) { $root = (Get-Location).Path }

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

# 2. Tat process Java thuoc thu muc project (dang boot dở chua kip bind port, khong dong den IDE)
try {
    Get-CimInstance Win32_Process -Filter "Name = 'java.exe'" -ErrorAction SilentlyContinue | Where-Object {
        $_.CommandLine -and (
            $_.CommandLine -like "*$root*" -or
            $_.CommandLine -like "*0.0.1-SNAPSHOT.jar*"
        )
    } | ForEach-Object {
        Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue
    }
} catch {}

# 3. Tat process Node.js thuoc project (stitch Next.js hoac port80-redirector.js, khong tat Node cua IDE/he thong)
try {
    Get-CimInstance Win32_Process -Filter "Name = 'node.exe'" -ErrorAction SilentlyContinue | Where-Object {
        $_.CommandLine -and (
            $_.CommandLine -like "*$root*" -or
            $_.CommandLine -like "*port80-redirector.js*" -or
            $_.CommandLine -like "*next\dist\bin\next*"
        )
    } | ForEach-Object {
        Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue
    }
} catch {}

# 4. Dong cac cua so cmd/powershell co tieu de cua project neu co
Get-Process cmd, powershell -ErrorAction SilentlyContinue | Where-Object {
    $_.MainWindowTitle -like "*Eureka*" -or
    $_.MainWindowTitle -like "*Service*" -or
    $_.MainWindowTitle -like "*Gateway*" -or
    $_.MainWindowTitle -like "*Stitch*" -or
    $_.MainWindowTitle -like "*Redirector*"
} | ForEach-Object {
    Stop-Process -Id $_.Id -Force -ErrorAction SilentlyContinue
}

Write-Host "==========================================================" -ForegroundColor Green
Write-Host "  DA TAT TOAN BO HE THONG THANH CONG!                    " -ForegroundColor Green
Write-Host "==========================================================" -ForegroundColor Green

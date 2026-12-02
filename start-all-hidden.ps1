# start-all-hidden.ps1
# Khoi dong toan bo he thong Microservices va Frontend Next.js Stitch chay ngam hoan toan
# Khong mo bat ky cua so CMD nao tren man hinh
param(
    [switch]$KeepAlive
)

$root = $PSScriptRoot
if (-not $root) { $root = (Get-Location).Path }
$logsDir = Join-Path $root "logs"
if (-not (Test-Path $logsDir)) { New-Item -ItemType Directory -Path $logsDir -Force | Out-Null }

# -------------------------------------------------------------
# Tim kiem tu dong duong dan Java va Node.js
# -------------------------------------------------------------
$javaBin = "java"
try {
    $foundJava = (Get-Command "java" -ErrorAction SilentlyContinue).Source
    if ($foundJava) { $javaBin = $foundJava }
} catch {}
if ($javaBin -eq "java") {
    $adoptium = Get-ChildItem "C:\Program Files\Eclipse Adoptium" -Filter "java.exe" -Recurse -ErrorAction SilentlyContinue | Select-Object -First 1
    if ($adoptium) { $javaBin = $adoptium.FullName }
}

$nodeBin = "node"
try {
    $foundNode = (Get-Command "node" -ErrorAction SilentlyContinue).Source
    if ($foundNode) { $nodeBin = $foundNode }
} catch {}
if ($nodeBin -eq "node" -and (Test-Path "C:\Program Files\nodejs\node.exe")) {
    $nodeBin = "C:\Program Files\nodejs\node.exe"
}

function Start-HiddenApp {
    param (
        [string]$FilePath,
        [string]$ArgumentList,
        [string]$CurrentDirectory = $root,
        [string]$LogFile = $null,
        [string]$ErrFile = $null
    )
    $params = @{
        FilePath = $FilePath
        WorkingDirectory = $CurrentDirectory
        WindowStyle = "Hidden"
        PassThru = $true
    }
    if ($ArgumentList) { $params.ArgumentList = $ArgumentList }
    if ($LogFile) { $params.RedirectStandardOutput = $LogFile }
    if ($ErrFile) { $params.RedirectStandardError = $ErrFile }

    try {
        $proc = Start-Process @params
        return $proc.Id
    } catch {
        Write-Host "  ! Loi khi khoi chay $FilePath : $_" -ForegroundColor Red
        return $null
    }
}

Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host "  KHOI DONG TOAN BO MICROSERVICES VA FRONTEND CHAY NGAM   " -ForegroundColor Cyan
Write-Host "  (Hoan toan khong hien bat ky cua so CMD nao)            " -ForegroundColor Cyan
Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host "  Java: $javaBin" -ForegroundColor Gray
Write-Host "  Node: $nodeBin" -ForegroundColor Gray

# Giai phong cac cong ung dung cu (neu dang chay) de dam bao nap ban build moi nhat
$appPortsToRefresh = @(80, 8761, 8900, 3000, 8810, 8811, 8812, 8813, 8814, 8815, 8816, 8817, 8818, 8820, 8821, 8826, 8092)
$existingConns = Get-NetTCPConnection -LocalPort $appPortsToRefresh -State Listen -ErrorAction SilentlyContinue
if ($existingConns) {
    Write-Host "[Pre-check] Dang lam moi cac tien trinh ung dung cu..." -ForegroundColor Yellow
    $pidsToStop = $existingConns | Select-Object -ExpandProperty OwningProcess -Unique
    foreach ($oldPid in $pidsToStop) {
        if ($oldPid -and $oldPid -gt 4) {
            Stop-Process -Id $oldPid -Force -ErrorAction SilentlyContinue
        }
    }
    Start-Sleep -Seconds 2
}

# 0. Kiem tra va khoi dong MySQL
$mysqlConn = Get-NetTCPConnection -LocalPort 3306 -State Listen -ErrorAction SilentlyContinue
if (-not $mysqlConn) {
    Write-Host "[0/5] Dang bat MySQL server chay ngam..." -ForegroundColor Yellow
    $mysqlDirs = Get-ChildItem "C:\laragon\bin\mysql" -Directory -ErrorAction SilentlyContinue | Sort-Object Name -Descending
    if ($mysqlDirs) {
        $mysqlDir = $mysqlDirs[0].FullName
        $mysqlExe = Join-Path $mysqlDir "bin\mysqld.exe"
        $mysqlIni = Join-Path $mysqlDir "my.ini"
        if (Test-Path $mysqlExe) {
            $mPid = Start-HiddenApp -FilePath $mysqlExe -ArgumentList "--defaults-file=`"$mysqlIni`"" -CurrentDirectory $mysqlDir
            Write-Host "  -> Da bat MySQL server (PID $mPid)" -ForegroundColor Gray
            Start-Sleep -Seconds 3
        }
    }
} else {
    Write-Host "[0/5] MySQL server da chay tren port 3306." -ForegroundColor Green
}

# 1. Kiem tra va khoi dong Redis
$redisConn = Get-NetTCPConnection -LocalPort 6379 -State Listen -ErrorAction SilentlyContinue
if (-not $redisConn) {
    Write-Host "[1/5] Dang bat Redis server chay ngam..." -ForegroundColor Yellow
    $redisDirs = Get-ChildItem "C:\laragon\bin\redis" -Directory -ErrorAction SilentlyContinue | Sort-Object Name -Descending
    if ($redisDirs) {
        $redisDir = $redisDirs[0].FullName
        $redisExe = Join-Path $redisDir "redis-server.exe"
        $redisConf = Join-Path $redisDir "redis.windows.conf"
        if (Test-Path $redisExe) {
            $rPid = Start-HiddenApp -FilePath $redisExe -ArgumentList "`"$redisConf`"" -CurrentDirectory $redisDir -LogFile (Join-Path $logsDir "redis.log")
            Write-Host "  -> Da bat Redis server (PID $rPid)" -ForegroundColor Gray
            Start-Sleep -Seconds 2
        }
    }
} else {
    Write-Host "[1/5] Redis server da chay tren port 6379." -ForegroundColor Green
}

# 1.5. Kiem tra va khoi dong RabbitMQ Server (Port 5672 / 15672)
$rabbitConn = Get-NetTCPConnection -LocalPort 5672 -State Listen -ErrorAction SilentlyContinue
if (-not $rabbitConn) {
    Write-Host "[1.5/5] Dang kiem tra RabbitMQ (Port 5672)..." -ForegroundColor Yellow
    $hasDocker = Get-Command "docker" -ErrorAction SilentlyContinue
    if ($hasDocker) {
        try {
            $c = docker ps -a --filter "name=ecommerce-rabbitmq" --format "{{.Names}}" 2>$null
            if ($c -match "ecommerce-rabbitmq") {
                docker start ecommerce-rabbitmq 2>$null | Out-Null
                Write-Host "  -> Da khoi dong container ecommerce-rabbitmq." -ForegroundColor Gray
            } else {
                docker run -d --name ecommerce-rabbitmq -p 5672:5672 -p 15672:15672 -e RABBITMQ_DEFAULT_USER=guest -e RABBITMQ_DEFAULT_PASS=guest rabbitmq:3-management-alpine 2>$null | Out-Null
                Write-Host "  -> Da tao va khoi chay container ecommerce-rabbitmq." -ForegroundColor Gray
            }
        } catch {}
    } else {
        Write-Host "  -> Docker chua khoi dong (Order Service se tu dong chay qua Fallback Feign Client an toan)." -ForegroundColor Gray
    }
} else {
    Write-Host "[1.5/5] RabbitMQ server da chay tren port 5672 (UI: http://localhost:15672)." -ForegroundColor Green
}

# 2. Khoi dong Eureka Server
Write-Host "[2/5] Dang khoi dong Eureka Server (Port 8761)..." -ForegroundColor Yellow
$eurekaLog = Join-Path $logsDir "eureka-server.log"
$eurekaErr = Join-Path $logsDir "eureka-server.err.log"
$eurekaPid = Start-HiddenApp -FilePath $javaBin -ArgumentList "-XX:TieredStopAtLevel=1 -Xms32m -Xmx200m -jar eureka-server\target\eureka-server-0.0.1-SNAPSHOT.jar" -CurrentDirectory $root -LogFile $eurekaLog -ErrFile $eurekaErr
Write-Host "  -> Eureka Server dang khoi dong (PID $eurekaPid)..." -ForegroundColor Gray

# Doi Eureka san sang qua HTTP check
Write-Host "Dang cho Eureka Server khoi dong san sang..." -ForegroundColor Gray
$eurekaReady = $false
for ($i = 0; $i -lt 30; $i++) {
    Start-Sleep -Seconds 1
    try {
        $resp = Invoke-WebRequest -Uri "http://localhost:8761/" -TimeoutSec 1 -UseBasicParsing -ErrorAction SilentlyContinue
        if ($resp -and $resp.StatusCode -eq 200) {
            $eurekaReady = $true
            break
        }
    } catch {}
}
if ($eurekaReady) {
    Write-Host "  -> Eureka Server da san sang tren port 8761!" -ForegroundColor Green
} else {
    Write-Host "  -> Cho Eureka them 5 giay de on dinh..." -ForegroundColor Gray
    Start-Sleep -Seconds 5
}

# 3. Khoi dong 13 Backend Microservices day du (Port 8810 - 8826, 8092)
Write-Host "[3/5] Dang khoi dong 13 Backend Microservices day du..." -ForegroundColor Yellow
$services = @(
    @{ Name = "product-catalog-service"; Jar = "product-catalog-service\target\product-catalog-service-0.0.1-SNAPSHOT.jar"; Port = 8810 },
    @{ Name = "user-service"; Jar = "user-service\target\user-service-0.0.1-SNAPSHOT.jar"; Port = 8811 },
    @{ Name = "cart-service"; Jar = "cart-service\target\cart-service-0.0.1-SNAPSHOT.jar"; Port = 8821 },
    @{ Name = "inventory-service"; Jar = "inventory-service\target\inventory-service-0.0.1-SNAPSHOT.jar"; Port = 8820 },
    @{ Name = "order-service"; Jar = "order-service\target\order-service-0.0.1-SNAPSHOT.jar"; Port = 8813 },
    @{ Name = "payment-service"; Jar = "payment-service\target\payment-service-0.0.1-SNAPSHOT.jar"; Port = 8814 },
    @{ Name = "sale-service"; Jar = "sale-service\target\sale-service-0.0.1-SNAPSHOT.jar"; Port = 8816 },
    @{ Name = "review-service"; Jar = "review-service\target\review-service-0.0.1-SNAPSHOT.jar"; Port = 8818 },
    @{ Name = "notification-service"; Jar = "notification-service\target\notification-service-0.0.1-SNAPSHOT.jar"; Port = 8815 },
    @{ Name = "activity-log-service"; Jar = "activity-log-service\target\activity-log-service-0.0.1-SNAPSHOT.jar"; Port = 8817 },
    @{ Name = "product-recommendation-service"; Jar = "product-recommendation-service\target\product-recommendation-service-0.0.1-SNAPSHOT.jar"; Port = 8812 },
    @{ Name = "ai-chatbot-service"; Jar = "ai-chatbot-service\target\ai-chatbot-service-0.0.1-SNAPSHOT.jar"; Port = 8826 },
    @{ Name = "telegram-service"; Jar = "telegram-service\target\telegram-service-0.0.1-SNAPSHOT.jar"; Port = 8092 }
)

$rabbitRunning = [bool](Get-NetTCPConnection -LocalPort 5672 -State Listen -ErrorAction SilentlyContinue)
foreach ($s in $services) {
    $logPath = Join-Path $logsDir "$($s.Name).log"
    $errPath = Join-Path $logsDir "$($s.Name).err.log"
    $extraArgs = ""
    if (-not $rabbitRunning) {
        if ($s.Name -eq "notification-service") {
            $extraArgs = " --spring.rabbitmq.listener.simple.auto-startup=false"
        } elseif ($s.Name -eq "order-service") {
            $extraArgs = " --app.rabbitmq.enabled=false"
        }
    }
    $pidNum = Start-HiddenApp -FilePath $javaBin -ArgumentList "-XX:TieredStopAtLevel=1 -Xms32m -Xmx220m -jar $($s.Jar)$extraArgs" -CurrentDirectory $root -LogFile $logPath -ErrFile $errPath
    Write-Host "  -> Da bat $($s.Name) (Port $($s.Port), PID $pidNum)" -ForegroundColor Gray
    Start-Sleep -Seconds 2
}

Write-Host "Dang cho cac Microservices dang ky vao Eureka (10 giay)..." -ForegroundColor Gray
Start-Sleep -Seconds 10

# 4. Khoi dong API Gateway
Write-Host "[4/5] Dang khoi dong API Gateway (Port 8900)..." -ForegroundColor Yellow
$gatewayLog = Join-Path $logsDir "api-gateway.log"
$gatewayErr = Join-Path $logsDir "api-gateway.err.log"
$gwPid = Start-HiddenApp -FilePath $javaBin -ArgumentList "-XX:TieredStopAtLevel=1 -Xms32m -Xmx220m -jar api-gateway\target\api-gateway-0.0.1-SNAPSHOT.jar" -CurrentDirectory $root -LogFile $gatewayLog -ErrFile $gatewayErr
Write-Host "  -> Da bat API Gateway tren port 8900 (PID $gwPid)" -ForegroundColor Gray

# 5. Khoi dong Frontend Stitch
Write-Host "[5/6] Dang khoi dong Frontend Next.js Stitch (Port 3000)..." -ForegroundColor Yellow
$frontendLog = Join-Path $logsDir "frontend-stitch.log"
$frontendErr = Join-Path $logsDir "frontend-stitch.err.log"
$stitchDir = Join-Path $root "stitch"
$frontPid = Start-HiddenApp -FilePath $nodeBin -ArgumentList "node_modules\next\dist\bin\next dev --webpack -p 3000" -CurrentDirectory $stitchDir -LogFile $frontendLog -ErrFile $frontendErr
Write-Host "  -> Da bat Frontend Stitch tren port 3000 (PID $frontPid)" -ForegroundColor Gray

# 6. Khoi dong Port 80 Redirector (Tu dong chuyen huong localhost -> localhost:3000)
Write-Host "[6/6] Dang bat Port 80 Redirector (giup go 'localhost' vao thang web)..." -ForegroundColor Yellow
$redirLog = Join-Path $logsDir "port80-redirector.log"
$redirPid = Start-HiddenApp -FilePath $nodeBin -ArgumentList "scripts\port80-redirector.js" -CurrentDirectory $root -LogFile $redirLog
Write-Host "  -> Da bat Port 80 Redirector (PID $redirPid)" -ForegroundColor Gray

Write-Host ""
Write-Host "==========================================================" -ForegroundColor Green
Write-Host "  TOAN BO HE THONG DA DUOC KHOI DONG CHAY NGAM THANH CONG!" -ForegroundColor Green
Write-Host "  - Frontend Web:  http://localhost:3000 (hoac http://localhost)" -ForegroundColor Green
Write-Host "  - Admin Portal:  http://localhost:3000/admin (hoac http://localhost/admin)" -ForegroundColor Green
Write-Host "  - API Gateway:   http://localhost:8900                  " -ForegroundColor Green
Write-Host "  - Eureka Server: http://localhost:8761                  " -ForegroundColor Green
Write-Host "  - RabbitMQ UI:   http://localhost:15672 (guest/guest)   " -ForegroundColor Green
Write-Host "  - Thu muc Logs:  $logsDir                               " -ForegroundColor Green
Write-Host "==========================================================" -ForegroundColor Green
Write-Host "Dang kiem tra tinh trang cac cong..." -ForegroundColor Cyan

$checkPorts = @(80, 3306, 6379, 5672, 8761, 8900, 3000, 8810, 8811, 8812, 8813, 8814, 8815, 8816, 8817, 8818, 8820, 8821, 8826, 8092)
$requiredPorts = @(80, 3306, 6379, 8761, 8900, 3000, 8810, 8811, 8812, 8813, 8814, 8815, 8816, 8817, 8818, 8820, 8821, 8826, 8092)
$statusFile = Join-Path $logsDir "system-status.txt"

Write-Host "Dang cho tat ca cac dich vu khoi tao cong hoan tat..." -ForegroundColor Cyan
$activePorts = @()
for ($attempt = 1; $attempt -le 20; $attempt++) {
    Start-Sleep -Seconds 5
    $activePorts = @()
    foreach ($p in $checkPorts) {
        try {
            $conn = Get-NetTCPConnection -LocalPort $p -State Listen -ErrorAction SilentlyContinue
            if ($conn) {
                $activePorts += $p
            }
        } catch {}
    }
    $statusText = "[$(Get-Date -Format 'yyyy-MM-dd HH:mm:ss')] Active Ports ($($activePorts.Count)/$($checkPorts.Count)): $($activePorts -join ', ')"
    Set-Content -Path $statusFile -Value $statusText -Encoding UTF8

    $missingRequired = $requiredPorts | Where-Object { $activePorts -notcontains $_ }
    if (-not $missingRequired) {
        break
    }
}

if ($activePorts.Count -gt 0) {
    Write-Host "  -> Cac cong da san sang ($($activePorts.Count)/$($checkPorts.Count)): $($activePorts -join ', ')" -ForegroundColor Green
} else {
    Write-Host "  -> Cac tien trinh dang tiep tuc boot ngam (chi tiet xem tai thu muc logs/)." -ForegroundColor Gray
}

Write-Host "==========================================================" -ForegroundColor Green
Write-Host "  HE THONG DA DUOC KHOI DONG THANH CONG!                  " -ForegroundColor Green
Write-Host "==========================================================" -ForegroundColor Green

# Tu dong mo trinh duyet vao trang web
try {
    Start-Process "http://localhost:3000"
} catch {}

Write-Host "He thong da hoan tat khoi dong chay ngam." -ForegroundColor Green
Write-Host "Ban co the kiem tra he thong bat ky luc nao bang file 'Kiem-Tra-He-Thong.bat'." -ForegroundColor Gray

if ($KeepAlive) {
    Write-Host "[KeepAlive] Duy tri phien chay ngam cho toan bo dich vu..." -ForegroundColor Cyan
    while ($true) {
        Start-Sleep -Seconds 30
        $livePorts = @()
        foreach ($p in $checkPorts) {
            try {
                if (Get-NetTCPConnection -LocalPort $p -State Listen -ErrorAction SilentlyContinue) {
                    $livePorts += $p
                }
            } catch {}
        }
        Set-Content -Path $statusFile -Value "[$(Get-Date -Format 'yyyy-MM-dd HH:mm:ss')] Active Ports ($($livePorts.Count)/$($checkPorts.Count)): $($livePorts -join ', ')" -Encoding UTF8
    }
}

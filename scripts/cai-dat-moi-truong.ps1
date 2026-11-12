# scripts/cai-dat-moi-truong.ps1
$OutputEncoding = [System.Text.Encoding]::UTF8
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8

Write-Host "===============================================================" -ForegroundColor Cyan
Write-Host "    KIEM TRA & CAI DAT CAC FRAMEWORK / RUNTIME CHO DU AN      " -ForegroundColor Cyan
Write-Host "    (Node.js LTS, Java 11 JDK Temurin, Maven, Docker, Git)    " -ForegroundColor Cyan
Write-Host "===============================================================" -ForegroundColor Cyan
Write-Host ""

# 1. Kiem tra Git
$gitCmd = Get-Command git -ErrorAction SilentlyContinue
if ($gitCmd) {
    Write-Host "[OK] Git da co san tai: $($gitCmd.Source)" -ForegroundColor Green
} else {
    Write-Host "[CAN CAI] Dang cai dat Git qua winget..." -ForegroundColor Yellow
    winget install Git.Git -e --accept-package-agreements --accept-source-agreements
}

# 2. Kiem tra Docker
$dockerCmd = Get-Command docker -ErrorAction SilentlyContinue
if ($dockerCmd) {
    Write-Host "[OK] Docker da co san tai: $($dockerCmd.Source)" -ForegroundColor Green
} else {
    Write-Host "[CHU Y] Docker chua duoc them vao PATH hoac chua cai dat Docker Desktop." -ForegroundColor Yellow
}

# 3. Kiem tra Node.js
$nodeCmd = Get-Command node -ErrorAction SilentlyContinue
if ($nodeCmd) {
    Write-Host "[OK] Node.js da co san: $(node -v) tai $($nodeCmd.Source)" -ForegroundColor Green
} else {
    Write-Host "[CAN CAI] Dang cai dat Node.js (LTS) qua winget..." -ForegroundColor Yellow
    winget install OpenJS.NodeJS.LTS -e --accept-package-agreements --accept-source-agreements
}

# 4. Kiem tra Java JDK
$javaCmd = Get-Command java -ErrorAction SilentlyContinue
if ($javaCmd) {
    Write-Host "[OK] Java da co san: $(java -version 2>&1 | Select-Object -First 1)" -ForegroundColor Green
} else {
    Write-Host "[CAN CAI] Dang cai dat Java 11 JDK (Eclipse Temurin) qua winget..." -ForegroundColor Yellow
    winget install EclipseAdoptium.Temurin.11.JDK -e --accept-package-agreements --accept-source-agreements
}

# 5. Kiem tra & Cai dat Apache Maven
$mvnCmd = Get-Command mvn -ErrorAction SilentlyContinue
if ($mvnCmd) {
    Write-Host "[OK] Apache Maven da co san tai: $($mvnCmd.Source)" -ForegroundColor Green
} else {
    Write-Host "[CAN CAI] Dang tu dong tai va cau hinh Apache Maven 3.9.9..." -ForegroundColor Yellow
    $mavenTargetDir = "$env:LOCALAPPDATA\Programs\apache-maven"
    $mavenZipPath = "$env:TEMP\apache-maven-3.9.9-bin.zip"
    $mavenUrl = "https://archive.apache.org/dist/maven/maven-3/3.9.9/binaries/apache-maven-3.9.9-bin.zip"
    
    try {
        if (-not (Test-Path $mavenTargetDir)) {
            New-Item -ItemType Directory -Path $mavenTargetDir -Force | Out-Null
        }
        Write-Host "   -> Dang tai Maven tu CDN Apache..." -ForegroundColor Gray
        [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
        Invoke-WebRequest -Uri $mavenUrl -OutFile $mavenZipPath -UseBasicParsing
        
        Write-Host "   -> Dang giai nen Maven..." -ForegroundColor Gray
        Expand-Archive -Path $mavenZipPath -DestinationPath $mavenTargetDir -Force
        Remove-Item -Path $mavenZipPath -Force -ErrorAction SilentlyContinue
        
        $mvnBinDir = "$mavenTargetDir\apache-maven-3.9.9\bin"
        if (Test-Path $mvnBinDir) {
            # Them vao User PATH
            $userPath = [Environment]::GetEnvironmentVariable("Path", "User")
            if ($userPath -notlike "*$mvnBinDir*") {
                [Environment]::SetEnvironmentVariable("Path", "$userPath;$mvnBinDir", "User")
                [Environment]::SetEnvironmentVariable("M2_HOME", "$mavenTargetDir\apache-maven-3.9.9", "User")
                [Environment]::SetEnvironmentVariable("MAVEN_HOME", "$mavenTargetDir\apache-maven-3.9.9", "User")
                $env:Path = "$env:Path;$mvnBinDir"
                $env:M2_HOME = "$mavenTargetDir\apache-maven-3.9.9"
                $env:MAVEN_HOME = "$mavenTargetDir\apache-maven-3.9.9"
            }
            Write-Host "[THANH CONG] Da cai dat va cau hinh Maven vao PATH: $mvnBinDir" -ForegroundColor Green
        }
    } catch {
        Write-Host "[LOI] Khong the tu dong tai Maven: $($_.Exception.Message)" -ForegroundColor Red
        Write-Host "   Ban co the tai thu cong Maven tai: https://maven.apache.org/download.cgi" -ForegroundColor Gray
    }
}

Write-Host ""
Write-Host "===============================================================" -ForegroundColor Green
Write-Host "    DA HOAN TAT QUA TRINH CAI DAT & THIET LAP MOI TRUONG!     " -ForegroundColor Green
Write-Host "    Luu y: Vui long KHOI DONG LAI terminal / VS Code de       " -ForegroundColor Green
Write-Host "    cac bien moi truong PATH moi co hieu luc day du nhat.      " -ForegroundColor Green
Write-Host "===============================================================" -ForegroundColor Green
Write-Host ""


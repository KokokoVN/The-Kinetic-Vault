# scripts/check-system.ps1
Write-Host "========================================================" -ForegroundColor Cyan
Write-Host "       KIEM TRA TINH TRANG HE THONG E-COMMERCE          " -ForegroundColor Cyan
Write-Host "========================================================" -ForegroundColor Cyan
Write-Host ""

$ports = @(
    @{ Port = 80; Name = "Port 80 Redirector (Go 'localhost' tu dong vao web)" },
    @{ Port = 3000; Name = "Frontend Next.js Stitch (Trang mua ban & Admin)" },
    @{ Port = 8900; Name = "API Gateway (Dieu huong Backend)" },
    @{ Port = 8761; Name = "Eureka Server Registry (Quan ly Microservices)" },
    @{ Port = 3306; Name = "MySQL Database (Co so du lieu)" },
    @{ Port = 6379; Name = "Redis Cache (Bo nho dem)" },
    @{ Port = 5672; Name = "RabbitMQ Broker (Hang doi xu ly)" },
    @{ Port = 15672; Name = "RabbitMQ Web Dashboard (Giao dien quan tri queue)" },
    @{ Port = 8810; Name = "Product Catalog Service (SanPham & DanhMuc)" },
    @{ Port = 8811; Name = "User Service (NguoiDung & XacThuc)" },
    @{ Port = 8812; Name = "Product Recommendation Service (GoiY SanPham)" },
    @{ Port = 8813; Name = "Order Service (DonHang & XuLy)" },
    @{ Port = 8814; Name = "Payment Service (ThanhToan VNPay/PayOS/SePay)" },
    @{ Port = 8815; Name = "Notification Service (Gui Email & ThongBao)" },
    @{ Port = 8816; Name = "Sale Service (KhuyenMai & Voucher)" },
    @{ Port = 8817; Name = "Activity Log Service (NhatKy HoatDong)" },
    @{ Port = 8818; Name = "Review Service (DanhGia & BinhLuan)" },
    @{ Port = 8820; Name = "Inventory Service (KhoHang & TonKho)" },
    @{ Port = 8821; Name = "Cart Service (GioHang)" },
    @{ Port = 8826; Name = "AI Chatbot Service (TuVan AI)" },
    @{ Port = 8092; Name = "Telegram Service (CanhBao Bot Telegram)" }
)

foreach ($p in $ports) {
    try {
        $c = Get-NetTCPConnection -LocalPort $p.Port -State Listen -ErrorAction SilentlyContinue
        if ($c) {
            Write-Host "  [OK]       Port $($p.Port.ToString().PadRight(6)): $($p.Name)" -ForegroundColor Green
        } else {
            Write-Host "  [CHUA BAT] Port $($p.Port.ToString().PadRight(6)): $($p.Name)" -ForegroundColor Yellow
        }
    } catch {
        Write-Host "  [?]        Port $($p.Port.ToString().PadRight(6)): $($p.Name)" -ForegroundColor Gray
    }
}

Write-Host ""
Write-Host "========================================================" -ForegroundColor Cyan
Write-Host "Cac duong dan truy cap truc tiep:" -ForegroundColor Green
Write-Host "  - Trang Mua Hang: http://localhost:3000 (hoac go http://localhost)" -ForegroundColor Green
Write-Host "  - Trang Quan Tri: http://localhost:3000/admin (hoac http://localhost/admin)" -ForegroundColor Green
Write-Host "  - Eureka Server:  http://localhost:8761" -ForegroundColor Green
Write-Host "  - RabbitMQ UI:    http://localhost:15672 (user: guest / pass: guest)" -ForegroundColor Green
Write-Host "========================================================" -ForegroundColor Cyan

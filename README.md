# 🛒 E-Commerce Microservices System (The Kinetic Vault)

> Hệ thống Thương mại điện tử kiến trúc Microservices phân tán, xây dựng trên nền tảng Spring Boot, Spring Cloud, RabbitMQ, Redis, MySQL và Next.js 16 BFF Web App.

---

## 🏗️ Kiến trúc Tổng thể Hệ thống

Hệ thống bao gồm **13 Microservices Backend**, **1 API Gateway**, **1 Netflix Eureka Server** và **1 Frontend Web Client (Next.js 16)**:

```
[ Next.js 16 BFF Client (Port 3000) ]
                 │
                 ▼ (REST API)
[ API Gateway (Port 8900) ] ◄───► [ Netflix Eureka Discovery (Port 8761) ]
                 │
  ┌──────────────┼───────────────────────────┬──────────────────────┐
  ▼              ▼                           ▼                      ▼
[product-catalog] [user-service]       [recommendation]      [order-service]
 (Port 8810)       (Port 8811)          (Port 8812)           (Port 8813)
  │              │                           │                      │
  ▼              ▼                           ▼                      ▼
[payment-service] [notification]       [sale-service]        [activity-log]
 (Port 8814)       (Port 8815)          (Port 8816)           (Port 8817)
  │              │                           │                      │
  ▼              ▼                           ▼                      ▼
[review-service] [inventory]           [cart-service]        [ai-chatbot]
 (Port 8818)       (Port 8820)          (Port 8821)           (Port 8826)
                                             │
                                             ▼
                                     [telegram-service]
                                        (Port 8092)
```

---

## 🛠️ Công nghệ Sử dụng

### 1. Frontend & BFF Layer (`stitch/`)
- **Framework**: Next.js 16 (App Router) + React 19 + TypeScript.
- **Styling & UI**: Tailwind CSS, `lucide-react`, `sonner` (Toast), `next-themes` (Dark/Light Mode).
- **Tiện ích**: `xlsx` (Import/Export Excel), `jspdf` (Hóa đơn PDF), `qrcode.react`.

### 2. Backend Microservices
- **Core Framework**: Java 11 + Spring Boot 2.1.5.RELEASE & Spring Cloud Greenwich.SR1 (Eureka, OpenFeign, Zuul API Gateway).
- **Messaging & Cache**: RabbitMQ (`5672` / Management UI `15672`), Redis (`6379`) + Redisson.
- **Bảo mật & Phân quyền**: JWT (`jjwt`), 2FA TOTP (`dev.samstevens.totp`), BCrypt, Rate Limiting & Internal Service Auth.
- **Cơ sở dữ liệu**: MySQL 8.0+ (Database-per-Service), Spring Data JPA + Hibernate.
- **Tích hợp Thanh toán**: VNPay Sandbox, PayOS, SePay Webhook (VietQR).
- **Tích hợp Bot & AI**: Telegram Bot API cảnh báo tồn kho/đơn hàng (`telegram-service`), AI Chatbot (`ai-chatbot-service`).

### 3. Vận hành & Automation Scripts
- **Docker Compose**: `docker-compose.yml` (MySQL, Redis, RabbitMQ), `docker-compose.full.yml`.
- **Scripts Windows**: `build-all.bat`, `chay-he-thong.bat`, `tat-he-thong.bat`, `Kiem-Tra-He-Thong.bat`, `tools\chay-toi-thieu.bat`, `share-backend.bat`.

---

## 🚀 Hướng dẫn Khởi chạy Nhanh

### Bước 1: Build toàn bộ Backend & Frontend (lần đầu hoặc sau khi sửa code)
```cmd
build-all.bat
```

### Bước 2: Khởi chạy Hệ thống
- **Chạy đầy đủ (Khuyến nghị):**
  ```cmd
  chay-he-thong.bat
  ```
- **Chạy chế độ tối thiểu tiết kiệm RAM:**
  ```cmd
  tools\chay-toi-thieu.bat
  ```
- **Kiểm tra trạng thái các cổng dịch vụ / Tắt toàn bộ hệ thống:**
  ```cmd
  Kiem-Tra-He-Thong.bat
  tat-he-thong.bat
  ```

### Địa chỉ truy cập mặc định
- **Frontend Web:** `http://localhost:3000`
- **Admin Portal:** `http://localhost:3000/admin`
- **API Gateway:** `http://localhost:8900`
- **Eureka Dashboard:** `http://localhost:8761`
- **RabbitMQ Management:** `http://localhost:15672` (`guest` / `guest`)

---

## 📑 Tài liệu Chi tiết API
Xem chi tiết danh sách API endpoints và cấu trúc tại:
👉 [DANH_SACH_CHI_TIET_API.md](./docs/DANH_SACH_CHI_TIET_API.md)

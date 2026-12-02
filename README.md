<div align="center">

# ⚡ The Kinetic Vault — E-Commerce Microservices Platform

**Hệ thống Thương mại Điện tử kiến trúc Microservices phân tán, tích hợp Next.js 16 BFF, Spring Cloud, RabbitMQ, Redis, MySQL 8 và AI/Telegram Ops.**

[![Java](https://img.shields.io/badge/Java-11-ED8B00?style=flat-square&logo=openjdk&logoColor=white)](https://adoptium.net/)
[![Spring Boot](https://img.shields.io/badge/Spring%20Boot-2.1.5-6DB33F?style=flat-square&logo=springboot&logoColor=white)](https://spring.io/projects/spring-boot)
[![Spring Cloud](https://img.shields.io/badge/Spring%20Cloud-Greenwich.SR1-6DB33F?style=flat-square&logo=spring&logoColor=white)](https://spring.io/projects/spring-cloud)
[![Next.js](https://img.shields.io/badge/Next.js-16-000000?style=flat-square&logo=nextdotjs&logoColor=white)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=black)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![MySQL](https://img.shields.io/badge/MySQL-8.0-4479A1?style=flat-square&logo=mysql&logoColor=white)](https://www.mysql.com/)
[![Redis](https://img.shields.io/badge/Redis-7-DC382D?style=flat-square&logo=redis&logoColor=white)](https://redis.io/)
[![RabbitMQ](https://img.shields.io/badge/RabbitMQ-3-FF6600?style=flat-square&logo=rabbitmq&logoColor=white)](https://www.rabbitmq.com/)
[![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?style=flat-square&logo=docker&logoColor=white)](https://www.docker.com/)

</div>

---

## ✨ Điểm nổi bật của hệ thống

- **Kiến trúc Microservices chuẩn Database-per-Service:** Tách biệt hoàn toàn nghiệp vụ Danh mục, Người dùng, Giỏ hàng, Tồn kho, Đơn hàng, Khuyến mãi, Thanh toán, Đánh giá, Gợi ý sản phẩm, Thông báo, Nhật ký hoạt động, AI Chatbot và Telegram Bot.
- **Bảo mật nhiều lớp & Zero-Trust BFF:**
  - Xác thực **JWT (HS512)** Access/Refresh Token, **2FA TOTP** (`dev.samstevens.totp`), phê duyệt đăng nhập thiết bị mới (**Device Approval**) và OTP email.
  - **API Gateway (Zuul)** tích hợp kiểm tra JWT, làm sạch header chống giả mạo (`X-User-*`), **Rate Limiting** đa tầng bằng Bucket4j, **Bot Protection** và cơ chế **Idempotency-Key** chống gửi trùng đơn/thanh toán (hỗ trợ cả response nén GZIP).
  - Giao tiếp nội bộ giữa các microservice và Next.js BFF được xác thực qua `X-Internal-Secret` (so sánh constant-time) và đối chiếu giá trị đơn hàng phía server (`order-service`) khi khởi tạo thanh toán.
- **Thanh toán đa kênh:** Hỗ trợ **COD**, **VNPay**, **PayOS** và **SePay VietQR** (tự động đối soát & webhook).
- **Vận hành thông minh & Tương tác:**
  - **AI Consultant Chatbot** (`ai-chatbot-service`) hỗ trợ tư vấn sản phẩm theo ngữ cảnh.
  - **Telegram Admin Bot** (`telegram-service`) hỗ trợ quản trị/cảnh báo nhanh qua Telegram.
  - **Storefront & Admin Portal (`stitch/`)**: Giao diện Next.js 16 App Router + Tailwind CSS hỗ trợ Dark/Light mode, xuất/nhập Excel (`xlsx`), xuất hóa đơn PDF (`jspdf`), mã QR (`qrcode.react`) và tra cứu vận đơn.

---

## 🏗️ Kiến trúc Tổng thể

```mermaid
flowchart TD
    Client["Browser / Client"] --> BFF["Next.js 16 BFF & Storefront<br/>stitch (Port 3000)"]
    BFF -->|"REST + JWT / Internal Secret"| GW["API Gateway - Netflix Zuul<br/>(Port 8900)"]
    GW <--> Eureka["Netflix Eureka Discovery<br/>(Port 8761)"]

    GW --> Catalog["product-catalog-service (:8810)"]
    GW --> User["user-service (:8811)"]
    GW --> Reco["product-recommendation-service (:8812)"]
    GW --> Order["order-service (:8813)"]
    GW --> Payment["payment-service (:8814)"]
    GW --> Notify["notification-service (:8815)"]
    GW --> Sale["sale-service (:8816)"]
    GW --> Activity["activity-log-service (:8817)"]
    GW --> Review["review-service (:8818)"]
    GW --> Inventory["inventory-service (:8820)"]
    GW --> Cart["cart-service (:8821)"]
    GW --> Chatbot["ai-chatbot-service (:8826)"]
    GW --> Telegram["telegram-service (:8092)"]

    Order -->|"Async Events"| MQ[("RabbitMQ (:5672)")]
    MQ --> Notify
    Cart --> Redis[("Redis (:6379)")]
    Inventory --> Redis
    Order --> MySQL[("MySQL 8.0 (:3306)")]
    Catalog --> MySQL
    User --> MySQL
    Payment --> MySQL
```

---

## 🧩 Danh sách Microservices & Cổng mặc định

| Thành phần | Thư mục / Module | Port | Route qua Gateway (`/api`) | Vai trò chính |
| :--- | :--- | :---: | :--- | :--- |
| **Frontend & BFF** | `stitch/` | `3000` | — | Storefront khách hàng, Admin Portal, API proxy & webhook |
| **Service Discovery** | `eureka-server/` | `8761` | — | Đăng ký & khám phá các microservice |
| **API Gateway** | `api-gateway/` | `8900` | `/api/**` | Định tuyến Zuul, JWT auth, Rate Limit, Idempotency, Security Headers |
| **Product Catalog** | `product-catalog-service/` | `8810` | `/api/catalog/**` | Sản phẩm, biến thể (variants), danh mục, thương hiệu, thông số, import/export |
| **User Service** | `user-service/` | `8811` | `/api/accounts/**`, `/api/registration/**` | Đăng ký, đăng nhập, JWT, 2FA, duyệt thiết bị, địa chỉ, thông tin cửa hàng |
| **Recommendation** | `product-recommendation-service/` | `8812` | `/api/review/**` | Gợi ý sản phẩm tương tự & gợi ý thủ công cho admin |
| **Order Service** | `order-service/` | `8813` | `/api/shop/**` | Tạo đơn COD/Online, vòng đời đơn hàng, tra cứu vận đơn MVD |
| **Payment Service** | `payment-service/` | `8814` | `/api/payments/**` | Quản lý giao dịch VNPay, PayOS, SePay & đối soát trạng thái thanh toán |
| **Notification** | `notification-service/` | `8815` | `/api/notifications/**` | Gửi email SMTP & thông báo web nội bộ (RabbitMQ consumer + REST) |
| **Sale & Voucher** | `sale-service/` | `8816` | `/api/sales/**` | Chương trình giảm giá, flash sale, mã giảm giá (voucher), banner |
| **Activity Log** | `activity-log-service/` | `8817` | `/api/activity/**` | Ghi nhận nhật ký thao tác hệ thống (kèm thư viện dùng chung `activity-log-spring-client`) |
| **Review Service** | `review-service/` | `8818` | `/api/reviews/**` | Đánh giá sản phẩm, upload ảnh/video review |
| **Inventory Service** | `inventory-service/` | `8820` | `/api/inventory/**` | Quản lý tồn kho, giữ hàng/hoàn kho, đồng bộ kho theo đơn |
| **Cart Service** | `cart-service/` | `8821` | `/api/shop/cart/**` | Giỏ hàng người dùng & guest (`cartId` cookie + Redis) |
| **AI Chatbot** | `ai-chatbot-service/` | `8826` | `/api/chatbot/**` | Trợ lý AI tư vấn mua hàng tích hợp dữ liệu catalog |
| **Telegram Bot** | `telegram-service/` | `8092` | `/api/telegram/**` | Liên kết tài khoản admin/staff & bot cảnh báo/tra cứu qua Telegram |

---

## 🛠️ Ngăn xếp Công nghệ

- **Frontend / BFF (`stitch/`):** Next.js 16 (App Router), React 19, TypeScript 5.8, Tailwind CSS, `lucide-react`, `sonner`, `next-themes`, `xlsx`, `jspdf`, `qrcode.react`.
- **Backend Services:** Java 11, Spring Boot `2.1.5.RELEASE`, Spring Cloud `Greenwich.SR1` (Netflix Eureka, Zuul, OpenFeign), Spring Data JPA / Hibernate, OpenAPI/Springdoc.
- **Dữ liệu & Hạ tầng:** MySQL 8.0+, Redis 7 (Redisson), RabbitMQ 3, Docker & Docker Compose.
- **Bảo mật:** JWT HS512 (`jjwt`), BCrypt, 2FA TOTP, Bucket4j Rate Limiting, Constant-time `X-Internal-Secret`.

---

## 🚀 Hướng dẫn Cài đặt & Khởi chạy

### 1. Yêu cầu môi trường
- **JDK 11** & **Apache Maven 3.8+**
- **Node.js 20+** & **npm**
- **MySQL 8.0+**, **Redis 7** (tùy chọn **RabbitMQ 3** nếu chạy luồng sự kiện async), hoặc **Docker Desktop**

### 2. Cấu hình biến môi trường (quan trọng)
Sao chép các file mẫu `*.example` thành file local trước khi chạy (các file local đã được `.gitignore` chặn để tránh lộ secret):

```powershell
# 1. File env gốc & frontend
Copy-Item .env.example .env
Copy-Item stitch\.env.local.example stitch\.env.local

# 2. Cấu hình local cho các service tích hợp (SMTP, AI API Key, Telegram Bot Token)
Copy-Item notification-service\src\main\resources\application-local.properties.example notification-service\src\main\resources\application-local.properties
Copy-Item ai-chatbot-service\src\main\resources\application-local.properties.example ai-chatbot-service\src\main\resources\application-local.properties
Copy-Item telegram-service\src\main\resources\application-local.yml.example telegram-service\src\main\resources\application-local.yml
```

> **Lưu ý:** Đảm bảo giá trị `JWT_SECRET` và `INTERNAL_SERVICE_SECRET` thống nhất giữa `api-gateway`, các backend microservices và `stitch/.env.local`.

### 3. Khởi động hạ tầng (MySQL, Redis, RabbitMQ)
```powershell
docker compose up -d
```
*(Hoặc sử dụng MySQL / Laragon cài sẵn trên máy tại port `3306` cùng các script SQL trong thư mục [`database/`](./database/).)*

### 4. Build & Chạy hệ thống

#### Cách A: Dùng script tự động trên Windows (Khuyên dùng)
```cmd
:: 1. Build toàn bộ 16 module Maven & cài đặt dependencies
build-all.bat

:: 2. Khởi chạy đầy đủ Eureka, API Gateway, 13 microservices & Frontend Next.js
chay-he-thong.bat
```
- Chạy chế độ nhẹ tiết kiệm RAM: `tools\chay-toi-thieu.bat`
- Kiểm tra trạng thái các port: `Kiem-Tra-He-Thong.bat`
- Tắt toàn bộ tiến trình nền: `tat-he-thong.bat`

#### Cách B: Chạy toàn bộ bằng Docker Compose
```powershell
docker compose -f docker-compose.full.yml up -d --build
```

#### Cách C: Build thủ công từng phần
```powershell
# Build Backend Maven
mvn package -DskipTests

# Chạy Frontend Next.js
cd stitch
npm install
npm run dev
```

---

## 🌐 Địa chỉ Truy cập Mặc định

| Dịch vụ | URL |
| :--- | :--- |
| **Storefront (Khách hàng)** | `http://localhost:3000` |
| **Admin Portal** | `http://localhost:3000/admin` |
| **API Gateway** | `http://localhost:8900` |
| **Eureka Dashboard** | `http://localhost:8761` |
| **RabbitMQ Management** | `http://localhost:15672` (`guest` / `guest`) |

---

## 📁 Cấu trúc Thư mục chính

```text
e-commerce-microservices-master/
├── api-gateway/                    # Zuul API Gateway + JWT/RateLimit/Idempotency filters
├── eureka-server/                  # Netflix Eureka Service Registry
├── activity-log-spring-client/     # Thư viện dùng chung publish activity log
├── *-service/                      # 13 Spring Boot microservices nghiệp vụ
├── stitch/                         # Next.js 16 App Router (Storefront, Admin UI, BFF APIs)
├── database/                       # Schema & seed SQL scripts (UTF-8)
├── docker/                         # Init script cho MySQL container
├── docs/                           # Tài liệu API & đặc tả hệ thống
├── scripts/                        # PowerShell helper (start/stop/check/seed)
├── tools/                          # Script chạy tối thiểu & test payment
├── docker-compose.yml              # Hạ tầng MySQL, Redis, RabbitMQ
└── docker-compose.full.yml         # Full-stack Docker orchestration
```

---

## 📑 Tài liệu Tham khảo
- Chi tiết danh sách API Endpoints: [`docs/DANH_SACH_CHI_TIET_API.md`](./docs/DANH_SACH_CHI_TIET_API.md)

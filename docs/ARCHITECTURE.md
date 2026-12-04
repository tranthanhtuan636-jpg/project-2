# Kiến trúc Hệ thống — CRM Bảo Hiểm Ô Tô Toàn Quốc (`@_baohiemototoanquoc`)

Tài liệu này định nghĩa kiến trúc chuẩn cho dự án quản lý khách hàng cá nhân, tối ưu cho **Vibe Coding** và vận hành **100% miễn phí trên Production**.

---

## 1. Tổng quan Kiến trúc (Best-Fit Free Tier)

```text
┌─────────────────────────────┐       HTTPS / REST        ┌──────────────────────────────────┐
│   Web Dashboard (Next.js)   │ ────────────────────────► │  NestJS Backend (Express)        │
│   Host: Vercel (Free)       │                           │  Host: Render / Koyeb (Free)     │
└─────────────────────────────┘                           │                                  │
                                                          │  • /api/*  (REST API + Swagger)  │
┌─────────────────────────────┐   Streamable HTTP / SSE   │  • /mcp    (Remote MCP Server)   │
│   AI Client (Antigravity /  │ ────────────────────────► │  • /health (Keep-alive endpoint) │
│   Claude / Cursor)          │                           └────────────────┬─────────────────┘
└─────────────────────────────┘                                            │ Mongoose
                                                                           ▼
                                                          ┌──────────────────────────────────┐
                                                          │  MongoDB Atlas (M0 Free 512MB)   │
                                                          └──────────────────────────────────┘
```

### Tại sao kiến trúc này tối ưu cho Vibe Coding?
1. **1 Backend duy nhất (NestJS + Express)**: NestJS mặc định chạy trên `@nestjs/platform-express`. Việc gộp REST API (`/api`) và Remote MCP Server (`/mcp`) vào chung một ứng dụng NestJS giúp dùng chung **Services, DTOs, Validation và Mongoose Models**, không bị trùng lặp logic.
2. **Dễ deploy & quản lý miễn phí**:
   - **Backend + MCP**: Deploy lên **Koyeb (Free)** hoặc **Render (Free Web Service)**.
   - **Chống ngủ đông (Cold Start)**: Render Free sẽ sleep sau 15 phút không có traffic. Dùng **UptimeRobot** hoặc **cron-job.org** (miễn phí) ping `GET /health` mỗi 10 phút để giữ server luôn thức.
   - **Database**: **MongoDB Atlas M0 Free** (512MB RAM/Storage — dư sức lưu hàng chục nghìn hồ sơ khách hàng và hợp đồng).
   - **Frontend Dashboard**: **Next.js (App Router)** deploy lên **Vercel Hobby (Free)** — tự động CI/CD mỗi lần push GitHub.

---

## 2. Cấu trúc Monorepo Đề xuất

```text
project-2/
├── docs/
│   ├── ARCHITECTURE.md          # Tài liệu kiến trúc tổng thể (file này)
│   ├── DATABASE_SCHEMA.md       # Schema MongoDB & indexes
│   ├── MCP_SPEC.md              # Đặc tả MCP tools cho AI agent
│   └── UI_DESIGN_SYSTEM.md      # Quy chuẩn UI theo Lucian UX/UI Prompt
├── apps/
│   ├── api/                     # NestJS (Express) + Remote MCP Server
│   │   ├── src/
│   │   │   ├── common/          # Guards (API Key / JWT), Filters, Interceptors
│   │   │   ├── customers/       # Module Khách hàng & Xe
│   │   │   ├── policies/        # Module Hợp đồng bảo hiểm & Nhắc gia hạn
│   │   │   ├── stats/           # Module Thống kê doanh thu, hoa hồng
│   │   │   ├── mcp/             # Module MCP Server (/mcp) gọi lại Services
│   │   │   └── health/          # GET /health
│   │   └── package.json
│   └── web/                     # Next.js Dashboard (Vercel)
│       ├── src/
│       └── package.json
└── README.md
```

---

## 3. Bảo mật cho Quy mô Cá nhân (Single-User)

Vì chỉ có 1 người sử dụng (chủ kênh `@_baohiemototoanquoc`), không cần hệ thống phân quyền RBAC phức tạp:
- **Web Dashboard**: Đăng nhập bằng mật khẩu admin (cấu hình trong biến môi trường `ADMIN_PASSWORD_HASH`) -> cấp **JWT Token** (hết hạn 7 ngày).
- **MCP Endpoint (`/mcp`)**: Bảo vệ bằng `X-API-Key` hoặc `Authorization: Bearer <MCP_API_KEY>` lưu trong biến môi trường `MCP_API_KEY`.
- **CORS**: Chỉ cho phép domain của Vercel Dashboard gọi vào `/api/*`.

---

## 4. Biến môi trường (Environment Variables)

### Backend (`apps/api/.env`)
```env
PORT=3001
MONGODB_URI=mongodb+srv://<user>:<password>@cluster0.xxxxx.mongodb.net/baohiemoto?retryWrites=true&w=majority
JWT_SECRET=your_super_secret_jwt_key
ADMIN_PASSWORD=your_admin_password
MCP_API_KEY=your_secret_mcp_api_key
CORS_ORIGIN=https://your-dashboard.vercel.app
```

### Frontend (`apps/web/.env.local`)
```env
NEXT_PUBLIC_API_URL=https://your-api.onrender.com/api
```

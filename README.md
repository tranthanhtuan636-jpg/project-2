# CRM Bảo Hiểm Ô Tô Toàn Quốc (`@_baohiemototoanquoc`)

Hệ thống quản lý khách hàng, xe ô tô, hợp đồng bảo hiểm, nhắc lịch gia hạn và thống kê doanh thu/hoa hồng — tích hợp **Remote MCP Server** để điều khiển qua AI, chạy hoàn toàn trên các nền tảng **Free Tier**.

## Tài liệu Kiến trúc & Quy chuẩn (`docs/`)

- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) — Kiến trúc Monorepo NestJS (Express) + Remote MCP + MongoDB Atlas M0 + Next.js Vercel
- [`docs/DATABASE_SCHEMA.md`](docs/DATABASE_SCHEMA.md) — Thiết kế 3 collections MongoDB (`customers`, `vehicles`, `policies`)
- [`docs/MCP_SPEC.md`](docs/MCP_SPEC.md) — Đặc tả 7 MCP Tools tại endpoint `/mcp`
- [`docs/UI_DESIGN_SYSTEM.md`](docs/UI_DESIGN_SYSTEM.md) — Quy chuẩn giao diện bám sát Lucian UX/UI Prompt

## Chạy Local

### 1. Backend NestJS + Remote MCP (`apps/api`)
```bash
cd apps/api
cp .env.example .env   # Điền MONGODB_URI, JWT_SECRET, ADMIN_PASSWORD, MCP_API_KEY
npm install
npm run start:dev      # Chạy tại http://localhost:3001
```

### 2. Frontend Dashboard (`apps/web`)
```bash
cd apps/web
cp .env.example .env.local
npm install
npm run dev            # Chạy tại http://localhost:3000
```

## Deploy Miễn phí lên Production

1. **Database**: Tạo cluster **MongoDB Atlas M0 Free** (512MB) và lấy `MONGODB_URI`.
2. **Backend + MCP (`apps/api`)**: Deploy lên **Render** hoặc **Koyeb** (Free Web Service), Root Directory = `apps/api`, Build Command = `npm install && npm run build`, Start Command = `npm run start:prod`.
3. **Chống sleep server Free**: Tạo monitor miễn phí trên **UptimeRobot** hoặc **cron-job.org** ping `GET https://<your-api>/health` mỗi 10 phút.
4. **Dashboard (`apps/web`)**: Deploy lên **Vercel** (Free Hobby), Root Directory = `apps/web`, thêm biến `NEXT_PUBLIC_API_URL=https://<your-api>/api`.

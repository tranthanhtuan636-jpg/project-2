# Quy chuẩn Giao diện (UI Design System) — Lucian UX/UI Prompt

> **QUY TẮC BẮT BUỘC CHO AI CODING AGENT:**
> Trong suốt quá trình xây dựng Frontend Dashboard (`apps/web`), mọi giao diện, màu sắc, typography, spacing và component **PHẢI** tuân thủ tài liệu này và tham chiếu trực tiếp từ thư viện **Lucian UX/UI Prompt** (`https://lucianlabs.dev/en/uxui-prompt/`).
> **KHÔNG** tự ý sáng tạo màu sắc lạ, không pha trộn style khác (như Material UI hay Ant Design mặc định), không thay đổi layout ngoài khung đã định nghĩa dưới đây.

---

## 1. Cài đặt Skill Tham chiếu cho AI Agent

Trước khi code bất kỳ màn hình nào, AI agent nên cài hoặc tra cứu trực tiếp skill chính thức của Lucian UX/UI:

```bash
npx skills add Seokwoooo/lucian-uxui
```

---

## 2. Design Tokens Chuẩn (Light & Dark Mode)

Tất cả component trong Lucian UX/UI đều map theo bộ CSS variables chuẩn. Khai báo cố định trong `apps/web/src/app/globals.css`:

```css
:root {
  --bg-canvas: #ffffff;
  --bg-surface: #f8fafc;
  --bg-elevated: #ffffff;
  --text-primary: #0f172a;
  --text-secondary: #475569;
  --text-muted: #94a3b8;
  --border-subtle: #e2e8f0;
  --accent-primary: #2563eb;
  --accent-hover: #1d4ed8;
  --status-success: #16a34a;
  --status-warning: #d97706;
  --status-danger: #dc2626;
  --radius-sm: 6px;
  --radius-md: 10px;
  --radius-lg: 14px;
}

.dark {
  --bg-canvas: #09090b;
  --bg-surface: #18181b;
  --bg-elevated: #27272a;
  --text-primary: #fafafa;
  --text-secondary: #a1a1aa;
  --text-muted: #71717a;
  --border-subtle: #27272a;
  --accent-primary: #3b82f6;
  --accent-hover: #60a5fa;
}
```

- **Font chữ**: `Inter` (hoặc `Plus Jakarta Sans`) cho tiếng Việt có dấu rõ nét, số liệu tài chính (VNĐ) dùng `font-variant-numeric: tabular-nums`.
- **Hỗ trợ Accessibility**: Giữ nguyên focus ring, keyboard navigation và `prefers-reduced-motion` theo chuẩn Lucian UX/UI.

---

## 3. Khung Layout Tổng thể (App Shell)

Dashboard chỉ sử dụng **1 App Shell thống nhất**:
- **Sidebar bên trái** (thu gọn được trên mobile):
  1. `Tổng quan` (`/`) — Thống kê doanh thu, hoa hồng, biểu đồ, cảnh báo hết hạn hôm nay/7 ngày
  2. `Khách hàng & Xe` (`/customers`) — Bảng quản lý toàn bộ khách hàng, biển số, trạng thái
  3. `Lịch gia hạn` (`/renewals`) — Danh sách hợp đồng sắp hết hạn (Hôm nay / 7 ngày / 30 ngày / Quá hạn)
  4. `Cài đặt & MCP` (`/settings`) — Trạng thái kết nối MCP Server, copy URL & API Key để gắn vào AI Client
- **Topbar**: Tiêu đề trang, ô tìm kiếm nhanh (tìm theo tên / SĐT / biển số), nút chuyển Light/Dark theme, nút `+ Thêm khách hàng`.

---

## 4. Bản đồ Ánh xạ Component (Lucian UX/UI Categories)

Khi code từng màn hình, chỉ sử dụng đúng nhóm component tương ứng trong Lucian UX/UI (`001–480`):

| Khu vực giao diện | Nhóm Component Lucian UX/UI cần dùng | Quy tắc đồng bộ |
| :--- | :--- | :--- |
| **Đăng nhập cá nhân** | Essentials (`Sign-in` cards) | 1 form duy nhất nhập mật khẩu Admin, có trạng thái loading & báo lỗi |
| **Thẻ KPI (Doanh thu, Hoa hồng, Số xe)** | Interface Parts (`Stat / Metric Cards`) | Hiển thị tối đa 4 thẻ/hàng trên desktop, số tiền format `VNĐ`, có `%` so với tháng trước |
| **Biểu đồ Doanh thu & Phân bổ loại BH** | Interface Parts (`Charts`) | Biểu đồ cột/đường 12 tháng + biểu đồ tròn TNDS vs Vật chất |
| **Bảng Khách hàng & Hợp đồng** | Interface Parts (`Data Table`, `Filters`, `Pagination`) | Có thanh tìm kiếm, lọc theo Trạng thái & Loại BH, badge màu cố định cho 4 trạng thái |
| **Form Thêm/Sửa Khách hàng, Xe, Hợp đồng** | Interface Parts (`Slide-over Drawer` hoặc `Modal Form`, `Inputs`, `Date Picker`) | Chia 3 section rõ ràng: (1) Khách hàng, (2) Thông tin xe, (3) Hợp đồng bảo hiểm |
| **Thông báo thao tác** | Essentials (`Toast Notifications`) | Hiện góc phải dưới khi tạo/sửa/xóa thành công hoặc lỗi API |
| **Trạng thái rỗng / Đang tải** | Interface Parts (`Empty States`, `Skeleton Loaders`) | Luôn dùng Skeleton khi fetch API; dùng Empty State có nút CTA khi chưa có dữ liệu |

---

## 5. Quy ước Badge Trạng thái Khách hàng (Cố định)

| Mã trạng thái | Nhãn hiển thị | Màu sắc |
| :--- | :--- | :--- |
| `NEW_INQUIRY` | Mới hỏi giá | Xanh dương (`--accent-primary`) |
| `CLOSED` | Đã chốt | Xanh lá (`--status-success`) |
| `EXPIRING_SOON` | Sắp hết hạn | Vàng cam (`--status-warning`) |
| `RENEWED` | Đã gia hạn | Xám/Trung tính hoặc Xanh ngọc |

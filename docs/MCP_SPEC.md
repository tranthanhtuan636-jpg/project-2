# Đặc tả MCP Server — Bảo Hiểm Ô Tô Toàn Quốc (`@_baohiemototoanquoc`)

MCP Server được tích hợp trực tiếp vào NestJS tại endpoint `/mcp` (Streamable HTTP / SSE) và bảo vệ bằng `MCP_API_KEY`.

Mọi MCP Tool đều gọi trực tiếp vào NestJS Services (`CustomersService`, `PoliciesService`, `StatsService`) để đảm bảo dữ liệu đồng nhất với Web Dashboard.

---

## 1. Nhóm Tool: Quản lý Khách hàng, Xe & Hợp đồng (CRUD)

### `search_customers`
- **Mục đích**: Tìm kiếm nhanh khách hàng theo tên, số điện thoại, TikTok ID, biển số xe hoặc trạng thái.
- **Input**:
  - `query?: string` (từ khóa: tên, SĐT, biển số, TikTok)
  - `status?: "NEW_INQUIRY" | "CLOSED" | "EXPIRING_SOON" | "RENEWED"`
  - `limit?: number` (mặc định `20`)
- **Output**: Danh sách khách hàng kèm danh sách xe và hợp đồng gần nhất.

### `create_customer_with_vehicle_and_policy`
- **Mục đích**: Tạo mới khách hàng (hoặc gắn thêm xe/hợp đồng nếu SĐT đã tồn tại) trong 1 thao tác.
- **Input**:
  - `customer`: `{ fullName, phone, zaloName?, tiktokHandle?, status?, notes? }`
  - `vehicle?`: `{ licensePlate, brand?, model?, manufactureYear?, chassisNumber?, engineNumber? }`
  - `policy?`: `{ insuranceType, insurerName, policyNumber?, startDate, endDate, premiumAmount, commissionAmount?, notes? }`
- **Output**: Object vừa tạo (customer, vehicle, policy).

### `update_customer`
- **Mục đích**: Cập nhật thông tin hoặc trạng thái khách hàng (`NEW_INQUIRY` -> `CLOSED` -> `EXPIRING_SOON` -> `RENEWED`).
- **Input**: `{ customerId, fullName?, phone?, zaloName?, tiktokHandle?, status?, notes? }`

### `update_policy`
- **Mục đích**: Cập nhật thông tin hợp đồng bảo hiểm (phí, hoa hồng, ngày hết hạn, đánh dấu `isRenewed`).
- **Input**: `{ policyId, insuranceType?, insurerName?, startDate?, endDate?, premiumAmount?, commissionAmount?, isRenewed?, notes? }`

### `delete_record`
- **Mục đích**: Xóa khách hàng, xe hoặc hợp đồng (yêu cầu truyền rõ loại và ID để tránh xóa nhầm).
- **Input**: `{ targetType: "customer" | "vehicle" | "policy", id: string }`

---

## 2. Nhóm Tool: Nhắc lịch Gia hạn Bảo hiểm

### `get_expiring_policies`
- **Mục đích**: Liệt kê các hợp đồng sắp hết hạn (chưa gia hạn: `isRenewed = false`) để chủ động nhắn tin chăm sóc khách.
- **Input**:
  - `window`: `"today" | "7_days" | "30_days" | "overdue" | "custom"`
  - `fromDate?: string` (ISO date, dùng khi `window = "custom"`)
  - `toDate?: string` (ISO date, dùng khi `window = "custom"`)
- **Output**: Danh sách hợp đồng kèm:
  - Tên khách, SĐT/Zalo, TikTok handle
  - Biển số, hãng/dòng xe
  - Loại bảo hiểm, công ty BH, ngày hết hạn, số ngày còn lại (`daysRemaining`)
  - Phí năm cũ để báo giá nhanh.

---

## 3. Nhóm Tool: Thống kê Doanh thu, Hoa hồng & Số lượng xe

### `get_insurance_stats`
- **Mục đích**: Thống kê tổng hợp phục vụ báo cáo cá nhân.
- **Input**:
  - `month?: number` (1–12)
  - `year?: number` (VD: `2026`, mặc định năm hiện tại)
- **Output**:
  - `totalRevenue`: Tổng phí bảo hiểm (VNĐ)
  - `totalCommission`: Tổng hoa hồng (VNĐ)
  - `totalVehicles`: Tổng số xe đã chốt / đang quản lý
  - `totalPolicies`: Tổng số hợp đồng trong kỳ
  - `byInsuranceType`: Phân bổ theo `TNDS`, `VAT_CHAT`, `COMBO` (số lượng, doanh thu, hoa hồng)
  - `byCustomerStatus`: Số lượng khách theo từng trạng thái (`NEW_INQUIRY`, `CLOSED`, `EXPIRING_SOON`, `RENEWED`)
  - `monthlyTrend`: Mảng 12 tháng trong năm (doanh thu, hoa hồng, số xe) để AI hoặc Dashboard vẽ biểu đồ.

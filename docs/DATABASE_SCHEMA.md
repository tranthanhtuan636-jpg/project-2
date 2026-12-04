# Database Schema — MongoDB (Mongoose)

Hệ thống sử dụng **MongoDB Atlas M0 (Free)** với 3 collection chính: `customers`, `vehicles`, và `policies`.

---

## 1. Collection `customers` (Khách hàng)

| Trường | Kiểu dữ liệu | Bắt buộc | Mô tả |
| :--- | :--- | :---: | :--- |
| `_id` | `ObjectId` | Có | ID tự sinh của MongoDB |
| `fullName` | `String` | Có | Họ và tên khách hàng |
| `phone` | `String` | Có | Số điện thoại / Zalo (unique index) |
| `zaloName` | `String` | Không | Tên Zalo nếu khác tên thật |
| `tiktokHandle` | `String` | Không | ID/Link TikTok của khách (nếu từ `@_baohiemototoanquoc`) |
| `status` | `Enum` | Có | `NEW_INQUIRY` (Mới hỏi giá) \| `CLOSED` (Đã chốt) \| `EXPIRING_SOON` (Sắp hết hạn) \| `RENEWED` (Đã gia hạn) |
| `notes` | `String` | Không | Ghi chú nhu cầu, lịch sử trao đổi |
| `createdAt` | `Date` | Tự động | Ngày tạo |
| `updatedAt` | `Date` | Tự động | Ngày cập nhật |

**Indexes:**
- `{ phone: 1 }` (unique)
- `{ fullName: "text", phone: "text", tiktokHandle: "text" }` (phục vụ tìm kiếm nhanh)
- `{ status: 1 }`

---

## 2. Collection `vehicles` (Thông tin xe ô tô)

Một khách hàng có thể sở hữu 1 hoặc nhiều xe.

| Trường | Kiểu dữ liệu | Bắt buộc | Mô tả |
| :--- | :--- | :---: | :--- |
| `_id` | `ObjectId` | Có | ID tự sinh |
| `customerId` | `ObjectId` (ref `Customer`) | Có | Chủ sở hữu xe |
| `licensePlate` | `String` | Có | Biển số xe (chuẩn hóa viết hoa, bỏ khoảng trắng/gạch ngang khi index, VD: `30A12345`) |
| `brand` | `String` | Không | Hãng xe (Toyota, Hyundai, Mazda, VinFast...) |
| `model` | `String` | Không | Dòng xe (Vios, Accent, CX-5, VF8...) |
| `manufactureYear` | `Number` | Không | Năm sản xuất (VD: `2021`) |
| `chassisNumber` | `String` | Không | Số khung (VIN) |
| `engineNumber` | `String` | Không | Số máy |
| `createdAt` | `Date` | Tự động | Ngày tạo |
| `updatedAt` | `Date` | Tự động | Ngày cập nhật |

**Indexes:**
- `{ customerId: 1 }`
- `{ licensePlate: 1 }` (unique)

---

## 3. Collection `policies` (Hợp đồng bảo hiểm)

Mỗi xe có thể có nhiều hợp đồng theo từng năm hoặc theo loại bảo hiểm.

| Trường | Kiểu dữ liệu | Bắt buộc | Mô tả |
| :--- | :--- | :---: | :--- |
| `_id` | `ObjectId` | Có | ID tự sinh |
| `customerId` | `ObjectId` (ref `Customer`) | Có | Khách hàng |
| `vehicleId` | `ObjectId` (ref `Vehicle`) | Có | Xe được bảo hiểm |
| `insuranceType` | `Enum` | Có | `TNDS` (Bắt buộc) \| `VAT_CHAT` (Thân vỏ/Vật chất) \| `COMBO` (TNDS + Vật chất) |
| `insurerName` | `String` | Có | Công ty bảo hiểm (PVI, Bảo Việt, MIC, PTI, BIC, VNI...) |
| `policyNumber` | `String` | Không | Số ấn chỉ / Số hợp đồng |
| `startDate` | `Date` | Có | Ngày bắt đầu hiệu lực |
| `endDate` | `Date` | Có | Ngày hết hạn bảo hiểm |
| `premiumAmount` | `Number` | Có | Phí bảo hiểm khách đóng (VNĐ) |
| `commissionAmount` | `Number` | Có | Hoa hồng nhận được (VNĐ) |
| `isRenewed` | `Boolean` | Có | Đã gia hạn cho kỳ tiếp theo chưa (mặc định `false`) |
| `notes` | `String` | Không | Ghi chú điều khoản, mức khấu trừ |
| `createdAt` | `Date` | Tự động | Ngày tạo |
| `updatedAt` | `Date` | Tự động | Ngày cập nhật |

**Indexes:**
- `{ endDate: 1, isRenewed: 1 }` (tối ưu truy vấn nhắc lịch sắp hết hạn)
- `{ customerId: 1, vehicleId: 1 }`
- `{ startDate: -1 }` (tối ưu thống kê doanh thu/hoa hồng theo tháng)

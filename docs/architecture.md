# Kiến trúc frontend SilicoCare (tóm tắt)

Tài liệu đầy đủ, cập nhật theo code: [overview_FE.md](overview_FE.md) (mục 7 cấu trúc thành phần, mục 8 luồng tuần tự, mục 10
kiến trúc). File này chỉ tóm tắt các quyết định chính.

## Vai trò

Backend có hai vai trò; web ánh xạ `USER` → `patient`, `ADMIN` → `admin` (chỉ trong `src/services/userMapper.ts`).

| Vai trò | Phạm vi trên web |
|---|---|
| Khách | Đăng ký, đăng nhập, quên mật khẩu (OTP qua email) |
| Bệnh nhân | Tổng quan, Chẩn đoán mới (3 bước), kết quả, lịch sử, xuất PDF, hồ sơ và tiểu sử, đổi mật khẩu |
| Quản trị viên | Tổng quan thống kê hệ thống, quản lý tài khoản. **Không** có màn hình nào hiện dữ liệu y tế |

Không có vai trò bác sĩ, kỹ thuật viên.

## Tầng

```text
src/app/        Định tuyến (App Router); (workspace)/ dùng chung MainLayout, chặn trang theo vai trò
components/     Giao diện: common, layout, auth, dashboard (+ admin), prediction, profile, admin
src/services/   Gọi API, đổi dữ liệu backend ↔ web, PDF (reportService)
src/lib/        apiClient: Bearer token, làm mới phiên, chuẩn hoá lỗi, timeout, header tuỳ chọn
src/utils/      Logic thuần: form lâm sàng, nhập/xuất Excel, hiển thị kết quả, tiểu sử, bước tiến độ, kiểm tra dữ liệu
src/constants/  115 trường lâm sàng (khớp /schema của mô hình), menu, nhãn, thông báo
```

`@/components/*` trỏ tới `components/` ở gốc; `@/*` còn lại trỏ tới `src/`. Component **không** gọi `fetch` trực tiếp.

## Luồng dữ liệu

- Component → service → `src/lib/apiClient.ts` → backend REST (`NEXT_PUBLIC_API_URL`). Web không gọi thẳng service AI.
- Access token chỉ trong bộ nhớ tab; refresh token trong `localStorage`. Gặp 401 thì làm mới đúng một lần; các tab dùng
  chung một lần làm mới qua Web Locks vì refresh token xoay vòng; thất bại thì về `/login`.
- Lỗi backend thành `ApiError` (`code`, `message`, `fieldErrors`); web hiện `message` tiếng Việt và lỗi theo ô.
- Một lượt chẩn đoán là **một request multipart** (`data` JSON + `file` ảnh), kèm header `X-Request-Id`; trong lúc chờ,
  web hỏi `GET /api/predictions/progress/{id}` để hiện bước thật.
- Ảnh và file Excel được kiểm tra/đọc/ghi ngay trên trình duyệt; phiếu PDF tạo bằng jsPDF với font Be Vietnam Pro nhúng
  (chữ vector, tìm kiếm được).

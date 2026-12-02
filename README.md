# SilicoCare — Web

Giao diện web của SilicoCare, hệ thống hỗ trợ sàng lọc bệnh bụi phổi silic: bệnh nhân nhập thông tin lâm sàng (có thể
kèm phim X-quang ngực), hệ thống chẩn đoán bằng mô hình PG qua backend và lưu từng lượt để theo dõi, xuất phiếu PDF;
quản trị viên xem thống kê và quản lý tài khoản.

**Tài liệu chính: [docs/overview.md](docs/overview.md)** (màn hình, luồng, cấu trúc code, kiểm thử, hạn chế). Kiểm thử:
[docs/testing.md](docs/testing.md). Kiến trúc tóm tắt: [docs/architecture.md](docs/architecture.md). API:
`../silicosis-backend/docs/`.

## Chạy dự án

Cần Node.js ≥ 20 và backend `silicosis-backend` đang chạy (xem tài liệu backend).

```bash
npm ci
cp .env.example .env.local     # NEXT_PUBLIC_API_URL=http://localhost:8080
npm run dev                    # http://localhost:3000
```

- `NEXT_PUBLIC_API_URL` được gắn vào bundle lúc build: đổi giá trị thì khởi động lại `npm run dev` hoặc build lại.
- Web chạy ở origin khác `http://localhost:3000` thì thêm origin đó vào CORS của backend
  (`app.cors.allowed-origin-patterns`).
- Production: `npm run build` rồi `npm run start`.

## Tài khoản

| Vai trò | Cách có tài khoản |
|---|---|
| Quản trị viên | Tài khoản duy nhất, seed từ `ADMIN_EMAIL` / `ADMIN_PASSWORD` trong `.env` của backend |
| Bệnh nhân | Tự đăng ký tại `/register` (email bắt buộc, SĐT không bắt buộc) hoặc admin tạo ở `/admin/users` |

Mật khẩu 8–72 ký tự, gồm chữ hoa, chữ thường, chữ số và ký tự đặc biệt, không khoảng trắng. Sai 5 lần liên tiếp thì khoá
15 phút. Quên mật khẩu: email → mã OTP 6 số qua email → mật khẩu mới.

## Lệnh

| Lệnh | Việc |
|---|---|
| `npm run dev` | Chạy dev (Turbopack) |
| `npm run lint` · `npx tsc --noEmit` | Kiểm tra code, kiểu |
| `npm run build` · `npm run start` | Build và chạy bản production |
| `npx playwright test tests/unit.spec.ts tests/clinicalImport.spec.ts` | Test không cần backend |
| `npm run test:e2e` | Toàn bộ test, gồm test với backend thật (xem docs/testing.md) |
| `npm run template:clinical` | Dựng lại file mẫu lâm sàng `.xlsx` khi đổi danh sách trường |
| `npm run format` | Prettier |

## Giới hạn

Công cụ sàng lọc thử nghiệm, không thay thế chẩn đoán của bác sĩ. Danh sách hạn chế và hướng phát triển:
[docs/overview.md](docs/overview.md) mục 12.

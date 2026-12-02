# Kiểm thử frontend

Chạy `npm run lint`, `npx tsc --noEmit`, `npm run build`, rồi `npm run test:e2e`.

Playwright tự mở bản production ở `http://127.0.0.1:3040` (`next start`, cần `npm run build` trước), dùng Chrome đã cài
trên máy (`channel: "chrome"` trong `playwright.config.ts`). Mỗi bài có context riêng nên không ảnh hưởng phiên đăng nhập
ở cổng 3000. Ảnh chụp, PDF và trace lỗi nằm trong `test-results/` (Git bỏ qua). Các bài chỉ kiểm hành vi giao diện và
việc nối API, không đánh giá độ chính xác y khoa của mô hình.

Chỉ dùng **dữ liệu giả**; không dùng tài khoản hay ảnh của bệnh nhân thật.

## Không cần backend

Chạy riêng: `npx playwright test tests/unit.spec.ts tests/clinicalImport.spec.ts` (24 bài, đạt ngày 02/12/2026).

**`tests/unit.spec.ts`** (15 bài)
- Ngày hợp lệ, năm nhuận; số di động Việt Nam theo quy tắc backend.
- Câu bắt buộc chỉ báo lỗi sau khi bấm "Tiếp tục" hoặc đã sửa; form gửi mã không dấu, số, chỉ câu phụ đang hiện; chuỗi
  câu phụ bị xoá khi câu chính đổi; lựa chọn mở (theo nhãn hoặc mã, không dấu, không phân biệt hoa thường).
- Ô số chỉ nhận chữ số và một dấu thập phân; kiểm khoảng giá trị.
- Nhãn theo mô hình (điểm ≥ ngưỡng của nhóm); % có/không phim; cảnh báo hiện nguyên văn; 3 điểm khi có phim; nhận xét
  và tư vấn; ngắt dòng PDF.
- Tiểu sử điền sẵn từ hồ sơ, liệt kê khác biệt, lưu đúng mã.
- Bảng lịch sử (nhãn + %).
- Các bước tiến độ chẩn đoán theo server: bỏ qua bước server không báo, % không tự lên 100%.

**`tests/clinicalImport.spec.ts`** (9 bài, file `.xlsx` dựng ngay trong test)
- File mẫu đủ mọi trường đúng thứ tự, nhập ra form trống; chỉ nhận đúng file mẫu (mã mẫu).
- Đọc linh hoạt: không dấu, hoa/thường, cách viết có/không, đơn vị, dấu phẩy thập phân, nhãn viết tắt.
- Ô không đọc được báo theo tên trường (không lặp lại giá trị) và để trống.
- Câu phụ có giá trị khi câu chính là "Không": giữ, báo, không gửi. Ô tiền sử tự do giữ chữ.
- `A9a`/`A9b` không hỏi mà gửi bản sao `tuoinghe`/`nampx`; `A12` không gửi.
- "Xuất file" ghi form vào file mẫu và nhập lại ra đúng form.

## Với backend thật (`tests/live.spec.ts`, 4 bài)

Tự bỏ qua khi backend không chạy ở `NEXT_PUBLIC_API_URL` hoặc thiếu tài khoản test. Cần:

1. Backend và service AI đang chạy.
2. Thêm origin `http://127.0.0.1:3040` vào CORS backend rồi khởi động lại backend.
3. Đặt biến (xem `.env.example`): `E2E_ADMIN_EMAIL`, `E2E_ADMIN_PASSWORD`, `E2E_PATIENT_EMAIL`, `E2E_PATIENT_PASSWORD`.

Các bài:
- Admin đăng nhập, mở Quản lý tài khoản và Tổng quan, **không** thấy trang hay dữ liệu lượt chẩn đoán.
- Bệnh nhân chọn ảnh quá nhỏ: bị từ chối ở trình duyệt, không gửi request.
- Chỉ khi `E2E_WRITE=1` (tạo dữ liệu thật rồi xoá):
  - chẩn đoán chỉ bằng lâm sàng, có câu hỏi phụ;
  - gửi ảnh tổng hợp kèm lâm sàng, xem kết quả và lịch sử. **Lưu ý:** ảnh tổng hợp không có phổi, nên khi service AI bật
    nhận diện ảnh (`CHECK_XRAY=true`, mặc định) bài này sẽ nhận `NOT_CHEST_XRAY`; chạy với `CHECK_XRAY=false` hoặc thay
    bằng một phim mẫu công khai.

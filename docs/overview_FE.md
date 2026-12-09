# SilicoCare Web — Tài liệu tổng quan

> **Dành cho:** thành viên mới và người viết báo cáo đồ án. Đọc khoảng 30 phút là nắm được giao diện web làm gì, gồm
> những màn hình nào, code nằm ở đâu, chạy và kiểm thử thế nào.
> **Phạm vi:** chỉ phần **frontend web** (Next.js). Backend, cơ sở dữ liệu và API có tài liệu riêng
> ([`../../silicosis-backend/docs/overview_BE.md`](../../silicosis-backend/docs/overview_BE.md)). Mô hình AI do tài liệu của
> thư mục `DO-AN` đảm nhiệm; ở đây chỉ mô tả **cách web hiển thị kết quả** của mô hình.
> **Cập nhật:** 02/12/2026, đối chiếu với mã nguồn hiện tại. Code thay đổi thì **code là nguồn đúng**; hãy sửa lại tài
> liệu này. `README.md`, `docs/architecture.md` (tóm tắt) và `docs/testing.md` (chi tiết kiểm thử) đi kèm file này.

## Mục lục

| # | Mục | Dùng cho chương báo cáo |
|---|---|---|
| 0 | [Ký hiệu và thuật ngữ](#0-ký-hiệu-và-thuật-ngữ) | Ký hiệu và thuật ngữ |
| 1 | [Giới thiệu](#1-giới-thiệu) | Ch.1 Giới thiệu đề tài |
| 2 | [Công nghệ phía frontend](#2-công-nghệ-phía-frontend) | 2.3 Công nghệ sử dụng phía Frontend |
| 3 | [Hiển thị kết quả mô hình AI](#3-hiển-thị-kết-quả-mô-hình-ai) | 3.2 Triển khai mô hình (phần hiển thị) |
| 4 | [Tổng quan nghiệp vụ trên giao diện](#4-tổng-quan-nghiệp-vụ-trên-giao-diện) | 4.1 Tổng quan về nghiệp vụ |
| 5 | [Yêu cầu chức năng theo màn hình](#5-yêu-cầu-chức-năng-theo-màn-hình) | 4.2 Phân tích yêu cầu chức năng |
| 6 | [Yêu cầu phi chức năng](#6-yêu-cầu-phi-chức-năng) | 4.3 Phân tích yêu cầu phi chức năng |
| 7 | [Cấu trúc thành phần (biểu đồ lớp)](#7-cấu-trúc-thành-phần-biểu-đồ-lớp) | 4.4 Phân tích biểu đồ lớp |
| 8 | [Biểu đồ tuần tự phía client](#8-biểu-đồ-tuần-tự-phía-client) | 4.5 Phân tích biểu đồ tuần tự |
| 9 | [Dữ liệu phía client](#9-dữ-liệu-phía-client) | 4.6 (phần dữ liệu web dùng) |
| 10 | [Kiến trúc và môi trường triển khai](#10-kiến-trúc-và-môi-trường-triển-khai) | 5.1 Kiến trúc hệ thống và môi trường triển khai |
| 11 | [Thử nghiệm và đánh giá](#11-thử-nghiệm-và-đánh-giá) | 5.2 Thử nghiệm và đánh giá |
| 12 | [Hạn chế và hướng phát triển](#12-hạn-chế-và-hướng-phát-triển) | 6.2 Hạn chế, 6.3 Hướng phát triển |
| 13 | [Quy ước khi đóng góp](#13-quy-ước-khi-đóng-góp) | — |
| 14 | [Tài liệu tham khảo](#14-tài-liệu-tham-khảo) | Tài liệu tham khảo |

Các sơ đồ viết bằng **Mermaid** (xem trên GitHub, VS Code có extension Mermaid, hoặc dán vào <https://mermaid.live>
để xuất ảnh cho báo cáo).

---

## 0. Ký hiệu và thuật ngữ

| Thuật ngữ | Nghĩa trên web |
|---|---|
| **Lượt chẩn đoán** | Một lần gửi thông tin lâm sàng (có thể kèm phim) và kết quả của nó |
| **Tiểu sử** | Thông tin ít thay đổi (nghề nghiệp, phơi nhiễm, hút thuốc, tiền sử) lưu trong hồ sơ, tự điền vào form chẩn đoán |
| **Form lâm sàng** | 115 trường theo 8 nhóm, khớp đầu vào của mô hình PG (`src/constants/clinicalFields.ts`) |
| **Câu hỏi phụ** (*follow-up*) | Trường chỉ hiện khi câu chính có đáp án kích hoạt (VD "Khác" → ô "Ghi rõ"); ẩn thì bị xoá và không gửi |
| **Tỷ lệ rủi ro mắc bệnh** | `xacSuat` của mô hình, hiển thị dạng % |
| **Có nguy cơ / Nguy cơ thấp / Bị lỗi** | 3 nhãn duy nhất của một lượt (không dùng "dương tính/âm tính") |
| **Phiếu kết quả sàng lọc** | File PDF xuất từ trang kết quả |
| **File mẫu lâm sàng** | `public/templates/mau-thong-tin-lam-sang.xlsx`, dùng để nhập/xuất form |
| `patient` / `admin` | Vai trò trên web (backend là `USER` / `ADMIN`; đổi tên chỉ ở `src/services/userMapper.ts`) |
| App Router, RSC | Cơ chế định tuyến theo thư mục của Next.js; React Server Components |
| Toast | Thông báo nhỏ góc màn hình, tự ẩn |
| KPI | Thẻ chỉ số tóm tắt trên trang Tổng quan |

## 1. Giới thiệu

Web SilicoCare là giao diện cho hai vai trò của hệ thống hỗ trợ sàng lọc bệnh bụi phổi silic:

- **Bệnh nhân (`patient`)**: điền tiểu sử, tạo lượt chẩn đoán qua form 3 bước, xem kết quả, lịch sử, xuất PDF.
- **Quản trị viên (`admin`)**: xem thống kê hệ thống và quản lý tài khoản. **Không** có màn hình nào hiển thị dữ liệu y tế
  của bệnh nhân (nguyên tắc tối thiểu quyền truy cập; backend cũng chặn).

Web không chứa logic mô hình hay lưu trữ dữ liệu y tế lâu dài: mọi dữ liệu đi qua REST API của backend
(`NEXT_PUBLIC_API_URL`, mặc định `http://localhost:8080`). Riêng PDF, đọc/ghi file Excel lâm sàng và kiểm tra ảnh được
xử lý **ngay trên trình duyệt**, file không gửi lên server.

## 2. Công nghệ phía frontend

| Thành phần | Công nghệ (phiên bản) | Vai trò |
|---|---|---|
| Framework | **Next.js 16.4** (App Router, Turbopack khi dev) | Định tuyến theo thư mục, build tối ưu |
| UI | **React 19.2**, TypeScript 5 | Component, hook, kiểu dữ liệu chặt |
| CSS | **Tailwind CSS 4** (PostCSS) + CSS thuần theo màn hình (`src/styles/*.css`) | Token màu (`--primary: #087f77`), bố cục, responsive |
| Icon | `lucide-react` | Bộ icon SVG |
| PDF | **jsPDF 4** + font **Be Vietnam Pro** nhúng (`public/fonts`, giấy phép SIL OFL) | Phiếu kết quả dạng vector, tiếng Việt đầy đủ |
| Excel | `read-excel-file` (đọc), `fflate` (ghi lại file mẫu .xlsx), `exceljs` (dev: dựng file mẫu) | Nhập/xuất form lâm sàng |
| Biểu đồ | SVG tự vẽ (`components/dashboard/admin/chartUtils.ts`) | Không thêm thư viện; tooltip theo con trỏ |
| Kiểm thử | **Playwright 1.63**, ESLint 9 (`eslint-config-next`), Prettier 3 | Unit, kiểm thử trình duyệt, kiểm tra code |
| Gọi API | `fetch` bọc trong `src/lib/apiClient.ts` | Gắn Bearer, tự làm mới phiên, chuẩn hoá lỗi, timeout |

Nguyên tắc: component **không gọi `fetch` trực tiếp**; mọi lời gọi đi qua `src/services/*` → `src/lib/apiClient.ts`.
Alias import: `@/components/*` → `components/`, `@/*` → `src/`.

## 3. Hiển thị kết quả mô hình AI

Web nhận `PredictionResponse` từ backend và chỉ **hiển thị**, không tự tính nhãn:

| Dữ liệu từ backend | Cách web hiển thị |
|---|---|
| `baoNguyCo` | Nhãn **"Có nguy cơ"** (màu cam) / **"Nguy cơ thấp"** (màu xanh). `status = FAILED` → **"Bị lỗi"** (màu đỏ) kèm nút "Chạy lại chẩn đoán" |
| `xacSuat`, `nguong` | "Tỷ lệ rủi ro mắc bệnh" (%) so với ngưỡng nhóm (16,27% có phim, 6,31% không phim) |
| `xacSuatLamSang`, `nguongLamSang`, `xacSuatAnh` | Chỉ lượt có phim: bảng "Chi tiết thông số" gồm điểm ghép (quyết định nhãn), điểm lâm sàng và điểm X-quang (thử nghiệm) |
| `canhBao` | Hiện nguyên văn các câu cảnh báo (VD về chất lượng ảnh) |
| Lượt chỉ lâm sàng | Thêm chú thích: kết quả chỉ dựa trên lâm sàng, nên bổ sung phim X-quang |
| `errorCode` | Đổi sang câu tiếng Việt (`PREDICTION_ERRORS` trong `src/constants/app.ts`) |

Trang kết quả có các phần: **Kết quả chẩn đoán** (nhãn, %, căn cứ), **Chi tiết thông số**, **Ý nghĩa các thông số**,
**Sơ lược kết quả và tư vấn**, **Thông tin bệnh nhân** (toàn bộ trường lâm sàng theo nhóm) và **Phim X-quang** (xem
phóng to). Lời giải thích sinh từ `src/utils/predictionDisplay.ts`; nội dung "Hiểu về kết quả" ở
`src/constants/resultGuide.ts` (cần người có chuyên môn y khoa duyệt).

**Phiếu kết quả PDF** (`src/services/reportService.ts`): khổ A4, chữ vector, gồm I. Thông tin bệnh nhân, II. Kết quả sàng
lọc (khung kết luận + bảng thông số), III. Ý nghĩa các thông số, IV. Sơ lược và tư vấn, V. Phim X-quang (nếu có), VI.
Thông tin lâm sàng (**in đủ mọi trường**, để trống in "-"; dấu hiệu khám phổi 6 vùng in thành bảng "Dấu hiệu × Vùng
1–6"). Đầu trang từ trang 2 nhắc mã bệnh nhân và ngày khám; chân trang "Trang x/y". Tên file
`SilicoCare-<mã BN>-<ngày khám>.pdf`, dung lượng khoảng 50–65 KB.

## 4. Tổng quan nghiệp vụ trên giao diện

```
Khách: Đăng ký / Quên mật khẩu (email → OTP 6 số → mật khẩu mới) ─► Đăng nhập (email hoặc SĐT), kèm toast thành công
          │                                                           (cả hai vai trò vào Tổng quan)
          ▼
Bệnh nhân ─► Tổng quan (lần đầu: drawer "Hoàn thiện tiểu sử")
          ├─► Chẩn đoán mới: (1) Thông tin lâm sàng → (2) Ảnh X-quang → (3) Xác nhận và chẩn đoán
          │        └─ dòng tiến độ từng bước → trang Kết quả → Xuất PDF
          ├─► Lịch sử chẩn đoán → chi tiết một lượt (Thử lại nếu "Bị lỗi")
          └─► Hồ sơ cá nhân · Đổi mật khẩu (menu avatar)

Quản trị viên ─► Tổng quan thống kê (4 KPI, 2 biểu đồ, tài khoản mới)
              └─► Quản lý tài khoản (lọc, thêm bệnh nhân, khoá/mở khoá, xoá)
```

## 5. Yêu cầu chức năng theo màn hình

### 5.1. Bản đồ màn hình và phân quyền

| Đường dẫn | Màn hình | Vai trò | Component chính |
|---|---|---|---|
| `/login`, `/register`, `/forgot-password` | Đăng nhập, Đăng ký, Quên mật khẩu | Khách | `components/auth/*` |
| `/` | Chuyển tới `/dashboard` | — | `src/app/page.tsx` |
| `/dashboard` | Tổng quan (khác nhau theo vai trò) | patient, admin | `DashboardOverview` |
| `/prediction` | Chẩn đoán mới | patient | `PredictionWorkspace` |
| `/prediction/[id]`, `/history/[id]` | Kết quả một lượt | patient | `PredictionResult` |
| `/history` | Lịch sử chẩn đoán | patient | `PredictionHistory` |
| `/profile` | Hồ sơ cá nhân (+ tiểu sử với bệnh nhân) | patient, admin | `ProfileOverview` |
| `/change-password` | Đổi mật khẩu | patient, admin | `ChangePasswordPage` |
| `/admin` → `/admin/users` | Quản lý tài khoản | admin | `UserManagement` |

Menu và quyền theo `src/constants/navigation.ts` (`canAccessRoute`); `MainLayout` chuyển về `/login` khi chưa đăng nhập
và chặn trang không đúng vai trò. Backend vẫn là nơi kiểm quyền cuối cùng.

### 5.2. Chức năng chi tiết

**Xác thực (khách)**
- Đăng ký: họ tên, email, SĐT (không bắt buộc), mật khẩu + xác nhận; danh sách yêu cầu mật khẩu (8–72 ký tự, chữ hoa,
  chữ thường, số, ký tự đặc biệt) đánh dấu khi gõ; kiểm tra giống backend (`src/utils/validation.ts`). Tạo xong
  **không tự đăng nhập**: thu hồi ngay phiên backend trả về, chuyển tới `/login` kèm toast "Tạo tài khoản thành công".
- Đăng nhập bằng email hoặc SĐT; hiện thông báo khoá tạm (sau 5 lần sai) theo lỗi backend. Thành công thì cả bệnh nhân
  và admin đều vào **Tổng quan** (`/dashboard`).
- Quên mật khẩu 3 bước trên một trang: email → ô OTP 6 ô (`OtpInput`, dán được cả mã) → mật khẩu mới. Đặt lại xong
  chuyển ngay tới `/login` kèm toast "Đặt lại mật khẩu thành công".
- Toast "mang sang" trang đăng nhập lưu tạm trong `sessionStorage` (`src/utils/flashToast.ts`), hiện một lần rồi xoá;
  `AuthLayout` có `ToastProvider` riêng.

**Tổng quan — bệnh nhân**
- 4 KPI: Lượt chẩn đoán, Nguy cơ gần nhất, số lượt Có nguy cơ, số lượt Nguy cơ thấp (tính ở trình duyệt).
- Thẻ "Kết quả chẩn đoán gần nhất", "Phân bố kết quả", "Các lượt chẩn đoán gần đây", "Hiểu về kết quả".
- Lần đầu (chưa có giới tính, ngày sinh, tiểu sử) mở drawer **"Hoàn thiện tiểu sử"** trượt từ lề phải (có "Để sau",
  nhớ trong phiên). Sidebar luôn có thẻ nhắc "Cập nhật tiểu sử ngay".

**Chẩn đoán mới — bệnh nhân** (`PredictionWorkspace`)
1. **Thông tin lâm sàng:** ngày khám (không ở tương lai, không trước ngày sinh); nhóm Tiểu sử điền sẵn từ hồ sơ
   (giới tính, năm sinh **khoá**, lấy theo hồ sơ); các nhóm của lần khám. Câu bắt buộc (triệu chứng chính, hút thuốc)
   chỉ báo lỗi sau khi bấm "Tiếp tục" hoặc đã sửa. Ô số chỉ nhận chữ số và một dấu thập phân, kiểm khoảng hợp lý.
   - **Nhập từ file (.xlsx)** theo file mẫu (kiểm mã mẫu `SILICOCARE-LAM-SANG-V5`, đọc linh hoạt: không dấu, hoa/thường,
     đơn vị, dấu phẩy); ô đọc không được thì báo theo từng trường. **Xuất file (.xlsx)** ghi form ra file mẫu.
     **Tải file mẫu**. Mọi việc đọc/ghi file làm trên máy.
2. **Ảnh X-quang** (không bắt buộc): kéo thả hoặc chọn; kiểm tra trên máy (PNG/JPEG, ≤ 10 MB, cạnh ngắn ≥ 256 px, cạnh dài
   ≤ 8000 px). Không có ô tick xác nhận: chú thích cho biết hệ thống tự nhận diện ảnh và từ chối ảnh không phải phim
   X-quang phổi (lúc bấm Chẩn đoán).
3. **Xác nhận và chẩn đoán:** "Phiếu thông tin chẩn đoán" như tờ khai giấy, bấm từng mục để sửa. Nếu tiểu sử trong form
   khác hồ sơ: hộp thoại liệt kê khác biệt, chọn "Cập nhật hồ sơ và chẩn đoán" hoặc "Chỉ dùng cho lần này".
   - Bấm **Chẩn đoán**: **dòng tiến độ** hiện từng bước với % (Kiểm tra và gửi dữ liệu → Nhận diện ảnh X-quang → Xử lý
     ảnh X-quang → Phân tích đặc trưng ảnh X-quang → Tổng hợp kết quả chẩn đoán; không ảnh thì 2 bước), mỗi bước trượt
     vào/ra theo chiều dọc. **Bước hiển thị là bước thật của server**: web gửi mã `X-Request-Id` cùng request chẩn đoán
     và hỏi `GET /api/predictions/progress/{id}` mỗi 0,5 giây. % bên trong một bước vẫn là ước lượng (model không báo
     thêm), chạy chậm dần tới 95% và không bao giờ sang bước sau trước khi server báo. Có kết quả thì các bước còn lại
     chạy nhanh lên 100% rồi mở trang kết quả. Trình duyệt hỏi lại nếu rời trang khi đang chạy; chờ tối đa 60 giây.
   - Lỗi: toast + lỗi theo từng ô (quay lại bước 1 nếu lỗi ở ô lâm sàng).
   - Ảnh không phải phim X-quang phổi (`NOT_CHEST_XRAY`, do mô hình tách phổi không thấy phổi): toast, **tự quay về bước
     Ảnh X-quang**, giữ ảnh kèm thông báo đỏ dưới ảnh, khoá "Tiếp tục" cho tới khi đổi ảnh.

**Kết quả, lịch sử — bệnh nhân**
- Trang kết quả như mục 3; nút **Xuất PDF**; lượt "Bị lỗi" có nút **Chạy lại chẩn đoán**.
- Lịch sử: bảng STT, Ngày khám, Tỷ lệ rủi ro, Nhãn, Phim X-quang, Thời gian tạo, Xem; lọc theo nhãn, có/không phim,
  khoảng ngày khám; phân trang 10 dòng.

**Hồ sơ, mật khẩu — mọi vai trò**
- Hồ sơ: họ tên và email **chỉ đọc**, SĐT, ngày sinh, giới tính; bệnh nhân có thêm mã BN và form tiểu sử (3 phần:
  thông tin cơ bản, nghề nghiệp, tiền sử). Chỉ sửa sau khi bấm "Chỉnh sửa".
- Đổi mật khẩu: mật khẩu hiện tại, mới, xác nhận; đổi xong phải đăng nhập lại.

**Tổng quan — quản trị viên** (dữ liệu `GET /api/admin/stats`, cửa sổ 30 ngày)
- 4 KPI: Tổng tài khoản (+ mới 30 ngày), Tổng lượt chẩn đoán (+ 30 ngày), Thời gian chẩn đoán (trung vị, 5% chậm nhất),
  Tỉ lệ chẩn đoán thành công (số lỗi / tổng).
- "Hiệu năng chẩn đoán theo ngày": cột chồng 7 ngày (thành công xanh, lỗi đỏ).
- "Tài khoản mới": 4 tài khoản gần nhất, bấm để mở đúng dòng trong Quản lý tài khoản (`?focus=<id>`).
- "Xu hướng hoạt động của người dùng theo từng mốc giờ trong ngày": cột = người dùng hoạt động, đường = lượt chẩn đoán,
  trung bình mỗi ngày trong 30 ngày.

**Quản lý tài khoản — quản trị viên** (`UserManagement`)
- Lọc theo vai trò, trạng thái (hoạt động / bị khoá / khoá tạm), khoảng ngày tạo, từ khoá; phân trang 10.
- Bảng: STT, Tài khoản (tên + email), SĐT ("-" nếu không có), Vai trò, Trạng thái, Ngày tạo, Đăng nhập gần nhất, Hành động.
- Thêm tài khoản bệnh nhân (modal có mật khẩu + xác nhận, nút hiện/ẩn mật khẩu); khoá / mở khoá; xoá. Dòng admin bị
  làm mờ, không thao tác được.
- Mọi thao tác qua **hộp thoại xác nhận** thống nhất ("Bạn có chắc chắn muốn … ?", xoá có "**Lưu ý:** Xóa xong không thể
  khôi phục lại được") và báo kết quả bằng **toast**.

## 6. Yêu cầu phi chức năng

| Nhóm | Yêu cầu | Cách đáp ứng |
|---|---|---|
| **Bảo mật phiên** | Giảm rủi ro lộ token | Access token chỉ trong bộ nhớ tab; refresh token trong `localStorage` để giữ đăng nhập. Tự làm mới khi gặp 401; các tab dùng chung một lần làm mới (**Web Locks API**) vì refresh token xoay vòng; đăng xuất ở một tab thì các tab khác cũng đăng xuất (sự kiện `storage`) |
| **Riêng tư** | Dữ liệu y tế không rời khỏi luồng cần thiết | File Excel và PDF xử lý trên máy; ảnh xem qua object URL có Bearer, thu hồi khi rời trang; admin không có màn hình dữ liệu y tế; không log dữ liệu nhập ra console |
| **Đúng dữ liệu** | Kiểm tra sớm, backend quyết định cuối | Kiểm tra giống backend (email, SĐT VN, mật khẩu, ngày, khoảng số, ảnh); hiện lỗi `fieldErrors` của backend đúng ô |
| **Khả dụng (UX)** | Ít nhập lại, rõ ràng | Tiểu sử điền sẵn; form 3 bước có thanh bước; nhập/xuất Excel; dòng tiến độ khi chờ; toast cho mọi thao tác; hộp thoại xác nhận thống nhất; trạng thái rỗng / đang tải / lỗi cho mọi trang |
| **Truy cập (a11y)** | Dùng được bằng bàn phím, trình đọc màn hình | Nhãn `aria-*`, `role="status"` cho thông báo động, biểu đồ có mô tả `aria-label` và tiêu điểm bàn phím; tương phản chữ ≥ 4.5:1; tôn trọng `prefers-reduced-motion` |
| **Responsive** | Máy tính, máy tính bảng, điện thoại | Breakpoint 1600 / 1200 / 960 / 760 / 440 px (`src/styles/responsive.css`); bảng toàn trang cột cố định, không cuộn ngang; dưới 760 px sidebar thành menu |
| **Hiệu năng** | Tải nhanh | Font PDF chỉ tải khi bấm "Xuất PDF"; ảnh PDF nén JPEG ≤ 1400 px; biểu đồ SVG nhẹ; biểu đồ vẽ theo kích thước thật (`ResizeObserver`) |
| **Nhất quán giao diện** | Một hệ thống thiết kế | Header toàn chiều rộng (logo trái, avatar phải), sidebar dưới header; cỡ chữ: tiêu đề trang 22px, tiêu đề thẻ/menu 16px, chữ thường 14px; màu chủ đạo teal `#087f77` |
| **Bảo trì** | Dễ sửa | Tách `app` (định tuyến) / `components` (giao diện) / `services` (API) / `utils` (logic thuần) / `constants` (dữ liệu tĩnh); TypeScript chặt; ESLint + Prettier |
| **Ngôn ngữ** | Tiếng Việt chuẩn mực | Dùng "chẩn đoán" (không "dự đoán"); không dùng "dương tính/âm tính" |

## 7. Cấu trúc thành phần (biểu đồ lớp)

Web không dùng lớp OOP; phần tương ứng "biểu đồ lớp" là **các tầng module và kiểu dữ liệu**.

### 7.1. Các tầng

```mermaid
classDiagram
  direction LR
  class Pages["src/app/* (định tuyến)"]
  class Components["components/* (giao diện)"]
  class Contexts["AuthContext (người dùng hiện tại)"]
  class Services["src/services/* (gọi API, PDF)"]
  class ApiClient["src/lib/apiClient.ts"]
  class Utils["src/utils/* (logic thuần)"]
  class Constants["src/constants/* (trường lâm sàng, nhãn, menu)"]
  class Backend["Backend REST :8080"]
  Pages --> Components
  Components --> Contexts
  Components --> Services
  Components --> Utils
  Components --> Constants
  Contexts --> Services
  Services --> ApiClient
  Services --> Utils
  ApiClient --> Backend
```

### 7.2. Service và kiểu dữ liệu

```mermaid
classDiagram
  class apiClient {
    +apiRequest(path, init) T
    +apiAllPages(path) T[]
    +apiBlob(path) Blob
    +refreshSession() bool
    +storeTokens() / clearTokens()
  }
  class authService { +login() +logout() +register() +getCurrentUser() +updateProfile() +changePassword() +forgotPassword() +verifyOtp() +resetPassword() }
  class predictionService { +create(input) +listMine() +get(id) +retry(id) +imageUrl(id) +remove(id) }
  class userService { +list() +recent(n) +create() +changeStatus(id, lock|unlock|delete) }
  class adminStatsService { +get() AdminStats }
  class dashboardService { +getOverview() }
  class reportService { +download(prediction, imageUrl) }
  class imageService { +prepare(file) LocalImage }
  class userMapper { +toUser(api) User +toApiProfile(input) }
  class User { id; code; name; email; phone; role; birthDate; gender; tieuSu; enabled; createdAt; lastLoginAt; lockedUntil }
  class Prediction { id; examDate; lamSang; image; status; errorCode; xacSuat; nguong; baoNguyCo; xacSuatLamSang; nguongLamSang; xacSuatAnh; chuYVung; canhBao }
  class ClinicalField { key; label; kind so|chu|muc; options; parent; required; open; min; max }
  authService --> apiClient
  predictionService --> apiClient
  userService --> apiClient
  adminStatsService --> apiClient
  dashboardService --> predictionService
  authService --> userMapper
  userService --> userMapper
  userMapper --> User
  predictionService --> Prediction
  reportService --> Prediction
  reportService ..> ClinicalField
```

### 7.3. Cây component chính

```
MainLayout ─ Header (logo, avatar menu: Hồ sơ, Đổi mật khẩu, Đăng xuất) ─ Sidebar (menu theo vai trò, TieuSuReminder)
├── DashboardOverview
│   ├── (patient) PatientKpis/KpiCards, LatestResultCard, ResultDistribution, RecentPredictions, ResultGuide, ProfileSetupDialog
│   └── (admin)   AdminKpis/KpiCards, DailyPredictionsChart, RecentAccounts, HourlyActivityChart
├── PredictionWorkspace ─ StepProgress, ClinicalImport, ClinicalFields/ClinicalSection, XrayUpload,
│                         ClinicalSummary (phiếu xác nhận), DiagnosisProgress, Modal (khác biệt tiểu sử)
├── PredictionResult ─ XrayViewer, ClinicalSummary, nút Xuất PDF / Chạy lại
├── PredictionHistory ─ HistoryFilters, HistoryTable, Pagination
├── ProfileOverview ─ TieuSuForm · ChangePasswordPage
└── UserManagement ─ UserFilters, UserTable, AccountForm (Modal), ConfirmDialog
common/: Button, Input, Dropdown, DatePicker, Modal (drawer có hiệu ứng trượt), ConfirmDialog, Toast, Card, Table,
         Pagination, Badge, Feedback, Loading, PageHeader, FormSection, Brand
```

## 8. Biểu đồ tuần tự phía client

### 8.1. Khôi phục phiên và tự làm mới token

```mermaid
sequenceDiagram
  actor U as Người dùng
  participant L as MainLayout / AuthContext
  participant A as apiClient
  participant LS as localStorage
  participant B as Backend
  U->>L: mở trang trong workspace
  L->>A: getCurrentUser()
  A->>LS: có refresh token?
  alt không có
    L-->>U: chuyển tới /login
  else có
    A->>A: navigator.locks.request (một tab làm mới tại một thời điểm)
    A->>B: POST /api/auth/refresh
    B-->>A: access + refresh mới
    A->>LS: lưu refresh mới (access chỉ giữ trong bộ nhớ)
    A-->>L: user
    L-->>U: hiện trang (nếu vai trò được phép)
  end
  Note over A,B: Gọi API gặp 401 → làm mới một lần rồi gửi lại; thất bại → đăng xuất
```

### 8.2. Tạo lượt chẩn đoán

```mermaid
sequenceDiagram
  actor U as Bệnh nhân
  participant W as PredictionWorkspace
  participant P as DiagnosisProgress
  participant S as predictionService
  participant B as Backend
  U->>W: điền form (tiểu sử điền sẵn), chọn ảnh, bấm Chẩn đoán
  W->>W: kiểm tra form + so tiểu sử với hồ sơ
  opt tiểu sử khác hồ sơ
    W-->>U: hộp thoại khác biệt
    U->>W: Cập nhật hồ sơ và chẩn đoán / Chỉ dùng cho lần này
  end
  W->>P: bắt đầu (requestId mới)
  W->>S: create({examDate, lamSang, image}, requestId)
  S->>B: POST /api/predictions (multipart, header X-Request-Id, chờ tối đa 60 s)
  loop mỗi 0,5 giây khi đang chờ
    P->>B: GET /api/predictions/progress/{requestId}
    B-->>P: {stage: received | check | ocr | features | scoring}
  end
  alt 201
    B-->>S: PredictionResponse
    S-->>W: id
    W->>P: done → các bước còn lại lên 100% nhanh
    P-->>W: onFinished
    W-->>U: chuyển tới /prediction/{id}
  else NOT_CHEST_XRAY (ảnh không phải phim X-quang phổi)
    B-->>S: 400 {code: NOT_CHEST_XRAY}
    W-->>U: toast + quay về bước Ảnh X-quang, thông báo dưới ảnh, chờ đổi ảnh
  else lỗi khác
    B-->>S: {code, message, fieldErrors}
    W-->>U: toast + lỗi theo ô (lỗi lâm sàng → quay về bước 1)
  end
```

### 8.3. Nhập form từ file Excel

```mermaid
sequenceDiagram
  actor U as Bệnh nhân
  participant I as ClinicalImport
  participant R as clinicalImport (utils)
  participant W as PredictionWorkspace
  U->>I: chọn file .xlsx (≤ 2 MB)
  I->>R: readClinicalFile(file) — đọc trên trình duyệt
  R->>R: kiểm mã mẫu, tiêu đề, danh sách dòng
  alt không phải file mẫu
    R-->>U: thông báo lỗi, không đổi form
  else đúng mẫu
    R-->>W: draft + danh sách ô không đọc được
    W->>W: giữ tiểu sử hồ sơ nếu ô trong file trống; giới tính/năm sinh luôn theo hồ sơ
    W-->>U: form đã điền, ô lỗi được đánh dấu
  end
```

### 8.4. Xuất phiếu kết quả PDF

```mermaid
sequenceDiagram
  actor U as Bệnh nhân
  participant R as PredictionResult
  participant P as reportService
  participant F as /fonts (tĩnh)
  U->>R: bấm Xuất PDF
  R->>P: download(prediction, imageUrl)
  P->>F: tải Be Vietnam Pro (lần đầu)
  P->>P: dựng trang A4: I–IV, phim (nén JPEG), VI lâm sàng + bảng 6 vùng, header/footer
  P-->>U: tải file SilicoCare-<mã BN>-<ngày khám>.pdf
```

### 8.5. Quản trị viên khoá tài khoản

```mermaid
sequenceDiagram
  actor A as Quản trị viên
  participant M as UserManagement
  participant D as ConfirmDialog
  participant S as userService
  participant B as Backend
  A->>M: bấm "Khoá" trên một dòng
  M->>D: mở hộp thoại "Bạn có chắc chắn muốn khoá <tài khoản>?"
  A->>D: xác nhận
  D->>S: changeStatus(id, "lock")
  S->>B: PATCH /api/users/{id}/status {enabled:false}
  B-->>S: AccountResponse
  S-->>M: cập nhật dòng
  M-->>A: toast "Đã khoá tài khoản …"
```

## 9. Dữ liệu phía client

- **Kiểu dữ liệu:** `src/types/user.ts` (`User`, `Role = patient | admin`, `TieuSu`), `src/types/prediction.ts`
  (`Prediction`, `PredictionInput`, `PredictionOutcome = Co | Khong | FAILED`). `userMapper.ts` đổi giữa dạng backend
  (`USER/ADMIN`, `MALE/FEMALE/OTHER`, `fullName`) và dạng web.
- **Trường lâm sàng** (`src/constants/clinicalFields.ts`, khớp `/schema` của mô hình PG-noctx): **115 trường, 8 nhóm**

  | Nhóm | Số trường | Thuộc |
  |---|---|---|
  | Hành chính (giới tính, năm sinh) | 2 | Tiểu sử (lấy theo hồ sơ, khoá) |
  | Nghề nghiệp & phơi nhiễm | 9 | Tiểu sử |
  | Hút thuốc & tiền sử | 6 | Tiểu sử |
  | Hôn nhân, việc làm & bảo hộ lao động | 10 | Lần khám |
  | Thể trạng & sinh hiệu | 6 | Lần khám |
  | Triệu chứng & tiền sử | 28 | Lần khám |
  | Chức năng hô hấp | 2 | Lần khám |
  | Khám lâm sàng (gồm dấu hiệu theo 6 vùng phổi) | 52 | Lần khám |

  Mỗi trường có `kind` (`so` số, `chu` chữ, `muc` lựa chọn), mã giá trị không dấu gửi đi (VD `Co`, `Khong`), khoảng hợp
  lý (`min`/`max`, đề xuất trong `RANGES`, chờ nhóm ML xác nhận), câu hỏi phụ (`parent`), câu bắt buộc (`required`), ô
  chữ tự nhập cho cột danh mục (`open`). Cột mô hình tự tính (`bmi`, `fev1_fvc`, `*_lv`) không phải trường.
- **Lưu trên trình duyệt:** `localStorage` — refresh token; `sessionStorage` — "Để sau" của drawer tiểu sử; bộ nhớ tab —
  access token, người dùng hiện tại. Không lưu dữ liệu lâm sàng hay ảnh.
- **File tĩnh:** `public/templates/mau-thong-tin-lam-sang.xlsx` (dựng lại bằng `npm run template:clinical` khi đổi
  trường, nhớ tăng `TEMPLATE_MARKER`), `public/fonts/BeVietnamPro-*.ttf`.

## 10. Kiến trúc và môi trường triển khai

### 10.1. Vị trí trong hệ thống

```
Trình duyệt ── Next.js (:3000, dev) ── REST JSON / multipart + Bearer JWT ──► Backend Spring Boot (:8080)
   │                                                                          (DB, ảnh, service AI phía sau)
   └─ xử lý tại chỗ: kiểm tra ảnh, đọc/ghi Excel, tạo PDF
```

Trang được render phía client (component `"use client"`) vì dữ liệu cần token; Next.js chủ yếu lo định tuyến, đóng
gói và tối ưu tài nguyên. Web không gọi thẳng service AI.

### 10.2. Cấu trúc thư mục

```
sillicosis-web/
├── package.json                 Script: dev, build, start, lint, format, test:e2e, template:clinical
├── .env.example                 NEXT_PUBLIC_API_URL + tài khoản test E2E
├── AGENTS.md / CLAUDE.md        Next.js 16 khác bản cũ: đọc docs trong node_modules/next
├── docs/                        overview_FE.md (file này), architecture.md, testing.md
├── scripts/build-clinical-template.mts   Dựng file mẫu .xlsx từ clinicalFields
├── public/                      templates/ (file mẫu), fonts/ (Be Vietnam Pro, OFL)
├── src/
│   ├── app/                     Định tuyến: login, register, forgot-password; (workspace)/ dashboard, prediction,
│   │                            prediction/[id], history, history/[id], profile, change-password, admin/users
│   ├── lib/apiClient.ts         ★ fetch + Bearer + làm mới phiên + chuẩn hoá lỗi + timeout
│   ├── contexts/AuthContext.tsx Người dùng hiện tại, đồng bộ giữa các tab
│   ├── services/                auth, user, userMapper, prediction, image, dashboard, adminStats, report (PDF)
│   ├── constants/               clinicalFields ★, clinicalTemplate, navigation, app (nhãn, lỗi), resultGuide
│   ├── utils/                   clinicalForm, clinicalImport, clinicalExport, predictionDisplay, tieuSu, validation, format, wrapText
│   ├── hooks/                   useAsync, useImageUrl
│   ├── types/                   user.ts, prediction.ts
│   └── styles/                  base, layout, workspace, auth, screens, responsive
├── components/                  common/, layout/, auth/, dashboard/ (+ admin/), prediction/, profile/, admin/
└── tests/                       unit.spec.ts, clinicalImport.spec.ts, live.spec.ts (Playwright)
```

### 10.3. Cài đặt và chạy

Yêu cầu: **Node.js ≥ 20**, npm; backend đang chạy (xem tài liệu backend).

```powershell
cd sillicosis-web
npm ci
copy .env.example .env.local      # NEXT_PUBLIC_API_URL=http://localhost:8080
npm run dev                       # http://localhost:3000
```

- Đổi `NEXT_PUBLIC_API_URL` thì khởi động lại `npm run dev`. Web chạy ở origin khác `localhost:3000` thì thêm origin đó
  vào CORS của backend.
- Dev server đôi khi giữ bản cũ trên tab đã mở: tải lại hẳn trang (**Ctrl + F5**).
- **Bản production:** `npm run build` → `npm run start`.
- **Docker (đã chạy thử 08/12/2026):** `Dockerfile` build Next.js ở chế độ `standalone` (image ~340 MB). Toàn hệ thống
  chạy bằng `silicosis-backend/deploy/docker-compose.yml`: Nginx phục vụ web và `/api` trên cùng một địa chỉ
  (`NEXT_PUBLIC_API_URL=/`). `NEXT_PUBLIC_*` gắn vào bundle lúc build; `NEXT_PUBLIC_PREDICTION_TIMEOUT_MS` phải lớn hơn
  `PREDICT_TIMEOUT` của backend.

## 11. Thử nghiệm và đánh giá

| Lệnh | Kiểm tra |
|---|---|
| `npm run lint` | ESLint (quy tắc Next.js, React hooks) |
| `npx tsc --noEmit` | Kiểu TypeScript |
| `npm run build` | Build production |
| `npx playwright test tests/unit.spec.ts tests/clinicalImport.spec.ts` | Test không cần backend |
| `npm run test:e2e` | Toàn bộ, gồm `live.spec.ts` (cần backend thật + tài khoản test trong `.env.local`) |

| File | Số test | Nội dung |
|---|---|---|
| `tests/unit.spec.ts` | 15 | Bước tiến độ theo server; ngày hợp lệ/năm nhuận; SĐT VN; câu bắt buộc chỉ báo sau khi "Tiếp tục"; form gửi mã không dấu, số, chỉ câu phụ đang hiện; chuỗi câu phụ; lựa chọn mở; nhãn theo mô hình; ngắt dòng PDF; % và cảnh báo; 3 điểm khi có phim; nhận xét/tư vấn; ô số và khoảng; tiểu sử điền sẵn và liệt kê khác biệt; bảng lịch sử |
| `tests/clinicalImport.spec.ts` | 9 | File mẫu đúng thứ tự trường; đọc linh hoạt (dấu, hoa/thường, đơn vị, dấu phẩy); báo ô lỗi; chỉ nhận file mẫu; câu phụ; ô tiền sử tự do; xuất file rồi nhập lại ra đúng form |
| `tests/live.spec.ts` | 4 | Admin chỉ thấy tài khoản và tổng quan, không thấy lượt chẩn đoán; từ chối ảnh quá nhỏ; chẩn đoán chỉ lâm sàng có câu phụ; gửi ảnh + lâm sàng, xem kết quả và lịch sử |

**Kết quả gần nhất (02/12/2026):** lint sạch, TypeScript sạch, `unit.spec` + `clinicalImport.spec` **24/24 đạt**.
`live.spec.ts` chưa chạy lại; bài gửi ảnh tổng hợp sẽ nhận `NOT_CHEST_XRAY` khi service AI bật nhận diện ảnh.
Chạy lại trước khi đưa số liệu vào báo cáo. Kiểm thử giao diện thủ công (chụp màn hình bằng Playwright với API giả) đã
dùng cho các màn hình Tổng quan admin, Quản lý tài khoản, Lịch sử, Chẩn đoán mới và PDF.

> Chỉ dùng **dữ liệu giả** trong test và ảnh chụp màn hình đưa vào báo cáo.

## 12. Hạn chế và hướng phát triển

**Hạn chế:**
- Nhận diện ảnh chỉ phân biệt có/không có phổi (do service AI làm); phim nghiêng hay phim kém chất lượng vẫn dựa vào
  việc người dùng chọn đúng ảnh (đã bỏ ô tick xác nhận; chú thích ở bước ảnh nêu rõ yêu cầu).
- Bước tiến độ là thật nhưng % bên trong từng bước là ước lượng (model không báo tiến độ chi tiết).
- Họ tên và email chỉ khoá trên giao diện; API vẫn cho sửa.
- Refresh token lưu trong `localStorage` (đổi lại để giữ đăng nhập giữa các lần mở trình duyệt); nhạy cảm với XSS.
- Chưa có nút xoá lượt chẩn đoán trên giao diện (API đã có).
- Chưa có đa ngôn ngữ; chưa có chế độ tối.
- Khoảng giá trị ô số và nội dung "Hiểu về kết quả" chờ chuyên môn duyệt; vị trí giải phẫu của "vùng 1–6" chưa xác định.

**Hướng phát triển:**
- Kiểm tra sơ bộ ảnh ngay khi chọn (gọi bước nhận diện riêng) thay vì đợi lúc bấm Chẩn đoán.
- Tiến độ chi tiết hơn (% thật trong từng bước) nếu model báo được; hoặc SSE/WebSocket thay cho hỏi định kỳ.
- Refresh token trong cookie `HttpOnly`, `SameSite`; Content Security Policy.
- App React Native dùng chung `services`/`constants`; PWA cho điện thoại.
- Màn hình cho vai trò bác sĩ; so sánh các lượt theo thời gian (biểu đồ xu hướng của bệnh nhân).
- Kiểm thử trực quan tự động (visual regression) và kiểm thử truy cập (axe).

## 13. Quy ước khi đóng góp

- Không gọi `fetch` trong component; thêm API mới vào `src/services/*`.
- Đổi trường lâm sàng phải khớp 3 nơi: `predict/ml/pg/MO_TA_API.md`, `/schema` của service AI, `clinicalFields.ts`;
  sau đó dựng lại file mẫu (`npm run template:clinical`, tăng `TEMPLATE_MARKER`).
- Nhãn kết quả chỉ có "Có nguy cơ", "Nguy cơ thấp", "Bị lỗi"; dùng "chẩn đoán", không "dự đoán".
- Thao tác thay đổi dữ liệu dùng `ConfirmDialog` + toast; bảng toàn trang có cột STT, cột cố định, không cuộn ngang.
- Chạy `npm run lint`, `npx tsc --noEmit` và test unit trước khi gửi code; định dạng bằng `npm run format`.
- Không đưa dữ liệu bệnh nhân thật vào test, fixture hay ảnh chụp màn hình.

## 14. Tài liệu tham khảo

1. Next.js Documentation (App Router) — <https://nextjs.org/docs>
2. React Documentation — <https://react.dev/>
3. TypeScript Handbook — <https://www.typescriptlang.org/docs/>
4. Tailwind CSS — <https://tailwindcss.com/docs>
5. jsPDF — <https://github.com/parallax/jsPDF>
6. read-excel-file — <https://gitlab.com/catamphetamine/read-excel-file>; fflate — <https://github.com/101arrowz/fflate>
7. Playwright — <https://playwright.dev/>
8. MDN Web Docs: Fetch API, Web Locks API, Web Storage, `<dialog>` — <https://developer.mozilla.org/>
9. WCAG 2.2 (W3C) — <https://www.w3.org/TR/WCAG22/>
10. OWASP Cheat Sheet: HTML5 Security, Session Management — <https://cheatsheetseries.owasp.org/>
11. Lucide Icons — <https://lucide.dev/>; Be Vietnam Pro (Google Fonts, SIL OFL) — <https://fonts.google.com/specimen/Be+Vietnam+Pro>

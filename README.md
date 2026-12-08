# 🫁 SilicoCare — Web

<p align="center">
  <img src="https://img.shields.io/badge/version-1.0.0-blue.svg" alt="Version" />
  <img src="https://img.shields.io/badge/Next.js-16-000000?logo=nextdotjs&logoColor=white" alt="Next.js" />
  <img src="https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black" alt="React" />
  <img src="https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Tailwind%20CSS-4-06B6D4?logo=tailwindcss&logoColor=white" alt="Tailwind CSS" />
  <img src="https://img.shields.io/badge/Playwright-tested-2EAD33?logo=playwright&logoColor=white" alt="Playwright" />
  <img src="https://img.shields.io/badge/Docker-ready-2496ED?logo=docker&logoColor=white" alt="Docker" />
</p>

> Hệ thống hỗ trợ sàng lọc **bệnh bụi phổi silic** (đồ án tốt nghiệp) — **Phần giao diện web**: bệnh nhân nhập thông tin
> lâm sàng và phim X-quang ngực qua biểu mẫu 3 bước, theo dõi tiến độ chẩn đoán theo thời gian thực, xem kết quả, lịch sử
> và xuất phiếu kết quả PDF; quản trị viên xem thống kê hệ thống và quản lý tài khoản.

> ⚠️ **Công cụ sàng lọc thử nghiệm, không thay thế chẩn đoán của bác sĩ.**

---

## 📖 1. Giới thiệu dự án (Overview)

Bệnh bụi phổi silic là bệnh nghề nghiệp tiến triển âm thầm, cần khám định kỳ và đọc phim X-quang chuyên khoa để phát hiện
sớm. **SilicoCare** giúp người lao động và cơ sở y tế sàng lọc nhanh bằng mô hình AI kết hợp phim X-quang và thông tin
lâm sàng.

Phần web (repo này) đảm nhận:
* **Nhập liệu thuận tiện:** biểu mẫu 115 trường lâm sàng theo 8 nhóm, tự điền phần tiểu sử từ hồ sơ, nhập/xuất từ file
  Excel mẫu, câu hỏi phụ chỉ hiện khi cần.
* **Trải nghiệm chẩn đoán rõ ràng:** dòng tiến độ hiển thị **đúng bước mô hình đang chạy**, kết quả có nhãn, tỷ lệ rủi ro,
  ý nghĩa từng thông số và lời tư vấn.
* **Tôn trọng quyền riêng tư:** quản trị viên không có màn hình nào chứa dữ liệu y tế; file Excel và phiếu PDF được xử lý
  ngay trên trình duyệt.

Backend (REST API) và service AI nằm ở repo [silicosis-backend](https://github.com/Hnim2910/silicosis-backend).

---

## ✨ 2. Tính năng chính (Key Features)

* 🔐 **Xác thực & phiên đăng nhập:** đăng ký, đăng nhập bằng email hoặc SĐT, quên mật khẩu bằng OTP 6 số qua email;
  access token chỉ giữ trong bộ nhớ, tự làm mới phiên khi hết hạn, đồng bộ đăng xuất giữa các tab.
* 🩺 **Chẩn đoán mới 3 bước:** *Thông tin lâm sàng → Ảnh X-quang → Xác nhận và chẩn đoán*; phiếu xác nhận như tờ khai
  giấy, báo khác biệt giữa tiểu sử trong form và hồ sơ.
* 📥 **Nhập / xuất Excel:** đọc file mẫu `.xlsx` linh hoạt (không dấu, đơn vị, dấu phẩy thập phân), báo lỗi theo từng ô;
  xuất form ra đúng file mẫu.
* ⏱️ **Tiến độ thời gian thực:** hiển thị bước thật của server (nhận diện ảnh, xử lý ảnh, đặc trưng ảnh, tổng hợp kết
  quả) kèm %, hiệu ứng chuyển bước mượt.
* 🖼️ **Kiểm tra ảnh:** định dạng, dung lượng, kích thước ngay trên máy; ảnh không phải phim X-quang phổi bị từ chối thì
  tự quay về bước chọn ảnh kèm thông báo.
* 📄 **Phiếu kết quả PDF:** khổ A4, chữ vector tiếng Việt (font Be Vietnam Pro nhúng), in đủ mọi trường lâm sàng và bảng
  dấu hiệu 6 vùng phổi.
* 📊 **Tổng quan trực quan:** bệnh nhân xem KPI, kết quả gần nhất, phân bố kết quả; quản trị viên xem KPI hệ thống, biểu
  đồ hiệu năng 7 ngày và hoạt động theo giờ (SVG tự vẽ, tooltip theo con trỏ).
* 👥 **Quản lý tài khoản (Admin):** lọc theo vai trò, trạng thái, ngày tạo, tìm kiếm; thêm bệnh nhân, khoá/mở khoá, xoá;
  hộp thoại xác nhận và thông báo toast thống nhất.

---

## 🛠️ 3. Công nghệ sử dụng (Tech Stack)

| Hạng mục | Công nghệ |
| --- | --- |
| **Ngôn ngữ lập trình** | TypeScript 5 |
| **Framework** | Next.js 16 (App Router + Turbopack) & React 19 |
| **Giao diện** | Tailwind CSS 4 + CSS theo màn hình, lucide-react (icon) |
| **Biểu đồ** | SVG tự vẽ (không thêm thư viện) |
| **Gọi API** | `fetch` bọc trong `apiClient` (Bearer, tự làm mới phiên, Web Locks, timeout) |
| **Xuất PDF** | jsPDF + font Be Vietnam Pro (SIL OFL) |
| **Excel** | read-excel-file (đọc), fflate (ghi lại file mẫu), exceljs (dựng file mẫu) |
| **Kiểm thử** | Playwright, ESLint 9, Prettier 3 |
| **DevOps** | Docker (Next.js standalone), Nginx reverse proxy (repo backend) |

---

## 📂 4. Cấu trúc thư mục (Project Structure)

```text
sillicosis-web/
├── src/
│   ├── app/                        # Định tuyến (App Router)
│   │   ├── login/, register/, forgot-password/   # Trang công khai
│   │   └── (workspace)/            # Layout chính: dashboard, prediction, history, profile, admin/users
│   ├── lib/apiClient.ts            # Gọi API: token, làm mới phiên, lỗi, timeout
│   ├── contexts/AuthContext.tsx    # Người dùng đang đăng nhập
│   ├── services/                   # auth, user, prediction, adminStats, report (PDF), image...
│   ├── constants/                  # 115 trường lâm sàng, menu theo vai trò, nhãn, thông báo
│   ├── utils/                      # Form lâm sàng, nhập/xuất Excel, hiển thị kết quả, bước tiến độ...
│   └── styles/                     # CSS base, layout, màn hình, responsive
├── components/                     # common/, layout/, auth/, dashboard/, prediction/, profile/, admin/
├── public/                         # File mẫu lâm sàng .xlsx, font PDF
├── tests/                          # Playwright: unit, nhập Excel, kiểm thử với backend thật
├── docs/                           # overview_FE.md, architecture.md, testing.md
├── Dockerfile
└── .env.example
```

---

## ✅ 5. Yêu cầu hệ thống (Prerequisites)

### 🐳 Chạy bằng Docker (Khuyên dùng)
* **Docker Engine** 24+ và **Docker Compose** v2+
* Repo [silicosis-backend](https://github.com/Hnim2910/silicosis-backend) đặt cạnh repo này (file compose nằm bên đó)

### 💻 Chạy thủ công trên máy (Development)
* **Node.js** 20+ (kèm npm)
* Backend `silicosis-backend` đang chạy (mặc định `http://localhost:8080`)
* **Google Chrome** (Playwright dùng để chạy test)

---

## 🚀 6. Hướng dẫn Cài đặt & Khởi chạy (Getting Started)

### 🐳 Cách 1 — Chạy bằng Docker Compose (Khuyên dùng cho Production/Demo)

Web được build cùng backend, service AI, PostgreSQL và Nginx bằng file compose của repo backend. Nginx là cổng vào duy
nhất tại cổng `80`: web và API cùng một địa chỉ nên không cần CORS.

1. **Clone hai repo cạnh nhau:**
   ```bash
   git clone https://github.com/Hnim2910/silicosis-backend.git
   git clone https://github.com/Hnim2910/sillicosis-web.git
   ```

2. **Làm theo mục 6 — Cách 1** trong README của `silicosis-backend` (chép trọng số mô hình, điền `deploy/.env`), rồi:
   ```bash
   cd silicosis-backend/deploy
   docker compose up -d --build
   ```

3. **Truy cập ứng dụng:** **`http://localhost`**

*Build riêng image web:*
```bash
docker build -t silicocare-web --build-arg NEXT_PUBLIC_API_URL=/ .
```
`NEXT_PUBLIC_*` được gắn vào bundle **lúc build**: đổi địa chỉ API hay thời gian chờ thì phải build lại.

---

### 💻 Cách 2 — Chạy cục bộ phục vụ phát triển (Local Development)

```bash
npm ci
cp .env.example .env.local      # NEXT_PUBLIC_API_URL=http://localhost:8080
npm run dev                     # http://localhost:3000
```

**Các lệnh hay dùng:**
```bash
npm run lint && npx tsc --noEmit                                   # kiểm tra code, kiểu
npx playwright test tests/unit.spec.ts tests/clinicalImport.spec.ts   # test không cần backend
npm run build && npm run test:e2e                                  # toàn bộ test (xem docs/testing.md)
npm run template:clinical                                          # dựng lại file mẫu Excel khi đổi trường
```

**Tài khoản:** quản trị viên được tạo từ `ADMIN_EMAIL` / `ADMIN_PASSWORD` của backend; bệnh nhân tự đăng ký tại
`/register` hoặc được admin tạo. Mật khẩu 8–72 ký tự gồm chữ hoa, chữ thường, chữ số và ký tự đặc biệt.

---

## ⚙️ 7. Cấu hình Môi trường (Environment Variables)

Dev: file `.env.local` (mẫu `.env.example`). Docker: build arg trong `silicosis-backend/deploy/docker-compose.yml`.

| Nhóm cấu hình | Tên biến | Mô tả | Giá trị mặc định |
| --- | --- | --- | --- |
| **Kết nối backend** | `NEXT_PUBLIC_API_URL` | Địa chỉ backend; `/` = cùng địa chỉ với web (qua Nginx) | `http://localhost:8080` (Docker: `/`) |
| **Chẩn đoán** | `NEXT_PUBLIC_PREDICTION_TIMEOUT_MS` | Thời gian trình duyệt chờ một lượt (ms), lớn hơn `PREDICT_TIMEOUT` của backend | `60000` (Docker: `105000`) |
| **Kiểm thử E2E** | `E2E_ADMIN_EMAIL` / `E2E_ADMIN_PASSWORD` | Tài khoản admin để test (không dùng tài khoản thật) | — |
| | `E2E_PATIENT_EMAIL` / `E2E_PATIENT_PASSWORD` | Tài khoản bệnh nhân để test | — |
| | `E2E_WRITE` | `1` = cho phép test tạo rồi xoá dữ liệu thật | — |

---

## 🔌 8. Các màn hình chính (Core Screens)

| Đường dẫn | Màn hình | Vai trò |
| --- | --- | --- |
| `/login`, `/register`, `/forgot-password` | Đăng nhập, đăng ký, quên mật khẩu (OTP) | Khách |
| `/dashboard` | Tổng quan (KPI, kết quả gần nhất / thống kê hệ thống) | Bệnh nhân, Admin |
| `/prediction` | Chẩn đoán mới 3 bước, tiến độ thời gian thực | Bệnh nhân |
| `/prediction/[id]`, `/history/[id]` | Kết quả chẩn đoán, phim X-quang, xuất PDF, chạy lại lượt lỗi | Bệnh nhân |
| `/history` | Lịch sử chẩn đoán (lọc theo nhãn, có phim, ngày khám) | Bệnh nhân |
| `/profile`, `/change-password` | Hồ sơ cá nhân và tiểu sử, đổi mật khẩu | Bệnh nhân, Admin |
| `/admin/users` | Quản lý tài khoản | Admin |

Chi tiết từng màn hình, luồng và sơ đồ: [docs/overview_FE.md](docs/overview_FE.md).

---

## 🤝 9. Quy ước đóng góp phát triển (Contributing)

1. **Tách tầng rõ ràng:** component không gọi `fetch` trực tiếp, mọi lời gọi API đi qua `src/services/*` →
   `src/lib/apiClient.ts`; logic thuần đặt trong `src/utils/` để dễ test.
2. **Trường lâm sàng:** đổi trường phải khớp 3 nơi — `MO_TA_API.md` của mô hình, `/schema` của service AI và
   `src/constants/clinicalFields.ts`; sau đó dựng lại file mẫu (`npm run template:clinical`, tăng `TEMPLATE_MARKER`).
3. **Ngôn ngữ & giao diện:** dùng "chẩn đoán" (không "dự đoán"), chỉ 3 nhãn "Có nguy cơ" / "Nguy cơ thấp" / "Bị lỗi";
   thao tác thay đổi dữ liệu dùng hộp thoại xác nhận + toast.
4. **Commit Code:** chạy `npm run lint`, `npx tsc --noEmit` và test unit trước khi gửi; không đưa dữ liệu bệnh nhân thật
   vào test hay ảnh chụp màn hình.

---

## 📜 10. Giấy phép (License)

Dự án là **đồ án tốt nghiệp**, hiện chưa công bố giấy phép mã nguồn mở. Font Be Vietnam Pro phân phối theo giấy phép
SIL Open Font License (`public/fonts/OFL.txt`).

---

## 👩‍💻 11. Thành viên dự án & Người hướng dẫn (Team & Mentors)

* **Nhóm đồ án:** `<Tên nhóm / mã nhóm>`
* **Thành viên:** Đỗ Trung Quân — Backend, Frontend · `<Thành viên khác — vai trò>`
* **Email liên hệ:** `<email liên hệ>`
* **Giảng viên hướng dẫn:** `<Họ tên giảng viên — đơn vị>`

---

<p align="center"><i>🫁 SilicoCare — Hỗ trợ sàng lọc sớm bệnh bụi phổi silic cho người lao động.</i></p>

## v0.2.1 — realtime and administration source patch

See [docs/REALTIME-V021.md](docs/REALTIME-V021.md) for installation, acceptance and limitations.

# NMS Frontend v0.2.0

Giao diện Web cho đồ án “Nghiên cứu và xây dựng hệ thống giám sát, phân tích và cảnh báo hạ tầng mạng doanh nghiệp ứng dụng công nghệ Web và điện toán đám mây”. Tương thích API Backend v0.2.0 và Collector v0.3.0 (Managed Mode). Dữ liệu hiển thị lấy từ Backend, không có mock/demo data trong ứng dụng.

## Bắt đầu trên WSL Ubuntu

1. Đảm bảo Backend v0.2.0 và Collector v0.3.0 Local đã chạy. `curl http://localhost:9000/api/v1/health` phải trả version 0.2.0.
2. Trong repo Frontend, tạo branch `git switch -c feat/frontend-dashboard` sau khi commit các thay đổi cần giữ. Giải nén ZIP vào thư mục tạm rồi copy toàn bộ nội dung (kể cả dotfile) vào repo. Giữ nguyên `.git`, `.env.local` và `.vercel` của bạn. Không xóa database hay cấu hình Backend.
3. Nếu chưa có `.env.local`: `cp .env.example .env.local`. Nếu đã có, chỉnh URL Local như bên dưới. Không đặt bí mật trong biến `NEXT_PUBLIC_*`.

```dotenv
NEXT_PUBLIC_API_URL=http://localhost:9000/api/v1
```

```bash
node -v # Node 22.x như project gốc
yarn install --frozen-lockfile
yarn test
yarn lint
yarn build
yarn typecheck
yarn dev
```

Mở http://localhost:3000. Đăng nhập bằng tài khoản Admin của **Backend Local**, không phải key Collector. Backend Local cần cho phép CORS `http://localhost:3000`. Không dùng Vercel production URL để phát triển Local. Nếu cổng 3000 bận, dừng tiến trình cũ hoặc cập nhật CORS cho cổng thực tế.

## Các màn hình

| Route | Chức năng |
|---|---|
| `/login` | Đăng nhập JWT, hiển thị lỗi, bảo vệ phiên |
| `/dashboard` | Tổng thiết bị, tình trạng hạ tầng, Collector online, incident hoạt động, CPU/RAM, bảng thiết bị |
| `/devices` | Lọc, tìm kiếm, thêm/sửa, gán Collector, bật/tắt, archive, restore |
| `/devices/[id]` | ICMP/SNMP, CPU/RAM/RTT/loss, uptime, interfaces, biểu đồ 30–500 mẫu, incident |
| `/collectors` | Đăng ký, chỉnh polling, bật/tắt, trạng thái, cấp/rotate API key, danh sách thiết bị phân công |
| `/analytics` | Theo thiết bị, 1h/6h/24h/7d/30d, average/min/max/count, tỷ lệ khả dụng theo mẫu, CSV bucket |
| `/alerts` | Lọc theo trạng thái/thiết bị, phân trang, acknowledge, nguyên nhân đóng |
| `/settings` | Ngưỡng cảnh báo toàn hệ thống, Health Check, thông tin tài khoản |

## Kiến trúc thư mục

```text
app/                         # Next.js App Router (giữ thư mục app ở root)
  (workspace)/               # Các route yêu cầu đăng nhập, dùng chung sidebar
  login/
  layout.tsx
  globals.css                # Chỉ import Tailwind
components/                  # UI primitives, SVG charts, workspace shell
features/                    # Màn hình/logic theo nghiệp vụ
lib/
  types.ts                   # Kiểu API v0.2.0
  api.ts                     # Fetch JSON, timeout, JWT, lỗi HTTP
  auth.tsx                   # AuthProvider, login, /auth/me, 401, logout
  use-resource.ts             # Polling có hủy request, không chồng vòng, dừng khi tab ẩn
  format.ts                  # Đơn vị, thời gian GMT+7, null, trạng thái
public/                      # Tài nguyên tĩnh gốc
test/                        # Node test runner, không thêm dependency
```

### Quyết định kỹ thuật

- Giữ nguyên các phiên bản Next.js, React, Tailwind, TypeScript, ESLint và `yarn.lock` trong ZIP gốc; chỉ đổi version app và thêm scripts. Không thêm Axios, Recharts, TanStack Query hay shadcn/ui nhằm giảm rủi ro cài đặt. UI primitive và biểu đồ SVG dùng chung, toàn bộ styling bằng Tailwind utilities (style inline chỉ cho giá trị động như width/màu biểu đồ).
- Giữ cấu hình Tailwind Turbopack đang có; bỏ `cacheComponents` và `partialPrefetching` vì dashboard lấy dữ liệu client-side, tránh yêu cầu caching/prerender động không cần thiết. Dùng font hệ thống (không tải Google Fonts trong build).
- REST API trực tiếp từ browser. JWT lưu `sessionStorage` để giữ qua reload trong tab; xác minh qua `/auth/me` lúc mở app, xóa phiên khi 401. Đây là MVP, token vẫn có thể bị đọc nếu có XSS; chưa có HttpOnly cookie/BFF/refresh token. Backend là nơi thực thi phân quyền thực sự; UI ẩn thao tác ghi cho role khác `admin`.
- Polling khoảng 15s cho dữ liệu live, 30s cho một số dữ liệu tham chiếu, analytics lấy theo lựa chọn và nút cập nhật. Không WebSocket. Dừng request khi unmount, không chồng các vòng polling, giữ dữ liệu gần nhất khi lỗi và báo lỗi tải. Tab ẩn bỏ qua vòng polling định kỳ.
- `null` / thiếu dữ liệu hiển thị `—`; giá trị 0 vẫn là 0. UNKNOWN/DISABLED không hiển thị sample cũ như sample hiện tại. Biểu đồ lịch sử có thể chứa dữ liệu từ revision cũ. Khoảng trống rõ ràng không được lấp bằng 0; biểu đồ raw ngắt đường theo khoảng lấy mẫu điển hình, analytics ngắt theo bucket.
- Tổng Rx/Tx chỉ cộng các interface có số liệu; có thể đếm trùng qua các lớp. Tỷ lệ khả dụng theo mẫu lấy đúng từ Backend, không phải SLA uptime theo thời gian. Cisco simulator là dữ liệu mô phỏng; Linux container có thể phản ánh số liệu host. Mất heartbeat không chứng minh máy Collector đã tắt.
- Key Collector chỉ được hiển thị một lần từ response create/rotate; không lưu vào browser storage hoặc env Frontend. Community SNMP không nhập vào Frontend; chỉ nhập credential_ref đã có tại Collector. Rotate làm key cũ mất hiệu lực ngay.

## Production / Vercel

**Không push bản này lên `main` khi Cloud Backend vẫn đang v0.1.1.** Vercel sẽ deploy tự động, nhưng các API mới chưa tồn tại ở Cloud. Hoàn thành kiểm thử Local trước. Sau đó dừng auto updater trên Droplet, backup/migrate database theo hướng dẫn Backend `docs/UPGRADE.md`, cập nhật image Backend v0.2.0 và kiểm tra API, đăng ký/adopt các thiết bị và Collector riêng trong DB Cloud, rồi cấu hình Collector Managed Mode Production. Hai database/keys Local và Cloud độc lập. Không dùng key Local cho Cloud.

Khi Cloud Backend đã sẵn sàng, giữ nguyên `NEXT_PUBLIC_API_URL=https://network-monitoring-system.duckdns.org/api/v1` trên Vercel (Production). Backend CORS cho phép `https://network-monitoring-n28.vercel.app` và `http://localhost:3000`; không cần đổi `.env.local` của Frontend. Kiểm tra branch `main` là Production Branch rồi merge/push; Vercel tự deploy nếu build thành công. Preview URLs khác origin có thể bị CORS chặn — không mở wildcard chỉ để chạy preview. Sau khi merge, kiểm tra login và các trang bằng tài khoản Cloud, không commit `.env.local`.

## Kiểm thử

`yarn test` chạy 10 test helper + HTTP client với HTTP server giả lập API, không yêu cầu Backend thật. `yarn lint`, `yarn build` và `yarn typecheck` là kiểm tra Next/React thật trên máy bạn. Trong môi trường tạo ZIP, 26 TS/TSX đã qua transpile và kiểm tra kiểu sơ bộ với khai báo mô phỏng; 10/10 tests đạt. Không có npm registry/Next packages để chạy full build hoặc E2E. Không coi kiểm tra sơ bộ là thay thế build thật. Xem `docs/TESTING.md` cho checklist tích hợp.

# Checklist tích hợp Frontend v0.2.0

Dùng Backend v0.2.0 và Collector v0.3.0 đã kiểm thử. Thực hiện ở Local. Không rotate key của Collector đang chạy nếu chỉ muốn kiểm thử UI; hãy tạo Collector thử nghiệm riêng. Không đưa token, mật khẩu hoặc key vào ảnh/log báo cáo.

| ID | Thao tác | Kết quả mong đợi |
|---|---|---|
| FE01 | Mở `/dashboard` chưa đăng nhập | Chuyển sang `/login`, không truy cập API bảo vệ |
| FE02 | Nhập sai mật khẩu rồi đăng nhập đúng | Báo lỗi HTTP 401, sau đó vào Dashboard |
| FE03 | Reload sau login, logout | `/auth/me` kiểm tra phiên; logout về login |
| FE04 | Quan sát ba thiết bị lab | Status, CPU/RAM, RTT theo API, không có dữ liệu giả |
| FE05 | Chi tiết `linux-01` | Profile/nguồn đúng, null là —, interfaces, lịch sử |
| FE06 | Tạm dừng router-02 trên Devices | Backend DISABLED; Collector giảm số thiết bị, không restart; bật lại |
| FE07 | Thêm một thiết bị lab với ID mới, IP hợp lệ, gán Collector | Thiết bị xuất hiện, Collector nhận cấu hình; chỉ thao tác với thiết bị được phép giám sát |
| FE08 | Archive / restore thiết bị thử nghiệm | Ẩn khỏi mặc định, hiện nếu chọn archive, restore ở trạng thái paused; dữ liệu lịch sử còn |
| FE09 | Tạo Collector thử nghiệm | Key chỉ hiển thị một lần, không xuất hiện trong danh sách sau đó |
| FE10 | Chỉnh polling Collector lab 15→10→15 giây | Collector đồng bộ cấu hình mới; không restart |
| FE11 | Dừng router1 trong lab | Sau chu kỳ polling thất bại, incident DEVICE_UNREACHABLE xuất hiện |
| FE12 | Acknowledge incident, chạy lại router1 | ACKNOWLEDGED rồi RESOLVED khi có bằng chứng phục hồi |
| FE13 | Chọn Analytics 1h/6h/24h | API query đúng bucket; count/avg/min/max đúng, CSV dùng dữ liệu thật |
| FE14 | Sửa ngưỡng CPU và khôi phục giá trị cũ | PATCH thành công, mẫu tiếp theo được đánh giá theo ngưỡng mới |
| FE15 | Dừng Collector nhưng giữ Backend | Heartbeat quá hạn → Collector OFFLINE; devices UNKNOWN khi mẫu quá hạn, không tự kết luận router hỏng |
| FE16 | Dừng Backend rồi bật lại | Thông báo lỗi/giữ dữ liệu gần nhất, sau đó tự tải lại hoặc làm mới |
| FE17 | Xem tại desktop và điện thoại | Sidebar responsive, bảng cuộn ngang, modal đóng bằng Esc |
| FE18 | Mở tab mới / token hết hạn | Chỉ truy cập khi có session hợp lệ, 401 quay lại login |

Đối chiếu bằng Swagger ở `http://localhost:9000/api/docs`. Lưu thời điểm và kết quả thực tế; không dùng bảng mong đợi trên như số liệu thực nghiệm. Sau các test thay đổi cấu hình, khôi phục 3 thiết bị và polling 15s.

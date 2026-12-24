# 💖 Phúc & Nhi Study Hub (`v1.3.0`)

Trang web & app Android cá nhân hóa dành riêng cho **Vũ Hà Yến Nhi** (made with love by Phúc).

## ✨ Tính năng nổi bật trong `v1.3.0`
- **⚡ Đồng bộ thời gian thực qua Google Sheets Apps Script (`google-apps-script/Code.gs`)**:
  - 12 tab dữ liệu rõ ràng, dễ đọc trực tiếp trên Google Sheets (`_Meta`, `Chat`, `Progress`, `StudyLogs`, `Schedule`, `Todos`, `Couple`, `CustomPacks`, `Photos`, `CyclePeriods`, `HealthLogs`, `HealthReminders`).
  - Polling thích ứng **3 giây** ở `Nhắn tin` / `Xem chung` / `Vị trí` và **6 giây** ở các tab khác, sử dụng `CacheService` phản hồi siêu nhanh (`~150ms` khi không có thay đổi) + `LockService` chống ghi đè xung đột.
  - **Nhắn tin 2 chiều thời gian thực** kèm trạng thái online/offline, **đang gõ...**, huy hiệu tin chưa đọc (`unreadChatCount`), chuông thông báo, ảnh nén thông minh tự chia chunk `< 40k` ký tự!
  - **Lưu tiến trình học từng câu tức thì** (không bao giờ mất tiến độ khi thoát giữa chừng), hàng đợi **offline-first (`pendingOps`)** tự gửi lại khi có mạng, đồng bộ tức thì nhiều tab cùng máy qua `BroadcastChannel`.
  - **Kết nối 2 máy 1 chạm** bằng **Magic Invite Link (`?connect=NHI-SHEET:...`)** hoặc **mã QR** ngay trong app!
  - Hỗ trợ **sao lưu JSON** & **kéo gộp dữ liệu cũ từ GitHub** (`yen-nhi-study-data`).
- **🩺 Theo dõi Chu kỳ kinh nguyệt & Sức khỏe (`Sức khỏe`)**:
  - Vòng tròn chu kỳ SVG tương tác + dự đoán 3 chu kỳ tới & ngày rụng trứng / cửa sổ dễ thụ thai.
  - **Check-in hằng ngày đầy đủ phong cách Flo**: Tìm kiếm tiếng Việt không dấu, Kỳ kinh & lượng kinh, **Hoạt động tình dục & nhu cầu tình dục (12 mục)**, **Tâm trạng (15 mục)**, **Triệu chứng (12 mục)**, **Tiết dịch âm đạo (9 mục)** + cảnh báo y khoa dịu dàng, **Thuốc tránh thai OC**, **Thuốc khác (ngoài OC)**, **Nước (`0 / 2,25 L`)** đồng bộ hai chiều với widget Dashboard, **Cân nặng**, **Nhiệt độ cơ bản (BBT)** và **Ghi chú**.
  - Lịch tháng màu hóa, **biểu đồ SVG tương tác** (Cân nặng, BBT có đường coverline, Nước uống 14 ngày, Lịch sử độ dài chu kỳ), **Lời nhắc uống thuốc / nước**, và **Chế độ Partner Care cho Phúc** với bộ công tắc quyền riêng tư đầy đủ.
- **🤖 Quy trình Google Gemini siêu nhanh + Ngân hàng 314 câu Triết học Mác-Lênin**.
- **📸 Ảnh thật & Sticker chibi độc quyền**, Pomodoro 25/5, nhắc uống nước, check-in ảnh, GPS Leaflet, Xem chung & 6 hoạt động tình yêu.

## 🚀 Chạy local
```bash
npm.cmd install
npm.cmd run dev
```

## ⚡ Cài đặt Google Sheets Apps Script (60 giây)
1. Mở [sheets.new](https://sheets.new) → tạo 1 Google Sheet mới.
2. Vào **Tiện ích mở rộng (Extensions) → Apps Script**.
3. Dán toàn bộ nội dung file [google-apps-script/Code.gs](google-apps-script/Code.gs) (hoặc bấm **Copy Code.gs** ngay trong nút Đồng bộ trên web) → Lưu.
4. Chọn hàm `setupDatabase` → bấm **Chạy (Run)** và cấp quyền 1 lần.
5. Bấm **Triển khai (Deploy) → Tùy chọn triển khai mới** → Loại: **Ứng dụng web (Web app)** → Thực thi dưới dạng: **Tôi (Me)** → Quyền truy cập: **Bất kỳ ai (Anyone)**.
6. Copy URL `/exec` dán vào nút **Đồng bộ** trong app → chuyển sang tab **Mời 2 máy (QR)** để gửi Magic Link / QR cho máy kia!

> Ghi chú kỹ thuật: `POST` từ frontend bắt buộc dùng `Content-Type: text/plain;charset=utf-8` để tránh CORS preflight trên Apps Script; toàn bộ ngày `YYYY-MM-DD` được định dạng `@` và chuẩn hóa bằng `Utilities.formatDate`; ảnh & gói bài tùy chỉnh tự động chia chunk `40.000` ký tự dưới giới hạn `50.000` ký tự/ô của Google Sheets.

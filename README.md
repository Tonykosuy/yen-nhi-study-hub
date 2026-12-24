# 💖 Phúc & Nhi Study Hub (`v1.4.0`)

Trang web & app Android cá nhân hóa dành riêng cho **Vũ Hà Yến Nhi** (made with love by Phúc).

## ✨ Tính năng nổi bật trong `v1.4.0`
- **⚡ Tự động kết nối Backend Google Sheets Apps Script siêu tốc**:
  - Đã gắn sẵn URL Google Apps Script của Phúc & Nhi trong `src/config/syncDefaults.ts` — mở trên bất kỳ máy nào cũng tự động đồng bộ **Live** ngay (`2,5 giây` ở Chat/Xem chung/Vị trí, `4 giây` ở các tab khác, tức thì khi chuyển tab & `sendBeacon` khi đóng app).
  - Hàng đợi offline `pendingOps`, `CacheService` fast-path + `LockService` chống xung đột, chunk ảnh `40.000` ký tự và lưu từng câu trắc nghiệm tức thì.
- **💬 Điểm danh linh hoạt (Trả lời câu hỏi random HOẶC Gửi ảnh)**:
  - Không còn bắt buộc chụp ảnh — em bé có thể chọn trả lời 1 trong **24 câu hỏi ngẫu nhiên dễ thương** (có nút đổi câu & gợi ý 1 chạm) **hoặc** gửi ảnh bàn học để mở khóa vào học (`+10` điểm yêu).
- **📧 Email tổng hợp tự động lúc 10:00 sáng & 20:00 tối (`Asia/Ho_Chi_Minh`)**:
  - Tự gửi báo cáo HTML pastel tổng hợp học tập, streak, todo, lịch học, điểm danh, tin nhắn, sự kiện đếm ngược & sức khỏe (giữ kín 100% các mục nhạy cảm riêng tư!) tới `pn852007@gmail.com` và `vuhayennhi1502@gmail.com`.
  - Quản lý trực tiếp trong tab **Email 10h & 20h** của nút Đồng bộ (chỉnh email, bật/tắt, cài trigger, gửi thử ngay!).
- **🩺 Theo dõi Chu kỳ kinh nguyệt & Sức khỏe (`Sức khỏe`)**: trọn bộ 50 nhãn tiếng Việt chuẩn từ 2 ảnh mẫu, vòng tròn chu kỳ SVG, dự đoán 3 chu kỳ, lịch tháng, biểu đồ SVG, lời nhắc & Partner Care Mode.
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

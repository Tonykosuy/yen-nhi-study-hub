# HANDOFF — Phúc & Nhi Study Hub (`v1.4.0`)

Tài liệu bàn giao dự án **"Phúc & Nhi — Góc Ôn Tập Của Em Bé"** (`v1.4.0`, Android `versionCode 5`, `versionName "1.4.0"`).

> **Bảo mật**: Không lưu token, mật khẩu, Room PIN, `.env`, hay file `.apk` vào repo git.

## 1. Thông tin định danh & Đường dẫn
- **Tên ứng dụng**: **Phúc & Nhi — Góc Ôn Tập Của Em Bé**
- **Nhân vật**: **Phúc** (không dùng `"A.Phúc"`), **Vũ Hà Yến Nhi** (`Nhi`)
- **Ngày kỷ niệm**: **`2026-11-16`** (`16/11/2026`)
- **Tech stack**: React 18 + TypeScript + Vite 6 + Tailwind CSS v4 + Leaflet + QRCode + Capacitor 6 + **Google Sheets Apps Script**
- **Public repo**: `https://github.com/Tonykosuy/yen-nhi-study-hub` (`main`)
- **Web live (GitHub Pages)**: `https://tonykosuy.github.io/yen-nhi-study-hub/`

## 2. Những nâng cấp lớn ở `v1.4.0`
1. **Gắn sẵn Backend Google Sheets Live (`src/config/syncDefaults.ts`)**: URL Apps Script mặc định được nạp sẵn cho mọi thiết bị (Web & APK); polling siêu tốc `2,5s` (Chat/Xem chung/Vị trí) / `4s` (tab khác), đồng bộ ngay khi chuyển tab, và `navigator.sendBeacon` khi rời trang/ẩn tab.
2. **Điểm danh linh hoạt bằng Câu hỏi ngẫu nhiên HOẶC Ảnh (`src/data/checkInQuestions.ts`, `Overlays.tsx`)**: Nhi chọn trả lời 1 trong 24 câu hỏi vui (kèm nút đổi câu & chip gợi ý 1 chạm) hoặc chụp/chọn ảnh bàn học để vào học (`+10` điểm yêu).
3. **Email tổng hợp tự động 10:00 sáng & 20:00 tối (`google-apps-script/Code.gs`)**: Trigger hằng ngày theo `Asia/Ho_Chi_Minh`, gửi HTML digest đẹp mắt tới `pn852007@gmail.com` & `vuhayennhi1502@gmail.com` qua `MailApp`, chống gửi trùng & **giữ kín 100% mục nhạy cảm** (không bao giờ gửi `sexActivities`, `libido`, `discharge`, `ocStatus`, `note`). Quản lý trực tiếp tại tab **Email 10h & 20h** trong `SyncModal.tsx`.

## 3. Nền tảng cốt lõi từ `v1.3.0`
1. **Google Sheets Apps Script Real-Time Sync (`google-apps-script/Code.gs` + `src/services/sheetsSync.ts`)**:
   - 12 tab tự khởi tạo qua `setupDatabase()`: `_Meta`, `Chat`, `Progress`, `StudyLogs`, `Schedule`, `Todos`, `Couple`, `CustomPacks`, `Photos`, `CyclePeriods`, `HealthLogs`, `HealthReminders`.
   - `CacheService` fast-path cho `poll` (`sinceRev`) & `presence/typing`; `LockService` cho mọi thao tác ghi `push_ops` / `sync_full`.
   - Chunking `40.000` ký tự cho `Photos` & `CustomPacks`, bỏ qua gói bài tĩnh built-in, bảo vệ ngày `YYYY-MM-DD` & base64 bắt đầu bằng `+`.
   - `POST` luôn dùng `Content-Type: text/plain;charset=utf-8` để không bị chặn CORS OPTIONS preflight.
   - Tombstone `deletedIds` chống hồi sinh dữ liệu đã xóa trên thiết bị khác.
   - Offline-first op queue (`pendingOps`) + `coalesceOps` + `BroadcastChannel` đồng bộ tức thì nhiều tab.
   - Pairing 1 chạm qua Magic Link (`?connect=NHI-SHEET:...`) và QR code offline.
   - Giữ migration kéo dữ liệu từ GitHub cũ + Export/Import JSON trong `SyncModal.tsx`.
2. **Lưu tiến trình học từng câu theo thời gian thực**:
   - `recordSingleQuizAnswer(packId, questionId, isCorrect)` lưu ngay khi chọn đáp án ở mọi chế độ (`practice`, `unmastered`, `exam`, `mistakes`).
   - `CoupleChat.tsx`: trạng thái online/offline, đang gõ..., huy hiệu tin chưa đọc (`unreadChatCount`), trạng thái `Đang gửi... / ✓` từng tin nhắn.
3. **Theo dõi Chu kỳ kinh nguyệt & Sức khỏe (`src/components/CycleHealthTracker.tsx`)**:
   - `src/data/healthCatalog.ts`: trọn bộ tiếng Việt 100% các mục (Kỳ kinh, 12 mục tình dục & nhu cầu, 15 tâm trạng, 12 triệu chứng, 9 tiết dịch, thuốc tránh thai OC, thuốc khác).
   - `src/utils/cycleEngine.ts`: toán lịch UTC noon thuần, dự đoán 3 chu kỳ, cửa sổ dễ thụ thai & rụng trứng, cảnh báo trễ kỳ, tìm kiếm tiếng Việt không dấu, hướng dẫn theo giai đoạn & Partner Care.
   - `HealthChartsModal.tsx` (SVG Cân nặng, BBT coverline, Nước 14 ngày, Lịch sử chu kỳ) & `HealthReminderModal.tsx` + `HealthReminderToast`.
   - Đồng bộ nước uống 2 chiều giữa Dashboard (`wellness.waterCups`) và Sức khỏe (`dailyLogs.waterMl`).
   - Quyền riêng tư mặc định tắt mục nhạy cảm khi Phúc xem.

## 3. Lệnh phát triển trên Windows PowerShell 5.1
- Dùng **`npm.cmd`** và **`npx.cmd`** (không dùng `npm.ps1` / `&&`).
```powershell
npm.cmd install
npm.cmd run dev
npm.cmd run build
```

## 4. Đồng bộ template Apps Script
- Sau khi sửa `google-apps-script/Code.gs`, cập nhật lại `src/data/appsScriptTemplate.ts` để nút **Copy toàn bộ Code.gs** trong `SyncModal` luôn khớp 100%.

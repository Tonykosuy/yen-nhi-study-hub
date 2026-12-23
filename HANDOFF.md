# HANDOFF — Phúc & Nhi Study Hub (`v1.2.0`)

Tài liệu bàn giao để tiếp tục phát triển dự án **"Phúc & Nhi — Góc Ôn Tập Của Em Bé"** trên một laptop khác cùng **Antigravity**.

> **Bảo mật**: Không lưu bất kỳ Personal Access Token (`github_pat_...` / `ghp_...`), mật khẩu hay file `.apk` vào repo git. Mọi token kết nối đồng bộ chỉ nhập trực tiếp trong ứng dụng trên trình duyệt/điện thoại (lưu ở `localStorage`).

---

## 1. Thông tin định danh dự án

- **Tên ứng dụng**: **Phúc & Nhi — Góc Ôn Tập Của Em Bé**
- **Phiên bản hiện tại**: **`v1.2.0`** (`package.json` `version: "1.2.0"`, Android `versionCode 3`, `versionName "1.2.0"`)
- **Nhân vật**:
  - **Phúc** (luôn dùng `"Phúc"`, **KHÔNG** dùng `"A.Phúc"`)
  - **Vũ Hà Yến Nhi** (`Nhi`)
- **Ngày tỏ tình / kỷ niệm**: **`2026-11-16`** (`16/11/2026`)
- **Tech stack**: React 18 + TypeScript + Vite 6 + Tailwind CSS v4 + Leaflet (OpenStreetMap) + Capacitor 6 (Android APK)

---

## 2. Repositories & Đường dẫn trực tuyến

- **Public repo (mã nguồn, assets, CI/CD)**: `https://github.com/Tonykosuy/yen-nhi-study-hub` (branch `main`)
- **Web live (GitHub Pages)**: `https://tonykosuy.github.io/yen-nhi-study-hub/`
  - Tự động build & deploy `./dist` khi push lên `main` qua `.github/workflows/deploy.yml`.
- **Private repo (dữ liệu đồng bộ cá nhân)**: `https://github.com/Tonykosuy/yen-nhi-study-data` (branch `main`)
  - File dữ liệu: `data/yen-nhi-study-data.json` (tiến trình học, `masteredQuestionIds`, tin nhắn, ảnh check-in, lịch học, todo, vị trí GPS, kỷ niệm chung, điểm tình yêu…).
- **Release APK Android mới nhất (`v1.2.0`)**: `https://github.com/Tonykosuy/yen-nhi-study-hub/releases/tag/v1.2.0`
  - Asset đính kèm: `GocHocCuaYenNhi.apk`

---

## 3. Lịch sử phiên bản & Tính năng đã hoàn thiện

### `v1.0.0` → `v1.1.0`
- **Thư viện học tập & tạo bài bằng Google Gemini**: tóm tắt kiến thức, sơ đồ tư duy 3 cấp, flashcard lật thẻ, trắc nghiệm trộn câu hỏi/đáp án.
- **Check-in bắt buộc bằng ảnh (`StudyCheckInGate`)**: Nhi gửi ảnh bàn học mới mở khóa vào học.
- **Chăm sóc sức khỏe & kỷ luật**: Pomodoro 25/5 kèm khóa nghỉ bắt buộc (`MandatoryBreakModal`), nhắc uống nước (`WaterReminderToast`), nhắc gửi ảnh mỗi 6 giờ (`PhotoReminderModal`).
- **7 widget tiện ích dễ thương (`CuteWidgetsGrid.tsx`)**: đếm ngày yêu (`16/11/2026`), tâm trạng/trạng thái, thời gian học hôm nay, uống nước, mục tiêu, đếm ngược, nhắc gửi ảnh.
- **Thống kê & Quản lý lịch học (`StudyStatsSchedule.tsx`)**: biểu đồ 7 ngày, heatmap 28 ngày, lịch tháng, CRUD lịch học, CRUD Todo List, album check-in.
- **Phòng học/xem chung (`TogetherHub.tsx`)**: xem YouTube / nghe nhạc / phim chung, playlist, ghi chú, mini chat & Pomodoro đồng bộ.
- **Theo dõi vị trí GPS hai đứa (`LocationTracker.tsx`)**: bản đồ Leaflet/OpenStreetMap + `@capacitor/geolocation` + tính khoảng cách Haversine.
- **Nhắn tin riêng (`CoupleChat.tsx`)**: gửi tin nhắn, ảnh, sticker chibi, thả tim.
- **6 hoạt động tình yêu (`CoupleActivities.tsx`)**: thả tim/chọc yêu, câu hỏi cặp đôi mỗi ngày, phiếu quà (`LoveCoupon`), Bucket List, cấp độ tình yêu (`lovePoints`), thẻ nhắc gửi ảnh 6h.
- **Album kỷ niệm (`MemoriesGallery.tsx`)**: tải ảnh kỷ niệm chung có lượt thích & bình luận + 7 ảnh thật + 5 sticker chibi vẽ riêng.
- **Đồng bộ GitHub conflict-safe (`githubSync.ts`)**: gộp dữ liệu an toàn giữa nhiều thiết bị + mã kết nối nhanh `NHI-SYNC:...`.
- **Android APK (`android/`)**: Capacitor 6, icon thỏ hồng pastel, quyền `INTERNET`, `ACCESS_COARSE_LOCATION`, `ACCESS_FINE_LOCATION`, `CAMERA`.

### `v1.2.0` (commit `92405d5`)
- **Notebook trọn bộ 314 câu trắc nghiệm Triết học Mác-Lênin** (`src/data/trietHocPack.ts` + `src/data/trietHoc/part1..7.ts`):
  - Trích xuất từ PDF 69 trang (`53 + 41 + 55 + 45 + 39 + 49 + 32 = 314` câu), đã sửa sạch lỗi OCR, kèm đáp án chuẩn & giải thích tiếng Việt ngắn gọn.
  - Có sẵn **6 bài học tóm tắt**, **sơ đồ tư duy 3 cấp (6 nhánh)**, **24 flashcard vàng**.
  - Tự động có mặt ngay khi mở app/web (giữ nguyên toàn bộ tiến trình cũ và bài người dùng tự tạo).
- **Lưu & đồng bộ tiến trình chinh phục từng câu (`masteredQuestionIds`)**: union an toàn giữa các thiết bị trong `mergeProgress` (`githubSync.ts`).
- **Nâng cấp `QuizView.tsx` cho ngân hàng 300+ câu**:
  - Thanh tiến độ chinh phục (`Đã chinh phục X / 314 câu`).
  - 4 chế độ: `Ôn Tập Vui Vẻ` (`practice`), `Câu Chưa Thuộc` (`unmastered`), `Thi Thử Tính Giờ` (`exam`), `Ôn Câu Hay Sai` (`mistakes`).
  - Bộ lọc **6 chặng ôn** khi `quizzes.length > 50`: `Tất cả (1–314)`, `Chặng 1 (1–50)` … `Chặng 6 (251–314)` (tự gộp phần dư `<= 20` vào chặng cuối) kèm số câu đã thuộc trên từng chặng.
  - Chọn số câu linh hoạt: `10`, `20`, `30`, `50`, `100`, `Tất cả` + ô `Tự nhập`.
  - Nút **`Lưu & nộp`** giúp lưu tiến trình ngay cả khi làm dở giữa chừng.
- **Nâng cấp cài đặt Prompt Google Gemini (`geminiPrompt.ts` + `GeminiImporter.tsx`)**:
  - 3 chế độ ôn tập: `⚡ Ôn gấp` (`cram`), `🎯 Ôn trọng tâm` (`focused`), `📚 Ôn vững sâu rộng` (`deep`).
  - 2 chế độ số câu: `Tự chọn số câu` (`5–300`, nút nhanh `10/20/30/50/100`) hoặc `Giữ toàn bộ câu trong file` (`all_from_doc`).
  - 3 nút bật/tắt: `Kèm Sơ đồ tư duy`, `Kèm Flashcard nhớ nhanh`, `Giải thích chi tiết từng câu`, cập nhật trực tiếp vào bản xem trước prompt.

---

## 4. Cấu trúc mã nguồn chính

```text
yen-nhi-study-hub/
├── .github/workflows/deploy.yml   # Auto-deploy ./dist lên GitHub Pages khi push main
├── android/                       # Project Android (Capacitor 6)
├── capacitor.config.ts
├── vite.config.ts                 # Quan trọng: giữ base: './'
├── public/
│   ├── photos/                    # 7 ảnh kỷ niệm (memory-1..3.jpg, memory-4..5.webp, memory-6..7.jpg)
│   └── stickers/                  # 5 sticker chibi (bunny, cheer, hug, study, trophy .png)
└── src/
    ├── types/study.ts             # Toàn bộ TypeScript interfaces & QuizMode
    ├── hooks/
    │   ├── useStudyStore.ts       # State tổng, localStorage, auto-sync GitHub, CRUD & seeding
    │   └── useWellnessTimers.ts   # Pomodoro 25/5, nhắc uống nước, nhắc gửi ảnh 6h
    ├── services/
    │   └── githubSync.ts          # REST API Contents, mergeAppData (union masteredQuestionIds), NHI-SYNC
    ├── data/
    │   ├── themes.ts              # 5 theme màu pastel
    │   ├── memories.ts            # Danh sách ảnh, sticker & lời nhắn cổ vũ
    │   ├── samplePack.ts          # Bộ bài mẫu "Bí Kíp Nhớ Lâu"
    │   ├── trietHocPack.ts        # StudyPack 314 câu Triết học Mác-Lênin
    │   └── trietHoc/
    │       └── part1.ts .. part7.ts # 314 câu hỏi chia theo 7 phần (th-001 .. th-314)
    ├── utils/
    │   ├── geminiPrompt.ts        # Engine sinh prompt tùy chỉnh (cram/focused/deep, all_from_doc, toggles)
    │   ├── geminiParser.ts        # Phân tích & kiểm tra JSON trả về từ Gemini
    │   ├── shuffle.ts             # Trộn câu hỏi & trộn đáp án A/B/C/D
    │   ├── imageCompress.ts       # Nén ảnh trước khi lưu/gửi
    │   └── soundEffects.ts        # Hiệu ứng âm thanh nhỏ
    └── components/
        ├── Navbar.tsx
        ├── Dashboard.tsx
        ├── CuteWidgetsGrid.tsx
        ├── GeminiImporter.tsx
        ├── StudyWorkspace.tsx
        ├── LessonView.tsx
        ├── MindMapView.tsx
        ├── FlashcardView.tsx
        ├── QuizView.tsx
        ├── StudyStatsSchedule.tsx
        ├── TogetherHub.tsx
        ├── LocationTracker.tsx
        ├── CoupleChat.tsx
        ├── CoupleActivities.tsx
        ├── MemoriesGallery.tsx
        ├── Overlays.tsx
        └── GitHubSyncModal.tsx
```

---

## 5. Cài đặt & Chạy trên laptop mới

### A. Chạy bản Web
Cần cài: **Git** + **Node.js** (LTS 20+ hoặc 22+).

```powershell
git clone https://github.com/Tonykosuy/yen-nhi-study-hub.git
cd yen-nhi-study-hub
npm install
npm run dev       # Chạy local tại http://localhost:5173
npm run build     # Kiểm tra TypeScript (tsc -b) + build production vào ./dist
```

### B. Build lại APK Android (tùy chọn, khi cần phát hành APK mới)
Cần cài thêm: **OpenJDK 17** + **Android SDK** (`android-35`, build-tools `34.0.0` & `35.0.0`).

1. Tạo file `android/local.properties` (file này nằm trong `.gitignore`, không commit):
   ```properties
   sdk.dir=C:\\Users\\<TEN_USER>\\AppData\\Local\\Android\\Sdk
   ```
2. Tăng `version` trong `package.json` và tăng `versionCode` + `versionName` trong `android/app/build.gradle`.
3. Build & copy APK:
   ```powershell
   npm run build; if ($LASTEXITCODE -eq 0) { npx cap sync android }; if ($LASTEXITCODE -eq 0) { Set-Location android; .\gradlew.bat assembleDebug --no-daemon }; if ($LASTEXITCODE -eq 0) { New-Item -ItemType Directory -Force -Path ..\release | Out-Null; Copy-Item -Force app\build\outputs\apk\debug\app-debug.apk ..\release\GocHocCuaYenNhi.apk }
   ```
4. Tạo GitHub Release mới (ví dụ `v1.3.0`) và đính kèm `release\GocHocCuaYenNhi.apk`.

---

## 6. Quy ước & Lưu ý tránh lỗi

- **Không bao giờ commit** Personal Access Token, `.env`, `android/local.properties`, hay `release/*.apk`.
- **Windows PowerShell 5.1**: không dùng toán tử `&&` trên một dòng; dùng `;` kèm `if ($LASTEXITCODE -eq 0) { ... }`.
- **GitHub Pages**: giữ nguyên `base: './'` trong `vite.config.ts` để đường dẫn ảnh/sticker và asset hoạt động đúng cả trên GitHub Pages lẫn WebView của Capacitor.
- **Tên riêng & ngày kỷ niệm**: giữ `"Phúc"` (không quay lại `"A.Phúc"`), `"Nhi"`, và ngày tỏ tình `"2026-11-16"`.
- **Android resources**: không thêm lại `ic_launcher_background` vào `android/app/src/main/res/values/colors.xml` (đã định nghĩa trong `ic_launcher_background.xml`, trùng sẽ gây lỗi `mergeDebugResources`).
- **Cảnh báo vô hại khi build APK**: AGP 8.2.1 có thể cảnh báo `compileSdk = 35` — vẫn build ra APK bình thường.
- **Plugin `gh` & `git`**: nên tách lệnh `gh` và `git` ra riêng khi gọi từ shell/plugin.
- **Đồng bộ dữ liệu cá nhân**: trên thiết bị mới, mở web/app → bấm biểu tượng đồng bộ GitHub → dán mã kết nối nhanh **`NHI-SYNC:...`** (hoặc nhập owner `Tonykosuy`, repo `yen-nhi-study-data`, branch `main`, path `data/yen-nhi-study-data.json` + token có quyền `Contents: Read and write` cho repo đó) rồi bấm tải dữ liệu về.

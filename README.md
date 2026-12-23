# 💖 Góc Ôn Tập Của Em Bé — Vũ Hà Yến Nhi

Trang web ôn tập cá nhân hóa dễ thương, sinh động dành riêng cho **Vũ Hà Yến Nhi** (made with love by A.Phúc).

## ✨ Tính năng nổi bật
- **🤖 Quy trình Google Gemini siêu nhanh**: Copy Form Mẫu → dán kèm tài liệu/đề cương vào Google Gemini → copy kết quả dán lại vào web là tự sinh:
  - Bài học súc tích (Ý cốt lõi, gạch đầu dòng, ví dụ dễ hiểu, mẹo nhớ nhanh)
  - Sơ đồ tư duy tương tác (phóng to/thu nhỏ, thu gọn/mở rộng nhánh, bấm xem ghi chú, có cả chế độ danh sách)
  - Flashcard lật 3D (có gợi ý, trộn thẻ, đánh dấu "Đã thuộc làu / Chưa thuộc lắm")
  - Trắc nghiệm thông minh (trộn câu hỏi, trộn đáp án A/B/C/D, 3 chế độ: Ôn tập vui vẻ / Thi thử tính giờ / Ôn câu hay sai, kèm sticker chibi phản ứng dễ thương!)
- **📸 Ảnh thật & Sticker chibi độc quyền**: Ảnh kỷ niệm được lấy trực tiếp từ folder Google Drive `Kỷ niệm với em bé` cùng bộ 5 sticker chibi được vẽ riêng theo phong cách của tụi mình.
- **☁️ Đồng bộ hóa tiến trình qua GitHub (miễn phí, bảo mật)**: Lưu cả bài học lẫn tiến trình làm bài trực tiếp vào 1 file JSON trên repository GitHub riêng tư (không cần server, không cần Google Sheets). Có tính năng **Mã kết nối nhanh (`NHI-SYNC:...`)** để A.Phúc cài 1 lần và gửi 1 mã cho em bé dán là xong!

## 🚀 Chạy local
```bash
npm install
npm run dev
```
Sau đó mở trình duyệt tại `http://localhost:5173`.

## 🌐 Đưa lên GitHub Pages (miễn phí để em bé mở bằng điện thoại/laptop mọi lúc)
1. Tạo 1 repository trên GitHub (ví dụ `yen-nhi-study-hub`).
2. Đẩy toàn bộ code trong thư mục này lên branch `main`:
   ```bash
   git init
   git add .
   git commit -m "💖 Initial commit: Góc ôn tập của Yến Nhi"
   git branch -M main
   git remote add origin https://github.com/Tonykosuy/yen-nhi-study-hub.git
   git push -u origin main
   ```
3. Hoặc chạy `npm run build` rồi bật **Settings → Pages** với GitHub Actions / thư mục `dist/`. (`vite.config.ts` đã cấu hình `base: './'` sẵn!)

## ☁️ Cài đặt Đồng Bộ Tiến Trình qua GitHub (60 giây)
1. Tạo 1 repo riêng tư (**Private**) tên `yen-nhi-study-data` trên GitHub.
2. Vào **GitHub → Settings → Developer settings → Fine-grained tokens → Generate new token**.
3. Chọn **Only select repositories** → chọn `yen-nhi-study-data` → cấp quyền **Contents: Read and write**.
4. Mở web → bấm nút **Kết nối GitHub** ở góc phải trên → nhập Username, tên Repo, Token → bấm **Lưu lên GitHub**.
5. Chuyển qua tab **Mã kết nối nhanh** → bấm **Copy mã kết nối nhanh** → gửi riêng cho Yến Nhi dán vào máy em bé là đồng bộ tự động!

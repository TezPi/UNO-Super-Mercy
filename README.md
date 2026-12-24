# UNO!™ Show 'Em No Mercy Plus

Phiên bản web game **UNO Show 'Em No Mercy Plus** thiết kế theo phong cách chính thức của **UNO!™ Mobile (`letsplayuno.com`)**, tích hợp trọn bộ **238 lá bài chơi được + 2 mặt lưng bài** từ bộ **UNO No Mercy Plus** cùng hệ thống hiệu ứng motion VFX cho toàn bộ lá bài phép.

## Tính năng nổi bật

- **Giao diện chuẩn UNO!™ Mobile**:
  - Sảnh chọn chế độ dạng thẻ bài (`NO MERCY PLUS x20`, `SPELL MADNESS x10`, `SCI-FI NEON x8`, `NO MERCY CLASSIC x2`), hệ thống Xu thưởng (`Coins`), Cúp vô địch và Bảng xếp hạng (`RANKS`).
  - 4 chủ đề bàn đấu: **Classic** (đỏ cam rực lửa), **Friend Up** (xanh tiệc tùng), **Alpine** (băng giá), và **No Mercy** (hắc ám).
  - Bố cục bàn đấu chuẩn bản gốc: chồng bài rút góc trên-trái kèm mũi tên kim cương vàng chỉ dẫn, vòng mũi tên đổi chiều phát sáng quanh chồng bỏ giữa bàn, quạt bài cong tương tác, nút hô **UNO** góc phải dưới và thanh biểu cảm nhanh.
- **Đầy đủ luật UNO Show 'Em No Mercy Plus**:
  - **Luật No Mercy (25 lá loại ngay)**: Chạm mốc 25 lá bị loại trực tiếp (trừ khi có lá **Miễn Tử No Mercy**).
  - **Cộng dồn rút bài (Stacking)**: Chồng liên hoàn các lá `+2` đến `+50` có giá trị bằng hoặc lớn hơn, hoặc lật kèo bằng **Khiên Năng Lượng**, **Khiên Tận Thế**, **Gương Phản Đòn**, **Phản Công +4**, **Nhân Đôi Công Kích x2**, **Hồi Sinh -10**.
  - **Số 0 (Chuyền bài)** & **Số 7 (Đổi bài)**, **Cấm Cả Bàn**, **Xả Hết Màu**, **Vòng Quay Màu (Color Roulette)**, **Khóa Màu (Color Lock)**, **Song Màu Âm Dương (Dual Color)**, **Đóng Băng Lượt**, **Soi Bài / Lật Ngửa Bài**, **Cướp Bài**, **Hỗn Loạn Xáo Bài** và **Sắc Lệnh Tự Chọn**.
- **Hệ thống Motion & VFX bài phép + Âm thanh tổng hợp**:
  - Quỹ đạo bay bài parabol, chia bài liên hoàn, khóa tâm ngắm bắn tỉa, tia sét tử thần `+25/+50`, vòm khiên năng lượng, đóng băng tinh thể, xiềng xích khóa màu, mưa xu vàng 3D `WIN / BIG WIN / SUPER WIN` và thư viện **238 lá** có nút **Test Hiệu Ứng** trực tiếp.

## Cách chạy cục bộ

```bash
npm run dev
```

Mở trình duyệt tại `http://localhost:5173` (không cần `npm install` vì server chạy trực tiếp bằng Node.js tích hợp sẵn).

Hoặc chạy bằng Python:

```bash
python3 -m http.server 8080
```
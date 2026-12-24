# UNO!™ Show 'Em No Mercy Plus

Phiên bản web game **UNO Show 'Em No Mercy Plus** thiết kế theo phong cách **UNO!™ Mobile (`letsplayuno.com`)**, tích hợp trọn bộ **238 lá bài chơi được + 2 mặt lưng bài**, **Phòng Sáng Tạo (Creative Room) mời bạn bè chơi cùng**, **hiệu ứng thời tiết 60fps riêng cho từng bản đồ**, và hệ thống **VFX bài phép hòa quyện theo hệ nguyên tố của từng map**.

## Tính năng nổi bật

- **Đồ họa Game Studio & Font Tiếng Việt Chuẩn 100%**:
  - 4 bàn đấu vẽ tay riêng biệt (`Hỏa Diễm`, `Thảo Nguyên`, `Băng Đảo`, `Nham Thạch`), sảnh chờ coastal sky-lounge, 4 chân dung nhân vật 3D (`Bạn`, `Xiana`, `Hậu`, `RiSa`) và bộ icon vector game tùy biến (không dùng emoji hệ thống).
  - Bộ font tiếng Việt tự lưu cục bộ (`Rowdies`, `Baloo 2`, `Nunito`) nhúng trực tiếp giúp hiển thị dấu tiếng Việt sắc nét tuyệt đối trên Windows/macOS/Linux.
- **Phòng Sáng Tạo (`PHÒNG SÁNG TẠO`) — Mời Bạn Bè & Tùy Chỉnh Luật**:
  - Tạo phòng nhận ngay **Mã Phòng 6 ký tự** và **Link Mời 1-click** (tự động nhận diện IP LAN khi chạy `npm run dev` để bạn bè cùng Wi-Fi vào chơi chung thời gian thực qua Server-Sent Events!).
  - 4 ghế ngồi linh hoạt: chơi 2–4 người thật hoặc kết hợp thêm/xóa **Bot AI**, đổi tên, chọn nhân vật 3D và **Chat trực tiếp trong phòng**.
  - Tùy chỉnh trọn bộ luật sáng tạo: chọn **Bản đồ**, **Bộ bài**, **Bài khởi đầu (5/7/10 lá)**, **Giới hạn Mercy KO (15/20/25/35/Tắt)**, **Cộng dồn (Chuẩn / Tự do / Tắt)**, **Luật Số 0 & 7**, **Sát thương Phép (x1 / x2 Điên Loạn)** và **Luật rút bài**.
- **Thời Tiết Bối Cảnh 60fps & VFX Phép Theo Hệ Nguyên Tố Từng Map**:
  - **Băng Đảo (`Alpine`)**: Gió tuyết đa tầng, dải gió lạnh quét ngang, cực quang Bắc Cực, ánh đèn lồng lập lòe — bài phép tung đòn bằng tinh thể băng, sét băng giá và nứt băng mặt sân.
  - **Hỏa Diễm (`Classic`)**: Tàn lửa vàng bay lên, luồng đèn sân khấu xoay — bài phép bùng lửa, thiên thạch và vòng xoáy hỏa diễm.
  - **Thảo Nguyên (`Friend Up`)**: Cánh hoa bay theo gió, tia nắng xiên, đom đóm lập lòe quanh tán cây — bài phép tạo lốc cánh hoa và hào quang thảo nguyên.
  - **Nham Thạch (`No Mercy`)**: Tro núi lửa lơ lửng, tia lửa magma và xung nhiệt đỏ rực — bài phép giáng sét đỏ đen, vết nứt dung nham và mảnh vỡ hắc diện thạch.
  - Đầy đủ hiệu ứng tên lửa nguyên tố rượt đuổi mục tiêu, vòng ma pháp xoay, vết nứt mặt sân, vết chém năng lượng, vòm khiên lục giác và nút **Test Hiệu Ứng** cho cả 238 lá.

## Cách chạy cục bộ & Mời bạn bè chơi cùng

```bash
npm run dev
```

Terminal sẽ hiển thị cả link máy bạn (`http://localhost:5173/`) và link mạng LAN (`http://192.168.x.x:5173/`). Vào **PHÒNG SÁNG TẠO** → bấm **SAO CHÉP LINK MỜI** và gửi cho bạn bè cùng mạng để vào bàn đấu ngay lập tức (không cần `npm install`).
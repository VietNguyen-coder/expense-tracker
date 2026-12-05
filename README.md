# 💰 Chi Tiêu — App quản lý thu chi cá nhân

Ghi một khoản chi trong 5 giây trên điện thoại, cuối tháng biết ngay tiền đi đâu.

**Dùng thử:** _(dán link Vercel vào đây)_

<!-- Ngày 19: chụp màn hình rồi lưu vào docs/images/, bỏ dấu comment ở 2 dòng dưới -->
<!-- ![Trang tổng quan](docs/images/tong-quan.png) -->
<!-- ![Danh sách giao dịch](docs/images/giao-dich.png) -->

## Tính năng

- Đăng ký, đăng nhập bằng email (Supabase Auth)
- Thêm / sửa / xoá khoản thu chi; số tiền tự định dạng `45.000 đ`
- 13 danh mục có sẵn + tự tạo danh mục riêng (biểu tượng, màu)
- Nhiều ví (tiền mặt, ngân hàng, ví điện tử, thẻ tín dụng): xem số dư từng ví, chuyển tiền giữa các ví, lọc giao dịch theo ví
- Chọn tháng, xem tổng thu, tổng chi, số dư
- Biểu đồ tròn chi theo danh mục, biểu đồ cột chi theo ngày
- Lọc Thu / Chi; tháng và bộ lọc nằm trên đường dẫn nên gửi link vẫn giữ nguyên
- Dùng tốt trên điện thoại: hộp thoại dạng "bottom sheet", bàn phím số khi nhập tiền
- Có trạng thái đang tải, trống và lỗi (kèm nút "Thử lại")

## Công nghệ

| Phần | Chọn | Lý do |
|---|---|---|
| Framework | Next.js 16 (App Router, Server Actions) + TypeScript | Giao diện và backend chung 1 project |
| Giao diện | Tailwind CSS 4 | Viết style nhanh, dễ responsive |
| Database + đăng nhập | Supabase (PostgreSQL) | Có sẵn Auth và Row Level Security |
| Kiểm tra dữ liệu | zod | 1 schema dùng chung cho trình duyệt và server |
| Biểu đồ | Recharts | Phổ biến với React |
| Deploy | Vercel | Tự deploy mỗi lần push GitHub |

## Các quyết định thiết kế đáng chú ý

- **Bảo mật nằm ở database:** bật Row Level Security cho mọi bảng. Kể cả code frontend có lỗi,
  người này vẫn không đọc/sửa được dữ liệu người khác. Proxy (`src/proxy.ts`) chỉ là lớp chặn đầu tiên.
- **Kiểm tra dữ liệu 2 lần:** ở trình duyệt để báo lỗi ngay, và ở Server Action vì ai cũng có thể
  gửi request thẳng tới server mà không qua form.
- **Tiền lưu bằng số nguyên** (`bigint`, đơn vị đồng) — không dùng số thập phân để tránh sai số làm tròn.
- **Không cho xoá danh mục đang có giao dịch** (`on delete restrict`) → không bao giờ mất dữ liệu vì xoá nhầm.
- **Tính số liệu ở server:** trang chỉ gửi kết quả gọn (tổng, dữ liệu biểu đồ) xuống trình duyệt.
- **Ngày tháng theo giờ Việt Nam:** server Vercel chạy giờ UTC, nên "tháng hiện tại" được tính theo `Asia/Ho_Chi_Minh`.

Chi tiết màn hình và database: [`docs/THIET-KE.md`](docs/THIET-KE.md).

## Chạy trên máy

Cần: Node.js 20+, pnpm, một project [Supabase](https://supabase.com) (miễn phí).

1. Trong Supabase → **SQL Editor**, chạy lần lượt `supabase/schema.sql`, `supabase/002-cap-quyen.sql`, `supabase/003-vi.sql`.
2. Copy `.env.example` thành `.env.local`, điền URL và Publishable key (Supabase → Project Settings → API).
3. Chạy:

   ```bash
   pnpm install
   pnpm dev
   ```

4. Mở <http://localhost:3000>, đăng ký tài khoản và bắt đầu ghi chép.

## Cấu trúc thư mục

```
src/
├── app/
│   ├── (auth)/          # /login, /signup + Server Actions đăng nhập
│   ├── (app)/           # Các trang sau khi đăng nhập
│   │   ├── page.tsx         # Tổng quan + biểu đồ
│   │   ├── transactions/    # Danh sách giao dịch
│   │   ├── wallets/         # Ví + chuyển tiền
│   │   ├── categories/      # Quản lý danh mục
│   │   ├── actions.ts       # Server Actions thêm/sửa/xoá
│   │   └── error.tsx        # Màn hình lỗi + nút Thử lại
│   └── auth/callback/   # Nhận link xác nhận email
├── components/          # Hộp thoại, biểu đồ, thông báo...
├── lib/
│   ├── data.ts          # Mọi câu truy vấn đọc dữ liệu
│   ├── stats.ts         # Tính tổng, dữ liệu biểu đồ
│   ├── validation.ts    # Schema zod
│   └── month.ts         # Xử lý tháng (?month=2026-12)
└── proxy.ts             # Làm mới phiên đăng nhập, chặn trang khi chưa đăng nhập
supabase/                # File SQL tạo bảng, RLS, cấp quyền
```

## Hướng phát triển

- Nhập giao dịch từ file sao kê ngân hàng (CSV/Excel)
- Ngân sách theo danh mục, cảnh báo khi sắp vượt

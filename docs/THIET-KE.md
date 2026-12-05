# Thiết kế: App Quản lý chi tiêu

## Người dùng & vấn đề

- **Người dùng:** sinh viên, người mới đi làm.
- **Vấn đề:** cuối tháng không biết tiền đi đâu; ghi sổ tay hoặc Excel thì lười và khó xem tổng quan.
- **Giải pháp:** ghi một khoản chi trong 5 giây trên điện thoại, xem ngay biểu đồ tiền đi đâu.

## Tính năng (bản đầu tiên)

1. Đăng ký, đăng nhập bằng email
2. Thêm / sửa / xoá khoản thu chi
3. Danh mục có sẵn + tự tạo danh mục riêng
4. Lọc theo tháng, xem tổng thu, tổng chi, số dư
5. Biểu đồ tròn theo danh mục, biểu đồ cột theo ngày
6. Dùng tốt trên điện thoại

## Các màn hình

### 1. Đăng nhập / Đăng ký (`/login`, `/signup`)

```
┌──────────────────────────────┐
│        💰 Chi Tiêu           │
│                              │
│  Email    [______________]   │
│  Mật khẩu [______________]   │
│                              │
│  [       Đăng nhập        ]  │
│                              │
│  Chưa có tài khoản? Đăng ký  │
└──────────────────────────────┘
```

### 2. Tổng quan (`/`) — màn hình chính

```
┌──────────────────────────────┐
│ 💰 Chi Tiêu        [Đăng xuất]│
│                              │
│   ◀  Tháng 12/2026  ▶        │
│                              │
│ ┌────────┐┌────────┐┌───────┐│
│ │Thu     ││Chi     ││Số dư  ││
│ │8.000.000││5.200.000││2.800.000│
│ └────────┘└────────┘└───────┘│
│                              │
│  Chi theo danh mục           │
│      ( biểu đồ tròn )        │
│                              │
│  Chi theo ngày               │
│   ▂▅▃▇▂▁▄ ( biểu đồ cột )    │
│                              │
│  Giao dịch gần đây   Xem hết │
│  🍜 Ăn trưa    -45.000  3/12 │
│  🛵 Xăng       -80.000  2/12 │
│  💼 Lương  +8.000.000  1/12  │
│                        ( + ) │  ← nút thêm nổi
└──────────────────────────────┘
```

### 3. Danh sách giao dịch (`/transactions`)

```
┌──────────────────────────────┐
│ ← Giao dịch   ◀ 12/2026 ▶    │
│ [Tất cả] [Chi] [Thu]         │
│                              │
│ Thứ 4, 03/12      -125.000   │
│  🍜 Ăn trưa     -45.000  ✏️🗑 │
│  🛵 Xăng        -80.000  ✏️🗑 │
│                              │
│ Thứ 2, 01/12    +8.000.000   │
│  💼 Lương    +8.000.000  ✏️🗑 │
└──────────────────────────────┘
```

### 4. Thêm / sửa giao dịch (hộp thoại)

```
┌──────────────────────────────┐
│ Thêm giao dịch            ✕  │
│  [ Chi ]  [ Thu ]            │
│  Số tiền  [ 45.000      ] đ  │
│  Danh mục 🍜 🛵 🛍️ 🏠 🧾 ... │
│  Ngày     [ 03/12/2026  ]    │
│  Ghi chú  [ Ăn trưa     ]    │
│  [         Lưu          ]    │
└──────────────────────────────┘
```

### 5. Danh mục (`/categories`)

```
┌──────────────────────────────┐
│ ← Danh mục          [+ Thêm] │
│ Chi:  🍜 Ăn uống  🛵 Đi lại ...│
│ Thu:  💼 Lương  🎁 Thưởng ... │
│ Của tôi: ☕ Cà phê  ✏️🗑       │
└──────────────────────────────┘
```

## Database

Chi tiết SQL: [`supabase/schema.sql`](../supabase/schema.sql), phần ví: [`supabase/003-vi.sql`](../supabase/003-vi.sql)

```
auth.users (Supabase tự quản lý)
   │ 1
   │
   ├──────────────< categories           (n)
   │                 id, user_id (NULL = mặc định),
   │                 name, type, icon, color
   │                      │ 1
   │                      │
   ├──────────────< transactions          (n)
   │                 id, user_id, category_id, wallet_id,
   │                 type, amount, occurred_on, note
   │                      │ n
   │                      │ 1 (wallet_id, có thể NULL)
   ├──────────────< wallets               (n)
   │                 id, user_id, name, icon, color,
   │                 initial_balance
   │
   └──────────────< transfers             (n)
                     id, user_id, from_wallet_id, to_wallet_id,
                     amount, occurred_on, note

wallet_balances (VIEW): mỗi ví + số dư = initial_balance + thu − chi + chuyển đến − chuyển đi
```

**Các quyết định thiết kế (dùng khi viết case study / trả lời phỏng vấn):**

| Quyết định | Lý do |
|---|---|
| `amount` là số nguyên (`bigint`) theo VND | Tiền không dùng số thập phân để tránh sai số làm tròn |
| `user_id = NULL` cho danh mục mặc định | Không phải copy 13 danh mục cho mỗi người dùng mới |
| Bật Row Level Security | Bảo mật nằm ở database: kể cả code frontend sai, người này vẫn không đọc được dữ liệu người khác |
| Index `(user_id, occurred_on)` | Truy vấn chính là "giao dịch của tôi trong tháng X" |
| `on delete restrict` cho danh mục | Không cho xoá danh mục đang có giao dịch, tránh mất dữ liệu |
| Chuyển tiền là bảng `transfers` riêng, không phải giao dịch | Chuyển tiền giữa 2 ví không phải thu hay chi; nếu ghi thành 1 khoản chi + 1 khoản thu sẽ làm sai tổng thu/chi của tháng |
| Số dư ví tính bằng VIEW trong database | Database cộng (`SUM`) nhanh hơn nhiều so với tải hết giao dịch về; `security_invoker` giữ RLS cho view |
| Người dùng nhập "số dư hiện tại", app tự tính ngược `initial_balance` | Dễ dùng: chỉ cần nhìn app ngân hàng rồi gõ lại; lệch số thì sửa ví là khớp |
| Hàm `owns_wallet` trong policy | Khoá ngoại chỉ kiểm tra ví tồn tại, không kiểm tra ví của ai → thiếu bước này có thể ghi giao dịch vào ví người khác |

## Công nghệ

| Phần | Chọn | Lý do |
|---|---|---|
| Framework | Next.js 16 (App Router) + TypeScript | Giao diện và API chung 1 project |
| Giao diện | Tailwind CSS | Viết style nhanh, dễ làm responsive |
| Database + đăng nhập | Supabase | Có dashboard trực quan, có sẵn Auth và RLS |
| Biểu đồ | Recharts | Phổ biến với React, dễ dùng |
| Deploy | Vercel | Tự deploy mỗi lần push GitHub |

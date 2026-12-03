# Lộ trình Dự án 1: Quản lý chi tiêu (3/12 → 23/12/2026)

## Cách làm việc mỗi ngày (~30–60 phút phía bạn)

1. Nhắn Claude: **"làm ngày X"**.
2. Claude viết code + giải thích ngắn từng phần.
3. Bạn mở **bảng Git trong Zed** (`Ctrl + Shift + G`), bấm từng file để đọc phần thay đổi (xanh = thêm, đỏ = xoá).
   Chỗ nào không hiểu → hỏi Claude. **Đừng commit code mình không hiểu.**
4. **Stage All** → gõ đúng **nội dung commit** ghi trong bảng dưới → **Commit** → **Push**.
5. Chạy thử `pnpm dev`, mở `http://localhost:3000` để xem kết quả.
6. Viết 3 dòng vào [`NHAT-KY.md`](NHAT-KY.md) + trả lời **câu hỏi tự kiểm tra**
   (đây là câu nhà tuyển dụng hay hỏi).

Ký hiệu: 🙋 = việc bạn tự làm · 🤖 = Claude làm

---

## Tuần 1: Nền móng (3/12 → 9/12)

| Ngày | Việc | Commit |
|---|---|---|
| **1** ✅ | 🙋 Cài Zed; tạo tài khoản Supabase, Vercel | — |
| **2** | 🤖 Tạo project, thiết kế màn hình + database, nối với GitHub (đã xong)<br>🙋 Đọc `docs/THIET-KE.md`<br>🙋 Commit + push lần đầu bằng Zed (xem hướng dẫn cuối file) | `Khởi tạo dự án Next.js` |
| **3** | 🙋 Import repo vào Vercel → có link web đầu tiên<br>🙋 Tạo project Supabase, chạy `supabase/schema.sql`<br>🤖 Cài thư viện Supabase, tạo file kết nối | `Kết nối Supabase` |
| **4** | 🤖 Layout chung (header, khung trang), trang Tổng quan với **dữ liệu giả** | `Giao diện trang tổng quan với dữ liệu mẫu` |
| **5** | 🤖 Trang danh sách giao dịch + hộp thoại thêm giao dịch (dữ liệu giả) | `Giao diện danh sách và form thêm giao dịch` |
| **6** | 🤖 Trang đăng nhập, đăng ký (giao diện) | `Giao diện đăng nhập và đăng ký` |
| **7** | 🤖 Đăng ký/đăng nhập/đăng xuất thật bằng Supabase, chặn trang khi chưa đăng nhập | `Đăng nhập bằng Supabase Auth` |

**Tự kiểm tra tuần 1:**
- Server Component và Client Component khác nhau thế nào?
- Row Level Security là gì? Vì sao cần nó dù đã kiểm tra ở frontend?
- Vì sao lưu tiền bằng số nguyên mà không dùng số thập phân?

---

## Tuần 2: Dữ liệu thật (10/12 → 16/12)

| Ngày | Việc | Commit |
|---|---|---|
| **8** | 🤖 Đọc danh sách giao dịch thật từ database | `Hiển thị giao dịch từ database` |
| **9** | 🤖 Thêm giao dịch thật (Server Action) | `Thêm giao dịch` |
| **10** | 🤖 Sửa và xoá giao dịch | `Sửa và xoá giao dịch` |
| **11** | 🤖 Chọn tháng, tính tổng thu / chi / số dư | `Lọc theo tháng và tính tổng` |
| **12** | 🤖 Trang danh mục: thêm/sửa/xoá danh mục riêng | `Quản lý danh mục` |
| **13** | 🤖 Kiểm tra dữ liệu nhập (zod), thông báo lỗi/thành công | `Kiểm tra dữ liệu và thông báo` |
| **14** | 🙋 Ngày dự phòng: làm bù hoặc tự sửa 1 thứ nhỏ **không cần Claude** | tự đặt |

**Tự kiểm tra tuần 2:**
- Server Action là gì? Khác gì với gọi API bằng `fetch`?
- Vì sao phải kiểm tra dữ liệu ở server dù đã kiểm tra ở form?
- Khi thêm giao dịch xong, làm sao để trang tự cập nhật?

---

## Tuần 3: Hoàn thiện & ra mắt (17/12 → 23/12)

| Ngày | Việc | Commit |
|---|---|---|
| **15** | 🤖 Biểu đồ tròn chi theo danh mục (Recharts) | `Biểu đồ chi theo danh mục` |
| **16** | 🤖 Biểu đồ cột chi theo ngày | `Biểu đồ chi theo ngày` |
| **17** | 🤖 Tối ưu giao diện điện thoại | `Tối ưu giao diện di động` |
| **18** | 🤖 Trạng thái đang tải, trống, lỗi | `Trạng thái tải, trống và lỗi` |
| **19** | 🙋 Chụp ảnh màn hình · 🤖 Viết README | `Viết README` |
| **20** | 🙋 Gửi link cho 3–5 bạn bè dùng thử, ghi lại phản hồi | — |
| **21** | 🤖 Sửa theo phản hồi · 🙋 Viết nháp case study từ nhật ký | `Sửa theo phản hồi người dùng` |

**Tự kiểm tra tuần 3:**
- Dữ liệu cho biểu đồ được tính ở đâu (database, server hay trình duyệt)? Vì sao?
- Nếu có 10.000 giao dịch, trang nào sẽ chậm và bạn sửa thế nào?

---

## Sau dự án 1

| Thời gian | Việc |
|---|---|
| 24/12 → 13/1 | Dự án 2: Đặt lịch cho cửa hàng thật (lộ trình chi tiết sẽ làm khi bắt đầu) |
| 14/1 → 5/2 | Dự án 3: AI review CV & luyện phỏng vấn, ra mắt trước Tết |
| 15/2 → 28/2 | Sửa dự án 3, case study, CV, portfolio |
| Cuối tháng 2 | Bắt đầu ứng tuyển |

---

## Hướng dẫn: commit và push bằng Zed

Repo GitHub: https://github.com/VietNguyen-coder/expense-tracker (Claude đã nối sẵn với thư mục này).

1. Mở Zed → **File → Open** → chọn `C:\projects\expense-tracker`.
2. Mở bảng Git: biểu tượng nhánh Git ở thanh dưới cùng, hoặc `Ctrl + Shift + G`.
3. Kiểm tra danh sách file: **không được có** `.env.local` và `node_modules`.
4. **Stage All** → gõ nội dung commit → **Commit**.
5. **Push**. Lần đầu sẽ hiện cửa sổ đăng nhập GitHub → **Sign in with your browser** → **Authorize**.
6. Tải lại trang repo trên GitHub để thấy code mới.

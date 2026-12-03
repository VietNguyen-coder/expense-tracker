-- 002: Cấp quyền truy cập bảng (chạy SAU schema.sql)
--
-- Vì sao cần file này?
-- Supabase có 2 "vai" khi gọi từ app:
--   anon          = người CHƯA đăng nhập
--   authenticated = người ĐÃ đăng nhập
-- Project Supabase mới KHÔNG tự cho 2 vai này đụng vào bảng mới tạo,
-- nên ta phải cấp quyền (GRANT) rõ ràng.
--
-- Có 2 lớp bảo vệ, phải qua CẢ HAI mới thấy dữ liệu:
--   1. GRANT  = "được phép gõ cửa bảng này không?"
--   2. RLS    = "gõ cửa rồi thì được xem những DÒNG nào?" (policy trong schema.sql)

-- Người đã đăng nhập: được đọc/thêm/sửa/xoá, nhưng RLS chỉ cho đụng vào dòng của chính mình.
grant select, insert, update, delete on public.categories   to authenticated;
grant select, insert, update, delete on public.transactions to authenticated;

-- Người chưa đăng nhập: chỉ được "gõ cửa" bảng categories để trang kiểm tra kết nối chạy được.
-- Policy trong schema.sql chỉ dành cho authenticated, nên anon luôn nhận về 0 dòng.
grant select on public.categories to anon;
